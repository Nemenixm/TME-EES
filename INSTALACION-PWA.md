# Registro EES 2.6 · Página de descarga

Esta versión conserva la aplicación 2.5.2 y añade una página de instalación web (PWA) para trabajadores y coordinadores. No cambia la base de datos ni las dependencias.

## Actualizar
1. Detén el servidor anterior (`Ctrl+C`). Conserva una copia de la carpeta y de la base de datos.
2. Descomprime este ZIP. Copia el `.env` anterior junto a `package.json`. Si utilizas una carpeta nueva, ejecuta `npm.cmd install`. Si has reemplazado los archivos de la instalación anterior conservando `node_modules`, no hace falta volver a instalar.
3. Ejecuta `npm.cmd start`. No hace falta `db:init` si ya funcionaba la versión 2.5.x.
4. Abre `http://localhost:3000/descargar` (ajusta el puerto si es diferente).

## Instalar
- Trabajador: página `/descargar/trabajador`, manifiesto propio, abre `/` (acceso por clave diaria).
- Coordinador: página `/descargar/coordinador`, manifiesto propio, abre `/coordinador` (contraseña permanente).
- Android/Chrome: pulsa Instalar aplicación y acepta el diálogo; si no aparece, usa el menú del navegador.
- iPhone/Safari: Compartir > Añadir a pantalla de inicio > Abrir como app web si aparece > Añadir.
- Windows/Chrome o Edge: Instalar aplicación o menú del navegador > instalar esta página como aplicación.
- Si el dispositivo no admite instalación, puede usar Abrir en navegador.

No se distribuyen archivos APK/EXE ni el código fuente a los trabajadores. Todos se conectan a la misma instancia de Node.js y PostgreSQL. Las operaciones requieren conexión. El service worker no almacena datos de operaciones, claves o Excel en caché.

## Probar desde el móvil
En una red privada de confianza, conecta el PC y el móvil al mismo Wi-Fi. Ejecuta `ipconfig` en PowerShell y busca la IPv4 del adaptador activo. Abre `http://IP_DEL_PC:3000/descargar` en el teléfono. Mantén el servidor encendido. Si Windows pide permiso de firewall, permite solo redes privadas de confianza. Esta prueba HTTP permite navegar, pero no garantiza instalar una PWA: usa HTTPS válido para instalar en móviles. `localhost` en el móvil se refiere al propio móvil, no al PC.

## Compartir con todo el equipo
La página no está publicada en Internet. El administrador debe desplegar una única instancia en un servidor autorizado, accesible desde los dispositivos y con HTTPS válido (o infraestructura interna autorizada). Comparte `https://TU-DOMINIO/descargar` por WhatsApp o correo. No abras puertos del PC a Internet ni publiques el archivo `.env`. Antes de producción, rota las claves expuestas en capturas anteriores, revisa seguridad, dependencias, control de acceso y copias de seguridad; configura el modo de producción y HTTPS correctamente. La PWA no sustituye estas tareas. No es necesario pagar una tienda de apps; el alojamiento podría tener coste.

## Pruebas
Diez pruebas unitarias originales, comprobaciones estáticas de manifiestos e iconos y prueba de interfaz de escritorio/móvil con contenido local y evento de instalación simulado. No se pudo verificar el servidor real, el registro del service worker en un navegador navegando al servidor ni la instalación nativa en dispositivos reales: el entorno bloquea navegación a direcciones de prueba. Verifica estas funciones antes del uso laboral.
