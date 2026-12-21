// Positions are editorial. Edges and titles come from the verified scenario manifest.
window.renderMojave = function(container,openCard,data) {
  const pos = {
    1:[4.5,0],2:[4,1],3:[5,1],4:[4.5,2],5:[3,3],6:[4,3],7:[5,3],8:[6,3],
    9:[4,4],11:[5,4],12:[6,4],14:[4,5],16:[5,5],15:[6,5],17:[7,5],
    10:[3,6],21:[5,6],13:[6,6],18:[4,6],20:[6,7],19:[4,8],22:[3.5,9],23:[4.5,9],
    24:[1,4],25:[2,4],26:[1,5],27:[0,6],28:[1,7],29:[2,5],30:[2,6],31:[1,8],
    32:[9,0],33:[9,1],34:[9,2],35:[8,3],36:[8,4],37:[9,5],38:[9,6],
    39:[3,7],40:[3,8],41:[2,2],42:[3,1],43:[2,0],44:[3,5],45:[2,3]
  };
  const id = n=>'NV'+String(n).padStart(2,'0');
  const map=new Map(data.cards.map(c=>[c.id,c]));
  const root=document.createElement('div');
  root.className='nvMap';
  root.innerHTML=`<style>
  .nvMap{background:#0b2226;border:1px solid #33565a;border-radius:14px;padding:clamp(7px,1.3vw,20px);color:#e7eee8;font:14px/1.35 system-ui,sans-serif}
  .nvMap .bar{display:flex;flex-wrap:wrap;gap:7px;align-items:center}
  .nvMap button{min-height:40px;padding:7px 12px;border:1px solid #40706f;border-radius:9px;color:#cce2df;background:#173337;cursor:pointer;font:inherit}
  .nvMap button[aria-pressed=true]{background:#ffcb73;color:#0b2226;border-color:#ffcb73}
  .nvMap p{margin:12px 0;color:#a6c5c4}
  .nvMap .pan{overflow:auto;max-height:68dvh;overscroll-behavior:contain;cursor:grab;scrollbar-color:#678883 #0a1e21;position:relative;background:radial-gradient(#294145 1px, transparent 1px) 0 0/19px 19px;border-radius:9px}
  .nvMap .pan:active{cursor:grabbing}
  .nvMap .world{position:relative;user-select:none;margin:auto}
  .nvMap svg{position:absolute;inset:0;pointer-events:none}
  .nvMap .point{position:absolute;transform:translate(-50%,-50%);width:105px;height:53px;display:grid;align-content:center;justify-items:center;gap:3px;padding:0;background:#133e35;border-color:#7bccac;color:#adf2d0;font-size:12px}
  .nvMap .point.enc{border-radius:26px;background:#44361c;color:#ffdf8a;border-color:#edb954}
  .nvMap .entry{outline:2px solid #e8ad58;outline-offset:3px}
  .nvMap .point b{font:bold 17px/1 system-ui}
  .nvMap .point.active,.nvMap button:focus-visible{outline:3px solid white;outline-offset:3px}
  .nvMap .info{min-height:2.8em;padding-top:10px;color:#ffd687}
  </style><div class="bar"><button aria-pressed="true">Весь сценарий · 45</button><button aria-pressed="false">Основной сюжет · 23</button><button aria-label="Вернуться к началу графа">К началу</button></div>
  <p>Прямоугольник — задание, овал — встреча. Двойной контур отмечает вход с листа сценария. Перетаскивайте схему мышью или пальцем. Нажмите номер, чтобы открыть карту.</p>
  <div class="pan" tabindex="0" aria-label="Граф карт Мохаве"><div class="world"></div></div><div class="info" aria-live="polite"></div>`;
  container.replaceChildren(root);
  const pan=root.querySelector('.pan'), world=root.querySelector('.world'), info=root.querySelector('.info');
  const [all,story,home]=root.querySelectorAll('button');
  let drag;
  pan.onpointerdown=e=>{
    if(e.pointerType!=='mouse'||e.button||e.target.closest('button'))return;
    pan.setPointerCapture(e.pointerId);
    drag=[e.clientX+pan.scrollLeft,e.clientY+pan.scrollTop];
  };
  pan.onpointermove=e=>{if(drag)pan.scrollTo(drag[0]-e.clientX,drag[1]-e.clientY)};
  pan.onlostpointercapture=pan.onpointerup=pan.onpointercancel=()=>{drag=null};
  function show(main){
    story.setAttribute('aria-pressed',String(main));all.setAttribute('aria-pressed',String(!main));
    const dx=136,dy=106,left=main?3:0,width=(main?5:10)*dx,height=10*dy;
    const point=(x,y)=>[(x-left+.5)*dx,(y+.5)*dy];
    const nodes=new Map();
    const arrows=[];
    world.style.width=width+'px';world.style.height=height+'px';world.replaceChildren();
    info.textContent='Выберите карту, чтобы увидеть входящие и исходящие переходы.';
    for(const [key,[x,y]] of Object.entries(pos)){
      const n=Number(key);if(main&&n>23)continue;
      const c=map.get(id(n)),[cx,cy]=point(x,y);
      const b=document.createElement('button');
      b.className='point'+(c.cat==='encounters'?' enc':'')+([1,32].includes(n)?' entry':'');
      b.title=c.title;b.setAttribute('aria-label',c.id+' · '+c.title);
      b.style.left=cx+'px';b.style.top=cy+'px';
      const num=document.createElement('b');num.textContent=c.id;
      b.append(num,document.createTextNode(c.label==='Особые встречи'?'Особая':c.label));
      b.onclick=()=>openCard(c.id);
      b.onmouseenter=b.onfocus=()=>highlight(n);
      world.append(b);nodes.set(n,b);
    }
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('width',width);svg.setAttribute('height',height);world.prepend(svg);
    const paths=[];
    for(const [a,b] of data.relations){
      const n=Number(a.slice(2)),m=Number(b.slice(2));
      if(a!==id(n)||b!==id(m)||!nodes.has(n)||!nodes.has(m))continue;
      const [x,y]=point(...pos[n]),[u,v]=point(...pos[m]);
      const dir=Math.sign(v-y);
      const start=y+dir*29,end=v-dir*34;
      const gap=y+dir*(dy/2+((m%3)-1)*7);
      const lane=(x+Math.sign(u-x)*dx/2);
      let d;
      if(!dir){
        const s=Math.sign(u-x);d='M'+(x+s*54)+' '+y+' H'+(u-s*60);
      }else if(Math.abs(y-v)<=dy){
        d='M'+x+' '+start+' V'+gap+' H'+u+' V'+end;
      }else{
        const channel=({'6-10':3.5,'7-10':3.5,'8-16':5.5,'17-19':6.5,'34-37':8.5,'26-28':.5})[n+'-'+m];
        const gate=channel==null?lane:point(channel,0)[0];
        d='M'+x+' '+start+' V'+gap+' H'+gate+' V'+(v-dir*dy/2)+' H'+u+' V'+end;
      }
      arrows.push([n,m]);paths.push('<path d="'+d+'" stroke="#739d9e" stroke-width="1.8" fill="none" stroke-linejoin="round" marker-end="url(#nvArrow)"/>');
    }
    svg.innerHTML='<defs><marker id="nvArrow" viewBox="0 0 8 8" refX="7" refY="4" markerUnits="userSpaceOnUse" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L8 4 0 8Z" fill="#b9d1c9"/></marker></defs>'+paths.join('');
    function highlight(n){
      const incoming=[],outgoing=[];
      nodes.forEach((b,k)=>b.classList.toggle('active',n===k));
      arrows.forEach(([a,b],i)=>{
        if(n===a)outgoing.push(id(b));if(n===b)incoming.push(id(a));
        const path=svg.children[i+1];
        path.setAttribute('stroke',n===a?'#ffcd70':n===b?'#94f4d0':'#527979');
        path.setAttribute('stroke-width',n===a||n===b?'3':'1.4');
      });
      info.textContent=id(n)+' · '+map.get(id(n)).title+'  |  Откуда: '+(incoming.join(', ')||'лист сценария')+'  |  Куда: '+(outgoing.join(', ')||'конец ветки');
    }
    home.onclick=()=>pan.scrollTo(point(...pos[1])[0]-pan.clientWidth/2,0);
    home.onclick();
  }
  all.onclick=()=>show(false);story.onclick=()=>show(true);show(false);
};

