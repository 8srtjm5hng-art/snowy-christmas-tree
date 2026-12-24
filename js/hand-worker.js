// 手势识别在单独线程里跑，画面不离开这台设备
var exports = {}, module = { exports };
importScripts('../vendor/vision_bundle.js');
const lib = module.exports.HandLandmarker ? module.exports : exports;
let hands, busy = false;
const SIZE = 9423986 + 7819105; let got = 0;
async function grab(url) {
  const r = await fetch(url); if (!r.ok) throw Error(url + ' ' + r.status);
  const rd = r.body.getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; got += value.length; postMessage({ load: Math.min(1, got / SIZE) }); }
  const a = new Uint8Array(n); let o = 0; for (const p of parts) { a.set(p, o); o += p.length; } return a;
}
async function start() {
  const [wasm, model] = await Promise.all([grab('../vendor/vision_wasm_internal.wasm'), grab('../vendor/hand_landmarker.task')]);
  const net = self.fetch.bind(self);
  self.fetch = (u, o) => String(u.url || u).endsWith('.wasm') ? Promise.resolve(new Response(wasm, { headers: { 'Content-Type': 'application/wasm' } })) : net(u, o);
  hands = await lib.HandLandmarker.createFromOptions({ wasmLoaderPath: new URL('../vendor/vision_wasm_internal.js', location.href).href, wasmBinaryPath: new URL('../vendor/vision_wasm_internal.wasm', location.href).href },
    { baseOptions: { modelAssetBuffer: model, delegate: 'CPU' }, runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: .5, minTrackingConfidence: .5 });
  postMessage({ ready: true });
}
onmessage = e => {
  if (e.data.start) return start().catch(x => postMessage({ error: String(x && x.message || x) }));
  const { img, t } = e.data; if (!hands || busy) { img.close(); return; }
  busy = true; let r = []; try { r = hands.detectForVideo(img, t).landmarks.map(h => h.map(p => [p.x, p.y, p.z])); } catch (x) { postMessage({ error: String(x && x.message || x) }); }
  img.close(); busy = false; postMessage({ hands: r });
};
