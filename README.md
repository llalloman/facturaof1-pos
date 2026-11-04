# FacturaOF1 POS

Repositorio independiente del cliente POS Electron + React para operación
online/offline. La confirmación definitiva de ventas, inventario y efectos
fiscales ocurre en `facturaof1-back`.

```powershell
npm ci
npm run build
npm run build:electron
```

En Windows, `build:electron` genera el instalador NSIS y la version portable en
`dist-electron/`. El build de Vite debe ejecutarse antes del empaquetado.
Si Windows no permite escribir en la cache global de Electron, usar una cache
local ignorada por Git:

```powershell
$env:ELECTRON_CACHE = (Join-Path (Get-Location).Path '.cache\electron')
$env:ELECTRON_BUILDER_CACHE = (Join-Path (Get-Location).Path '.cache\electron-builder')
npm run build:electron
```

El instalador es un artefacto local sin firma de codigo. Antes de distribuirlo,
probar el inicio de la app, SQLite y la sincronizacion contra el API previsto.
