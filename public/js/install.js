(()=>{
  const button=document.getElementById('install'),status=document.getElementById('installStatus'),help=document.getElementById('help'),note=document.getElementById('connectionNote');
  if(!button)return;
  let pending=null;
  const ios=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const android=/Android/i.test(navigator.userAgent);
  const platform=ios?'ios':android?'android':'desktop';
  help.querySelector(`[data-platform="${platform}"]`)?.classList.add('recommended');
  const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  function installed(){pending=null;button.hidden=true;status.textContent='Aplicación abierta en modo instalado. Puedes entrar a tu panel.';}
  function instructions(){
    status.textContent=ios?'En Safari, pulsa Compartir y después Añadir a pantalla de inicio.':android?'En Chrome, abre el menú ⋮ y elige Instalar aplicación o Añadir a pantalla de inicio.':'En Chrome o Edge, usa el icono de instalación de la barra de direcciones o la opción de instalar esta página como aplicación del menú.';
    if(!window.isSecureContext)status.textContent='Esta dirección no es HTTPS. Puedes abrir el panel en el navegador; para instalar la aplicación utiliza una dirección HTTPS válida.';
    help.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'});
  }
  window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();pending=event;button.hidden=false;status.textContent='Todo listo. Pulsa Instalar aplicación.';});
  window.addEventListener('appinstalled',()=>{pending=null;button.hidden=true;status.textContent='Instalación completada. Busca el icono de Registro EES en tu dispositivo.';});
  button.addEventListener('click',async()=>{
    if(standalone()){installed();return;}
    if(!pending){instructions();return;}
    const event=pending;pending=null;button.disabled=true;
    try{await event.prompt();const result=await event.userChoice;if(result.outcome==='accepted'){status.textContent='Instalación aceptada. Comprueba el icono de Registro EES en tu dispositivo.';}else{status.textContent='Instalación cancelada. Puedes volver a intentarlo desde el menú del navegador.';}}
    catch{instructions();}finally{button.disabled=false;}
  });
  if(standalone())installed();
  if(!window.isSecureContext){note.classList.add('warning');note.textContent='Estás usando HTTP sin HTTPS. En otros dispositivos podrás probar el panel desde el navegador, pero la instalación como app requiere HTTPS.';}
  else if('serviceWorker' in navigator){navigator.serviceWorker.register('/sw.js',{scope:'/'}).catch(()=>{/* Manual installation remains available when the browser supports it. */});}
})();
