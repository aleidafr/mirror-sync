'use client'

import { Mirror } from '@/types/mirror'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { 
  FolderSync, 
  Play, 
  Pause, 
  AlertCircle, 
  Clock,
  Trash2,
  FileText
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'

interface MirrorListProps {
  mirrors: Mirror[]
  selectedMirror: Mirror | null
  onSelectMirror: (mirror: Mirror) => void
  onDeleteMirror: (mirrorId: string) => void
  loading: boolean
}

export function MirrorList({
  mirrors,
  selectedMirror,
  onSelectMirror,
  onDeleteMirror,
  loading
}: MirrorListProps) {
  const getStatusIcon = (status: Mirror['status']) => {
    switch (status) {
      case 'syncing':
        return <Play className="w-4 h-4 text-green-500" />
      case 'paused':
        return <Pause className="w-4 h-4 text-yellow-500" />
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-500" />
      case 'idle':
      default:
        return <Clock className="w-4 h-4 text-muted-foreground" />
    }
  }

  const getStatusBadge = (status: Mirror['status']) => {
    switch (status) {
      case 'syncing':
        return <Badge variant="default" className="bg-green-500 hover:bg-green-600">Sincronizando</Badge>
      case 'paused':
        return <Badge variant="secondary">Pausado</Badge>
      case 'error':
        return <Badge variant="destructive">Error</Badge>
      case 'idle':
      default:
        return <Badge variant="outline">Inactivo</Badge>
    }
  }

  if (loading) {
    return (
      <div className="space-y-3">
        {[...Array(3)].map((_, i) => (
          <Card key={i} className="p-4">
            <Skeleton className="h-5 w-3/4 mb-2" />
            <Skeleton className="h-4 w-1/2 mb-3" />
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-16 rounded-full" />
              <Skeleton className="h-4 w-16" />
            </div>
          </Card>
        ))}
      </div>
    )
  }

  if (mirrors.length === 0) {
    return (
      <div className="text-center py-12">
        <FolderSync className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
        <p className="text-sm text-muted-foreground mb-4">
          No hay espejos configurados
        </p>
        <p className="text-xs text-muted-foreground">
          Crea tu primer espejo para comenzar
        </p>
      </div>
    )
  }

  return (
    <ScrollArea className="h-[calc(100vh-200px)]">
      <div className="space-y-3 pr-4">
        {mirrors.map((mirror) => (
          <Card
            key={mirror.id}
            className={cn(
              "p-4 cursor-pointer transition-all hover:shadow-md",
              selectedMirror?.id === mirror.id && "ring-2 ring-primary"
            )}
            onClick={() => onSelectMirror(mirror)}
          >
            <div className="flex items-start justify-between gap-3 mb-2">
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-sm truncate mb-1">
                  {mirror.name}
                </h3>
                {mirror.description && (
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {mirror.description}
                  </p>
                )}
              </div>
              {getStatusIcon(mirror.status)}
            </div>

            <div className="flex items-center gap-2 mb-3">
              {getStatusBadge(mirror.status)}
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <FileText className="w-3 h-3" />
                {mirror.folders.length} carpetas
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="text-xs text-muted-foreground">
                {new Date(mirror.createdAt).toLocaleDateString('es-ES')}
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-0 hover:bg-destructive hover:text-destructive-foreground"
                onClick={(e) => {
                  e.stopPropagation()
                  if (confirm('¿Estás seguro de que deseas eliminar este espejo?')) {
                    onDeleteMirror(mirror.id)
                  }
                }}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </ScrollArea>
  )
}
