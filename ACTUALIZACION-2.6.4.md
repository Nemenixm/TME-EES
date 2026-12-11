# Registro EES 2.6.4 — Excel

Actualización de la 2.6.3, sin migración SQL ni cambios en la autenticación.

## Qué cambia

- Resumen: incluye día y hora de llegada real del registro de desembarque. Agrupa por día de conteo, operación, barco y llegada; si se desconoce la llegada, no se inventa una hora ni se fusionan llegadas desconocidas. El día del conteo se conserva en esta hoja de resumen. En embarque no existe llegada de barco asociada.
- Embarque por hora: solo día, hora de inicio, hora de fin y EES. Se elimina el subtotal lateral «EES visibles».
- Todos los registros, Desembarque y hojas por barco: se retiran día/hora de conteo, aviso ID, día/hora de guardado, estado y último cambio por. Permanecen ID, trabajador, operación, barco, día/hora de llegada, cantidades, total y fechas de modificación/eliminación. Los registros de embarque no tienen día ni hora de llegada; sus fechas y franjas están en «Embarque por hora» y en el resumen. No se eliminan campos de la base de datos.
- Los registros eliminados permanecen en rojo; los editados, en azul. Los eliminados no suman en los totales ni en las estadísticas. Se conserva el historial de cambios y la hoja de avisos.
- Cada una de las tres hojas finales (EES, sin cartel y con cartel) incluye un gráfico de columnas nativo de Excel debajo del ranking, enlazado a las celdas de la tabla. Los barcos sin registros no intervienen en los máximos y mínimos; su barra es cero, diferenciada mediante la clasificación «Sin registros» en la tabla.

## Actualización del servidor

1. Asegúrate de que no hay pulsaciones pendientes de sincronización, haz una copia de seguridad de la carpeta y la base de datos, y detén el servicio con tu procedimiento habitual.
2. Sustituye el código por el de esta versión, conservando el `.env` privado. No borres la base de datos ni modifiques las claves.
3. En la carpeta que contiene `package.json`, ejecuta `npm install` (Windows PowerShell: `npm.cmd install`). JSZip, que ya es una dependencia transitiva habitual de ExcelJS, figura ahora como dependencia explícita.
4. Reinicia el servicio con tu procedimiento habitual (`npm start` o `npm.cmd start` si lo ejecutas manualmente). No hace falta `db:init` si vienes de la 2.6.3.
5. En el coordinador, descarga un Excel nuevo; los archivos descargados anteriormente no cambian.

## Verificación

Las 20 pruebas unitarias, incluidas las nuevas comprobaciones de columnas, agrupación por llegada y estructura OOXML de los gráficos, pasan. La descarga completa con ExcelJS y PostgreSQL real no se ha ejecutado en el entorno de creación, porque la instalación de dependencias de npm está bloqueada por la red. Antes de desplegar definitivamente, prueba una descarga en tu instalación y abre las tres hojas de estadísticas en Excel. Comprueba también un registro editado y otro eliminado.
