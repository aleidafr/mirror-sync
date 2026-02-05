'use client'

import { useState } from 'react'
import { Mirror } from '@/types/mirror'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { FolderOpen, Plus, X, Trash2, HardDrive, Calendar } from 'lucide-react'
import { toast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'

interface MirrorFoldersProps {
  mirror: Mirror
  onMirrorUpdate: () => void
}

export function MirrorFolders({ mirror, onMirrorUpdate }: MirrorFoldersProps) {
  const [showAddFolder, setShowAddFolder] = useState(false)
  const [newFolderPath, setNewFolderPath] = useState('')

  const handleAddFolder = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!newFolderPath.trim()) {
      return
    }

    try {
      const response = await fetch(`/api/mirrors/${mirror.id}/folders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: newFolderPath.trim() })
      })

      if (!response.ok) {
        throw new Error('Failed to add folder')
      }

      toast({
        title: 'Carpeta agregada',
        description: 'La carpeta ha sido agregada al espejo'
      })

      setNewFolderPath('')
      setShowAddFolder(false)
      onMirrorUpdate()
    } catch (error) {
      console.error('Error adding folder:', error)
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudo agregar la carpeta'
      })
    }
  }

  const handleRemoveFolder = async (folderId: string) => {
    if (!confirm('¿Estás seguro de que deseas eliminar esta carpeta del espejo?')) {
      return
    }

    try {
      const response = await fetch(`/api/mirrors/${mirror.id}/folders/${folderId}`, {
        method: 'DELETE'
      })

      if (!response.ok) {
        throw new Error('Failed to remove folder')
      }

      toast({
        title: 'Carpeta eliminada',
        description: 'La carpeta ha sido eliminada del espejo'
      })

      onMirrorUpdate()
    } catch (error) {
      console.error('Error removing folder:', error)
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudo eliminar la carpeta'
      })
    }
  }

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Carpetas del Espejo</h3>
          <p className="text-sm text-muted-foreground">
            {mirror.folders.length} carpeta(s) sincronizada(s)
          </p>
        </div>
        <Button onClick={() => setShowAddFolder(true)} className="gap-2">
          <Plus className="w-4 h-4" />
          Agregar Carpeta
        </Button>
      </div>

      {/* Add Folder Dialog */}
      {showAddFolder && (
        <Card className="border-dashed">
          <CardContent className="pt-6">
            <form onSubmit={handleAddFolder} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="newFolder">Ruta de la Carpeta</Label>
                <div className="flex gap-2">
                  <div className="flex-1 relative">
                    <FolderOpen className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="newFolder"
                      placeholder="/ruta/a/carpeta"
                      value={newFolderPath}
                      onChange={(e) => setNewFolderPath(e.target.value)}
                      className="pl-9"
                      autoFocus
                    />
                  </div>
                  <Button type="submit" disabled={!newFolderPath.trim()}>
                    Agregar
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowAddFolder(false)
                      setNewFolderPath('')
                    }}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                La carpeta debe existir y ser accesible para la sincronización
              </p>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Folders List */}
      <div className="grid gap-4">
        {mirror.folders.map((folder, index) => (
          <Card key={folder.id}>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center gap-2">
                    <FolderOpen className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                    <code className="text-sm font-mono truncate">
                      {folder.path}
                    </code>
                    {folder.isPrimary && (
                      <Badge variant="secondary" className="text-xs">
                        Principal
                      </Badge>
                    )}
                  </div>

                  {/* Sync Visualization */}
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    {mirror.folders.length > 1 && (
                      <>
                        <ArrowRight className="w-3 h-3" />
                        <span className="truncate">
                          Sincronizada con {mirror.folders.length - 1} carpeta(s) más
                        </span>
                      </>
                    )}
                  </div>

                  {/* Stats */}
                  <div className="flex items-center gap-4 pt-2">
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <HardDrive className="w-3 h-3" />
                      <span>{folder.fileCount.toLocaleString()} archivos</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <HardDrive className="w-3 h-3" />
                      <span>{formatSize(folder.totalSize)}</span>
                    </div>
                    {folder.lastSyncedAt && (
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Calendar className="w-3 h-3" />
                        <span>
                          Última sinc: {new Date(folder.lastSyncedAt).toLocaleString('es-ES')}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <Button
                  variant="ghost"
                  size="icon"
                  className="hover:bg-destructive hover:text-destructive-foreground"
                  onClick={() => handleRemoveFolder(folder.id)}
                  disabled={mirror.status === 'syncing'}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {mirror.folders.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="pt-12 pb-12 text-center">
            <FolderOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h4 className="text-sm font-semibold mb-2">
              Sin carpetas configuradas
            </h4>
            <p className="text-xs text-muted-foreground mb-4">
              Agrega al menos 2 carpetas para comenzar la sincronización
            </p>
            <Button onClick={() => setShowAddFolder(true)} className="gap-2">
              <Plus className="w-4 h-4" />
              Agregar Primera Carpeta
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// Import Badge and ArrowRight that are used
function Badge({ children, className, variant }: { children: React.ReactNode; className?: string; variant?: string }) {
  return (
    <span className={cn(
      "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium",
      variant === "secondary" && "bg-secondary text-secondary-foreground",
      className
    )}>
      {children}
    </span>
  )
}

function ArrowRight({ className }: { className?: string }) {
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
}
