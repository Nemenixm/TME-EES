// Network-only: never cache logins, API responses, passwords, exports or counts.
// A worker is only used to support installability and communicate loss of connection.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||event.request.mode!=='navigate'||new URL(event.request.url).origin!==self.location.origin)return;
  event.respondWith(fetch(event.request).catch(()=>new Response('<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Registro EES · Sin conexión</title><body style="font:16px system-ui;color:#30251e;background:#fff7ef;padding:32px"><h1>Sin conexión al servidor</h1><p>Registro EES necesita conexión para consultar y sincronizar las operaciones. No se ha cargado ningún dato antiguo.</p><a href="/descargar">Volver a la página de acceso</a><p>Comprueba tu conexión y recarga la página.</p></body></html>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})));
});
