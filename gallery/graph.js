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
  const repeats = [7,15,17,19,20,22];
  const groups = [
    ['Уилзиг и Обсерватория', [[1],[2],[6,3],[4,5],[7],[8,9],[10],[11,12],[13,14]]],
    ['Заглот и Убежище 4', [[15],[16,17],[18]]],
    ['Супердупермарт и Правитилство', [[19],[20],[21]]],
    ['Изгнание и пайки', [[22],[23],[24]]]
  ];
  const code = n => 'H' + String(n).padStart(2,'0');
  // Each position is a printed option. A nested array denotes a conditional outcome.
  const variants = [
    [2,3],[4,6,3],[4,5,5],[7,9],[7,9],[5,4],[8,9],[11,9],[10,12,12],[11,12],
    [13,[14,13]],[13,[14,13]],[0,0,0],[0,0,0],[17,16],[17,18],[18,18],[0,0],
    [20,20,21],[21,21],[0,0],[23,23,22],[24,24],[0,0,0]
  ];
  const entries = {1:'Лист 6 → выложите H01 при подготовке',15:'Лист 6 → Пустошь · уровень 3 и выше',19:'Лист 6 → Пустошь',22:'Лист 6 → Поселение'};
  const notes = {
    3:'Цели ① и ② дают «План обходных путей» (H03). После ③ карта уходит в мусорку.',
    4:'Обе цели также открывают 107.',5:'Обе цели также открывают 107. Сохранённая H03 даёт переброс.',
    7:'В поселении ниже уровня 3 разыгрывают следующую встречу, а H07 добавляют обратно.',
    9:'Только ① ведёт к вводу кода. По ② и ③ на H12 крышки нет.',
    10:'После выбора положите крышку на новое задание. Ход заканчивается.',
    11:'① уничтожает пульт. При выборе ② после подкрепления уберите один жетон по тексту карты.',
    12:'Только ② без крышки даёт проводников (H12).',
    13:'При выборе ② закрывается и линия дирижабля. Без дирижабля цель выполняют в Лагере на перекрёстке.',
    14:'Код введён. Судьба города зависит от последнего выбора.',
    15:'При провале добавьте H15 обратно. Жетон Заглота не требуется.',
    17:'В Башне разыгрывают следующую встречу и добавляют H17 обратно. По ② на H18 кладут крышку.',
    19:'По ① обе цены ведут к H20. При провале ② или ③ добавьте H19 обратно.',
    20:'При провале добавьте H20 обратно.',22:'При провале ② и после торговли ③ добавьте H22 обратно.',
    23:'Только ① даёт «Накладную на провиант» (H23).',24:'С накладной доступны ① и ③, без неё ② и ③.'
  };
  function explain(section,levels){
    const panel=document.createElement('div');
    panel.className='explain';
    panel.innerHTML='<label>Переходы <select aria-label="Переходы по карте"></select></label><div class="steps" aria-live="polite"></div>';
    section.insertBefore(panel,section.querySelector('.board'));
    const select=panel.querySelector('select'), steps=panel.querySelector('.steps');
    for(const n of levels.flat().sort((a,b)=>a-b))select.add(new Option(code(n),String(n)));
    const option=j=>'①②③'[j];
    function describe(n){
      select.value=String(n);
      const incoming=[],outgoing=[];
      if(entries[n])incoming.push(entries[n]);
      variants.forEach((row,i)=>row.forEach((value,j)=>{
        for(const target of [value].flat()){
          if(!target)continue;
          const condition=Array.isArray(value)?(target===14?' с крышкой':' без крышки'):'';
          const src=code(i+1)+option(j)+condition;
          if(target===n&&n!==i+1)incoming.push(src);
          if(n===i+1){
            const how=target===10?'сразу ':wilderness.includes(target)?'в Пустошь ':settlement.includes(target)?'в Поселение ':'';
            outgoing.push(option(j)+condition+' → '+(target===n?'вернуть '+code(n):how+code(target)));
          }
        }
      }));
      steps.replaceChildren();
      for(const [label,value] of [['Вход',incoming.join('  ·  ')],['Дальше',outgoing.join('  ·  ')||'Конец этой ветки'],['',notes[n]]]){
        if(!value)continue;
        const line=document.createElement('div'),b=document.createElement('b');
        b.textContent=label?label+'  ':'';
        line.append(b,value); steps.append(line);
      }
    }
    select.onchange=()=>describe(Number(select.value));
    describe(levels[0][0]);
  }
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
  .hw24 .explain,.hw24 .other {border:1px solid #33565a;border-radius:10px;background:#102e33;margin:12px 0;font:14px/1.5 system-ui,sans-serif}
  .hw24 .explain {display:flex;flex-wrap:wrap;align-items:flex-start;gap:8px 20px;padding:12px}
  .hw24 .explain label {display:flex;align-items:center;gap:8px}
  .hw24 .explain select {font:inherit;font-weight:bold;padding:7px 10px;color:#fff4d8;background:#143d42;border:1px solid #61888b;border-radius:7px;min-height:40px}
  .hw24 .steps {flex:1 1 270px;color:#c5dcd9}
  .hw24 .steps b,.hw24 .other summary {color:#ffd18b;font-weight:700}
  .hw24 .other summary {cursor:pointer;padding:14px}
  .hw24 .origins {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:16px;padding:8px 14px 14px}
  .hw24 .origins p {margin:8px 0 0;color:#cee4e1}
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
      <p class="hint">Выберите номер в списке «Переходы», чтобы увидеть входы и варианты. Нажмите на саму карту, чтобы прочитать её. Побочные истории начинаются с листа 6 независимо от основной линии.
      <strong>Для перехода к H14</strong> нужна крышка с H10 на H11 или H12 и выполнение второй цели. На H14 Молдейвер может дать городу свет даже при захвате холма Братством.</p>
      <div class="branches"></div>
      <details class="other"><summary>База и «Новая Калифорния» · откуда берутся задания</summary>
      <div class="origins">
        <div><h3>Дирижабль Братства</h3>
        <p>H04①② или H05①② → 107. Ещё два входа — 102① и успех 104①. Это одна и та же карта.</p>
        <p>107① → 108 → 111. По 107② открывается 109, в Пустошь добавляется 110. По 109② → 111. H13② закрывает действующее задание дирижабля и убирает 110, если она ещё в колоде.</p></div>
        <div><h3>Подготовка по листу 6</h3>
        <p>В Поселение добавляют по одному случайному экземпляру ◆243 и ◆244. Номер один и тот же, задания на разных экземплярах отличаются.</p>
        <p>◆243① → 190 или 203. По ② встреча возвращается в колоду.</p>
        <p>◆244 · варианты ① / ② в трёх экземплярах — 226 / 220, 220 / 234 или 234 / 226.</p></div>
        <div><h3>«Атомные узы»</h3>
        <p>Лист 7 → 067 только при открытой на старте задаче «Исследовать 1 убежище». 067① → 068 → 071. 067② → 069 → 070.</p>
        <p>Посещение Башни по H18 само по себе задачу не выполняет.</p></div>
        <div><h3>Стартовые встречи со звездой</h3>
        <p>Пустошь НК · стадо диких браминов ② → 214 при любом результате проверки. 214①③ → 101 → 102 или 104. Отсюда возможен выход к 107.</p>
        <p>Другие входы из стартовых колод ведут к номерным встречам. База · Пустошь 001–005, Поселение 007–013. НК · Пустошь 160–163, Поселение 164–165.</p></div>
      </div></details>`;
    container.replaceChildren(root);
    const branches=root.querySelector('.branches');
    const modes=root.querySelectorAll('.modes button');
    modes.forEach((button,i)=>button.addEventListener('click',()=>{
      modes.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      branches.style.display=i?'none':'grid';
      root.querySelector('.other').hidden=Boolean(i);
    }));
    groups.forEach(([title,levels],index)=>{
      const section=index?document.createElement('div'):root.querySelector('.route');
      section.className='route';
      if(index) branches.append(section);
      section.innerHTML=`<h3>${title}</h3><div class="board"><svg aria-hidden="true"></svg></div>`;
      explain(section,levels);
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
