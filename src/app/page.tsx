'use client'

import { useState, useEffect } from 'react'
import { MirrorList } from '@/components/mirrors/MirrorList'
import { CreateMirrorDialog } from '@/components/mirrors/CreateMirrorDialog'
import { MirrorDashboard } from '@/components/dashboard/MirrorDashboard'
import { Button } from '@/components/ui/button'
import { Plus, FolderSync } from 'lucide-react'
import { toast } from '@/hooks/use-toast'
import { Mirror } from '@/types/mirror'

export default function Home() {
  const [mirrors, setMirrors] = useState<Mirror[]>([])
  const [selectedMirror, setSelectedMirror] = useState<Mirror | null>(null)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [loading, setLoading] = useState(true)

  // Fetch mirrors on mount
  useEffect(() => {
    fetchMirrors()
  }, [])

  const fetchMirrors = async () => {
    try {
      const response = await fetch('/api/mirrors')
      const data = await response.json()
      setMirrors(data.mirrors || [])
    } catch (error) {
      console.error('Error fetching mirrors:', error)
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to load mirrors'
      })
    } finally {
      setLoading(false)
    }
  }

  const handleCreateMirror = async (data: { name: string; description?: string; folders: string[] }) => {
    try {
      const response = await fetch('/api/mirrors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      })

      if (!response.ok) {
        throw new Error('Failed to create mirror')
      }

      const result = await response.json()
      toast({
        title: 'Success',
        description: 'Mirror created successfully'
      })

      setIsCreateDialogOpen(false)
      fetchMirrors()
      setSelectedMirror(result.mirror)
    } catch (error) {
      console.error('Error creating mirror:', error)
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to create mirror'
      })
    }
  }

  const handleDeleteMirror = async (mirrorId: string) => {
    try {
      const response = await fetch(`/api/mirrors/${mirrorId}`, {
        method: 'DELETE'
      })

      if (!response.ok) {
        throw new Error('Failed to delete mirror')
      }

      toast({
        title: 'Success',
        description: 'Mirror deleted successfully'
      })

      if (selectedMirror?.id === mirrorId) {
        setSelectedMirror(null)
      }

      fetchMirrors()
    } catch (error) {
      console.error('Error deleting mirror:', error)
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to delete mirror'
      })
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 flex flex-col">
      {/* Header */}
      <header className="border-b bg-white/80 dark:bg-slate-950/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-primary/80 text-primary-foreground">
                <FolderSync className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                  Folder Mirror Sync
                </h1>
                <p className="text-sm text-muted-foreground">
                  Sincroniza carpetas en múltiples ubicaciones
                </p>
              </div>
            </div>
            <Button
              onClick={() => setIsCreateDialogOpen(true)}
              className="gap-2"
            >
              <Plus className="w-4 h-4" />
              Nuevo Espejo
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 container mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Mirror List - Left Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white dark:bg-slate-950 rounded-xl shadow-sm border p-4">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <FolderSync className="w-5 h-5" />
                Espejos
              </h2>
              <MirrorList
                mirrors={mirrors}
                selectedMirror={selectedMirror}
                onSelectMirror={setSelectedMirror}
                onDeleteMirror={handleDeleteMirror}
                loading={loading}
              />
            </div>
          </div>

          {/* Mirror Dashboard - Main Content */}
          <div className="lg:col-span-2">
            {selectedMirror ? (
              <MirrorDashboard
                mirror={selectedMirror}
                onMirrorUpdate={fetchMirrors}
                onClose={() => setSelectedMirror(null)}
              />
            ) : (
              <div className="bg-white dark:bg-slate-950 rounded-xl shadow-sm border p-12">
                <div className="text-center">
                  <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-muted mb-4">
                    <FolderSync className="w-10 h-10 text-muted-foreground" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">
                    Selecciona un espejo
                  </h3>
                  <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                    Selecciona un espejo de la lista para ver su estado y configuración, 
                    o crea uno nuevo para comenzar.
                  </p>
                  <Button
                    onClick={() => setIsCreateDialogOpen(true)}
                    className="gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Crear Nuevo Espejo
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t bg-white/80 dark:bg-slate-950/80 backdrop-blur-sm mt-auto">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <p>
              © 2024 Folder Mirror Sync. Aplicación de sincronización multiplataforma.
            </p>
            <p>
              Compatible con Windows, macOS y Linux
            </p>
          </div>
        </div>
      </footer>

      {/* Create Mirror Dialog */}
      <CreateMirrorDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onCreateMirror={handleCreateMirror}
      />
    </div>
  )
}
