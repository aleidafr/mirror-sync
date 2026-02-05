'use client'

import { useEffect, useRef, useCallback, useState } from 'react'
import { io, Socket } from 'socket.io-client'

interface SyncSocketEvents {
  'sync-status': (data: { mirrorId: string; status: string }) => void
  'sync-log': (data: { mirrorId: string; log: any }) => void
  'sync-error': (data: { mirrorId: string; error: string }) => void
  'conflict-detected': (data: { mirrorId: string; conflict: any }) => void
}

export function useSyncSocket(
  mirrorId: string | null,
  onSyncStatus?: (status: string) => void,
  onSyncLog?: (log: any) => void,
  onSyncError?: (error: string) => void,
  onConflict?: (conflict: any) => void
) {
  const socketRef = useRef<Socket | null>(null)
  const [isConnected, setIsConnected] = useState(false)

  const connect = useCallback(() => {
    if (socketRef.current?.connected) {
      return
    }

    try {
      // Connect to the file-sync-service through the gateway
      // Using / as path and XTransformPort in query
      const socket = io('/?XTransformPort=3030', {
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 5
      })

      socket.on('connect', () => {
        console.log('✅ Socket connected:', socket.id)
        setIsConnected(true)

        // Join mirror room if mirrorId is provided
        if (mirrorId) {
          socket.emit('join-mirror', mirrorId)
          console.log(`📡 Joined mirror:${mirrorId}`)
        }
      })

      socket.on('disconnect', () => {
        console.log('❌ Socket disconnected')
        setIsConnected(false)
      })

      socket.on('connect_error', (error) => {
        console.error('❌ Socket connection error:', error)
        setIsConnected(false)
      })

      // Listen for sync status updates
      socket.on('sync-status', (data: { mirrorId: string; status: string }) => {
        if (data.mirrorId === mirrorId && onSyncStatus) {
          onSyncStatus(data.status)
        }
      })

      // Listen for sync logs
      socket.on('sync-log', (data: { mirrorId: string; log: any }) => {
        if (data.mirrorId === mirrorId && onSyncLog) {
          onSyncLog(data.log)
        }
      })

      // Listen for sync errors
      socket.on('sync-error', (data: { mirrorId: string; error: string }) => {
        if (data.mirrorId === mirrorId && onSyncError) {
          onSyncError(data.error)
        }
      })

      // Listen for conflicts
      socket.on('conflict-detected', (data: { mirrorId: string; conflict: any }) => {
        if (data.mirrorId === mirrorId && onConflict) {
          onConflict(data.conflict)
        }
      })

      socketRef.current = socket
    } catch (error) {
      console.error('Error creating socket connection:', error)
    }
  }, [mirrorId, onSyncStatus, onSyncLog, onSyncError, onConflict])

  const disconnect = useCallback(() => {
    if (socketRef.current) {
      // Leave mirror room
      if (mirrorId) {
        socketRef.current.emit('leave-mirror', mirrorId)
      }

      socketRef.current.disconnect()
      socketRef.current = null
      setIsConnected(false)
    }
  }, [mirrorId])

  const emit = useCallback(<K extends keyof SyncSocketEvents>(
    event: K,
    ...args: Parameters<SyncSocketEvents[K]>
  ) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit(event, ...args)
    }
  }, [])

  const startSync = useCallback(() => {
    if (mirrorId) {
      emit('start-sync', { mirrorId })
    }
  }, [mirrorId, emit])

  const stopSync = useCallback(() => {
    if (mirrorId) {
      emit('stop-sync', { mirrorId })
    }
  }, [mirrorId, emit])

  const pauseSync = useCallback(() => {
    if (mirrorId) {
      emit('pause-sync', { mirrorId })
    }
  }, [mirrorId, emit])

  const resumeSync = useCallback(() => {
    if (mirrorId) {
      emit('resume-sync', { mirrorId })
    }
  }, [mirrorId, emit])

  // Connect on mount
  useEffect(() => {
    if (mirrorId) {
      connect()
    }

    return () => {
      disconnect()
    }
  }, [mirrorId, connect, disconnect])

  // Re-join room when mirrorId changes
  useEffect(() => {
    if (mirrorId && socketRef.current?.connected) {
      socketRef.current.emit('leave-mirror', mirrorId)
      socketRef.current.emit('join-mirror', mirrorId)
    }
  }, [mirrorId])

  return {
    connected: isConnected,
    emit,
    startSync,
    stopSync,
    pauseSync,
    resumeSync
  }
}
