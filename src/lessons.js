/* ---------- "how cars work": short animated lessons drawn on a canvas ---------- */
const INK = '#1d2733', RED = '#d2452f', BLUE = '#2b6cd4', GREY = '#9aa7b4', GOLD = '#e0a22d', GREEN = '#2f9e68';
function ctxTools(x) {
  return {
    rect: (a, b, w, h, c, r = 4) => { x.fillStyle = c; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); },
    circ: (a, b, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(a, b, r, 0, Math.PI * 2); x.fill(); },
    line: (a, b, c, d, col = INK, w = 3) => { x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); },
    text: (s, a, b, size = 20, col = INK, al = 'center') => { x.fillStyle = col; x.font = `600 ${size}px system-ui,sans-serif`; x.textAlign = al; x.fillText(s, a, b); },
    gear: (a, b, r, n, ang, c) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < n * 4; i++) { const q = ang + i / (n * 4) * Math.PI * 2, rr = i % 4 < 2 ? r + 7 : r - 3; x[i ? 'lineTo' : 'moveTo'](a + Math.cos(q) * rr, b + Math.sin(q) * rr); } x.closePath(); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(a, b, r * .28, 0, Math.PI * 2); x.fill(); x.strokeStyle = INK; x.lineWidth = 3; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(ang) * r * .8, b + Math.sin(ang) * r * .8); x.stroke(); },
    wheel: (a, b, r, ang, driven) => { x.fillStyle = '#1c1d20'; x.beginPath(); x.arc(a, b, r, 0, Math.PI * 2); x.fill(); x.fillStyle = driven ? GOLD : '#c9ced4'; x.beginPath(); x.arc(a, b, r * .6, 0, Math.PI * 2); x.fill(); x.strokeStyle = INK; x.lineWidth = 3; for (let i = 0; i < 5; i++) { const q = ang + i * 1.2566; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(q) * r * .55, b + Math.sin(q) * r * .55); x.stroke(); } }
  };
}
const LESSONS = [
  {id: 'engine', icon: '🔥', car: 'civic', title: ['The four-stroke engine', '四冲程发动机'], sub: ['Intake, compression, power, exhaust', '进气、压缩、做功、排气'],
    steps: [['Intake: the piston moves down and draws in air (and fuel).', '进气：活塞下行，吸入空气（与燃料）。'], ['Compression: the piston rises and squeezes the mixture.', '压缩：活塞上行压缩混合气。'], ['Power: a spark, or in a diesel the heat of compression, ignites it and pushes the piston down.', '做功：火花塞点火（柴油机靠压缩高温自燃），推动活塞下行。'], ['Exhaust: the piston rises again and pushes the burnt gas out.', '排气：活塞再次上行排出废气。']],
    draw(k, t, T) {
      const a = (t * 2.2) % (Math.PI * 4), stroke = Math.floor(a / Math.PI), y = 90 + (1 - Math.cos(a)) / 2 * 110;
      const col = ['#cfe6ff', '#ffe6b3', stroke === 2 && a % Math.PI < .7 ? '#ff7a3d' : '#ffc08a', '#d5d8dc'][stroke];
      k.rect(230, 50, 180, 250, '#dfe4ea'); k.rect(250, 60, 140, y - 60, col); k.rect(250, y, 140, 45, GREY); const cx = 320 + Math.sin(a) * 45, cy = 310 - Math.cos(a) * 30;
      k.line(320, y + 25, cx, cy, INK, 12); k.circ(320, 310, 14, INK); k.circ(cx, cy, 11, RED);
      k.rect(258, stroke === 0 ? 52 : 40, 46, 16, BLUE); k.rect(336, stroke === 3 ? 52 : 40, 46, 16, RED); if (stroke === 2 && a % Math.PI < .7) k.text('✦', 320, 92, 40, '#fff');
      k.text(T(['1 Intake', '2 Compression', '3 Power', '4 Exhaust'][stroke], ['1 进气', '2 压缩', '3 做功', '4 排气'][stroke]), 120, 180, 24);
      k.text(T('Intake valve', '进气门'), 130, 60, 16, BLUE); k.text(T('Exhaust valve', '排气门'), 510, 60, 16, RED); k.text(T('Piston', '活塞'), 500, y + 30, 16); k.text(T('Crankshaft', '曲轴'), 500, 316, 16);
    }},
  {id: 'turbo', icon: '🌀', car: 's70', title: ['Turbocharger', '涡轮增压'], sub: ['Using exhaust to push in more air', '用废气推动更多空气'],
    steps: [['Exhaust gas leaving the engine spins a turbine.', '排出的废气带动涡轮旋转。'], ['A shaft joins it to a compressor that squeezes fresh air.', '同轴的压气机压缩新鲜空气。'], ['An intercooler cools that air so more oxygen fits in each cylinder.', '中冷器降温，使每个气缸装下更多氧气。'], ['The result is more power from a smaller engine, sometimes after a short delay called lag.', '小排量也能输出大动力，但可能有短暂“涡轮迟滞”。']],
    draw(k, t, T) {
      const s = t * 8; k.rect(250, 250, 140, 80, GREY); k.text(T('Engine', '发动机'), 320, 297, 18, '#fff');
      k.gear(190, 140, 55, 9, s, RED); k.gear(450, 140, 55, 9, s, BLUE); k.line(245, 140, 395, 140, INK, 12);
      for (let i = 0; i < 6; i++) { const q = (t * .6 + i / 6) % 1; k.circ(q < .5 ? 250 - q * 120 : 190 - (q - .5) * 240, q < .5 ? 290 - q * 300 : 140, 7, RED); k.circ(q < .5 ? 600 - q * 300 : 450 - (q - .5) * 260, q < .5 ? 140 : 140 + (q - .5) * 300, 7, BLUE); }
      k.text(T('Turbine: hot exhaust', '涡轮：热废气'), 180, 55, 18, RED); k.text(T('Compressor: fresh air', '压气机：新鲜空气'), 460, 55, 18, BLUE);
    }},
  {id: 'motor', icon: '⚡', car: 'model3', title: ['Electric motor', '电动机'], sub: ['A rotating magnetic field', '旋转磁场'],
    steps: [['Coils around the outside are switched on one after another.', '外圈线圈依次通电。'], ['That makes a magnetic field which travels in a circle.', '形成沿圆周旋转的磁场。'], ['The magnets on the rotor chase the field, so the shaft turns.', '转子上的磁铁追随磁场，带动轴旋转。'], ['Slowing down runs it backwards as a generator (regenerative braking).', '减速时反过来当发电机（动能回收）。']],
    draw(k, t, T) {
      const a = t * 2.4;
      for (let i = 0; i < 12; i++) { const q = i / 12 * Math.PI * 2, on = Math.cos(2 * (q - a)) > .5; k.circ(320 + Math.cos(q) * 130, 180 + Math.sin(q) * 130, 24, on ? GOLD : '#d3d9df'); }
      k.circ(320, 180, 92, GREY); for (let i = 0; i < 4; i++) { const q = a - .5 + i * Math.PI / 2; k.circ(320 + Math.cos(q) * 68, 180 + Math.sin(q) * 68, 19, i % 2 ? BLUE : RED); k.text(i % 2 ? 'S' : 'N', 320 + Math.cos(q) * 68, 187 + Math.sin(q) * 68, 18, '#fff'); }
      k.circ(320, 180, 16, INK); k.text(T('Stator coils', '定子线圈'), 90, 60, 18); k.text(T('Rotor', '转子'), 560, 320, 18);
    }},
  {id: 'battery', icon: '🔋', car: 'atto3', title: ['Battery and charging', '电池与充电'], sub: ['AC, DC and why fast charging slows', '交流、直流与快充降速'],
    steps: [['The pack stores energy, measured in kilowatt-hours (kWh).', '电池包以千瓦时（kWh）计电量。'], ['AC charging goes through the car’s own converter, so it is slower.', '交流慢充经车载充电机转换，较慢。'], ['DC fast charging feeds the battery directly.', '直流快充直接给电池供电。'], ['Power usually drops as the battery fills, to protect the cells.', '电量越高功率通常越低，以保护电芯。']],
    draw(k, t, T) {
      const f = (t * .08) % 1; k.rect(90, 90, 420, 150, INK, 14); k.rect(510, 140, 22, 50, INK); k.rect(100, 100, 400, 130, '#fff', 8); k.rect(100, 100, 400 * f, 130, f < .2 ? RED : f < .8 ? GREEN : GOLD, 8);
      k.text(Math.round(f * 100) + '%', 300, 178, 40); const p = f < .5 ? 1 : f < .8 ? .6 : .25; k.text(T('Charging power', '充电功率'), 150, 290, 18); k.rect(240, 272, 260 * p, 22, BLUE);
      for (let i = 0; i < 4; i++) k.text('⚡', 40 + ((t * p * 60 + i * 14) % 50), 130 + i * 30, 22, GOLD);
    }},
  {id: 'hybrid', icon: '♻️', car: 'prius', title: ['Hybrids', '混合动力'], sub: ['Petrol engine plus electric motor', '汽油机加电动机'],
    steps: [['Setting off: the motor can move the car on its own.', '起步：可由电机单独驱动。'], ['Hard acceleration: engine and motor work together.', '急加速：发动机与电机合力。'], ['Cruising: the engine drives and may charge the battery.', '巡航：发动机驱动并可给电池充电。'], ['Braking: the motor turns movement back into electricity. A plug-in hybrid can also charge from a socket.', '制动：动能回收发电；插电混动还可插电充电。']],
    draw(k, t, T) {
      const m = Math.floor(t / 3) % 4; const names = [['Setting off', '起步'], ['Accelerating', '急加速'], ['Cruising', '巡航'], ['Braking', '制动回收']];
      k.text(T(...names[m]), 320, 45, 26); k.rect(70, 100, 130, 70, m === 1 || m === 2 ? RED : GREY); k.text(T('Engine', '发动机'), 135, 142, 18, '#fff'); k.rect(70, 230, 130, 70, GREEN); k.text(T('Battery', '电池'), 135, 272, 18, '#fff'); k.circ(350, 200, 50, BLUE); k.text(T('Motor', '电机'), 350, 207, 18, '#fff'); k.wheel(540, 200, 50, t * (m === 3 ? 2 : 6), true);
      const flow = (x0, y0, x1, y1, c) => { k.line(x0, y0, x1, y1, '#d3d9df', 8); for (let i = 0; i < 4; i++) { const q = (t + i / 4) % 1; k.circ(x0 + (x1 - x0) * q, y0 + (y1 - y0) * q, 8, c); } };
      if (m === 0) { flow(200, 255, 310, 220, GREEN); flow(400, 200, 490, 200, BLUE); }
      if (m === 1) { flow(200, 140, 490, 190, RED); flow(200, 255, 310, 220, GREEN); flow(400, 210, 490, 210, BLUE); }
      if (m === 2) { flow(200, 135, 490, 195, RED); flow(310, 215, 200, 260, GOLD); }
      if (m === 3) { flow(490, 200, 400, 200, GOLD); flow(310, 220, 200, 260, GOLD); }
    }},
  {id: 'gearbox', icon: '⚙️', car: 'mx5', title: ['Gearbox', '变速箱'], sub: ['Trading speed for pulling force', '用转速换扭矩'],
    steps: [['A small gear driving a big one turns it slowly but with more force.', '小齿轮带大齿轮：转得慢、力量大。'], ['Low gears use this to get the car moving.', '低挡利用它起步。'], ['High gears let the wheels spin fast while the engine turns gently.', '高挡让车轮快转、引擎低转。'], ['A manual uses a clutch and a lever; automatics and CVTs choose for you.', '手动挡靠离合与换挡杆；自动挡与 CVT 代为选择。']],
    draw(k, t, T) {
      const g = Math.floor(t / 4) % 3, r2 = [105, 75, 50][g], r1 = 165 - r2, s = t * 3;
      k.gear(200, 190, r1, Math.round(r1 / 6), s, GOLD); k.gear(200 + r1 + r2 + 8, 190, r2, Math.round(r2 / 6), -s * r1 / r2, GREY);
      k.text(T(['1st gear', '3rd gear', '5th gear'][g], ['1 挡', '3 挡', '5 挡'][g]), 320, 45, 26); k.text(T('From engine', '来自发动机'), 150, 340, 18); k.text(T('To wheels: ', '到车轮：') + '×' + (r1 / r2).toFixed(1) + T(' speed', ' 转速'), 470, 340, 18);
    }},
  {id: 'brakes', icon: '🛑', car: 'p911', title: ['Brakes and ABS', '刹车与 ABS'], sub: ['Friction, and keeping the wheels turning', '摩擦与防抱死'],
    steps: [['The pedal pushes fluid to the callipers.', '踏板把刹车油推向卡钳。'], ['Pads squeeze the disc and friction slows the wheel.', '刹车片夹紧刹车盘，摩擦减速。'], ['A locked, skidding wheel cannot steer.', '车轮抱死打滑就无法转向。'], ['ABS releases and re-applies the brake many times a second so you can still steer.', 'ABS 每秒多次松紧刹车，使车仍可转向。']],
    draw(k, t, T) {
      const on = (t % 5) > 2, pulse = on && Math.sin(t * 22) > 0; k.circ(300, 180, 130, '#1c1d20'); k.circ(300, 180, 100, GREY);
      const ang = on ? (t % 5) * 1.2 : t * 6; for (let i = 0; i < 8; i++) { const q = ang + i * .785; k.circ(300 + Math.cos(q) * 62, 180 + Math.sin(q) * 62, 10, '#59616a'); } k.circ(300, 180, 25, INK);
      k.rect(385 - (pulse ? 14 : 0), 130, 26, 100, RED); k.rect(150 + (pulse ? 14 : 0) + 30, 150, 12, 60, on ? RED : GREY);
      k.text(on ? T('Braking: ABS pulsing', '制动中：ABS 点刹') : T('Rolling', '滚动中'), 320, 345, 22, on ? RED : GREEN); k.text(T('Calliper', '卡钳'), 500, 185, 18); k.text(T('Disc', '刹车盘'), 120, 80, 18);
    }},
  {id: 'suspension', icon: '🌊', car: 'ds', title: ['Suspension', '悬挂'], sub: ['Springs and dampers', '弹簧与减震器'],
    steps: [['A spring lets the wheel move up over a bump.', '弹簧让车轮越过颠簸时向上移动。'], ['A damper (shock absorber) calms the bouncing.', '减震器抑制上下弹跳。'], ['The goal is to keep every tyre touching the road.', '目标是让每条轮胎贴地。'], ['Some cars use air or fluid to set the ride height.', '部分车型用空气或液压调节车高。']],
    draw(k, t, T) {
      const bump = x => { const p = ((x + t * 160) % 420); return p < 80 ? Math.sin(p / 80 * Math.PI) * 45 : 0; };
      for (let x = 0; x < 640; x += 8) k.line(x, 320 - bump(x), x + 8, 320 - bump(x + 8), INK, 5);
      const wy = 270 - bump(320), by = 110 - bump(260) * .12; k.rect(200, by - 40, 240, 50, BLUE, 16); k.wheel(320, wy, 48, t * 3);
      const n = 9, h = wy - by - 10; for (let i = 0; i < n; i++) k.line(280 + (i % 2 ? 26 : -26), by + 10 + h * i / n, 280 + (i % 2 ? -26 : 26), by + 10 + h * (i + 1) / n, GOLD, 6);
      k.rect(345, by + 10, 22, h * .55, GREY); k.line(356, by + 10 + h * .5, 356, wy, INK, 8); k.text(T('Spring', '弹簧'), 180, 190, 18); k.text(T('Damper', '减震器'), 440, 190, 18);
    }},
  {id: 'drive', icon: '🛞', car: 'skyliner32', title: ['Front, rear and four-wheel drive', '前驱、后驱与四驱'], sub: ['Which wheels do the pushing', '哪些车轮出力'],
    steps: [['Front-wheel drive packs everything up front and saves cabin space.', '前驱：动力总成集中车头，节省空间。'], ['Rear-wheel drive splits steering and pushing between the two ends.', '后驱：前轮转向、后轮驱动，分工明确。'], ['Four-wheel drive sends power to all four for grip on wet or loose ground.', '四驱：四轮出力，湿滑与非铺装路面抓地更好。'], ['Gold wheels in the drawing are the driven ones.', '图中金色车轮为驱动轮。']],
    draw(k, t, T) {
      const m = Math.floor(t / 3) % 3, f = m !== 1, r = m !== 0; k.rect(170, 110, 300, 140, '#dbe6f2', 40);
      for (const [x, y, d] of [[215, 90, r], [215, 270, r], [425, 90, f], [425, 270, f]]) { k.rect(x - 38, y - 18, 76, 36, d ? GOLD : '#3a3d42', 10); if (d) for (let i = 0; i < 3; i++) k.rect(x - 30 + ((t * 60 + i * 22) % 60), y - 16, 6, 32, '#b57d12', 2); }
      k.rect(m === 1 ? 410 : 395, 150, 60, 60, RED); if (r) k.line(400, 180, 215, 180, INK, 8); if (r) k.line(215, 100, 215, 260, INK, 8); if (f) k.line(425, 100, 425, 260, INK, 8);
      k.text(T(['Front-wheel drive', 'Rear-wheel drive', 'Four-wheel drive'][m], ['前轮驱动', '后轮驱动', '四轮驱动'][m]), 320, 45, 26); k.text(T('Front →', '车头 →'), 540, 185, 18);
    }},
  {id: 'aero', icon: '💨', car: 'eqs', title: ['Aerodynamics', '空气动力学'], sub: ['Drag and downforce', '风阻与下压力'],
    steps: [['Air pushing against the car is called drag, and it grows quickly with speed.', '空气阻力随车速迅速增大。'], ['Smooth shapes let air slide past, saving fuel or range.', '流线造型让气流顺畅，省油增续航。'], ['Wings and floors on fast cars press them down for grip.', '尾翼与底盘设计产生下压力增加抓地。'], ['More downforce usually means more drag.', '下压力越大，阻力通常也越大。']],
    draw(k, t, T) {
      const boxy = Math.floor(t / 5) % 2; const top = x => { if (x < 180 || x > 470) return 0; return boxy ? 130 : 120 * Math.sin(Math.PI * Math.pow((x - 180) / 290, .8)); };
      for (let x = 180; x < 470; x += 4) k.rect(x, 280 - top(x), 5, top(x), boxy ? '#8a96a3' : BLUE, 0); k.wheel(230, 285, 30, t * 6); k.wheel(420, 285, 30, t * 6);
      for (let row = 0; row < 5; row++) for (let i = 0; i < 9; i++) { const x = 640 - ((t * 130 + i * 76 + row * 17) % 680), base = 110 + row * 36; const y = Math.min(base, 268 - top(x)) + (boxy && x < 180 && x > 60 ? Math.sin(x / 9 + t * 9) * 16 : 0); k.circ(x, y, 4, '#7fb7e6'); }
      k.text(boxy ? T('Boxy: messy wake, more drag', '方盒：尾流紊乱、阻力大') : T('Streamlined: less drag', '流线：阻力小'), 320, 45, 22);
    }},
  {id: 'safety', icon: '🛡️', car: 'xc90', title: ['Crash safety', '碰撞安全'], sub: ['Crumple zones, belts and airbags', '吸能区、安全带与气囊'],
    steps: [['Crumple zones fold to spread the stop over a longer time.', '吸能区溃缩，延长减速时间。'], ['A strong cabin keeps space around the people.', '高强度座舱保住生存空间。'], ['Belts hold the body; airbags cushion the head and chest.', '安全带固定身体，气囊缓冲头胸。'], ['Electronic aids such as stability control and automatic braking help avoid the crash.', '车身稳定与自动刹车等帮助避免事故。']],
    draw(k, t, T) {
      const p = (t % 4) / 4, x = Math.min(p * 2.4, 1) * 250, hit = p * 2.4 > 1, c = hit ? Math.min(1, (p * 2.4 - 1) * 4) : 0;
      k.rect(520, 80, 40, 240, '#6b7280', 0); k.rect(40 + x, 180, 150, 90, BLUE, 16); k.rect(190 + x, 210, 80 - c * 45, 60, c ? GOLD : BLUE, 6); k.wheel(80 + x, 275, 28, x / 28); k.wheel(225 + x - c * 30, 275, 28, x / 28);
      k.circ(120 + x + c * 25, 200, 16, '#f2c29a'); if (c) k.circ(158 + x, 205, 8 + c * 20, '#ffffff');
      k.text(c ? T('Front crumples, cabin stays', '车头溃缩、座舱完好') : T('Before impact', '碰撞之前'), 300, 50, 24);
    }}
];
let lessonRaf = 0;
function stopLesson() { cancelAnimationFrame(lessonRaf); lessonRaf = 0; }
function runLesson(L, canvas, play, speed) {
  stopLesson();
  const x = canvas.getContext('2d'), k = ctxTools(x); let t = .01, last = performance.now(), on = true;
  const frame = now => {
    lessonRaf = requestAnimationFrame(frame);
    const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now; if (on) t += dt * +speed.value;
    x.clearRect(0, 0, 640, 360); L.draw(k, t, T);
  };
  play.onclick = () => { on = !on; play.textContent = on ? '⏸ ' + T('Pause', '暂停') : '▶ ' + T('Play', '播放'); };
  lessonRaf = requestAnimationFrame(frame);
}
