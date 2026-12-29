// The same component keeps its discussion on either side and in every catalogue.
const feedback=(()=>{
 const root='https://github.com/backskin/atomic-odyssey/discussions';
 const feed='https://raw.githubusercontent.com/backskin/atomic-odyssey/gallery-comments/comments.json';
 const box=document.getElementById('feedback'),toggle=document.getElementById('discuss');
 let active=null,stamp=0,all={},loading=false,failed=false,checked=0;
 function el(tag,text){const e=document.createElement(tag);e.textContent=text;return e}
 function link(text,url){const a=el('a',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
 function render(){
    if(!active)return;
    const {key,title,url}=active,threads=all[key]||[];
    const n=threads.reduce((v,t)=>v+t.posts.length,0);
    toggle.textContent='Комментарии'+(n?' · '+n:'');
    if(box.hidden)return;
    box.replaceChildren();
    const actions=el('div',''); actions.className='discussion-tools';
    const newTopic=new URL(root+'/new');
    newTopic.searchParams.set('category','general');
    newTopic.searchParams.set('title','[AO-'+key+'] '+title.slice(0,175));
    newTopic.searchParams.set('body','[Открыть компонент]('+url+')\n\n');
    const current=threads[0];
    const go=link(current?'Ответить на GitHub ↗':'Написать на GitHub ↗',current?root+'/'+current.n:newTopic);
    const refresh=el('button','Обновить');refresh.onclick=()=>sync(true);
    actions.append(go,refresh,link('Все обсуждения ↗',root));box.append(actions);
    const hint=el('p',failed?'Отзывы не загрузились. Откройте обсуждения на GitHub.':loading?'Проверяем обсуждения…':!n?'Оставьте первый отзыв. Сохраните код в заголовке темы.':'Последние отзывы');
    box.append(hint);
    for(const thread of threads){
      for(const [name,date,body] of thread.posts){
        const note=el('div','');note.className='review-note';
        note.append(link('@'+name+' · '+new Date(date).toLocaleDateString('ru-RU'),root+'/'+thread.n),el('p',body.replace(/^Открыть компонент\s*/,'')));
        box.append(note)
      }
    }
    box.append(el('small','Отзывы публичны. Для публикации нужен аккаунт GitHub. Обновление в галерее может занять несколько минут.'));
 }
 async function sync(force=false){
    if(loading||(!force&&Date.now()-checked<60000))return;
    loading=true;render();
    try{
       const r=await fetch(feed+'?v='+Math.floor(Date.now()/(force?1000:60000)),{cache:'no-store'});
       if(!r.ok)throw Error(r.status);
       all=await r.json();failed=false;checked=Date.now()
    }catch{failed=true}
    finally{loading=false;render()}
 }
 toggle.onclick=()=>{box.hidden=!box.hidden;toggle.setAttribute('aria-expanded',String(!box.hidden));render();if(!box.hidden){sync();box.scrollTop=0}};
 document.getElementById('viewer').addEventListener('close',()=>{box.hidden=true;toggle.setAttribute('aria-expanded','false');active=null;stamp++});
 addEventListener('focus',()=>{if(active&&!box.hidden)sync(true)});
 return async function update(x,url){
   const n=++stamp,code=x.code;
   let id=x.cat==='radio'?'radio/'+code:x.m+'/'+x.cat+'/'+code;
   if(x.cat==='postcards')id='postcards/'+code.replace(/^postcard-/,'');
   if(x.cat==='sheets'&&code.startsWith('map-')){
     const rows={0:[69,69,68,68,70,70],1:[127,127,129,129],2:[174,174,177,177],3:[271,271,270,272,272],4:[424,424,423,421,421],5:['RM-Лицо','RM-Лицо']};
     const sheet=rows[x.m]?.[Number(code.split('-').pop())];
     if(sheet!==undefined)id=x.m+'/sheets/sheet'+sheet;
   }
   const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id));
   if(stamp!==n)return;
   const key=Array.from(new Uint8Array(bytes).slice(0,8),v=>v.toString(16).padStart(2,'0')).join('');
   if(active?.key!==key)box.scrollTop=0;
   active={key,title:document.getElementById('title').textContent||x.title,url};
   render();sync()
 }
})();
