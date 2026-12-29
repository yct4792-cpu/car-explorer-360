/* ---------- data, language, storage ---------- */
const D = JSON.parse(document.getElementById('data').textContent);
const CARS = D.cars, BR = D.brands, CO = D.countries;
const BY = Object.fromEntries(CARS.map(c => [c.id, c]));
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const LOCKED = /claude|anthropic/i.test(location.hostname);
const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[ch]));
const mem = {};
const store = {
  get(k, d) { try { const v = localStorage.getItem('ce360.' + k); return v === null ? (k in mem ? mem[k] : d) : JSON.parse(v); } catch (e) { return k in mem ? mem[k] : d; } },
  set(k, v) { mem[k] = v; try { localStorage.setItem('ce360.' + k, JSON.stringify(v)); } catch (e) {} }
};
let LANG = store.get('lang', 'en');
const T = (en, zh) => LANG === 'zh' ? (zh || en) : en;
const P = pair => Array.isArray(pair) ? (LANG === 'zh' ? pair[1] || pair[0] : pair[0]) : (pair || '');
const NA = () => T('Not available', '暂无资料');
let toastT;
function toast(msg) { $$('.toast').forEach(e => e.remove()); const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = msg; document.body.appendChild(d); clearTimeout(toastT); toastT = setTimeout(() => d.remove(), 2200); }

/* ---------- words ---------- */
const BODY = {sd: ['Sedan', '轿车'], hb: ['Hatchback', '掀背车'], lb: ['Liftback', '掀背轿跑'], wg: ['Estate / wagon', '旅行车'], cx: ['Crossover', '跨界车'], suv: ['SUV', 'SUV'], box: ['Off-roader', '硬派越野'], mpv: ['MPV', 'MPV'], van: ['Van', '厢式车'], pu: ['Pickup', '皮卡'], cp: ['Coupé', '轿跑'], cv: ['Convertible', '敞篷车'], sp: ['Sports car', '跑车'], sc: ['Supercar', '超级跑车'], bug: ['Classic small car', '经典小车'], vin: ['Vintage', '老爷车'], kei: ['Kei car', '轻型车'], mv: ['Microcar', '微型车']};
const PT = {p: ['Petrol', '汽油'], d: ['Diesel', '柴油'], h: ['Hybrid', '混合动力'], ph: ['Plug-in hybrid', '插电混动'], e: ['Electric', '纯电动']};
const DRIVE = {FF: ['Front engine, front-wheel drive', '前置前驱'], FR: ['Front engine, rear-wheel drive', '前置后驱'], F4: ['Front engine, four-wheel drive', '前置四驱'], MR: ['Mid engine, rear-wheel drive', '中置后驱'], M4: ['Mid engine, four-wheel drive', '中置四驱'], RR: ['Rear engine, rear-wheel drive', '后置后驱'], EF: ['Front motor, front-wheel drive', '前电机前驱'], ER: ['Rear motor, rear-wheel drive', '后电机后驱'], E4: ['Motors front and rear, four-wheel drive', '前后电机四驱']};
const driveName = c => c.pt === 'e' && !/^E/.test(c.drive) ? {FF: DRIVE.EF, FR: DRIVE.ER, RR: DRIVE.ER, F4: DRIVE.E4, ER: DRIVE.ER}[c.drive] || DRIVE[c.drive] : DRIVE[c.drive];
const brandName = b => LANG === 'zh' ? BR[b].zh : BR[b].n;
const cname = c => LANG === 'zh' && c.z !== c.n ? c.z : c.n;
const years = c => c.y0 + '–' + (c.y1 || T('now', '至今'));
const flagE = k => CO[k][2];
const coName = k => T(CO[k][0], CO[k][1]);

/* ---------- silhouettes, drawn from the same shapes as the 3D models ---------- */
const silCache = {};
const HUES = ['#c23b2e', '#1f6fb2', '#2e8b57', '#d98a00', '#5b5f97', '#1d7f86', '#8a3b6b', '#44546a'];
const hue = id => HUES[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % HUES.length];
function silhouette(c, color) {
  if (!silCache[c.id]) {
    const {prof: p, design: d} = Car3D.shapeFor(shapeSpec(c)), [L, W, H, wb, R] = p.size, sx = 200 / 5.5, x0 = (200 - L * sx) / 2, gy = 78;
    const X = u => (x0 + u * L * sx).toFixed(1), Y = v => (gy - v * sx).toFixed(1);
    const fx = L - (L - wb) * p.fo, rx = fx - wb;
    let top = '', bot = '';
    for (let i = 0; i <= 60; i++) { const u = i / 60; top += (i ? 'L' : 'M') + X(u) + ' ' + Y(p.top(u) * H); }
    for (let i = 60; i >= 0; i--) { const u = i / 60, x = u * L; let y = p.clear; for (const xc of [rx, fx]) { const dx = Math.abs(x - xc), ra = R + .07; if (dx < ra) y = Math.max(y, R + Math.sqrt(ra * ra - dx * dx)); } bot += 'L' + X(u) + ' ' + Y(Math.min(y, p.top(u) * H - .05)); }
    let glass = '';
    if (!p.open && d.win) glass = d.win.map(([u, b], i) => (i ? 'L' : 'M') + X(u) + ' ' + Y(Math.min(b, p.top(u) - .058) * H)).join('') + 'Z';
    else if (!p.open && p.ws1 - .03 > p.win0) { const a = p.win0, b = p.ws1 - .03; for (let i = 0; i <= 30; i++) { const u = a + (b - a) * i / 30; glass += (i ? 'L' : 'M') + X(u) + ' ' + Y(Math.max(p.belt(u) * H, p.top(u) * H - .09)); } for (let i = 30; i >= 0; i--) { const u = a + (b - a) * i / 30; glass += 'L' + X(u) + ' ' + Y(Math.min(p.belt(u) * H + .03, p.top(u) * H - .09)); } glass += 'Z'; }
    const wheels = [rx, fx].map(x => `<circle cx="${X(x / L)}" cy="${Y(R)}" r="${(R * sx).toFixed(1)}" fill="#1c1d20"/><circle cx="${X(x / L)}" cy="${Y(R)}" r="${(R * sx * .62).toFixed(1)}" fill="#c9ced4"/><circle cx="${X(x / L)}" cy="${Y(R)}" r="${(R * sx * .16).toFixed(1)}" fill="#4a4f55"/>`).join('');
    silCache[c.id] = {body: top + bot + 'Z', glass, wheels, paint: d.paint};
  }
  const s = silCache[c.id];
  return `<svg class="sil" viewBox="0 0 200 84" aria-hidden="true"><ellipse cx="100" cy="79" rx="86" ry="3.5" fill="#000" opacity=".1"/><path d="${s.body}" fill="${color || s.paint || hue(c.id)}" stroke="#00000030" stroke-width=".6"/>${s.glass ? `<path d="${s.glass}" fill="#d9eefb" stroke="#20242a" stroke-width=".9" opacity=".95"/>` : ''}${s.wheels}</svg>`;
}

/* ---------- saved ---------- */
const marks = () => store.get('marks', []);
const isMarked = id => marks().includes(id);
function toggleMark(id) { const m = marks(); const i = m.indexOf(id); i < 0 ? m.push(id) : m.splice(i, 1); store.set('marks', m); toast(i < 0 ? T('Saved', '已收藏') : T('Removed', '已取消收藏')); }
const cmp = () => store.get('cmp', []).filter(id => BY[id]);
function toggleCmp(id) { const m = cmp(); const i = m.indexOf(id); if (i < 0 && m.length >= 4) { toast(T('Four cars is the most. Remove one first.', '最多比较 4 辆，请先移除一辆。')); return false; } i < 0 ? m.push(id) : m.splice(i, 1); store.set('cmp', m); toast(i < 0 ? T('Added to compare', '已加入比较') : T('Removed from compare', '已移出比较')); return true; }

const card = c => `<a class="card carcard" href="#/car/${c.id}">${silhouette(c)}<b>${esc(cname(c))}</b><span class="muted small">${flagE(BR[c.b].c)} ${esc(years(c))} · ${esc(P(BODY[c.body]))}</span>${c.s ? `<span class="tag">${T('Some specs sourced', '部分参数有出处')}</span>` : ''}</a>`;
const wikiSearch = q => 'https://en.wikipedia.org/w/index.php?search=' + encodeURIComponent(q);
const ytSearch = c => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(c.n + ' review');

/* ---------- the 3D viewer (one WebGL context, moved between pages) ---------- */
let viewer = null, viewerError = false;
const PAINTS = [['#c23b2e', 'Red', '红'], ['#1f4e9c', 'Blue', '蓝'], ['#f4f4f1', 'White', '白'], ['#b9bec4', 'Silver', '银'], ['#121316', 'Black', '黑'], ['#1f6b4a', 'Green', '绿'], ['#e5b000', 'Yellow', '黄'], ['#e06a1b', 'Orange', '橙'], ['#7b4aa8', 'Purple', '紫'], ['#8fc3e0', 'Sky', '天蓝']];
/* which era's styling to draw: today's if still on sale, the early look for a long-gone classic */
const eraOf = c => !c.y0 ? undefined : !c.y1 ? 2026 : c.y0 < 1965 && c.y1 - c.y0 > 20 ? c.y0 + 8 : c.y1;
const shapeSpec = c => ({id: c.id, brand: c.b, body: c.body, pt: c.pt, year: c.y0, end: eraOf(c)});
function carSpec(c, paint) {
  return {...shapeSpec(c), body: c.body, pt: c.pt, drive: c.drive, L: c.dim?.[0], W: c.dim?.[1], H: c.dim?.[2], cyl: c.cyl, vee: c.vee, doorStyle: c.door, year: c.y0, rhd: store.get('rhd', true), paint: paint || Car3D.shapeFor(shapeSpec(c)).design.paint || hue(c.id)};
}
function getViewer(host, c, opts) {
  if (viewerError) return null;
  try {
    if (!viewer) viewer = Car3D.createViewer(host, {onPart: id => viewerHooks.onPart?.(id), onInteract: () => viewerHooks.onInteract?.()});
    else viewer.attach(host);
    viewer.setCar(carSpec(c, opts?.paint));
    return viewer;
  } catch (e) { console.error(e); viewerError = true; viewer = null; host.innerHTML = `<div class="pmsg">${silhouette(c)}<p>${T('This device could not start 3D graphics. The rest of the app still works.', '此设备无法启动 3D 图形，其他功能照常可用。')}</p></div>`; return null; }
}
let viewerHooks = {};

const PARTS = {
  engine: [['Engine', '发动机'], ['Burns fuel inside cylinders. Each explosion pushes a piston down, and the crankshaft turns that into rotation.', '燃料在气缸内燃烧推动活塞，曲轴把往复运动变成旋转。']],
  radiator: [['Radiator and fan', '散热器与风扇'], ['Hot coolant from the engine flows through thin fins. Air carries the heat away.', '发动机热冷却液流过散热片，气流带走热量。']],
  fuel: [['Fuel tank', '油箱'], ['Stores fuel, usually ahead of or under the rear seats where it is better protected in a crash.', '储存燃料，通常位于后座下方附近，碰撞时较受保护。']],
  exhaust: [['Exhaust and catalytic converter', '排气管与三元催化'], ['Carries gases away, muffles noise and turns the most harmful gases into less harmful ones.', '排出废气、降低噪音，并把有害气体转化为危害较小的气体。']],
  gearbox: [['Gearbox', '变速箱'], ['Pairs of gears trade speed for turning force: low gears to pull away, high gears to cruise.', '成对齿轮用转速换扭矩：低挡起步，高挡巡航。']],
  motor: [['Electric motor', '电动机'], ['Magnetic fields from the outer coils pull the rotor round. Full torque from standstill, and it can generate power when slowing.', '外圈线圈的磁场带动转子旋转；起步即有最大扭矩，减速时还能发电。']],
  battery: [['High-voltage battery', '高压电池'], ['Many cells in a protected pack, mostly under the floor in electric cars, which keeps the weight low.', '大量电芯组成电池包，纯电车多置于地板下，重心更低。']],
  inverter: [['Inverter and power electronics', '逆变器与电控'], ['Turns the battery’s direct current into alternating current for the motor and controls how strong it is.', '把电池直流电变成电机所需的交流电，并控制输出。']],
  driveshaft: [['Drive shafts', '传动轴与半轴'], ['Carry turning force from the gearbox or motor to the driven wheels.', '把扭矩从变速箱或电机传到驱动轮。']],
  brakes: [['Disc brakes', '盘式刹车'], ['The calliper squeezes pads onto a spinning disc. Friction turns speed into heat.', '卡钳把刹车片压向旋转的刹车盘，摩擦把动能变成热量。']],
  suspension: [['Springs and dampers', '弹簧与减震器'], ['The spring absorbs a bump; the damper stops the car bouncing afterwards. They keep tyres on the road.', '弹簧吸收冲击，减震器抑制回弹，让轮胎贴地。']],
  steering: [['Steering rack', '转向机'], ['A toothed bar moved by the steering wheel turns the front wheels left and right.', '方向盘带动齿条左右移动，使前轮转向。']]
};

function viewerHTML(c) {
  return `<div class="viewer" id="viewer">
    <div class="stage" id="stage"></div>
    <p class="illus">${Car3D.shapeFor(shapeSpec(c)).design.brandModel ? T('Illustration drawn to look like the real design, not an exact copy', '插图：仿照实车外形绘制，并非精确复制') : T('Illustration: body-type shape with a brand-style face, not an exact copy', '示意图：按车身类型与品牌风格绘制，并非精确复制')}${c.dim ? T(' (sized from sourced dimensions)', '（按有出处的尺寸缩放）') : ''}</p>
    <button type="button" class="full" id="vFull" aria-label="${T('Full screen', '全屏')}">⛶</button>
    <div class="zoom"><button type="button" id="vIn" aria-label="${T('Zoom in', '放大')}">＋</button><button type="button" id="vOut" aria-label="${T('Zoom out', '缩小')}">－</button></div>
    <div class="dpad" id="dpad" hidden><button type="button" data-w="1,0" aria-label="${T('Walk forward', '前进')}">▲</button><button type="button" data-w="0,-1" aria-label="${T('Step left', '左移')}">◀</button><button type="button" id="vCrouch" aria-label="${T('Crouch or stand', '蹲下或站起')}">⇅</button><button type="button" data-w="0,1" aria-label="${T('Step right', '右移')}">▶</button><button type="button" data-w="-1,0" aria-label="${T('Walk back', '后退')}">▼</button></div>
  </div>
  <div class="vbar">
    <div class="seg" role="group" aria-label="${T('View', '视角')}">${[['out', '🔄', 'Rotate', '旋转'], ['in', '💺', 'Sit inside', '坐进车内'], ['walk', '🚶', 'Walk', '走动'], ['x', '🔍', 'X-ray', '透视']].map(([k, i, en, zh], n) => `<button type="button" data-view="${k}" class="${n ? '' : 'on'}" aria-pressed="${!n}">${i} ${T(en, zh)}</button>`).join('')}</div>
    <div id="xpanel" hidden><div class="scroller" id="xchips"></div><div class="callout" id="xinfo"></div></div>
    <div class="row acts">
      <button type="button" data-t="doors">🚪 ${T('Doors', '车门')}</button>
      <button type="button" data-t="bonnet">${T('Bonnet', '引擎盖')}</button>
      <button type="button" data-t="boot">${T('Boot', '尾门')}</button>
      <button type="button" id="vLights">💡 ${T('Lights', '车灯')}</button>
      <button type="button" id="vSpin">⟳ ${T('Spin', '自转')}</button>
      <button type="button" id="vSide" hidden></button>
    </div>
    <div class="swatches" role="group" aria-label="${T('Paint colour', '车漆颜色')}">${PAINTS.map(([h, en, zh]) => `<button type="button" data-paint="${h}" style="--sw:${h}" aria-label="${T(en, zh)}" title="${T(en, zh)}"></button>`).join('')}</div>
    <p class="hint small muted" id="vHint">${T('Drag to rotate, pinch to zoom, tap a door, bonnet or boot to open it.', '拖动旋转、双指缩放，点车门、引擎盖或尾门即可开合。')}</p>
  </div>`;
}
function wireViewer(c) {
  const host = $('#stage'); if (!host) return;
  const v = getViewer(host, c); if (!v) return;
  let view = 'out';
  const press = (b, on) => { b.classList.toggle('on', !!on); b.setAttribute('aria-pressed', !!on); };
  const part = id => {
    v.highlight(id);
    $$('#xchips button').forEach(b => press(b, b.dataset.p === id));
    $('#xinfo').innerHTML = id && PARTS[id] ? `<h4>${esc(P(PARTS[id][0]))}</h4><p>${esc(P(PARTS[id][1]))}</p>` : `<p>${T('Tap a part of the car, or a name above, to learn what it does and watch it move.', '点车内部件或上方名称，查看作用并观看动画。')}</p>`;
  };
  viewerHooks = {onPart: part, onInteract: () => press($('#vSpin'), false)};
  $$('#viewer ~ .vbar [data-view]').forEach(b => b.onclick = () => {
    view = b.dataset.view;
    $$('.vbar [data-view]').forEach(o => press(o, o === b));
    v.setXray(view === 'x'); v.setView(view === 'x' ? 'out' : view);
    $('#dpad').hidden = view !== 'walk'; $('#xpanel').hidden = view !== 'x'; $('.vbar').classList.toggle('xr', view === 'x');
    if (view === 'x' && !$('#viewer').classList.contains('max')) $('#viewer').scrollIntoView({behavior: 'smooth'});
    const side = $('#vSide'); side.hidden = view !== 'in'; side.textContent = store.get('rhd', true) ? T('Right-hand drive', '右舵') : T('Left-hand drive', '左舵');
    $('#vHint').textContent = {out: T('Drag to rotate, pinch to zoom, tap a door, bonnet or boot to open it.', '拖动旋转、双指缩放，点车门、引擎盖或尾门即可开合。'), in: T('Drag to look around the cockpit. Pinch to widen or narrow the view.', '拖动环顾驾驶舱，双指调整视野。'), walk: T('Use the arrows to walk around the car. Drag to look.', '用箭头绕车走动，拖动转头。'), x: T('X-ray: engine, motor, battery, gearbox, brakes and suspension. Layout is typical for this type of car, not measured from this model.', '透视：发动机、电机、电池、变速箱、刹车与悬挂。布局为同类车典型示意，并非本车实测。')}[view];
    if (view === 'x') { $('#xchips').innerHTML = v.parts().map(p => `<button type="button" data-p="${p}" aria-pressed="false">${esc(P(PARTS[p][0]))}</button>`).join(''); $$('#xchips button').forEach(o => o.onclick = () => part(o.dataset.p)); part(null); }
  });
  $$('.vbar [data-t]').forEach(b => { if (b.dataset.t !== 'doors' && !v.has(b.dataset.t)) b.hidden = true; b.onclick = () => { const r = v.toggle(b.dataset.t); if (r !== null) press(b, r); }; });
  $('#vLights').onclick = e => { const on = !v.state().lightsOn; v.setLights(on); press(e.currentTarget, on); };
  press($('#vLights'), v.state().lightsOn);
  let spin = false; v.setSpin(false);
  $('#vSpin').onclick = e => { spin = !v.state().spin; v.setSpin(spin); press(e.currentTarget, spin); };
  $('#vSide').onclick = e => { store.set('rhd', !store.get('rhd', true)); const color = $('.swatches .on')?.dataset.paint; v.setCar(carSpec(c, color)); v.setView('in'); e.currentTarget.textContent = store.get('rhd', true) ? T('Right-hand drive', '右舵') : T('Left-hand drive', '左舵'); };
  $$('.swatches button').forEach(b => b.onclick = () => { v.setPaint(b.dataset.paint); $$('.swatches button').forEach(o => press(o, o === b)); });
  $('#vIn').onclick = () => v.zoom(.85); $('#vOut').onclick = () => v.zoom(1.18);
  $('#vCrouch').onclick = () => v.crouch();
  $$('#dpad [data-w]').forEach(b => { const [f, s] = b.dataset.w.split(',').map(Number); const go = e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); v.walk(f, s); }, stop = () => v.walk(0, 0); b.onpointerdown = go; b.onpointerup = b.onpointercancel = b.onlostpointercapture = stop; b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') go(e); }; b.onkeyup = stop; });
  $('#vFull').onclick = () => { const on = $('#viewer').classList.toggle('max'); document.body.classList.toggle('vmax', on); $('#vFull').textContent = on ? '✕' : '⛶'; };
}

/* ---------- photos and facts loaded live from Wikipedia ---------- */
const WAPI = 'https://en.wikipedia.org/w/api.php?format=json&formatversion=2&origin=*';
const plain = h => new DOMParser().parseFromString(String(h || ''), 'text/html').body.textContent.trim();
async function carPhotos(c) {
  const f = await findTitle('en', c.wiki);
  const [main, all] = await Promise.all([
    wjson(WAPI + '&action=query&redirects=1&prop=pageimages&piprop=name&titles=' + encodeURIComponent(f.title)),
    wjson(WAPI + '&action=query&redirects=1&generator=images&gimlimit=60&prop=imageinfo&iiprop=url|extmetadata|mime|size&iiurlwidth=800&iiextmetadatafilter=Artist|LicenseShortName|NonFree&titles=' + encodeURIComponent(f.title))
  ]);
  const lead = (main.query?.pages?.[0]?.pageimage || '').replace(/_/g, ' ');
  const list = (all.query?.pages || []).map(p => ({name: p.title.replace(/^File:/, ''), i: p.imageinfo?.[0]}))
    .filter(x => x.i && x.i.mime === 'image/jpeg' && x.i.width >= 500 && !/logo|emblem|badge|map|flag|icon/i.test(x.name))
    .map(x => ({name: x.name, src: x.i.thumburl, page: x.i.descriptionurl, by: plain(x.i.extmetadata?.Artist?.value), lic: x.i.extmetadata?.LicenseShortName?.value, nonfree: x.i.extmetadata?.NonFree?.value}))
    .filter(x => !x.nonfree && x.lic && /^https:\/\/upload\.wikimedia\.org\//.test(x.src));
  list.sort((a, b) => (b.name === lead) - (a.name === lead));
  return {title: f.title, closest: f.closest, list: list.slice(0, 8)};
}
async function infobox(c) {
  const f = await findTitle('en', c.wiki);
  const j = await wjson(WAPI + '&action=parse&prop=text&section=0&redirects=1&disablelimitreport=1&page=' + encodeURIComponent(f.title));
  const doc = new DOMParser().parseFromString(j.parse.text, 'text/html');
  doc.querySelectorAll('sup,style,script,.noprint').forEach(n => n.remove());
  const rows = [];
  doc.querySelectorAll('table.infobox tr').forEach(tr => {
    const th = tr.querySelector(':scope>th'), td = tr.querySelector(':scope>td');
    if (th && td) { const val = [...td.querySelectorAll('li')].map(l => l.textContent.trim()).join('; ') || td.textContent.trim(); if (val) rows.push([th.textContent.trim(), val.slice(0, 400)]); }
  });
  return {title: f.title, closest: f.closest, rows};
}
function liveBlock(el, label, fn, render) {
  if (LOCKED) { el.innerHTML = `<p class="callout warn small">${T('This preview blocks outside pages. It works in the installed app, the web address or the downloaded file.', '此预览环境无法载入外部内容；安装的应用、网页版或下载文件可以使用。')}</p>`; return; }
  el.innerHTML = `<button type="button">${label}</button>`;
  const go = () => {
    el.innerHTML = `<p class="muted small">${T('Loading from Wikipedia…', '正在从维基百科载入…')}</p>`;
    fn().then(r => { if (el.isConnected) render(el, r); }).catch(() => { if (el.isConnected) { el.innerHTML = `<p class="callout warn small">${T('Could not load. Check your connection.', '载入失败，请检查网络。')}</p><button type="button">${T('Try again', '重试')}</button>`; el.querySelector('button').onclick = go; } });
  };
  el.querySelector('button').onclick = go;
  return go;
}
const closestNote = r => r.closest ? `<p class="callout warn small">${T('Closest search match on Wikipedia: ', '维基百科最接近的搜索结果：')}<b>${esc(r.title)}</b>${T('. Check that it is the same car.', '。请确认是否为同一车型。')}</p>` : '';

/* ---------- specifications ---------- */
const SPEC_ROWS = [
  ['variant', 'Version measured', '对应版本'], ['price', 'Launch price', '上市价格'], ['engine', 'Engine or motor', '发动机/电机'], ['power', 'Power', '功率'], ['torque', 'Torque', '扭矩'], ['acc', '0–100 km/h', '0–100 公里加速'], ['top', 'Top speed', '极速'], ['eco', 'Fuel use or EV range', '油耗或续航'], ['L', 'Length (mm)', '车长 (mm)'], ['W', 'Width (mm)', '车宽 (mm)'], ['H', 'Height (mm)', '车高 (mm)'], ['kg', 'Weight (kg)', '车重 (kg)'], ['safety', 'Safety rating', '安全评级'], ['prod', 'Production years (as the page says)', '生产年份（页面所述）']
];
const num = s => parseFloat(String(s).replace(/,/g, ''));
const pick = (s, re, k = 1) => { const m = String(s || '').match(re); return m ? num(m[1]) * k : null; };
const METRIC = {
  power: s => s && (pick(s.power, /([\d,.]+)\s*PS/) ?? pick(s.power, /([\d,.]+)\s*kW/, 1.3596) ?? pick(s.power, /([\d,.]+)\s*b?hp/, 1.0139)),
  torque: s => s && !/wheels|engine only/.test(s.torque) && (pick(s.torque, /([\d,.]+)\s*(?:N[⋅·]?m)/) ?? pick(s.torque, /([\d,.]+)\s*lb/, 1.3558)),
  acc: s => s && pick(s.acc, /([\d.]+)\s*s/),
  top: s => s && (pick(s.top, /([\d,.]+)\s*km\/h/) ?? pick(s.top, /([\d,.]+)\s*mph/, 1.609)),
  kg: s => s && pick(s.kg, /([\d,]+)/),
  L: s => s && pick(s.L, /([\d,]+)/)
};

/* ---------- pages ---------- */
const view = $('#view');
function setTitle(t) { document.title = t ? t + ' · Car Explorer 360' : 'Car Explorer 360 — Discover the World’s Cars'; }

const FEATURED = ['myvi', 'etype', 'f40', 'beetle', 'saga', 'model3', 'p911', 'countach', 'hilux', 'sl300', 'modelt', 'seal'];
function pageHome() {
  setTitle('');
  const c = BY[FEATURED[Math.floor(Date.now() / 864e5) % FEATURED.length]] || CARS[0];
  const countries = Object.keys(CO).filter(k => CARS.some(x => BR[x.b].c === k));
  const decades = [...new Set(CARS.map(x => Math.floor(x.y0 / 10) * 10))].sort();
  view.innerHTML = `<div class="wrap">
    <h1>${T('Discover the world’s cars', '探索世界名车')}</h1>
    <p class="lead muted">${T(`${CARS.length} models from ${Object.keys(BR).length} brands, with 3D views you can walk around and sit inside.`, `${Object.keys(BR).length} 个品牌、${CARS.length} 款车型，3D 视角可绕车走动、坐进车内。`)}</p>
    <div class="herocard card"><div class="stage hero3d" id="hero"></div><div class="herofoot"><div><span class="kicker">${T('Car of the day', '今日车型')}</span><b>${esc(cname(c))}</b><span class="muted small">${esc(years(c))} · ${esc(brandName(c.b))}</span></div><a class="btn" href="#/car/${c.id}">${T('Explore', '进入')}</a></div><p class="small muted illus2">${T('Illustration, not an exact copy', '示意图，并非精确复制')}</p></div>
    <h2>${T('By country', '按国家')}</h2>
    <div class="grid tight">${countries.map(k => `<a class="card tile" href="#/browse/co=${k}"><i>${flagE(k)}</i><b>${esc(coName(k))}</b><span class="muted small">${CARS.filter(x => BR[x.b].c === k).length} ${T('models', '款')}</span></a>`).join('')}</div>
    <h2>${T('By body type', '按车身类型')}</h2>
    <div class="grid tight">${Object.keys(BODY).filter(b => CARS.some(x => x.body === b)).map(b => `<a class="card tile" href="#/browse/body=${b}">${silhouette({body: b, id: b})}<b>${esc(P(BODY[b]))}</b><span class="muted small">${CARS.filter(x => x.body === b).length}</span></a>`).join('')}</div>
    <h2>${T('By decade first sold', '按问世年代')}</h2>
    <div class="row">${decades.map(d => `<a class="chip" href="#/browse/dec=${d}">${d}s</a>`).join('')}</div>
    <h2>${T('Quick routes', '快速入口')}</h2>
    <div class="row">${[['cat=ev', '⚡ Electric', '⚡ 电动车'], ['cat=classic', '🕰️ Classics', '🕰️ 经典车'], ['cat=current', '🆕 On sale now', '🆕 现款'], ['co=MY', '🇲🇾 Proton & Perodua', '🇲🇾 普腾与第二国产车'], ['src=1', '📋 With sourced specs', '📋 参数有出处']].map(([q, en, zh]) => `<a class="chip" href="#/browse/${q}">${T(en, zh)}</a>`).join('')}<a class="chip" href="#/brands">🏷️ ${T('All brands', '全部品牌')}</a></div>
    <div class="callout warn small"><p>${T(`About the facts: ${D.sourced} models show specs read from Wikipedia, with the date. All other specs say “Not available”. Years, body type, stories, strengths and problems were written by AI from general knowledge and were not checked.`, `资料说明：${D.sourced} 款车型的参数摘自维基百科并注明日期，其余参数显示“暂无资料”。年份、车身类型、故事、优缺点由 AI 依一般知识撰写，未经核实。`)}</p></div>
  </div>`;
  const v = getViewer($('#hero'), c); if (v) { viewerHooks = {}; v.setSpin(true); }
}

function parseQuery(s) { return Object.fromEntries((s || '').split('&').filter(Boolean).map(p => p.split('=').map(decodeURIComponent))); }
function matches(c, q) {
  if (q.co && BR[c.b].c !== q.co) return false;
  if (q.br && c.b !== q.br) return false;
  if (q.body && c.body !== q.body) return false;
  if (q.pt && c.pt !== q.pt) return false;
  if (q.dec && Math.floor(c.y0 / 10) * 10 !== +q.dec) return false;
  if (q.year && !(c.y0 <= +q.year && (c.y1 || 2026) >= +q.year)) return false;
  if (q.cat && !c.cat.includes(q.cat)) return false;
  if (q.src && !c.s) return false;
  if (q.q) { const hay = [c.n, c.z, BR[c.b].n, BR[c.b].zh, BODY[c.body].join(' '), PT[c.pt].join(' '), CO[BR[c.b].c].slice(0, 2).join(' '), c.y0].join(' ').toLowerCase(); if (!q.q.toLowerCase().split(/\s+/).every(w => hay.includes(w))) return false; }
  return true;
}
function pageBrowse(arg) {
  setTitle(T('Browse', '浏览'));
  const q = parseQuery(arg);
  const opt = (v, label, cur) => `<option value="${esc(v)}"${String(cur) === String(v) ? ' selected' : ''}>${esc(label)}</option>`;
  const sel = (key, all, items) => `<select data-f="${key}" aria-label="${esc(all)}">${opt('', all, q[key] || '')}${items.map(([v, l]) => opt(v, l, q[key] || '')).join('')}</select>`;
  const decades = [...new Set(CARS.map(x => Math.floor(x.y0 / 10) * 10))].sort();
  view.innerHTML = `<div class="wrap">
    <h2>${T('Browse and search', '浏览与搜索')}</h2>
    <input id="q" type="search" placeholder="${T('Search a car, brand, country or year', '搜索车型、品牌、国家或年份')}" value="${esc(q.q || '')}" aria-label="${T('Search', '搜索')}">
    <div class="filters">
      ${sel('co', T('All countries', '全部国家'), Object.keys(CO).filter(k => CARS.some(x => BR[x.b].c === k)).map(k => [k, coName(k)]))}
      ${sel('br', T('All brands', '全部品牌'), Object.keys(BR).filter(b => !q.co || BR[b].c === q.co).map(b => [b, brandName(b)]).sort((a, b) => a[1].localeCompare(b[1])))}
      ${sel('body', T('All body types', '全部车身'), Object.keys(BODY).map(k => [k, P(BODY[k])]))}
      ${sel('dec', T('Any decade', '全部年代'), decades.map(d => [d, d + 's']))}
      ${sel('pt', T('Any power source', '全部动力'), Object.keys(PT).map(k => [k, P(PT[k])]))}
      ${sel('cat', T('Any group', '全部分组'), [['classic', T('Classic', '经典')], ['popular', T('Popular', '热门')], ['current', T('On sale now', '现款')], ['ev', T('Electric', '电动')]])}
      <input data-f="year" type="number" inputmode="numeric" min="1886" max="2026" placeholder="${T('On sale in year…', '某年在售…')}" value="${esc(q.year || '')}" aria-label="${T('On sale in year', '在售年份')}">
      <label class="chip"><input type="checkbox" data-f="src"${q.src ? ' checked' : ''}> ${T('Sourced specs only', '仅有出处参数')}</label>
    </div>
    <div class="row between"><b id="count"></b><button type="button" id="clear">${T('Clear filters', '清除筛选')}</button></div>
    <div class="grid cars" id="list"></div>
    <button type="button" id="more" hidden></button>
  </div>`;
  let shown = 60, found = [];
  const draw = () => {
    found = CARS.filter(c => matches(c, q));
    $('#count').textContent = T(found.length === 1 ? "1 car" : `${found.length} cars`, `${found.length} 款车型`);
    $('#list').innerHTML = found.length ? found.slice(0, shown).map(card).join('') : `<p class="muted">${T('No car matches. Try fewer filters.', '没有符合的车型，请减少筛选条件。')}</p>`;
    $('#more').hidden = found.length <= shown; $('#more').textContent = T(`Show more (${found.length - shown} left)`, `显示更多（还有 ${found.length - shown} 款）`);
  };
  const save = () => { history.replaceState(null, '', '#/browse/' + Object.entries(q).filter(([, v]) => v).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&')); lastHash = location.hash; };
  $('#q').oninput = e => { q.q = e.target.value; shown = 60; save(); draw(); };
  $$('[data-f]').forEach(el => el.onchange = () => { q[el.dataset.f] = el.type === 'checkbox' ? (el.checked ? '1' : '') : el.value; if (el.dataset.f === 'co') { q.br = ''; save(); pageBrowse(location.hash.slice(9)); return; } shown = 60; save(); draw(); });
  $('#clear').onclick = () => { history.replaceState(null, '', '#/browse'); lastHash = location.hash; pageBrowse(''); };
  $('#more').onclick = () => { shown += 90; draw(); };
  draw();
}

function similar(c) {
  const group = b => ({hb: 'small', kei: 'small', mv: 'small', bug: 'small', sd: 'sedan', lb: 'sedan', wg: 'sedan', cx: 'suv', suv: 'suv', box: 'off', mpv: 'mpv', van: 'mpv', pu: 'pu', cp: 'sport', cv: 'sport', sp: 'sport', sc: 'super', vin: 'vin'})[b];
  const end = x => x.y1 || 2026;
  return CARS.filter(x => x.id !== c.id && x.b !== c.b && group(x.body) === group(c.body) && x.y0 <= end(c) + 3 && end(x) >= c.y0 - 3)
    .sort((a, b) => Math.abs(a.y0 - c.y0) - (a.body === c.body ? 4 : 0) - Math.abs(b.y0 - c.y0) + (b.body === c.body ? 4 : 0)).slice(0, 6);
}
function pageCar(id) {
  const c = BY[id]; if (!c) return pageMissing();
  setTitle(c.n);
  const b = BR[c.b], s = c.s, notes = store.get('notes', {});
  const gen = T('AI-written from general knowledge, not checked', 'AI 依一般知识撰写，未经核实');
  view.innerHTML = `<div class="wrap car">
    <div class="crumbs small"><a href="#/brand/${c.b}">${flagE(b.c)} ${esc(brandName(c.b))}</a> · ${esc(years(c))}</div>
    <h2>${esc(cname(c))}${LANG === 'zh' && c.z !== c.n ? `<small class="muted"> ${esc(c.n)}</small>` : ''}</h2>
    <div class="row"><button type="button" id="mk" class="${isMarked(id) ? 'on' : ''}">★ ${T('Save', '收藏')}</button><button type="button" id="cp" class="${cmp().includes(id) ? 'on' : ''}">📊 ${T('Compare', '比较')}</button><span class="chip">${esc(P(BODY[c.body]))}</span><span class="chip">${esc(P(PT[c.pt]))}</span></div>
    ${viewerHTML(c)}
    <div class="scroller jump">${[['story', 'Story', '故事'], ['specs', 'Specs', '参数'], ['photos', 'Photos', '照片'], ['video', 'Video', '视频'], ['rivals', 'Rivals', '对手'], ['notes', 'My notes', '笔记']].map(([k, en, zh]) => `<button type="button" class="chip" data-jump="${k}">${T(en, zh)}</button>`).join('')}</div>
    <section id="s-story"><h3>${T('Design story and technology', '设计故事与技术')}</h3>
      <p class="lead">${esc(P(c.d))}</p>
      <dl class="facts"><dt>${T('Layout', '驱动布局')}</dt><dd>${esc(P(driveName(c)))}</dd><dt>${T('Power source', '动力')}</dt><dd>${esc(P(PT[c.pt]))}</dd><dt>${T('Years made', '生产年份')}</dt><dd>${esc(years(c))}</dd></dl>
      <div class="two"><div class="callout good"><h4>👍 ${T('Strengths', '优点')}</h4><p>${P(c.g) ? esc(P(c.g)) : NA()}</p></div><div class="callout warn"><h4>⚠️ ${T('Common problems or trade-offs', '常见问题或取舍')}</h4><p>${P(c.w) ? esc(P(c.w)) : NA()}</p></div></div>
      <p class="src">${gen}. ${T('Engine choices and layout vary by version.', '不同版本的动力与布局会有差异。')}</p></section>
    <section id="s-specs"><h3>${T('Specifications', '技术参数')}</h3>
      <dl class="facts">${SPEC_ROWS.map(([k, en, zh]) => `<dt>${T(en, zh)}</dt><dd>${s && s[k] ? esc(s[k]) : `<span class="muted">${NA()}</span>`}</dd>`).join('')}</dl>
      ${s ? `<p class="src">${T('Source: Wikipedia, ', '来源：维基百科《')}<a href="https://en.wikipedia.org/wiki/${esc(s.page)}">${esc(decodeURIComponent(s.page).replace(/_/g, ' '))}</a>${T('', '》')} · ${T('page copy dated ', '页面副本日期 ')}${esc(s.date)}. ${T('Read by an AI tool and not checked against a second source. Figures belong to the version named; other versions differ.', '由 AI 工具读取，未用第二来源核对；数据只对应所列版本。')}</p>` : `<p class="src">${T('No specs have been checked for this car yet, so none are shown. You can load its Wikipedia summary box below.', '此车参数尚未查证，故不显示。可在下方载入维基百科资料框。')}</p>`}
      <div id="ibox"></div></section>
    <section id="s-photos"><h3>${T('Photos', '照片')}</h3><div id="photos"></div></section>
    <section id="s-video"><h3>${T('Video review', '视频评测')}</h3>
      ${c.v ? `<a class="videocard" href="https://www.youtube.com/watch?v=${c.v[0]}"><span aria-hidden="true" class="play"></span><b>${esc(c.v[1])}</b></a><p class="src">YouTube · ${T('found by web search on ', '经网络搜索找到于 ')}${D.built}. ${T('It plays outside the claude.ai preview.', '需在 claude.ai 预览之外播放。')}</p>` : `<p class="muted">${T('No checked video for this car yet.', '此车暂无查证过的视频。')}</p><a class="chip" data-out href="${esc(ytSearch(c))}" target="_blank" rel="noopener">${T('Search YouTube', '在 YouTube 搜索')} ↗</a>`}
      <p><a class="chip" href="${esc(wikiSearch(c.wiki))}">${T('Read on Wikipedia', '阅读维基百科')}</a></p></section>
    <section id="s-rivals"><h3>${T('Rivals from the same class and era', '同级同期对手')}</h3><p class="src">${T('Picked automatically by body type and years.', '按车身类型与年份自动挑选。')}</p><div class="grid cars">${similar(c).map(card).join('') || `<p class="muted">${NA()}</p>`}</div></section>
    <section id="s-notes"><h3>${T('My notes', '我的笔记')}</h3><textarea id="note" rows="4" placeholder="${T('Kept on this device only.', '只保存在本机。')}" aria-label="${T('My notes', '我的笔记')}">${esc(notes[id] || '')}</textarea></section>
  </div>`;
  wireViewer(c);
  $('#mk').onclick = e => { toggleMark(id); e.currentTarget.classList.toggle('on', isMarked(id)); };
  $('#cp').onclick = e => { toggleCmp(id); e.currentTarget.classList.toggle('on', cmp().includes(id)); };
  $$('[data-jump]').forEach(btn => btn.onclick = () => $('#s-' + btn.dataset.jump).scrollIntoView({behavior: 'smooth'}));
  $('#note').oninput = e => { const n = store.get('notes', {}); if (e.target.value) n[id] = e.target.value; else delete n[id]; store.set('notes', n); };
  liveBlock($('#ibox'), T('Load Wikipedia’s summary box', '载入维基百科资料框'), () => infobox(c), (el, r) => {
    el.innerHTML = `${closestNote(r)}<h4>${esc(r.title)}</h4>${r.rows.length ? `<dl class="facts">${r.rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : `<p class="muted">${NA()}</p>`}<p class="src">${T('Live from Wikipedia (CC BY-SA), loaded ', '实时来自维基百科（CC BY-SA），载入于 ')}${new Date().toISOString().slice(0, 10)}.</p>`;
  });
  const goPhotos = liveBlock($('#photos'), T('Load photos from Wikimedia Commons', '从维基共享资源载入照片'), () => carPhotos(c), (el, r) => {
    el.innerHTML = `${closestNote(r)}${r.list.length ? `<div class="photos">${r.list.map(p => `<figure><img src="${esc(p.src)}" alt="${esc(p.name.replace(/\.\w+$/, ''))}" loading="lazy"><figcaption>${esc(p.by || T('Author not stated', '作者未注明'))} · ${esc(p.lic)} · <a data-out href="${esc(p.page)}" target="_blank" rel="noopener">${T('file page', '文件页')} ↗</a></figcaption></figure>`).join('')}</div><p class="src">${T('Photos from the Wikipedia article on ', '照片取自维基百科条目 ')}“${esc(r.title)}”. ${T('A photo may show a different version or year.', '照片可能为其他版本或年款。')}</p>` : `<p class="muted">${NA()}</p>`}`;
  });
  if (goPhotos && navigator.onLine && 'IntersectionObserver' in window) { const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); if ($('#photos button')) goPhotos(); } }); io.observe($('#photos')); }
}

function pageBrands() {
  setTitle(T('Brands', '品牌'));
  view.innerHTML = `<div class="wrap"><h2>${T('Brands by country', '各国品牌')}</h2>${Object.keys(CO).map(k => { const bs = Object.keys(BR).filter(b => BR[b].c === k); return bs.length ? `<h3>${flagE(k)} ${esc(coName(k))}</h3><div class="grid tight">${bs.map(b => `<a class="card tile" href="#/brand/${b}"><b>${esc(brandName(b))}</b><span class="muted small">${T('since ', '始于 ')}${BR[b].f} · ${CARS.filter(c => c.b === b).length}</span></a>`).join('')}</div>` : ''; }).join('')}</div>`;
}
function pageBrand(id) {
  const b = BR[id]; if (!b) return pageMissing();
  setTitle(b.n);
  const list = CARS.filter(c => c.b === id).sort((a, z) => a.y0 - z.y0);
  view.innerHTML = `<div class="wrap"><div class="crumbs small"><a href="#/brands">${T('All brands', '全部品牌')}</a></div>
    <h2>${flagE(b.c)} ${esc(brandName(id))}</h2><p class="muted">${esc(coName(b.c))} · ${T('founded ', '创立于 ')}${b.f}</p><p class="lead">${esc(P(b.h))}</p><p class="src">${T('AI-written from general knowledge, not checked.', 'AI 依一般知识撰写，未经核实。')} <a href="${esc(wikiSearch(b.n + ' car'))}">${T('Wikipedia', '维基百科')}</a></p>
    <h3>${T('Timeline', '时间线')}</h3><ol class="timeline">${list.map(c => `<li><span class="yr">${c.y0}</span>${card(c)}</li>`).join('')}</ol></div>`;
}

function pageCompare() {
  setTitle(T('Compare', '比较'));
  const ids = cmp(), cs = ids.map(i => BY[i]);
  const chart = (key, en, zh, unit) => {
    const vals = cs.map(c => METRIC[key](c.s));
    const max = Math.max(...vals.filter(v => v), 0);
    return `<div class="card chart"><h4>${T(en, zh)}</h4>${cs.map((c, i) => `<div class="bar"><span>${esc(cname(c))}</span><div><i style="width:${vals[i] ? Math.max(3, vals[i] / max * 100) : 0}%;background:${HUES[i]}"></i></div><b>${vals[i] ? (Math.round(vals[i] * (key === 'acc' ? 100 : 1)) / (key === 'acc' ? 100 : 1)).toLocaleString('en-GB') + unit : `<span class="muted">${NA()}</span>`}</b></div>`).join('')}</div>`;
  };
  const rows = [['Brand', '品牌', c => brandName(c.b)], ['Years', '年份', years], ['Body', '车身', c => P(BODY[c.body])], ['Power source', '动力', c => P(PT[c.pt])], ['Layout', '驱动', c => P(driveName(c))], ...SPEC_ROWS.slice(0, 13).map(([k, en, zh]) => [en, zh, c => c.s?.[k] || NA()])];
  view.innerHTML = `<div class="wrap"><h2>${T('Compare up to 4 cars', '比较最多 4 辆车')}</h2>
    <div class="row">${cs.map(c => `<button type="button" data-rm="${c.id}">${esc(cname(c))} ✕</button>`).join('')}</div>
    ${ids.length < 4 ? `<input id="cq" type="search" list="carlist" placeholder="${T('Add a car: type its name', '添加车型：输入名称')}" aria-label="${T('Add a car', '添加车型')}"><datalist id="carlist">${CARS.map(c => `<option value="${esc(cname(c))}">`).join('')}</datalist><div class="row" id="sugg"></div>` : ''}
    ${cs.length ? `<div class="scroll"><table class="cmp"><thead><tr><th></th>${cs.map(c => `<th><a href="#/car/${c.id}">${silhouette(c)}${esc(cname(c))}</a></th>`).join('')}</tr></thead><tbody>${rows.map(([en, zh, f]) => `<tr><th>${T(en, zh)}</th>${cs.map(c => `<td>${esc(f(c))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <h3>${T('Charts', '图表')}</h3><p class="src">${T('Only sourced figures are drawn. Check the version and the 0–100 basis in the table (some are 0–60 mph or maker claims).', '图表仅用有出处的数据；请在表格中确认版本与加速测试口径（部分为 0–60 英里或厂方数据）。')}</p>
    ${chart('power', 'Power (PS)', '功率 (PS)', ' PS')}${chart('torque', 'Torque (Nm)', '扭矩 (Nm)', ' Nm')}${chart('acc', 'Acceleration, seconds (shorter is quicker)', '加速秒数（越短越快）', ' s')}${chart('top', 'Top speed (km/h)', '极速 (km/h)', ' km/h')}${chart('kg', 'Weight (kg, first figure given)', '车重（取第一个数值）', ' kg')}${chart('L', 'Length (mm)', '车长 (mm)', ' mm')}`
    : `<p class="muted">${T('Nothing to compare yet. Add cars here or with the Compare button on a car’s page.', '尚未添加车型。可在此添加，或在车型页按“比较”。')}</p><button type="button" id="demo">${T('Try Myvi, Axia and Saga', '示例：Myvi、Axia、Saga')}</button>`}
  </div>`;
  $$('[data-rm]').forEach(b => b.onclick = () => { toggleCmp(b.dataset.rm); pageCompare(); });
  const demo = $('#demo'); if (demo) demo.onclick = () => { store.set('cmp', ['myvi', 'axia', 'saga']); pageCompare(); };
  const cq = $('#cq');
  if (cq) cq.oninput = () => {
    const q = cq.value.trim().toLowerCase();
    const hits = q.length < 2 ? [] : CARS.filter(c => !ids.includes(c.id) && (c.n + ' ' + c.z).toLowerCase().includes(q)).slice(0, 6);
    $('#sugg').innerHTML = hits.map(c => `<button type="button" data-add="${c.id}">＋ ${esc(cname(c))}</button>`).join('');
    $$('[data-add]').forEach(b => b.onclick = () => { toggleCmp(b.dataset.add); pageCompare(); });
  };
}

function pageLearn(id) {
  const L = LESSONS.find(l => l.id === id);
  if (!L) {
    setTitle(T('How cars work', '汽车原理'));
    view.innerHTML = `<div class="wrap"><h2>${T('How cars work', '汽车原理')}</h2><div class="grid">${LESSONS.map(l => `<a class="card lesson" href="#/learn/${l.id}"><i>${l.icon}</i><b>${esc(P(l.title))}</b><span class="muted small">${esc(P(l.sub))}</span></a>`).join('')}</div></div>`;
    return;
  }
  setTitle(P(L.title));
  const i = LESSONS.indexOf(L), next = LESSONS[(i + 1) % LESSONS.length];
  view.innerHTML = `<div class="wrap"><div class="crumbs small"><a href="#/learn">${T('All lessons', '全部课程')}</a></div><h2>${L.icon} ${esc(P(L.title))}</h2>
    <canvas id="anim" class="anim" width="640" height="360" role="img" aria-label="${esc(P(L.title))}"></canvas>
    <div class="row"><button type="button" id="play">⏸ ${T('Pause', '暂停')}</button><input id="speed" type="range" min="0.2" max="2.5" step="0.1" value="1" aria-label="${T('Speed', '速度')}"></div>
    <ol class="steps">${L.steps.map(s => `<li>${esc(P(s))}</li>`).join('')}</ol>
    <p class="row">${L.car ? `<a class="btn" href="#/car/${L.car}">${T('See it in 3D: ', '看 3D：')}${esc(cname(BY[L.car]))}</a>` : ''}<a class="chip" href="#/learn/${next.id}">${T('Next: ', '下一课：')}${esc(P(next.title))}</a></p></div>`;
  runLesson(L, $('#anim'), $('#play'), $('#speed'));
}

function pageSaved() {
  setTitle(T('Saved', '收藏'));
  const m = marks().map(i => BY[i]).filter(Boolean), notes = Object.entries(store.get('notes', {})).filter(([i]) => BY[i]);
  view.innerHTML = `<div class="wrap"><h2>${T('Saved cars', '收藏的车')}</h2>${m.length ? `<div class="grid cars">${m.map(card).join('')}</div>` : `<p class="muted">${T('Press ★ Save on a car’s page to keep it here.', '在车型页按“★ 收藏”即可保存到这里。')}</p>`}
    <h2>${T('My notes', '我的笔记')}</h2>${notes.length ? notes.map(([i, n]) => `<a class="card note" href="#/car/${i}"><b>${esc(cname(BY[i]))}</b><p>${esc(n)}</p></a>`).join('') : `<p class="muted">${T('No notes yet.', '还没有笔记。')}</p>`}
    <p class="src">${T('Saved cars and notes stay in this browser on this device.', '收藏与笔记只保存在本机浏览器。')}</p></div>`;
}
function pageMissing() { view.innerHTML = `<div class="wrap"><p>${T('That page does not exist.', '页面不存在。')}</p><a class="btn" href="#/home">${T('Home', '首页')}</a></div>`; }

/* ---------- routing ---------- */
let lastHash = null;
const scrolls = {};
function route() {
  const h = location.hash || '#/home';
  if (lastHash) scrolls[lastHash] = scrollY;
  lastHash = h;
  closePop(); stopLesson(); viewerHooks = {}; document.body.classList.remove('vmax');
  if (viewer) { viewer.walk(0, 0); viewer.setSpin(false); }
  const [, page = 'home', arg = ''] = h.split('/');
  ({home: pageHome, browse: pageBrowse, car: pageCar, brands: pageBrands, brand: pageBrand, compare: pageCompare, learn: pageLearn, saved: pageSaved}[page] || pageMissing)(arg);
  const tab = {car: 'browse', brands: 'browse', brand: 'browse'}[page] || page;
  $$('#nav a').forEach(a => { const on = a.dataset.r === tab; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  scrollTo({top: page === 'car' ? 0 : scrolls[h] || 0, behavior: 'instant'});
}
function chrome() {
  document.documentElement.lang = LANG === 'zh' ? 'zh-CN' : 'en';
  $('#btnLang').textContent = LANG === 'zh' ? 'EN' : '中文';
  $('#sub').textContent = T('Discover the World’s Cars', '探索世界名车');
  const names = {home: T('Home', '首页'), browse: T('Cars', '车型'), compare: T('Compare', '比较'), learn: T('Learn', '原理'), saved: T('Saved', '收藏')};
  $$('#nav a').forEach(a => { a.querySelector('span').textContent = names[a.dataset.r]; });
}
$('#btnLang').onclick = () => { LANG = LANG === 'zh' ? 'en' : 'zh'; store.set('lang', LANG); chrome(); route(); };
$('#btnTheme').onclick = () => { const d = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = d; store.set('theme', d); };
document.documentElement.dataset.theme = store.get('theme', 'light');
addEventListener('hashchange', route);
chrome(); route();
