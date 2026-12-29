"use strict";
const $=s=>document.getElementById(s), viewer=$('viewer'), list=$('list'), mobile=matchMedia('(max-width:960px)');
const sections={sheets:'Листы сценария',postcards:'Открытки',quests:'Задания',encounters:'Встречи',items:'Снаряжение',perks:'Преимущества',enemies:'Враги',hexes:'Гексы',references:'Памятки',special:'Особые карты',people:'Выжившие',stands:'Стенды',tokens:'Жетоны',backs:'Рубашки',errata:'Эррата',branches:'Побочные задания'};
const symbols=['M4 3H20V21H4Z M7 8H17 M7 12H16 M7 16H12','M2 5H22V19H2Z M2 5L12 13 22 5','M5 4H19V21H5Z M9 2H15V6H9Z M8 13L11 16 16 10','M3 3H21V21H3Z M7 7H8V8H7Z M16 16H17V17H16Z M12 12H12.3','M3 8H21V20H3Z M8 8V4H16V8 M3 12H21 M10 12V14H14V12','M12 2L15 9 22 10 17 15 18 22 12 18 6 22 7 15 2 10 9 9Z','M5 16C-2 1 26 1 19 16L16 17V21H8V17Z M8 12H9 M15 12H16 M12 18V21','M12 2L21 7V17L12 22 3 17V7Z'];
symbols.push('M5 3H20V21H5Z M9 8H16 M9 12H16 M9 16H13','M12 2L22 12 12 22 2 12Z M12 7V14 M12 16V17','M8 8A4 4 0 1 1 16 8A4 4 0 1 1 8 8 M4 21V19Q4 14 12 14T20 19V21','M3 19H21V22H3Z M7 19V4H17V19','M3 12A9 9 0 1 0 21 12A9 9 0 1 0 3 12 M8 12H16','M4 6H16V21H4Z M8 3H20V18','M4 20L5 15 18 2 22 6 9 19Z');
symbols.push('M4 20V4H7V10H14V5L21 11L14 17V13H7V20Z');
const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const clean=s=>s.toLowerCase().replaceAll('ё','е').replaceAll('–','-');
const extras=new Map();
let hw,nv,isNV=false,extra=null;
const sectionHash=k=>{
 const prefix=extra?'set'+extra.m:isNV?'mojave':'';
 return prefix?prefix+(k==='all'?'':'-'+k):k
};
const hasGraph=d=>d.cards.some(c=>c.cat==='quests'||c.cat==='encounters')&&d.relations.length>0;
function canonicalId(id){
 const exact=collection().find(c=>c.id===id);
 if(exact)return id;
 const padded=id.replace(/^(Z|D|E|FT)([0-9])$/i,(_,prefix,digit)=>prefix+'0'+digit).replace(/^A0([0-9]{2})$/i,'A$1');
 return collection().find(c=>c.id.toUpperCase()===padded.toUpperCase())?.id||id;
}
const decodeId=id=>{try{return decodeURIComponent(id||'')}catch{return ''}};
const cardTypes=['quests','encounters','items','perks','people','references','special','backs','errata','branches'];
const tokenTypes=['tokens','enemies','hexes','stands'];
let reader,data,shown=[],current,group='',graphBuilt=false;
const radioTabs={radio:'Все карты','radio-a':'Голубая','radio-b':'Фиолетовая','radio-x':'Набор X','radio-y':'Набор Y','radio-odds':'Вероятности'};
let questEdges,questSession,questId;
const hwTabs=$('tabs').innerHTML;
const radioCards=cards.map(c=>({...c,cat:'radio',title:c.code+' · '+c.name,label:c.note,text:c.body,faces:[c.id,c.id[0]+'-back']}));
const isRadio=()=>Object.hasOwn(radioTabs,group);
// catalog-v1
const catalogs={'all-postcards':'Открытки','all-sheets':'Листы сценариев','all-stands':'Стенды','all-hexes':'Гексы местности','all-references':'Памятки состава'};
const inCatalog=()=>Object.hasOwn(catalogs,group);
const allStands=()=>[hw,nv,...extras.values()].flatMap(s=>s.cards.filter(c=>c.cat==='stands'));
const allHexes=()=>[nv,hw,...extras.values()].flatMap(s=>s.cards.filter(c=>c.cat==='hexes')).sort((a,b)=>a.id.localeCompare(b.id));
let aids=[];
const collection=()=>group==='all-references'?aids:group==='all-hexes'?allHexes():group==='all-stands'?allStands():inCatalog()?window.publicSet.filter(x=>group==='all-'+x.cat):isRadio()?radioCards:data.cards;
function useModule(){
 const radio=isRadio();
 const subset=$('subset');
 subset.hidden=!extra||![6,21,22].includes(extra.m);
 subset.replaceChildren();
 if(!subset.hidden){
   subset.add(new Option(extra.m===21?'Все истории':extra.m===6?'Все приключения и встречи':'Все наборы',''));
   for(const name of new Set(extra.cards.map(x=>x.group).filter(Boolean)))subset.add(new Option(name,name));
   subset.onchange=render;
 }
 if(inCatalog()){
   $('trail').textContent=catalogs[group];
   $('types').hidden=$('types').previousElementSibling.hidden=true;
   $('search').placeholder='Сценарий или фракция';
   $('search').setAttribute('aria-label',$('search').placeholder);
   $('tabs').innerHTML='<a href="#all-postcards">Открытки</a><a href="#all-sheets">Листы</a><a href="#all-stands">Стенды</a><a href="#all-hexes">Гексы</a><a href="#all-references">Памятки</a>';
   return;
 }
 $('trail').textContent=radio?'Радио Пустоши':extra?extra.title:isNV?'Пустошь Мохаве':'Голливудская пустошь';
 $('search').placeholder=radio?'Поиск по передачам':'Поиск по сценарию';
 $('search').setAttribute('aria-label',$('search').placeholder);
 $('tabs').innerHTML=radio?Object.entries(radioTabs).map(([k,v])=>'<a href="#'+k+'">'+v+'</a>').join(''):hwTabs.replace(/href="#(\w+)"/g,(_,k)=>'href="#'+sectionHash(k)+'"');
 if(isNV){
  const link=document.createElement('a');link.href='#mojave-g2quest';link.textContent='Квест Г2';
  $('tabs').querySelector('[href="#mojave-quest"]').after(link)
 }
 if(!radio){
  for(const [k,show] of Object.entries({
   quest:!extra||[1,3,4,5].includes(extra.m),rules:!!data.memo,plot:!extra||hasGraph(data),
   cards:data.cards.some(c=>cardTypes.includes(c.cat)),tokens:data.cards.some(c=>tokenTypes.includes(c.cat))
  }))if(!show)$('tabs').querySelector('[href="#'+sectionHash(k)+'"]')?.remove()
 }
 showTypes();
 $('types').hidden=radio;
 $('types').previousElementSibling.hidden=radio;
}
const mediaBase=(window.extraMediaBase||'./').replace(/\/?$/,'/');
const path=(c,i=0,small=false)=>c.aid?(small?c.previews:c.faces)[i]:c.thumbs?(small?c.thumbs:c.faces)[i]:c.cat==='radio'?'../radio/img/'+c.faces[i]+(small&&!i?'-sm':'')+'.png?v=jack-cd1f6f':(c.m===0?'mojave/':extras.has(c.m)?mediaBase+'set'+(c.mediaSet??c.m)+'/':'hollywood/')+c.faces[i]+(small?'-small':'')+'.webp';
const fold=x=>{document.body.classList.toggle('fold',x);$('fold').setAttribute('aria-expanded',String(!x));$('sidebar').inert=x};
fold(mobile.matches); mobile.onchange=()=>fold(mobile.matches);
$('fold').onclick=()=>fold(!document.body.classList.contains('fold'));$('shade').onclick=()=>fold(true);
const slider=$('size'),sizeLabel=document.createElement('output');
sizeLabel.setAttribute('for',slider.id);
slider.after(sizeLabel);
slider.min=140;slider.max=460;slider.step=1;
function resizeGrid(){
 const content=$('content'),top=$('tools').getBoundingClientRect().bottom+2;
 const anchor=document.elementFromPoint(content.getBoundingClientRect().left+44,top)?.closest('article');
 const before=anchor?.getBoundingClientRect().top;
 document.body.style.setProperty('--width',slider.value+'px');
 sizeLabel.textContent=Math.round(slider.value/2.15)+'%';
 if(anchor)content.scrollTop+=anchor.getBoundingClientRect().top-before;
}
slider.oninput=resizeGrid;
resizeGrid();
new ResizeObserver(()=>{ $('content').style.setProperty('--bar-height',$('tools').offsetHeight+'px') }).observe($('tools'));

async function init([x,y]){
 questEdges=await fetch('quest-links.json?v=1').then(r=>r.json()).catch(()=>null);
 const entries=await fetch('ready.json?v=united-1').then(r=>r.json());
 const bundles=await Promise.allSettled(entries.map(async e=>{
   if(!Number.isInteger(e.m)||e.m===18)throw Error('Неверный номер набора');
   const r=await fetch('set'+e.m+'.json?v=united-1');
   if(!r.ok)throw Error('Нет набора '+e.m);
   const set=await r.json();
   if(!set.cards.length)throw Error('Пустой набор '+e.m);
   for(const c of set.cards)c.m=e.m;
   // The module ID is stable even when the browser has an older catalogue.
   const title=e.m===6?'Плеяда приключений':e.title;
   return {...set,...e,title,relations:set.relations||[],memo:set.memo||''};
 }));
 for(const bundle of bundles){
   if(bundle.status!=='fulfilled'){console.error(bundle.reason);continue}
   const e=bundle.value;
   extras.set(e.m,e);
   const a=document.createElement('a');
   a.id='setHome'+e.m;a.href='#set'+e.m;
   const img=document.createElement('img'),label=document.createElement('span');
   img.src=e.m+'.svg';img.alt='';label.textContent=e.title;
   a.append(img,label);
   $(e.module?'moreModules':'moreScenarios').append(a);
 }
 hw=x;nv=y;data=hw;
 aids=await fetch('aids.json?v=1').then(r=>r.json());
 for(const aid of aids){
   const deck=aid.m===0?nv.cards:aid.m===2?hw.cards:aid.m===20?radioCards:extras.get(aid.m)?.cards;
   if(deck)deck.push(aid);
 }
 $('aidTotal').textContent=aids.length;
 $('postTotal').textContent=window.publicSet.filter(c=>c.cat==='postcards').length;
 $('sheetTotal').textContent=window.publicSet.filter(c=>c.cat==='sheets').length;
 if($('hexTotal'))$('hexTotal').textContent=allHexes().length;
 if($('standTotal'))$('standTotal').textContent=allStands().length;
 for(const c of nv.cards)c.m=0;
 reader=createReader();
 radioStats(cards,$('stats'));
 $('fold').onclick=()=>{
   fold(!document.body.classList.contains('fold'));
   if(!document.body.classList.contains('fold'))$('sidebar').querySelector('a[aria-current]')?.scrollIntoView({block:'nearest'});
 };
 $('search').oninput=render;
 document.addEventListener('click',e=>{
  const a=e.target.closest('nav a,#tabs a');if(!a)return;
  if(mobile.matches)fold(true);
  $('search').value='';if(a.hash===location.hash)render()
 });
 window.addEventListener('hashchange',route);route()
}
function showTypes(){
 $('types').innerHTML=Object.entries(sections).map(([k,v],i)=>{
    const count=data.cards.filter(c=>c.cat===k).length;
    return count?'<a href="#'+sectionHash(k==='tokens'?'markers':k)+'">'+icon(symbols[i])+'<span>'+v+'</span><b>'+count+'</b></a>':''
 }).join('');
}
function route(){
 const [routeKey,rawId,back]=location.hash.slice(1).split('/');
 let id=decodeId(rawId);
 if(routeKey==='steel'&&id){
   const legacy=window.publicSet.find(c=>c.id===id&&c.m===3);
   if(legacy?.cat==='postcards')id='postcard-'+id;
   if(legacy?.cat==='sheets')id=extras.get(3)?.cards.filter(c=>c.cat==='sheets')[Number(id.split('-').pop())]?.id||id;
 }
 const legacySpecial=/^set10(?:-|$)/.test(routeKey);
 const raw=routeKey==='steel'?'set3':legacySpecial?routeKey.replace('set10','set6'):routeKey;
 const nextNV=raw==='mojave'||raw.startsWith('mojave-');
 const nextSet=/^set(\d+)(?:-(.+))?$/.exec(raw);
 const selected=nextSet?extras.get(Number(nextSet[1]))||null:null;
 const changed=nextNV!==isNV||selected!==extra;
 extra=selected;isNV=nextNV;data=extra||(isNV?nv:hw);
 const key=extra?(nextSet[2]||'all'):isNV?(raw.slice(7)||'all'):raw;
 const valid=[...Object.keys(sections),'all','cards','tokens','markers','plot','rules','quest'];
 if(isNV)valid.push('g2quest');
 if(!extra&&!isNV)valid.push(...Object.keys(catalogs),...Object.keys(radioTabs));
 const section=valid.includes(key)&&!(key==='quest'&&extra&&![1,3,4,5].includes(extra.m))&&!(extra&&key==='plot'&&!hasGraph(extra))?key:'all';
 if(changed||group!==section){group=section;useModule();$('search').value='';render()}
 if(raw==='set6'&&!id&&!legacySpecial&&$('subset').value){$('subset').value='';render()}
 if(section==='quest'||section==='g2quest'){
   if(id&&questSession&&questId!==id&&shown.some(c=>c.id===id))questSession.visit(id);
   if(!back){viewer.close();return}
 }
 if(legacySpecial&&!id){$('subset').value='Особые встречи';render()}
 if(id)id=canonicalId(id);
 if(id&&collection().some(c=>c.id===id))reader.open(collection().find(c=>c.id===id),back==='back'?1:back==='3'?2:back==='starter'?'starter':0);else viewer.close()
}
function render(){
 questSession?.destroy();questSession=null;
 $('questHost').hidden=!['quest','g2quest'].includes(group);
 $('content').classList.toggle('questOpen',!$('questHost').hidden);
 reader.reset()
 document.querySelectorAll('nav a,#tabs a').forEach(a=>{if(a.hash==='#'+sectionHash(group)||!inCatalog()&&a.id===(isRadio()?'radioHome':extra?'setHome'+extra.m:group==='g2quest'?'nvG2':isNV?'nvHome':'home'))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 $('content').scrollTop=0;
 const stats=group==='radio-odds';
 $('odds').hidden=!stats;
 if(group==='g2quest'){
   $('graph').hidden=list.hidden=$('tools').hidden=true;
   $('trail').textContent='Пустошь Мохаве · Г2 · Проба';
   const host=$('questHost');
   host.textContent='Загрузка карт…';
   fetch('mojave-g2/index.html').then(r=>r.text()).then(html=>{
     if(group!=='g2quest')return;
     const v=JSON.parse(new DOMParser().parseFromString(html,'text/html').getElementById('source').textContent);
     const address=k=>(v.numbers[k]||k)+(v.variants[k]?'-'+v.variants[k]:'');
     shown=Object.entries(v.rows).map(([k,c])=>({id:address(k),title:c.title,cat:c.kind==='Актив'?'items':c.kind==='Встреча'?'encounters':'quests',src:'mojave-g2/'+encodeURIComponent(k)+(k==='A5-2-02'?'.svg':'.png')+'?v='+c.sha.slice(0,12)}))
       .sort((a,b)=>Number(a.cat==='items')-Number(b.cat==='items')||a.id.localeCompare(b.id));
     questSession=mountQuest(host,{cards:shown,includeAll:true,edges:v.edges.map(e=>[address(e.start),address(e.end),e.condition]),
       start:decodeId(location.hash.split('/')[1])||'NV01',
       alternative:id=>[['Разбор Г2 ↗','mojave-g2/#'+encodeURIComponent(id)]],
       onSelect(id){questId=id;history.replaceState(null,'','#mojave-g2quest/'+encodeURIComponent(id))},
       onClose(){location.hash='mojave'}
     })
   }).catch(()=>{if(group==='g2quest')host.textContent='Не удалось загрузить пробу Г2. Откройте её из меню.'});
   return
 }
 if(group==='quest'){
   $('graph').hidden=list.hidden=$('tools').hidden=true;
   const host=$('questHost'),m=extra?.m??(isNV?0:2);
   if(!questEdges?.[m]){host.textContent='Не удалось загрузить граф. Обновите страницу.';return}
   const edges=questEdges[m],used=new Set(edges.flatMap(([a,b])=>[a,b]));
   shown=data.cards.filter(c=>['quests','encounters'].includes(c.cat)||used.has(c.id));
   const cards=shown.map(c=>({...c,src:path(c),thumb:path(c,0,true),back:c.faces.length>1?path(c,1):null}));
   questSession=mountQuest(host,{cards,edges,start:decodeId(location.hash.split('/')[1]),
    onSelect(id){questId=id;history.replaceState(null,'','#'+sectionHash('quest')+'/'+encodeURIComponent(id))},
    onOpen(id){const c=shown.find(c=>c.id===id);if(c)reader.open(c,0)},
    onClose(){location.hash=sectionHash('all')}
   });
   return
 }
 if(stats){$('graph').hidden=list.hidden=$('tools').hidden=true;shown=[];return}
 const plot=group==='plot', rules=group==='rules';
 $('graph').hidden=!plot;list.hidden=plot;$('tools').hidden=plot||rules;
 if(plot&&extra){
   shown=data.cards.filter(c=>['quests','encounters'].includes(c.cat)||(data.m===21&&c.cat==='items'));
   if(graphBuilt!==extra.m){
     $('graph').replaceChildren();
     window.renderStoryGraph($('graph'),openCard,data);graphBuilt=extra.m;
   }
   return
 }
 if(plot&&isNV){
   shown=data.cards.filter(c=>/^NV\d\d$/.test(c.id));
   if(graphBuilt!=='mojave'){window.renderMojave($('graph'),openCard,data);graphBuilt='mojave'}
   return
 }
 if(plot){shown=data.cards.filter(c=>/^H\d\d$/.test(c.id));if(graphBuilt!==true){window.renderGraph($('graph'),openCard);graphBuilt=true}return}
 if(rules){
  shown=data.cards;list.innerHTML=data.memo.split(/\n+/).filter(Boolean).map(s=>{let t=s.startsWith('#')?'h3':'p';return '<'+t+'>'+esc(s.replace(/^#+ /,'')).replace(/\*\*(.*?)\*\*/g,'<b>$1</b>').replace(/(?:NV|H)\d{2}/g,k=>'<a style="color:var(--sand);text-decoration:underline" href="#'+sectionHash('rules')+'/'+k+'">'+k+'</a>')+'</'+t+'>'}).join('');return
 }
 const q=clean(canonicalId($('search').value.trim())).replace(/^н(?=\d)/,'h');
 const cats=inCatalog()?[group.slice(4)]:isRadio()?(group==='radio'?['radio','references']:['radio']):group==='all'?Object.keys(sections):group==='cards'?cardTypes:group==='tokens'?tokenTypes:group==='markers'?['tokens']:[group];
 shown=[];list.replaceChildren();
 for(const cat of cats){
  const arr=collection().filter(c=>{
   if(c.cat!==cat)return false;
   if(!$('subset').hidden&&$('subset').value&&c.group!==$('subset').value)return false;
   if(cat==='radio'){
    const deck=group.split('-')[1];
    const mix=(c.id[0]==='a')===(Number(c.id.slice(1))%2===1)?'x':'y';
    if(deck&&deck!==mix&&c.id[0]!==deck)return false;
   }
   return clean([c.cat==='items'?'':c.id,c.title,c.group,c.label,c.text,sections[cat]].join(' ')).includes(q)
  });if(!arr.length)continue;
  shown.push(...arr);
  const section=document.createElement('section');
  section.innerHTML='<h3>'+(cat==='radio'?({radio:'Все передачи','radio-a':'Голубая колода','radio-b':'Фиолетовая колода','radio-x':'Набор X · нечётные А и чётные Б','radio-y':'Набор Y · чётные А и нечётные Б'})[group]:sections[cat])+' <span>'+arr.length+'</span></h3><div class="grid '+cat+'"></div>';
  for(const c of arr){
   const a=document.createElement('article');a.dataset.key=c.id;
   const id=(['quests','encounters','branches','errata'].includes(c.cat))?'<b>'+esc(c.id)+(c.cat==='branches'?'′':'')+'</b> · ':'';
   a.innerHTML='<button class="open" aria-label="Открыть '+esc(c.title)+'"><img loading="lazy" alt="'+esc(c.title)+'" src="'+path(c,0,true)+'"></button><h4>'+id+esc(c.title)+'</h4><small>'+esc(c.label)+'</small><div class="controls"></div>';
   if(c.group&&extra&&[6,21,22].includes(extra.m)){
     const caption=a.querySelector('small');caption.textContent=c.group+' · '+caption.textContent;
   }
   reader.mount(c,a);section.lastChild.append(a)
  }list.append(section)
 }
 const backs=extra?.m===6?shown.filter(x=>x.cat==='backs').length:0;
 const aidCount=shown.filter(x=>x.aid).length;
 $('count').textContent=backs&&shown.length>backs?'Карт '+(shown.length-backs-aidCount)+' · Рубашек '+backs+(aidCount?' · Памятка':''):'Найдено '+shown.length;
 if(!shown.length)list.innerHTML='<p>Совпадений в этом разделе нет. Попробуйте другой запрос или откройте вкладку «Всё».</p>'
}
function openCard(id){const c=collection().find(x=>x.id===id);if(c)reader.open(c)}
function closeView(){viewer.close();
 if(group==='quest'&&questSession){questSession.visit(shown.includes(current)?current.id:questId,false);return}
 history.replaceState(null,'','#'+sectionHash(group))}
viewer.oncancel=e=>{e.preventDefault();closeView()};$('close').onclick=closeView;
{
 // Pointer capture retargets clicks to the stage, even when they start on the card.
 const stage=$('stage');
 let marginPress;
 function margin(e){
   const cards=[...stage.querySelectorAll(':scope > .art')].map(el=>el.getBoundingClientRect());
   if(!cards.length||e.target!==stage)return 0;
   return e.clientX<Math.min(...cards.map(r=>r.left))?-1:e.clientX>Math.max(...cards.map(r=>r.right))?1:0;
 }
 stage.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0)return;
   marginPress={id:e.pointerId,x:e.clientX,y:e.clientY,side:margin(e)};
 });
 stage.addEventListener('pointermove',e=>{
   if(marginPress?.id===e.pointerId&&Math.hypot(e.clientX-marginPress.x,e.clientY-marginPress.y)>4)marginPress=null;
 });
 stage.addEventListener('pointercancel',()=>marginPress=null);
 stage.addEventListener('click',e=>{
   const down=marginPress; marginPress=null;
   if(down?.side&&down.side===margin(e)&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<=4)closeView();
 });
}
$('prev').onclick=()=>reader.move(-1);$('next').onclick=()=>reader.move(1);
window.onkeydown=e=>{if(viewer.open){if(e.key==='ArrowLeft')reader.move(-1);if(e.key==='ArrowRight')reader.move(1);if(e.key==='f')$('reverse')?.click()}else if(e.key==='Escape'&&mobile.matches)fold(true)};
for(const [id,key] of [['bigger','+'],['smaller','-'],['zoom','0']])$(id).onclick=()=>viewer.dispatchEvent(new KeyboardEvent('keydown',{key}));
function notice(b,msg){const old=b.textContent;b.textContent=msg;setTimeout(()=>b.textContent=old,1800)}
$('share').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);notice($('share'),'Готово')}catch{prompt('Ссылка на карту',location.href)}};
Promise.all(['hollywood','mojave'].map(async name=>{
 try{const response=await fetch(name+'.json?v=stands-scale-3');if(!response.ok)throw Error(name);return await response.json()}
 catch(error){if(name==='hollywood')throw error;$('nvHome').hidden=true;return {cards:[],relations:[],memo:''}}
})).then(init).catch(e=>{console.error(e);list.textContent='Не удалось открыть галерею. Обновите страницу.'})
