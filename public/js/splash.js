(()=>{
  const root=document.documentElement;
  if(!root.classList.contains('ees-starting'))return;
  const splash=document.getElementById('ees-splash');
  if(!splash){root.classList.remove('ees-starting');return;}
  const start=performance.now();
  let finished=false;
  const finish=()=>{
    if(finished)return;finished=true;
    splash.classList.add('ees-leaving');
    setTimeout(()=>{root.classList.remove('ees-starting');splash.remove();},200);
  };
  // Always allow access even if the image or another resource fails.
  const fallback=setTimeout(finish,2300);
  const img=splash.querySelector('img');
  const ready=()=>{
    clearTimeout(fallback);
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(finish,Math.max(0,(reduced?0:450)-(performance.now()-start)));
  };
  if(!img||img.complete)ready();
  else{img.addEventListener('load',ready,{once:true});img.addEventListener('error',ready,{once:true});}
  window.addEventListener('pagehide',()=>{root.classList.remove('ees-starting');splash.remove();},{once:true});
})();
