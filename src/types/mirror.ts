export interface Mirror {
  id: string
  name: string
  description?: string
  status: 'idle' | 'syncing' | 'paused' | 'error'
  createdAt: string
  updatedAt: string
  folders: MirrorFolder[]
  logs?: SyncLog[]
  conflicts?: Conflict[]
}

export interface MirrorFolder {
  id: string
  mirrorId: string
  path: string
  isPrimary: boolean
  fileCount: number
  totalSize: number
  lastSyncedAt?: string
  createdAt: string
  updatedAt: string
}

export interface SyncLog {
  id: string
  mirrorId: string
  type: 'create' | 'update' | 'delete' | 'error' | 'conflict'
  sourceFolder: string
  targetFolder: string
  filePath: string
  message?: string
  status: 'success' | 'failed' | 'pending'
  errorMessage?: string
  createdAt: string
}

export interface Conflict {
  id: string
  mirrorId: string
  filePath: string
  conflictType: string
  resolved: boolean
  resolution?: string
  resolvedAt?: string
  metadata?: string
  createdAt: string
}

export interface CreateMirrorData {
  name: string
  description?: string
  folders: string[]
}
