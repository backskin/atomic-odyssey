// Shared by the file-based catalogue and GitHub Pages. No network dependencies.
(()=>{
const style=document.createElement('style');
style.textContent=`
.qv{container-type:inline-size;color:var(--ink);font:500 14px demi,Arial,sans-serif;min-width:0;--qline:var(--line);--qpanel:#101b1e}
.qv *{box-sizing:border-box}
.qv .qgrid{height:var(--qh,calc(100dvh - 118px));min-height:500px;display:grid;grid-template-columns:minmax(235px,1fr) minmax(270px,1.3fr) minmax(220px,.9fr);gap:16px;padding:8px 0}
.qv .qgrid>*{min-width:0;min-height:0}
.qv .qtop,.qv .qbar,.qv .qfoot{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.qv .qbar{flex-wrap:nowrap}
.qv button,.qv select{color:var(--ink);font:600 13px demi,Arial,sans-serif;height:34px;padding:0 10px;background:#203135;border:1px solid #415759;border-radius:5px;cursor:pointer;min-width:0}
.qv button:disabled{opacity:.38;cursor:default}
.qv button:not(:disabled):hover,.qv select:hover{border-color:var(--green);color:var(--green)}
.qv button:focus-visible,.qv select:focus-visible{outline:2px solid var(--sand)}
.qv .qmap{display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:10px}
.qv .qtop strong,.qv .qinfo h4{font:500 19px cond,Arial,sans-serif;color:var(--sand);margin:0 auto 0 0}
.qv .qpan{position:relative;overflow:auto;overscroll-behavior:contain;border:1px solid var(--qline);border-radius:8px;background:radial-gradient(#25393b 1px,transparent 1px) 0 0/16px 16px,var(--qpanel);cursor:grab;scrollbar-width:thin;scrollbar-color:#46615a #101b1e}
.qv .qpan:active{cursor:grabbing}
.qv .qworld{position:relative;margin:auto;user-select:none}
.qv .qworld svg{position:absolute;inset:0;pointer-events:none;max-width:none;width:100%;height:100%;stroke:none}
.qv button.qnode{position:absolute;transform:translate(-50%,-50%);white-space:nowrap;padding:0 3px;letter-spacing:0;font:600 12px demi,Arial,sans-serif;border:1px solid #578b7f;color:#b1ebd2;background:#16332f;height:29px;overflow:hidden;text-overflow:ellipsis}
.qv .qnode[data-cat=encounters]{color:#ffdc99;background:#3c3020;border-color:#967744}
.qv .qnode[data-other=true]{color:#bddcf5;background:#1a303e;border-color:#52728a}
.qv .qnode[aria-current=true]{background:var(--sand);color:#142124!important;border-color:#ffedc5;box-shadow:0 0 0 3px #f5ce853d}
.qv .qlegend{display:flex;flex-wrap:wrap;gap:5px 13px;font-size:12px;color:#b1ebd2}
.qv .qlegend span:before{content:'●';margin-right:5px}
.qv .qlegend span:nth-child(2){color:#ffdc99}.qv .qlegend span:nth-child(3){color:#bddcf5}
.qv .qreader{display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:10px}
.qv .qbar select{flex:1;width:0;max-width:none;text-overflow:ellipsis}
.qv .qbar button,.qv .qtop button{font-size:17px;width:34px;padding:0}
.qv .qpic{display:flex;align-items:center;justify-content:center;position:relative;min-height:0}
.qv button.qimage{display:block;position:relative;overflow:hidden;width:auto;height:auto;max-height:100%;max-width:100%;border:none;padding:0;border-radius:5% / 3.2%;box-shadow:0 6px 18px #0005;background:transparent;cursor:zoom-in}
.qv .qimage img{display:block;max-width:none;max-height:none;object-fit:contain}
.qv .qfoot{justify-content:center}
.qv .qinfo{overflow:auto;scrollbar-width:thin;padding:0 4px 12px 0;overflow-wrap:anywhere}
.qv .qinfo h3{margin:8px 0 14px;font:500 clamp(22px,2.4cqw,32px)/1.14 cond,Arial,sans-serif;color:var(--ink);text-transform:uppercase;letter-spacing:.01em}
.qv .qinfo h4{margin:16px 0 8px;font-size:17px}
.qv .qtag{color:var(--green);font:600 13px demi,Arial,sans-serif}
.qv .qtag b{color:#102226;background:var(--green);display:inline-block;padding:4px 7px;border-radius:4px;margin-right:8px}
.qv button.qedge{display:grid;width:100%;height:auto;grid-template-columns:auto 1fr auto;align-items:baseline;gap:8px;margin:6px 0;padding:10px;text-align:left;line-height:1.45;white-space:normal}
.qv .qedge b{color:var(--sand)}
.qv .qedge span{overflow-wrap:anywhere}
.qv .qinfo p{line-height:1.45;color:#aec1bd;font-size:13px;margin:6px 0}
.qv .qinfo .qaux{display:flex;gap:6px;flex-wrap:wrap}
.qv .qinfo .qreturn{margin:10px 0 0}
.qv .qempty{font-size:13px;line-height:1.4}
@container(max-width:850px){
.qv .qgrid{grid-template-columns:1fr 1fr;grid-template-rows: minmax(420px,65dvh) auto;height:auto}
.qv .qinfo{grid-column:1/-1}
}
@container(max-width:570px){
.qv .qgrid{display:flex;flex-direction:column;gap:14px}
.qv .qreader{order:-2;height:clamp(390px,64dvh,610px)}
.qv .qinfo{order:-1;overflow:visible}
.qv .qmap{height:420px}
.qv .qinfo h3{margin-bottom:8px}
}
`;
document.head.append(style);
const types={quests:'Задание',encounters:'Встреча',items:'Предмет',sheets:'Лист сценария',references:'Памятка'};
window.mountQuest=function(host,opts){
 host._questCleanup?.();
 const root=document.createElement('div');root.className='qv';host.replaceChildren(root);
 function add(parent,tag,cls,label){const node=document.createElement(tag);node.className=cls||'';if(label!==undefined)node.textContent=label;parent.append(node);return node}
 function btn(parent,cls,text,tip,click){const b=add(parent,'button',cls,text);b.type='button';b.title=tip;b.setAttribute('aria-label',tip);b.onclick=click;return b}
 const byId=new Map(opts.cards.map(c=>[String(c.id),c]));
 const links=[],unique=new Set();
 for(const [a,b,l] of opts.edges){
   const u=String(a),v=String(b),key=JSON.stringify([u,v,l]);
   if(!byId.has(u)||!byId.has(v)||unique.has(key)||u===v)continue;
   unique.add(key);links.push([u,v,l])
 }
 const story=c=>['quests','encounters'].includes(c.cat);
 const included=new Set(links.flatMap(([a,b])=>[a,b]));
 const cards=opts.cards.filter(c=>opts.includeAll||story(c)||included.has(String(c.id)));
 if(!cards.length){add(root,'p','','Нет карт квеста');return}
 const ids=cards.map(c=>String(c.id));
 const caption=id=>/^sheet/.test(id)?'Лист '+id.slice(5).replace('-Лицо',''):id;
 const origin=ids.find(k=>/^(NV|H|FT|D|Z|RM)0?1$/.test(k))||ids[0];
 let here=ids.includes(opts.start)?opts.start:origin,reverse=false,zoom=1,backstack=[];
 const grid=add(root,'div','qgrid'),map=add(grid,'div','qmap'),top=add(map,'div','qtop');
 add(top,'strong','',opts.trial?'Г2 · Проба':'Граф квеста');
 if(location.protocol==='file:'&&opts.start==='NV01'&&!opts.trial){
   const swap=btn(top,'','Г2','Посмотреть рабочую редакцию Г2',()=>{
     const show=()=>mountQuest(host,{...window.localQuestG2,trial:true,onClose:()=>mountQuest(host,opts)});
     if(window.localQuestG2){show();return}
     const s=document.createElement('script');s.src='Интерфейс/quest-g2.js';s.onload=show;
     s.onerror=()=>{swap.title='Не удалось открыть рабочую редакцию';swap.disabled=true};document.head.append(s)
   });swap.style.fontSize='13px'
 }
 btn(top,'','−','Уменьшить граф',()=>scale(-.15));
 btn(top,'','+','Увеличить граф',()=>scale(.15));
 btn(top,'','◎','Показать текущую карту на графе',()=>center());
 const pan=add(map,'div','qpan'),world=add(pan,'div','qworld'),legend=add(map,'div','qlegend');
 for(const label of ['Задание','Встреча','Другие карты'])add(legend,'span','',label);
 const reader=add(grid,'div','qreader'),bar=add(reader,'div','qbar');
 const prev=btn(bar,'','←','Предыдущая карта',()=>step(-1));
 const select=add(bar,'select');select.setAttribute('aria-label','Выбрать карту квеста');
 for(const c of cards)select.add(new Option(caption(String(c.id))+' · '+c.title,c.id));
 select.onchange=()=>visit(select.value);
 const next=btn(bar,'','→','Следующая карта',()=>step(1));
 const pic=add(reader,'div','qpic'),foot=add(reader,'div','qfoot');
 const flip=btn(foot,'','Оборот','Перевернуть карту',()=>{reverse=!reverse;picture()});
 const expand=btn(foot,'','Увеличить','Открыть карту целиком',enlarge);
 btn(foot,'','К графу','Перейти к графу квеста',()=>{map.scrollIntoView({block:'nearest'});center()});
 const info=add(grid,'div','qinfo');
 const pos=new Map(),layers=[],depth=new Map();
 function spread(start,level){
   depth.set(start,level);const queue=[start];
   for(const id of queue){
     for(const [a,b] of links)if(a===id&&!depth.has(b)&&story(byId.get(b))){depth.set(b,depth.get(id)+1);queue.push(b)}
   }
 }
 spread(origin,1);
 for(const id of ids)if(!depth.has(id)&&story(byId.get(id)))spread(id,Math.max(...depth.values())+1);
 const last=Math.max(...depth.values())+1;
 for(const id of ids){
   const neighbor=links.find(([a,b])=>b===id&&depth.has(a));
   const rank=depth.get(id)??(neighbor?depth.get(neighbor[0])+1:links.some(e=>e[0]===id&&e[1]===origin)?0:last);
   (layers[rank]??=[]).push(id)
 }
 const svgNS='http://www.w3.org/2000/svg';
 function svg(parent,tag,attrs){const el=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);parent.append(el);return el}
 function center(){
   const p=pos.get(here);if(!p)return;
   pan.scrollLeft=p.x-pan.clientWidth/2;pan.scrollTop=p.y-pan.clientHeight/2
 }
 function scale(delta){zoom=Math.max(.65,Math.min(1.75,zoom+delta));graph()}
 function graph(){
   world.replaceChildren();pos.clear();
   const w=Math.round(64*zoom),h=Math.round(58*zoom);
   const cols=Math.max(3,Math.floor((pan.clientWidth-14)/w));
   const width=Math.max(pan.clientWidth-2,cols*w+14);
   let y=30;
   for(const layer of layers){
     if(!layer)continue;
     for(let i=0;i<layer.length;i+=cols){
       const row=layer.slice(i,i+cols);
       row.forEach((id,j)=>pos.set(id,{x:Math.round(width/2+(j-(row.length-1)/2)*w),y}));
       y+=h
     }
   }
   world.style.width=width+'px';world.style.height=y+'px';
   const canvas=svg(world,'svg',{width,height:y,'aria-hidden':true});
   for(const [name,color] of [['normal','#587574'],['active','#f5ce85']]){
     const marker=svg(svg(canvas,'defs',{}),'marker',{id:'q-arrow-'+name,viewBox:'0 0 8 8',refX:7,refY:4,markerWidth:6,markerHeight:6,orient:'auto'});
     svg(marker,'path',{d:'M0 0L8 4L0 8Z',fill:color})
   }
   const hot=([a,b])=>a===here||b===here;
   for(const edge of [...links].sort((a,b)=>Number(hot(a))-Number(hot(b)))){
     const [a,b]=edge,A=pos.get(a),B=pos.get(b);
     if(!A||!B)continue;
     const active=hot(edge),down=B.y>A.y,sign=down?1:-1;
     const start=A.y+sign*15*zoom,end=B.y-sign*16*zoom;
     const bend=down?(start+end)/2:Math.min(start,end)-14;
     const d=down?'M'+A.x+' '+start+' C'+A.x+' '+bend+' '+B.x+' '+bend+' '+B.x+' '+end:
      'M'+A.x+' '+start+' C'+A.x+' '+bend+' '+(B.x-32)+' '+(end+23)+' '+B.x+' '+end;
     svg(canvas,'path',{d,fill:'none',stroke:active?'#f5ce85':'#587574','stroke-width':active?2:1.2,opacity:active?1:.63,'marker-end':'url(#q-arrow-'+(active?'active':'normal')+')'})
   }
   for(const [id,p] of pos){
     const c=byId.get(id),node=btn(world,'qnode',caption(id),caption(id)+' · '+c.title,()=>visit(id));
     node.dataset.cat=c.cat;node.dataset.other=String(!story(c));node.setAttribute('aria-current',String(id===here));
     Object.assign(node.style,{left:p.x+'px',top:p.y+'px',width:(w-7)+'px',height:(29*zoom)+'px',fontSize:(Math.max(9,12*zoom))+'px'})
   }
   center()
 }
 let drag=null;
 pan.onpointerdown=e=>{if(e.pointerType==='mouse'&&e.button===0&&!e.target.closest('button')){pan.setPointerCapture(e.pointerId);drag=[e.clientX+pan.scrollLeft,e.clientY+pan.scrollTop]}};
 pan.onpointermove=e=>{if(drag)pan.scrollTo(drag[0]-e.clientX,drag[1]-e.clientY)};
 pan.onpointerup=pan.onlostpointercapture=()=>drag=null;
 function place(target,c,full){
   const image=add(target,'img');image.alt=c.title;image.draggable=false;
   const rect=!reverse&&c.rect;
   image.onload=()=>{
     if(!image.isConnected)return;
     const [x,y,w,h,aw,ah]=rect||[0,0,image.naturalWidth,image.naturalHeight,image.naturalWidth,image.naturalHeight];
     const bounds=target.parentNode;
     const k=Math.min(bounds.clientWidth/w,bounds.clientHeight/h);
     Object.assign(target.style,{width:w*k+'px',height:h*k+'px'});
     Object.assign(image.style,{width:aw*k+'px',height:ah*k+'px',marginLeft:-x*k+'px',marginTop:-y*k+'px'})
   };
   image.onerror=()=>{if(!full&&c.thumb&&!rect&&image.getAttribute('src')!==c.thumb)image.src=c.thumb;else image.alt='Не удалось загрузить карту '+c.id};
   image.src=reverse?c.back:c.src;
   if(image.complete&&image.naturalWidth)image.onload()
 }
 function picture(){
   const c=byId.get(here);pic.replaceChildren();
   const box=btn(pic,'qimage','','Увеличить '+here,enlarge);
   place(box,c,false);flip.hidden=!c.back;flip.textContent=reverse?'Лицо':'Оборот'
 }
 function enlarge(){
   const c=byId.get(here);
   if(opts.onOpen&&!reverse){opts.onOpen(here);return}
   const d=add(root,'dialog','qzoom');
   d.style.cssText='position:fixed;inset:0;margin:auto;padding:0;width:98vw;height:97dvh;max-width:98vw;max-height:97dvh;background:#101b1e;border:0;overflow:auto';
   d.onclose=()=>d.remove();d.showModal();
   const holder=add(d,'div');holder.style.cssText='display:flex;align-items:center;justify-content:center;width:100%;height:100%';
   const img=btn(holder,'qimage','','Увеличить или уменьшить',()=>{holder.style.width=holder.style.width==='100%'?'180%':'100%';holder.style.height=holder.style.width;img.firstChild.onload()});
   place(img,c,true);
   const close=btn(d,'','✕','Закрыть',()=>d.close());close.style.cssText='position:fixed;top:3dvh;right:4vw;z-index:5'
 }
 function step(delta){const k=ids[ids.indexOf(here)+delta];if(k)visit(k)}
 function visit(id,remember=true){
   if(!byId.has(id))return;
   if(remember&&id!==here)backstack.push(here);
   if(here!==id&&root.clientWidth<=570)reader.scrollIntoView({block:'start'});
   here=id;reverse=false;select.value=id;prev.disabled=id===ids[0];next.disabled=id===ids.at(-1);
   const c=byId.get(id);
   info.replaceChildren();info.scrollTop=0;
   const tag=add(info,'div','qtag');add(tag,'b','',caption(id));tag.append(types[c.cat]||c.label||'Карта');
   add(info,'h3','',c.title);
   const aux=add(info,'div','qaux');
   if(backstack.length)btn(aux,'','← Назад','Вернуться к предыдущему выбору',()=>visit(backstack.pop(),false));
   if(id!==origin)btn(aux,'','В начало','Открыть начало квеста',()=>visit(origin));
   const edges=(forward)=>{
     const rows=links.filter(e=>e[forward?0:1]===id);
     if(!rows.length)return;
     add(info,'h4','',forward?'Дальше':'Откуда пришли');
     for(const e of rows){
       const target=e[forward?1:0],other=byId.get(target);
       const label=forward&&e[2]&&String(e[2])!==other.title?other.title+' · '+String(e[2]):other.title;
       const b=btn(info,'qedge','',target+' · '+label,()=>visit(target));add(b,'b','',caption(target));add(b,'span','',label);add(b,'span','',forward?'→':'↩')
     }
   };
   if(!links.some(e=>e[0]===id))add(info,'p','','В графе нет исходящих переходов для этой карты.');
   edges(true);edges(false);
   if(opts.alternative){const alt=add(info,'div','qaux');for(const [title,href] of opts.alternative(id))btn(alt,'qreturn',title,title,()=>location.href=href)}
   if(opts.onClose)btn(info,'qreturn',opts.trial?'Прежняя колода':'Все компоненты','Вернуться к сценарию',opts.onClose);
   picture();graph();
   opts.onSelect?.(id);
 }
 const observer=new ResizeObserver(()=>{graph();pic.querySelector('img')?.onload?.()});
 observer.observe(pic);observer.observe(pan);
 root.addEventListener('keydown',e=>{if(e.target.closest('select,dialog,input'))return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}});
 host._questCleanup=()=>{observer.disconnect();root.remove();delete host._questCleanup};
 visit(here,false);
 return {visit,destroy:host._questCleanup}
}
})();