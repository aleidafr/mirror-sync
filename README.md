# Folder Mirror Sync - Sincronizador de Carpetas en Espejo

Aplicación de escritorio multiplataforma que permite mantener sincronizadas múltiples carpetas en diferentes ubicaciones de disco (locales o en diferentes unidades), manteniéndolas como espejos entre sí. Cualquier cambio realizado en una de las carpetas se refleja automáticamente en todas las demás.

## 📋 Tabla de Contenidos

- [Características](#características)
- [Tecnologías Utilizadas](#tecnologías-utilizadas)
- [Arquitectura](#arquitectura)
- [Instalación y Configuración](#instalación-y-configuración)
- [Empaquetado para Escritorio](#empaquetado-para-escritorio)
- [Uso](#uso)
- [Estructura del Proyecto](#estructura-del-proyecto)
- [API](#api)

## ✨ Características

- **Sincronización en Tiempo Real**: Detecta y sincroniza cambios instantáneamente
- **Múltiples Carpetas**: Agrega cualquier cantidad de carpetas al espejo
- **Múltiples Unidades**: Funciona en diferentes discos y particiones
- **Sincronización Bidireccional**: Los cambios en cualquier carpeta se replican a todas
- **Interfaz Intuitiva**: Panel de control visual con estado en tiempo real
- **Logs Detallados**: Historial completo de todas las operaciones de sincronización
- **Multiplataforma**: Compatible con Windows 11, macOS y Linux
- **Soporte de Archivos Grandes**: Manejo eficiente de archivos de cualquier tamaño
- **Preservación de Metadatos**: Mantiene fechas de modificación y permisos cuando es posible

## 🛠 Tecnologías Utilizadas

### Framework Frontend: **Next.js 16** (App Router)

**¿Por qué Next.js?**

1. **Framework React Moderno**: Next.js es el framework React más popular y maduro, con excelente soporte de la comunidad y actualizaciones constantes.
2. **Performance Excepcional**: Optimizaciones automáticas, code-splitting, lazy loading, y rendering optimizado.
3. **UI Components Preconstruidos**: Utilizamos **shadcn/ui** que proporciona componentes de alta calidad, accesibles y personalizables.
4. **TypeScript Nativo**: Soporte completo de TypeScript para mayor seguridad en el código y mejor experiencia de desarrollo.
5. **Ecosistema Rico**: Acceso a miles de paquetes npm y herramientas de desarrollo.
6. **Fácil Integración con Escritorio**: Next.js funciona perfectamente como frontend de aplicaciones de escritorio (Electron, Tauri) al empaquetarse como aplicación web.
7. **Development Experience Hot**: Con `bun --hot` obtenemos recarga instantánea sin necesidad de reiniciar el servidor.

### Backend Runtime: **Bun + Node.js**

**¿Por qué Bun?**

1. **Velocidad Extrema**: Hasta 3-4 veces más rápido que Node.js para I/O y arranque.
2. **Bundler Integrado**: Empaquetado eficiente y optimizado.
3. **TypeScript Nativo**: Sin configuración adicional necesaria.
4. **Compatible con Node.js**: Puede usar toda la biblioteca estándar de Node.js y npm.

### File Watching: **chokidar**

- Solución madura y robusta para monitoreo de archivos
- Cross-platform (Windows, macOS, Linux)
- Maneja casos edge como permisos, locks, archivos temporales

### Real-time Communication: **Socket.io**

- WebSockets bidireccionales con fallbacks
- Soporte nativo para rooms y namespaces
- Reconexión automática y manejo de errores

### Database: **Prisma + SQLite**

- **ORM Type-Safe**: Genera clientes con TypeScript automático
- **SQLite Embeddable**: No requiere servidor de base de datos separado
- **Migraciones Automáticas**: Gestión de esquema simplificada

### UI Components: **shadcn/ui + Tailwind CSS 4**

- Componentes de UI de alta calidad
- Estilizado con Tailwind CSS 4
- Diseño responsive y accesible
- Sin dependencias de librerías UI externas

### Desktop Packaging: **Opción 1: Electron** (Recomendado para máxima compatibilidad)

**¿Por qué Electron?**

1. **Multiplataforma Probado**: Miles de aplicaciones usan Electron (VS Code, Discord, Slack)
2. **Acceso Completo al Sistema**: Acceso nativo al sistema de archivos, procesos, etc.
3. **Chromium Integrado**: Renderiza aplicaciones web con soporte completo
4. **Ecosistema Maduro**: Documentación extensiva y herramientas de desarrollo
5. **Auto-Updater**: Soporte nativo para actualizaciones automáticas

### Desktop Packaging: **Opción 2: Tauri** (Alternativa ligera)

**¿Por qué Tauri?**

1. **Binarios Pequeños**: ~10MB vs ~100MB de Electron
2. **Mejor Performance**: Menos consumo de memoria
3. **Seguridad Nativa**: Arquitectura basada en permisos granulares
4. **WebView del Sistema**: Usa el renderizador nativo del OS

## 🏗 Arquitectura

```
┌─────────────────────────────────────────────────────────────┐
│                    Desktop App (Electron/Tauri)              │
│  ┌───────────────────────────────────────────────────────┐  │
│  │              Next.js Frontend (Port 3000)             │  │
│  │  - Interfaz de usuario                                │  │
│  │  - Configuración de espejos                           │  │
│  │  - Dashboard de monitoreo                             │  │
│  │  - Visualización de logs                              │  │
│  └───────────────────────────────────────────────────────┘  │
│                              │                               │
│                              │ HTTP API + WebSocket          │
│                              ▼                               │
│  ┌───────────────────────────────────────────────────────┐  │
│  │          File Sync Service (Port 3030)                │  │
│  │  - chokidar file watching                            │  │
│  │  - Sincronización bidireccional                       │  │
│  │  - Gestión de colas de eventos                        │  │
│  │  - Conflict resolution                               │  │
│  │  - WebSocket para notificaciones                      │  │
│  └───────────────────────────────────────────────────────┘  │
│                              │                               │
│                              ▼                               │
│  ┌───────────────────────────────────────────────────────┐  │
│  │            SQLite Database (Prisma)                    │  │
│  │  - Espejos configurados                               │  │
│  │  - Carpetas en cada espejo                            │  │
│  │  - Logs de sincronización                             │  │
│  │  - Estado de cada espejo                              │  │
│  └───────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
                    ┌────────────────┐
                    │ File System    │
                    │ - /path/1      │
                    │ - /path/2      │
                    │ - D:/backup    │
                    │ ...            │
                    └────────────────┘
```

## 📦 Instalación y Configuración

### Requisitos Previos

- **Node.js 18+** o **Bun 1.0+**
- **Git**

### Instalación

```bash
# Clonar el repositorio
git clone <repository-url>
cd my-project

# Instalar dependencias
bun install

# Configurar base de datos
bun run db:push

# Iniciar desarrollo
bun run dev
```

### Configuración

No se requiere configuración inicial. La aplicación detectará automáticamente:
- Rutas de carpetas disponibles
- Permisos del sistema
- Espacio en disco

## 💿 Empaquetado para Escritorio

### Opción 1: Usando Electron (Recomendado)

#### Instalar dependencias de Electron

```bash
# Instalar Electron y electron-builder
bun add -D electron electron-builder

# Instalar tipos de TypeScript
bun add -D @types/electron
```

#### Crear archivos de configuración de Electron

**electron/main.js** (se creará automáticamente):

```javascript
const { app, BrowserWindow } = require('electron');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  // En desarrollo, conectar al servidor Next.js
  if (process.env.NODE_ENV === 'development') {
    win.loadURL('http://localhost:3000');
    win.webContents.openDevTools();
  } else {
    win.loadFile('out/index.html');
  }
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
```

#### Configurar package.json para empaquetado

Agregar al package.json:

```json
{
  "main": "electron/main.js",
  "build": {
    "appId": "com.foldmirrorsync.app",
    "productName": "Folder Mirror Sync",
    "directories": {
      "output": "dist"
    },
    "files": [
      "electron/**/*",
      "out/**/*",
      "mini-services/**/*",
      "node_modules/**/*"
    ],
    "win": {
      "target": "nsis",
      "icon": "public/icon.ico"
    },
    "mac": {
      "target": "dmg",
      "icon": "public/icon.icns"
    },
    "linux": {
      "target": "AppImage",
      "icon": "public/icon.png",
      "category": "Utility"
    }
  }
}
```

#### Construir para cada plataforma

```bash
# Construir para Windows (ejecutar en Windows)
bun run build
bun run electron-builder --win

# Construir para macOS (ejecutar en Mac)
bun run build
bun run electron-builder --mac

# Construir para Linux (ejecutar en Linux)
bun run build
bun run electron-builder --linux
```

Los ejecutables se generarán en la carpeta `dist/`.

### Opción 2: Usando Tauri (Más ligero)

#### Instalar dependencias de Tauri

```bash
# Instalar CLI de Tauri
cargo install tauri-cli

# O usar bunx
bunx tauri init
```

#### Configurar Tauri

El comando `tauri init` creará los archivos de configuración automáticamente.

**tauri.conf.json** (configuración recomendada):

```json
{
  "$schema": "https://schema.tauri.app/config/2",
  "productName": "Folder Mirror Sync",
  "version": "1.0.0",
  "identifier": "com.foldmirrorsync.app",
  "build": {
    "beforeDevCommand": "bun run dev",
    "devUrl": "http://localhost:3000",
    "beforeBuildCommand": "bun run build",
    "frontendDist": "../out"
  },
  "app": {
    "windows": [
      {
        "title": "Folder Mirror Sync",
        "width": 1400,
        "height": 900,
        "minWidth": 800,
        "minHeight": 600
      }
    ],
    "security": {
      "csp": null
    }
  },
  "bundle": {
    "active": true,
    "targets": "all",
    "icon": [
      "icons/32x32.png",
      "icons/128x128.png",
      "icons/128x128@2x.png",
      "icons/icon.icns",
      "icons/icon.ico"
    ]
  }
}
```

#### Construir para cada plataforma

```bash
# Desarrollo (con hot reload)
bunx tauri dev

# Construir para plataforma actual
bunx tauri build

# Construir para todas las plataformas
bunx tauri build --target all
```

Los ejecutables se generarán en la carpeta `src-tauri/target/release/bundle/`.

## 🚀 Uso

### Crear un Nuevo Espejo

1. Haga clic en el botón "Crear Nuevo Espejo"
2. Ingrese un nombre para el espejo
3. Agregue las carpetas que desea sincronizar
   - Seleccione carpetas de diferentes ubicaciones/unidades
   - La aplicación mostrará el espacio disponible en cada disco
4. Haga clic en "Iniciar Sincronización"

### Monitorear Sincronización

- **Dashboard**: Vista general del estado de todos los espejos
- **Logs en Tiempo Real**: Ver cada operación de sincronización
- **Estadísticas**: Número de archivos sincronizados, últimos cambios
- **Errores y Conflictos**: Visualización clara de problemas

### Gestionar Espejos

- **Pausar/Reanudar**: Detener temporalmente la sincronización
- **Editar**: Agregar o remover carpetas del espejo
- **Eliminar**: Eliminar completamente el espejo
- **Configurar**: Opciones avanzadas (exclusiones, conflictos, etc.)

### Resolución de Conflictos

Cuando dos archivos se modifican simultáneamente en diferentes carpetas:

- **Automático**: Se sincroniza basándose en la fecha de modificación más reciente
- **Manual**: El usuario puede elegir qué versión conservar
- **Backup**: Se crea una copia del archivo reemplazado (configurable)

## 📁 Estructura del Proyecto

```
my-project/
├── src/
│   ├── app/
│   │   ├── page.tsx              # Página principal
│   │   ├── layout.tsx            # Layout de la app
│   │   ├── api/
│   │   │   └── mirrors/          # APIs de espejos
│   │   │       ├── route.ts      # CRUD de espejos
│   │   │       ├── folders/route.ts  # Gestión de carpetas
│   │   │       └── sync/route.ts     # Control de sincronización
│   │   └── globals.css
│   ├── components/
│   │   ├── ui/                   # Componentes shadcn/ui
│   │   ├── mirrors/
│   │   │   ├── MirrorList.tsx    # Lista de espejos
│   │   │   ├── MirrorCard.tsx    # Card de espejo individual
│   │   │   ├── FolderSelector.tsx # Selector de carpetas
│   │   │   ├── SyncLogs.tsx      # Logs de sincronización
│   │   │   └── CreateMirrorDialog.tsx # Dialog para crear espejo
│   │   └── dashboard/
│   │       ├── Dashboard.tsx     # Dashboard principal
│   │       └── StatsCard.tsx     # Card de estadísticas
│   ├── lib/
│   │   ├── db.ts                 # Cliente Prisma
│   │   └── utils.ts              # Utilidades
│   └── hooks/
│       ├── use-sync-status.ts    # Hook para estado de sincronización
│       └── use-socket.ts         # Hook para WebSocket
├── mini-services/
│   └── file-sync-service/        # Servicio de sincronización
│       ├── index.ts              # Entry point
│       ├── sync-manager.ts       # Lógica de sincronización
│       ├── file-watcher.ts       # File watching con chokidar
│       ├── conflict-resolver.ts  # Resolución de conflictos
│       ├── queue-manager.ts      # Gestión de colas
│       └── package.json
├── prisma/
│   ├── schema.prisma             # Schema de base de datos
│   └── dev.db                    # Base de datos SQLite
├── electron/                     # Archivos de Electron
│   ├── main.js                   # Proceso principal
│   └── preload.js                # Preload script
├── tauri/                        # Configuración de Tauri (opcional)
│   └── tauri.conf.json
├── public/
│   └── icons/                    # Iconos para empaquetado
├── README.md                     # Este archivo
├── package.json
└── tsconfig.json
```

## 🔌 API

### Espejos (Mirrors)

#### GET /api/mirrors
Obtener todos los espejos configurados.

```json
{
  "mirrors": [
    {
      "id": "uuid",
      "name": "Proyectos Importantes",
      "status": "syncing" | "idle" | "error" | "paused",
      "folders": [
        {
          "id": "uuid",
          "path": "/path/to/folder",
          "lastSync": "2024-01-15T10:30:00Z",
          "fileCount": 150,
          "totalSize": 524288000
        }
      ],
      "createdAt": "2024-01-15T09:00:00Z",
      "stats": {
        "filesSynced": 150,
        "lastSyncTime": "2024-01-15T10:30:00Z",
        "errors": 0
      }
    }
  ]
}
```

#### POST /api/mirrors
Crear un nuevo espejo.

```json
{
  "name": "Proyectos Importantes",
  "folders": [
    "/path/to/folder1",
    "/path/to/folder2",
    "D:/backup/projects"
  ]
}
```

#### PUT /api/mirrors/:id
Actualizar un espejo existente.

```json
{
  "name": "Nuevo Nombre",
  "folders": [...],
  "status": "paused" | "active"
}
```

#### DELETE /api/mirrors/:id
Eliminar un espejo.

#### POST /api/mirrors/:id/start
Iniciar la sincronización de un espejo.

#### POST /api/mirrors/:id/pause
Pausar la sincronización de un espejo.

#### POST /api/mirrors/:id/stop
Detener la sincronización de un espejo.

### Carpetas (Folders)

#### POST /api/mirrors/:id/folders
Agregar una carpeta al espejo.

```json
{
  "path": "/path/to/new/folder"
}
```

#### DELETE /api/mirrors/:id/folders/:folderId
Remover una carpeta del espejo.

### Logs de Sincronización

#### GET /api/mirrors/:id/logs
Obtener logs de sincronización de un espejo.

Query params:
- `limit`: Número de logs a retornar (default: 100)
- `offset`: Offset para paginación
- `type`: Filtrar por tipo de evento (create, update, delete, error)

```json
{
  "logs": [
    {
      "id": "uuid",
      "timestamp": "2024-01-15T10:30:00Z",
      "type": "create" | "update" | "delete" | "error" | "conflict",
      "sourceFolder": "/path/to/folder1",
      "targetFolder": "/path/to/folder2",
      "filePath": "/relative/path/to/file.txt",
      "message": "Archivo sincronizado correctamente",
      "status": "success" | "failed"
    }
  ],
  "total": 500,
  "page": 1,
  "totalPages": 5
}
```

### WebSocket

Conexión en tiempo real para recibir actualizaciones de sincronización.

**URL**: `ws://localhost:3030?XTransformPort=3030`

**Eventos emitidos**:

```typescript
// Estado de sincronización actualizado
{
  type: 'sync-status',
  mirrorId: 'uuid',
  status: 'syncing' | 'idle' | 'error' | 'paused',
  progress: {
    totalFiles: 1000,
    syncedFiles: 750,
    percentage: 75
  }
}

// Nuevo log de sincronización
{
  type: 'sync-log',
  mirrorId: 'uuid',
  log: {
    id: 'uuid',
    timestamp: '2024-01-15T10:30:00Z',
    type: 'create',
    filePath: '/relative/path/to/file.txt',
    status: 'success'
  }
}

// Error en sincronización
{
  type: 'sync-error',
  mirrorId: 'uuid',
  error: {
    message: 'Error al sincronizar archivo',
    filePath: '/relative/path/to/file.txt',
    details: 'Permission denied'
  }
}

// Conflicto detectado
{
  type: 'conflict-detected',
  mirrorId: 'uuid',
  conflict: {
    id: 'uuid',
    filePath: '/relative/path/to/file.txt',
    versions: [
      {
        folderPath: '/path/to/folder1',
        modifiedAt: '2024-01-15T10:00:00Z'
      },
      {
        folderPath: '/path/to/folder2',
        modifiedAt: '2024-01-15T10:05:00Z'
      }
    ]
  }
}
```

## 🔒 Seguridad

- **Validación de Rutas**: Se valida que las rutas estén dentro de directorios permitidos
- **Permisos**: La aplicación solicita permisos explícitos para acceder a carpetas
- **Sin Datos en la Nube**: Toda la sincronización es local, sin servidores externos
- **Logs Privados**: Los logs se almacenan localmente en la base de datos SQLite

## 🐛 Solución de Problemas

### Los archivos no se sincronizan

1. Verifique que el espejo esté activo (no pausado)
2. Verifique que el servicio de sincronización esté ejecutándose (Port 3030)
3. Revise los logs de error en el dashboard
4. Asegúrese de tener permisos de lectura/escritura en todas las carpetas

### Conflictos frecuentes

1. Configure la estrategia de resolución de conflictos
2. Use timestamps o nombres diferentes para archivos que se modifican simultáneamente
3. Habilite backups automáticos para preservar versiones

### Rendimiento lento

1. Reduzca el número de espejos activos simultáneamente
2. Use exclusiones para ignorar archivos temporales (.tmp, cache, node_modules)
3. Considere dividir espejos muy grandes en varios espejos más pequeños

## 📄 Licencia

Este proyecto es de código abierto y está disponible bajo la licencia MIT.

## 🤝 Contribuciones

Las contribuciones son bienvenidas. Por favor:
1. Fork el proyecto
2. Cree una rama para su característica (`git checkout -b feature/AmazingFeature`)
3. Commit sus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abra un Pull Request

## 📧 Soporte

Para reportar bugs o solicitar características, abra un issue en el repositorio del proyecto.

---

**Desarrollado con ❤️ por ZairtreSoft usando Next.js, Bun, y Electron/Tauri**
