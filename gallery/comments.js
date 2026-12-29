// The discussion key is shared with the component viewer, including renumbered cards.
const showComments=(()=>{
 const api='https://api.github.com/repos/backskin/atomic-odyssey/discussions';
 const cache=new Map();
 let panel,run=0,index;
 function node(tag,text,cls){
   const el=document.createElement(tag);if(cls)el.className=cls;
   if(text!=null)el.textContent=text;return el
 }
 async function components(){
   const map=new Map();
   for(const [m,rows] of [[0,nv.cards],[2,hw.cards],...[...extras].map(([m,d])=>[m,d.cards]),[20,radioCards],[null,window.publicSet]]){
     const entries=await Promise.all(rows.map(async c=>{
       const module=m??c.m, key=await discussionKey(discussionId({m:module,raw:c,cat:c.cat},c.keyBeforeG2||c.id));
       const root=m===null?'all-'+c.cat:m===0?'mojave':m===2?'all':m===20?'radio':'set'+m;
       const name=m===20?'Радио Пустоши':originName(c);
       const code=['quests','encounters','items'].includes(c.cat)?c.id+' · ':'';
       return [key,{href:'#'+root+'/'+encodeURIComponent(c.id)+'/comments',title:code+c.title,name}]
     }));
     for(const [k,v] of entries)if(!map.has(k))map.set(k,v);
   }
   return map
 }
 async function pages(path){
   const rows=[];
   for(let page=1;;page++){
     const response=await fetch(api+path+'?per_page=100&page='+page,{cache:'no-cache'});
     if(!response.ok){
       const reset=Number(response.headers.get('x-ratelimit-reset'));
       throw Error(reset&&response.headers.get('x-ratelimit-remaining')==='0'?'Лимит GitHub. Повторите после '+new Date(reset*1000).toLocaleTimeString('ru-RU'):'Не удалось получить данные GitHub.')
     }
     const batch=await response.json();rows.push(...batch);
     if(batch.length<100)return rows
   }
 }
 const date=new Intl.DateTimeFormat('ru-RU',{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
 function entry({c,target,thread}){
   const row=node('li'),meta=node('div',null,'commentMeta');
   const who=node('strong',c.user?.login||'Удалённый пользователь');
   const when=node('time',date.format(new Date(c.created_at)));when.dateTime=c.created_at;
   meta.append(who,node('span',c.parent_id?'ответил':'оставил комментарий'),when);
   const link=node('a',target?target.name+'  ›  '+target.title:'Обсуждение №'+thread.number);
   link.href=target?.href||'https://github.com/backskin/atomic-odyssey/discussions/'+thread.number;
   const body=node('p',c.body);
   row.append(meta,link,body);
   return row
 }
 async function load(){
   const n=++run;
   const status=panel.querySelector('[role=status]'),list=panel.querySelector('ol'),refresh=panel.querySelector('button');
   refresh.disabled=true;status.textContent='Загружаем обсуждения…';
   try{
     const [threads,map]=await Promise.all([pages(''),index??=components()]);
     const pending=threads.filter(t=>/^\[AO-[a-f0-9]{16}\]$/i.test(t.title)&&t.comments);
     const items=[];let failure;
     async function worker(){
       while(n===run&&pending.length&&!failure){
         const thread=pending.shift(),stamp=thread.updated_at+'/'+thread.comments;
         let record=cache.get(thread.number);
         if(record?.stamp!==stamp){
           try{
             const rows=await pages('/'+thread.number+'/comments');
             record={stamp,rows};cache.set(thread.number,record)
           }catch(e){failure=e;return}
         }
         const target=map.get(thread.title.slice(4,-1));
         for(const c of record.rows)items.push({c,thread,target})
       }
     }
     await Promise.all([worker(),worker(),worker()]);
     if(n!==run)return;
     items.sort((a,b)=>b.c.created_at.localeCompare(a.c.created_at)||b.c.id-a.c.id);
     const position=panel.scrollTop,previous=list.childElementCount;list.replaceChildren();let visible=0;
     const more=panel.querySelector('.moreComments');
     function append(){
       const part=items.slice(visible,visible+40);
       list.append(...part.map(entry));visible+=part.length;more.hidden=visible>=items.length
     }
     more.onclick=append;append();while(visible<Math.min(previous,items.length))append();panel.scrollTop=position;
     status.textContent=failure?'История загружена частично. '+failure.message:items.length?'':'Комментариев пока нет.';
   }catch(e){if(n===run)status.textContent='Не удалось загрузить историю. '+e.message}
   finally{if(n===run)refresh.disabled=false}
 }
 return function(){
   if(location.hash!=='#comments'){if(panel)panel.hidden=true;run++;return false}
   if(!panel){
     panel=node('main');panel.id='historyFeed';
     panel.innerHTML='<div><div class="feedHeading"><h1>История комментариев</h1><button type="button">Обновить</button></div><div role="status"></div><ol></ol><button class="moreComments" hidden>Показать ещё</button></div>';
     panel.querySelector('button').onclick=()=>galleryLoading.run(load);
     document.querySelector('main').after(panel)
   }
   document.querySelector('main').hidden=true;
   if($('landing'))$('landing').hidden=true;
   viewer.close();questSession?.destroy();questSession=null;reader.reset();group='';shown=[];
   $('types').hidden=$('types').previousElementSibling.hidden=true;
   document.querySelectorAll('#sidebar [aria-current]').forEach(a=>a.removeAttribute('aria-current'));
   $('commentLink').setAttribute('aria-current','page');
   if(mobile.matches)fold(true);
   panel.hidden=false;return load()
 }
})();
