# Registro EES 2.4 · mapa gratuito de Shyppy

1. Abre https://shyppy.cy/vessel-widget y pega los IMO: `9080015,7803190,9281322,7901760,9112777,8208763,8000226,9243423,9112765`.
2. Título: Ferris del Estrecho. Tema claro. Activa la lista de barcos si te interesa. Revisa las posiciones y sus fechas en Preview.
3. Pulsa Copy code. Pega el código en un editor de texto local. Copia solo la dirección HTTPS entre las comillas del atributo src del iframe (no el HTML entero).
4. Detén la aplicación, respalda la carpeta y copia los archivos de esta versión. Conserva .env y node_modules. Si es una carpeta nueva, ejecuta npm.cmd install. Añade a .env `SHYPPY_WIDGET_URL=` seguido de la dirección copiada (en una sola línea, entre comillas dobles si lo deseas). No necesita API key. La antigua clave VesselFinder no se utiliza.
5. Ejecuta npm.cmd start y recarga con Ctrl+F5. En trabajador y coordinador abre Mapa de barcos. No requiere migración si vienes de v2.2 o v2.3.

El widget es gratis para hasta 50 barcos, según https://shyppy.cy/vessel-widget y sección 10 de https://shyppy.cy/legal/terms.html. Conserva el crédito Live AIS by Shyppy. Los datos se refrescan cada cinco minutos, pero pueden faltar o estar desactualizados. No usar para navegación, seguridad o cumplimiento. El widget permite seguir una lista de IMO, no garantiza un filtro dinámico por dirección del viaje. No se ha comprobado el iframe generado real ni la cobertura actual de todos los ferris. Sin URL configurada muestra instrucciones, nunca posiciones simuladas.
