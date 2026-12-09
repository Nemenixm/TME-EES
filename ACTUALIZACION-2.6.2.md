# Registro EES 2.6.2

- Conserva el icono TME EES de la versión 2.6.1 en los dos manifiestos de instalación.
- Añade una pantalla de arranque naranja con el mismo logo en trabajador y coordinador. La pantalla se retira al preparar la interfaz; no indica que los registros ya estén sincronizados.
- El fondo de arranque nativo se configura en el manifiesto. El sistema operativo y el navegador controlan la presentación nativa; en iOS puede variar.
- Sin cambios en dependencias, configuración ni esquema SQL.

Detén la versión anterior, conserva `.env`, copia los archivos actualizados y ejecuta `npm.cmd start`. En una carpeta nueva instala primero las dependencias con `npm.cmd install`. Recarga con Ctrl+F5. Si un icono instalado antiguo no cambia, desinstala solo el acceso directo/PWA y vuelve a instalarlo desde `/descargar`. No elimines datos locales mientras haya conteos pendientes.
