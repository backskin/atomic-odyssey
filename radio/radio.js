const $=id=>document.getElementById(id), grid=$('grid'), view=$('view'), face=$('face'), picture=$('picture');
let list, index, back, deck, timer;
const hash=s=>history.replaceState(null,'',location.pathname+location.search+(s?'#'+s:''));
function filter(key){
  deck=key;
  const keys=['all','a','b','x','y'];
  document.documentElement.style.setProperty('--station',[61,28,79,46,67][keys.indexOf(key)]+'%');
  document.querySelectorAll('[data-f]').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.f===key));
  list=cards.filter(({id})=>{
    const odd=Number(id.slice(1))%2===1;
    const mix=(id[0]==='a')===odd?'x':'y';
    return key==='all'||key===id[0]||key===mix;
  });
  grid.replaceChildren(...list.map((card,i)=>{
    const b=document.createElement('button'),img=new Image();
    img.alt=card.code+' · '+card.name;
    img.loading=i<4?'eager':'lazy';
    img.src='img/'+card.id+'-sm.png?v=jack-cd1f6f';
    b.append(img);b.onclick=()=>openCard(i);return b;
  }));
}
function openCard(i,reverse=false){
  index=(i+list.length)%list.length;
  back=reverse;
  const card=list[index];
  view.classList.remove('zoom');
  picture.setAttribute('aria-label','Увеличить карту');
  face.src='img/'+(back?card.id[0]+'-back':card.id)+'.png?v=jack-cd1f6f';
  face.alt=back?'Рубашка':card.name+' — '+card.note+'. '+card.body;
  picture.setAttribute('aria-description',face.alt);
  $('position').textContent=card.code+'　·　'+(index+1)+' / '+list.length;
  $('flip').textContent=back?'↻ Лицо':'↻ Перевернуть';
  $('share').textContent='Скопировать ссылку';
  if(!view.open)view.showModal();
  view.scrollTo(0,0);
  hash(deck+'/'+card.id);
}
document.querySelectorAll('[data-f]').forEach(btn=>btn.onclick=()=>{filter(btn.dataset.f);hash(deck)});
$('next').onclick=()=>openCard(index+1);
$('prev').onclick=()=>openCard(index-1);
$('flip').onclick=()=>openCard(index,!back);
picture.onclick=()=>{
  const big=view.classList.toggle('zoom');
  picture.setAttribute('aria-label',big?'Уменьшить карту':'Увеличить карту');
  view.scrollTo((view.scrollWidth-view.clientWidth)/2,0);
};
$('share').onclick=async()=>{
  try{await navigator.clipboard.writeText(location.href);$('share').textContent='Ссылка скопирована'}
  catch{prompt('Ссылка на карту',location.href)}
  clearTimeout(timer);timer=setTimeout(()=>$('share').textContent='Скопировать ссылку',2000)
};
$('help').onclick=()=>$('rules').showModal();
document.querySelectorAll('dialog').forEach(d=>{
  d.querySelector('.exit').onclick=()=>d.close();
  d.onclick=e=>{if(e.target===d)d.close()};
});
view.onclose=()=>{view.classList.remove('zoom');hash(deck==='all'?'':deck)};
view.onkeydown=e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();openCard(index+(e.key==='ArrowRight'?1:-1))}
};
let start;
picture.ontouchstart=e=>start=e.touches[0];
picture.addEventListener('touchend',e=>{
  if(!start||view.classList.contains('zoom'))return;
  const end=e.changedTouches[0],dx=end.clientX-start.clientX;
  if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(end.clientY-start.clientY)){e.preventDefault();openCard(index+(dx<0?1:-1))}
},{passive:false});
function restore(){
  const [key,id]=location.hash.slice(1).split('/');
  filter(['a','b','x','y'].includes(key)?key:'all');
  const i=list.findIndex(c=>c.id===id);
  if(i>=0)openCard(i);
}
restore();
window.onhashchange=()=>{if(location.hash!=='#odds')restore()};

radioStats(cards,document.getElementById('stats'));
if(location.hash==='#odds') document.getElementById('odds').scrollIntoView();
