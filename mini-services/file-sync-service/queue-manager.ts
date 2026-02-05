interface SyncEvent {
  id: string;
  type: 'create' | 'update' | 'delete';
  mirrorId: string;
  sourceFolder: string;
  targetFolders: string[];
  filePath: string;
  timestamp: number;
  priority: number;
}

interface QueueStats {
  pending: number;
  processing: number;
  completed: number;
  failed: number;
}

export class QueueManager {
  private queues: Map<string, SyncEvent[]> = new Map(); // mirrorId -> queue
  private processing: Set<string> = new Set(); // eventIds being processed
  private stats: Map<string, QueueStats> = new Map();
  private maxConcurrent: number = 5;
  private isProcessing: boolean = false;

  constructor() {
    this.startProcessor();
  }

  /**
   * Add a sync event to the queue
   */
  enqueue(event: SyncEvent): void {
    const queue = this.queues.get(event.mirrorId) || [];
    queue.push(event);
    // Sort by priority (higher priority first)
    queue.sort((a, b) => b.priority - a.priority);
    this.queues.set(event.mirrorId, queue);

    // Update stats
    this.updateStats(event.mirrorId);
  }

  /**
   * Get the next event to process
   */
  async dequeue(mirrorId: string): Promise<SyncEvent | null> {
    const queue = this.queues.get(mirrorId);
    if (!queue || queue.length === 0) {
      return null;
    }

    // Check if we can process more events
    const processingCount = Array.from(this.processing).filter(
      id => id.startsWith(`${mirrorId}:`)
    ).length;

    if (processingCount >= this.maxConcurrent) {
      return null;
    }

    const event = queue.shift()!;
    this.queues.set(mirrorId, queue);
    this.processing.add(`${mirrorId}:${event.id}`);

    // Update stats
    this.updateStats(mirrorId);

    return event;
  }

  /**
   * Mark an event as completed
   */
  markCompleted(event: SyncEvent): void {
    this.processing.delete(`${event.mirrorId}:${event.id}`);

    const stats = this.stats.get(event.mirrorId) || {
      pending: 0,
      processing: 0,
      completed: 0,
      failed: 0
    };
    stats.completed++;
    this.stats.set(event.mirrorId, stats);
  }

  /**
   * Mark an event as failed
   */
  markFailed(event: SyncEvent, error: string): void {
    this.processing.delete(`${event.mirrorId}:${event.id}`);

    const stats = this.stats.get(event.mirrorId) || {
      pending: 0,
      processing: 0,
      completed: 0,
      failed: 0
    };
    stats.failed++;
    this.stats.set(event.mirrorId, stats);
  }

  /**
   * Get stats for a mirror
   */
  getStats(mirrorId: string): QueueStats {
    return this.stats.get(mirrorId) || {
      pending: 0,
      processing: 0,
      completed: 0,
      failed: 0
    };
  }

  /**
   * Clear queue for a mirror
   */
  clearQueue(mirrorId: string): void {
    this.queues.delete(mirrorId);
    this.stats.delete(mirrorId);

    // Clear processing events for this mirror
    const toRemove: string[] = [];
    this.processing.forEach(id => {
      if (id.startsWith(`${mirrorId}:`)) {
        toRemove.push(id);
      }
    });
    toRemove.forEach(id => this.processing.delete(id));
  }

  /**
   * Update statistics
   */
  private updateStats(mirrorId: string): void {
    const queue = this.queues.get(mirrorId) || [];
    const processingCount = Array.from(this.processing).filter(
      id => id.startsWith(`${mirrorId}:`)
    ).length;

    const stats = this.stats.get(mirrorId) || {
      pending: 0,
      processing: 0,
      completed: 0,
      failed: 0
    };

    stats.pending = queue.length;
    stats.processing = processingCount;
    this.stats.set(mirrorId, stats);
  }

  /**
   * Start the queue processor
   */
  private startProcessor(): void {
    const processQueue = async () => {
      if (this.isProcessing) return;

      this.isProcessing = true;

      try {
        // Process each mirror's queue
        for (const [mirrorId] of this.queues) {
          let event = await this.dequeue(mirrorId);
          while (event) {
            // Event processing is handled by the SyncManager
            // We just manage the queue here
            event = await this.dequeue(mirrorId);
          }
        }
      } catch (error) {
        console.error('Error processing queue:', error);
      } finally {
        this.isProcessing = false;
      }
    };

    // Process queue every 100ms
    setInterval(processQueue, 100);
  }

  /**
   * Get all mirror IDs with active queues
   */
  getActiveMirrors(): string[] {
    return Array.from(this.queues.keys());
  }

  /**
   * Check if mirror has pending events
   */
  hasPendingEvents(mirrorId: string): boolean {
    const queue = this.queues.get(mirrorId);
    return queue ? queue.length > 0 : false;
  }
}
