'use client'

import { useState, useEffect } from 'react'
import { Mirror, SyncLog } from '@/types/mirror'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { RefreshCw, FileText, AlertCircle, CheckCircle2, XCircle, Clock } from 'lucide-react'
import { cn } from '@/lib/utils'

interface SyncLogsProps {
  mirror: Mirror
}

export function SyncLogs({ mirror }: SyncLogsProps) {
  const [logs, setLogs] = useState<SyncLog[]>([])
  const [loading, setLoading] = useState(false)
  const [autoRefresh, setAutoRefresh] = useState(true)

  const fetchLogs = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/mirrors/${mirror.id}/logs?limit=100`)
      const data = await response.json()
      setLogs(data.logs || [])
    } catch (error) {
      console.error('Error fetching logs:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchLogs()

    if (autoRefresh) {
      const interval = setInterval(fetchLogs, 5000) // Refresh every 5 seconds
      return () => clearInterval(interval)
    }
  }, [mirror.id, autoRefresh])

  const getLogIcon = (type: SyncLog['type']) => {
    switch (type) {
      case 'create':
        return <CheckCircle2 className="w-4 h-4 text-green-500" />
      case 'update':
        return <RefreshCw className="w-4 h-4 text-blue-500" />
      case 'delete':
        return <XCircle className="w-4 h-4 text-red-500" />
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-600" />
      case 'conflict':
        return <AlertCircle className="w-4 h-4 text-yellow-500" />
      default:
        return <FileText className="w-4 h-4 text-muted-foreground" />
    }
  }

  const getLogBadge = (type: SyncLog['type'], status: SyncLog['status']) => {
    if (status === 'failed') {
      return <Badge variant="destructive">Fallido</Badge>
    }
    if (status === 'pending') {
      return <Badge variant="outline">Pendiente</Badge>
    }

    switch (type) {
      case 'create':
        return <Badge className="bg-green-500 hover:bg-green-600">Creado</Badge>
      case 'update':
        return <Badge className="bg-blue-500 hover:bg-blue-600">Actualizado</Badge>
      case 'delete':
        return <Badge variant="destructive">Eliminado</Badge>
      case 'error':
        return <Badge variant="destructive">Error</Badge>
      case 'conflict':
        return <Badge className="bg-yellow-500 hover:bg-yellow-600">Conflicto</Badge>
      default:
        return <Badge variant="outline">{type}</Badge>
    }
  }

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)

    if (minutes < 1) return 'Ahora mismo'
    if (minutes < 60) return `Hace ${minutes} min`
    if (hours < 24) return `Hace ${hours} h`
    if (days < 7) return `Hace ${days} días`

    return date.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Logs de Sincronización
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setAutoRefresh(!autoRefresh)}
              className={cn(
                "gap-2",
                autoRefresh && "bg-primary text-primary-foreground"
              )}
            >
              <RefreshCw className={cn("w-4 h-4", autoRefresh && "animate-spin")} />
              {autoRefresh ? 'Auto' : 'Manual'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchLogs}
              disabled={loading}
              className="gap-2"
            >
              <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
              Actualizar
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loading && logs.length === 0 ? (
          <div className="flex items-center justify-center py-12">
            <RefreshCw className="w-8 h-8 text-muted-foreground animate-spin" />
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-12">
            <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-sm text-muted-foreground mb-2">
              Sin actividad de sincronización
            </p>
            <p className="text-xs text-muted-foreground">
              Los logs aparecerán aquí cuando la sincronización esté activa
            </p>
          </div>
        ) : (
          <ScrollArea className="h-[600px] pr-4">
            <div className="space-y-2">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className={cn(
                    "p-3 rounded-lg border transition-colors",
                    log.status === 'failed' && "bg-destructive/5 border-destructive/20",
                    log.status === 'success' && "bg-muted/30"
                  )}
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2">
                      {getLogIcon(log.type)}
                      <span className="text-sm font-medium truncate">
                        {log.filePath}
                      </span>
                    </div>
                    {getLogBadge(log.type, log.status)}
                  </div>

                  <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                    <span>{formatTimestamp(log.createdAt)}</span>
                    <span>•</span>
                    <span className="truncate">
                      {log.sourceFolder} → {log.targetFolder}
                    </span>
                  </div>

                  {log.message && (
                    <p className="text-sm text-muted-foreground">
                      {log.message}
                    </p>
                  )}

                  {log.errorMessage && (
                    <div className="mt-2 text-xs text-destructive bg-destructive/10 p-2 rounded">
                      {log.errorMessage}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  )
}
