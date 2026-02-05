'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card } from '@/components/ui/card'
import { Plus, X, FolderOpen } from 'lucide-react'
import { CreateMirrorData } from '@/types/mirror'

interface CreateMirrorDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreateMirror: (data: CreateMirrorData) => void
}

export function CreateMirrorDialog({
  open,
  onOpenChange,
  onCreateMirror
}: CreateMirrorDialogProps) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [folders, setFolders] = useState<string[]>([])
  const [newFolder, setNewFolder] = useState('')

  const handleAddFolder = () => {
    if (newFolder.trim() && !folders.includes(newFolder.trim())) {
      setFolders([...folders, newFolder.trim()])
      setNewFolder('')
    }
  }

  const handleRemoveFolder = (index: number) => {
    setFolders(folders.filter((_, i) => i !== index))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!name.trim() || folders.length < 2) {
      return
    }

    onCreateMirror({
      name: name.trim(),
      description: description.trim() || undefined,
      folders
    })

    // Reset form
    setName('')
    setDescription('')
    setFolders([])
    setNewFolder('')
  }

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      // Reset form when closing
      setName('')
      setDescription('')
      setFolders([])
      setNewFolder('')
    }
    onOpenChange(newOpen)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Crear Nuevo Espejo</DialogTitle>
          <DialogDescription>
            Configura un nuevo espejo para sincronizar múltiples carpetas
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="space-y-4 py-4">
            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="name">Nombre *</Label>
              <Input
                id="name"
                placeholder="Ej: Proyectos Importantes"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">Descripción (opcional)</Label>
              <Textarea
                id="description"
                placeholder="Descripción del espejo..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
              />
            </div>

            {/* Folders */}
            <div className="space-y-2">
              <Label>Carpetas *</Label>
              <p className="text-xs text-muted-foreground">
                Agrega al menos 2 carpetas para sincronizar
              </p>

              <div className="flex gap-2">
                <div className="flex-1 relative">
                  <FolderOpen className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="/ruta/a/carpeta"
                    value={newFolder}
                    onChange={(e) => setNewFolder(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        handleAddFolder()
                      }
                    }}
                    className="pl-9"
                  />
                </div>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  onClick={handleAddFolder}
                  disabled={!newFolder.trim()}
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>

              {/* Folder List */}
              {folders.length > 0 && (
                <Card className="p-3 space-y-2">
                  {folders.map((folder, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-2 text-sm bg-muted/50 rounded-md px-3 py-2"
                    >
                      <FolderOpen className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      <span className="flex-1 truncate font-mono text-xs">
                        {folder}
                      </span>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-6 w-6 p-0 hover:bg-destructive hover:text-destructive-foreground"
                        onClick={() => handleRemoveFolder(index)}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  ))}
                </Card>
              )}

              {folders.length > 0 && folders.length < 2 && (
                <p className="text-xs text-yellow-600 dark:text-yellow-500">
                  ⚠️ Agrega al menos {2 - folders.length} carpeta(s) más
                </p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={!name.trim() || folders.length < 2}>
              Crear Espejo
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
