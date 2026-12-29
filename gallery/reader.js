"use strict";
(() => {
    const frame = document.querySelector('dialog #stage,dialog #zoom');
    if (!frame)
        return;
    const dialog = frame.closest('dialog');
    const selector = ':scope > :is(.art,.hexDuo,.clip,.atlas,img:not([hidden]))';
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    let scale = 1, x = 0, y = 0;
    let drag;
    let parts = [];
    let left = 0, right = 0, top = 0, bottom = 0;
    function stop() {
        const id = drag?.id;
        drag = undefined;
        frame.removeAttribute('data-dragging');
        if (id !== undefined && frame.hasPointerCapture(id))
            frame.releasePointerCapture(id);
    }
    function reset() {
        stop();
        for (const { node } of parts) {
            node.style.translate = '';
            node.style.scale = '';
        }
        parts = [];
        scale = 1;
        x = y = 0;
    }
    function measure() {
        if (parts.length)
            return true;
        const r = frame.getBoundingClientRect();
        left = top = Infinity;
        right = bottom = -Infinity;
        for (const node of frame.querySelectorAll(selector)) {
            const b = node.getBoundingClientRect();
            if (!b.width || !b.height)
                continue;
            const l = b.left - r.left, t = b.top - r.top;
            left = Math.min(left, l);
            right = Math.max(right, l + b.width);
            top = Math.min(top, t);
            bottom = Math.max(bottom, t + b.height);
            parts.push({ node, cx: l + b.width / 2, cy: t + b.height / 2 });
        }
        return !!parts.length;
    }
    // Keep the whole image inside the frame on each axis until it fills that axis.
    function limit(offset, start, end, size) {
        const a = -start * scale, b = size - end * scale;
        return clamp(offset, Math.min(a, b), Math.max(a, b));
    }
    function paint() {
        x = limit(x, left, right, frame.clientWidth);
        y = limit(y, top, bottom, frame.clientHeight);
        for (const { node, cx, cy } of parts) {
            node.style.translate = (x + cx * (scale - 1)) + 'px ' + (y + cy * (scale - 1)) + 'px';
            node.style.scale = String(scale);
        }
    }
    function zoom(next, px, py) {
        if (!measure())
            return;
        next = clamp(next, 1, 10);
        if (next <= 1.00001) {
            reset();
            return;
        }
        x = px - (px - x) * next / scale;
        y = py - (py - y) * next / scale;
        scale = next;
        paint();
    }
    frame.addEventListener('wheel', e => {
        if (e.ctrlKey || e.metaKey || !e.deltaY || !measure())
            return;
        e.preventDefault();
        const r = frame.getBoundingClientRect();
        const delta = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 400 : 1);
        zoom(scale * Math.exp(-clamp(delta, -240, 240) * .002), e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });
    frame.addEventListener('pointerdown', e => {
        if (e.button !== 0 || !e.isPrimary || drag || !measure())
            return;
        e.preventDefault();
        frame.setPointerCapture(e.pointerId);
        drag = { id: e.pointerId, left: e.clientX - x, top: e.clientY - y };
        frame.dataset.dragging = '';
    });
    frame.addEventListener('pointermove', e => {
        if (!drag || drag.id !== e.pointerId)
            return;
        if (!(e.buttons & 1)) {
            stop();
            return;
        }
        x = e.clientX - drag.left;
        y = e.clientY - drag.top;
        paint();
    });
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
        frame.addEventListener(event, e => { if (drag?.id === e.pointerId)
            stop(); });
    window.addEventListener('blur', stop);
    dialog.addEventListener('close', reset);
    new ResizeObserver(reset).observe(frame);
    new MutationObserver(() => {
        // A radio flip swaps the artwork, but keeps the same viewport and zoom.
        const current = frame.firstElementChild;
        if (parts.length === 1 && current?.dataset.radio && current.dataset.radio === parts[0].node.dataset.radio) {
            parts[0].node = current;
            paint();
        } else reset();
    }).observe(frame, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'hidden'] });
    dialog.addEventListener('keydown', e => {
        if (e.ctrlKey || e.metaKey || e.altKey || !['+', '=', '-', '0'].includes(e.key) || !measure())
            return;
        e.preventDefault();
        zoom(e.key === '0' ? 1 : scale * (e.key === '-' ? 1 / 1.25 : 1.25), frame.clientWidth / 2, frame.clientHeight / 2);
    });
})();


// mojave-v1
function createReader(){
 const dialog=viewer,main=document.querySelector('main'),bleed=false,side=new Map(),idx=x=>side.get(x)||0,sheetSide=idx,sheetLabel=(x,i)=>x.faces[i].label;
 const deckCard=x=>['quests','encounters','items','perks','radio'].includes(x.cat),blank=()=>false;
 const make=(tag,cl='',text='')=>{const n=document.createElement(tag);n.className=cl;n.textContent=text;return n};
 const button=(label,fn)=>{const b=make('button','',label);b.type='button';b.onclick=fn;return b};
 const source=f=>f.p;
 const hwRelations=[["sheet174", "H01", "Открыть при подготовке"], ["sheet174", "H15", "Добавить в колоду Пустоши"], ["sheet174", "H19", "Добавить в колоду Пустоши"], ["sheet174", "H22", "Добавить в колоду поселений"], ["09a", "H01", "Первое задание Братства"], ["09b", "H01", "Первое задание НКР"], ["H01", "H02", "1 · Расспросить осведомителя Братства"], ["H01", "H03", "2 · Найти Уилзига через торговцев"], ["H02", "H04", "1 · Сдать голову Уилзига Братству"], ["H02", "H06", "2 · Нанять охотников за 3 крышки, добавить встречу"], ["H02", "H03", "3 · Укрыть раненого"], ["H03", "H04", "1 · Передать учёного Братству, сохранить план"], ["H03", "H05", "2 · Доставить учёного и сохранить план или 3 · Вывести его из Филли без плана"], ["H04", "H07", "1 · Вызвать подкрепление, добавить встречу"], ["H04", "H09", "2 · Выдать маршрут конвоя"], ["H05", "H07", "1 · Выманить охрану, добавить встречу"], ["H05", "H09", "2 · Навести дозорных на разведчиков"], ["H06", "H05", "1 · Подменить голову и доставить ампулу Молдейвер"], ["H06", "H04", "2 · Показать патрулю настоящий свёрток"], ["H07", "H08", "1 · Опечатать склад"], ["H07", "H09", "2 · Выкрасть ампулу, без плана получить 2 урона"], ["H08", "H11", "1 · Отправить груз в бункер, код не введён"], ["H08", "H09", "2 · Подменить ящик и доставить ампулу"], ["H09", "H10", "1 · Заставить Хэнка взглянуть на Роуз, разыграть H10"], ["H09", "H12", "2 · Вывести Хэнка тайком или 3 · Освободить силой, код не введён"], ["H10", "H11", "1 · Оставить ворота открытыми, положить крышку за введённый код"], ["H10", "H12", "2 · Заблокировать вход, положить крышку за введённый код"], ["H11", "H13", "1 · Обстрел независимо от кода или 2 · Сапёры, если на задании нет крышки"], ["H11", "H14", "2 · Вывести сапёров к залу, если на задании есть крышка"], ["H12", "H13", "1 · Вооружить добровольцев независимо от кода или 2 · Собрать проводников, если на задании нет крышки"], ["H12", "H14", "2 · Собрать проводников, если на задании есть крышка"], ["H15", "H17", "1 · Победить Заглота, добавить встречу"], ["H15", "H16", "2 · Выследить Заглота"], ["H16", "H17", "1 · Найти историю болезни, когда сняты все крышки, добавить встречу"], ["H16", "A167", "1 · Найти историю болезни после снятия всех крышек и получить рюкзак"], ["H16", "H18", "2 · Найти записи о пропавших, когда Заглота нет на поле"], ["H17", "H18", "1 · Успешно расспросить санитара или 2 · Нанять проводника и положить крышку"], ["H19", "H20", "2 · Победить двух врагов подряд, добавить встречу и оказаться в розыске"], ["H19", "H21", "3 · Успешно отпереть кузов"], ["H20", "H21", "1 · Застрелить Букера или 2 · Запугать его. При успехе снять розыск"], ["H22", "H23", "1 · Прочесть приговор или 2 · Успешно потребовать долю"], ["H23", "H24", "1 · Закупить провиант и сохранить накладную или 2 · Договориться о работе. Добавить встречу"]];
 const allSets=[{m:2,cards:hw.cards,relations:hwRelations},{...nv,m:0},...extras.values()];
 const setsById=new Map(allSets.map(set=>[set.m,set]));
 const scenarioCards=allSets.flatMap(set=>set.cards);
 const byId=new Map(),models=new Map(),pngCache=new Map();
 for(const c of [...scenarioCards,...window.publicSet,...radioCards]){
    const x={raw:c,code:c.id,m:c.m??2,title:c.title,cat:c.cat,type:c.label,group:c.group||c.label,
      faces:c.faces.map((file,i)=>({label:c.faceLabels?.[i]||(i?(deckCard(c)?'Рубашка':'Оборот'):c.title),p:{src:c.cat==='postcards'&&i?c.id+'-e1.png':file,cache:path(c,i),preview:path(c,i,true)}}))};
    models.set(c,x);if(scenarioCards.includes(c))byId.set(x.m+"/"+c.id,x);
 }
 const library={rows:[...byId.values()],scans:[],edges:allSets.flatMap(set=>set.relations.map(([a,b])=>[set.m+'/'+a,set.m+'/'+b]))};
 "use strict";
function printedCardCode(x) {
    if(x.cat==='items')return '';
    if(x.raw?.variant)return window.questVariant(x.code)||'NV21 · '+x.raw.variant;
    if (['quests', 'encounters', 'postcards'].includes(x.cat) && ((x.m === 2 && /^H[1-9]$/.test(x.code)) || (x.m === 3 && /^FT[1-9]$/.test(x.code))))
        return x.code.slice(0, -1) + '0' + x.code.slice(-1);
    return x.code;
}
const cardPaths = (() => {
    const key = (x) => x.m + '/' + (x.code || x.title);
    const byKey = new Map([...library.rows, ...library.scans].filter(x => (x.code || x.obtain || document.body.dataset.cq) && Object.hasOwn(sections,x.cat)).map(x => [key(x), x]));
    const from = new Map(), to = new Map();
    function push(map, a, b) {
        const target = byKey.get(b);
        if (!target) {
            console.warn('Не найдена карта в переходе', a, b);
            return;
        }
        const items = map.get(a) || [];
        items.push(target);
        map.set(a, items);
    }
    for (const [a, b] of library.edges) {
        push(from, b, a);
        push(to, a, b);
    }
    const story = (x) => !!document.body.dataset.cq || ['quests', 'encounters'].includes(x.cat);
    const kind = (x) => x.cat === 'sheets' ? 'Лист сценария' : x.cat === 'references' ? 'Памятка' : x.cat === 'quests' ? 'Задание' : x.cat === 'encounters' ?
        (['Встречи', 'Встреча'].includes(x.type) ? 'Встреча' : 'Встреча · ' + x.type.replace(' · Встречи', '')) : x.type;
    function start(x) {
        if (document.body.dataset.cq && x.cat === 'items')
            return 'Обычная карта спутника. Номер на ней указывает личное задание.';
        if (x.code === 'Z00')
            return 'При первом заражении выжившего.';
        if (x.code === '★')
            return 'Стартовая встреча · ' + x.group;
        if (x.faces[0].rect)
            return 'В этой сюжетной линии предыдущая карта не указана.';
        if (x.cat === 'encounters') {
            const intro = x.m === 6 && x.raw.mediaSet !== 10 && !x.group.startsWith('Короткие') ? 'Начало приключения «' + x.group + '». ' : '';
            return intro + (['Пустошь', 'Поселение'].includes(x.type) ? 'Встреча из колоды «' + x.type + '».' : 'Самостоятельная встреча.');
        }
        return 'Предыдущая карта не указана.';
    }
    function panels(x, go, available = () => true) {
        const box = document.createElement('div');
        box.className = 'cardPaths';
        box.dataset.source = key(x);
        for (const [direction, map, label] of [['in', from, 'Как попасть на эту карту'], ['out', to, 'Куда ведёт и что даёт эта карта?']]) {
            const cards = (map.get(key(x)) || []).filter(available);
            const details = document.createElement('details'), summary = document.createElement('summary');
            details.className = 'pathList';
            details.dataset.direction = direction;
            summary.textContent = label;
            details.append(summary);
            if (!cards.length) {
                const info = document.createElement('p');
                info.textContent = direction === 'in' ? start(x) : 'Прямых переходов и выдач уникальных активов не указано.';
                details.append(info);
            }
            for (const y of cards) {
                const link = document.createElement('button'), id = document.createElement('b'), type = document.createElement('span');
                link.type = 'button';
                link.className = 'pathJump';
                link.dataset.target = key(y);
                id.textContent = printedCardCode(y) || y.title;
                type.textContent = kind(y);
                link.append(id, type);
                const name = y.cat === 'sheets' ? y.faces[0].label : y.title;
                if (printedCardCode(y) && name && name !== y.type && !['Задания', 'Встречи', 'Встреча', y.code].includes(name)) {
                    const title = document.createElement('small');
                    title.textContent = name;
                    link.append(title);
                }
                link.onclick = () => go(y);
                details.append(link);
            }
            box.append(details);
        }
        return box;
    }
    return { key, byKey, story, panels, from, to };
})();

 const turned = new Set();
    const upright = new Set();
    // Use the same PNG for the preview, clipboard and download.
    const pairs = new Map();
    function pairPNG(f) {
        const full = f.full ?? f.p, crop = !bleed && !!f.full;
        const key = source(f).cache;
        const cached = pairs.get(key);
        if (cached)
            return cached;
        const job = png({ ...f, p: full, full: undefined, trim: undefined }).then(async (blob) => {
            const bitmap = await createImageBitmap(blob);
            const canvas = make('canvas'), ctx = canvas.getContext('2d');
            const w = canvas.width = crop ? f.p.w : bitmap.width, h = canvas.height = crop ? f.p.h : bitmap.height;
            const x = (bitmap.width - w) / 2, y = (bitmap.height - h) / 2;
            if (crop) {
                ctx.beginPath();
                ctx.roundRect(0, 0, w, h, 64);
                ctx.clip();
            }
            ctx.drawImage(bitmap, x, y, w, h / 2, 0, 0, w, h / 2);
            ctx.translate(w, h);
            ctx.rotate(Math.PI);
            ctx.drawImage(bitmap, x, y + h / 2, w, h / 2, 0, 0, w, h / 2);
            bitmap.close();
            return new Promise((ok, no) => canvas.toBlob(b => b ? ok(b) : no(Error('PNG')), 'image/png'));
        });
        pairs.set(key, job);
        job.catch(() => pairs.delete(key));
        return job;
    }
    const isEpilogue = (face) => /-e[0-9]+[.]png$/i.test(face.p.src);
    const canTurn = (x) => x.cat === 'postcards' && isEpilogue(x.faces[idx(x)]);
const tiles = new Map();
    function turnCard(x) {
        if (!canTurn(x))
            return;
        const f = x.faces[idx(x)], active = !turned.has(f);
        if (active)
            turned.add(f);
        else
            turned.delete(f);
        if (upright.delete(f)) {
            refresh(x);
            if (dialog.open)
                show();
            return;
        }
        const tile = tiles.get(x);
        tile?.querySelector('.art')?.classList.toggle('turned', active);
        tile?.querySelector('.rotate180')?.setAttribute('aria-pressed', String(active));
        if (dialog.open) {
            $('stage').classList.toggle('turned', active);
            dialog.querySelector('.rotate180')?.setAttribute('aria-pressed', String(active));
        }
    }
    function tools(x, inDialog = false) {
        const bar = make('div', 'actions');
        if (x.cat === 'radio') bar.classList.add('radioActions');
        const sheet = x.cat === 'sheets';
        if (sheet)
            bar.classList.add('sheetActions');
        if (x.cat === 'postcards')
            bar.classList.add('postActions');
        const count = x.faces.length;
        if (count > 1) {
            const next = (sheetSide(x) + 1) % count;
            const peek = deckCard(x) && x.faces[1]?.label.startsWith('Рубашка');
            const flip = button(count>2?'↻ '+(x.raw.faceLabels?.[next]||((idx(x)+1)+' из '+count)):peek ? (next ? '↻ Рубашка' : '↻ Лицо') : '↻ Перевернуть', () => {
                const owner = inDialog ? dialog : tiles.get(x);
                const selector = inDialog ? '#stage .art' : '.open .art';
                const old = owner?.querySelector(selector);
                const rect = old?.getBoundingClientRect();
                side.set(x, next);
                refresh(x);
                if (inDialog)
                    show();
                owner?.querySelector('.cardFlip')?.focus({ preventScroll: true });
                const art = owner?.querySelector(selector);
                if (old && art && rect?.width && art.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
                    const ghost = make('div', 'flipGhost');
                    ghost.setAttribute('aria-hidden', 'true');
                    Object.assign(ghost.style, { position: 'fixed', pointerEvents: 'none', zIndex: '999', left: rect.left + 'px', top: rect.top + 'px', width: rect.width + 'px', height: rect.height + 'px' });
                    old.style.cssText += ';width:100%;height:100%;margin:0';
                    if (inDialog && old.classList.contains('turned'))
                        old.style.transform = 'rotate(180deg)';
                    ghost.append(old);
                    const host = inDialog ? dialog : document.body;
                    host.querySelector('.flipGhost')?.remove();
                    host.append(ghost);
                    ghost.animate([{ transform: 'none' }, { transform: 'perspective(1000px) rotateY(90deg)' }], { duration: 125, easing: 'ease-in', fill: 'forwards' }).onfinish = () => ghost.remove();
                    art.animate([{ rotate: 'y -90deg' }, { rotate: 'y 0deg' }], { duration: 150, delay: 125, fill: 'backwards', easing: 'ease-out' });
                }
            });
            flip.className = 'cardFlip';
            if (peek)
                flip.classList.add('peekBack');
            flip.title = 'Показать другую сторону · ' + (sheet ? sheetLabel(x, next) : x.faces[next].label) + ' · ' + x.title;
            bar.append(flip);
        }
        if (blank(x)) {
            bar.append(make('span', 'noPrint', 'Без печати'));
            return bar;
        }
        if (x.cat === 'postcards' && x.faces.some(isEpilogue)) {
            const front = !canTurn(x);
            bar.classList.toggle('prologue', front);
            const turn = button('↻ 180°', () => turnCard(x));
            turn.className = 'rotate180';
            turn.title = 'Повернуть на 180° только для чтения. Ориентация PNG сохраняется';
            turn.setAttribute('aria-label', 'Повернуть на 180°');
            turn.setAttribute('aria-pressed', String(turned.has(x.faces[idx(x)])));
            const f = x.faces[idx(x)];
            const both = button('Оба прямо', () => {
                turned.delete(f);
                if (upright.has(f))
                    upright.delete(f);
                else
                    upright.add(f);
                refresh(x);
                if (inDialog)
                    show();
                (inDialog ? dialog : tiles.get(x))?.querySelector('.bothUp')?.focus({ preventScroll: true });
            });
            both.className = 'bothUp';
            both.title = 'Показать и копировать оба эпилога текстом вверх';
            both.setAttribute('aria-pressed', String(upright.has(f)));
            turn.disabled = both.disabled = front;
            bar.append(turn, both);
        }
        const b = button('Копировать PNG', () => copy(b, x));
        bar.append(b);
        return bar;
    }
    let compare = false;
    const compareButtons = [];
    function compareButton() {
        const b = button('Показать стартовую карту', () => {
            compare = !compare;
            for (const el of compareButtons) {
                el.setAttribute('aria-pressed', String(compare));
                el.textContent = compare ? 'Скрыть стартовую карту' : 'Показать стартовую карту';
            }
            main.classList.toggle('compare', compare);
            tiles.forEach((_, x) => refresh(x));
            if (dialog.open)
                show();
        });
        b.className = 'compareToggle';
        b.setAttribute('aria-pressed', 'false');
        compareButtons.push(b);
        return b;
    }

 const paired=compareButton(),modalPair=compareButton();
 const deckFlip=button('Обороты',()=>{
   const value=!Array.from(tiles.keys()).every(x=>x.faces.length<2||idx(x));
   for(const x of tiles.keys())if(x.faces.length>1){side.set(x,Number(value));refresh(x)}
   updateTools()
 });
 deckFlip.id='flip';$('tools').append(deckFlip,paired);
 const stage=$('stage'),stack=[],faceUrls=new Map();
 let active=null,first=false;
 const locationOf=x=>group==='all-references'||group==='all-stands'||x.m===20&&x.raw.aid||group==='all-hexes'||x.raw?.thumbs||x.cat==='radio'?group:(isRadio()||inCatalog()?'all':group);
 const stateUrl=x=>(globalTypes.has(group)?
   (collection().includes(x.raw)?'#'+group+'/'+x.m+'~':'#'+(x.m===0?'mojave':x.m===2?'all':'set'+x.m)+'/'):
   '#'+sectionHash(locationOf(x))+'/')+encodeURIComponent(x.code)+(idx(x)===2?'/3':idx(x)?'/back':group==='quest'?'/view':'');
 function updateTools(){
   const allBack=[...tiles.keys()].every(x=>x.faces.length<2||idx(x));
   deckFlip.hidden=![...tiles.keys()].some(x=>x.faces.length>1);
   paired.hidden=![...tiles.keys()].some(x=>!!starter(x));
   deckFlip.textContent=['postcards','all-postcards'].includes(group)?(allBack?'Прологи':'Эпилоги'):(allBack?'Лица':'Обороты');
   deckFlip.setAttribute('aria-pressed',String(allBack))
 }
 function png(f){
   const url=f.p.cache;
   if(!pngCache.has(url))pngCache.set(url,(async()=>{
     const response=await fetch(url);
     if(!response.ok)throw Error(url);
     const blob=await response.blob();if(blob.type==='image/png')return blob;
     const bm=await createImageBitmap(blob),canvas=make('canvas');canvas.width=bm.width;canvas.height=bm.height;
     canvas.getContext('2d').drawImage(bm,0,0);bm.close();
     return new Promise((ok,no)=>canvas.toBlob(b=>b?ok(b):no(Error('PNG')),'image/png'))
   })());
   return pngCache.get(url)
 }
 async function copy(b,x){
   const f=x.faces[idx(x)],job=upright.has(f)?pairPNG(f):png(f);
   try{await navigator.clipboard.write([new ClipboardItem({'image/png':job})]);notice(b,'✓ PNG')}
   catch{const a=make('a');a.download=x.code+(idx(x)?'-back':'')+'.png';a.href=URL.createObjectURL(await job);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
 }
 // Derivatives with print bleed need a centered crop. Already trimmed cards keep all their pixels.
function standLayers(wide){
 const W=wide?1214:816,H=wide?892:1280
 const w=wide?1080:672,h=wide?672:1080
 const path='M0 '+h+'V106Q0 0 106 0H'+(w-106)+'Q'+w+' 0 '+w+' 106V'+h+'Z'

 const gradient=(id,colors,vertical=false)=>'<linearGradient id="'+id+'" '+(vertical?'x2="0" y2="1"':'')+'>'+colors.map((val,i)=>{
 const [color,alpha]=val.split('/')
 return '<stop offset="'+i/(colors.length-1)+'" stop-color="#'+color+'" stop-opacity="'+(alpha||1)+'"/>'
 }).join('')+'</linearGradient>'
 const head=`<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${wide?1214:816}" height="${wide?892:1280}">
 <defs>
 <clipPath id="top"><path d="${path}"/></clipPath>
 ${gradient('edge',['dcd6c7','b6ac98','877e6d','6b6152','a39883'],true)}
 ${gradient('rim',['e1ffff/.92','172b34/.7','b4dce4/.9','faffff','54717b/.7','163342/.58','b4d6e0/.68','f8ffff','87abb6/.78','2a4957/.84','ecffff'])}
 ${gradient('surface',['71909c/.53','edfaff/.28','9dc7d4/.1','faffff/.35','537685/.47'],true)}
 ${gradient('lip',['faffff/.95','678795/.45','d5e7ee/.32','ffffff/.5','163241/.55','e0fcff/.8'],true)}
 ${gradient('gleam',['ffffff/.12','ffffff/0','ffffff/0','2b3c44/.14'],true)}
 <radialGradient id="shadow"><stop stop-color="#030607" stop-opacity=".85"/><stop offset=".68" stop-color="#020607" stop-opacity=".52"/><stop offset="1" stop-color="#020607" stop-opacity="0"/></radialGradient>
 </defs>`
 const base=head+`
 <g transform="translate(${wide?"199 -387":"0 0"})"><ellipse cx="410" cy="1144" rx="405" ry="127" fill="url(#shadow)"/>
 <path d="M37 1101v43a371 91 0 0 0 742 0v-43a371 91 0 0 1-742 0Z" fill="url(#rim)" stroke="#d3edf5" stroke-opacity=".65" stroke-width="2"/>
 <ellipse cx="408" cy="1144" rx="370" ry="90" fill="none" stroke="#dcfaff" stroke-width="3" opacity=".58"/>
 <ellipse cx="408" cy="1101" rx="371" ry="91" fill="url(#surface)" stroke="#e8ffff" stroke-width="4" stroke-opacity=".88"/>
 <ellipse cx="408" cy="1101" rx="360" ry="85" fill="none" stroke="#9eb9c4" stroke-width="2"/>
 <path d="M81 1138Q137 1171 265 1179M519 1185Q692 1167 748 1133" fill="none" stroke="#fff" stroke-width="5" opacity=".84"/>
 </g><g transform="matrix(.974 .052 0 .976 72 40)">
 <path d="${path}" transform="translate(11 -10)" fill="url(#edge)" stroke="#e6dfcd" stroke-width="2"/>
 ${Array.from({length:10},(_,i)=>'<path d="'+path+'" transform="translate('+(10-i)+' '+(i-9)+')" fill="url(#edge)" stroke="#6b5d46" stroke-opacity=".24"/>').join('')}
 </g></svg>`
 const front=head+`<g transform="matrix(.974 .052 0 .976 72 40)"><g clip-path="url(#top)"><path d="${path}" fill="url(#gleam)" stroke="#fff" stroke-opacity=".65" stroke-width="3"/></g>
 <g transform="translate(${(w-462)/2} ${h-68})">
 <path d="M0 68L-11 84H451L462 68V0H0Z" fill="url(#lip)" stroke="#d8f6ff" stroke-width="3"/>
 <path d="M0 0L-11 14V84H451V14L462 0Z" fill="url(#surface)" stroke="#d8f6ff" stroke-width="2"/>
 <path d="M-11 14H451M-11 80H451" stroke="url(#rim)" stroke-width="6"/>
 <path d="M12 6H185M365 6H445M-8 19V73M447 18V73" stroke="#fff" stroke-width="3" opacity=".9"/>
 </g></g></svg>`
 const layer=svg=>'url("data:image/svg+xml,'+encodeURIComponent(svg)+'") center/100% 100% no-repeat'
 return {W,H,w,h,base:layer(base),front:layer(front)}
}
// Same acrylic holder and board geometry as release/standees.ts, with a live local image.
const holders=new Map()
function stand(wrap,im,wide){
 if(!holders.has(wide))holders.set(wide,standLayers(wide))
 const {W,H,w,h,base,front}=holders.get(wide)
 wrap.classList.add('acrylic')
 wrap.style.aspectRatio=W+'/'+H;wrap.style.setProperty('--ratio',W/H)
 wrap.style.background=base
 Object.assign(im.style,{left:7200/W+'%',top:4000/H+'%',width:100*w/W+'%',height:100*h/H+'%',
  transformOrigin:'0 0',transform:'matrix(.974,.052,0,.976,0,0)',
  borderRadius:`${10600/w}% ${10600/w}% 0 0 / ${10600/h}% ${10600/h}% 0 0`})
 Object.assign(wrap.appendChild(document.createElement('span')).style,{position:'absolute',inset:0,pointerEvents:'none',background:front})
}
 function printFrame(x,img,full){
    if(x.cat==='stands'){
       const box=make('span','art');
       img.className='';img.style.aspectRatio='';
       box.append(img);stand(box,img,x.type==='Транспорт');
       return box;
    }
    const back=x.cat==='backs', perk=x.cat==='perks'||back&&x.type==='Преимущества';
    const small=['items','people','kits'].includes(x.cat)||back&&x.type==='Малые карты';
    const state=x.cat==='tokens'&&x.code==='Заражён';
    const special=x.cat==='special';
    if(!(perk||small||state||special||back||['quests','encounters','errata','branches','references'].includes(x.cat)))return img;
    const [w,h,r]=x.raw.aid?[70,120,3]:state?[16,16,8]:special?[13,16,4.2]:perk?[63,41,2.5]:small?[41,63,2.5]:[57,89,3.2];
    const box=make('span',img.className+' printFrame'+(state?' stateCoin':''));
    box.style.setProperty('--paper',w/h);
    box.style.borderRadius=(100*r/w)+'% / '+(100*r/h)+'%';
    img.className='';img.style.aspectRatio='';
    const reverse=idx(x)>0;
    function fit(){
       const W=img.naturalWidth,H=img.naturalHeight;
       // Select thumbnail cuts by source type AND side. Two different originals
       // use a 463x680 preview with different trim rectangles.
       const kit=x.cat==='kits'||x.cat==='people';
       const format=!full&&kit&&W===463&&H===680?(reverse?[1040,1598,1194,1752]:[646,992,740,1087]):
          !full&&kit&&W===453&&H===680?[1040,1598,1152,1728]:
          !full&&small&&reverse&&W===475&&H===680?[2666,4096,3316,4746]:null;
       const cut=format?[W*(1-format[0]/format[2])/2,H*(1-format[1]/format[3])/2,W*format[0]/format[2],H*format[1]/format[3],W,H]:window.questFaceCut(W,H,x.cat);
       if(cut){
          const [l,t,w,h,W,H]=cut;
          box.style.setProperty('--paper',w/h);
          Object.assign(img.style,{width:100*W/w+'%',height:100*H/h+'%',left:-100*l/w+'%',top:-100*t/h+'%'});
          return
       }
       const ratio=img.naturalWidth/img.naturalHeight;
       const bleed=(back&&x.code==='unique'||x.cat==='items'&&reverse)&&Math.abs(ratio-3316/4746)<.002;
       const [sx,sy]=bleed?[3316/2666,4746/4096]:special&&Math.abs(ratio-29/32)<.003?[29/13,2]:[1,1];
       if(bleed)box.style.setProperty('--paper',2666/4096);
       else if(!state&&sx===1)box.style.setProperty('--paper',ratio);
       Object.assign(img.style,{width:100*sx+'%',height:100*sy+'%',left:50-50*sx+'%',top:50-50*sy+'%'});
    }
    img.addEventListener('load',fit,{once:true});
    if(img.naturalWidth)fit();
    box.append(img);return box;
 }
 function art(x,full=false){
    const f=x.faces[idx(x)],img=make('img','art');
    img.alt=x.title;img.draggable=false;img.loading=full?'eager':'lazy';
    if(x.cat==='radio'){
      const box=make('span','art radioFrame');
      box.dataset.radio=x.code;
      img.className=idx(x)===1?'radioBack':'radioFront';
      img.src=full?f.p.cache:f.p.preview;
      if(idx(x)===1)img.alt=x.title+' · Рубашка';
      box.append(img);
      return box
    }
    if(!full)img.style.aspectRatio=({tokens:'1',people:'41/63',stands:'1',sheets:'2200/2783',postcards:'12/7',kits:'41/63',items:'41/63',perks:'63/41',enemies:'1',hexes:'2398/2740'})[x.cat]||'57/89';
    if(!full)img.classList.toggle('turned',turned.has(f));
    if(upright.has(f)){
      if(!faceUrls.has(f))faceUrls.set(f,pairPNG(f).then(b=>URL.createObjectURL(b)));
      faceUrls.get(f).then(url=>img.src=url)
    }else img.src=full?f.p.cache:f.p.preview;
    return printFrame(x,img,full)
 }
 function pathsFor(x){
    if(x.raw?.thumbs||!byId.has(x.m+"/"+x.code)||!(cardPaths.story(x)||extras.has(x.m)||x.m===0||['sheet174','09a','09b','A167'].includes(x.code)))return;
    const root=cardPaths.panels(byId.get(x.m+"/"+x.code),target=>jump(target,x));
    for(const d of root.querySelectorAll('details')){
       const incoming=d.dataset.direction==='in';
       for(const b of d.querySelectorAll('button')){
          const target=b.dataset.target.slice(b.dataset.target.indexOf('/')+1);
          const rel=setsById.get(x.m).relations.find(([a,k])=>incoming?k===x.code&&a===target:a===x.code&&k===target);
          if(!rel)throw Error('Нет перехода '+x.code+' '+target);
          b.append(make('small','reason',rel[2]))
       }
       if(d.querySelector('p')){
         const finish={H13:'Запуска нет.',H14:'Судьбу города определяет выбранная цель.',H18:'Завершение истории Убежища 4. Награда — замысел.',H21:'Завершение истории гулей. Награда — замысел.',H24:'Завершение истории с пайками. Замысел выдаётся при успехе.'};
         if(!incoming&&x.m===0)d.remove();
         else if(!incoming&&finish[x.code])d.querySelector('p').textContent=finish[x.code];
         else d.remove()
       }
    }
    return root
 }
 function starter(x){
    if(x.cat!=='postcards')return;
    if(extras.has(x.m)&&!x.raw.thumbs){
       const q=byId.get(x.m+'/'+x.raw.starter);
       if(q)return {...q,faces:q.faces.slice(0,1)}
       if(x.m===22){
         const entry=window.publicSet.find(c=>'postcard-'+c.id===x.code&&c.code===x.raw.starter&&c.task);
         if(entry)return {cat:'quests',title:'Первое задание '+entry.code,code:entry.code,faces:[{p:{cache:entry.task,preview:entry.task}}]}
       }
    }
    if(x.m===0||x.code==='09a'||x.code==='09b'){
       const firstCard=byId.get(x.m===0?'0/NV01':'2/H01');
       return {...firstCard,faces:firstCard.faces.slice(0,1)}
    }
    if(!x.raw.task)return;
    return {cat:'quests',title:'Первое задание '+x.raw.code,code:x.raw.code,faces:[{p:{cache:x.raw.task,preview:x.raw.task}}]}
 }
 function startArt(q,full){
    const img=art(q,full);img.classList.add('starterRight');return img
 }
 function refresh(x){
    const tile=tiles.get(x);if(!tile)return;
    tile.querySelector('.open').replaceChildren(art(x));
    const bar=tools(x);bar.classList.add('controls');tile.querySelector('.controls').replaceWith(bar);
    const q=starter(x);tile.querySelector('.starterPanel')?.remove();
    tile.classList.toggle('paired',!!q&&compare);
    if(q){
       const open=button('Первое задание',()=>{openCard(x.code);toggleFirst()});bar.append(open);
       if(compare){
         const box=make('div','starterPanel'),read=button('',()=>{openCard(x.code);toggleFirst()});
         read.className='showStarter';read.append(startArt(q,false));
         const save=button('Копировать '+q.code+' PNG',()=>copy(save,q));box.append(read,save);tile.append(box)
       }
    }
    updateTools()
 }
 function mount(c,tile){
    const x=models.get(c);tiles.set(x,tile);tile.classList.add(x.cat);
    tile.querySelector('.open').onclick=()=>open(c);
    refresh(x);const links=pathsFor(x);if(links)tile.append(links)
 }
 function jump(x,origin){
    if(dialog.open){
       stack.push({x:active,first,side:idx(active),open:Array.from($('links').querySelectorAll('details'),d=>d.open),scroll:$('links').scrollTop});
    }else {stack.length=0;stack.push({x:origin,side:idx(origin),open:[],scroll:0})}
    side.set(x,0);refresh(x);present(x)
 }
 function present(x){
    active=x;current=x.raw;first=false;
    history[dialog.open||location.hash.endsWith('/comments')?'replaceState':'pushState'](null,'',stateUrl(x));
    if(!dialog.open)dialog.showModal();show()
 }
 function toggleFirst(){first=!first;show()}
 function show(){
    const x=active;if(!x)return;
    const q=starter(x);
    history.replaceState(null,'',stateUrl(x));
    stage.firstElementChild?.classList.toggle('turned',stage.classList.contains('turned'));
    const el=first&&q?art(q,true):art(x,true);el.id='large';
    stage.firstElementChild?.removeAttribute('id');stage.className='';stage.replaceChildren(el);
    stage.classList.toggle('turned',!first&&turned.has(x.faces[idx(x)]));
    if(q&&compare&&!first){stage.classList.add('paired');stage.append(startArt(q,true))}
    $('title').textContent=first&&q?'Первое задание · '+q.code:((/^(?:NV|H)\d/.test(x.code)?printedCardCode(x)+' · ':x.raw.thumbs?x.raw.label+' · ':'')+x.title);
    if(!first)window.questModalTitle($('title'),x.code);
    const owner=first&&q ? {...q,m:q.m??window.publicSet.find(c=>'postcard-'+c.id===x.code)?.m??x.m}:x;
    const direct=first&&q&&byId.has(owner.m+'/'+owner.code)
      ? '#'+(owner.m===0?'mojave':owner.m===2?'all':'set'+owner.m)+'/'+encodeURIComponent(owner.code)
      : first&&q ? stateUrl(x).split('/').slice(0,2).join('/')+'/starter' : stateUrl(x);
    history.replaceState(null,'',direct);
    feedback(owner,location.href);
    const bar=first?make('div','actions'):tools(x,true);
    if(!first){
       bar.lastChild.id='copy';
       const flip=bar.querySelector('.cardFlip');if(flip)flip.id='reverse';
       const turn=bar.querySelector('.rotate180');if(turn)turn.id='rotate'
    }
    if(x.raw.faceLabels?.length>1&&!first)$('title').textContent+=' · '+x.faces[idx(x)].label;
    $('actions').replaceChildren(bar);
    $('links').replaceChildren();
    if(x.raw.notice)$('links').append(make('p','qnotice',x.raw.notice));
    if(stack.length){
       const prev=stack[stack.length-1];$('links').append(button('← Назад · '+(printedCardCode(prev.x)||prev.x.title),()=>{
          stack.pop();side.set(prev.x,prev.side);refresh(prev.x);present(prev.x);if(prev.first)toggleFirst();$('links').querySelectorAll('details').forEach((d,i)=>d.open=prev.open[i]);$('links').scrollTop=prev.scroll
       }))
    }
    if(q){
       $('links').append(button(first?'К открытке':'Первое задание · '+q.code,toggleFirst));
       if(!first)bar.append(modalPair);
       if(compare||first){const save=button('Копировать '+q.code+' PNG',()=>copy(save,q));bar.append(save)}
       const edition=x.m===22?window.publicSet.find(c=>'postcard-'+c.id===x.code)?.m:x.m;
       if(edition!=null)$('links').append(button('Лист сценария',()=>location.hash=x.m===22?'all-sheets/map-'+edition+'-0':x.raw.thumbs?'all-sheets/map-'+x.raw.m+'-0':extra?sectionHash('sheets'):x.m===0?'mojave-sheets/sheet69':'sheets/sheet174'))
    }else if(x.raw.thumbs&&x.cat==='sheets'){
       for(const c of window.publicSet.filter(c=>c.m===x.raw.m&&c.task))$('links').append(button(c.title,()=>location.hash='all-postcards/'+c.id))
    }
    const links=pathsFor(first&&q?q:x);if(links)$('links').append(links);
    if(cardPaths.story(x)&&!first&&(!extra||hasGraph(extra)))$('links').append(button('Граф квеста',()=>{closeView();location.hash=globalTypes.has(group)?(x.m===0?'mojave-quest':x.m===2?'quest':'set'+x.m+([1,3,4,5].includes(x.m)?'-quest':'-plot')):sectionHash(isNV?'quest':'plot')}))
 }
 function open(c,back){
    const x=models.get(c);if(!x)return;
    stack.length=0;
    if(back!==undefined){side.set(x,Number(back)<x.faces.length?Number(back):0);refresh(x)}
    present(x);if(back==='starter'&&starter(x))toggleFirst()
 }
 return {mount,open,updateTools,reset(){tiles.clear();updateTools()},move(n){
    const a=shown.includes(current)?shown:data.cards.includes(current)?data.cards:collection();open(a[(a.indexOf(current)+n+a.length)%a.length])
 }}
}
