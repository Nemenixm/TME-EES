# Registro EES 2.5 — conteo compartido

## Actualización conservando tu instalación 2.4

1. Hazlo entre operaciones, preferiblemente al cambio de hora de embarque. Sincroniza todos los móviles y finaliza los desembarques abiertos en 2.4. Los registros guardados se conservan; los borradores locales de versiones anteriores NO se importan ni se fusionan automáticamente. Si quedan pendientes, recupéralos antes de actualizar.
2. Detén el servidor con Ctrl+C. Haz copia de seguridad de PostgreSQL y de la carpeta anterior. No ejecutes dos versiones sobre la misma base de datos.
3. Descomprime en una carpeta nueva. Copia el `.env` anterior (incluida la configuración SHYPPY_WIDGET_URL) junto a `package.json` en `barcos-coches-app`.
4. Abre esa carpeta en Visual Studio Code. Ejecuta en la terminal, uno por uno:

```powershell
npm.cmd install
npm.cmd run db:init
npm.cmd start
```

La migración `db:init` es obligatoria. Añade columnas e índices para sincronización, borrado lógico y auditoría. No vacía las tablas. Si falla, no continúes hasta resolverlo. En una instalación de prueba sin datos reales, utiliza otra base de datos o una copia de la anterior.

Alternativa: tras las copias de seguridad, copia el contenido de `barcos-coches-app` del ZIP sobre tu carpeta 2.4. No contiene `.env` ni `node_modules`; las dependencias no cambian. Ejecuta `npm.cmd run db:init` y `npm.cmd start`.

Abre http://localhost:3000 y http://localhost:3000/coordinador. Recarga con Ctrl+F5, o cierra y vuelve a abrir la página en el móvil. La cabecera indica v2.5. No uses Go Live.

## Conteos compartidos

- Todos los dispositivos consultan el mismo servidor y la misma base de datos. El trabajador consulta cambios cada segundo aproximadamente (no WebSocket); el coordinador cada dos segundos. Si la página está en segundo plano, el navegador puede retrasar el refresco. Los móviles deben usar la IP o URL de ese servidor, no su propio localhost. En una prueba LAN, usa la misma Wi-Fi y un firewall configurado para la red privada; en producción usa HTTPS.
- Un único conteo activo por barco; se admiten varios barcos diferentes a la vez. Tras finalizar una llegada, se puede abrir otra del mismo barco. Añadir un barco ya activo abre el existente. Si hay un único aviso pendiente compatible se vincula internamente; si hay varios, abre el aviso correcto desde Avisos. El cierre es global, no individual.
- Embarque: un conteo EES compartido por hora. La hora se basa en el servidor y las últimas 48 horas compartidas están disponibles para correcciones. El Excel conserva todo el histórico, incluidos los registros independientes antiguos. Una franja que ya tenía registros v2.4 no se fusiona con el nuevo contador; por eso conviene actualizar al cambio de hora.
- Cada pulsación se aplica con una transacción y bloqueo de fila de PostgreSQL. Un UUID por pulsación permite reintentar sin repetirla. Los totales no se vuelven negativos. Las pulsaciones sin confirmar se conservan localmente si hay almacenamiento y se reintentan con conexión. Si el servidor rechaza una pulsación (por ejemplo, se finalizó el barco desde otro móvil), se muestra un error: revisa el conteo con el coordinador. No se garantiza el funcionamiento sin conexión; evita cerrar con pendientes. Usa una sola pestaña por trabajador y navegador.
- Por compañía/Por barco es una preferencia de presentación local. El identificador de llegada nunca cambia. Se muestra también el nombre del barco en pequeño al elegir compañía, para distinguir dos ferris de la misma compañía. Se usan las nueve relaciones solicitadas. Los botones son − y +1, redondos, con efecto de pulsado.
- La persona que finaliza debe verificar con sus compañeros que no quedan vehículos ni pulsaciones pendientes. El servidor no puede distinguir si dos trabajadores cuentan físicamente el mismo coche: organiza el reparto de vehículos.

## Coordinador y Excel

- Botón Copiar clave junto al código diario. Tablas con un máximo de 15 filas por página y navegación. Las casillas de selección de registros se conservan al cambiar de página. Borrado individual o múltiple previa confirmación.
- Editar permite corregir las cantidades, la llegada y los campos históricos de barco/fecha de conteo. En registros compartidos no se permite cambiar barco o franja, porque identifican el conteo común. Una revisión evita sobrescribir cambios concurrentes: vuelve a abrir el editor si otro usuario modificó el registro.
- El borrado es lógico; las filas nunca se eliminan físicamente. Se excluyen de totales vigentes y estadísticas, pero permanecen en las hojas de detalle del Excel con fondo rojo claro. Los registros editados tienen fondo azul claro (si después se eliminan prevalece el rojo). La hoja Historial de cambios contiene los valores anteriores y posteriores de cada edición/eliminación. Los registros de pulsaciones y su autor se conservan en `count_events` en PostgreSQL.
- Las tres últimas hojas son Estadística EES, Estadística sin cartel y Estadística con cartel: clasificación por total de vehículos de desembarque de cada categoría, con máximo, mínimo, empates y distinción entre cero y ausencia de registros. Se incluyen registros vigentes de todo el histórico. El XLSX descargado es una copia; para datos nuevos, descárgalo de nuevo.
- El mapa gratuito de Shyppy se mantiene. No requiere contratar una API; consulta SEGUIMIENTO-AIS.md. La cuenta atrás de llegada automática no forma parte de esta actualización.

## Prueba antes de utilizar en servicio

1. En una base de pruebas, inicia dos sesiones de trabajador independientes y una de coordinador. Abre Nápoles desde un trabajador, marca llegada y suma 2 EES; el otro debe mostrar 2. Cambia la vista a compañía en un solo móvil, suma 1 y verifica que ambos muestran 3; resta 1 y confirma 2.
2. Añade Poeta y cambia entre los dos barcos. Finaliza uno y comprueba que se cierra en ambos móviles. Comprueba los avisos.
3. En embarque suma desde ambos móviles y verifica que ven el mismo total, sin sumar dos veces el mismo vehículo. Prueba el cambio de hora.
4. Edita un registro desde el coordinador mientras otro móvil lo visualiza; verifica el cambio. Selecciona dos filas para eliminar, descarga el Excel y confirma filas azules y rojas, historial, totales sin eliminados y las tres hojas finales.
5. Comprueba que cada tabla tiene como máximo 15 filas de previsualización, que se copia la clave y que el mapa sigue abriendo.

Validación del paquete: sintaxis de todos los archivos JavaScript y 10 pruebas unitarias aprobadas. Prueba de interfaz Chromium a 390 px con dos sesiones y API/almacenamiento simulados: conteos, etiquetas locales, embarque, paginación, edición, borrado múltiple y fallback de copia. No se pudo instalar las dependencias en este entorno (fallo DNS de npm), por lo que la migración/SQL, concurrencia real de PostgreSQL, portapapeles real y exportación XLSX deben validarse en tu instalación. Antes de publicar, revisa `npm audit`, usa HTTPS, protege `.env` y sustituye los secretos expuestos durante pruebas. No cambies la clave de cifrado de una base existente sin plan de migración, ya que las contraseñas diarias antiguas quedarían indescifrables.
