"use strict";
const $=s=>document.getElementById(s), viewer=$('viewer'), list=$('list'), mobile=matchMedia('(max-width:960px)');
const sections={sheets:'Листы сценария',postcards:'Открытки',quests:'Задания',encounters:'Встречи',items:'Снаряжение',perks:'Преимущества',enemies:'Враги',hexes:'Гексы'};
const symbols=['M4 3H20V21H4Z M7 8H17 M7 12H16 M7 16H12','M2 5H22V19H2Z M2 5L12 13 22 5','M5 4H19V21H5Z M9 2H15V6H9Z M8 13L11 16 16 10','M3 3H21V21H3Z M7 7H8V8H7Z M16 16H17V17H16Z M12 12H12.3','M3 8H21V20H3Z M8 8V4H16V8 M3 12H21 M10 12V14H14V12','M12 2L15 9 22 10 17 15 18 22 12 18 6 22 7 15 2 10 9 9Z','M5 16C-2 1 26 1 19 16L16 17V21H8V17Z M8 12H9 M15 12H16 M12 18V21','M12 2L21 7V17L12 22 3 17V7Z'];
const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const clean=s=>s.toLowerCase().replaceAll('ё','е').replaceAll('–','-');
let data,shown=[],current,side=0,group='',graphBuilt=false;
const radioTabs={radio:'Все карты','radio-a':'Голубая','radio-b':'Фиолетовая','radio-x':'Набор X','radio-y':'Набор Y','radio-odds':'Вероятности'};
const hwTabs=$('tabs').innerHTML;
const radioCards=cards.map(c=>({...c,cat:'radio',title:c.code+' · '+c.name,label:c.note,text:c.body,faces:[c.id,c.id[0]+'-back']}));
const isRadio=()=>Object.hasOwn(radioTabs,group);
// catalog-v1
const catalogs={'all-postcards':'Открытки','all-sheets':'Листы сценариев','steel':'Среднезападная Сталь'};
const inCatalog=()=>Object.hasOwn(catalogs,group);
const collection=()=>inCatalog()?window.publicSet.filter(x=>group==='steel'?x.m===3:group==='all-'+x.cat):isRadio()?radioCards:data.cards;
function useModule(){
 const radio=isRadio();
 if(inCatalog()){
   $('trail').textContent=catalogs[group];
   $('types').hidden=$('types').previousElementSibling.hidden=true;
   $('search').placeholder='Сценарий или фракция';
   $('search').setAttribute('aria-label',$('search').placeholder);
   $('tabs').innerHTML='<a href="#all-postcards">Открытки</a><a href="#all-sheets">Листы</a><a href="#steel">Сталь</a>';
   return;
 }
 $('trail').textContent=radio?'Радио Пустоши':'Голливудская пустошь';
 $('search').placeholder=radio?'Поиск по передачам':'Поиск по сценарию';
 $('search').setAttribute('aria-label',$('search').placeholder);
 $('tabs').innerHTML=radio?Object.entries(radioTabs).map(([k,v])=>'<a href="#'+k+'">'+v+'</a>').join(''):hwTabs;
 $('types').hidden=radio;
 $('types').previousElementSibling.hidden=radio;
}
const path=(c,i=0,small=false)=>c.thumbs?(small?c.thumbs:c.faces)[i]:c.cat==='radio'?'../radio/img/'+c.faces[i]+(small&&!i?'-sm':'')+'.png':'hollywood/'+c.faces[i]+(small?'-small':'')+'.webp';
const fold=x=>{document.body.classList.toggle('fold',x);$('fold').setAttribute('aria-expanded',String(!x));$('sidebar').inert=x};
fold(mobile.matches); mobile.onchange=()=>fold(mobile.matches);
$('fold').onclick=()=>fold(!document.body.classList.contains('fold'));$('shade').onclick=()=>fold(true);
$('size').oninput=()=>document.body.style.setProperty('--width',$('size').value+'px');
function init(x){
 data=x;
 radioStats(cards,$('stats'));
 $('wait').innerHTML=['Пустошь Мохаве','Нашествие гулей','Город моторов','Красная угроза'].map(t=>'<div aria-disabled="true" title="Пока недоступно">'+icon('M5 10H19V21H5Z M8 10V7A4 4 0 0 1 16 7V10 M12 14V17')+t+'</div>').join('');
 $('types').innerHTML=Object.entries(sections).map(([k,v],i)=>'<a href="#'+k+'">'+icon(symbols[i])+'<span>'+v+'</span><b>'+data.cards.filter(c=>c.cat===k).length+'</b></a>').join('');
 $('search').oninput=render;
 document.addEventListener('click',e=>{
  const a=e.target.closest('nav a,#tabs a');if(!a)return;
  if(mobile.matches)fold(true);
  $('search').value='';if(a.hash===location.hash)render()
 });
 window.addEventListener('hashchange',route);route()
}
function route(){
 const [key,id,back]=location.hash.slice(1).split('/');
 const section=[...Object.keys(catalogs),...Object.keys(radioTabs),...Object.keys(sections),'all','cards','tokens','plot','rules'].includes(key)?key:'all';
 if(group!==section){group=section;useModule();$('search').value='';render()}
 if(id&&collection().some(c=>c.id===id)){show(id);if(back==='back'&&current.faces.length>1){side=1;paint()}}else viewer.close()
}
function render(){
 document.querySelectorAll('nav a,#tabs a').forEach(a=>{if(a.hash==='#'+group||!inCatalog()&&a.id===(isRadio()?'radioHome':'home'))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 $('content').scrollTop=0;
 const stats=group==='radio-odds';
 $('odds').hidden=!stats;
 if(stats){$('graph').hidden=list.hidden=$('tools').hidden=true;shown=[];return}
 const plot=group==='plot', rules=group==='rules';
 $('graph').hidden=!plot;list.hidden=plot;$('tools').hidden=plot||rules;
 if(plot){shown=data.cards.filter(c=>/^H\d\d$/.test(c.id));if(!graphBuilt){window.renderGraph($('graph'),openCard);graphBuilt=true}return}
 if(rules){
  shown=data.cards;list.innerHTML=data.memo.split(/\n+/).filter(Boolean).map(s=>{let t=s.startsWith('#')?'h3':'p';return '<'+t+'>'+esc(s.replace(/^#+ /,'')).replace(/\*\*(.*?)\*\*/g,'<b>$1</b>').replace(/H\d{2}/g,k=>'<a style="color:var(--sand);text-decoration:underline" href="#rules/'+k+'">'+k+'</a>')+'</'+t+'>'}).join('');return
 }
 const q=clean($('search').value.trim()).replace(/^н(?=\d)/,'h');
 const cats=inCatalog()?['postcards','sheets']:isRadio()?['radio']:group==='all'?Object.keys(sections):group==='cards'?['quests','encounters','items','perks']:group==='tokens'?['enemies','hexes']:[group];
 shown=[];list.replaceChildren();
 for(const cat of cats){
  const arr=collection().filter(c=>{
   if(c.cat!==cat)return false;
   if(cat==='radio'){
    const deck=group.split('-')[1];
    const mix=(c.id[0]==='a')===(Number(c.id.slice(1))%2===1)?'x':'y';
    if(deck&&deck!==mix&&c.id[0]!==deck)return false;
   }
   return clean([c.id,c.title,c.label,c.text,sections[cat]].join(' ')).includes(q)
  });if(!arr.length)continue;
  shown.push(...arr);
  const section=document.createElement('section');
  section.innerHTML='<h3>'+(cat==='radio'?({radio:'Все передачи','radio-a':'Голубая колода','radio-b':'Фиолетовая колода','radio-x':'Набор X · нечётные А и чётные Б','radio-y':'Набор Y · чётные А и нечётные Б'})[group]:sections[cat])+' <span>'+arr.length+'</span></h3><div class="grid '+cat+'"></div>';
  for(const c of arr){
   const a=document.createElement('article');a.dataset.key=c.id;
   const id=/^H\d\d$|^A\d+$/.test(c.id)?'<b>'+c.id+'</b> · ':'';
   a.innerHTML='<button class="open" aria-label="Открыть '+esc(c.title)+'"><img loading="lazy" alt="'+esc(c.title)+'" src="'+path(c,0,true)+'"></button><h4>'+id+esc(c.title)+'</h4><small>'+esc(c.label)+'</small><div class="controls"></div>';
   const img=a.querySelector('img');let i=0;
   img.style.aspectRatio=({radio:'504/760',sheets:'2200/2783',postcards:'12/7',items:'41/63',perks:'63/41',enemies:'1',hexes:'2398/2740'})[cat]||'57/89'; img.style.objectFit='contain';
   const controls=a.querySelector('.controls');
   function action(name,fn){let b=document.createElement('button');b.textContent=name;b.onclick=()=>fn(b);controls.append(b)}
   const back=cat==='sheets'||cat==='hexes'?'Оборот':cat==='postcards'?'Эпилоги':'Рубашка';
   if(c.faces.length>1)action('↻ '+back,b=>{i=1-i;img.classList.toggle('bleed',cat==='radio'&&!!i);img.src=path(c,i,true);b.textContent=i?'↻ Лицо':'↻ '+back});
   if(c.task||['09a','09b'].includes(c.id))action('Первое задание',()=>{openCard(c.id);$('links').querySelector('button').click()});
   action('PNG',b=>copy(c,i,b));controls.lastChild.title='Копировать PNG';controls.lastChild.setAttribute('aria-label','Копировать PNG · '+c.title);
   a.querySelector('.open').onclick=()=>{openCard(c.id);if(i){side=i;paint();history.replaceState(null,'','#'+group+'/'+c.id+'/back')}};section.lastChild.append(a)
  }list.append(section)
 }
 $('count').textContent='Найдено '+shown.length;
 if(!shown.length)list.innerHTML='<p>Совпадений в этом разделе нет. Попробуйте другой запрос или откройте вкладку «Всё».</p>'
}
function openCard(id){history[viewer.open?'replaceState':'pushState'](null,'','#'+group+'/'+id);show(id)}
function show(id){current=collection().find(c=>c.id===id);if(!current)return;side=0;if(!viewer.open)viewer.showModal();paint()}
function paint(){
 $('title').textContent=(/^[HA]\d/.test(current.id)?current.id+' · ':'')+current.title;
 $('large').classList.toggle('bleed',current.cat==='radio');
 $('large').src=path(current,side);$('large').alt=current.title;if(current.thumbs)$('title').textContent=current.label+' · '+current.title;
 $('large').style.transform='';$('stage').className='';$('zoom').textContent='Увеличить';
 $('reverse').hidden=current.faces.length===1;$('reverse').textContent=side?'↻ Лицо':'↻ Перевернуть';
 $('rotate').hidden=!(current.cat==='postcards'&&side);
 $('links').replaceChildren();
 const entry=current.task?current:window.publicSet.find(c=>c.id===current.id&&c.task);
 if(entry){
  const button=document.createElement('button');
  button.textContent='Первое задание · '+entry.code;
  button.onclick=()=>{
   if(button.dataset.active){paint();return}
   $('large').src=entry.task;$('large').alt='Первое задание '+entry.code;
   $('large').style.transform='';$('stage').className='';
   $('reverse').hidden=$('rotate').hidden=$('copy').hidden=true;
   $('zoom').textContent='Увеличить';button.dataset.active='1';button.textContent='К открытке';
  };
  $('links').append(button);
  let link=document.createElement('button');link.textContent='Лист сценария';link.onclick=()=>location.hash='all-sheets/map-'+entry.m+'-0';$('links').append(link);
 }else if(current.thumbs){
  for(const c of window.publicSet.filter(x=>x.m===current.m&&x.task)){
   let b=document.createElement('button');b.textContent=c.title;b.onclick=()=>location.hash='all-postcards/'+c.id;$('links').append(b);
  }
 }
 $('copy').hidden=false;
 const links=inCatalog()?[]:[...new Set(current.text.match(/H\d\d/g)||[])].filter(k=>data.cards.some(c=>c.id===k));
 if(links.length){$('links').append('Связанные карты');for(const k of links){let b=document.createElement('button');b.textContent=k;b.onclick=()=>openCard(k);$('links').append(b)}}
}
function closeView(){viewer.close();history.replaceState(null,'','#'+group)}
viewer.oncancel=e=>{e.preventDefault();closeView()};$('close').onclick=closeView;
$('stage').onclick=e=>{if(e.target===$('stage'))closeView()};
$('reverse').onclick=()=>{if(current.faces.length>1){side=1-side;paint();history.replaceState(null,'','#'+group+'/'+current.id+(side?'/back':''))}};
$('rotate').onclick=()=>{$('large').style.transform=$('large').style.transform?'':'rotate(180deg)'};
$('zoom').onclick=$('large').onclick=()=>{$('zoom').textContent=$('stage').classList.toggle('big')?'Вписать':'Увеличить'};
function move(d){const arr=shown.includes(current)?shown:collection();openCard(arr[(arr.indexOf(current)+d+arr.length)%arr.length].id)}
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
window.onkeydown=e=>{if(viewer.open){if(e.key==='ArrowLeft')move(-1);if(e.key==='ArrowRight')move(1);if(e.key==='f')$('reverse').click()}else if(e.key==='Escape'&&mobile.matches)fold(true)};
$('copy').onclick=()=>copy(current,side,$('copy'));
function notice(b,msg){const old=b.textContent;b.textContent=msg;setTimeout(()=>b.textContent=old,1800)}
$('share').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);notice($('share'),'Готово')}catch{prompt('Ссылка на карту',location.href)}};
async function copy(c,i,b){
 const png=(async()=>{const img=new Image();img.src=path(c,i);await img.decode();const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height;canvas.getContext('2d').drawImage(img,0,0);return new Promise(resolve=>canvas.toBlob(resolve,'image/png'))})();
 try{await navigator.clipboard.write([new ClipboardItem({'image/png':png})]);notice(b,'✓ PNG')}
 catch{const a=document.createElement('a');a.download=c.id+(i?'-back':'')+'.png';a.href=URL.createObjectURL(await png);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
}
fetch('hollywood.json').then(r=>r.json()).then(init).catch(e=>{console.error(e);list.textContent='Не удалось открыть галерею. Обновите страницу.'})
