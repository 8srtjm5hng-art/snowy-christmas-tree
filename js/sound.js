// 八音盒：合成音色，《平安夜》旋律（公有领域）
{
  let ac, out, wet, playing = false, next = 0, bar = 0, idx = 0, timer;
  const S = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69, B: 71, c: 72, d: 74, e: 76, f: 77 };
  const L = 'G1.5 A.5 G1 E3|G1.5 A.5 G1 E3|d2 d1 B3|c2 c1 G3|A2 A1 c1.5 B.5 A1|G1.5 A.5 G1 E3|A2 A1 c1.5 B.5 A1|G1.5 A.5 G1 E3|d2 d1 f1.5 d.5 B1|c3 e3|c1.5 G.5 E1 G1.5 F.5 D1|C6'.split('|').map(b => b.split(' ').map(n => [S[n[0]] + 12, +n.slice(1)]));
  const CH = [[48, 55, 64], [48, 55, 64], [43, 55, 59], [48, 55, 64], [41, 53, 57], [48, 55, 64], [41, 53, 57], [48, 55, 64], [43, 53, 59], [48, 55, 64], [43, 52, 59], [48, 55, 64]];
  const flat = L.flat(), hz = m => 440 * 2 ** ((m - 69) / 12), U = .46;
  const boot = () => {
    if (ac) { ac.resume(); return true; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return false;
    ac = new A(); out = ac.createGain(); out.gain.value = .5; const cp = ac.createDynamicsCompressor(); out.connect(cp).connect(ac.destination);
    const n = ac.sampleRate * 2.6, b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; }
    const cv = ac.createConvolver(); cv.buffer = b; wet = ac.createGain(); wet.gain.value = .34; wet.connect(cv).connect(out); return true;
  };
  const tone = (m, t, v = .2, len = 2.2) => { for (const [k, a, d] of [[1, 1, 1], [2, .28, .6], [4.02, .16, .28], [6.8, .05, .12]]) { if (hz(m) * k > 16000) continue; const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = hz(m) * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + len * d); o.connect(g); g.connect(out); g.connect(wet); o.start(t); o.stop(t + len * d + .05); } };
  const noise = (t, len, f, v, q = 1) => { const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2; n.buffer = b; const w = ac.createBiquadFilter(); w.type = 'bandpass'; w.frequency.value = f; w.Q.value = q; const g = ac.createGain(); g.gain.value = v; n.connect(w).connect(g); g.connect(out); g.connect(wet); n.start(t); };
  const plan = () => { while (playing && next < ac.currentTime + .4) { let t = next; for (const [m, d] of L[bar]) { tone(m, t + Math.random() * .008, .15, 2.4); t += d * U; } const c = CH[bar]; [0, 1, 2, 1, 2, 1].forEach((k, i) => tone(c[k] + 12, next + i * U, .042, 1.6)); next += 6 * U; bar = (bar + 1) % 12; if (!bar) next += 2 * U; } };
  X.sound = {
    toggle() { if (!boot()) return false; playing = !playing; clearInterval(timer); if (playing) { bar = 0; next = ac.currentTime + .12; plan(); timer = setInterval(plan, 120); } return playing; },
    bell() { if (!boot()) return; const t = ac.currentTime; if (playing) tone([84, 88, 91, 96][Math.floor(Math.random() * 4)], t, .10); else { tone(flat[idx % flat.length][0], t, .26, 2.6); idx++; } },
    jingle() { if (!boot()) return; const t = ac.currentTime; for (let i = 0; i < 9; i++) tone(96 + [0, 4, 7, 12][Math.floor(Math.random() * 4)], t + i * .055 + Math.random() * .03, .045, .7); noise(t, .8, 3800, .10, .6); },
    boom() { if (!boot()) return; const t = ac.currentTime; [72, 76, 79, 84, 88].forEach((m, i) => tone(m, t + i * .055, .10, 2.4)); noise(t, 1.1, 900, .12, .5); },
    whistle() { if (!boot()) return; const t = ac.currentTime; for (const [s, l] of [[0, .22], [.32, .55]]) for (const f of [620, 740, 932]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t + s); g.gain.linearRampToValueAtTime(.045, t + s + .04); g.gain.setValueAtTime(.045, t + s + l - .06); g.gain.linearRampToValueAtTime(0, t + s + l); o.connect(g); g.connect(out); g.connect(wet); o.start(t + s); o.stop(t + s + l + .05); } },
    chime(m) { if (boot()) tone(m, ac.currentTime, .12, 1.8); }
  };
  document.addEventListener('visibilitychange', () => { if (!ac) return; document.hidden ? ac.suspend() : ac.resume(); });
}
