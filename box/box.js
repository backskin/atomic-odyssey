'use strict';
const $ = (s) => document.querySelector(s), all = (s) => Array.from(document.querySelectorAll(s));
const stage = $('#stage'), box = $('#box'), camera = $('#camera'), faces = all('.face').map(el => [el, new DOMPoint(...el.dataset.n.split(' ').map(Number), 0), el.style.transform]);
const points = new Map(), views = { home: [-32, -17], front: [0, 0], rear: [180, 0], west: [90, 0], east: [-90, 0], top: [180, -90], bottom: [0, 90] };
let angle = new DOMMatrix(), zoom = 1, x = 0, y = 0, size = 1, mode = 'home', gesture, frame = 0;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function paint() {
    frame = 0;
    const scale = size * zoom;
    box.style.transform = "none";
    const transform = 'translate(' + x + 'px,' + y + 'px) scale3d(' + [scale, scale, scale] + ') ' + angle.toString();
    camera.style.perspectiveOrigin = 'calc(50% + ' + x + 'px) calc(' + box.offsetTop + 'px + ' + y + 'px)';
    for (const [face, n, local] of faces) {
        const p = angle.transformPoint(n);
        face.style.transform = transform + " " + local;
        face.style.visibility = p.z > (n.z ? 70 : 295) * scale / parseFloat(camera.style.perspective) ? 'visible' : 'hidden';
        face.style.setProperty('--shadow', String(clamp(.23 - .24 * p.z + .07 * p.x + .08 * p.y, .005, .34)));
    }
    $('#level').value = Math.round(zoom * 100) + '%';
}
function draw() { if (!frame)
    frame = requestAnimationFrame(paint); }
function mark(view) {
    mode = view;
    all('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === mode)));
}
function select(view) {
    const [yaw, pitch] = views[view];
    angle = new DOMMatrix().rotateAxisAngle(1, 0, 0, pitch).rotateAxisAngle(0, 1, 0, yaw);
    mark(view);
    x = y = 0;
    zoom = 1;
    draw();
}
function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    const available = h <= 560 ? h - 100 : h - (w <= 1040 ? 250 : 224);
    size = Math.min(w * .87, Math.max(available, 170)) / 690;
    camera.style.perspective = Math.max(750, size * 2100) + 'px';
    draw();
}
function rotate(dx, dy) {
    const len = Math.hypot(dx, dy);
    if (!len)
        return;
    angle = new DOMMatrix().rotateAxisAngle(-dy, dx, 0, len * .39).multiply(angle);
    mark('');
    draw();
}
function pan(dx, dy) { x += dx; y += dy; draw(); }
function scaleBy(k) { zoom = clamp(zoom * k, .45, 4); draw(); }
function state() {
    const [a, b] = [...points.values()];
    if (!a)
        return null;
    return b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) } : a;
}
const pos = e => ({ x: e.clientX, y: e.clientY, pan: e.button === 1 || e.shiftKey });
stage.onpointerdown = e => {
    if (e.button > 1)
        return;
    e.preventDefault();
    stage.setPointerCapture(e.pointerId);
    points.set(e.pointerId, pos(e));
    gesture = state();
    stage.classList.add('held');
};
stage.onpointermove = e => {
    if (!points.has(e.pointerId))
        return;
    const a = points.get(e.pointerId);
    points.set(e.pointerId, { ...pos(e), pan: a.pan });
    const next = state(), dx = next.x - gesture.x, dy = next.y - gesture.y;
    if (points.size > 1) {
        pan(dx, dy);
        if (gesture.d > 0 && next.d > 0)
            scaleBy(next.d / gesture.d);
    }
    else if (next.pan)
        pan(dx, dy);
    else
        rotate(dx, dy);
    gesture = next;
};
stage.onlostpointercapture = stage.onpointerup = stage.onpointercancel = e => {
    points.delete(e.pointerId);
    gesture = state();
    if (!points.size)
        stage.classList.remove('held');
};
stage.onauxclick = e => e.preventDefault();
stage.onwheel = e => { e.preventDefault(); scaleBy(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 16 : 1), -300, 300) * .0013)); };
stage.ondblclick = $('#reset').onclick = () => select('home');
all('[data-view]').forEach(b => b.onclick = () => select(b.dataset.view));
$('#minus').onclick = () => scaleBy(1 / 1.2);
$('#plus').onclick = () => scaleBy(1.2);
if (!document.fullscreenEnabled)
    $('#full').hidden = true;
$('#full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
document.onfullscreenchange = () => $('#full').title = $('#full').ariaLabel = document.fullscreenElement ? 'Выйти из полноэкранного режима' : 'На весь экран';
const keys = { ArrowRight: () => rotate(32, 0), ArrowLeft: () => rotate(-32, 0), ArrowUp: () => rotate(0, -32), ArrowDown: () => rotate(0, 32), Home: () => select('home'), '+': () => scaleBy(1.2), '=': () => scaleBy(1.2), '-': () => scaleBy(1 / 1.2) };
window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey)
        return;
    if (e.code === 'KeyF' && document.fullscreenEnabled)
        $('#full').click();
    if (Object.prototype.hasOwnProperty.call(keys, e.key)) {
        e.preventDefault();
        keys[e.key]();
    }
});
function hint() {
    $('#hint').textContent = matchMedia('(pointer:coarse)').matches ? 'Один палец — вращение · Два — масштаб и сдвиг' : stage.clientWidth < 650 ? 'ЛКМ — вращение · Колесо — масштаб и сдвиг' : 'Левая кнопка — вращение　·　Колесо — масштаб　·　Зажатое колесо — сдвиг';
}
window.addEventListener('resize', () => { resize(); hint(); });
for (const img of Array.from(stage.querySelectorAll('img'))) {
    const fallback = () => { const parent = img.parentElement; if (parent.querySelector('source')) {
        parent.querySelectorAll('source').forEach(s => s.remove());
        img.src = img.getAttribute('src');
    } };
    img.addEventListener('error', fallback);
    if (img.complete && !img.naturalWidth)
        fallback();
}
window.addEventListener('pageshow', resize);
if ('ResizeObserver' in window)
    new ResizeObserver(resize).observe(stage);
resize();
hint();
select(location.hash === '#rear' ? 'rear' : 'home');
document.documentElement.classList.add('ready');
