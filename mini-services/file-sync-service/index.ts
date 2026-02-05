import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { SyncManager } from './sync-manager';
import { QueueManager } from './queue-manager';

const PORT = 3030;
const httpServer = createServer();
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const queueManager = new QueueManager();
const syncManager = new SyncManager(io, queueManager);

console.log('🚀 File Sync Service starting on port', PORT);

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('✅ Client connected:', socket.id);

  // Join mirror room for updates
  socket.on('join-mirror', (mirrorId: string) => {
    socket.join(`mirror:${mirrorId}`);
    console.log(`📡 Socket ${socket.id} joined mirror:${mirrorId}`);
  });

  // Leave mirror room
  socket.on('leave-mirror', (mirrorId: string) => {
    socket.leave(`mirror:${mirrorId}`);
    console.log(`📤 Socket ${socket.id} left mirror:${mirrorId}`);
  });

  // Start sync for a mirror
  socket.on('start-sync', async (data: { mirrorId: string; folders: string[] }) => {
    console.log('▶️ Starting sync for mirror:', data.mirrorId);
    try {
      await syncManager.startSync(data.mirrorId, data.folders);
      socket.emit('sync-status', { mirrorId: data.mirrorId, status: 'syncing' });
    } catch (error) {
      socket.emit('sync-error', { mirrorId: data.mirrorId, error: (error as Error).message });
    }
  });

  // Stop sync for a mirror
  socket.on('stop-sync', async (data: { mirrorId: string }) => {
    console.log('⏹️ Stopping sync for mirror:', data.mirrorId);
    try {
      await syncManager.stopSync(data.mirrorId);
      io.to(`mirror:${data.mirrorId}`).emit('sync-status', { mirrorId: data.mirrorId, status: 'idle' });
    } catch (error) {
      socket.emit('sync-error', { mirrorId: data.mirrorId, error: (error as Error).message });
    }
  });

  // Pause sync for a mirror
  socket.on('pause-sync', async (data: { mirrorId: string }) => {
    console.log('⏸️ Pausing sync for mirror:', data.mirrorId);
    try {
      await syncManager.pauseSync(data.mirrorId);
      io.to(`mirror:${data.mirrorId}`).emit('sync-status', { mirrorId: data.mirrorId, status: 'paused' });
    } catch (error) {
      socket.emit('sync-error', { mirrorId: data.mirrorId, error: (error as Error).message });
    }
  });

  // Resume sync for a mirror
  socket.on('resume-sync', async (data: { mirrorId: string }) => {
    console.log('▶️ Resuming sync for mirror:', data.mirrorId);
    try {
      await syncManager.resumeSync(data.mirrorId);
      io.to(`mirror:${data.mirrorId}`).emit('sync-status', { mirrorId: data.mirrorId, status: 'syncing' });
    } catch (error) {
      socket.emit('sync-error', { mirrorId: data.mirrorId, error: (error as Error).message });
    }
  });

  socket.on('disconnect', () => {
    console.log('❌ Client disconnected:', socket.id);
  });
});

// Health check endpoint
httpServer.on('request', (req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', port: PORT }));
  } else {
    res.writeHead(404);
    res.end('Not Found');
  }
});

// Start server
httpServer.listen(PORT, () => {
  console.log('✅ File Sync Service is running on port', PORT);
  console.log('📡 WebSocket server ready');
  console.log('🏥 Health check: http://localhost:' + PORT + '/health');
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  await syncManager.shutdown();
  httpServer.close(() => {
    console.log('✅ Server closed');
    process.exit(0);
  });
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  await syncManager.shutdown();
  httpServer.close(() => {
    console.log('✅ Server closed');
    process.exit(0);
  });
});
