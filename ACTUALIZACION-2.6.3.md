# Registro EES 2.6.3

## Cambios
- Clave de turno de seis cifras (incluidos ceros iniciales), generada con aleatoriedad criptográfica. Teclado numérico en móvil; el icono del coordinador copia las seis cifras.
- Al iniciar esta versión, si la clave del turno vigente tiene letras, se reemplaza una sola vez por una numérica. Las filas de días anteriores y las sesiones vigentes no se invalidan por ese reemplazo. Consulta y distribuye la nueva clave para los siguientes accesos. En adelante rota a las 05:30 (hora peninsular española). No cambia la contraseña permanente del coordinador.
- Las sesiones de trabajador y coordinador se validan en el servidor hasta las 05:30 del siguiente turno, con horario de verano/invierno. El trabajador recupera su sesión al abrir de nuevo el icono instalado. Los errores transitorios de red no se tratan como cierre de sesión; el botón Salir sigue cerrando la sesión. Los navegadores pueden borrar sus cookies (por ejemplo, en modo privado). El mismo navegador conserva una sola sesión de rol, como en las versiones anteriores.
- Tablas del coordinador: columnas de día, hora y EES con anchuras independientes; fichas responsivas para avisos y registros en pantallas de hasta 980 px. Se conservan paginación, edición, selección, colores de auditoría, filtros y descarga de Excel. El filtro de día sigue refiriéndose a la llegada, como antes, y se etiqueta correctamente.
- Protección local frente a intentos de acceso repetidos: 12 fallos/intentos pendientes por IP y rol en 5 minutos. En despliegues con varios procesos, conviene complementar con limitación en el proxy y revisar que la IP de cliente se determina correctamente.

## Actualización del servidor existente
1. Fuera de una operación activa, comprueba que los móviles están sincronizados y haz copia de seguridad de PostgreSQL y del directorio de la aplicación.
2. Detén el proceso Node.js con el método habitual de tu servidor. Descomprime y copia el contenido de `barcos-coches-app` sobre la instalación, manteniendo el `.env` real, los secretos, la URL del mapa, el dominio y `node_modules`. No sustituyas `.env` por `.env.example`.
3. No hay cambios en el esquema ni en las dependencias respecto a 2.6.2; no es necesario `db:init` ni volver a instalar dependencias si conservas `node_modules`. Si usas una carpeta limpia, ejecuta `npm install` (`npm.cmd install` en PowerShell).
4. Reinicia el servicio con el método habitual (si se ejecuta manualmente: `npm start`, o `npm.cmd start` en Windows). No cambies HTTPS ni la configuración de proxy.
5. Entra por el enlace habitual. Actualiza la página (Ctrl+F5 en PC; en móvil cierra y vuelve a abrir la PWA). Distribuye la nueva clave numérica. Verifica una sesión de cada rol y realiza una prueba sin afectar a los datos de trabajo.

## Validación
16 pruebas unitarias superadas; sintaxis JS validada. Interfaz real renderizada con respuestas API simuladas en Chromium a 320, 390, 768, 1024 y 1440 px, sin desbordamiento horizontal en las tablas probadas. Comprobada la vuelta al login del coordinador tras una respuesta 401 simulada. No se ha probado la migración de la clave ni las cookies contra PostgreSQL/HTTPS de tu servidor; tampoco se ha probado una PWA instalada en Android/iOS real. La actualización no se ha publicado automáticamente.
