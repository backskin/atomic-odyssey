// Shared by the file-based catalogue and GitHub Pages. No network dependencies.
(()=>{
const vendor=new URL('vendor/dagre.min.js',document.currentScript.src);
if(!window.dagre){const lib=document.createElement('script');lib.src=vendor.href;lib.onload=()=>window.dispatchEvent(new Event('questlayout'));document.head.append(lib)}
// PrintFormat.TRIM and trim_cq._geometry. Explicit pixel cuts preserve asymmetric
// 42/43 px margins. Never subtract bleed from a finished face or a scan atlas.
window.questFaceCut=function(W,H,cat,format){
 const story=cat==='quests'||cat==='encounters',small=['items','people','kits'].includes(cat);
 // These derivatives retain the bleed of the registered full image.
 if(small&&W===2096&&H===3000)format=[2666,4096,3316,4746];
 if(small&&W===1194&&H===1752)return [77,77,1040,1598,W,H];
 if(small&&W===1152&&H===1728)return [56,65,1040,1598,W,H];
 if(story&&W===893&&H===1346)return [42,42,808,1261,W,H];
 if(story&&W===808&&H===1261)return null;
 if(story&&W===1488&&H===2244)return [71,71,1346,2102,W,H];
 if(small&&W===740&&H===1087)return [47,47,646,992,W,H];
 if(small&&W===1110&&H===1630)return [71,71,968,1488,W,H];
 if(small&&W===3316&&H===4746)return [325,325,2666,4096,W,H];
 if(!format)return null;
 const [tw,th,bw,bh]=format;
 const w=Math.round(W*tw/bw),h=Math.round(H*th/bh);
 return [Math.floor((W-w)/2),Math.floor((H-h)/2),w,h,W,H]
};
window.questVariant=id=>({'NV21-v':'NV21 🛡','NV21-c':'NV21 ★','NV21-g':'NV21 🤖'}[id]);
window.questModalTitle=(el,id)=>{
 const text=window.questVariant(id);
 if(!text)return;
 const [before,after]=el.textContent.split(text);
 if(after===undefined)return;
 const code=document.createElement('span');code.textContent=text;
 code.style.fontFamily='QuestSigns,'+getComputedStyle(el).fontFamily;
 el.replaceChildren(before,code,after)
};
const style=document.createElement('style');
style.textContent=`
@font-face{font-family:QuestSigns;src:url(data:font/woff2;base64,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) format('woff2');unicode-range:U+1F6E1,U+2605,U+1F916;font-weight:100 900;font-display:swap}
.qv .qbar select,.qv .qbar option,.qv .qnode b,.qv .qtag b,.qv .qedge b{font-family:QuestSigns,demi,Arial,sans-serif}
@supports (appearance:base-select){
 .qv .qbar select,.qv .qbar select::picker(select){appearance:base-select}
 .qv .qbar select{align-items:center}
 .qv .qbar select::picker(select){background:#17282b;color:var(--ink);border:1px solid #415759;max-height:55dvh;max-width:min(480px,95vw);font:600 13px QuestSigns,demi,Arial,sans-serif}
 .qv .qbar option{white-space:normal;overflow-wrap:anywhere;padding:8px}
 .qv .qbar option:checked,.qv .qbar option:hover{background:#ffcf80;color:#142223}
}
.qv{container-type:inline-size;color:var(--ink);font:500 14px demi,Arial,sans-serif;min-width:0;--qline:var(--line);--qpanel:#101b1e}
.qv *{box-sizing:border-box}
.qv .qgrid{height:var(--qh,calc(100dvh - 118px));min-height:500px;display:grid;grid-template-columns:minmax(235px,1fr) minmax(270px,1.3fr) minmax(220px,.9fr);gap:16px;padding:8px 0}
.qv .qgrid>*{min-width:0;min-height:0}
.qv .qtop,.qv .qbar,.qv .qfoot{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.qv .qbar{flex-wrap:nowrap;min-width:0}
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
.qv .qreader{display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;gap:10px}
.qv .qbar select{flex:1;width:0;max-width:none;text-overflow:ellipsis}
.qv .qbar button,.qv .qtop button{font-size:17px;width:34px;padding:0}
.qv .qpic{min-width:0;display:flex;align-items:center;justify-content:center;position:relative;min-height:0}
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
.qv .qtop .qmodes{display:flex;gap:4px;width:100%}
.qv .qtop .qmodes button,.qv .qtop .qwide,.qv .qbranch{flex:auto;width:auto;font:15px demi,Arial,sans-serif;padding:7px;min-width:0}
.qv .qbranch{width:100%;max-width:100%}
.qv .qmodes button[aria-pressed=true]{color:#122428;background:var(--sand)}
.qv .qworld button.qnode{position:relative;display:flex;align-items:center;text-align:left;gap:9px;white-space:normal;width:100%;height:auto;min-height:44px;transform:none;font:14px/1.2 demi,Arial,sans-serif;padding:8px;margin:0 0 6px}
.qv .qnode b{font-size:13px}.qv .qhint{color:var(--sand);font:18px cond,Arial,sans-serif;padding:12px 0 8px}
.qv summary{cursor:pointer}.qv .qpan{touch-action:auto}
.qv .qfull[open]{display:block;position:fixed;inset:0;width:98vw;height:96dvh;max-width:98vw;max-height:96dvh;box-sizing:border-box;margin:auto;background:#102024;color:#eef6fa;border:1px solid #416368;padding:12px}
.qv .qfull .qmap{height:100%}.qv .qfull .qmodes,.qv .qfull .qbranch{width:auto;max-width:100%}
.qv .qfull .qwide{flex:0 0 100px;margin-left:auto}
.qv .qfull .qnode{flex-direction:column;justify-content:center;gap:2px;text-align:center;padding:4px;font-size:14px}
.qv .qfull .qnode span{overflow-wrap:anywhere}
.qv .qfull .qpan{min-height:0}
.qv .qtop [hidden]{display:none!important}
@container(max-width:570px){.qv .qgrid>.qmap{order:-3;height:360px}.qv .qgrid>.qmap .qpan{max-height:260px}}

`;
document.head.append(style);
const stories={"1":{"main":["Z01","Z02","Z03","Z04","Z05","Z09","Z10","Z11","Z12","Z13"],"branches":[{"name":"При жизни","ids":["Z14","Z15"]},{"name":"Подмога","ids":["Z06","Z07","Z08"]},{"name":"Заражение","ids":["Z00","Z16","Z17","Z18"]}],"labels":{"Z01":"Радио","Z02":"Дверь","Z03":"Спуск","Z04":"За проход","Z05":"Подмога","Z09":"Штурм","Z10":"Приём","Z11":"Лагерь","Z12":"Лестница","Z13":"Смена","Z14":"Уолт","Z15":"Квитанция","Z06":"Сталь","Z07":"НКР","Z08":"Анклав","Z00":"Заражение","Z16":"РобКо","Z17":"Беглецы","Z18":"Медпункты"}},"2":{"main":["H01","H02","H03","H04","H05","H06","H07","H08","H09","H10","H11","H12","H13","H14"],"branches":[{"name":"Заглот и Убежище 4","ids":["H15","H16","H17","H18"]},{"name":"Супердупермарт и Правитилство","ids":["H19","H20","H21"]},{"name":"Изгнание и пайки","ids":["H22","H23","H24"]}],"labels":{"H01":"Добро пожаловать в Голливудскую пустошь","H02":"Цена за голову","H03":"Человек под прилавком","H04":"Хорошие солдаты…","H05":"Медведь наносит ответный удар","H06":"Подмена","H07":"Приказ старейшины","H08":"Собственность Братства","H09":"Пепел Шейди-Сэндс","H10":"Последняя просьба","H11":"Следуйте приказам","H12":"Командуй и завоёвывай","H13":"Война никогда не меняется","H14":"Огни Лос-Анджелеса","H15":"Заглот","H16":"Мутировавшее безумие","H17":"Лечат даром","H18":"Дружелюбный сосед","H19":"Супер-пупер органы","H20":"Гнев Правитилства","H21":"Проблемы беженцев","H22":"Высшая мера","H23":"Вторник — день изгнания","H24":"Норма выдачи"}},"3":{"main":["FT01","FT02","FT03","FT04","FT05","FT06","FT07","FT08","FT09","FT10","FT11","FT12","FT13","FT14","FT15","FT16","FT17","FT18","FT19","FT20","FT21","FT22","FT23"],"branches":[{"name":"Поселение","ids":["T1","T2","T3","T4"]},{"name":"Пустошь","ids":["T5","T6","T7","T8"]}],"labels":{"FT01":"Чикаго","FT02":"Старейшина","FT03":"Побоище","FT04":"Артефакт","FT05":"Сигнал","FT06":"Код","FT07":"Разрыв","FT08":"Платы","FT09":"Гамморин","FT10":"Оковы","FT11":"Операция","FT12":"Джанкшен","FT13":"Бункер","FT14":"Робот","FT15":"Турели","FT16":"Бомба","FT17":"Цепь","FT18":"Генерал","FT19":"Плутоний","FT20":"Протокол","FT21":"Калькулятор","FT22":"Страж","FT23":"Процессор","T1":"Похороны","T2":"Незнакомец","T3":"Муравьи","T4":"Торговец","T5":"Будка","T6":"Пистолет","T7":"Голова","T8":"Путник"}},"4":{"main":["D01","D02","D03","D04","D05","D06","D07","D08","D09","D10","D11"],"branches":[{"name":"Космический мусор","ids":["D12"]},{"name":"Дозор","ids":["D13","D14","D15","D16","D17","D18","D19","D20"]},{"name":"Бетани","ids":["E04","E05","E06","E07","E08"]},{"name":"Смитти","ids":["E13","E14","E15","E24","E35","E36"]},{"name":"Лиззи","ids":["E16","E18","E19","E20","E21","E22","E23"]},{"name":"Насос","ids":["E25","E26"]},{"name":"Секта","ids":["E28","E29","E30","E31"]},{"name":"Переулок","ids":["E32","E33"]},{"name":"Кола","ids":["E34"]},{"name":"Шаги","ids":["X-01"]},{"name":"Стартовые встречи","ids":["E01","E02","E03","E09","E10","E11","E12","E17","E27"]}],"labels":{"D01":"Начало","D02":"Сделка","D03":"Стена","D04":"Указ","D05":"Изоляция","D06":"Штурм","D07":"Разрыв","D08":"Фабрика","D09":"Бомба","D10":"Цех","D11":"Канада","D12":"Мусор","D13":"Заправка","D14":"Пёс","D15":"Дуэль","D16":"Патруль","D17":"Академия","D18":"Закон","D19":"Погоня","D20":"Рыцарь","E04":"Бетани","E05":"Надежда","E06":"Цветок","E07":"Доброта","E08":"Расплата","E13":"Смитти","E14":"Ремонт","E15":"Деталь","E24":"Деталь","E35":"Угон","E36":"Розыск","E16":"Отец","E18":"Наём","E19":"Помощь","E20":"Лагерь","E21":"Погоня","E22":"Награда","E23":"Спасение","E25":"Насос","E26":"Расплата","E28":"Проповедь","E29":"Вера","E30":"Паства","E31":"Община","E32":"Переулок","E33":"Охрана","E34":"Кола","X-01":"Шаги","E01":"Магазин","E02":"Выстрелы","E03":"Гатчи","E09":"Бомба","E10":"Руины","E11":"Дверь","E12":"Голоса","E17":"Ворота","E27":"Рынок"}},"5":{"main":["RM01","RM02","RM03","RM04","RM05","RM06","RM07","RM08","RM09","RM10","RM11","RM12","RM13","RM14","RM15","RM16"],"branches":[],"labels":{"RM01":"Рейс","RM02":"Билет","RM03":"Гудок","RM04":"Враг","RM05":"Снимок","RM06":"Упряжка","RM07":"Рассвет","RM08":"Груз","RM09":"Чайнатаун","RM10":"Занятие","RM11":"Подпись","RM12":"Очередь","RM13":"Билет №42","RM14":"Отец","RM15":"Мэй","RM16":"Доставка"}},"0":{"main":["NV01","NV02","NV03","NV05","NV06","NV11","NV17","NV21-c","NV21-g","NV21-v","NV22","NV25","NV26","NV27","NV28","NV29","NV30","NV33","NV35","NV36","NV39","NV41","NV42","NV43"],"branches":[{"name":"Хек и Мортимер","ids":["NV08","NV09","NV14","NV18","NV23","NV15","NV19","NV31"]},{"name":"Полигон","ids":["NV04","NV10","NV16","NV20","NV24","NV32","NV37"]},{"name":"Ракель","ids":["NV38","NV40"]},{"name":"Ван Граффы","ids":["NV12"]},{"name":"Рауль","ids":["NV07","NV13"]},{"name":"Башня","ids":["NV34"]}],"labels":{"NV01":"Развилка","NV02":"Пропуск","A46":"Паспорт","NV05":"Салун","NV06":"Заложники","A47":"Фишка","NV03":"Казино","NV11":"Щёголь","NV17":"Разведка","NV22":"Бункер","NV29":"Испытание","NV21-v":"НКР","NV21-c":"Легион","NV21-g":"Хаус","NV30":"Орден","NV28":"Набор","NV27":"Лаки 38","NV25":"Караван","NV26":"Шпион","NV36":"Фабрика","NV33":"Бомбисты","NV35":"Кимбол","NV39":"Резерв","NV41":"Дамба","NV42":"Солдаты","NV43":"Роботы","NV08":"Хек","NV09":"Мортимер","NV14":"Сыщик","NV18":"Записка","NV23":"Кухня","NV15":"Заказ","NV19":"Ужин","NV31":"Возврат","NV04":"Старатели","NV10":"Полигон","NV16":"Брайт","NV20":"Харленд","NV24":"Дэйвисон","NV32":"Припасы","NV37":"Запуск","NV38":"Ракель","NV40":"Самолёт","NV12":"Ван Граффы","NV07":"Мастерская","NV13":"Рауль","NV34":"Башня","A40":"Рейнджер","A41":"Центурион","A43":"Припасы","A45":"Мэнни","A48":"Секрет","A49":"Стелс-Бой","A50":"Тед","A51":"Шляпа","A42":"Авиация","m3-13":"Ружьё","m3-36":"Винтовка","m5-15":"Рауль","A5-2-02":"Т-60е"}}};
const types={kits:'Комплект',people:'Выживший',perks:'Преимущество',backs:'Рубашка',quests:'Задание',encounters:'Встреча',items:'Предмет',sheets:'Лист сценария',references:'Памятка'};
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
 const caption=id=>window.questVariant(id)||(/^sheet/.test(id)?'Лист '+id.slice(5).replace('-Лицо',''):id);
 const origin=ids.find(k=>/^(NV|H|FT|D|Z|RM)0?1$/.test(k))||ids[0];
 let here=ids.includes(opts.start)?opts.start:origin,reverse=false,zoom=1,backstack=[];
 const grid=add(root,'div','qgrid'),map=add(grid,'div','qmap'),top=add(map,'div','qtop');
 const reader=add(grid,'div','qreader'),bar=add(reader,'div','qbar');
 const prev=btn(bar,'','←','Предыдущая карта',()=>step(-1));
 const select=add(bar,'select');select.setAttribute('aria-label','Выбрать карту квеста');
 const choices=new Map();
 for(const c of cards){
   const label=story(c)?'Задания и встречи':({items:'Активы',people:'Выжившие',kits:'Комплекты',perks:'Преимущества',backs:'Рубашки'})[c.cat]||'Другие компоненты';
   if(!choices.has(label)){const group=add(select,'optgroup');group.label=label;choices.set(label,group)}
   choices.get(label).append(new Option(caption(String(c.id))+' · '+c.title,c.id))
 }
 select.onchange=()=>visit(select.value);
 const next=btn(bar,'','→','Следующая карта',()=>step(1));
 const pic=add(reader,'div','qpic'),foot=add(reader,'div','qfoot');
 const flip=btn(foot,'','Оборот','Перевернуть карту',()=>{reverse=!reverse;picture()});
 const expand=btn(foot,'','Увеличить','Открыть карту целиком',enlarge);
 btn(foot,'','К графу','Перейти к графу квеста',()=>open.click());
 const info=add(grid,'div','qinfo');
 const norm=s=>s.replace(/^([A-Z]+)0+(\d)/,'$1$2');
 const key=({NV:0,Z:1,H:2,FT:3,D:4,RM:5})[origin.match(/^[A-Z]+/)?.[0]];
 const spec=stories[key]||{main:ids,branches:[],labels:{}};
 const actual=new Map(ids.map(i=>[norm(i),i])),names=new Map(Object.entries(spec.labels).map(([k,v])=>[actual.get(norm(k)),v]));
 const groups=[{name:'Главный квест',ids:spec.main},...spec.branches].map(g=>({...g,ids:g.ids.map(i=>actual.get(norm(i))).filter(Boolean)})).filter(g=>g.ids.length);
 const line=id=>groups.find(g=>g.ids.includes(id));
 const menu=add(top,'div','qmodes'),main=btn(menu,'','Главный квест','Главный квест',()=>visit(groups[0].ids[0]));
 let lastSide=1;
 const sub=btn(menu,'','Побочные','Побочные задания',()=>visit(groups[lastSide].ids[0]));
 sub.hidden=groups.length<2;
 const branch=add(top,'select','qbranch');branch.setAttribute('aria-label','Побочная история');
 groups.slice(1).forEach((g,i)=>branch.add(new Option(g.name,i+1)));
 branch.onchange=()=>visit(groups[+branch.value].ids[0]);
 const dialog=add(root,'dialog','qfull');
 const open=btn(top,'qwide','Развернуть граф','Развернуть граф',()=>{if(dialog.open){dialog.close();return}dialog.append(map);dialog.showModal();graph()});
 dialog.onclose=()=>{grid.prepend(map);graph()};
 const pan=add(map,'div','qpan'),world=add(pan,'div','qworld'),legend=add(map,'div','qlegend');
 const active=()=>line(here)?.ids||ids;
 function graph(){
  const g=line(here),i=groups.indexOf(g);
  if(i>0)lastSide=i;
  branch.hidden=i<=0;branch.value=lastSide;
  main.setAttribute('aria-pressed',String(i===0));sub.setAttribute('aria-pressed',String(i>0));
  open.textContent=dialog.open?'К карте':'Развернуть граф';
  world.replaceChildren();legend.replaceChildren();
  const seq=active();prev.disabled=here===seq[0];next.disabled=here===seq.at(-1);
  function node(parent,id){
   const c=byId.get(id),b=btn(parent,'qnode','',caption(id)+' · '+c.title,()=>{visit(id);if(dialog.open)dialog.close()});
   b.dataset.cat=c.cat;b.setAttribute('aria-current',String(id===here));
   add(b,'b','',caption(id));add(b,'span','',id.startsWith('NV21-')?c.title:names.get(id)||c.title);return b
  }
  if(dialog.open&&g&&window.dagre){
   const layout=new dagre.graphlib.Graph().setGraph({rankdir:'TB',nodesep:24,ranksep:50,marginx:20,marginy:20}).setDefaultEdgeLabel(()=>({}));
   seq.forEach(k=>layout.setNode(k,{width:186,height:74}));
   for(const [a,b] of links)if(layout.hasNode(a)&&layout.hasNode(b))layout.setEdge(a,b);
   dagre.layout(layout);
   const {width,height}=layout.graph();world.style.cssText='width:'+width+'px;height:'+height+'px;zoom:'+zoom;
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   svg.innerHTML='<defs><marker id="qarr" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6Z" fill="#94c9bc"/></marker></defs>';
   world.append(svg);
   for(const e of layout.edges()){
    const path=document.createElementNS(svg.namespaceURI,'polyline');path.setAttribute('points',layout.edge(e).points.map(p=>p.x+','+p.y).join(' '));
    path.setAttribute('fill','none');path.setAttribute('stroke',[e.v,e.w].includes(here)?'#ffd38d':'#83aaa4');path.setAttribute('stroke-width','2');path.setAttribute('marker-end','url(#qarr)');svg.append(path)
   }
   for(const id of seq){const p=layout.node(id);node(world,id).style.cssText='position:absolute;width:186px;height:74px;left:'+(p.x-93)+'px;top:'+(p.y-37)+'px'}
   for(const [name,n] of [['−',-.15],['+',.15]])btn(legend,'',name,name,()=>{zoom=Math.min(1.7,Math.max(.45,zoom+n));graph()});
   btn(legend,'','К началу','Начало схемы',()=>pan.scrollTo(0,0));btn(legend,'','К выбранной карте','К выбранной карте',center);
  }else{
   world.style.cssText='padding:12px;box-sizing:border-box';
   const related=n=>[...new Set(links.filter(e=>e[1-n]===here).map(e=>e[n]))].filter(k=>!g||g.ids.includes(k));
   const group=(title,list)=>{if(list.length){add(world,'div','qhint',title);list.forEach(k=>node(world,k))}};
   group('Откуда пришли',related(0));group(related(0).length?'↓   Сейчас':'Сейчас',[here]);group('↓   Куда можно перейти',related(1));
   if(g){const more=add(world,'details');add(more,'summary','qhint','Все карты ветки · '+seq.length);seq.forEach(k=>node(more,k))}
   else add(world,'p','','Связи этой карты');
   pan.scrollTop=0;
  }
  if(dialog.open)center()
 }
 function center(){const b=world.querySelector('[aria-current=true]');if(b){const r=b.getBoundingClientRect(),p=pan.getBoundingClientRect();pan.scrollBy(r.left-p.left+(r.width-p.width)/2,r.top-p.top+(r.height-p.height)/2)}}

 let drag=null;
 pan.onpointerdown=e=>{if(e.pointerType==='mouse'&&e.button===0&&!e.target.closest('button')){pan.setPointerCapture(e.pointerId);drag=[e.clientX+pan.scrollLeft,e.clientY+pan.scrollTop]}};
 pan.onpointermove=e=>{if(drag)pan.scrollTo(drag[0]-e.clientX,drag[1]-e.clientY)};
 pan.onpointerup=pan.onlostpointercapture=()=>drag=null;
 function place(target,c,full){
   const image=add(target,'img');image.alt=c.title;image.draggable=false;
   const rect=reverse?c.backRect:c.rect,trim=reverse?c.backTrim:c.trim;
   image.onload=()=>{
     if(!image.isConnected)return;
     const W=image.naturalWidth,H=image.naturalHeight;
     const [x,y,w,h,aw,ah]=rect||window.questFaceCut(W,H,c.cat,trim)||[0,0,W,H,W,H];
     const [tw,th,,,radius]=trim||(['items','people','kits'].includes(c.cat)?[41,63,0,0,2.5]:c.cat==='perks'?[63,41,0,0,2.5]:[57,89,0,0,3.2]);
     target.style.borderRadius=(100*radius/tw)+'% / '+(100*radius/th)+'%';
     const bounds=target.parentNode;
     const frame=bounds.getBoundingClientRect();
     const k=Math.min(frame.width/w,frame.height/h);
     Object.assign(target.style,{width:w*k+'px',height:h*k+'px'});
     Object.assign(image.style,{width:aw*k+'px',height:ah*k+'px',marginLeft:-x*k+'px',marginTop:-y*k+'px'})
   };
   image.onerror=()=>{if(!reverse&&!full&&c.thumb&&!rect&&image.getAttribute('src')!==c.thumb)image.src=c.thumb;else image.alt='Не удалось загрузить карту '+c.id};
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
 function step(delta){const k=active()[active().indexOf(here)+delta];if(k)visit(k)}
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
 window.addEventListener('questlayout',graph);
 host._questCleanup=()=>{window.removeEventListener('questlayout',graph);observer.disconnect();root.remove();delete host._questCleanup};
 visit(here,false);
 return {visit,destroy:host._questCleanup}
}
})();