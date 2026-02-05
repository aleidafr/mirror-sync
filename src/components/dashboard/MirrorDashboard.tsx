'use client'

import { useState, useEffect } from 'react'
import { Mirror } from '@/types/mirror'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { 
  Play, 
  Pause, 
  AlertCircle, 
  Clock, 
  FolderOpen,
  FileText,
  HardDrive,
  ArrowRight,
  RefreshCw
} from 'lucide-react'
import { toast } from '@/hooks/use-toast'
import { useSyncSocket } from '@/hooks/use-sync-socket'
import { MirrorFolders } from './MirrorFolders'
import { SyncLogs } from './SyncLogs'

interface MirrorDashboardProps {
  mirror: Mirror
  onMirrorUpdate: () => void
  onClose: () => void
}

export function MirrorDashboard({ mirror, onMirrorUpdate, onClose }: MirrorDashboardProps) {
  const [status, setStatus] = useState<Mirror['status']>(mirror.status)
  const [isUpdating, setIsUpdating] = useState(false)

  // WebSocket connection for real-time updates
  useSyncSocket(
    mirror.id,
    (newStatus) => {
      setStatus(newStatus as Mirror['status'])
    },
    (log) => {
      // New sync log received - the SyncLogs component will handle this
      onMirrorUpdate()
    },
    (error) => {
      toast({
        variant: 'destructive',
        title: 'Error de sincronización',
        description: error
      })
    },
    (conflict) => {
      toast({
        variant: 'destructive',
        title: 'Conflicto detectado',
        description: `Conflicto en ${conflict.filePath}`
      })
    }
  )

  useEffect(() => {
    setStatus(mirror.status)
  }, [mirror.status])

  const handleStartSync = async () => {
    try {
      setIsUpdating(true)

      // Connect to socket.io to start sync
      // In a real app, you would use the socket client here
      // For now, we'll update the status via API
      const response = await fetch(`/api/mirrors/${mirror.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'syncing' })
      })

      if (!response.ok) {
        throw new Error('Failed to start sync')
      }

      setStatus('syncing')
      toast({
        title: 'Sincronización iniciada',
        description: 'El espejo ahora está sincronizando carpetas'
      })

      onMirrorUpdate()
    } catch (error) {
      console.error('Error starting sync:', error)
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudo iniciar la sincronización'
      })
    } finally {
      setIsUpdating(false)
    }
  }

  const handlePauseSync = async () => {
    try {
      setIsUpdating(true)

      const response = await fetch(`/api/mirrors/${mirror.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'paused' })
      })

      if (!response.ok) {
        throw new Error('Failed to pause sync')
      }

      setStatus('paused')
      toast({
        title: 'Sincronización pausada',
        description: 'La sincronización ha sido pausada'
      })

      onMirrorUpdate()
    } catch (error) {
      console.error('Error pausing sync:', error)
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudo pausar la sincronización'
      })
    } finally {
      setIsUpdating(false)
    }
  }

  const handleStopSync = async () => {
    try {
      setIsUpdating(true)

      const response = await fetch(`/api/mirrors/${mirror.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'idle' })
      })

      if (!response.ok) {
        throw new Error('Failed to stop sync')
      }

      setStatus('idle')
      toast({
        title: 'Sincronización detenida',
        description: 'La sincronización ha sido detenida'
      })

      onMirrorUpdate()
    } catch (error) {
      console.error('Error stopping sync:', error)
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudo detener la sincronización'
      })
    } finally {
      setIsUpdating(false)
    }
  }

  const getStatusBadge = () => {
    switch (status) {
      case 'syncing':
        return (
          <Badge className="bg-green-500 hover:bg-green-600">
            <Play className="w-3 h-3 mr-1" />
            Sincronizando
          </Badge>
        )
      case 'paused':
        return (
          <Badge variant="secondary">
            <Pause className="w-3 h-3 mr-1" />
            Pausado
          </Badge>
        )
      case 'error':
        return (
          <Badge variant="destructive">
            <AlertCircle className="w-3 h-3 mr-1" />
            Error
          </Badge>
        )
      case 'idle':
      default:
        return (
          <Badge variant="outline">
            <Clock className="w-3 h-3 mr-1" />
            Inactivo
          </Badge>
        )
    }
  }

  const getStatusIcon = () => {
    switch (status) {
      case 'syncing':
        return <RefreshCw className="w-5 h-5 text-green-500 animate-spin" />
      case 'paused':
        return <Pause className="w-5 h-5 text-yellow-500" />
      case 'error':
        return <AlertCircle className="w-5 h-5 text-red-500" />
      case 'idle':
      default:
        return <Clock className="w-5 h-5 text-muted-foreground" />
    }
  }

  // Calculate total stats
  const totalFiles = mirror.folders.reduce((sum, f) => sum + f.fileCount, 0)
  const totalSize = mirror.folders.reduce((sum, f) => sum + f.totalSize, 0)
  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            {getStatusIcon()}
            <h2 className="text-2xl font-bold">{mirror.name}</h2>
            {getStatusBadge()}
          </div>
          {mirror.description && (
            <p className="text-muted-foreground">{mirror.description}</p>
          )}
        </div>
        <div className="flex gap-2">
          {status === 'idle' && (
            <Button onClick={handleStartSync} disabled={isUpdating} className="gap-2">
              <Play className="w-4 h-4" />
              Iniciar
            </Button>
          )}
          {status === 'syncing' && (
            <>
              <Button onClick={handlePauseSync} disabled={isUpdating} variant="outline" className="gap-2">
                <Pause className="w-4 h-4" />
                Pausar
              </Button>
              <Button onClick={handleStopSync} disabled={isUpdating} variant="destructive" className="gap-2">
                Detener
              </Button>
            </>
          )}
          {status === 'paused' && (
            <Button onClick={handleStartSync} disabled={isUpdating} className="gap-2">
              <Play className="w-4 h-4" />
              Reanudar
            </Button>
          )}
          <Button onClick={onClose} variant="outline">
            Cerrar
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Carpetas</p>
                <p className="text-3xl font-bold mt-1">{mirror.folders.length}</p>
              </div>
              <FolderOpen className="w-10 h-10 text-muted-foreground/20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Archivos</p>
                <p className="text-3xl font-bold mt-1">{totalFiles.toLocaleString()}</p>
              </div>
              <FileText className="w-10 h-10 text-muted-foreground/20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Tamaño Total</p>
                <p className="text-3xl font-bold mt-1">{formatSize(totalSize)}</p>
              </div>
              <HardDrive className="w-10 h-10 text-muted-foreground/20" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="folders" className="space-y-4">
        <TabsList>
          <TabsTrigger value="folders">Carpetas</TabsTrigger>
          <TabsTrigger value="logs">Logs</TabsTrigger>
        </TabsList>

        <TabsContent value="folders" className="space-y-4">
          <MirrorFolders mirror={mirror} onMirrorUpdate={onMirrorUpdate} />
        </TabsContent>

        <TabsContent value="logs" className="space-y-4">
          <SyncLogs mirror={mirror} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
