// 场景：渲染器、辉光后期、极光夜空、雪原、远处的童话小镇、小火车、雪人
const X = {};
{
const T = THREE;
X.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
X.small = Math.min(innerWidth, innerHeight) < 560;

// ---------- 小工具 ----------
let seed = 20261224;
X.rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const R = X.rnd;
X.mix = (a, b, t) => a + (b - a) * t;
X.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
X.smooth = (a, b, v) => { const t = X.clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const col = h => new T.Color(h);

// 把很多小零件合成一个网格，减少绘制次数
X.Bag = class {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = new T.Matrix4(); this.e = new T.Euler(); this.q = new T.Quaternion(); }
  add(geo, color, x = 0, y = 0, z = 0, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), s = o.s ?? 1, k = Array.isArray(s) ? s : [s, s, s];
    this.q.setFromEuler(this.e.set(o.rx || 0, o.ry || 0, o.rz || 0));
    g.applyMatrix4(this.m.compose(new T.Vector3(x, y, z), this.q, new T.Vector3(...k)));
    const a = g.attributes.position.array, b = g.attributes.normal.array, c = col(color);
    for (let i = 0; i < a.length; i += 3) { this.p.push(a[i], a[i + 1], a[i + 2]); this.n.push(b[i], b[i + 1], b[i + 2]); this.c.push(c.r, c.g, c.b); }
    return this;
  }
  mesh(mat) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    return new T.Mesh(g, mat);
  }
};
const Bag = X.Bag;
const box = (w, h, d) => new T.BoxGeometry(w, h, d), cyl = (a, b, h, n = 14) => new T.CylinderGeometry(a, b, h, n),
  cone = (r, h, n = 14) => new T.ConeGeometry(r, h, n), ball = (r, n = 18) => new T.SphereGeometry(r, n, Math.round(n * .7)), tor = (r, t, n = 48, a = Math.PI * 2) => new T.TorusGeometry(r, t, 6, n, a);

// ---------- 渲染器 ----------
const canvas = document.getElementById('stage');
const gl = X.gl = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
gl.autoClear = false;
const scene = X.scene = new T.Scene();
const cam = X.cam = new T.PerspectiveCamera(32, 1, .3, 260);
const FOG = new T.Color(.118, .046, .118);
scene.fog = new T.FogExp2(FOG, .0135);

// 所有着色器共用的参数
const U = X.U = {
  uTime: { value: 0 }, uPx: { value: 900 }, uPower: { value: 1 }, uOn: { value: 0 }, uFrost: { value: .8 },
  uWF: { value: new T.Vector3(1, 0, 0) }, uWS: { value: new T.Vector3(1, 0, 0) },
  uSway: { value: new T.Vector2() }, uPulse: { value: new T.Vector3(0, 0, 0) }, uSpin: { value: 0 },
  uFall: { value: 0 }, uWind: { value: new T.Vector2() }, uSnow: { value: .5 }, uFocus: { value: new T.Vector3() },
  uAurora: { value: null }, uFog: { value: FOG }
};
X.NOISE = `
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}`;

// ---------- 极光：先画进一张小图，再贴到天空，手机也跑得动 ----------
const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), qs = new T.Scene(); quad.frustumCulled = false; qs.add(quad);
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pass = (fs, uniforms, extra) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, ...extra });
const blit = X.blit = (mat, rt) => { quad.material = mat; gl.setRenderTarget(rt); gl.render(qs, flat); };
const auroraRT = new T.WebGLRenderTarget(X.small ? 512 : 768, X.small ? 160 : 256, { type: T.HalfFloatType, depthBuffer: false, wrapS: T.RepeatWrapping });
U.uAurora.value = auroraRT.texture;
const auroraMat = pass(`varying vec2 v;uniform float uTime;${X.NOISE}
void main(){
  float az=v.x*6.28318,el=v.y*1.35+.02;vec3 d=vec3(cos(az)*cos(el),sin(el),sin(az)*cos(el));
  vec3 sum=vec3(0.);float t=uTime*.022;
  for(int i=0;i<26;i++){
    float k=float(i)/26.;float h=1.+k*.75;
    vec2 p=d.xz/(d.y+.16)*h*1.05;
    vec2 q=p+vec2(vn(p*.9+t)*1.5,vn(p*.8-t*1.3+7.)*1.5);
    float n=vn(q*vec2(.95,.7)+vec2(t*1.4,0.));
    float ridge=pow(1.-abs(n*2.-1.),11.);
    float ray=.55+.45*vn(q*9.+t*6.);
    vec3 c=mix(vec3(.16,.95,.62),vec3(.95,.26,.62),smoothstep(.02,.42,k));
    c=mix(c,vec3(.42,.20,.95),smoothstep(.45,1.,k));
    sum+=c*ridge*ray*exp(-k*2.3)*smoothstep(0.,.05,k+.02);
  }
  float fade=smoothstep(.02,.2,el)*smoothstep(1.4,.75,el);
  gl_FragColor=vec4(sum*.23*fade,1.);
}`, { uTime: U.uTime });
let auroraTick = 0;

const skyVS = 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}';
const sky = new T.Mesh(new T.SphereGeometry(1, 32, 24), new T.ShaderMaterial({
  side: T.BackSide, depthWrite: false, depthTest: false, vertexShader: skyVS, uniforms: { uAurora: U.uAurora, uTime: U.uTime },
  fragmentShader: `varying vec3 d;uniform sampler2D uAurora;uniform float uTime;${X.NOISE}
void main(){vec3 n=normalize(d);float y=max(n.y,0.);
  vec3 c=mix(vec3(.300,.098,.165),vec3(.125,.048,.150),smoothstep(0.,.16,y));
  c=mix(c,vec3(.030,.018,.082),smoothstep(.10,.36,y));
  c=mix(c,vec3(.008,.008,.038),smoothstep(.3,.8,y));
  float az=atan(n.z,n.x)/6.28318;
  float cl=fbm(vec2(az*34.,y*22.-uTime*.004));
  c+=vec3(.20,.065,.095)*smoothstep(.5,.85,cl)*exp(-y*9.);
  c+=texture2D(uAurora,vec2(az,(asin(y)-.02)/1.35)).rgb;
  vec3 m=normalize(vec3(.176,.236,-.955));float a=dot(n,m);
  float disc=smoothstep(.99952,.99964,a);
  vec2 mp=(n.xy-m.xy)*42.;
  c+=disc*vec3(1.12,.90,.80)*(.50+.75*smoothstep(.15,.75,fbm(mp*1.9+3.)));
  c+=vec3(.60,.36,.42)*(pow(max(a,0.),900.)*.5+pow(max(a,0.),70.)*.13);
  gl_FragColor=vec4(c,1.);}`
}));
sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

// 星星
{
  const n = 1500, p = [], s = [];
  for (let i = 0; i < n; i++) { const a = R() * 6.283, y = .06 + .94 * R() ** 1.15, r = Math.sqrt(Math.max(0, 1 - y * y)); p.push(Math.cos(a) * r, y, Math.sin(a) * r); s.push(R() ** 5 * 3.1 + .9, R()); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('s', new T.Float32BufferAttribute(s, 2));
  const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, uniforms: { uTime: U.uTime, uDpr: X.dprU = { value: 1 } },
    vertexShader: 'attribute vec2 s;uniform float uTime,uDpr;varying float a;varying float h;void main(){vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;h=s.y;a=(.5+.5*sin(uTime*(.6+s.y*2.)+s.y*60.))*.6+.4;a*=smoothstep(.05,.3,position.y);gl_PointSize=(s.x+.8)*uDpr;}',
    fragmentShader: 'varying float a,h;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(vec3(1.,.86,.9),vec3(.8,.86,1.),h)*a*smoothstep(1.,.1,d)*.95,1.);}' }));
  m.frustumCulled = false; m.renderOrder = -9; scene.add(m);
}

// ---------- 灯光与反射环境 ----------
scene.add(new T.HemisphereLight(0x7a62b8, 0x4a2450, .62));
const moon = new T.DirectionalLight(0xd9c2ff, .8); moon.position.set(9, 12, -10); scene.add(moon);
const key = new T.DirectionalLight(0xffb9a0, .30); key.position.set(-6, 6, 12); scene.add(key);
const glow = X.glow = new T.PointLight(0xffa860, 34, 26, 1.7); glow.position.set(0, 2.3, 0); scene.add(glow);
{
  const e = new T.Scene();
  e.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying float y;void main(){y=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float y;void main(){vec3 c=mix(vec3(.50,.17,.30),vec3(.06,.045,.18),smoothstep(-.05,.6,y));c=mix(vec3(.34,.22,.36),c,smoothstep(-.35,.0,y));gl_FragColor=vec4(c,1.);}' })));
  const b = (c, k, x, y, z, s, sy = s) => { const m = new T.Mesh(new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); m.scale.set(s, sy, s); e.add(m); };
  b('#fff0e0', 9, -8, 9, 10, 2.1, 3); b('#ffb0c8', 5, 11, 4, 6, 1.2, 3); b('#8fe8d0', 2.4, 4, 13, -10, 4, 1.4);
  for (let i = 0; i < 60; i++) { const a = R() * 6.283, y = R() * 12 - 4; b(['#ffc27a', '#ffd9a8', '#ff8f9c'][i % 3], 16, Math.cos(a) * 14, y, Math.sin(a) * 14, .16 + R() * .22); }
  const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(e, .012).texture; pm.dispose();
}
const std = X.std = new T.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: 0, envMapIntensity: .45 });
const shiny = X.shiny = new T.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .35, envMapIntensity: .9 });
const lit = X.lit = (c, k) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) });

// ---------- 雪原 ----------
const lamps = X.lamps = [[-6.7, .9], [6.6, -1.6], [-4.8, -6], [4.9, -6.4]];
const groundY = X.groundY = (x, z) => { const r = Math.hypot(x, z); return X.smooth(8, 26, r) * (.7 * Math.sin(x * .21 + 1.3) * Math.cos(z * .17) + .5 * Math.sin(x * .09 - z * .13)) + .10 * Math.exp(-r * r / 3); };
{
  const rings = 90, seg = 128, p = [], id = [];
  for (let i = 0; i <= rings; i++) { const r = 95 * (i / rings) ** 1.9; for (let j = 0; j <= seg; j++) { const a = j / seg * 6.283185, x = Math.cos(a) * r, z = Math.sin(a) * r; p.push(x, groundY(x, z), z); } }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; id.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals();
  scene.add(X.ground = new T.Mesh(g, new T.ShaderMaterial({
    uniforms: { uTime: U.uTime, uPower: U.uPower, uFog: U.uFog, uWS: U.uWS, uLamp: { value: lamps.map(l => new T.Vector2(...l)) } },
    vertexShader: 'varying vec3 p,n;void main(){p=position;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader: `varying vec3 p,n;uniform float uTime,uPower;uniform vec3 uFog,uWS;uniform vec2 uLamp[4];${X.NOISE}
float step1(vec2 q,float len,float off){ // 一串脚印
  float i=floor(q.y/.46+off);float s=mod(i,2.)*2.-1.;vec2 c=vec2(s*.115,(i-off+.5)*.46);vec2 e=(q-c)/vec2(.068,.155);
  float w=smoothstep(3.0,3.4,q.y)*smoothstep(13.5,10.,q.y);return (1.-smoothstep(.55,1.15,length(e)))*w;}
void main(){
  float r=length(p.xz);vec3 V=normalize(cameraPosition-p);float dist=length(cameraPosition-p);
  float near=smoothstep(30.,6.,dist);
  vec2 e=vec2(.05,0.);vec2 q=p.xz*1.7;
  float b0=fbm(q),bx=fbm(q+e),bz=fbm(q+e.yx);
  vec3 N=normalize(n+vec3(b0-bx,0.,b0-bz)*4.2*(.25+.75*near));
  float f1=step1(vec2(p.x-1.02-.10*sin(p.z*.5),p.z),0.,.0),f2=step1(vec2(p.x-1.62-.12*sin(p.z*.42+.6),p.z),0.,.35);
  float f=max(f1,f2);
  N=normalize(N+vec3(0.,0.,dFdy(f))*.6);
  vec3 L=normalize(vec3(9.,12.,-10.));
  vec3 alb=vec3(.86,.83,.93);
  vec3 c=mix(vec3(.034,.022,.080),vec3(.066,.040,.112),N.y)+vec3(.17,.125,.27)*pow(max(dot(N,L),0.),1.6)*.50;
  vec3 warm=vec3(1.,.50,.235);
  float tr=dot(uWS,vec3(1.,.45,.8));
  vec3 toT=normalize(vec3(-p.x,1.7,-p.z));
  c+=warm*uPower*tr*(1.55*exp(-r*.40)*(.45+.75*max(dot(N,toT),0.)));
  for(int i=0;i<4;i++){float d=length(p.xz-uLamp[i]);c+=vec3(1.,.56,.30)*.62*exp(-d*d*.55);c+=vec3(1.,.56,.30)*.10*exp(-d*.7);}
  c*=1.-.62*smoothstep(1.9,.1,r)*uWS.x;
  c*=1.-.45*exp(-pow(length(p.xz-vec2(3.02,1.75)),2.)*2.6);
  float tk=abs(r-4.35);c*=1.-.34*smoothstep(.42,.16,tk);
  c*=1.-f*.52;
  c*=alb;
  vec2 cell=p.xz*34.;float h=hash(floor(cell));float sp=step(.978,h)*smoothstep(.93,1.,fract(h*91.+dot(V,vec3(17.,9.,13.))*1.5+uTime*.03))*smoothstep(.5,.1,length(fract(cell)-.5));
  c+=sp*smoothstep(20.,8.,dist)*(vec3(.8,.7,1.)*.7+warm*3.*exp(-r*.3));
  float fg=1.-exp(-pow(dist*.0165,2.));
  c=mix(c,uFog*1.35,fg);
  gl_FragColor=vec4(c,1.);}`
  })));
}

// ---------- 远处的雪松林 ----------
{
  const b = new Bag(), layers = 7;
  const g = new T.BufferGeometry(), p = [], c = [], dark = col('#1d3140'), mid = col('#5d5a86'), snow = col('#e9d9f0');
  for (let l = 0; l < layers; l++) {
    const t = l / layers, y = .08 + t * .78, r = .21 * (1 - t) ** .85 + .02, h = .30 - t * .10, n = 11;
    for (let j = 0; j < n; j++) {
      const pt = k => { const a = (k % n) / n * 6.283 + l, jr = r * (.78 + .44 * (((k % n) * 7 + l * 5) % 5) / 5); return [Math.cos(a) * jr, y - .035 * (((k % n) * 3 + l) % 3), Math.sin(a) * jr]; };
      const A = pt(j), B = pt(j + 1), C = [0, y + h, 0];
      p.push(...B, ...A, ...C); const k1 = R(), k2 = R();
      const ca = dark.clone().lerp(snow, k1 * k1 * .8), cb = dark.clone().lerp(snow, k2 * k2 * .8), cc = mid.clone().lerp(snow, .55 + .45 * t);
      c.push(cb.r, cb.g, cb.b, ca.r, ca.g, ca.b, cc.r, cc.g, cc.b);
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
  const spots = []; const n = X.small ? 260 : 420;
  while (spots.length < n) { const a = R() * 6.283, r = 27 + 46 * R() ** 1.3, x = Math.sin(a) * r, z = -Math.cos(a) * r; const deg = ((a * 57.3 + 180) % 360) - 180; if (r < 58 && (Math.abs(deg + 21) < 15 || Math.abs(deg - 20) < 14 || Math.abs(deg - 80) < 9 || Math.abs(deg + 80) < 14)) continue; spots.push([x, z, r]); }
  const m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T.DoubleSide, envMapIntensity: .25 }), n), o = new T.Object3D();
  spots.forEach(([x, z, r], i) => { o.position.set(x, groundY(x, z) - .4, z); const s = 5 + R() * 5.5 + (r > 50 ? 3 : 0); o.scale.set(s * (.85 + R() * .4), s, s * (.85 + R() * .4)); o.rotation.y = R() * 6; o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.frustumCulled = false; scene.add(m);
}

// ---------- 童话小镇 ----------
const park = X.park = [];
const place = (g, deg, r, face = 0) => { park.push({ g, deg, r, face }); scene.add(g); };
const W1 = '#a98bb0', W2 = '#8d6f9c', ROOF = '#7a2a57', ROOF2 = '#4a2f73', SNOW = '#f1e6f7', GOLD = '#e0ac66', WOOD = '#5d3444';
const winMat = lit('#ffb45e', 3.1), warmBulb = lit('#ffc57e', 5);

{ // 城堡
  const g = new T.Group(), b = new Bag(), w = new Bag();
  const tower = (x, z, r, h, rh, roof) => {
    b.add(cyl(r, r * 1.08, h), W1, x, h / 2, z).add(cyl(r * 1.24, r * 1.02, .45), W2, x, h, z).add(cone(r * 1.4, rh, 16), roof, x, h + .2 + rh / 2, z)
      .add(cone(r * .8, rh * .56, 16), SNOW, x, h + .25 + rh * .735, z).add(ball(.12, 8), GOLD, x, h + .25 + rh, z);
    for (let k = 0; k < 3; k++) { const y = h * (.42 + k * .2); if (y > h - .5) continue; w.add(box(r * .42, r * .72, .1), '#fff', x, y, z + r * 1.03).add(cyl(r * .21, r * .21, .1, 12), '#fff', x, y + r * .36, z + r * 1.03, { rx: Math.PI / 2 }); }
  };
  b.add(box(8.6, 4.4, 4), W2, 0, 2.2, 0).add(box(5, 6.6, 3.4), W1, 0, 3.3, -.4).add(cone(3.7, 2.6, 4), ROOF, 0, 7.9, -.4, { ry: Math.PI / 4, s: [1, 1, .72] }).add(cone(2.1, 1.48, 4), SNOW, 0, 8.5, -.4, { ry: Math.PI / 4, s: [1, 1, .72] });
  for (let i = 0; i < 9; i++) b.add(box(.52, .5, .5), W1, -4 + i, 4.6, 1.8).add(box(.56, .12, .54), SNOW, -4 + i, 4.9, 1.8);
  tower(-4.5, 1.4, 1, 6.2, 2.9, ROOF2); tower(4.5, 1.4, 1, 6.2, 2.9, ROOF2); tower(-2.3, -1.6, .85, 9, 3.1, ROOF); tower(2.5, -1.8, .8, 8.2, 2.8, ROOF); tower(.1, -2.2, 1.05, 11, 3.6, ROOF2);
  w.add(cyl(.72, .72, .1, 24), '#fff', 0, 5.2, 1.36, { rx: Math.PI / 2 }).add(box(1.5, 1.7, .1), '#fff', 0, .9, 2.04).add(cyl(.75, .75, .1, 20), '#fff', 0, 1.75, 2.04, { rx: Math.PI / 2 });
  for (const x of [-3, -1.8, 1.8, 3]) w.add(box(.42, .9, .1), '#fff', x, 2.7, 2.04).add(cyl(.21, .21, .1, 12), '#fff', x, 3.15, 2.04, { rx: Math.PI / 2 });
  for (let i = 0; i < 8; i++) b.add(box(.05, 1.4, .06), W2, 0, 5.2, 1.44, { rz: i * Math.PI / 8 });
  g.add(b.mesh(std), w.mesh(winMat)); g.scale.setScalar(1.05); place(g, -24, 50);
}
{ // 摩天轮
  const g = new T.Group(), s = new Bag(), rim = new Bag(), wheel = X.wheel = new T.Group(), n = 14, r = 5.4;
  for (const z of [-.75, .75]) for (const x of [-1, 1]) s.add(cyl(.12, .16, 8.2, 8), GOLD, x * 1.75, 3.6, z, { rz: x * .44 });
  s.add(box(6, .5, 3.4), W2, 0, .1, 0).add(box(6.1, .16, 3.5), SNOW, 0, .42, 0);
  for (const z of [-.5, .5]) { rim.add(tor(r, .09, 64), GOLD, 0, 0, z).add(tor(r * .55, .05, 48), GOLD, 0, 0, z); for (let i = 0; i < n; i++) rim.add(cyl(.035, .035, r * 2, 5), GOLD, 0, 0, z, { rz: i * Math.PI / n }); }
  rim.add(cyl(.45, .45, 1.6, 16), ROOF, 0, 0, 0, { rx: Math.PI / 2 });
  wheel.add(rim.mesh(shiny));
  const p = [], c = []; for (let i = 0; i < 84; i++) { const a = i / 84 * 6.283; p.push(Math.cos(a) * r, Math.sin(a) * r, .62); const k = col(i % 3 ? '#ffbe74' : '#ff7f9f'); c.push(k.r * 2.6, k.g * 2.6, k.b * 2.6); }
  for (let i = 0; i < n; i++) for (let k = 2; k < 7; k++) { const a = i / n * 6.283; p.push(Math.cos(a) * r * k / 7.6, Math.sin(a) * r * k / 7.6, .58); c.push(1.7, .95, .5); }
  X.bulbs = (p, c, size) => { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setAttribute('c', new T.Float32BufferAttribute(c, 3));
    return new T.Points(q, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uPx: U.uPx, uTime: U.uTime, s: { value: size } },
      vertexShader: 'attribute vec3 c;uniform float uPx,s,uTime;varying vec3 k;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=max(2.,s*uPx/-m.z);float h=fract(dot(position,vec3(3.1,7.7,1.3)));k=c*(.72+.28*sin(uTime*(1.+h*2.)+h*40.));}',
      fragmentShader: 'varying vec3 k;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(k*(exp(-d*d*14.)*1.5+exp(-d*3.6)*.34)*(1.-d),1.);}' })); };
  wheel.add(X.bulbs(p, c, .62)); wheel.position.y = 7.1; g.add(s.mesh(std), wheel);
  X.cabins = []; for (let i = 0; i < n; i++) { const k = new Bag().add(box(.95, .7, .95), [ROOF, '#c98a94', ROOF2, '#d9a066'][i % 4], 0, -.75, 0).add(cone(.78, .45, 4), SNOW, 0, -.12, 0, { ry: Math.PI / 4 }).mesh(std), l = new T.Mesh(box(.72, .3, .98), winMat); l.position.y = -.62; k.add(l); g.add(k); X.cabins.push({ m: k, a: i / n * 6.283, r }); }
  g.scale.setScalar(1.12); place(g, 23, 48);
}
{ // 旋转木马
  const g = new T.Group(), s = new Bag(), top = X.carousel = new T.Group(), t = new Bag(), p = [], c = [];
  s.add(cyl(3.2, 3.4, .5, 28), W2, 0, .2, 0).add(cyl(3.1, 3.1, .1, 28), SNOW, 0, .5, 0).add(cyl(.6, .7, 3.4, 16), GOLD, 0, 2, 0);
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; const w = new T.ConeGeometry(3.6, 1.7, 2, 1, true, a, 6.283 / 16); t.add(w, i % 2 ? ROOF : SNOW, 0, 4.4, 0); p.push(Math.sin(a) * 3.5, 3.5, Math.cos(a) * 3.5); c.push(2.8, 1.6, .75); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, x = Math.cos(a) * 2.5, z = Math.sin(a) * 2.5, y = 1.5 + .35 * Math.sin(i * 2.1); t.add(cyl(.04, .04, 3, 6), GOLD, x, 2, z).add(ball(.42, 10), SNOW, x, y, z, { ry: -a, s: [.6, .62, 1.1] }).add(cyl(.13, .2, .6, 8), SNOW, x - Math.sin(a) * .42, y + .36, z + Math.cos(a) * .42).add(ball(.2, 8), SNOW, x - Math.sin(a) * .56, y + .68, z + Math.cos(a) * .56); }
  t.add(ball(.24, 10), GOLD, 0, 5.4, 0); top.add(t.mesh(new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .7, envMapIntensity: .5 })), X.bulbs(p, c, .6)); g.add(s.mesh(std), top); place(g, 80, 36);
}
{ // 小村庄
  const g = new T.Group(), b = new Bag(), w = new Bag();
  for (const [x, z, s, ry, c] of [[-5, 0, 1.15, .3, WOOD], [0, -2.4, 1.4, -.1, '#6d3b52'], [5.2, .4, 1, -.35, '#54375e']]) {
    const C = Math.cos(ry), S = Math.sin(ry), at = (u, y, v) => [x + (u * C + v * S) * s, y * s, z + (-u * S + v * C) * s];
    b.add(box(3, 2, 2.6), c, ...at(0, 1, 0), { ry, s }).add(cyl(.02, 2.25, 1.7, 4), SNOW, ...at(0, 2.8, 0), { ry: ry + Math.PI / 4, s: [s * 1.08, s, s] }).add(box(.4, 1.1, .4), W2, ...at(.8, 3.2, -.3), { ry, s });
    w.add(box(.5, .6, .06), '#fff', ...at(-.9, 1.1, 1.32), { ry, s }).add(box(.5, .6, .06), '#fff', ...at(.9, 1.1, 1.32), { ry, s }).add(box(.5, 1, .06), '#fff', ...at(0, .6, 1.32), { ry, s });
  }
  g.add(b.mesh(std), w.mesh(winMat)); place(g, -80, 34);
}
X.placePark = aspect => { const k = aspect < .8 ? .42 : aspect < 1.25 ? .74 : 1; for (const o of park) { const d = (Math.abs(o.deg) < 45 ? o.deg * k : o.deg) / 57.3, x = Math.sin(d) * o.r, z = -Math.cos(d) * o.r; o.g.position.set(x, groundY(x, z) - .25, z); o.g.rotation.y = -d; } };

{ // 热气球
  const g = X.balloon = new T.Group(), b = new Bag(), prof = []; for (let i = 0; i <= 14; i++) { const t = i / 14; prof.push(new T.Vector2(Math.max(.001, Math.sin(Math.PI * Math.min(1, t * .93 + .0)) ** .8 * 1.55 * (t < .5 ? 1 - .28 * (1 - t * 2) : 1) + (t < .05 ? .28 : 0)), t * 3.6)); }
  for (let i = 0; i < 12; i++) b.add(new T.LatheGeometry(prof, 3, i / 12 * 6.283, 6.283 / 12), i % 2 ? '#f0d3cf' : '#8c2a50', 0, 0, 0);
  b.add(box(.6, .45, .6), WOOD, 0, -1.05, 0); for (const x of [-.26, .26]) for (const z of [-.26, .26]) b.add(cyl(.015, .015, 1.05, 4), GOLD, x, -.4, z);
  const f = new T.Mesh(ball(.16, 10), lit('#ffb060', 6)); f.position.y = -.42; f.scale.y = 1.7; g.add(b.mesh(new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .8, emissive: 0x5a1f20, envMapIntensity: .6 })), f); g.scale.setScalar(.95); scene.add(g);
}
{ // 圣诞老人的雪橇：剪影贴图
  const c = document.createElement('canvas'); c.width = 1024; c.height = 192; const x = c.getContext('2d'); x.fillStyle = x.strokeStyle = '#fff'; x.lineCap = x.lineJoin = 'round';
  const line = (w, ...p) => { x.lineWidth = w; x.beginPath(); p.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.stroke(); };
  for (let i = 0; i < 4; i++) { x.save(); x.translate(430 + i * 140, 92 - i * 9); x.beginPath(); x.ellipse(0, 0, 36, 14, -.06, 0, 7); x.fill();
    line(13, [28, -4], [48, -30]); x.beginPath(); x.ellipse(57, -36, 14, 7, .35, 0, 7); x.fill(); line(4, [48, -40], [38, -60], [46, -74]); line(4, [40, -58], [26, -64]); line(4, [52, -42], [54, -62], [66, -72]); line(3, [54, -60], [44, -70]);
    line(6, [26, 6], [48, 22], [64, 20]); line(6, [20, 8], [36, 32], [50, 36]); line(6, [-26, 6], [-46, 26], [-62, 24]); line(6, [-20, 8], [-30, 34], [-46, 42]); line(4, [-34, -6], [-44, -14]); x.restore(); }
  line(3, [200, 88], [430, 84], [850, 58]);
  x.beginPath(); x.moveTo(60, 70); x.quadraticCurveTo(64, 130, 110, 134); x.lineTo(190, 134); x.quadraticCurveTo(222, 130, 226, 92); x.quadraticCurveTo(204, 112, 176, 104); x.lineTo(112, 102); x.quadraticCurveTo(92, 96, 84, 60); x.closePath(); x.fill();
  line(6, [70, 154], [214, 154], [244, 142], [248, 126]); line(4, [104, 134], [100, 154]); line(4, [180, 134], [184, 154]);
  x.beginPath(); x.ellipse(152, 86, 24, 26, 0, 0, 7); x.fill(); x.beginPath(); x.arc(156, 52, 13, 0, 7); x.fill(); x.beginPath(); x.moveTo(143, 48); x.lineTo(136, 24); x.lineTo(168, 42); x.fill(); line(8, [164, 80], [196, 82]); x.beginPath(); x.arc(108, 80, 26, 0, 7); x.fill();
  const t = new T.CanvasTexture(c); X.sleigh = new T.Mesh(new T.PlaneGeometry(9.4, 1.76), new T.MeshBasicMaterial({ map: t, color: new T.Color(.020, .008, .035), transparent: true, depthWrite: false, fog: false, side: T.DoubleSide })); X.sleigh.visible = false; scene.add(X.sleigh);
}

// ---------- 路灯 ----------
const posts = lamps.map(([x, z]) => {
  const g = new T.Group(), h = 1.4, INK = '#3a2436';
  g.add(new Bag().add(cyl(.032, .05, h, 8), INK, 0, h / 2, 0).add(cyl(.10, .13, .16, 10), INK, 0, .1, 0).add(cone(.18, .15, 6), INK, 0, h + .41, 0).add(cone(.135, .09, 6), SNOW, 0, h + .475, 0).add(cyl(.11, .085, .05, 6), INK, 0, h + .03, 0).mesh(shiny),
    new Bag().add(cyl(.11, .08, .26, 6), '#fff', 0, h + .19, 0).mesh(lit('#ffbd70', 3.6)), X.bulbs([0, h + .19, 0], [1.5, .8, .4], 1.5));
  g.position.set(x, 0, z); scene.add(g); return g;
});
// 转到镜头和树之间的路灯先收起来，免得挡住树
X.hideLamps = (cx, cz) => posts.forEach((g, i) => { const [x, z] = lamps[i], d = (x * cx + z * cz) / Math.hypot(x, z), k = 1 - X.smooth(.80, .90, d); g.visible = k > .01; g.scale.setScalar(Math.max(k, .01)); });

// ---------- 环形铁轨和小火车 ----------
const TR = 4.35;
{
  const b = new Bag(); b.add(tor(TR - .11, .016, 120), '#8f7f95', 0, .035, 0, { rx: Math.PI / 2 }).add(tor(TR + .11, .016, 120), '#8f7f95', 0, .035, 0, { rx: Math.PI / 2 });
  for (let i = 0; i < 84; i++) { const a = i / 84 * 6.283; b.add(box(.36, .025, .08), WOOD, Math.cos(a) * TR, .012, Math.sin(a) * TR, { ry: -a }); }
  scene.add(b.mesh(shiny));
  X.train = [];
  const wheelz = (k, xs, r = .085) => { for (const x of xs) for (const z of [-.125, .125]) k.add(cyl(r, r, .03, 14), '#2a1a28', x, r + .03, z, { rx: Math.PI / 2 }).add(cyl(r * .4, r * .4, .036, 8), GOLD, x, r + .03, z, { rx: Math.PI / 2 }); };
  const RED = '#a01d3e', INK = '#2c1c30';
  { // 车头
    const k = new Bag(), w = new Bag(); wheelz(k, [-.24, 0, .22], .095);
    k.add(box(.78, .07, .27), INK, 0, .2, 0).add(cyl(.135, .135, .5, 20), RED, .13, .37, 0, { rz: Math.PI / 2 }).add(cyl(.142, .142, .035, 20), GOLD, .3, .37, 0, { rz: Math.PI / 2 }).add(cyl(.142, .142, .035, 20), GOLD, .02, .37, 0, { rz: Math.PI / 2 }).add(cyl(.12, .12, .03, 20), INK, .39, .37, 0, { rz: Math.PI / 2 })
      .add(cyl(.045, .04, .2, 12), INK, .27, .56, 0).add(cyl(.075, .045, .08, 12), GOLD, .27, .68, 0).add(ball(.06, 10), GOLD, .08, .52, 0).add(box(.27, .4, .29), RED, -.23, .43, 0).add(box(.34, .035, .36), INK, -.23, .645, 0).add(box(.32, .025, .34), SNOW, -.23, .672, 0).add(cone(.16, .16, 4), INK, .45, .15, 0, { rz: -Math.PI / 2, ry: 0, s: [.6, 1, 1.1] });
    w.add(box(.14, .14, .3), '#fff', -.23, .49, 0).add(ball(.042, 10), '#fff', .42, .45, 0);
    const g = new T.Group(); g.add(k.mesh(shiny), w.mesh(winMat)); scene.add(g); X.train.push({ g, o: 0 });
  }
  [['#2f5b4c', 0], ['#b98a4e', 1], ['#a01d3e', 0]].forEach(([c, open], i) => {
    const k = new Bag(), w = new Bag(), g = new T.Group(); wheelz(k, [-.2, .2]); k.add(box(.66, .05, .26), INK, 0, .19, 0).add(cyl(.012, .012, .2, 5), INK, .4, .18, 0, { rz: Math.PI / 2 });
    if (open) { k.add(box(.62, .15, .28), c, 0, .28, 0).add(box(.2, .2, .2), '#f0dcd4', -.17, .42, 0, { ry: .3 }).add(box(.21, .21, .04), RED, -.17, .42, 0, { ry: .3 }).add(box(.17, .15, .17), '#8c2a50', .06, .4, .02, { ry: -.2 }).add(ball(.09, 12), GOLD, .22, .41, 0); }
    else { k.add(box(.62, .3, .28), c, 0, .36, 0).add(box(.68, .035, .34), INK, 0, .525, 0).add(box(.66, .028, .32), SNOW, 0, .555, 0).add(box(.63, .02, .29), GOLD, 0, .25, 0); for (const x of [-.2, 0, .2]) w.add(box(.12, .13, .29), '#fff', x, .4, 0); g.add(w.mesh(winMat)); }
    g.add(k.mesh(shiny)); scene.add(g); X.train.push({ g, o: .79 * (i + 1) });
  });
  X.trainA = 1.05; X.trainV = 0;
  X.moveTrain = dt => { X.trainA -= dt * (.085 + X.trainV); X.trainV *= Math.exp(-dt * .8); for (const c of X.train) { const a = X.trainA + c.o / TR; c.g.position.set(Math.cos(a) * TR, .03, Math.sin(a) * TR); c.g.rotation.y = -a + Math.PI / 2; } };
}

// ---------- 一对共围一条围巾的雪人 ----------
{
  const root = X.snowmen = new T.Group(), RED = '#a01d3e';
  const make = (s, hat) => {
    const g = new T.Group(), b = new Bag(), coal = '#241726';
    b.add(ball(.40, 28), SNOW, 0, .36, 0, { s: [1, .92, 1] }).add(ball(.285, 26), SNOW, 0, .88, 0, { s: [1, .95, 1] }).add(ball(.215, 24), SNOW, 0, 1.27, 0);
    for (const y of [.80, .92, 1.03]) b.add(ball(.024, 8), coal, 0, y, .283 - Math.abs(y - .9) * .25);
    b.add(ball(.024, 8), coal, -.075, 1.32, .198).add(ball(.024, 8), coal, .075, 1.32, .198).add(cone(.034, .2, 8), '#e2793a', 0, 1.27, .29, { rx: Math.PI / 2 });
    for (let i = -2; i <= 2; i++) b.add(ball(.012, 6), coal, i * .034, 1.19 + Math.abs(i) * .012, .198);
    for (const x of [-.10, .10]) b.add(ball(.032, 8), '#f0a0ac', x * 1.25, 1.24, .172, { s: [1, .7, .4] });
    if (hat) b.add(cyl(.25, .25, .03, 20), coal, 0, 1.45, 0, { rz: .1 }).add(cyl(.155, .165, .26, 20), coal, -.012, 1.58, 0, { rz: .1 }).add(cyl(.17, .17, .055, 20), RED, 0, 1.485, 0, { rz: .1 });
    else b.add(ball(.225, 18), '#c25a78', 0, 1.36, -.02, { s: [1, .72, 1] }).add(tor(.205, .038, 24), SNOW, 0, 1.37, 0, { rx: Math.PI / 2 }).add(ball(.062, 10), SNOW, 0, 1.55, -.02);
    b.add(tor(.185, .055, 26), RED, 0, 1.075, 0, { rx: Math.PI / 2, s: [1, 1, 1.15] });
    const out = hat ? -1 : 1; b.add(cyl(.012, .02, .42, 5), WOOD, out * .43, 1.0, .02, { rz: -out * 1.05 }).add(cyl(.008, .012, .13, 5), WOOD, out * .56, 1.13, .02, { rz: -out * .3 });
    g.add(b.mesh(std)); g.scale.setScalar(s); return g;
  };
  const a = make(1, true), b = make(.88, false); a.position.x = -.37; b.position.set(.36, 0, .04); a.rotation.z = -.05; b.rotation.z = .07; X.snowA = a; X.snowB = b;
  const sc = new Bag(); const curve = new T.CatmullRomCurve3([[-.30, 1.06, .20], [-.12, .90, .27], [.10, .86, .27], [.30, .93, .22]].map(p => new T.Vector3(...p))); sc.add(new T.TubeGeometry(curve, 20, .05, 7), RED).add(box(.10, .30, .035), RED, -.44, .86, .27, { rz: .12 }).add(box(.10, .05, .04), SNOW, -.455, .745, .272, { rz: .12 });
  root.add(a, b, sc.mesh(std)); root.position.set(3.02, 0, 1.75); root.rotation.y = .38; scene.add(root);
}

// ---------- 小镇动画 ----------
let sleighT = X.calm ? 1e9 : 5, sleighGo = -1;
X.callSleigh = () => { if (sleighGo < 0) sleighGo = 0; };
X.sceneTick = (dt, t) => {
  if (!(auroraTick++ % (X.calm ? 1e6 : 3))) blit(auroraMat, auroraRT);
  if (!X.calm) {
    X.wheel.rotation.z += dt * .07; X.carousel.rotation.y += dt * .22; X.moveTrain(dt);
  }
  for (const c of X.cabins) { const a = c.a + X.wheel.rotation.z; c.m.position.set(Math.cos(a) * c.r, 7.1 + Math.sin(a) * c.r, 0); }
  const k = X.aspect < .8 ? .55 : 1; X.balloon.position.set((-9.2 + Math.sin(t * .05) * 1.2) * k, 8.6 + Math.sin(t * .23) * .5, -23); X.balloon.rotation.y = t * .06;
  sleighT -= dt; if (sleighT < 0 && sleighGo < 0) sleighGo = 0;
  if (sleighGo >= 0) {
    sleighGo += dt / 17; const u = sleighGo, s = X.sleigh, w = 46;
    X.camR ||= new T.Vector3(); X.camR.set(1, 0, 0).applyQuaternion(cam.quaternion); X.camF ||= new T.Vector3(); X.camF.set(0, 0, -1).applyQuaternion(cam.quaternion); X.camF.y = 0; X.camF.normalize();
    s.position.set(0, 9.6 + Math.sin(u * 3.1) * 2.2 + Math.sin(u * 24) * .25, 0).addScaledVector(X.camF, 30).addScaledVector(X.camR, (u - .5) * w); s.quaternion.copy(cam.quaternion); s.rotateZ(Math.cos(u * 3.1) * .16); s.visible = true;
    if (X.emit && !X.calm) for (let i = 0; i < 2; i++) X.emit(s.position.x - X.camR.x * (4 + R()), s.position.y - .5 + R() * .4, s.position.z - X.camR.z * (4 + R()), (R() - .5) * .4, -.3 * R(), 0, 2.2, 1.3, .55, .22, 2.4, .1, .3);
    if (u > 1) { sleighGo = -1; sleighT = 50; s.visible = false; }
  }
};

// ---------- 后期：辉光、暗角、色调 ----------
let main, mips = [], size = new T.Vector2(), dprScale = 1;
const px = { value: new T.Vector2() }, src = { value: null };
const bright = pass(`varying vec2 v;uniform sampler2D t;uniform vec2 px;void main(){vec3 s=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.);vec3 c=min(texture2D(t,v+o*px).rgb,vec3(9.));float l=max(c.r,max(c.g,c.b));s+=c*smoothstep(.62,1.7,l);}gl_FragColor=vec4(s*.25,1.);}`, { t: src, px });
const down = pass(`varying vec2 v;uniform sampler2D t;uniform vec2 px;void main(){vec3 s=texture2D(t,v).rgb*4.;s+=texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+vec2(px.x,-px.y)).rgb+texture2D(t,v+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(s/8.,1.);}`, { t: src, px });
const up = pass(`varying vec2 v;uniform sampler2D t;uniform vec2 px;void main(){vec3 s=texture2D(t,v+vec2(-px.x*2.,0.)).rgb+texture2D(t,v+vec2(px.x*2.,0.)).rgb+texture2D(t,v+vec2(0.,px.y*2.)).rgb+texture2D(t,v+vec2(0.,-px.y*2.)).rgb;s+=2.*(texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+vec2(px.x,-px.y)).rgb+texture2D(t,v+vec2(-px.x,px.y)).rgb);gl_FragColor=vec4(s/12.*.92,1.);}`, { t: src, px }, { blending: T.AdditiveBlending, transparent: true });
const comp = pass(`varying vec2 v;uniform sampler2D t,b;uniform float uTime,flash;${X.NOISE}
void main(){vec3 c=texture2D(t,v).rgb+texture2D(b,v).rgb*.20;vec2 q=v-.5;c*=1.-dot(q,q)*.75;c+=flash*vec3(.5,.2,.28)*(1.-dot(q,q));
c*=.74;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=clamp(c,0.,1.);
c=mix(dot(c,vec3(.3,.59,.11))*vec3(1.),c,1.12);c=max(c,0.);
c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
c+=(hash(v*913.+fract(uTime)*71.)-.5)*.016;gl_FragColor=vec4(c,1.);}`, { t: { value: null }, b: { value: null }, uTime: U.uTime, flash: X.flash = { value: 0 } });

X.resize = () => {
  const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, X.small ? 2 : 1.75) * dprScale;
  gl.setPixelRatio(d); gl.setSize(w, h, false); gl.getDrawingBufferSize(size); X.dprU.value = d; X.aspect = w / h;
  main?.dispose(); mips.forEach(m => m.dispose()); mips = [];
  main = new T.WebGLRenderTarget(size.x, size.y, { type: T.HalfFloatType, samples: d > 1.6 ? 2 : 4 });
  let a = size.x, b = size.y; for (let i = 0; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); mips.push(new T.WebGLRenderTarget(a, b, { type: T.HalfFloatType, depthBuffer: false })); }
  cam.aspect = w / h; U.uPx.value = size.y / (2 * Math.tan(cam.fov / 2 * Math.PI / 180)); X.placePark(w / h);
};
X.render = () => {
  gl.setRenderTarget(main); gl.clear(); gl.render(scene, cam);
  let s = main; mips.forEach((m, i) => { src.value = s.texture; px.value.set(1 / s.width, 1 / s.height); blit(i ? down : bright, m); s = m; });
  for (let i = mips.length - 1; i > 0; i--) { src.value = mips[i].texture; px.value.set(.5 / mips[i].width, .5 / mips[i].height); blit(up, mips[i - 1]); }
  comp.uniforms.t.value = main.texture; comp.uniforms.b.value = mips[0].texture; blit(comp, null);
};
// 帧率低时自动降低分辨率
let slow = 0, n = 0;
X.adapt = dt => { if (++n < 90) return; slow = slow * .97 + (dt > 1 / 34 ? .03 : 0); if (slow > .6 && dprScale > .55) { dprScale *= .82; slow = 0; n = 0; X.resize(); } };
}
