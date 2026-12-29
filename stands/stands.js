// current routes
const routeVersion="7840485494cf337e",routeItems=[{"name":"Красный караван · Поселения 1","edition":0,"wide":false,"route":0},{"name":"Красный караван · Поселения 2","edition":0,"wide":false,"route":1},{"name":"Красный караван · Поселения 3","edition":0,"wide":false,"route":2},{"name":"Красный караван · Пустоши 1","edition":0,"wide":false,"route":3},{"name":"Красный караван · Пустоши 2","edition":0,"wide":false,"route":4},{"name":"Красный караван · Пустоши 3","edition":0,"wide":false,"route":5}];Object.assign(items[5],routeItems[0]);items.push(...routeItems.slice(1));
// end routes
const $=x=>document.querySelector(x),tabs=[...document.querySelectorAll('nav button')],dlg=$('dialog')
const editions=['Атомная Одиссея','Базовая игра','Новая Калифорния']
let tab=0,shown=[],index=0,current,all=0
const limit=(v,a,b)=>Math.max(a,Math.min(b,v))
function model(i,host,big){
 const item=items[i],scene=document.createElement('div')
 scene.className='space'
 const h=item.wide?112:180,w=item.wide?180:112
 scene.innerHTML='<div class="rig"><div class="pivot"></div></div>'
 const rig=scene.firstChild,card=rig.firstChild
 card.style.setProperty('--w',w+'px');card.style.setProperty('--h',h+'px')
 for(let z=-3.4;z<3.5;z+=.85)card.insertAdjacentHTML('beforeend','<div class="edge" style="transform:translateZ('+z+'px)"></div>')
 for(let dir of [-1,1]){
  const edge=document.createElement('div')
  edge.style.cssText='position:absolute;background:linear-gradient(90deg,#e1ceb0,#96826c 35%,#b79f82 85%,#f4ead9);bottom:-79px;left:-3.5px;width:7px;height:'+(h-16)+'px;transform:translateX('+(dir*w/2)+'px) rotateY(90deg)'
  card.append(edge)
 }
 for(let j=0;j<2;j++)card.insertAdjacentHTML('beforeend','<img alt="" draggable="false" src="'+(item.route?'../gallery/caravan/'+item.route+'-'+j+'.webp?v='+routeVersion:i+'-'+j+'.webp?v=57db30df37de7026')+'" style="transform:rotateY('+180*j+'deg) translateZ(3.55px) scale(.25)">')
 for(let k=0;k<2;k++)card.insertAdjacentHTML('beforeend','<div class="lip" style="transform:rotateY('+180*k+'deg) translateZ(5px)"></div>')
 for(let k=0;k<6;k++)rig.insertAdjacentHTML('beforeend','<div class="disk '+(k===5?'lower':'')+'" style="top:'+(24+2*k)+'px"></div>')
 host.append(scene)
 const m={yaw:all,tilt:-12,zoom:1}
 m.draw=()=>{
  let s=Math.min(scene.clientHeight/239,scene.clientWidth/202)*m.zoom
  const dy=item.wide?34:0
  rig.style.transform='scale3d('+[s,s,s]+') rotateX('+m.tilt+'deg) translateY(-'+dy+'px)'
  card.style.transform='rotateY('+m.yaw+'deg)'
 }
 m.draw()
 let start,drag=false,skip=false
 scene.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  start=[e.clientX,e.clientY,m.yaw,m.tilt];drag=skip=false;scene.setPointerCapture(e.pointerId)
 }
 scene.onpointermove=e=>{
  if(!start||!e.isPrimary)return
  let x=e.clientX-start[0],y=e.clientY-start[1]
  if(!drag&&Math.hypot(x,y)<5)return
  drag=skip=true;m.yaw=start[2]+x*(big?.55:1)
  m.tilt=limit(start[3]-y*.4,-64,64);m.draw()
 }
 scene.onpointerup=scene.onpointercancel=scene.onlostpointercapture=()=>start=null
 scene.onclick=e=>{if(skip){e.stopPropagation();skip=false}}
 if(big)scene.onwheel=e=>{e.preventDefault();zoom(e.deltaY>0?.9:1.1)}
 return m
}
function render(){
 const grid=$('#grid');grid.replaceChildren();shown=[]
 tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===tab))
 items.forEach((item,i)=>{
  let type=item.wide?2:item.route!==undefined?3:1
  if(tab&&tab!==type||+$('select').value>=0&&+$('select').value!==item.edition)return
  const el=document.createElement('button');el.className='tile';grid.append(el)
  let m=model(i,el,false);m.i=i;let k=shown.length;shown.push(m)
  el.insertAdjacentHTML('beforeend','<span>'+item.name+'</span><small>'+editions[item.edition]+'</small>')
  el.onclick=()=>openItem(k)
 })
 $('#count').textContent=shown.length
 if(!shown.length)grid.innerHTML='<p>В этом издании таких стендиков нет. Смените издание или категорию.</p>'
}
function openItem(k){
 index=(k+shown.length)%shown.length
 const m=shown[index],item=items[m.i]
 if(!dlg.open)dlg.showModal()
 $('h2').textContent=item.name
 $('#info').textContent=editions[item.edition]+'  ·  '+(item.wide?'45 × 28':'28 × 45')+' мм'
 $('#large').replaceChildren();current=model(m.i,$('#large'),true)
 current.yaw=m.yaw;current.tilt=m.tilt;current.draw()
}
function turn(v){
 all=v;$('#turn').value=v;$('output').textContent=v+'°'
 shown.forEach(m=>{m.yaw=v;m.tilt=-12;m.draw()})
}
function zoom(f){current.zoom=limit(current.zoom*f,.6,2.3);current.draw()}
tabs.forEach((b,k)=>b.onclick=()=>{tab=k;render()})
$('select').onchange=()=>{tab=0;render()}
$('#turn').oninput=e=>turn(+e.target.value)
$('#reset').onclick=()=>turn(0);$('#reverse').onclick=()=>turn(180)
$('#close').onclick=()=>dlg.close();$('#next').onclick=()=>openItem(index+1);$('#prev').onclick=()=>openItem(index-1)
$('#less').onclick=()=>zoom(.83);$('#more').onclick=()=>zoom(1.2)
$('#front').onclick=()=>{current.yaw=0;current.tilt=-10;current.zoom=1;current.draw()}
$('#flip').onclick=()=>{current.yaw=180;current.draw()}
dlg.onkeydown=e=>{if(e.key==='ArrowRight')openItem(index+1);if(e.key==='ArrowLeft')openItem(index-1)}
window.onresize=()=>{shown.forEach(m=>m.draw());if(dlg.open)current.draw()}
render()
