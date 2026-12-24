// 圣诞树本体。每根小枝、每颗灯、每只彩球都记着三个位置：树 / 星河 / 爱心花环
{
const T = THREE, { rnd: R, mix, clamp, scene, U, Bag } = X;
const V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 1, 0);

const FORM = X.FORM = `
uniform vec3 uWF,uWS;uniform float uTime,uPower,uOn,uSpin;uniform vec2 uSway,uCam;uniform vec3 uPulse;
vec3 wts(float s){return mix(uWF,uWS,s);}
vec3 rotY(vec3 p,float a){float c=cos(a),n=sin(a);p.xz=mat2(c,n,-n,c)*p.xz;return p;}
vec3 swirl(vec3 p,vec3 w,float s){float m=1.-dot(w,w);p=rotY(p,m*(1.8+s*2.4));p.y+=m*(s-.4)*1.7;return p;}
vec3 gal(vec3 p,float a){p=rotY(p,a);float f=dot(p.xz,uCam);p.xz+=uCam*(f*(.848-1.)+p.y*.53);p.y=p.y*.848-f*.53+3.85;return p;}
vec3 sway(vec3 p,float wt){float h=clamp(p.y,0.,7.)/6.;p.xz+=uSway*h*h*wt;return p;}
float litAt(float y){float on=clamp(uOn*1.7-y*.11,0.,1.);float d=abs(y-uPulse.x)-uPulse.y;return uPower*on*on*(1.+uPulse.z*3.2*exp(-d*d*7.));}`;
U.uCam = { value: new T.Vector2(0, 1) };
const share = extra => ({ uWF: U.uWF, uWS: U.uWS, uTime: U.uTime, uPower: U.uPower, uOn: U.uOn, uSpin: U.uSpin, uSway: U.uSway, uCam: U.uCam, uPulse: U.uPulse, uPx: U.uPx, ...extra });

// ---------- 形状 ----------
const Y0 = .98, HT = 4.95, RB = 2.2;
const rad = t => RB * Math.pow(1 - t, .86) + .07;
const limb = (t, az, s, L = 1) => { const r = rad(t) * L, e = mix(.10, 1.05, t * t * .55 + t * .45), o = r * s; return V(Math.cos(az) * o, Y0 + HT * t + r * (e * s - .56 * s * s + .17 * s * s * s), Math.sin(az) * o); };
const CY = X.CY = 3.35, HS = .168;
const heart = a => { const s = Math.sin(a); return V(16 * s * s * s * HS, CY + (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a) + 2.5) * HS, 0); };
const HL = []; { let len = 0, p = heart(0); const pts = [[0, 0]]; for (let i = 1; i <= 800; i++) { const q = heart(i / 800 * 6.28318); len += q.distanceTo(p); pts.push([len, i / 800 * 6.28318]); p = q; } let k = 0; for (let i = 0; i < 1000; i++) { const want = len * i / 1000; while (pts[k + 1][0] < want) k++; HL.push(pts[k][1]); } }
const heartU = u => heart(HL[Math.floor(((u % 1) + 1) % 1 * 1000) % 1000]);
const heartFrame = u => { const p = heartU(u), q = heartU(u + .004), t = q.sub(p).normalize(); return { p, t, n: V(t.y, -t.x, 0) }; };
const cloud = (r0, r1) => { const a = R() * 6.283, r = mix(r0, r1, Math.sqrt(R())); return V(Math.cos(a) * r, (R() - .5) * mix(2.2, .9, r / r1), Math.sin(a) * r); };
const basis = (d, roll = 0) => { const z = d.clone().normalize(), x = V(0, 1, 0).cross(z); if (x.lengthSq() < 1e-4) x.set(1, 0, 0); x.normalize(); const y = z.clone().cross(x), q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); return roll ? q.multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), roll)) : q; };

// ---------- 灯串 ----------
const lights = [], NL = X.small ? 430 : 560;
const lc = [[1, .53, .165], [1, .61, .25], [1, .27, .33], [1, .74, .46]];
{
  let az = 0;
  for (let i = 0; i < NL; i++) {
    const u = (i + .5) / NL, t = 1 - Math.sqrt(1 - u * .985); az += .30 / Math.max(rad(t), .28) + (R() - .5) * .05;
    const s = .86 + R() * .17, p = limb(t, az, s); p.y += .05 + (R() - .5) * .10;
    const k = R(), c = lc[k < .58 ? 0 : k < .80 ? 1 : k < .90 ? 2 : 3], f = heartFrame(R()), g = cloud(.8, 6.2), a = R() * 6.283;
    lights.push({ p, c, g, h: f.p.addScaledVector(f.n, Math.cos(a) * .33).add(V(0, 0, Math.sin(a) * .33 + .06)), s: R() });
  }
  const g = new T.BufferGeometry(), F = (n, k, f) => g.setAttribute(n, new T.Float32BufferAttribute(lights.flatMap(f), k));
  F('position', 3, l => l.p.toArray()); F('p1', 3, l => l.g.toArray()); F('p2', 3, l => l.h.toArray()); F('c', 4, l => [...l.c, l.s]);
  const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: share(),
    vertexShader: `attribute vec3 p1,p2;attribute vec4 c;uniform float uPx;varying vec3 k;${FORM}
void main(){vec3 w=wts(c.w);vec3 g=gal(p1,uSpin);g.y+=sin(uTime*.5+c.w*50.)*.12;vec3 p=position*w.x+g*w.y+p2*w.z;p=sway(swirl(p,w,c.w),w.x);
vec4 m=viewMatrix*vec4(p,1.);m.xyz+=normalize(-m.xyz)*.13;gl_Position=projectionMatrix*m;
float tw=.62+.38*sin(uTime*(.7+c.w*1.9)+c.w*90.);tw*=tw;k=c.rgb*tw*litAt(p.y);
gl_PointSize=(.34+.22*fract(c.w*7.))*uPx/-m.z;}`,
    fragmentShader: `varying vec3 k;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float a=exp(-d*d*80.)*5.+exp(-d*d*16.)*.62+exp(-d*4.2)*.13;gl_FragColor=vec4(k*a*(1.-d)+vec3(1.,.80,.52)*exp(-d*d*120.)*2.2*k.r,1.);}` }));
  m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
}
// 附近灯光照在某点上的颜色，预先算好存进每根小枝
const glowAt = p => { let r = 0, g = 0, b = 0; for (const l of lights) { const dx = l.p.x - p.x, dy = l.p.y - p.y, dz = l.p.z - p.z, d = dx * dx + dy * dy + dz * dz; if (d < .34) { const k = (1 - d / .34) ** 2 / (1 + d * 38); r += l.c[0] * k; g += l.c[1] * k; b += l.c[2] * k; } } return [r, g, b]; };

// ---------- 松枝 ----------
{
  const N = X.small ? 40 : 58, pos = [], nor = [], aN = [];
  const tri = (a, b, c, n, u, v) => { for (const [q, w] of [[a, v[0]], [b, v[1]], [c, v[2]]]) { pos.push(q.x, q.y, q.z); nor.push(n.x, n.y, n.z); aN.push(u, w); } };
  for (let i = 0; i < N; i++) {
    const u = (i + .5) / N, a = i * 2.39996 + R() * .3, len = .30 * (1 - .34 * u) * (.82 + R() * .34), rx = Math.cos(a), ry = Math.sin(a) * .72;
    const d = V(rx * .78, ry * .78, .62 + u * .25).normalize(), side = V(-Math.sin(a), Math.cos(a), 0).multiplyScalar(.0165), o = V(0, 0, u);
    tri(o.clone().sub(side), o.clone().add(side), o.clone().addScaledVector(d, len), V(rx, ry + .12, .25).normalize(), u, [0, 0, 1]);
  }
  for (let j = 0; j < 3; j++) { const p = k => V(Math.cos(k * 2.094) * .021, Math.sin(k * 2.094) * .021, 0), a = p(j), b = p(j + 1), tip = V(0, 0, 1); tri(a, b, tip, a.clone().add(b).normalize(), .5, [-1, -1, -1]); }
  const S = [];
  const put = (p, dir, sc, ao) => {
    const q0 = basis(dir, (R() - .5) * .8), tip = p.clone().addScaledVector(dir.clone().normalize(), sc);
    const c1 = cloud(1.6, 6.8), q1 = basis(V(R() - .5, R() - .5, R() - .5));
    const f = heartFrame(R()), a = R() * 6.283, r = .06 + .20 * Math.sqrt(R()), off = f.n.clone().multiplyScalar(Math.cos(a)).add(V(0, 0, Math.sin(a)));
    const q2 = basis(f.t.clone().multiplyScalar(.75).addScaledVector(off, .85), R() * 6);
    if (q0.dot(q1) < 0) q1.set(-q1.x, -q1.y, -q1.z, -q1.w); if (q0.dot(q2) < 0) q2.set(-q2.x, -q2.y, -q2.z, -q2.w);
    S.push({ p, q0, sc, c1, q1, p2: f.p.addScaledVector(off, r), q2, g0: glowAt(p), g1: glowAt(tip), ao, s: R() });
  };
  const LV = X.small ? 25 : 31;
  for (let l = 0; l < LV; l++) {
    const t = Math.pow(l / LV, .93), n = Math.round(mix(17, 8, t ** .8)), tier = 1 + .055 * Math.sin(l * 2.2);
    for (let b = 0; b < n; b++) {
      const az = b / n * 6.283 + l * 2.4 + (R() - .5) * .24, L = tier * (.86 + R() * .22), r = rad(t) * L, st = Math.max(2, Math.round(r / .27)), tj = clamp(t + (R() - .5) * .025, 0, .99);
      for (let k = 0; k < st; k++) {
        const s = mix(r > 1 ? .36 : .10, .90, st > 1 ? k / (st - 1) : 1), p = limb(tj, az, s, L), d = limb(tj, az, s + .06, L).sub(p).normalize(), ao = clamp((s - .22) / .68, .05, 1), sl = clamp(.20 + r * .16, .22, .50);
        put(p, d, sl * (k === st - 1 ? 1.05 : .95), ao);
        const sd = UP.clone().cross(d).normalize();
        for (const g of [-1, 1]) if (r > .3) put(p.clone().addScaledVector(d, .03), d.clone().multiplyScalar(.80).addScaledVector(sd, g * (.62 + R() * .25)).add(V(0, (R() - .5) * .22 - .04, 0)), sl * mix(1.02, .62, s) * (.85 + R() * .3), ao * .94);
      }
    }
  }
  for (let i = 0; i < 9; i++) put(V(0, Y0 + HT - .12 + i * .028, 0), V(Math.cos(i * 2.4) * .5, .9, Math.sin(i * 2.4) * .5), .24, 1);
  const g = new T.InstancedBufferGeometry(); g.instanceCount = S.length;
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('aN', new T.Float32BufferAttribute(aN, 2));
  const A = (n, f) => g.setAttribute(n, new T.InstancedBufferAttribute(new Float32Array(S.flatMap(f)), 4));
  A('P0', s => [...s.p.toArray(), s.sc]); A('Q0', s => s.q0.toArray()); A('P1', s => [...s.c1.toArray(), s.s < .30 ? .10 + s.s * .6 : .001]); A('Q1', s => s.q1.toArray());
  A('P2', s => [...s.p2.toArray(), .30 + s.s * .16]); A('Q2', s => s.q2.toArray()); A('G0', s => [...s.g0, s.ao]); A('G1', s => [...s.g1, s.s]);
  const m = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: share({ uFrost: U.uFrost, uFog: U.uFog }),
    vertexShader: `attribute vec2 aN;attribute vec4 P0,Q0,P1,Q1,P2,Q2,G0,G1;uniform float uFrost;varying vec3 vC;${FORM}
vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){float sd=G1.w;vec3 w=wts(sd);vec4 q=normalize(Q0*w.x+Q1*w.y+Q2*w.z);
vec4 g=P1;g.xyz=gal(g.xyz,uSpin);g.y+=sin(uTime*.5+sd*50.)*.16;
vec4 ps=P0*w.x+g*w.y+P2*w.z;vec3 v=position;v.xy+=sin(uTime*1.25+sd*40.)*.022*v.z*v.z;
vec3 c=swirl(ps.xyz,w,sd);vec3 p=sway(rot(q,v*ps.w)+c,w.x);vec3 n=rot(q,normal);
float tip=max(aN.y,0.),ao=mix(G0.w,1.,1.-w.x),up=n.y*.5+.5;
vec3 base=aN.y<0.?vec3(.050,.022,.016):mix(vec3(.012,.052,.030),vec3(.060,.175,.080),tip*.75+sd*.25);
base=mix(base,base*vec3(1.35,1.,.55),fract(sd*13.)*.35);
vec3 amb=mix(vec3(.17,.085,.18),vec3(.50,.36,.68),up)*(.22+.78*ao*ao);
amb+=vec3(.60,.42,.80)*pow(max(dot(n,normalize(vec3(9.,12.,-10.))),0.),1.5)*ao*.9;
vec3 gl=mix(mix(G0.rgb,G1.rgb,aN.x),vec3(.55,.32,.17),(1.-w.x)*.75)*litAt(c.y);
vec3 k=base*(amb*.95+gl*4.4);
float h=fract(sd*57.+aN.x*3.7+position.x*31.);
float f=smoothstep(.52,.92,up*.74+h*.42)*smoothstep(.35,.95,ao)*uFrost*step(0.,aN.y)*(.55+.45*tip);
k=mix(k,vec3(.80,.76,.95)*(amb*.40+gl*.42),f*.80);
vC=k;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: 'varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);}' }));
  m.frustumCulled = false; scene.add(m); X.tips = S.filter(s => s.ao > .85).map(s => s.p); X.sprigs = S.length;
}
// 树干与树心的暗影
const trunk = new T.Mesh(new T.CylinderGeometry(.05, .17, 5.6, 12), new T.MeshStandardMaterial({ color: 0x3a2018, roughness: 1 })); trunk.position.y = 2.75; scene.add(trunk);
const core = new T.Mesh(new T.ConeGeometry(1.12, 4.3, 24, 1, true), new T.MeshBasicMaterial({ color: new T.Color(.007, .017, .013), fog: false })); core.position.y = 2.9; scene.add(core);

// ---------- 缎带 ----------
let ribbon, ribN;
{
  // 横截面 7 个点：中间鼓起的酒红缎面，两边各一道金线
  const n = 760, p = [], c = [], id = [], turns = 5.2, M = 7, across = [-1, -.84, -.45, 0, .45, .84, 1], red = new T.Color(0x9c1238), gold = new T.Color(0xf0b768), wine = new T.Color(0x5e0a26);
  for (let i = 0; i <= n; i++) {
    const u = i / n, t = .02 + .93 * (1 - (1 - u) ** 1.35), az = -u * turns * 6.283 + 1.1, k = limb(t, az, 1.005 + Math.sin(u * 97) * .03); k.y += .05 + Math.sin(u * 150) * .045;
    const tw = .62 * Math.sin(u * 88) + .25 * Math.sin(u * 211), w = mix(.092, .045, u) * (1 + .14 * Math.sin(u * 133)), o = V(Math.cos(az), 0, Math.sin(az)), y = V(0, Math.cos(tw), 0).addScaledVector(o, Math.sin(tw)), z = V(0, -Math.sin(tw), 0).addScaledVector(o, Math.cos(tw));
    for (const s of across) { const q = k.clone().addScaledVector(y, s * w).addScaledVector(z, (1 - s * s) * w * .38), e = Math.abs(s) > .8 ? gold : red.clone().lerp(wine, .5 + .5 * Math.sin(u * 88 + s * 2)); p.push(q.x, q.y, q.z); c.push(e.r, e.g, e.b); }
    if (i < n) for (let j = 0; j < M - 1; j++) { const a = i * M + j; id.push(a, a + M, a + 1, a + 1, a + M, a + M + 1); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(id); g.computeVertexNormals(); ribN = id.length;
  ribbon = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: .34, metalness: .42, side: T.DoubleSide, envMapIntensity: 1.35, emissive: 0x1c0208 })); ribbon.frustumCulled = false; scene.add(ribbon);
}

// ---------- 彩球 ----------
const orn = X.orn = [];
{
  const pal = ['#b3123c', '#d9a45c', '#eac3bb', '#7d1030', '#f0e4e2', '#c9788c', '#b3123c', '#e3b777'];
  const add = (kind, t, az, r) => { const p = limb(t, az, .97); p.y -= .015; const f = heartFrame(orn.length * .618034), a = (R() - .5) * 2.6; orn.push({ kind, p, g: cloud(1.6, 5.4), h: f.p.addScaledVector(f.n, Math.sin(a) * .30).add(V(0, .12, Math.cos(a) * .30 + .06)), r, c: new T.Color(pal[Math.floor(R() * pal.length)]), s: R(), ax: 0, az: 0, vx: 0, vz: 0, f: 0, now: V(0, 0, 0) }); };
  const n = X.small ? 78 : 96; let az = 0;
  for (let i = 0; i < n; i++) { const t = 1 - Math.sqrt(1 - (i + .3) / n * .94); az += 2.39996; add(i % 7 === 3 ? 2 : i % 5 === 1 ? 1 : 0, t, az + (R() - .5) * .3, mix(.128, .062, t) * (.80 + R() * .42)); }
  const drop = new T.LatheGeometry([[0, -2.5], [.05, -2.2], [.16, -1.9], [.55, -1.45], [.8, -1.0], [.72, -.6], [.38, -.3], [.12, -.12], [0, -.1]].map(q => new T.Vector2(...q)), 20);
  const geo = [new T.SphereGeometry(1, 28, 20).translate(0, -1.14, 0), new T.SphereGeometry(1, 28, 20).translate(0, -1.14, 0), drop];
  const mat = [{ roughness: .10, metalness: .92, envMapIntensity: 1.5 }, { roughness: .42, metalness: .65, envMapIntensity: 1.25 }, { roughness: .16, metalness: .95, envMapIntensity: 1.5 }];
  const im = geo.map((g, k) => { const c = orn.filter(o => o.kind === k).length, m = new T.InstancedMesh(g, new T.MeshStandardMaterial(mat[k]), c); m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(m); return m; });
  const cap = new T.InstancedMesh(new T.CylinderGeometry(.24, .28, .26, 10).translate(0, -.12, 0), new T.MeshStandardMaterial({ color: 0xe8bd78, roughness: .25, metalness: .95, envMapIntensity: 1.4 }), orn.length); cap.frustumCulled = false; scene.add(cap);
  const cnt = [0, 0, 0]; orn.forEach(o => { o.i = cnt[o.kind]++; im[o.kind].setColorAt(o.i, o.c); });
  const o3 = new T.Object3D(), w = V(0, 0, 0), tmp = new T.Color(), g = V(0, 0, 0);
  const rotY = (v, a) => { const c = Math.cos(a), s = Math.sin(a), x = v.x; v.x = c * x - s * v.z; v.z = s * x + c * v.z; };
  X.ornTick = (dt, t) => {
    const sp = U.uSpin.value, sx = U.uSway.value.x, sz = U.uSway.value.y;
    orn.forEach((o, i) => {
      w.lerpVectors(U.uWF.value, U.uWS.value, o.s); g.copy(o.g); rotY(g, sp); { const c = U.uCam.value, f = g.x * c.x + g.z * c.y, y = g.y; g.x += c.x * (f * -.152 + y * .53); g.z += c.y * (f * -.152 + y * .53); g.y = y * .848 - f * .53 + 3.85; } g.y += Math.sin(t * .5 + o.s * 50) * .16;
      const p = o.now.set(0, 0, 0).addScaledVector(o.p, w.x).addScaledVector(g, w.y).addScaledVector(o.h, w.z), m = 1 - w.lengthSq(); rotY(p, m * (1.8 + o.s * 2.4)); p.y += m * (o.s - .4) * 1.7;
      const h = clamp(p.y, 0, 7) / 6; p.x += sx * h * h * w.x; p.z += sz * h * h * w.x;
      o.vx += (-o.ax * 34 - o.vx * 1.7) * dt; o.vz += (-o.az * 34 - o.vz * 1.7) * dt; o.ax += o.vx * dt; o.az += o.vz * dt;
      const r = o.r * (1 + w.y * .35 + w.z * .25);
      o3.position.copy(p); o3.rotation.set(o.ax + Math.sin(t * .9 + o.s * 30) * .03, o.s * 6, o.az); o3.scale.setScalar(r); o3.updateMatrix(); im[o.kind].setMatrixAt(o.i, o3.matrix); cap.setMatrixAt(i, o3.matrix); o.size = r; p.y -= r * 1.14;
      if (o.f > .002) { o.f *= Math.exp(-dt * 3); im[o.kind].setColorAt(o.i, tmp.copy(o.c).multiplyScalar(1 + o.f * 7)); im[o.kind].instanceColor.needsUpdate = true; }
    });
    im.forEach(m => m.instanceMatrix.needsUpdate = true); cap.instanceMatrix.needsUpdate = true;
  };
}

// ---------- 树顶的星 ----------
const star = X.star = new T.Group();
{
  const p = []; const pt = i => { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .125 : .31; return [Math.cos(a) * r, Math.sin(a) * r, 0]; };
  for (let i = 0; i < 10; i++) p.push(0, 0, .095, ...pt(i), ...pt(i + 1), 0, 0, -.095, ...pt(i + 1), ...pt(i));
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals();
  star.add(new T.Mesh(g, new T.MeshStandardMaterial({ color: 0xffc873, roughness: .22, metalness: .85, emissive: 0xff9a3c, emissiveIntensity: 1.15, envMapIntensity: 1.6, flatShading: true })));
  const s = X.flare = new T.Mesh(new T.PlaneGeometry(3.2, 3.2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uTime: U.uTime, k: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 v;uniform float uTime,k;void main(){float d=length(v);vec2 a=abs(v);float r=exp(-a.x*46.)*exp(-a.y*3.4)+exp(-a.y*46.)*exp(-a.x*3.4);vec2 b=abs(mat2(.7071,.7071,-.7071,.7071)*v);r+=.35*(exp(-b.x*60.)*exp(-b.y*7.)+exp(-b.y*60.)*exp(-b.x*7.));float f=(r*1.05+exp(-d*7.)*.75)*(1.-smoothstep(.6,1.,d))*(.86+.14*sin(uTime*1.7));gl_FragColor=vec4(vec3(1.,.66,.34)*f*k,1.);}' }));
  s.renderOrder = 6; scene.add(s, star);
}

// ---------- 礼物盒 ----------
const gifts = X.gifts = [];
{
  const D = [[1.15, 1.72, .62, .46, .56, '#8d1433', '#efc98d', .3], [.28, 2.02, .44, .34, .44, '#efe0da', '#a01d3e', -.25], [-.72, 1.86, .54, .60, .50, '#3e2a63', '#eab9c2', .5], [-1.42, 1.42, .50, .32, .62, '#c98a94', '#fff1e2', .9], [1.85, .82, .40, .30, .40, '#dba862', '#7d1030', -.6], [-.22, 2.36, .30, .22, .30, '#2f5b4c', '#efc98d', .15], [-1.7, -.9, .56, .42, .5, '#8d1433', '#fff1e2', .4], [.9, -1.8, .6, .4, .5, '#efe0da', '#3e2a63', .2]];
  for (const [x, z, w, h, d, c, r, ry] of D) {
    const g = new T.Group(), b = new Bag(), l = new Bag(), lid = new T.Group(), B = (a, b, c) => new T.BoxGeometry(a, b, c);
    b.add(B(w, h, d), c, 0, h / 2, 0).add(B(w * .16, h * 1.005, d * 1.012), r, 0, h / 2, 0).add(B(w * 1.012, h * 1.005, d * .16), r, 0, h / 2, 0);
    l.add(B(w * 1.08, h * .20, d * 1.08), c, 0, h * .1, 0).add(B(w * .17, h * .21, d * 1.092), r, 0, h * .1, 0).add(B(w * 1.092, h * .21, d * .17), r, 0, h * .1, 0);
    const q = Math.min(w, d) * .24; for (let i = 0; i < 4; i++) l.add(new T.TorusGeometry(q * .62, q * .17, 7, 18), r, Math.cos(i * 1.571 + .4) * q * .55, h * .2 + q * .5, Math.sin(i * 1.571 + .4) * q * .55, { ry: -(i * 1.571 + .4), rz: -.5, s: [1, .72, 1.5] }); l.add(new T.SphereGeometry(q * .3, 10, 8), r, 0, h * .2 + q * .3, 0);
    lid.add(l.mesh(X.shiny)); lid.position.y = h * .92; g.add(b.mesh(X.shiny), lid); g.position.set(x, .06, z); g.rotation.y = ry; scene.add(g); gifts.push({ g, lid, h, open: 0, v: 0 });
  }
}

// ---------- 星尘：绕树的光带 / 星河 / 爱心里的字 ----------
const ND = X.small ? 6500 : 11000, dustB = new Float32Array(ND * 3), dustGoal = new Float32Array(ND * 3); let dustAttr, dustMove = 0;
{
  const a = new Float32Array(ND * 3), b = new Float32Array(ND * 3), s = new Float32Array(ND * 2);
  for (let i = 0; i < ND; i++) {
    const u = R(), an = u * 15.5, r = mix(2.95, .50, u ** .9) + (R() + R() - 1) * .16; a.set([Math.cos(an) * r, .2 + u * 6.1 + (R() + R() - 1) * .12, Math.sin(an) * r], i * 3);
    const g = Math.pow(R(), .66) * 6.6, arm = Math.floor(R() * 2) * 3.1416, sp = .62 - g * .035, ga = arm + g * .74 + (R() + R() - 1) * sp * 1.15; b.set([Math.cos(ga) * g, (R() + R() - 1) * (.8 * Math.exp(-g * .5) + .12), Math.sin(ga) * g], i * 3);
    s.set([R(), R()], i * 2);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); g.setAttribute('p1', new T.BufferAttribute(b, 3)); g.setAttribute('p2', dustAttr = new T.BufferAttribute(dustB, 3)); g.setAttribute('s', new T.BufferAttribute(s, 2)); dustAttr.setUsage(T.DynamicDrawUsage);
  const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: share({ uText: X.textN = { value: .6 } }),
    vertexShader: `attribute vec3 p1,p2;attribute vec2 s;uniform float uPx;varying vec3 k;${FORM}
void main(){vec3 w=wts(s.x);vec3 a=rotY(position,uTime*.10);a.y+=sin(uTime*.7+s.y*40.)*.06;vec3 g=gal(p1,uSpin);vec3 h=p2+vec3(sin(uTime*1.1+s.y*60.),cos(uTime*.9+s.x*60.),sin(uTime+s.x*30.))*.008;
vec3 p=swirl(a*w.x+g*w.y+h*w.z,w,s.x);vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;
float tw=.5+.5*sin(uTime*(1.+s.y*2.6)+s.x*80.);vec3 c=mix(vec3(1.,.62,.28),vec3(1.,.34,.50),step(.80,s.y));c=mix(c,vec3(.72,.62,1.),step(.86,s.y)*w.y);c=mix(c,vec3(1.,.74,.52),w.z*.8);
float on=clamp(uOn*1.7-p.y*.11,0.,1.);k=c*on*(w.x*.42*tw+w.y*(.55+1.5*tw*exp(-length(p1.xz)*.16))+w.z*(.62+.5*tw));
gl_PointSize=max(1.3,(.030+.050*s.y*s.y*(1.-.6*w.z))*(1.+w.y*.35)*uPx/-m.z);}`,
    fragmentShader: 'varying vec3 k;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(k*(exp(-d*d*5.)*1.5)*(1.-d*d),1.);}' }));
  m.frustumCulled = false; m.renderOrder = 4; scene.add(m);
}
// 把一句话排成光点，放进爱心中央
X.writeText = msg => {
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), W = c.width = 640, H = c.height = 420, chars = [...msg.trim()], latin = !/[\u2e80-\u9fff\u3040-\u30ff\uac00-\ud7af]/.test(msg);
  let rows = [];
  if (latin) { rows = ['']; const lim = Math.max(8, Math.ceil(chars.length / 2.2)); for (const w of msg.trim().split(/\s+/)) { if (rows.at(-1) && (rows.at(-1) + ' ' + w).length > lim) rows.push(w); else rows[rows.length - 1] += (rows.at(-1) ? ' ' : '') + w; } }
  else { const per = [0, 1, 2, 3, 2, 3, 3, 4, 4, 5, 5, 4, 4][Math.min(12, chars.length)]; for (let i = 0; i < chars.length; i += per) rows.push(chars.slice(i, i + per).join('')); }
  const font = s => `${s}px "Ma Shan Zheng","Kaiti SC",STKaiti,KaiTi,"WenQuanYi Zen Hei",serif`; let fs = 230; do { fs -= 4; x.font = font(fs); } while (fs > 20 && (rows.length * fs * 1.04 > H || Math.max(...rows.map(r => x.measureText(r).width)) > W - 20));
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; rows.forEach((r, i) => x.fillText(r, W / 2, H / 2 + (i - (rows.length - 1) / 2) * fs * 1.04));
  const d = x.getImageData(0, 0, W, H).data, on = []; for (let i = 0; i < W * H; i++) if (d[i * 4 + 3] > 120) on.push(i);
  const nt = Math.floor(ND * .70), S = 2.98 / W;
  for (let i = 0; i < ND; i++) {
    if (i < nt && on.length) { const k = on[Math.floor(Math.random() * on.length)]; dustGoal.set([((k % W) + Math.random() - W / 2) * S, CY + .16 - (Math.floor(k / W) + Math.random() - H / 2) * S, .1 + (Math.random() - .5) * .09], i * 3); }
    else { const f = heartFrame(Math.random()), a = Math.random() * 6.283, r = .30 + Math.random() ** 2.2 * .75; f.p.addScaledVector(f.n, Math.cos(a) * r); f.p.z += Math.sin(a) * r; dustGoal.set(f.p.toArray(), i * 3); }
  }
  dustMove = 3;
};

// ---------- 飘雪 ----------
{
  const n = X.small ? 4200 : 7500, p = [], s = []; for (let i = 0; i < n; i++) { p.push(R() * 26, R() * 13, R() * 26); s.push(R(), R(), i / n); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('s', new T.Float32BufferAttribute(s, 3));
  const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uPx: U.uPx, uFall: U.uFall, uWind: U.uWind, uSnow: U.uSnow, uFocus: U.uFocus, uPower: U.uPower },
    vertexShader: `attribute vec3 s;uniform float uTime,uPx,uFall,uSnow,uPower;uniform vec2 uWind;uniform vec3 uFocus;varying vec4 k;varying float b,rt;
void main(){float v=.55+.9*s.x;vec3 p=position;p.y-=uFall*v;p.xz+=uWind*(.6+s.y);p.x+=sin(uTime*(.5+s.y)+s.x*40.)*.28;p.z+=cos(uTime*(.4+s.x)+s.y*40.)*.28;
p=mod(p-uFocus+vec3(13.,.3,13.),vec3(26.,13.,26.))+uFocus-vec3(13.,.3,13.);
vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;float d=-m.z;
float sz=(.028+.045*s.y*s.y);float near=smoothstep(7.,2.5,d);gl_PointSize=min(sz*(1.+near*.9)*uPx/d,70.);b=near;rt=uTime*(s.x-.5)*1.5+s.y*6.;
float a=step(s.z,uSnow)*smoothstep(.6,2.2,d)*smoothstep(-.05,.35,p.y)*smoothstep(32.,14.,d);a*=mix(.88,.30,near)*step(.5,gl_PointSize)*min(1.,gl_PointSize*.45);
float w=exp(-length(p.xz)*.42)*uPower;k=vec4(mix(vec3(.62,.52,.78),vec3(1.5,.98,.62),clamp(w*1.7,0.,1.)),a);}`,
    fragmentShader: `varying vec4 k;varying float b,rt;void main(){vec2 q=gl_PointCoord-.5;float d=length(q)*2.;if(d>1.)discard;float soft=smoothstep(1.,.15,d);
float a=atan(q.y,q.x)+rt;float arm=abs(cos(a*3.));float fl=smoothstep(.16,.02,(1.-arm)*d*1.6)*smoothstep(1.,.8,d)+smoothstep(.28,.18,d);fl=max(fl,smoothstep(.10,.0,abs(d-.52+.2*(1.-arm)))*step(.72,arm)*.8);
gl_FragColor=vec4(k.rgb,k.a*mix(soft,max(clamp(fl,0.,1.),soft*.28),b));}` }));
  m.frustumCulled = false; m.renderOrder = 8; scene.add(m);
}

// ---------- 火花：烟花、尾迹、抖落的雪都用它 ----------
{
  const N = X.small ? 2600 : 4200, P = new Float32Array(N * 3), C = new Float32Array(N * 4), S = new Float32Array(N), v = new Float32Array(N * 3), L = new Float32Array(N), M = new Float32Array(N), G = new Float32Array(N), D = new Float32Array(N), B = new Float32Array(N * 3), Z = new Float32Array(N); let h = 0;
  const g = new T.BufferGeometry(), aP = new T.BufferAttribute(P, 3), aC = new T.BufferAttribute(C, 4), aS = new T.BufferAttribute(S, 1); for (const a of [aP, aC, aS]) a.setUsage(T.DynamicDrawUsage); g.setAttribute('position', aP); g.setAttribute('c', aC); g.setAttribute('s', aS);
  const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uPx: U.uPx }, vertexShader: 'attribute vec4 c;attribute float s;uniform float uPx;varying vec4 k;void main(){k=c;vec4 m=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=s<=0.?0.:max(1.5,s*uPx/-m.z);}', fragmentShader: 'varying vec4 k;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(k.rgb*k.a*(exp(-d*d*22.)*1.8+exp(-d*4.5)*.4)*(1.-d),1.);}' }));
  m.frustumCulled = false; m.renderOrder = 9; scene.add(m);
  X.emit = (x, y, z, vx, vy, vz, r, gr, b, size, life, grav = 0, drag = 1) => { const i = h; h = (h + 1) % N; P.set([x, y, z], i * 3); v.set([vx, vy, vz], i * 3); B.set([r, gr, b], i * 3); Z[i] = size; L[i] = M[i] = life; G[i] = grav; D[i] = drag; };
  X.poolTick = dt => { for (let i = 0; i < N; i++) { if (L[i] <= 0) { S[i] = 0; continue; } L[i] -= dt; const k = Math.exp(-D[i] * dt), j = i * 3; v[j] *= k; v[j + 1] = v[j + 1] * k - G[i] * dt; v[j + 2] *= k; P[j] += v[j] * dt; P[j + 1] += v[j + 1] * dt; P[j + 2] += v[j + 2] * dt; if (P[j + 1] < .02) { P[j + 1] = .02; v[j] *= .8; v[j + 1] = 0; v[j + 2] *= .8; } const u = Math.max(0, L[i] / M[i]), f = Math.min(1, u * 1.8) * (1 + .35 * Math.sin(L[i] * 30 + i)); C[i * 4] = B[j]; C[i * 4 + 1] = B[j + 1]; C[i * 4 + 2] = B[j + 2]; C[i * 4 + 3] = f; S[i] = Z[i] * (.45 + .55 * u); } aP.needsUpdate = aC.needsUpdate = aS.needsUpdate = true; };
}

// ---------- 每帧更新 ----------
const f1 = V(1, 0, 0), s1 = V(1, 0, 0), goal = V(1, 0, 0), IDX = { tree: 0, galaxy: 1, heart: 2 };
X.mode = 'tree'; X.setForm = m => { X.mode = m; goal.set(0, 0, 0).setComponent(IDX[m], 1); };
const top = V(0, 0, 0), sp = V(0, 6.17, 0), sg = V(0, 3.85, 0), sh = heart(0).add(V(0, .30, .52));
X.treeTick = (dt, t) => {
  const k = r => 1 - Math.exp(-dt * r); f1.lerp(goal, k(5.5)); U.uWF.value.lerp(f1, k(4.2)); s1.lerp(goal, k(2.6)); U.uWS.value.lerp(s1, k(2.1));
  const w = U.uWS.value, tr = w.x; U.uSpin.value += dt * (X.calm ? 0 : .055);
  X.ornTick(dt, t);
  trunk.scale.set(1, Math.max(.001, X.smooth(.3, 1, tr)), 1); trunk.position.y = 2.8 * trunk.scale.y; trunk.visible = tr > .3;
  core.visible = tr > .55; core.scale.setScalar(Math.max(.001, X.smooth(.55, 1, tr)));
  ribbon.geometry.setDrawRange(0, Math.floor(ribN / 6 * X.smooth(.5, .99, tr) * X.smooth(.05, .8, U.uOn.value)) * 6); const q = U.uSway.value; ribbon.rotation.set(q.y * .11, 0, -q.x * .11);
  top.set(0, 0, 0).addScaledVector(sp, w.x).addScaledVector(sg, w.y).addScaledVector(sh, w.z); const hh = top.y / 6; top.x += q.x * hh * hh * w.x; top.z += q.y * hh * hh * w.x;
  const on = X.smooth(.75, 1, U.uOn.value); star.position.copy(top); star.rotation.y = X.calm ? 0 : Math.sin(t * .4) * .55 + w.y * t * .3; star.scale.setScalar((1 + w.y * .5 - w.z * .25) * (.7 + .3 * on));
  X.flare.position.copy(top); X.flare.quaternion.copy(X.cam.quaternion); X.flare.material.uniforms.k.value = on * (.85 + w.y * .9 - w.z * .3); X.flare.scale.setScalar(1 + w.y * .7);
  if (dustMove > 0) { dustMove -= dt; const a = k(3); for (let i = 0; i < dustB.length; i++) dustB[i] += (dustGoal[i] - dustB[i]) * a; dustAttr.needsUpdate = true; }
  for (const b of gifts) { if (b.open > 0) { b.open -= dt; } const want = b.open > 0 ? 1 : 0; b.v += ((want - (b.k || 0)) * 60 - b.v * 9) * dt; b.k = (b.k || 0) + b.v * dt; b.lid.position.y = b.h * .92 + b.k * .42; b.lid.rotation.z = b.k * .5; b.g.scale.y = 1 + b.v * .012; }
  X.glow.intensity = 34 * U.uPower.value * U.uOn.value * (1 + U.uPulse.value.z * .5); X.glow.position.y = mix(2.3, CY, 1 - tr);
};
X.snapText = () => { dustB.set(dustGoal); dustAttr.needsUpdate = true; };
}
