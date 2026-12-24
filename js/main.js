// 交互：拖动、点按、双击、长按、摇晃、双指，外加隔空手势和底部控制条
{
const T = THREE, { U, cam, rnd: R, clamp } = X, $ = id => document.getElementById(id), stage = $('stage');
const store = { get(k) { try { return localStorage.getItem('xmas.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('xmas.' + k, v); } catch {} } };
const right = new T.Vector3(), upv = new T.Vector3(), fwd = new T.Vector3(), tgt = new T.Vector3(0, 3.02, 0), v3 = new T.Vector3();

// ---------- 镜头 ----------
let yaw = 0, yawV = 0, pitch = -.045, pitchT = -.045, zoom = 1, zoomT = 1, dist = 15, idle = 0, px = 0, py = 0, ox = 0, oy = 0;
const swayV = new T.Vector2(); let windX = 0, frost = .8, snowT = .5, snowK = X.calm ? 0 : .5, pulse = 0, storm = 0;
const fit = () => { const a = X.aspect, t = Math.tan(16 / 57.3), h = X.mode === 'tree' ? 4.7 : 4.5, w = X.mode === 'heart' ? 3.35 : X.mode === 'galaxy' ? 3.7 : 2.62; return Math.max(h / t, w / (t * a)); };
const moveCam = dt => {
  idle += dt; if (X.mode === 'heart' && !drag) { const n = Math.round(yaw / 6.28318) * 6.28318 + (X.calm ? 0 : Math.sin(U.uTime.value * .35) * .16); yawV += (n - yaw) * dt * 5; yawV *= Math.exp(-dt * 2.4); }
  else if (!drag) { yawV *= Math.exp(-dt * 1.5); if (!X.calm && idle > 2.5) yawV += (.05 - yawV) * dt * .6; }
  if (!drag) yaw += yawV * dt;
  const e = r => 1 - Math.exp(-dt * r); zoom += (zoomT - zoom) * e(6); pitch += ((X.mode === 'galaxy' ? pitchT + .05 : pitchT) - pitch) * e(4); dist += (fit() * zoom - dist) * e(2.6);
  ox += (px - ox) * e(2); oy += (py - oy) * e(2);
  const y = yaw + ox * .05, p = clamp(pitch - oy * .03, -.12, .7); tgt.y = 3.02 + (1 - Math.min(1, zoom)) * .5 + (X.mode === 'tree' ? 0 : .12);
  cam.position.set(Math.sin(y) * Math.cos(p) * dist, tgt.y + Math.sin(p) * dist, Math.cos(y) * Math.cos(p) * dist); cam.position.y = Math.max(.6, cam.position.y); cam.lookAt(tgt);
  const lift = Math.round((dock.offsetHeight + 16) * .55); cam.setViewOffset(innerWidth, innerHeight, 0, lift, innerWidth, innerHeight); cam.updateMatrixWorld();
  U.uCam.value.set(Math.sin(y), Math.cos(y)); X.hideLamps(Math.sin(y), Math.cos(y)); right.set(1, 0, 0).applyQuaternion(cam.quaternion); upv.set(0, 1, 0).applyQuaternion(cam.quaternion); fwd.set(0, 0, -1).applyQuaternion(cam.quaternion); U.uFocus.value.copy(cam.position).addScaledVector(fwd, 11); U.uFocus.value.y = 0;
};
const ray = new T.Raycaster(), nd = new T.Vector2(), plane = new T.Plane();
const aim = (x, y) => { nd.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(nd, cam); return ray; };
const worldAt = (x, y, out = new T.Vector3(), front = 2.4) => { plane.setFromNormalAndCoplanarPoint(v3.copy(fwd).negate(), out.copy(tgt).addScaledVector(fwd, -front)); return aim(x, y).ray.intersectPlane(plane, out) || out; };
const toScreen = p => { v3.copy(p).project(cam); return [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight, v3.z]; };

// ---------- 效果 ----------
const ROSE = [2.6, .62, 1.0], GOLD = [2.9, 1.55, .60], PEARL = [2.0, 1.6, 1.8];
const sparkle = (p, n, sp, c = GOLD, size = .13) => { for (let i = 0; i < n; i++) { const a = R() * 6.283, b = Math.acos(2 * R() - 1), s = sp * (.35 + R()); X.emit(p.x, p.y, p.z, Math.sin(b) * Math.cos(a) * s, Math.cos(b) * s + .5, Math.sin(b) * Math.sin(a) * s, ...c, size * (.6 + R() * .7), .8 + R() * .9, 1.1, 2.2); } };
const heartBurst = (p, pw) => {
  X.flash.value = Math.max(X.flash.value, .10 * pw); X.sound.boom(); const N = Math.round((X.small ? 130 : 210) * (.6 + pw * .5));
  for (let k = 0; k < 2; k++) for (let i = 0; i < N; i++) { const a = i / N * 6.283, s = Math.sin(a), hx = 16 * s * s * s, hy = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a) + 2, m = (k ? .20 : .33) * pw * (1 + (R() - .5) * .07), c = k ? GOLD : R() < .25 ? PEARL : ROSE;
    X.emit(p.x, p.y, p.z, (right.x * hx + upv.x * hy) * m + (R() - .5) * .3, upv.y * hy * m + .35, (right.z * hx + upv.z * hy) * m + (R() - .5) * .3, ...c, .16 * (.7 + R() * .6), 1.7 + R() * 1.3, .42, 2.1); }
};
const meteors = []; const meteor = (n = 1) => { for (let i = 0; i < n; i++) meteors.push({ wait: i * .22 + R() * .15, x: 4 + R() * 9, y: 5.2 + R() * 2.5, l: 1, sp: 12 + R() * 6, z: 5 + R() * 5 }); };
const meteorTick = dt => { for (let i = meteors.length - 1; i >= 0; i--) { const m = meteors[i]; if ((m.wait -= dt) > 0) continue; const st = Math.max(4, Math.ceil(m.sp * dt / .06)); for (let k = 0; k < st; k++) { const d = m.sp * dt / st; m.x -= d * .88; m.y -= d * .42; X.emit(tgt.x + right.x * m.x + fwd.x * m.z, tgt.y + m.y, tgt.z + right.z * m.x + fwd.z * m.z, 0, 0, 0, 2.6, 1.9, 2.1, .12, .55 + R() * .5, 0, 1); } if ((m.l -= dt * .85) < 0) { sparkle(v3.set(tgt.x + right.x * m.x + fwd.x * m.z, tgt.y + m.y, tgt.z + right.z * m.x + fwd.z * m.z).clone(), 10, 1, PEARL, .1); meteors.splice(i, 1); } } };
let shakeCool = 0;
const shake = () => {
  if (shakeCool > 0) return; shakeCool = 1.4; did('shake'); X.sound.jingle(); swayV.addScaledVector(new T.Vector2(right.x, right.z), 3.2); frost = .02; storm = 1;
  if (X.mode === 'tree') for (let i = 0; i < 620; i++) { const p = X.tips[Math.floor(R() * X.tips.length)]; X.emit(p.x, p.y, p.z, (R() - .5) * 1.6, R() * .6, (R() - .5) * 1.6, .95, .82, 1.15, .06 + R() * .07, 1.8 + R() * 1.6, 2.6, 1.3); }
  for (const o of X.orn) { o.vx += (R() - .5) * 9; o.vz += (R() - .5) * 9; }
};
const setMode = (m, how) => {
  if (m === X.mode) return; X.setForm(m); pulse = 1; U.uPulse.value.set(3, 0, 1); [76, 79, 84].forEach((n, i) => setTimeout(() => X.sound.chime(n + (m === 'tree' ? 0 : m === 'heart' ? 5 : 7)), i * 90));
  document.querySelectorAll('#modes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m)); document.body.dataset.mode = m; if (how) did('scatter'); keep();
};
const ring = o => { o.f = 1; o.vx += (R() - .5) * 11; o.vz += (R() < .5 ? -1 : 1) * (5 + R() * 5); sparkle(o.now, 26, 1.1, [2.8, 1.5, .8], .10); X.sound.bell(); did('bell'); };
const WORDS = ['愿你被人惦记，也有人可惦记。', '今夜的雪，替我先抱抱你。', '有你在的地方，就是壁炉边。', '明年的第一场雪，也一起看吧。', '好运折好了，放在你外套口袋里。', '愿你醒来时，枕边正是想要的那份礼物。', '路上再冷，也有一盏灯给你留着。', '这一年辛苦了，今晚只管快乐。']; let word = Math.floor(R() * 8);
const openGift = g => { g.open = 2.6; sparkle(v3.copy(g.g.position).setY(g.h + .2).clone(), 60, 1.7, R() < .5 ? ROSE : GOLD); X.sound.jingle(); X.toast(WORDS[word++ % WORDS.length]); did('gift'); };
const pickOrn = (x, y, pad = 14) => { let best = null, bd = 1e9; for (const o of X.orn) { if (X.mode === 'tree' && (o.now.x * fwd.x + o.now.z * fwd.z) > -.12) continue; const [a, b, z] = toScreen(o.now); if (z > 1) continue; const r = o.size * innerHeight / (2 * Math.tan(16 / 57.3) * dist) + pad, d = Math.hypot(a - x, b - y); if (d < r && d < bd) { bd = d; best = o; } } return best; };
const tap = (x, y) => {
  aim(x, y); let hit = null, near = 1e9; // 取离镜头最近的那个物体
  const test = (obj, run) => { const h = ray.intersectObject(obj, true)[0]; if (h && h.distance < near) { near = h.distance; hit = run; } };
  for (const g of X.gifts) test(g.g, () => openGift(g));
  test(X.snowmen, () => { hop = 1; X.sound.jingle(); sparkle(v3.copy(X.snowmen.position).setY(1.5).clone(), 24, 1, PEARL); });
  for (const c of X.train) test(c.g, () => { X.trainV = .7; X.sound.whistle(); });
  if (hit) { const o = pickOrn(x, y, 0); return o && o.now.distanceTo(cam.position) < near ? ring(o) : hit(); }
  const o = pickOrn(x, y); if (o) return ring(o);
  const p = worldAt(x, y, new T.Vector3(), .8); if (Math.abs(p.clone().sub(tgt).dot(right)) < 2.6 && p.y < 6.6) { U.uPulse.value.set(p.y, 0, 1); pulse = 1; sparkle(p, 12, .8); X.sound.chime(72 + [0, 4, 7, 12][Math.floor(clamp(p.y / 6.6, 0, .99) * 4)]); } else { meteor(1); X.sound.chime(91); }
};
let hop = 0;

// ---------- 触屏与鼠标 ----------
const pts = new Map(); let drag = false, hold = null, charge = 0, moved = 0, t0 = 0, last = null, turns = [], dir = 0, pinch = 0, holdTimer;
const endHold = fire => { clearTimeout(holdTimer); if (hold && fire) { heartBurst(worldAt(hold.x, hold.y), .55 + Math.min(1, charge) * .75); did('hold'); } hold = null; charge = 0; };
stage.addEventListener('pointerdown', e => {
  stage.setPointerCapture?.(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); idle = 0;
  if (pts.size === 1) { moved = 0; t0 = performance.now(); drag = true; yawV = 0; turns = []; dir = 0; const h = { x: e.clientX, y: e.clientY }; holdTimer = setTimeout(() => { hold = h; charge = 0; }, 380); }
  else { endHold(false); moved = 99; const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); }
});
stage.addEventListener('pointermove', e => {
  px = e.clientX / innerWidth * 2 - 1; py = e.clientY / innerHeight * 2 - 1; const p = pts.get(e.pointerId);
  if (!p) { if (e.pointerType === 'mouse') { const o = pickOrn(e.clientX, e.clientY, 4); stage.style.cursor = o ? 'pointer' : 'grab'; if (o && !o.hov) { o.vz += clamp(e.movementX * .5, -5, 5); o.f = Math.max(o.f, .16); o.hov = 1; setTimeout(() => o.hov = 0, 400); } if (R() < .35 && !X.calm) { const w = worldAt(e.clientX, e.clientY, new T.Vector3(), 3); X.emit(w.x, w.y, w.z, 0, -.1, 0, 1.6, .9, .5, .06, .8, .3, 1); } } return; }
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; idle = 0;
  if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) zoomT = clamp(zoomT * pinch / d, .42, 1.35); pinch = d; did('zoom'); return; }
  moved += Math.abs(dx) + Math.abs(dy); if (moved > 10 && !hold) clearTimeout(holdTimer); if (hold) { hold.x = p.x; hold.y = p.y; return; }
  if (moved < 8) return; const k = 5.2 / Math.max(420, innerWidth); yaw -= dx * k; yawV = X.mix(yawV, -dx * k * 60, .35); pitchT = clamp(pitchT + dy * .0024, -.10, .55); windX += dx * .0022;
  swayV.x += right.x * dx * .010; swayV.y += right.z * dx * .010; for (let i = 0; i < 5; i++) { const o = X.orn[Math.floor(R() * X.orn.length)]; o.vz += clamp(dx * .06, -2, 2); }
  if (moved > 60) did('spin'); const s = Math.sign(dx), now = performance.now(); if (Math.abs(dx) > 3 && s !== dir) { dir = s; turns = turns.filter(t => now - t < 1000); turns.push(now); if (turns.length >= 5) { turns = []; shake(); } }
});
let lastTap = 0, tapAt = [0, 0];
const up = e => {
  const p = pts.get(e.pointerId); if (!p) return; pts.delete(e.pointerId); if (pts.size) { pinch = 0; return; } drag = false; const wasHold = !!hold; endHold(e.type === 'pointerup'); stage.style.cursor = 'grab';
  if (e.type !== 'pointerup' || wasHold || moved > 8 || performance.now() - t0 > 420) return;
  const now = performance.now(); if (now - lastTap < 330 && Math.hypot(p.x - tapAt[0], p.y - tapAt[1]) < 44) { lastTap = 0; setMode(X.mode === 'tree' ? 'galaxy' : 'tree', 1); return; }
  lastTap = now; tapAt = [p.x, p.y]; tap(p.x, p.y);
};
stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up); stage.addEventListener('contextmenu', e => e.preventDefault());
stage.addEventListener('wheel', e => { e.preventDefault(); zoomT = clamp(zoomT * Math.exp(clamp(e.deltaY, -80, 80) * .0014), .42, 1.35); idle = 0; did('zoom'); }, { passive: false });
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key;
  if (k === 'ArrowLeft' || k === 'ArrowRight') { if (e.target.type === 'range') return; yawV += k === 'ArrowLeft' ? -.7 : .7; idle = 0; } else if (k === '1') setMode('tree'); else if (k === '2') setMode('galaxy'); else if (k === '3') setMode('heart');
  else if (k === ' ' && !/^(BUTTON|INPUT)$/.test(e.target.tagName)) { e.preventDefault(); heartBurst(worldAt(innerWidth * (.3 + R() * .4), innerHeight * (.2 + R() * .2)), 1); }
});

// ---------- 隔空手势接到同一套动作上 ----------
let wand = null; X.act = { mode: m => setMode(m, 1), meteors: () => { meteor(9); X.callSleigh(); X.sound.chime(91); }, shake, spin: (d, v) => { yaw += d * .5; yawV = X.mix(yawV, d * 14, .3); windX += d * .3; idle = 0; for (let i = 0; i < 3; i++) X.orn[Math.floor(R() * X.orn.length)].vz += clamp(v, -2, 2); }, wand: (x, y) => { wand ||= { x: x * innerWidth, y: y * innerHeight, hit: null }; wand.tx = x * innerWidth; wand.ty = y * innerHeight; }, wandOff: () => { wand = null; } };
X.onHands = on => { $('hand').setAttribute('aria-pressed', on); tellHint(); };

// ---------- 提示 ----------
const touch = matchMedia('(pointer: coarse)').matches; const HINT = [['spin', '左右拖一拖，树会转起来'], ['bell', '点树上的彩球，一颗一颗能奏出《平安夜》'], ['scatter', touch ? '双击，让整棵树散成星河；再双击就聚回来' : '双击画面，让整棵树散成星河；再双击就聚回来'], ['hold', '长按夜空，松手放一束心形烟花'], ['shake', '快速来回晃，抖落满树的雪'], ['gift', '树下的礼物可以拆，每盒都有一句话'], ['zoom', touch ? '两指张开，凑近看看松针' : '滚动滚轮，凑近看看松针']];
let doneSet = new Set((store.get('done') || '').split(',').filter(Boolean)), hintT, toastT;
const tellHint = () => { const h = HINT.find(h => !doneSet.has(h[0])), on = $('hand').getAttribute('aria-pressed') === 'true'; $('hint').textContent = on ? '张开手掌散成星河，握拳聚成树，比心变成爱心' : h ? h[1] : ''; };
const did = k => { if (doneSet.has(k)) return; doneSet.add(k); store.set('done', [...doneSet].join()); clearTimeout(hintT); hintT = setTimeout(tellHint, 1600); };
X.toast = s => { $('toast').textContent = s; $('say').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('say').classList.remove('on'), 2600 + s.length * 110); };

// ---------- 控制条 ----------
let msg = '圣诞快乐'; const setMsg = (s, save) => { msg = s; $('word').textContent = s; $('word').style.setProperty('--n', Math.max(4, [...s].length)); X.writeText(s); if (save) { store.set('msg', s); keep(); } };
document.querySelectorAll('#modes button').forEach(b => b.onclick = () => setMode(b.dataset.m, 1));
$('snow').oninput = e => { snowK = e.target.value / 100; store.set('snow', e.target.value); }; $('music').onclick = e => e.currentTarget.setAttribute('aria-pressed', X.sound.toggle()); $('hand').onclick = () => X.startHands(); $('camoff').onclick = () => X.stopHands();
const write = $('write'), help = $('help'), field = $('msg'); $('pen').onclick = $('word').onclick = () => { field.value = msg; write.showModal(); field.select(); }; $('how').onclick = () => help.showModal();
for (const d of [write, help]) d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
$('writeform').addEventListener('submit', e => { e.preventDefault(); const s = field.value.trim(); write.close(); if (!s) return; if (X.mode === 'heart') { setMode('galaxy'); setTimeout(() => { setMsg(s, 1); setMode('heart'); }, 900); } else { setMsg(s, 1); setMode('heart'); } });
const full = $('full'); if (!document.fullscreenEnabled) full.hidden = true; full.onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { full.hidden = true; });
document.addEventListener('fullscreenchange', () => full.setAttribute('aria-pressed', !!document.fullscreenElement));
document.querySelectorAll('[data-hand]').forEach(n => n.innerHTML = X.handIcon(n.dataset.hand));
const noCam = () => { $('hand').hidden = true; $('camnote').textContent = '当前这个应用不开放摄像头。想玩隔空手势，请用电脑或手机浏览器打开这一页。'; };
if (!navigator.mediaDevices?.getUserMedia) noCam(); else (async () => { try { const p = await window.claude?.use?.('permissions'); if (p && await p.state('camera') === 'unavailable') noCam(); } catch {} })();
{ // 落款：离圣诞还有几天
  const d = new Date(), y = d.getFullYear(), m = d.getMonth(), n = d.getDate(), k = Math.ceil((new Date(m === 11 && n > 25 ? y + 1 : y, 11, 25) - new Date(y, m, n)) / 864e5); $('day').textContent = k === 1 ? '今晚是平安夜' : k === 0 ? '今天是圣诞节' : k <= 31 ? `离圣诞还有 ${k} 天` : '雪还会再下的';
}
const keep = () => window.claude?.hot?.snapshot?.(() => ({ mode: X.mode, msg, snow: snowK, draft: write.open ? field.value : null }));
const back = d => { const s = +(d.snow != null ? d.snow * 100 : store.get('snow') ?? (X.calm ? 0 : 50)); snowK = snowT = s / 100; $('snow').value = s; setMsg(d.msg || store.get('msg') || msg); X.snapText(); if (d.mode && d.mode !== 'tree') setMode(d.mode); if (d.draft != null) { field.value = d.draft; write.showModal(); } keep(); };

// ---------- 主循环 ----------
const dock = $('dock'); let lastT = 0, fog = 0;
const frame = now => {
  requestAnimationFrame(frame); if (document.hidden) { lastT = now; return; } const raw = (now - lastT) / 1000; lastT = now; X.step(clamp(raw, .001, .05)); X.adapt(raw);
};
X.step = dt => {
  const t = U.uTime.value += dt; moveCam(dt);
  if (U.uOn.value < 1) U.uOn.value = Math.min(1, U.uOn.value + dt / 2.6);
  storm *= Math.exp(-dt * .5); snowT += (clamp(snowK + storm * .3, 0, 1) - snowT) * (1 - Math.exp(-dt * 2)); U.uSnow.value = snowT; U.uFall.value += dt * (.55 + snowT * .75); windX *= Math.exp(-dt * .9); U.uWind.value.x += (right.x * windX * 2.2 + .10) * dt; U.uWind.value.y += right.z * windX * 2.2 * dt;
  frost += ((.30 + snowK * .75) - frost) * dt * (.05 + snowK * .10); U.uFrost.value = clamp(frost, 0, 1);
  const s = U.uSway.value; swayV.x += (-s.x * 46 - swayV.x * 2.6) * dt; swayV.y += (-s.y * 46 - swayV.y * 2.6) * dt; s.x += swayV.x * dt; s.y += swayV.y * dt;
  if (pulse > 0) { pulse -= dt * .75; U.uPulse.value.y += dt * 4.4; U.uPulse.value.z = Math.max(0, pulse); }
  shakeCool -= dt; X.flash.value *= Math.exp(-dt * 4);
  if (hold) { charge = Math.min(1, charge + dt / 1.1); const p = worldAt(hold.x, hold.y); for (let i = 0; i < 5; i++) { const a = R() * 6.283, r = .5 + R() * .9, x = Math.cos(a) * r, y = Math.sin(a) * r, k = 2.6; X.emit(p.x + right.x * x + upv.x * y, p.y + upv.y * y, p.z + right.z * x + upv.z * y, -right.x * x * k, -upv.y * y * k, -right.z * x * k, ...(i % 2 ? ROSE : GOLD), .07 + charge * .07, .42, 0, .6); } X.emit(p.x, p.y, p.z, 0, 0, 0, 2.6, 1.2, 1.2, .3 + charge * .5, .09); }
  if (wand) { const a = 1 - Math.exp(-dt * 14); wand.x += (wand.tx - wand.x) * a; wand.y += (wand.ty - wand.y) * a; const p = worldAt(wand.x, wand.y); for (let i = 0; i < 4; i++) X.emit(p.x + (R() - .5) * .1, p.y + (R() - .5) * .1, p.z, (R() - .5) * .4, (R() - .5) * .4, 0, ...(R() < .5 ? GOLD : ROSE), .10 + R() * .08, .8 + R() * .8, .5, 1); const o = pickOrn(wand.x, wand.y, 6); if (o && o !== wand.hit) { ring(o); } wand.hit = o; }
  if (hop > 0) { hop = Math.max(0, hop - dt * .7); const k = q => Math.max(0, Math.sin(q * 9.4)) * .34 * q; X.snowA.position.y = k(hop); X.snowB.position.y = k(Math.max(0, hop - .06)); }
  if (!X.calm && R() < dt * .05) meteor(1);
  if (!X.calm) { const e = X.train[0].g; if (R() < dt * 9) { const a = e.rotation.y; X.emit(e.position.x + Math.cos(a) * .27, .78, e.position.z - Math.sin(a) * .27, (R() - .5) * .1, .5, (R() - .5) * .1, .30, .24, .32, .24, 1.7, -.05, .7); } }
  meteorTick(dt); X.sceneTick(dt, t); X.treeTick(dt, t); X.poolTick(dt); X.render();
};
X.debug = { setMode, heartBurst, shake, meteor, worldAt, toScreen, openGift, view: (y, p, z) => { yaw = y; pitchT = pitch = p ?? pitch; zoomT = zoom = z ?? zoom; dist = fit() * zoom; yawV = 0; }, get yaw() { return yaw; } };

X.resize(); dist = fit() * 1.12; addEventListener('resize', X.resize); U.uOn.value = X.calm ? 1 : .34; tellHint(); X.moveTrain(0);
const hot = window.claude?.hot; hot?.ready ? hot.ready(d => back(d || {})) : back(hot?.data || {});
document.fonts?.load('60px "Ma Shan Zheng"', msg).then(() => X.writeText(msg)).catch(() => {});
stage.addEventListener('webglcontextlost', e => { e.preventDefault(); X.toast('画面中断了，刷新一下就会回来。'); });
document.body.classList.add('up'); requestAnimationFrame(t => { lastT = t; frame(t); });
}
