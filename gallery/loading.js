// The menu is assembled from several catalogues. Never reveal a partial menu.
const galleryLoading=(()=>{
 const root=document.documentElement;
 let generation=0, current='', cancel;
 function busy(value){
   root.classList.toggle('is-loading',value);
   document.body.setAttribute('aria-busy',String(value));
 }
 function visibleImages(){
   const scope=document.querySelector('dialog[open]')||document;
   return [...scope.querySelectorAll('img')].filter(img=>{
     if(img.complete||!img.getClientRects().length)return false;
     const r=img.getBoundingClientRect();
     return r.bottom>=0&&r.right>=0&&r.top<innerHeight&&r.left<innerWidth;
   });
 }
 function finish(){
   cancel?.();cancel=null;
   current=location.hash;
   busy(false);
 }
 function check(id){
   if(id!==generation)return;
   const pending=visibleImages();
   if(!pending.length){finish();return}
   busy(true);
   const events=new AbortController();
   let frame;
   function update(){
     if(frame)return;
     frame=requestAnimationFrame(()=>{
       if(id!==generation)return;
       events.abort();check(id);
     });
   }
   cancel=()=>{events.abort();cancelAnimationFrame(frame)};
   for(const img of pending){
     for(const type of ['load','error'])img.addEventListener(type,update,{signal:events.signal});
     img.loading='eager';
     if(img.complete)update();
   }
 }
 function run(render){
   const id=++generation;
   cancel?.();cancel=null;
   let result;
   try{result=render()}catch(error){finish();throw error}
   current=location.hash;
   if(result?.then){
     busy(true);
     return result.finally(()=>check(id));
   }
   check(id);
   return result;
 }
 // Card and graph navigation also use pushState/replaceState without hashchange.
 new MutationObserver(()=>{
   if(current!==location.hash&&!root.classList.contains('is-loading'))run(()=>{});
 }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['src']});
 return {run,finish};
})();
