// 隔空手势：摄像头 → 21 个手部关键点 → 手势
{
  const LINK = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 10, 11, 12], [9, 13, 14, 15, 16], [13, 17, 18, 19, 20], [0, 17]];
  const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  // 输入已按画面宽高比校正
  const read = X.readHand = h => {
    const s = D(h[0], h[9]) || 1e-3, ext = i => D(h[i], h[0]) > D(h[i - 2], h[0]) * 1.12, up = [8, 12, 16, 20].map(ext), pinch = D(h[4], h[8]) / s, reach = D(h[8], h[0]) / s;
    if (!up[1] && !up[2] && !up[3] && pinch < .42 && reach > 1.18) return 'heart';
    if (up.every(Boolean)) return pinch > .45 ? 'open' : '';
    if (up[0] && up[1] && !up[2] && !up[3]) return D(h[8], h[12]) / s > .22 ? 'vee' : '';
    if (up[0] && !up[1] && !up[2] && !up[3]) return 'point';
    if (!up.some(Boolean)) return 'fist';
    return '';
  };
  X.readHands = hs => {
    if (hs.length === 2) { const [a, b] = hs, s = (D(a[0], a[9]) + D(b[0], b[9])) / 2; if (D(a[8], b[8]) < s * .62 && D(a[4], b[4]) < s * .62 && (a[4][1] + b[4][1]) / 2 > (a[8][1] + b[8][1]) / 2 + s * .12) return 'heart'; }
    return hs[0] ? read(hs[0]) : '';
  };
  // 说明里的手势图：用同一套关键点画成星座
  const POSE = { open: [1, 1, 1, 1, 1], fist: [0, 0, 0, 0, 0], vee: [0, 1, 1, 0, 0], point: [0, 1, 0, 0, 0], heart: 'h' };
  X.handIcon = name => {
    const pose = POSE[name], P = [[0, 0]], base = [-.95, -.36, -.05, .22, .50], len = [.62, .92, 1, .92, .74];
    base.forEach((a, f) => {
      const on = pose === 'h' ? 0 : pose[f], dir = (r, q) => [Math.sin(q) * r, -Math.cos(q) * r];
      if (f === 0) { P.push(dir(.20, -.8), on ? dir(.46, -.95) : dir(.44, -.72), on ? dir(.66, -.98) : dir(.60, -.40), on ? dir(.86, -.98) : dir(.62, -.02)); return; }
      const m = dir(.60 * (.94 + len[f] * .06), a * .72); P.push(m);
      const tip = r => [m[0] + Math.sin(a) * r * len[f], m[1] - Math.cos(a) * r * len[f]];
      if (on) P.push(tip(.30), tip(.50), tip(.68)); else P.push(tip(.20), [m[0] + .05, m[1] + .02], [m[0] + .03, m[1] + .16]);
    });
    if (pose === 'h') P.splice(1, 8, [-.18, -.14], [-.36, -.40], [-.38, -.72], [-.10, -1.06], [-.04, -.60], [.10, -.80], [.06, -1.00], [-.28, -1.14]);
    const X0 = 36, Y0 = 61, K = 46, q = P.map(p => [X0 + p[0] * K, Y0 + p[1] * K].map(v => v.toFixed(1)));
    return `<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-opacity=".55" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${LINK.map(l => `<polyline points="${l.map(i => q[i]).join(' ')}"/>`).join('')}</g>${q.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${[4, 8, 12, 16, 20].includes(i) ? 2.7 : 1.7}" fill="${[4, 8, 12, 16, 20].includes(i) ? '#ffcf8f' : 'currentColor'}"/>`).join('')}</svg>`;
  };

  const box = document.getElementById('cam'), view = document.getElementById('camview'), label = document.getElementById('camtext'), ctx = view.getContext('2d');
  const NAME = { open: '张开手掌', fist: '握拳', vee: '剪刀手', point: '食指', heart: '比心' };
  let stream, video, worker, live = false, ready = false, wait = false, last = '', count = 0, fired = '', prev = null, waves = [], lost = 0;
  const say = s => { if (label.textContent !== s) label.textContent = s; };
  const stop = X.stopHands = () => { live = false; stream?.getTracks().forEach(t => t.stop()); stream = null; box.hidden = true; fired = last = ''; prev = null; X.onHands?.(false); };
  X.startHands = async () => {
    if (live) return stop();
    if (!navigator.mediaDevices?.getUserMedia) return X.toast('这里打不开摄像头，换电脑或手机浏览器再试。触屏手势照常能玩。');
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { width: 480, height: 360, facingMode: 'user' } }); }
    catch (e) { return X.toast(e.name === 'NotFoundError' ? '没有找到摄像头。触屏和鼠标手势照常能玩。' : '摄像头没有打开。刚点过“允许”的话，再点一次“隔空”；否则就用触屏或鼠标来玩。'); }
    live = true; box.hidden = false; X.onHands?.(true); video ||= Object.assign(document.createElement('video'), { muted: true, playsInline: true }); video.srcObject = stream; await video.play().catch(() => {});
    if (!worker) {
      say('正在准备手势识别');
      try { worker = new Worker('js/hand-worker.js'); } catch { stop(); return X.toast('这个浏览器跑不了手势识别。触屏和鼠标手势照常能玩。'); }
      worker.onerror = () => { stop(); worker = null; X.toast('手势识别在这里没能启动。触屏和鼠标手势照常能玩。'); };
      worker.onmessage = e => { const m = e.data; if (m.load != null) say(m.load < 1 ? `正在加载 ${Math.round(m.load * 100)}%` : '马上就好'); else if (m.ready) { ready = true; say('把手举到镜头前'); } else if (m.error) { console.warn(m.error); if (!ready) { worker.terminate(); worker = null; stop(); X.toast('手势识别在这里没能启动。触屏和鼠标手势照常能玩。'); } else wait = false; } else if (m.hands) { wait = false; seen(m.hands); } };
      worker.postMessage({ start: 1 });
    }
    loop();
  };
  let tick = 0;
  const loop = async () => { if (!live) return; if (++tick % 2 === 0 && ready && !wait && video.readyState > 1 && !document.hidden) { wait = true; try { const img = await createImageBitmap(video); worker.postMessage({ img, t: performance.now() }, [img]); } catch { wait = false; } } if (!ready) draw([]); requestAnimationFrame(loop); };
  const draw = hs => {
    const w = view.width, h = view.height; ctx.save(); ctx.translate(w, 0); ctx.scale(-1, 1); ctx.globalAlpha = .5; if (video?.readyState > 1) ctx.drawImage(video, 0, 0, w, h); ctx.globalAlpha = 1; ctx.lineWidth = 3; ctx.lineJoin = 'round';
    for (const p of hs) { ctx.strokeStyle = 'rgba(255,220,228,.8)'; for (const l of LINK) { ctx.beginPath(); l.forEach((i, k) => k ? ctx.lineTo(p[i][0] * w, p[i][1] * h) : ctx.moveTo(p[i][0] * w, p[i][1] * h)); ctx.stroke(); } p.forEach((q, i) => { ctx.fillStyle = i % 4 || !i ? '#fff' : '#ffc27a'; ctx.beginPath(); ctx.arc(q[0] * w, q[1] * h, i % 4 || !i ? 3 : 6, 0, 7); ctx.fill(); }); } ctx.restore();
  };
  const seen = hs => {
    if (!live) return; draw(hs); const A = (video.videoWidth / video.videoHeight) || 4 / 3, fix = hs.map(h => h.map(p => [p[0] * A, p[1]]));
    if (!hs.length) { if (++lost > 8) { prev = null; last = fired = ''; say('把手举到镜头前'); X.act.wandOff(); } return; } lost = 0;
    const g = X.readHands(fix); count = g === last ? count + 1 : 1; last = g; if (g && count === 3) say(NAME[g]);
    if (g && count >= 5 && g !== fired) { fired = g; if (g === 'open') X.act.mode('galaxy'); if (g === 'fist') X.act.mode('tree'); if (g === 'heart') X.act.mode('heart'); if (g === 'vee') X.act.meteors(); }
    const h = hs[0], c = [1 - (h[0][0] + h[5][0] + h[17][0]) / 3, (h[0][1] + h[5][1] + h[17][1]) / 3], now = performance.now();
    if (g === 'point' && count > 2) { X.act.wand(clampN((1 - h[8][0] - .5) * 1.35 + .5), clampN((h[8][1] - .5) * 1.35 + .5)); prev = null; return; } X.act.wandOff();
    if (prev && now - prev.t < 250) {
      const dx = c[0] - prev.c[0], dt = Math.max(.016, (now - prev.t) / 1000); if (Math.abs(dx) > .004) X.act.spin(dx * 3.4, dx / dt);
      if (Math.abs(dx) / dt > .75) { const s = Math.sign(dx); if (!waves.length || waves.at(-1)[0] !== s) waves.push([s, now]); waves = waves.filter(v => now - v[1] < 1300); if (waves.length >= 4) { waves = []; X.act.shake(); } }
    }
    prev = { c, t: now };
  };
  const clampN = v => Math.min(1, Math.max(0, v));
}
