import chokidar from 'chokidar';
import { Server as SocketIOServer } from 'socket.io';
import { QueueManager, SyncEvent } from './queue-manager';
import { existsSync, mkdirSync, copyFileSync, rmSync, statSync } from 'fs';
import { dirname, join, relative } from 'path';

export class SyncManager {
  private io: SocketIOServer;
  private queueManager: QueueManager;
  private watchers: Map<string, chokidar.FSWatcher> = new Map();
  private activeMirrors: Set<string> = new Set();
  private pausedMirrors: Set<string> = new Set();
  private debouncingTimers: Map<string, Map<string, NodeJS.Timeout>> = new Map();

  constructor(io: SocketIOServer, queueManager: QueueManager) {
    this.io = io;
    this.queueManager = queueManager;
  }

  /**
   * Start synchronization for a mirror
   */
  async startSync(mirrorId: string, folders: string[]): Promise<void> {
    console.log(`▶️ Starting sync for mirror ${mirrorId}`);

    // Validate folders
    for (const folder of folders) {
      if (!existsSync(folder)) {
        throw new Error(`Folder does not exist: ${folder}`);
      }
    }

    // Create watchers for each folder
    for (const folder of folders) {
      await this.createWatcher(mirrorId, folder, folders);
    }

    this.activeMirrors.add(mirrorId);
    this.pausedMirrors.delete(mirrorId);

    // Notify clients
    this.io.to(`mirror:${mirrorId}`).emit('sync-status', {
      mirrorId,
      status: 'syncing'
    });
  }

  /**
   * Stop synchronization for a mirror
   */
  async stopSync(mirrorId: string): Promise<void> {
    console.log(`⏹️ Stopping sync for mirror ${mirrorId}`);

    // Close all watchers for this mirror
    const watchers = this.getWatchersForMirror(mirrorId);
    for (const watcher of watchers) {
      await watcher.close();
    }

    // Remove watcher references
    this.watchers.forEach((watcher, key) => {
      if (key.startsWith(`${mirrorId}:`)) {
        this.watchers.delete(key);
      }
    });

    // Clear queue
    this.queueManager.clearQueue(mirrorId);

    // Clear debouncing timers
    this.debouncingTimers.delete(mirrorId);

    this.activeMirrors.delete(mirrorId);
    this.pausedMirrors.delete(mirrorId);

    // Notify clients
    this.io.to(`mirror:${mirrorId}`).emit('sync-status', {
      mirrorId,
      status: 'idle'
    });
  }

  /**
   * Pause synchronization for a mirror
   */
  async pauseSync(mirrorId: string): Promise<void> {
    console.log(`⏸️ Pausing sync for mirror ${mirrorId}`);
    this.pausedMirrors.add(mirrorId);

    // Notify clients
    this.io.to(`mirror:${mirrorId}`).emit('sync-status', {
      mirrorId,
      status: 'paused'
    });
  }

  /**
   * Resume synchronization for a mirror
   */
  async resumeSync(mirrorId: string): Promise<void> {
    console.log(`▶️ Resuming sync for mirror ${mirrorId}`);
    this.pausedMirrors.delete(mirrorId);

    // Notify clients
    this.io.to(`mirror:${mirrorId}`).emit('sync-status', {
      mirrorId,
      status: 'syncing'
    });
  }

  /**
   * Create a watcher for a folder
   */
  private async createWatcher(mirrorId: string, folder: string, allFolders: string[]): Promise<void> {
    const watcherKey = `${mirrorId}:${folder}`;

    // Close existing watcher if any
    const existingWatcher = this.watchers.get(watcherKey);
    if (existingWatcher) {
      await existingWatcher.close();
    }

    // Create new watcher
    const watcher = chokidar.watch(folder, {
      ignored: /(^|[\/\\])\../, // ignore dotfiles
      persistent: true,
      ignoreInitial: true,
      awaitWriteFinish: {
        stabilityThreshold: 2000,
        pollInterval: 100
      }
    });

    // Watch for file changes
    watcher.on('all', (eventType, filePath) => {
      this.handleFileEvent(mirrorId, eventType, filePath, folder, allFolders);
    });

    watcher.on('error', (error) => {
      console.error(`❌ Watcher error for ${folder}:`, error);
      this.io.to(`mirror:${mirrorId}`).emit('sync-error', {
        mirrorId,
        error: `Watcher error: ${error.message}`
      });
    });

    this.watchers.set(watcherKey, watcher);
    console.log(`👀 Created watcher for ${folder}`);
  }

  /**
   * Handle file system event
   */
  private handleFileEvent(
    mirrorId: string,
    eventType: string,
    filePath: string,
    sourceFolder: string,
    allFolders: string[]
  ): void {
    // Check if mirror is paused
    if (this.pausedMirrors.has(mirrorId)) {
      return;
    }

    // Check if mirror is active
    if (!this.activeMirrors.has(mirrorId)) {
      return;
    }

    // Debounce rapid successive events for the same file
    const debounceKey = `${mirrorId}:${filePath}`;
    const mirrorTimers = this.debouncingTimers.get(mirrorId) || new Map();
    const existingTimer = mirrorTimers.get(debounceKey);

    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    // Set debounced handler
    const timer = setTimeout(() => {
      this.processFileEvent(mirrorId, eventType, filePath, sourceFolder, allFolders);
      mirrorTimers.delete(debounceKey);
    }, 500);

    mirrorTimers.set(debounceKey, timer);
    this.debouncingTimers.set(mirrorId, mirrorTimers);
  }

  /**
   * Process a file event (after debouncing)
   */
  private async processFileEvent(
    mirrorId: string,
    eventType: string,
    filePath: string,
    sourceFolder: string,
    allFolders: string[]
  ): Promise<void> {
    try {
      // Get relative path from source folder
      const relativePath = relative(sourceFolder, filePath);

      // Determine event type
      let type: 'create' | 'update' | 'delete';
      if (eventType === 'add' || eventType === 'addDir') {
        type = 'create';
      } else if (eventType === 'change') {
        type = 'update';
      } else if (eventType === 'unlink' || eventType === 'unlinkDir') {
        type = 'delete';
      } else {
        return; // Ignore other events
      }

      // Sync to all other folders
      const targetFolders = allFolders.filter(f => f !== sourceFolder);

      for (const targetFolder of targetFolders) {
        await this.syncFile(sourceFolder, targetFolder, relativePath, type, mirrorId);
      }

      // Notify clients
      this.io.to(`mirror:${mirrorId}`).emit('sync-log', {
        mirrorId,
        log: {
          id: crypto.randomUUID(),
          timestamp: new Date().toISOString(),
          type,
          sourceFolder,
          targetFolder: targetFolders[0] || 'N/A',
          filePath: relativePath,
          message: `${type} operation on ${relativePath}`,
          status: 'success'
        }
      });
    } catch (error) {
      console.error('Error processing file event:', error);
      this.io.to(`mirror:${mirrorId}`).emit('sync-error', {
        mirrorId,
        error: (error as Error).message
      });
    }
  }

  /**
   * Sync a single file to a target folder
   */
  private async syncFile(
    sourceFolder: string,
    targetFolder: string,
    relativePath: string,
    type: 'create' | 'update' | 'delete',
    mirrorId: string
  ): Promise<void> {
    const sourcePath = join(sourceFolder, relativePath);
    const targetPath = join(targetFolder, relativePath);

    try {
      switch (type) {
        case 'create':
        case 'update':
          // Ensure target directory exists
          const targetDir = dirname(targetPath);
          if (!existsSync(targetDir)) {
            mkdirSync(targetDir, { recursive: true });
          }

          // Copy file
          copyFileSync(sourcePath, targetPath);
          console.log(`📄 Copied ${relativePath} to ${targetFolder}`);
          break;

        case 'delete':
          // Remove file or directory
          if (existsSync(targetPath)) {
            rmSync(targetPath, { recursive: true });
            console.log(`🗑️ Deleted ${relativePath} from ${targetFolder}`);
          }
          break;
      }
    } catch (error) {
      console.error(`Error syncing ${relativePath}:`, error);
      throw error;
    }
  }

  /**
   * Get all watchers for a mirror
   */
  private getWatchersForMirror(mirrorId: string): chokidar.FSWatcher[] {
    const watchers: chokidar.FSWatcher[] = [];
    this.watchers.forEach((watcher, key) => {
      if (key.startsWith(`${mirrorId}:`)) {
        watchers.push(watcher);
      }
    });
    return watchers;
  }

  /**
   * Shutdown all sync managers
   */
  async shutdown(): Promise<void> {
    console.log('🛑 Shutting down sync manager...');

    // Close all watchers
    for (const watcher of this.watchers.values()) {
      await watcher.close();
    }
    this.watchers.clear();

    // Clear debouncing timers
    this.debouncingTimers.forEach(timers => {
      timers.forEach(timer => clearTimeout(timer));
    });
    this.debouncingTimers.clear();

    // Clear active mirrors
    this.activeMirrors.clear();
    this.pausedMirrors.clear();

    console.log('✅ Sync manager shut down');
  }

  /**
   * Get active mirrors
   */
  getActiveMirrors(): string[] {
    return Array.from(this.activeMirrors);
  }

  /**
   * Check if a mirror is active
   */
  isActive(mirrorId: string): boolean {
    return this.activeMirrors.has(mirrorId);
  }

  /**
   * Check if a mirror is paused
   */
  isPaused(mirrorId: string): boolean {
    return this.pausedMirrors.has(mirrorId);
  }
}
