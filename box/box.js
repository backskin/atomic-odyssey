'use strict';
const $ = (s) => document.querySelector(s), all = (s) => Array.from(document.querySelectorAll(s));
const stage = $('#stage'), box = $('#box'), camera = $('#camera'), faces = all('.face').map(el => [el, new DOMPoint(...el.dataset.n.split(' ').map(Number), 0), el.style.transform]);
const points = new Map(), views = { home: [-32, -17], front: [0, 0], rear: [180, 0], west: [90, 0], east: [-90, 0], top: [180, -90], bottom: [0, 90] };
let angle = new DOMMatrix(), zoom = 1, x = 0, y = 0, size = 1, mode = 'home', gesture, frame = 0;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const toggle = document.querySelector('#unpack');
const tray = document.createElement('div');
tray.className = 'tray';
tray.id = 'inside';
tray.hidden = true;
box.append(tray);
function surface(parent, cls, w, h, t) {
    const el = document.createElement('div');
    el.className = cls;
    Object.assign(el.style, { width: w + 'px', height: h + 'px', left: -w / 2 + 'px', top: -h / 2 + 'px', transform: t });
    parent.append(el);
    return el;
}
// The printed bottom is seen from the reverse side of the spread.
for (const [i, r] of ['rotateY(-90deg)', 'rotateY(90deg)', 'rotateX(90deg)', 'rotateX(-90deg)'].entries()) {
    const side = i < 2, w = side ? 136 : 581, h = side ? 581 : 136;
    const wall = surface(tray, 'board outside', w, h, r + ' translateZ(290px)');
    wall.style.backgroundImage = 'url(tray-' + i + '.webp)';
    surface(tray, 'board lining', w, h, r + ' translateZ(286px) rotateY(180deg)');
}
surface(tray, 'lip', 581, 581, 'translateZ(68px)');
const bed = surface(tray, 'contents', 573, 573, 'translateZ(-24px)');
bed.setAttribute('role', 'img');
bed.setAttribute('aria-label', 'Внутри коробки колоды в плёнке, гексы, пакеты с жетонами и картонные стенды');
// Positions in centimetres in the packed Blender scene, including in-plane rotation.
const stacks = [[-10.1, 8.610000000000001, 5.7, 8.9, -5, 3.01], [-3.3999999999999995, 8.99, 5.7, 8.9, 2, 2.86], [3.3000000000000007, 8.38, 5.7, 8.9, -3, 3.04], [10.000000000000002, 8.870000000000001, 5.7, 8.9, 6, 2.59], [-11.52, 0.31, 4.1, 6.3, 4, 2.79], [-6.989999999999999, 0.5700000000000001, 4.1, 6.3, -3, 2.81], [-2.459999999999999, 0.10999999999999999, 4.1, 6.3, 2, 2.68]];
for (const [cx, cy, w, h, rot, depth] of stacks) {
    const a = w * 20 - 1, b = h * 20 - 1, height = depth * 17;
    const group = surface(tray, 'stack', 0, 0, 'translate3d(' + cx * 20 + 'px,' + (-cy * 20) + 'px,-24px) rotateZ(' + (-rot) + 'deg)');
    const top = surface(group, 'decktop', a, b, 'translateZ(' + height + 'px)');
    const texture = surface(top, 'printed', 570, 570, 'rotateZ(' + rot + 'deg) translate(' + (-20 * cx) + 'px,' + (20 * cy) + 'px)');
    texture.style.left = (a - 570) / 2 + 'px';
    texture.style.top = (b - 570) / 2 + 'px';
    for (const sign of [-1, 1]) {
        surface(group, 'edges', a, height, 'translateZ(' + height / 2 + 'px) rotateX(' + 90 * sign + 'deg) translateZ(' + b / 2 + 'px)');
        surface(group, 'edges upright', height, b, 'translateZ(' + height / 2 + 'px) rotateY(' + 90 * sign + 'deg) translateZ(' + a / 2 + 'px)');
    }
}
// The canvas is the 286 mm opening. Project the GLB from the CSS eye through that plane.
const aperture = document.createElement('canvas');
aperture.className = 'aperture';
aperture.setAttribute('role', 'img');
aperture.setAttribute('aria-label', bed.getAttribute('aria-label'));
aperture.hidden = true;
tray.append(aperture);
let renderContents;
async function loadPacked() {
    const gl = aperture.getContext('webgl2', { alpha: false, antialias: true });
    if (!gl)
        return;
    const [file, heightMap] = await Promise.all(['packed-76.glb', 'height-76.png'].map(async (name) => {
        const res = await fetch(name);
        if (!res.ok)
            throw Error(name);
        return res.arrayBuffer();
    }));
    // This exporter emits one interleaved mesh, one texture and material groups.
    const jsonBytes = new DataView(file).getUint32(12, true);
    const model = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 20, jsonBytes)));
    const bytes = (id) => {
        const view = model.bufferViews[id];
        return new Uint8Array(file, 28 + jsonBytes + view.byteOffset, view.byteLength);
    };
    const maps = await Promise.all([createImageBitmap(new Blob([bytes(model.images[0].bufferView)], { type: 'image/jpeg' })), createImageBitmap(new Blob([heightMap], { type: 'image/png' }))]);
    const program = gl.createProgram();
    function add(type, source) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
            throw Error(gl.getShaderInfoLog(shader));
        gl.attachShader(program, shader);
    }
    add(gl.VERTEX_SHADER, `#version 300 es
 layout(location=0) in vec3 xyz;
 layout(location=1) in vec3 norm;
 layout(location=2) in vec2 uv;
 uniform vec3 eye;
 out vec3 p,N;
 out vec2 st;
 void main(){
  p=vec3(xyz.x,-xyz.z,xyz.y)*100.;
  N=vec3(norm.x,-norm.z,norm.y);
  st=uv;
  float d=6.8-p.z;
  gl_Position=vec4((p.xy*(eye.z-6.8)+eye.xy*d)/14.3, d*.97,eye.z-p.z);
 }`);
    add(gl.FRAGMENT_SHADER, `#version 300 es
 precision highp float;
 in vec3 p,N;
 in vec2 st;
 uniform vec3 eye;
 uniform sampler2D artwork,heights;
 uniform int kind;
 uniform vec4 paint;
 out vec4 pixel;
 void main(){
  vec3 n=normalize(N);
  vec3 view=normalize(eye-p);
  if(dot(n,view)<0.)n=-n;
  float edge=14.3-max(abs(p.x),abs(p.y));
  vec3 light=normalize(vec3(-.44,-.48,1.));
  float diffuse=max(0.,dot(light,n));
  if(kind>=5){
   vec3 r=reflect(-view,n);
   float fresnel=pow(1.-max(0.,dot(n,view)),3.);
   float spec=pow(max(0.,dot(r,light)),38.)*.72+pow(max(0.,dot(r,normalize(vec3(.65,.3,1.)))),74.)*.62;
   float stripe=smoothstep(.965,1.,1.-abs(r.x+.35*r.y-.36))*.36;
   float glint=min(1.,spec+stripe+fresnel*.68);
   pixel=vec4(mix(vec3(.59,.68,.74),vec3(1.),glint),min(.89,paint.a*.63+glint*(kind==7?.21:.72)));
   return;
  }
  vec3 color=kind==2?texture(artwork,st).rgb:sqrt(paint.rgb);
  if(kind==3)color*=.955+.045*sin(p.z*167.)*max(0.,1.-fwidth(p.z)*25.);
  float occlusion=0.;
  for(int j=0;j<8;j++){
   float a=float(j)*2.4;
   vec2 offset=vec2(cos(a),sin(a))*(.055+.069*float(j))+light.xy*.22;
   float z=texture(heights,.5+(p.xy+offset)/28.6).r*7.96875;
   occlusion+=smoothstep(.052,.32,z-p.z);
  }
  float shade=(.76+.30*diffuse)*(1.-occlusion*.057);
  shade*=.79+.21*smoothstep(0.,1.5,edge);
  if(kind==0)shade*=.68+.64*smoothstep(0.,7.,p.z);
  pixel=vec4(color*shade,1.);
 }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
        throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const location = (s) => gl.getUniformLocation(program, s);
    maps.forEach((img, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.uniform1i(location(i ? 'heights' : 'artwork'), i);
        img.close();
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, bytes(0), gl.STATIC_DRAW);
    for (const [i, offset] of [0, 12, 24].entries()) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, i === 2 ? 2 : 3, gl.FLOAT, false, 32, offset);
    }
    const parts = model.meshes[0].primitives.map(part => {
        const ac = model.accessors[part.indices], buf = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, bytes(ac.bufferView), gl.STATIC_DRAW);
        return { buf, count: ac.count, color: model.materials[part.material].pbrMetallicRoughness.baseColorFactor };
    });
    gl.enable(gl.DEPTH_TEST);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(.4, .32, .24, 1);
    const eye = location('eye'), kind = location('kind'), paint = location('paint');
    let last = '';
    renderContents = (scale) => {
        const dist = parseFloat(camera.style.perspective) / scale / 20;
        const view = angle.inverse().transformPoint(new DOMPoint(0, 0, dist, 0));
        if (view.z <= 3.4 || slide === 0 && lift === 0)
            return;
        const resolution = busy ? 768 : Math.min(1800, Math.max(800, Math.ceil(750 * scale * devicePixelRatio)));
        const key = [view.x, view.y, view.z, resolution].join();
        if (key === last)
            return;
        last = key;
        if (aperture.width !== resolution)
            aperture.width = aperture.height = resolution;
        gl.viewport(0, 0, resolution, resolution);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniform3f(eye, view.x, -view.y, view.z + 3.4);
        for (const [i, part] of parts.entries()) {
            if (i === 5) {
                gl.enable(gl.BLEND);
                gl.depthMask(false);
            }
            gl.uniform1i(kind, i);
            gl.uniform4fv(paint, part.color);
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, part.buf);
            gl.drawElements(gl.TRIANGLES, part.count, gl.UNSIGNED_SHORT, 0);
        }
        aperture.hidden = false;
        tray.classList.add('solid');
    };
    aperture.addEventListener('webglcontextlost', e => { e.preventDefault(); renderContents = undefined; aperture.hidden = true; tray.classList.remove('solid'); }, { once: true });
    aperture.addEventListener('webglcontextrestored', () => loadPacked().catch(console.warn), { once: true });
    draw();
}
const packedReady = loadPacked().catch(console.warn);
let opened = false, busy = false, lift = 0, slide = 0;
const insidePose = new DOMMatrix().rotateAxisAngle(1, 0, 0, -23).rotateAxisAngle(0, 1, 0, -28);
const ease = (n) => { const t = clamp(n, 0, 1); return t * t * (3 - 2 * t); };
function rotationTween(target) {
    const start = angle, delta = target.multiply(start.inverse());
    const theta = Math.acos(clamp((delta.m11 + delta.m22 + delta.m33 - 1) / 2, -1, 1));
    let ax = delta.m23 - delta.m32, ay = delta.m31 - delta.m13, az = delta.m12 - delta.m21;
    if (theta > Math.PI - 0.0001) {
        const cols = [[delta.m11 + 1, delta.m12, delta.m13], [delta.m21, delta.m22 + 1, delta.m23], [delta.m31, delta.m32, delta.m33 + 1]];
        [ax, ay, az] = cols.sort((a, b) => Math.hypot(...b) - Math.hypot(...a))[0];
    }
    return (t) => t >= 1 || theta < 0.00001 ? target : new DOMMatrix().rotateAxisAngle(ax, ay, az, theta * t * 180 / Math.PI).multiply(start);
}
let returnTo = { angle: new DOMMatrix(), x: 0, y: 0, zoom: 1, view: 'home' };
function unpack() {
    if (busy)
        return;
    busy = true;
    const opening = !opened;
    if (opening)
        returnTo = { angle, x, y, zoom, view: mode };
    const from = { x, y, zoom }, align = rotationTween(insidePose);
    const start = performance.now(), reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const distance = () => Math.max(860, stage.clientWidth / size * .67 + 320);
    const endZoom = () => stage.clientWidth > 650 ? 1.05 : 1.04;
    let restore;
    tray.hidden = false;
    toggle.disabled = true;
    points.clear();
    stage.classList.remove('held');
    mark('');
    function step(now) {
        const t = reduced ? 1 : clamp((now - start) / 1950, 0, 1);
        const intro = ease(t / (opening ? .25 : .20));
        angle = align(intro);
        x = from.x * (1 - intro);
        y = from.y * (1 - intro);
        zoom = from.zoom * (1 - intro) + intro * (opening ? .86 : endZoom());
        const progress = opening ? clamp((t - .25) / .75, 0, 1) : 1 - clamp((t - .20) / .59, 0, 1);
        lift = ease(progress / .38);
        slide = ease((progress - .32) / .68);
        if (intro === 1 || !opening && t >= .20)
            zoom = .86 + (endZoom() - .86) * ease((progress - .6) / .4);
        if (!opening && t >= .79) {
            if (!restore)
                restore = rotationTween(returnTo.angle);
            const f = ease((t - .79) / .21);
            angle = restore(f);
            zoom = .86 + (returnTo.zoom - .86) * f;
            x = returnTo.x * f;
            y = returnTo.y * f;
        }
        box.style.setProperty('--travel', (-slide * distance()) + 'px');
        if (t === 1) {
            opened = opening;
            busy = false;
            toggle.disabled = false;
            tray.hidden = !opened;
            toggle.setAttribute('aria-expanded', String(opened));
            toggle.querySelector('span').textContent = opened ? 'Закрыть коробку' : 'Открыть коробку';
            $('[data-view="front"]').textContent = opened ? 'Внутри' : 'Крышка';
            mark(opened ? '' : returnTo.view);
        }
        draw();
        if (t < 1)
            requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
}
toggle.onclick = unpack;
function paint() {
    frame = 0;
    const scale = size * zoom;
    box.style.transform = "none";
    const transform = 'translate(' + x + 'px,' + y + 'px) scale3d(' + [scale, scale, scale] + ') ' + angle.toString();
    camera.style.perspectiveOrigin = 'calc(50% + ' + x + 'px) calc(' + box.offsetTop + 'px + ' + y + 'px)';
    if (!tray.hidden)
        renderContents?.(scale);
    tray.style.transform = transform;
    tray.style.setProperty('--shade', String(.68 * (1 - ease(slide * 2))));
    const lidOffset = ' translate3d(var(--travel,0px),0,' + (lift * 188) + 'px) rotateZ(' + (-slide * 9) + 'deg)';
    for (const [face, n, local] of faces) {
        const rear = n.z === -1;
        const p = angle.transformPoint(n);
        face.style.transform = transform + (rear ? (tray.hidden ? ' ' : ' scale3d(.983,.983,.97143) ') : lidOffset + ' ') + local;
        face.style.visibility = (!rear && slide === 1) ? 'hidden' : (tray.hidden && p.z <= (n.z ? 70 : 295) * scale / parseFloat(camera.style.perspective)) ? 'hidden' : 'visible';
        face.style.backfaceVisibility = 'hidden';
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
    if (busy)
        return;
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
    if (busy)
        return;
    const len = Math.hypot(dx, dy);
    if (!len)
        return;
    angle = new DOMMatrix().rotateAxisAngle(-dy, dx, 0, len * .39).multiply(angle);
    mark('');
    draw();
}
function pan(dx, dy) { x += dx; y += dy; draw(); }
function scaleBy(k) { if (busy)
    return; zoom = clamp(zoom * k, .45, 4); draw(); }
function state() {
    const [a, b] = [...points.values()];
    if (!a)
        return null;
    return b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) } : a;
}
const pos = e => ({ x: e.clientX, y: e.clientY, pan: e.button === 1 || e.shiftKey });
stage.onpointerdown = e => {
    if (busy || e.button > 1)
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
if (location.hash === '#open') {
    const art = new Image();
    art.src = 'inside-76.webp';
    const autoOpen = () => { if (!opened && !busy && mode === 'home' && zoom === 1 && points.size === 0)
        unpack(); };
    Promise.allSettled([packedReady, art.decode(), stage.querySelector('img').decode()]).then(autoOpen);
}
