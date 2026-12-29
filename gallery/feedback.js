function discussionId(x,code){
   let id=x.cat==='radio'?'radio/'+code:(code==='stands-7748ff0489'?7:x.raw?.mediaSet===10?10:x.m)+'/'+x.cat+'/'+code;
   if(x.cat==='postcards')id='postcards/'+code.replace(/^postcard-/,'');
   if(x.cat==='sheets'&&code.startsWith('map-')){
     const rows={0:[69,69,68,68,70,70],1:[127,127,129,129],2:[174,174,177,177],3:[271,271,270,272,272],4:[424,424,423,421,421],5:['RM-Лицо','RM-Лицо']};
     const sheet=rows[x.m]?.[Number(code.split('-').pop())];
     if(sheet!==undefined)id=x.m+'/sheets/sheet'+sheet;
   }
   return id;
}
async function discussionKey(id){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id));
 return Array.from(new Uint8Array(bytes).slice(0,8),v=>v.toString(16).padStart(2,'0')).join('');
}
// One GitHub discussion per component, including both sides and catalogue aliases.
const feedback=(()=>{
 const origin='https://giscus.app',repo='backskin/atomic-odyssey';
 const box=document.getElementById('feedback'),toggle=document.getElementById('discuss');
 const keyName='giscus-session',routeName='ao-feedback-route';
 let current=null,frame=null,stamp=0,timeout,restoring=false;
 function session(){
   try{return JSON.parse(localStorage.getItem(keyName))||''}catch{return ''}
 }
 // Handle the OAuth callback before the reader builds any shareable link.
 const here=new URL(location.href);
 if(here.searchParams.has('giscus')){
   const token=here.searchParams.get('giscus');
   here.searchParams.delete('giscus');
   try{
     const route=sessionStorage.getItem(routeName);
     if(route?.startsWith('#'))here.hash=route;
     if(token)localStorage.setItem(keyName,JSON.stringify(token));
   }catch{}
   history.replaceState(null,'',here);
   restoring=true;
 }
 function remember(){
   try{sessionStorage.setItem(routeName,location.hash)}catch{}
 }
 function clear(){
   clearTimeout(timeout);frame=null;box.replaceChildren()
 }
 function fallback(){
   clear();
   const hint=document.createElement('p'),go=document.createElement('a'),retry=document.createElement('button');
   hint.textContent='Встроенная форма пока недоступна.';
   go.href='https://github.com/'+repo+'/discussions';go.textContent='Открыть обсуждения на GitHub ↗';
   go.target='_blank';go.rel='noopener noreferrer';
   retry.textContent='Попробовать ещё раз';retry.onclick=mount;
   box.append(hint,retry,' ',go)
 }
 function mount(){
   if(!current||box.hidden)return;
   clear();remember();box.scrollTop=0;
   const hint=document.createElement('p');
   hint.setAttribute('aria-hidden','true');
   hint.style.cssText='width:84%;height:14px;border-radius:4px;background:#39534f;box-shadow:0 28px #39534f,0 56px #39534f;margin:18px 0 76px';
   const params=new URLSearchParams({
     origin:location.origin+location.pathname,backLink:current.url,
     repo,repoId:'R_kgDOWSRrqg',category:'General',categoryId:'DIC_kwDOWSRrqs4DOq_1',
     term:'[AO-'+current.key+']',description:current.title,strict:'1',theme:'https://backskin.github.io/atomic-odyssey/gallery/discussion.css?v=8',
     reactionsEnabled:'0',emitMetadata:'1',inputPosition:'bottom',session:session()
   });
   frame=document.createElement('iframe');
   frame.title='Комментарии к компоненту';frame.allow='clipboard-write';
   frame.src=origin+'/ru/widget?'+params;
   frame.onerror=fallback;
   box.append(hint,frame);
   timeout=setTimeout(fallback,22000)
 }
 window.addEventListener('message',e=>{
   if(e.origin!==origin||!frame||e.source!==frame.contentWindow)return;
   const g=e.data?.giscus;if(!g)return;
   if(g.signOut||/Bad credentials|Invalid state value|State has expired/i.test(g.error||'')){
     const retry=!!session();
     try{localStorage.removeItem(keyName)}catch{}
     if(retry)mount();else fallback();
     return
   }
   if(g.error&&!/Discussion not found/i.test(g.error)){fallback();return}
   if(Number.isFinite(g.resizeHeight)&&g.resizeHeight>0){
     clearTimeout(timeout);box.querySelector('p')?.remove();
     frame.style.height=Math.ceil(g.resizeHeight)+'px'
   }
   if(g.discussion){
     const n=g.discussion.totalCommentCount??g.discussion.comments?.totalCount;
     toggle.textContent='Комментарии'+(n?' · '+n:'')
   }
 });
 function visible(open){
   box.hidden=!open;toggle.setAttribute('aria-expanded',String(open));
   if(open&&!frame)mount()
 }
 toggle.onclick=()=>visible(box.hidden);
 document.getElementById('hideDiscussion').onclick=()=>{visible(false);toggle.focus()};
 document.getElementById('viewer').addEventListener('close',()=>{
   visible(false);clear();current=null;stamp++;toggle.textContent='Комментарии'
 });
 return async function update(x,url){
   const n=++stamp,code=x.raw?.keyBeforeG2||x.code;
   const id=discussionId(x,code);
   if(current?.id===id){remember();return}
   clear();current=null;toggle.textContent='Комментарии';
   const title=document.getElementById('title').textContent||x.title;
   const key=await discussionKey(id);
   if(stamp!==n)return;
   current={id,key,title,url};
   if(restoring){restoring=false;visible(true)}else mount()
 }
})();
