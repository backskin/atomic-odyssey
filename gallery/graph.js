// @ts-check
(() => {
  // Чистовые.json · H01–H24. Каждая пара обозначает переход между картами.
  const paths = [
    [2,3], [4,6,3], [4,5], [7,9], [7,9], [5,4], [8,9],
    [11,9], [10,12], [11,12], [13,14], [13,14], [], [],
    [16,17], [17,18], [18], [], [20,21], [21], [], [23], [24], []
  ];
  const titles = ["Добро пожаловать в Голливудскую пустошь","Цена за голову","Человек под прилавком","Хорошие солдаты…","Медведь наносит ответный удар","Подмена","Приказ старейшины","Собственность Братства","Пепел Шейди-Сэндс","Последняя просьба","Следуйте приказам","Командуй и завоёвывай","Война никогда не меняется","Огни Лос-Анджелеса","Заглот","Мутировавшее безумие","Лечат даром","Дружелюбный сосед","Супер-пупер органы","Гнев Правитилства","Проблемы беженцев","Высшая мера","Вторник — день изгнания","Норма выдачи"];
  const wilderness = [6,15,19,24], settlement = [7,10,17,20,22];
  const repeats = [15,17,19,20,22];
  const groups = [
    ['Уилзиг и Обсерватория', [[1],[2],[6,3],[4,5],[7],[8,9],[10],[11,12],[13,14]]],
    ['Заглот и Убежище 4', [[15],[16,17],[18]]],
    ['Супердупермарт и Правитилство', [[19],[20],[21]]],
    ['Изгнание и пайки', [[22],[23],[24]]]
  ];
  const code = n => 'H' + String(n).padStart(2,'0');
  const css = `
  .hw24 {color:#ebf6f1;background:#0a2328;box-sizing:border-box;border:1px solid #33565a;border-radius:14px;padding:clamp(8px,2vw,22px);font:15px/1.45 system-ui,sans-serif;min-width:0}
  .hw24 * {box-sizing:border-box}
  .hw24 .modes,.hw24 .key {display:flex;flex-wrap:wrap;gap:8px;align-items:center}
  .hw24 button {cursor:pointer;font:inherit;line-height:1.15;letter-spacing:normal;text-transform:none;min-width:0;margin:0;box-shadow:none}
  .hw24 .modes button {min-height:44px;background:#13383e;color:#dbedea;border:1px solid #42656a;padding:8px 14px;border-radius:8px;font-weight:650}
  .hw24 button[aria-pressed=true] {background:#ffc46a;color:#10282b;border-color:#ffc46a}
  .hw24 .key {gap:6px 16px;margin:14px 0;color:#bfd6d5;font-size:13px}
  .hw24 .key b:before {display:inline-block;content:'';width:14px;height:10px;border-radius:2px;background:#86e1ae;margin-right:6px}
  .hw24 .key b+b:before {border-radius:8px;background:#ffd671}
  .hw24 h3 {font:700 20px/1.2 "Arial Narrow","Roboto Condensed",sans-serif;font-stretch:condensed;color:#fff4d8;margin:0;letter-spacing:.01em}
  .hw24 .route {padding:16px 0 0;border-top:1px solid #33565a}
  .hw24 .branches {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:18px;margin-top:18px}
  .hw24 .board {position:relative;max-width:1220px;margin:0 auto}
  .hw24 .board svg {width:100%;height:100%;position:absolute;inset:0;pointer-events:none}
  .hw24 .node {position:absolute;transform:translate(-50%,-50%);border-radius:7px;padding:0;border:1px solid #86e1ae;background:#17493d;color:#a6f6c6;font-size:13px;display:grid;align-content:center;justify-items:center;gap:2px}
  .hw24 .node.enc {border-radius:35px;background:#473917;color:#ffe089;border-color:#ffd671}
  .hw24 .node strong {font:bold 17px/1.1 "Arial Narrow",sans-serif}
  .hw24 .node.entry {outline:2px solid #ffb34e;outline-offset:3px}
  .hw24 .node.hot {background:#86e1ae;color:#092526}
  .hw24 .node.enc.hot {background:#ffda76}
  .hw24 button:focus-visible {outline:3px solid white;outline-offset:3px}
  .hw24 .hint {color:#c3dad8;font-size:14px;margin:0;max-width:85ch}
  .hw24 .hint strong {color:#ffcb77}
  `;

  /** @param {HTMLElement} container @param {(key:string)=>void} openCard */
  function renderGraph(container, openCard) {
    const root = document.createElement('div');
    root.className='hw24';
    root.innerHTML=`<style>${css}</style>
      <div class="modes" role="group" aria-label="Состав схемы">
        <button type="button" aria-pressed="true">Весь сценарий</button>
        <button type="button" aria-pressed="false">Основной сюжет</button>
      </div>
      <div class="key"><b>Задание</b><b>Встреча</b><span>Двойная рамка — вход с листа</span><span>↻ Возможен возврат встречи</span></div>
      <div class="route"></div>
      <p class="hint">Нажмите на номер, чтобы открыть карту. С H04 и H05 также открывается базовая карта 107.
      <strong>Для перехода к H14</strong> нужна крышка с H10 на H11 или H12 и выполнение второй цели. На H14 Молдейвер может дать городу свет даже при захвате холма Братством.</p>
      <div class="branches"></div>`;
    container.replaceChildren(root);
    const branches=root.querySelector('.branches');
    const modes=root.querySelectorAll('.modes button');
    modes.forEach((button,i)=>button.addEventListener('click',()=>{
      modes.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      branches.style.display=i?'none':'grid';
    }));
    groups.forEach(([title,levels],index)=>{
      const section=index?document.createElement('div'):root.querySelector('.route');
      section.className='route';
      if(index) branches.append(section);
      section.innerHTML=`<h3>${title}</h3><div class="board"><svg aria-hidden="true"></svg></div>`;
      const board=section.querySelector('.board'), svg=board.querySelector('svg');
      const nodes=new Map();
      for(const n of levels.flat()){
        const deck=wilderness.includes(n)?'Пустошь':settlement.includes(n)?'Поселение':'Задание';
        const btn=document.createElement('button');
        btn.type='button';
        btn.className='node'+(deck==='Задание'?'':' enc')+(levels[0][0]===n?' entry':'');
        btn.title=titles[n-1];
        btn.setAttribute('aria-label',code(n)+' · '+btn.title+' · '+deck+(repeats.includes(n)?' · Возможен возврат':''));
        btn.innerHTML=`<strong>${code(n)}${repeats.includes(n)?' ↻':''}</strong><span>${deck}</span>`;
        btn.addEventListener('click',()=>openCard(code(n)));
        for(const e of ['mouseenter','focus']) btn.addEventListener(e,()=>highlight(n));
        for(const e of ['mouseleave','blur']) btn.addEventListener(e,()=>highlight(null));
        board.append(btn);
        nodes.set(n,btn);
      }
      function highlight(n){
        nodes.forEach((btn,id)=>btn.classList.toggle('hot',n===id));
        for(const edge of svg.children){
          const hot=edge.getAttribute('data-pair').split('-').includes(String(n));
          edge.setAttribute('color',hot?'#ffbf57':'#78aaa8');
          edge.setAttribute('stroke-width',hot?'3':'1.7');
        }
      }
      function layout(width){
        if(!width) return;
        const vertical=width<(index?320:1000);
        const length=levels.length;
        const step=vertical?88:width/length;
        const depth=vertical?width:(index?172:246);
        const bw=vertical?Math.min(126,depth*.39):Math.min(104,step-24);
        const bh=52;
        board.style.height=(vertical?length*step:depth)+'px';
        const pos=new Map();
        levels.forEach((row,i)=>row.forEach((n,j)=>{
          const u=(i+.5)*step,v=depth*(row.length===1?.5:j?.75:.25);
          pos.set(n,[u,v]);
          const btn=nodes.get(n);
          Object.assign(btn.style,{width:bw+'px',height:bh+'px',left:(vertical?v:u)+'px',top:(vertical?u:v)+'px',fontSize:bw<86?'11px':'13px'});
        }));
        // Координаты вдоль и поперёк маршрута. На узком экране меняется направление чтения.
        const p=(u,v)=>vertical?v+','+u:u+','+v;
        const r=(vertical?bh:bw)/2;
        let markup='';
        for(const [a,[x,y]] of pos) for(const b of paths[a-1]){
          const [u,v]=pos.get(b);
          const end=u-r-(b===levels[0][0]?6:2);
          const start=x+r+(a===levels[0][0]?6:1);
          let d;
          if(x===u){
            const s=(vertical?bw:bh)/2;
            d=`M${p(x,y+s)} L${p(x,v-s-9)}`;
            markup+=arrow(a,b,d,p(x-4,v-s-10),p(x,v-s-2),p(x+4,v-s-10));
            continue;
          }
          if(u-x>step*1.5){
            const rail=[2,8,19].includes(a)?8:depth-8;
            const left=x+step/2,right=u-step/2;
            d=`M${p(start,y)} H${left} V${rail} H${right} V${v} H${end-7}`;
            if(vertical) d=`M${p(start,y)} V${left} H${rail} V${right} H${v} V${end-7}`;
          }else{
            const m=(x+u)/2;
            d=`M${p(start,y)} C${p(m,y)} ${p(m,v)} ${p(end-7,v)}`;
          }
          markup+=arrow(a,b,d,p(end-8,v-4),p(end,v),p(end-8,v+4));
        }
        svg.innerHTML=markup;
      }
      function arrow(a,b,d,l,m,r){
        return `<g data-pair="${a}-${b}" color="#78aaa8" stroke-width="1.7"><path d="${d}" fill="none" stroke="currentColor" stroke-linejoin="round"/><path d="M${l} L${m} L${r} Z" fill="currentColor"/></g>`;
      }
      const observer=new ResizeObserver(([entry])=>layout(entry.contentRect.width));
      observer.observe(board);
      layout(board.clientWidth);
    });
  }
  Object.assign(window,{renderGraph});
})();
