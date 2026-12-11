# Registro EES v2.6

Aplicación de operaciones portuarias: Node.js 20+, Express, PostgreSQL, ExcelJS. Interfaz móvil blanca y naranja, con acceso independiente de trabajador y coordinador. Clave diaria a las 05:30 (horario peninsular español).

**Actualización y pruebas:** [ACTUALIZACION.md](ACTUALIZACION.md). Lee la advertencia sobre los conteos de la versión 2.4 antes de migrar.

## Arranque

Copia el `.env` de tu instalación anterior junto a `package.json`. Para una instalación nueva, crea una base PostgreSQL, copia `.env.example` a `.env` y configura la URL de conexión, las claves de seguridad y la contraseña de coordinador. No compartas ese archivo.

```powershell
npm.cmd install
npm.cmd run db:init
npm.cmd start
```

Trabajador: http://localhost:3000 · Coordinador: http://localhost:3000/coordinador. En móviles, usa la IP o URL del servidor. No utilices Live Server. El mapa de seguimiento sigue usando la configuración descrita en [SEGUIMIENTO-AIS.md](SEGUIMIENTO-AIS.md).

Pruebas unitarias: `npm.cmd test`.

## Página de instalación

Abre http://localhost:3000/descargar. Consulta [INSTALACION-PWA.md](INSTALACION-PWA.md) para instalar en móvil o PC y publicar con HTTPS.

### v2.6.3
Icono TME EES para trabajador, coordinador y página de descarga. Sin cambios en dependencias, configuración ni base de datos. Para actualizar, conserva `.env` y `node_modules`, detén el servidor, copia los archivos y ejecuta `npm.cmd start`. Los iconos de instalaciones anteriores pueden tardar en actualizarse; si no cambian, reinstala el acceso directo.

### v2.6.4 — Exportación Excel
[Guía de actualización](ACTUALIZACION-2.6.4.md). Incluye JSZip como dependencia explícita para gráficos nativos de Excel. Ejecuta `npm install` antes de reiniciar. No cambia el esquema de PostgreSQL.
