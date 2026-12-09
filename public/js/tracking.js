(()=>{
  const triggers=[...document.querySelectorAll('.tracking-open')];if(!triggers.length)return;
  const isIos=/iPhone|iPad|iPod/i.test(navigator.userAgent);
  const providers={
    marine:{name:'MarineTraffic',url:'https://www.marinetraffic.com/en/ais/home/centerx:-5.47/centery:36.01/zoom:10'},
    passenger:{name:'PASSajero',url:isIos?'https://apps.apple.com/es/app/passajero/id6443731156':'https://play.google.com/store/apps/details?id=com.apba.pasajero'},
    vessel:{name:'VesselFinder',url:'https://www.vesselfinder.com/'},
    myship:{name:'MyShipTracking',url:'https://www.myshiptracking.com/'}
  };
  const preferenceKey='ees.tracking.preferred.v2';
  let preferred='marine';
  try{const saved=localStorage.getItem(preferenceKey);if(Object.hasOwn(providers,saved))preferred=saved;}catch{}
  const makeLink=()=>{const a=document.createElement('a');a.target='_blank';a.rel='noopener noreferrer';a.className='button secondary tracking-external';return a;};
  const shortcuts=triggers.map(button=>{const a=makeLink();const group=document.createElement('div');group.className='tracking-shortcuts';button.before(group);group.append(button,a);return a;});
  const dialog=document.createElement('dialog');dialog.id='trackingDialog';dialog.setAttribute('aria-labelledby','trackingTitle');
  dialog.innerHTML=`<div class="tracking-head"><div><small>ESTRECHO DE GIBRALTAR</small><h2 id="trackingTitle">Mapa de barcos</h2></div><button type="button" class="secondary" id="trackingClose">Cerrar ×</button></div><div class="tracking-choice"><label for="trackingProvider">Mi servicio de seguimiento<select id="trackingProvider"><option value="marine">MarineTraffic</option><option value="passenger">PASSajero</option><option value="vessel">VesselFinder</option><option value="myship">MyShipTracking</option></select></label><div id="trackingPreferredLink"></div><p class="tracking-caption">Preferencia guardada solo en este navegador. Si el móvil admite la asociación, el enlace puede abrir la aplicación nativa. En PASSajero se abre su ficha oficial: Google Play en Android o App Store en iPhone/iPad.</p><details class="tracking-all"><summary>Otros servicios de seguimiento</summary><div id="trackingOtherLinks"></div></details><p id="trackingPreferenceStatus" class="tracking-caption" role="status"></p></div><h3>Mapa integrado · Shyppy</h3><p id="trackingStatus" role="status"></p><div id="trackingFrameSlot"></div><p class="tracking-caption">Actualización del widget cada 5 minutos. Comprueba la antigüedad de cada posición AIS; puede no estar disponible. Solo informativo, no para navegación, seguridad ni decisiones de cumplimiento.</p><p class="tracking-caption"><a href="https://shyppy.cy/vessel-widget" target="_blank" rel="noopener noreferrer">Live AIS by Shyppy</a> · Mapa gratuito de la flota seleccionada.</p>`;
  document.body.append(dialog);
  const select=dialog.querySelector('#trackingProvider'), preferredLink=makeLink(), otherLinks=dialog.querySelector('#trackingOtherLinks');
  dialog.querySelector('#trackingPreferredLink').append(preferredLink);
  function updateLink(a,key,short=false){const p=providers[key];a.href=p.url;a.textContent=(short?'':'Abrir ')+p.name+' ↗';a.setAttribute('aria-label','Abrir '+p.name+' en otra pestaña o aplicación');}
  function renderPreference(){select.value=preferred;shortcuts.forEach(a=>updateLink(a,preferred,true));updateLink(preferredLink,preferred);otherLinks.replaceChildren();for(const key of Object.keys(providers)){if(key===preferred)continue;const a=makeLink();updateLink(a,key);otherLinks.append(a);}}
  renderPreference();
  select.addEventListener('change',()=>{if(!Object.hasOwn(providers,select.value))return;preferred=select.value;let saved=true;try{localStorage.setItem(preferenceKey,preferred);}catch{saved=false;}renderPreference();dialog.querySelector('#trackingPreferenceStatus').textContent=saved?'Preferencia guardada en este navegador.':'Preferencia aplicada solo durante esta sesión.';});
  const slot=dialog.querySelector('#trackingFrameSlot'), status=dialog.querySelector('#trackingStatus');
  let generation=0, opener=null, controller=null;
  async function open(button){
    if(dialog.open)return;opener=button;const g=++generation;slot.replaceChildren();status.textContent='Cargando configuración…';dialog.showModal();controller=new AbortController();
    try{
      const response=await fetch('/api/tracking',{cache:'no-store',signal:controller.signal});
      if(!response.ok)throw Error(response.status===401?'Sesión caducada. Vuelve a entrar.':'No se pudo consultar la configuración.');
      const data=await response.json();if(g!==generation||!dialog.open)return;
      if(!data.configured){status.textContent='Mapa integrado sin configurar. Puedes utilizar los enlaces anteriores sin configurar ninguna API. Para activar Shyppy, añade SHYPPY_WIDGET_URL al archivo .env y reinicia.';return;}
      const url=new URL(data.url);if(url.protocol!=='https:'||!['shyppy.cy','www.shyppy.cy','shyppynew.vercel.app'].includes(url.hostname))throw Error('Dirección de mapa no válida.');
      const frame=document.createElement('iframe');frame.title='Mapa AIS de ferris — Shyppy';frame.src=url.href;frame.referrerPolicy='no-referrer';frame.style.cssText='display:block;width:100%;height:clamp(280px,62dvh,650px);border:1px solid #eed8c5;border-radius:12px;background:#fff';slot.append(frame);
      status.textContent='Mapa externo de la flota. Si no carga, utiliza tu servicio preferido.';
    }catch(error){if(g===generation&&dialog.open)status.textContent=error.message||'Mapa no disponible.';}
  }
  triggers.forEach(b=>b.addEventListener('click',()=>open(b)));
  dialog.querySelector('#trackingClose').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{generation++;controller?.abort();slot.replaceChildren();opener?.focus();});
})();
