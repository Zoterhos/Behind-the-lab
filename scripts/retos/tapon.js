// Reto por niveles "What if someone pulled the ocean's plug?": el mar baja 200, 1.000, 8.000, 12.500 y 36.000 pies.
// Todo depende solo de t (segundos): __cuadro(t) dibuja un cuadro completo en #stage.
// Piezas: el remolino con el crucero (primer y último cuadro), la Tierra que se seca (shader sobre la textura), y un terreno
// 3D por nivel (estrecho de Bering, dorsal oceánica, Titanic y fosa) con un plano de agua que baja.
(() => {
const T = THREE, W = 1080, H = 1920;
const stage = document.getElementById('stage'), g = stage.getContext('2d');
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suave = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mez = (a, b, k) => a + (b - a) * k;
const frena = (x) => 1 - Math.pow(1 - cl(x), 3);
const azar = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

const K = window.__TIEMPOS = { espacio: 2.45, chorro: 4.84, n1: 6.18, anda: 8.05, n2: 10.5, sella: 11.9, n3: 14.1, n4: 18.1, seco: 20.05, n5: 22.1, baja: 25.3, fin: 28.43 };
const NIVEL = [[K.n1, '−200 FT', 'NEXT STOP: RUSSIA', '#38e1ff', .07], [K.n2, '−1,000 FT', 'MEDITERRANEAN: CUT OFF', '#5ee6a8', .16], [K.n3, '−8,000 FT', '40,000 MILES OF PEAKS', '#ffd23f', .36],
  [K.n4, '−12,500 FT', 'TITANIC: HIGH AND DRY', '#ff9a3d', .55], [K.n5, '−36,000 FT', 'ALMOST SEVEN MILES DOWN', '#ff4b5f', .97]];

const R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
R.setPixelRatio(1); R.setSize(W, H, false); R.outputColorSpace = T.LinearSRGBColorSpace;
const tex = {}, carga = new T.TextureLoader();
window.__listo = Promise.all(['tierra', 'nubes', 'luna'].map((n) => carga.loadAsync(`texturas/${n}.jpg`).then((x) => { x.wrapS = T.RepeatWrapping; x.anisotropy = 4; tex[n] = x; })))
  .then(() => document.fonts.load('900 60px Mont')).then(() => { hacerRemolino(); hacerTierra(); hacerSuelos(); });

const RUIDO = `
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n2(p);p=mat2(.8,.6,-.6,.8)*p*2.03+3.7;a*=.5;}return s;}
`;
const VS = 'varying vec3 n,w,o;varying vec2 u;void main(){u=uv;o=position;n=normalize(mat3(modelMatrix)*normal);vec4 z=modelMatrix*vec4(position,1.);w=z.xyz;gl_Position=projectionMatrix*viewMatrix*z;}';
const CIELO = (arriba, abajo, extra = '') => `varying vec3 o;uniform float t,rayo;${RUIDO}void main(){vec3 D=normalize(o);float y=max(D.y,0.);vec3 a=mix(${abajo},${arriba},pow(y,.55));vec2 q=D.xz/(D.y+.18);float f=fbm(q*1.1+vec2(t*.10,t*.05));${extra}gl_FragColor=vec4(a,1.);}`;
const mt = (color, ex = {}) => new T.MeshStandardMaterial(Object.assign({ color, roughness: .8, flatShading: true }, ex));
const pz = (p, ge, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const q = new T.Mesh(ge, typeof m === 'number' ? mt(m) : m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); p.add(q); return q; };
const pinta = (es, cam) => { R.render(es, cam); g.drawImage(R.domElement, 0, 0); };
const mira = (c, o) => { c.fov = o.fov || 52; c.position.set(o.x || 0, o.y || 3, o.z || 12); c.lookAt(o.mx || 0, o.my || 0, o.mz || 0); c.rotateZ(o.rz || 0); c.updateProjectionMatrix(); c.updateMatrixWorld(); };
const punto = (c, x, y, z) => { const v = new T.Vector3(x, y, z).project(c); return [(v.x + 1) * W / 2, (1 - v.y) * H / 2, c.position.distanceTo(new T.Vector3(x, y, z))]; };

// ------------------------------------------------------------ remolino
const HONDO = 11; // profundidad del embudo
const altura = (r) => -HONDO / (1 + Math.pow(r / 3.1, 1.9)) + HONDO / (1 + Math.pow(40 / 3.1, 1.9));
let V;
function crucero() {
  const c = new T.Group(), s = new T.Shape(); s.moveTo(-3.6, 1.0); s.lineTo(-3.3, 0); s.lineTo(3.0, 0); s.lineTo(4.3, 1.15); s.closePath();
  const ca = new T.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: true, bevelSize: .1, bevelThickness: .2, bevelSegments: 2 }); ca.translate(0, 0, -.75); pz(c, ca, 0xf6f8fb, 0, 0, 0);
  const fr = ca.clone(); fr.scale(1.005, .42, 1.02); pz(c, fr, 0x16386e, 0, -.03, 0); pz(c, new T.BoxGeometry(7.0, .1, 1.96), 0xe2453c, -.05, .55, 0);
  const ve = new T.MeshBasicMaterial({ color: 0x24507a }), lu = new T.MeshBasicMaterial({ color: 0xffdf8a });
  [[5.6, 1.5, -.5], [5.0, 1.4, -.6], [4.3, 1.25, -.75], [3.2, 1.1, -.9]].forEach(([l, a, x], i) => { const y = 1.35 + i * .42; pz(c, new T.BoxGeometry(l, .36, a), 0xffffff, x, y, 0); for (const z of [-1, 1]) { const n = Math.round(l / .34); for (let k = 0; k < n; k++) pz(c, new T.BoxGeometry(.19, .17, .03), azar(k + i * 9) > .35 ? lu : ve, x - l / 2 + .2 + k * (l - .3) / n, y + .02, z * (a / 2 + .015)); } });
  for (const x of [-1.9, -.7]) { pz(c, new T.CylinderGeometry(.24, .3, 1.1, 12), 0xe2453c, x, 3.3, 0, 0, 0, .18); pz(c, new T.CylinderGeometry(.26, .27, .25, 12), 0x1a1a24, x - .1, 3.85, 0, 0, 0, .18); }
  pz(c, new T.CylinderGeometry(.05, .05, 1.2, 6), 0xdfe6ee, 1.2, 3.1, 0); return c;
}
function hacerRemolino() {
  const es = new T.Scene(), cam = new T.PerspectiveCamera(52, W / H, .1, 400), u = { t: { value: 0 }, rayo: { value: 0 }, hondo: { value: HONDO } };
  es.add(new T.Mesh(new T.SphereGeometry(200, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: u, vertexShader: VS, fragmentShader: CIELO('vec3(.05,.08,.17)', 'vec3(.62,.50,.52)', 'a=mix(a,vec3(.06,.07,.13),smoothstep(.38,.66,f)*.85);a+=vec3(.7,.8,1.)*rayo*smoothstep(.35,.7,f);') })));
  const G = new T.RingGeometry(.25, 60, 220, 150); G.rotateX(-Math.PI / 2); const p = G.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), q = .25 + 59.75 * Math.pow(Math.max(0, r - .25) / 59.75, 2.1); p.setX(i, x / r * q); p.setZ(i, z / r * q); }
  es.add(new T.Mesh(G, new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide, vertexShader: `uniform float t,hondo;varying vec3 w;varying float rr,an,pe;${RUIDO}
float al(vec2 p){float r=length(p),a=atan(p.y,p.x);float y=-hondo/(1.+pow(r/3.1,1.9));float s=a*3.+log(r+.3)*7.+t*4.2;y+=sin(s)*.20*smoothstep(1.,4.,r)*smoothstep(30.,9.,r);y+=(n2(p*.55+t*.9)-.5)*1.3*smoothstep(6.,16.,r)+(n2(p*.2-t*.4)-.5)*2.*smoothstep(9.,22.,r);return y;}
void main(){vec2 p=position.xz;rr=length(p);an=atan(p.y,p.x);float y=al(p);vec3 q=vec3(p.x,y,p.y);float e=.06;pe=length(vec2(al(p+vec2(e,0.))-y,al(p+vec2(0.,e))-y))/e;w=q;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`,
    fragmentShader: `uniform float t,rayo;varying vec3 w;varying float rr,an,pe;${RUIDO}
void main(){float l=log(rr+.3);float s=an/6.28318;float g1=s*12.+l*13.+t*1.6,g2=s*26.+l*26.+t*3.3;
 // las vetas giran en espiral: ruido estirado a lo largo del giro (se mezcla en la costura del ángulo)
 float k=smoothstep(.44,.5,abs(s));vec2 a1=vec2(g1,l*3.+cos(an)*1.3),a2=vec2(l*13.+t*1.6+12.*s*(1.-k),sin(an)*2.);float f=mix(fbm(a1),fbm(vec2(l*9.+t*1.6,cos(an)*3.+sin(an)*3.)),k);float f2=n2(vec2(l*30.+t*4.+2.*f,cos(an)*5.+sin(an)*4.));
 float br=.5+.5*sin(an*3.+l*7.+t*4.2+f*3.);
 vec3 a=mix(vec3(.01,.10,.20),vec3(.03,.40,.52),f);a=mix(a,vec3(.16,.78,.82),br*.45*smoothstep(14.,2.,rr));
 float es=smoothstep(.56,.74,f+.16*br+.10*f2);a=mix(a,vec3(.93,.99,1.),es*.92*smoothstep(.7,2.,rr));
 a*=mix(1.,.30,smoothstep(3.4,.9,rr));a*=smoothstep(.15,1.5,rr);a+=vec3(.9,1.,1.)*smoothstep(.30,.0,abs(rr-1.75-.5*f))*.35;
 a+=vec3(.25,.35,.5)*rayo*.5;float d=length(w-cameraPosition);a=mix(a,vec3(.56,.50,.56),smoothstep(22.,62.,d)*.9);gl_FragColor=vec4(a,1.);}` })));
  // Al fondo, una hilera de icebergs y otra embarcación; a media distancia, el crucero.
  for (let i = 0; i < 9; i++) pz(es, new T.ConeGeometry(4 + 4 * azar(i), 7 + 8 * azar(i + 3), 6), mt(0x8fa6c4), -44 + i * 11, 1, -46 - 5 * azar(i + 6));
  const barco = crucero(), chico = crucero(); es.add(barco, chico); chico.scale.setScalar(.5);
  const restos = []; for (let i = 0; i < 26; i++) restos.push(pz(es, i % 3 ? new T.BoxGeometry(.7, .12, .2) : new T.TorusGeometry(.26, .1, 6, 14), [0xffd23f, 0x9a6a3c, 0xff6a3a, 0xf4f4f4][i % 4], 0, 0, 0));
  es.add(new T.HemisphereLight(0xdfe9ff, 0x2a5a70, 1.1)); const d = new T.DirectionalLight(0xfff0e0, 1.9); d.position.set(-8, 14, 10); es.add(d); V = { es, cam, u, barco, chico, restos };
}
function enEmbudo(o, r, a, t, alto, extra = 0) { const e = .05, x = Math.cos(a) * r, z = Math.sin(a) * r, y = -HONDO / (1 + Math.pow(r / 3.1, 1.9)), dy = (-HONDO / (1 + Math.pow((r + e) / 3.1, 1.9)) - y) / e; o.position.set(x, y + alto, z); const n = new T.Vector3(-Math.cos(a) * dy, 1, -Math.sin(a) * dy).normalize(), f = new T.Vector3(Math.sin(a), 0, -Math.cos(a)), l = new T.Vector3().crossVectors(f, n); o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(f, n, l)); o.rotateZ(extra); }
// Primer cuadro (tau = 0), al que también llega el último (tau = t - fin).
function extremo(tau) {
  const t = tau + 20, v = V; v.u.t.value = t; v.u.rayo.value = Math.max(0, Math.exp(-Math.abs(((tau + 5) % 1.3) - .62) * 22)) * .8;
  const r = 5.7 - .75 * tau - .12 * Math.max(0, tau) ** 2, a = 1.95 - .62 * tau; enEmbudo(v.barco, Math.max(1.2, r), a, t, .1, -.16 - .07 * tau + .03 * Math.sin(t * 3)); v.barco.scale.setScalar(.92); enEmbudo(v.chico, 9.5, 4.3 - .3 * tau, t, .3, .1);
  v.restos.forEach((m, i) => { const q = (((t * .22 + azar(i)) % 1) + 1) % 1, rr = 10.5 * Math.pow(1 - q, .8) + .8; enEmbudo(m, rr, azar(i + 9) * 6.28 - 5 * q * q - t * .5, t, .12); });
  mira(v.cam, { x: 1.2 * Math.sin(tau * .7), y: 10.6 - .55 * tau, z: 13.6 - .8 * tau, mx: 0, my: -2.9 - .25 * tau, mz: -.2, fov: 56, rz: .05 * Math.sin(tau * .9 + .5) }); pinta(v.es, v.cam); gotas(t, 46, 1); flotador(t, 840 + 60 * Math.sin(t * 1.3), 1800 + 24 * Math.sin(t * 2.4), 1.25, .3 * Math.sin(t * 1.9));
}
// ------------------------------------------------------------ la Tierra que se seca
let E;
function hacerTierra() {
  // Profundidad aproximada: cuanto más lejos de tierra firme, más hondo (mancha borrosa de los continentes). r = borrosa, g = casi nítida.
  const a = 1024, b = 512, c = document.createElement('canvas'); c.width = a; c.height = b; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(tex.tierra.image, 0, 0, a, b); const d = q.getImageData(0, 0, a, b), m = document.createElement('canvas'); m.width = a; m.height = b; const mq = m.getContext('2d'), md = mq.createImageData(a, b);
  for (let i = 0; i < a * b; i++) { const r = d.data[i * 4], gg = d.data[i * 4 + 1], z = d.data[i * 4 + 2], tierra = !(z > r * 1.18 && z > gg * 1.02) || r > 190; md.data.set([255, 255, 255, 255].map((x, k) => k < 3 ? (tierra ? 255 : 0) : 255), i * 4); } mq.putImageData(md, 0, 0);
  const s = document.createElement('canvas'); s.width = a; s.height = b; const sq = s.getContext('2d'); const capa = (bl, al) => { sq.globalAlpha = al; sq.filter = `blur(${bl}px)`; sq.drawImage(m, 0, 0); }; capa(2, 1); capa(9, .6); capa(26, .5); const tx = new T.CanvasTexture(s), t2 = new T.CanvasTexture(m); for (const x of [tx, t2]) x.wrapS = T.RepeatWrapping;
  const es = new T.Scene(), cam = new T.PerspectiveCamera(40, W / H, .02, 300), u = { t: { value: 0 }, rayo: { value: 0 }, dia: { value: tex.tierra }, nubes: { value: tex.nubes }, lun: { value: tex.luna }, cerca: { value: tx }, tie: { value: t2 }, seco: { value: 0 }, nub: { value: 1 }, sella: { value: 0 }, sol: { value: new T.Vector3(-.45, .5, .75).normalize() } };
  es.add(new T.Mesh(new T.SphereGeometry(140, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: u, vertexShader: VS, fragmentShader: `varying vec3 o;${RUIDO}void main(){vec3 D=normalize(o);vec3 a=vec3(.012,.018,.05)+vec3(.10,.06,.22)*smoothstep(.4,.8,fbm(D.xy*3.+2.))+vec3(.02,.11,.17)*smoothstep(.45,.85,fbm(D.yx*4.+7.));vec2 s0=D.xy*130.,s=floor(s0);a+=step(.965,h2(s+3.))*smoothstep(.34,.05,length(fract(s0)-.5));gl_FragColor=vec4(a,1.);}` })));
  const ti = new T.Mesh(new T.SphereGeometry(1, 160, 110), new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: `uniform sampler2D dia,nubes,cerca,tie;uniform float t,seco,nub,sella;uniform vec3 sol;varying vec3 n,w;varying vec2 u;${RUIDO}
void main(){vec3 N=normalize(n),V=normalize(cameraPosition-w);vec3 a=pow(texture2D(dia,u).rgb,vec3(.92))*1.55;float tr=smoothstep(.35,.65,texture2D(tie,u).r);vec2 q=u*vec2(2.,1.)*60.;float f=fbm(q),f2=fbm(q*4.);
 float hondo=1.-clamp(texture2D(cerca,u).r*1.25,0.,1.);hondo=clamp(hondo+(f-.5)*.45,0.02,1.);
 float se=smoothstep(hondo-.03,hondo+.03,seco*1.25);
 // el Mediterráneo (lon -6..36, lat 30..46) se queda con su agua: queda encerrado en el estrecho de Gibraltar
 float lon=(u.x-.5)*360.,lat=(u.y-.5)*180.;float med=step(-5.4,lon)*step(lon,42.)*step(30.,lat)*step(lat,47.5)*(1.-step(42.8,lat)*step(lon,2.))*(1.-step(lon,-.5)*step(38.5,lat));se*=mix(1.,smoothstep(.10,.03,hondo),med*sella);
 float gib=length(vec2((lon+5.9)*.8,lat-35.95));se=max(se,sella*smoothstep(1.0,.75,gib));
 vec3 fo=mix(vec3(.42,.27,.17),vec3(.80,.62,.40),f);fo=mix(fo,vec3(.28,.17,.14),smoothstep(.5,.75,f2)*.6);fo*=mix(1.15,.62,hondo);fo+=vec3(.16,.10,.05)*(f2-.5)*2.;
 vec3 ag=mix(a*vec3(.8,1.05,1.25)+vec3(0.,.035,.07),vec3(.05,.40,.62),.35);ag=mix(ag,vec3(.10,.62,.86),med*sella*.55);
 vec3 s=mix(mix(ag,fo,se),a,tr);float bo=smoothstep(.035,.0,abs(seco*1.25-hondo))*(1.-tr)*step(.01,seco)*(1.-med*sella);s=mix(s,vec3(.85,.98,1.),bo*.7);
 float c=texture2D(nubes,u+vec2(t*.003,0.)).r;s=mix(s,vec3(1.15),c*.75*nub);float l=smoothstep(-.3,.8,dot(N,sol));s*=.18+.95*l;s+=mix(vec3(.3,.62,1.),vec3(1.,.66,.35),seco)*pow(1.-max(dot(N,V),0.),2.8)*(.35+l);gl_FragColor=vec4(s,1.);}` })); es.add(ti);
  const lu = pz(es, new T.SphereGeometry(.27, 48, 32), new T.MeshStandardMaterial({ map: tex.luna, roughness: 1 }), 1.5, 2.1, -5);
  // Tapón de bañera con su cadena y el chorro que cae al espacio.
  const ta = new T.Group(); es.add(ta); pz(ta, new T.CylinderGeometry(.30, .22, .20, 32), 0x2a2d3a, 0, 0, 0); pz(ta, new T.CylinderGeometry(.34, .34, .05, 32), 0x4a4f63, 0, .12, 0); pz(ta, new T.TorusGeometry(.07, .02, 8, 20), 0xffd23f, 0, -.16, 0); for (let i = 0; i < 9; i++) pz(ta, new T.TorusGeometry(.045, .014, 6, 14), 0xffd23f, .02 * Math.sin(i), -.25 - i * .075, 0, 0, i % 2 ? 1.57 : 0, 0).scale.set(.7, 1.15, 1);
  const ch = new T.Mesh(new T.CylinderGeometry(.16, .42, 2.6, 40, 30, true), new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide, transparent: true, depthWrite: false, vertexShader: `varying vec2 u;uniform float t;${RUIDO}void main(){u=uv;vec3 p=position;float k=1.-uv.y;p.xz*=1.+.25*(n2(vec2(uv.x*12.,k*5.-t*5.))-.5)*k*2.;p.x+=.10*sin(k*4.-t*4.)*k;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`, fragmentShader: `varying vec2 u;uniform float t;${RUIDO}void main(){float k=1.-u.y;float f=fbm(vec2(u.x*9.+k*2.5,k*5.-t*6.)),f2=n2(vec2(u.x*26.,k*9.-t*11.));vec3 a=mix(vec3(.05,.42,.78),vec3(.55,.90,1.),f);a=mix(a,vec3(1.),smoothstep(.55,.75,f*.7+f2*.4));gl_FragColor=vec4(a,smoothstep(1.,.55,k)*(.75+.25*f2));}` })); es.add(ch);
  es.add(new T.HemisphereLight(0xffffff, 0x304060, .9)); const d2 = new T.DirectionalLight(0xffffff, 2); d2.position.set(-4, 5, 7); es.add(d2); E = { es, cam, u, ti, lu, ta, ch };
}
// Gira el globo para que (lon, lat) quede de frente.
function centrar(lon, lat) { E.ti.rotation.set(lat * Math.PI / 180, -(lon + 90) * Math.PI / 180, 0, 'XYZ'); }

// ------------------------------------------------------------ terrenos con agua que baja
let S; const SUELO = {};
const NUBE = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); for (let i = 0; i < 9; i++) { const x = 64 + 26 * Math.cos(i * 2.4), y = 64 + 22 * Math.sin(i * 2.4), b = q.createRadialGradient(x, y, 0, x, y, 34); b.addColorStop(0, 'rgba(255,255,255,.5)'); b.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = b; q.fillRect(0, 0, 128, 128); } return new T.CanvasTexture(c); })();
const ru = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, h = y - j, a = f * f * (3 - 2 * f), b = h * h * (3 - 2 * h), q = (p, r) => { const s = Math.sin(p * 127.1 + r * 311.7) * 43758.5453; return s - Math.floor(s); }; return mez(mez(q(i, j), q(i + 1, j), a), mez(q(i, j + 1), q(i + 1, j + 1), a), b); };
const fb = (x, y, n = 5) => { let a = .5, s = 0; for (let i = 0; i < n; i++) { s += a * ru(x, y); const q = x * 1.62 - y * 1.21 + 3.1; y = x * 1.21 + y * 1.62 + 7.3; x = q; a *= .5; } return s; };
const cres = (x, y, n = 5) => { let a = .5, s = 0, p = 1; for (let i = 0; i < n; i++) { const v = 1 - Math.abs(2 * ru(x, y) - 1); s += a * v * v * p; p = v; const q = x * 1.62 - y * 1.21 + 3.1; y = x * 1.21 + y * 1.62 + 7.3; x = q; a *= .5; } return s; };
function terreno(alt, an, lar, nx, nz, z0, u) {
  const ge = new T.PlaneGeometry(an, lar, nx, nz); ge.rotateX(-Math.PI / 2); const p = ge.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i) - lar / 2 + z0; p.setZ(i, z); p.setY(i, alt(p.getX(i), z)); } ge.computeVertexNormals();
  return new T.Mesh(ge, new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: `uniform float t,nivel,nieve,luzk;uniform vec3 c1,c2,c3,niebla;uniform float nd;varying vec3 n,w;${RUIDO}
void main(){vec3 N=normalize(n);float f=fbm(w.xz*.55),f2=fbm(w.xz*2.7+w.y);vec3 a=mix(c1,c2,f);a=mix(a,c3,smoothstep(.80,.50,N.y+(f2-.5)*.25));a*=.78+.5*f2;a=mix(a,vec3(.96,.98,1.),smoothstep(nieve,nieve+1.4,w.y+2.*(f-.5))*smoothstep(.35,.62,N.y));
 float h=w.y-nivel;a*=mix(.55,1.,smoothstep(.0,2.2,h-.5*(f2-.5)));float l=max(dot(N,normalize(vec3(-.55,.62,.45))),0.);a*=.38+luzk*l;a+=vec3(.25,.35,.45)*pow(max(dot(reflect(normalize(w-cameraPosition),N),normalize(vec3(-.55,.62,-.3))),0.),12.)*smoothstep(1.6,.1,h)*.7;
 a=mix(a,vec3(.95,1.,1.),smoothstep(.26,.05,abs(h-.10-.16*sin(t*2.+w.x*.7)+.5*(f2-.5)))*.9);if(h<0.)a=mix(a,vec3(.02,.20,.32),clamp(-h*.35,0.,1.));
 float d=length(w-cameraPosition);gl_FragColor=vec4(mix(a,niebla,1.-exp(-d*nd)),1.);}` }));
}
function hacerSuelos() {
  const es = new T.Scene(), cam = new T.PerspectiveCamera(52, W / H, .1, 600), v = (x) => ({ value: x }), col = (...a) => v(new T.Vector3(...a)), u = { t: v(0), rayo: v(0), nivel: v(0), nieve: v(99), luzk: v(.95), c1: col(0, 0, 0), c2: col(0, 0, 0), c3: col(0, 0, 0), niebla: col(0, 0, 0), nd: v(.008), arr: col(0, 0, 0), aba: col(0, 0, 0), op: v(.86), hondo: col(.02, .22, .36) };
  es.add(new T.Mesh(new T.SphereGeometry(400, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: u, vertexShader: VS, fragmentShader: 'uniform vec3 arr,aba;' + CIELO('arr', 'aba', 'a=mix(a,mix(aba,vec3(1.,.98,.96),.6),smoothstep(.50,.78,f)*.8*smoothstep(0.,.10,D.y));') })));
  const agua = new T.Mesh(new T.PlaneGeometry(260, 260, 130, 130), new T.ShaderMaterial({ uniforms: u, transparent: true, vertexShader: `uniform float t;varying vec3 w;${RUIDO}void main(){vec4 z=modelMatrix*vec4(position,1.);z.y+=.28*(n2(z.xz*.5+t*.8)-.5);w=z.xyz;gl_Position=projectionMatrix*viewMatrix*z;}`, fragmentShader: `uniform float t,op,nd;uniform vec3 arr,aba,niebla,hondo;varying vec3 w;${RUIDO}void main(){float d=length(w-cameraPosition);vec2 q=w.xz*.8;float e=.15,f=fbm(q+t*.5);vec3 N=normalize(vec3((fbm(q+vec2(e,0.)+t*.5)-f)*3.,1.,(fbm(q+vec2(0.,e)+t*.5)-f)*3.));vec3 V=normalize(w-cameraPosition);float F=pow(1.-max(dot(-V,N),0.),3.);vec3 r=reflect(V,N);vec3 a=mix(hondo*(.8+.6*f),mix(aba,arr,clamp(r.y,0.,1.)),.12+.7*F);a+=vec3(1.)*smoothstep(.66,.76,f)*.45;a+=vec3(1.,.95,.85)*pow(max(dot(r,normalize(vec3(-.3,.35,-.9))),0.),60.)*.9;gl_FragColor=vec4(mix(a,niebla,1.-exp(-d*nd)),op);}` })); agua.rotation.x = -Math.PI / 2; agua.position.z = -90; es.add(agua);
  const G = {}; for (const k of ['bering', 'dorsal', 'titanic', 'fosa']) { G[k] = new T.Group(); es.add(G[k]); }
  // 1) Bering: cañada seca entre dos costas nevadas.
  SUELO.bering = (x, z) => { const k = suave(-60, -84, z), lado = suave(7, 22, Math.abs(x + 2 * Math.sin(z * .07))); return -1.5 + .9 * fb(x * .25, z * .25) - 3.2 * lado * (1 - k) + k * (2 + 19 * cres(x * .035 + 3, z * .05)) + 1.2 * Math.exp(-((x + 1.5 * Math.sin(z * .11)) ** 2) / 26) * (1 - k); };
  G.bering.add(terreno(SUELO.bering, 220, 130, 180, 130, 12, u));
  const cartel = (txt, col, x, z, ry, flecha) => { const c = document.createElement('canvas'); c.width = 512; c.height = 180; const q = c.getContext('2d'); q.fillStyle = col; q.beginPath(); if (flecha > 0) { q.moveTo(8, 8); q.lineTo(420, 8); q.lineTo(504, 90); q.lineTo(420, 172); q.lineTo(8, 172); } else { q.moveTo(504, 8); q.lineTo(92, 8); q.lineTo(8, 90); q.lineTo(92, 172); q.lineTo(504, 172); } q.closePath(); q.fill(); q.lineWidth = 14; q.strokeStyle = '#0a0712'; q.stroke(); q.fillStyle = '#fff'; q.font = '900 92px Mont'; q.textAlign = 'center'; q.fillText(txt, flecha > 0 ? 226 : 290, 122); const o = new T.Group(); o.position.set(x, SUELO.bering(x, z), z); o.rotation.y = ry; pz(o, new T.CylinderGeometry(.11, .13, 4.4, 8), 0x7a5030, 0, 2.2, 0); return [o, c]; };
  { const [o, c] = cartel('RUSSIA', '#d8392f', 1.75, -6, -.12, 1), [, c2] = cartel('ALASKA', '#1f6fc4', 0, 0, 0, -1); const m = (k) => new T.MeshBasicMaterial({ map: new T.CanvasTexture(k), transparent: true, alphaTest: .4 }); pz(o, new T.PlaneGeometry(4.0, 1.4), m(c), .2, 3.9, .16); pz(o, new T.PlaneGeometry(3.4, 1.2), m(c2), -.2, 2.55, .16, 0, 0, -.05); G.bering.add(o); }
  // Barco pesquero varado, peces y estrellas de mar.
  { const b = new T.Group(), s = new T.Shape(); s.moveTo(-2.4, 1.3); s.lineTo(-2, 0); s.lineTo(1.8, 0); s.lineTo(3, 1.6); s.closePath(); const ge = new T.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: true, bevelSize: .08, bevelThickness: .2, bevelSegments: 2 }); ge.translate(0, 0, -.75); pz(b, ge, 0xe2453c, 0, 0, 0); pz(b, new T.BoxGeometry(5.2, .2, 2.0), 0xffffff, .1, 1.35, 0); pz(b, new T.BoxGeometry(1.5, 1.5, 1.3), 0xf4f6fa, -.8, 2.2, 0); pz(b, new T.BoxGeometry(1.1, .5, 1.34), 0x2a5a80, -.8, 2.5, 0); pz(b, new T.CylinderGeometry(.07, .07, 3.4, 6), 0xd8dde6, .8, 3, 0); b.position.set(-5.2, -1.0, -17); b.rotation.set(.1, .5, .34); b.scale.setScalar(1.35); G.bering.add(b); }
  const pez = (c) => { const o = new T.Group(); const m = pz(o, new T.SphereGeometry(.42, 14, 10), c, 0, 0, 0); m.scale.set(1.4, .8, .45); const q = pz(o, new T.ConeGeometry(.34, .5, 4), c, -.75, 0, 0, 0, 0, -1.57); q.scale.z = .3; for (const s of [-1, 1]) { pz(o, new T.SphereGeometry(.11, 8, 8), new T.MeshBasicMaterial({ color: 0xffffff }), .34, .08, s * .15); pz(o, new T.SphereGeometry(.06, 8, 8), new T.MeshBasicMaterial({ color: 0x0a0712 }), .37, .08, s * .23); } return o; };
  G.peces = []; for (let i = 0; i < 9; i++) { const o = pez([0xff8a3d, 0x9fb8d0, 0xffd23f][i % 3]); o.userData = { x: -3.6 + 7.4 * azar(i + 2), z: -1 - 15 * azar(i + 5), f: azar(i) * 6 }; G.bering.add(o); G.peces.push(o); }
  // 2) Dorsal oceánica: cordillera larguísima con una grieta central.
  SUELO.dorsal = (x, z) => { const e = 5 * Math.sin(z * .035), q = Math.abs(x - e), c = Math.exp(-q * q / 420); return -11 + 25 * c * (.25 + 1.05 * cres(x * .055 + 5, z * .055)) - 7 * Math.exp(-q * q / 7) + 1.2 * fb(x * .5, z * .5); };
  G.dorsal.add(terreno(SUELO.dorsal, 170, 230, 190, 250, 14, u)); G.vapor = []; for (let i = 0; i < 24; i++) { const m = new T.Sprite(new T.SpriteMaterial({ map: NUBE, transparent: true, opacity: .5, depthWrite: false })); G.dorsal.add(m); G.vapor.push(m); }
  // 3) Titanic: proa clavada en el fango, popa rota al fondo.
  SUELO.titanic = (x, z) => .9 * fb(x * .22, z * .22) + 1.7 * Math.exp(-((x + 1.6) ** 2 + (z + 1.2) ** 2) / 11) + 12 * suave(-46, -76, z) * (.3 + cres(x * .04, z * .04)) + 3.0 * suave(13, 30, Math.abs(x)) * fb(x * .1, z * .1);
  G.titanic.add(terreno(SUELO.titanic, 170, 110, 170, 110, 14, u)); G.barcoT = casco(); G.titanic.add(G.barcoT);
  // 4) Fosa: cañón profundo con un charco al fondo.
  SUELO.fosa = (x, z) => { const e = 2.2 * Math.sin(z * .09), q = Math.abs(x - e) + 1.8 * (fb(x * .3, z * .3) - .5), esc = Math.floor(Math.max(0, q - 5) * .8 + fb(z * .1, x * .1) * 1.2) / .8; return Math.max(0, q - 5) * .6 + esc * 2.3 + .7 * fb(x * .6, z * .6) - 1.4 * Math.exp(-((x - e) ** 2 + (z + 5) ** 2) / 9) + 14 * suave(-20, -44, z); };
  G.fosa.add(terreno(SUELO.fosa, 90, 75, 200, 160, 16, u));
  G.charco = new T.Mesh(new T.CircleGeometry(1, 80), new T.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, vertexShader: VS, fragmentShader: `uniform float t;varying vec2 u;${RUIDO}void main(){vec2 p=(u-.5)*2.;float r=length(p),a=atan(p.y,p.x);float bo=.93+.05*sin(a*5.)+.03*sin(a*9.+1.);if(r>bo)discard;float l=log(r+.05);float f=fbm(vec2(l*5.+t*1.4+cos(a)*.6,cos(a+l*2.6+t*2.)*2.+sin(a+l*2.6+t*2.)*2.));float b=.5+.5*sin(a*3.+l*6.+t*4.);vec3 c=mix(vec3(.02,.28,.45),vec3(.10,.72,.86),f*.7+.3*b);c=mix(c,vec3(1.),smoothstep(.58,.72,f*.8+.25*b));c=mix(c,vec3(1.),smoothstep(.07,0.,bo-r)*.9);c*=smoothstep(.04,.24,r);gl_FragColor=vec4(c,1.);}` })); G.charco.rotation.x = -Math.PI / 2; G.charco.renderOrder = 3; G.fosa.add(G.charco);
  G.pezF = pez(0x7a4a9a); { pz(G.pezF, new T.CylinderGeometry(.025, .025, .7, 5), 0x4a2a5a, .45, .6, 0, 0, 0, -.5); G.pezF.userData.luz = pz(G.pezF, new T.SphereGeometry(.12, 10, 8), new T.MeshBasicMaterial({ color: 0xbfffe0 }), .66, .92, 0); for (let i = 0; i < 5; i++) pz(G.pezF, new T.ConeGeometry(.035, .16, 5), new T.MeshBasicMaterial({ color: 0xffffff }), .52 - .02 * i, -.1, -.14 + .07 * i, 3.14); } G.fosa.add(G.pezF);
  G.hemi = new T.HemisphereLight(0xffffff, 0x6a5a50, 1.0); G.dir = new T.DirectionalLight(0xfff0d8, 2.0); G.dir.position.set(-12, 14, 12); es.add(G.hemi, G.dir); S = { es, cam, u, agua, G };
}
function casco() {
  const o = new T.Group(), c = document.createElement('canvas'); c.width = 2048; c.height = 640; const q = c.getContext('2d'); let b = q.createLinearGradient(0, 0, 0, 640); b.addColorStop(0, '#c9773f'); b.addColorStop(.16, '#8a4a2a'); b.addColorStop(.17, '#4a2a22'); b.addColorStop(.62, '#3a2422'); b.addColorStop(.64, '#8a3a24'); b.addColorStop(1, '#5a2a1c'); q.fillStyle = b; q.fillRect(0, 0, 2048, 640);
  for (let i = 0; i < 520; i++) { const x = 2048 * azar(i), y = 560 * azar(i + 7), l = 40 + 190 * azar(i + 3); q.fillStyle = ['rgba(232,138,60,.34)', 'rgba(255,176,90,.24)', 'rgba(30,14,14,.34)', 'rgba(150,70,34,.42)'][i % 4]; q.beginPath(); q.ellipse(x, y + l / 2, 5 + 13 * azar(i + 5), l / 2, 0, 0, 7); q.fill(); }
  q.strokeStyle = 'rgba(20,10,10,.45)'; q.lineWidth = 3; for (let x = 0; x < 2048; x += 128) { q.beginPath(); q.moveTo(x, 110); q.lineTo(x, 640); q.stroke(); } for (let y = 110; y < 640; y += 88) { q.beginPath(); q.moveTo(0, y); q.lineTo(2048, y); q.stroke(); }
  for (const y of [170, 250]) for (let x = 560; x < 2040; x += 74) { q.fillStyle = '#0c0708'; q.beginPath(); q.arc(x, y, 15, 0, 7); q.fill(); q.lineWidth = 6; q.strokeStyle = '#d8894a'; q.stroke(); }
  q.fillStyle = 'rgba(255,238,206,.95)'; q.font = '900 104px Mont'; q.save(); q.translate(205, 206); q.scale(.62, 1); q.fillText('TITANIC', 0, 0); q.restore();
  const tx = new T.CanvasTexture(c); tx.anisotropy = 8; const m = new T.MeshStandardMaterial({ map: tx, roughness: .9, side: T.DoubleSide });
  // Casco: u va de proa (0) a corte (1); v de quilla (0) a borda (1).
  const L = 24, HT = 7.4, nu = 90, nv = 24, lado = (s) => { const po = [], uv = [], id = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const a = i / nu, k = j / nv, x = a * L, bo = 2.75 * Math.pow(Math.min(1, x / 9.5), .62), fo = Math.pow(k, mez(1.5, .28, Math.min(1, x / 9))); po.push(x + (1 - k) * .9 * Math.exp(-x * .5), k * (HT + 1.0 * Math.exp(-x * .22)), s * bo * fo); uv.push(a, k); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, d = a + nv + 1; id.push(a, d, a + 1, a + 1, d, d + 1); } const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(po, 3)); ge.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); ge.setIndex(id); ge.computeVertexNormals(); return new T.Mesh(ge, m); };
  const pr = new T.Group(); o.add(pr); pr.add(lado(1), lado(-1)); const ox = mt(0x9a5a34), osc = mt(0x54302a);
  { const s = new T.Shape(); s.moveTo(0, 0); for (let i = 0; i <= 30; i++) { const x = i / 30 * L; s.lineTo(x, 2.7 * Math.pow(Math.min(1, x / 9.5), .62)); } for (let i = 30; i >= 0; i--) { const x = i / 30 * L; s.lineTo(x, -2.7 * Math.pow(Math.min(1, x / 9.5), .62)); } const ge = new T.ShapeGeometry(s); ge.rotateX(-Math.PI / 2); pz(pr, ge, mt(0x7a4a30, { side: T.DoubleSide }), 0, HT - .05, 0); }
  for (const s of [-1, 1]) for (let i = 0; i < 24; i++) { const x = .3 + i * .95, z = s * 2.7 * Math.pow(Math.min(1, x / 9.5), .62), y = HT + 1.0 * Math.exp(-x * .22); pz(pr, new T.CylinderGeometry(.045, .045, .95, 5), 0xe0a068, x, y + .45, z); if (i) { const x0 = x - .95, z0 = s * 2.7 * Math.pow(Math.min(1, x0 / 9.5), .62), y0 = HT + 1.0 * Math.exp(-x0 * .22); for (const h of [.5, .92]) { const d = new T.Vector3(x - x0, y - y0, z - z0), b2 = pz(pr, new T.CylinderGeometry(.035, .035, d.length(), 5), 0xe0a068, (x + x0) / 2, (y + y0) / 2 + h, (z + z0) / 2); b2.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); } } }
  pz(pr, new T.BoxGeometry(6, 1.9, 4.3), ox, 17, HT + .95, 0); pz(pr, new T.BoxGeometry(4.6, 1.7, 3.7), osc, 17.6, HT + 2.7, 0); for (let i = 0; i < 7; i++) pz(pr, new T.BoxGeometry(.5, .8, .1), new T.MeshBasicMaterial({ color: 0x140a0c }), 14.6 + i * .85, HT + 1.1, 2.17); pz(pr, new T.CylinderGeometry(1.0, 1.1, 3.0, 20), 0xc98a4a, 17.6, HT + 5.0, 0, 0, 0, .12); pz(pr, new T.CylinderGeometry(1.04, 1.04, .8, 20), 0x1e1416, 17.42, HT + 6.3, 0, 0, 0, .12);
  pz(pr, new T.CylinderGeometry(.16, .24, 10.5, 9), ox, 9.3, HT + 2.3, .4, 0, 0, -1.15); pz(pr, new T.CylinderGeometry(.6, .6, .7, 12), osc, 3.2, HT + .4, .7); pz(pr, new T.CylinderGeometry(.6, .6, .7, 12), osc, 3.2, HT + .4, -.7);
  { const a = new T.Group(); pz(a, new T.BoxGeometry(.2, 1.5, .2), 0x2a1a1a, 0, 0, 0); pz(a, new T.TorusGeometry(.55, .13, 7, 18, 3.14), 0x2a1a1a, 0, -.2, 0, 0, 0, 3.14); a.position.set(1.35, 4.4, .98); a.rotation.y = -.55; pr.add(a); }
  for (let i = 0; i < 60; i++) { const x = 8.3 + 15 * azar(i), z = 2.75 * Math.pow(Math.min(1, x / 9.5), .62); pz(pr, new T.ConeGeometry(.10 + .08 * azar(i + 2), .9 + 1.5 * azar(i + 4), 5), i % 2 ? 0xe08a44 : 0xb5602e, x, HT - .6 - .5 * azar(i + 6), z + .05, 3.14); }
  const po = new T.Group(); o.add(po); pz(po, new T.BoxGeometry(11, 5.4, 5), osc, 0, 2.2, 0); pz(po, new T.BoxGeometry(7, 2, 4), ox, 1, 5.6, 0, 0, 0, .15); pz(po, new T.CylinderGeometry(.1, .1, 6, 6), ox, 3, 8, 0, 0, 0, .5); po.position.set(15, -.6, -34); po.rotation.set(.1, -.7, .16);
  pr.position.set(0, -2.1, 0); pr.rotation.z = -.07; o.userData.pr = pr; return o;
}
const TONOS = { bering: [[.50, .41, .29], [.72, .62, .42], [.36, .32, .32], [.80, .88, .96], .011, [.16, .42, .78], [.88, .92, .96], 2.6, .95, [.03, .26, .42]], dorsal: [[.24, .17, .17], [.44, .30, .24], [.15, .11, .14], [.96, .70, .50], .0075, [.20, .26, .58], [1., .74, .50], 99, 1.15, [.03, .20, .36]],
  titanic: [[.55, .45, .32], [.80, .68, .47], [.38, .30, .25], [.72, .80, .84], .012, [.16, .40, .62], [.93, .87, .74], 99, .95, [.02, .22, .33]], fosa: [[.50, .36, .40], [.78, .56, .46], [.34, .22, .40], [.34, .30, .58], .011, [.42, .66, .92], [.90, .94, 1.], 99, 1.15, [.02, .22, .36]] };
function suelo(t, cual, nivel, cam, o = {}) {
  const { es, u, G, agua } = S, [c1, c2, c3, ni, nd, ar, ab, nv, lk, ho] = TONOS[cual]; u.t.value = t; u.nivel.value = nivel; u.c1.value.set(...c1); u.c2.value.set(...c2); u.c3.value.set(...c3); u.niebla.value.set(...ni); u.nd.value = nd; u.arr.value.set(...ar); u.aba.value.set(...ab); u.nieve.value = nv; u.luzk.value = lk; u.hondo.value.set(...ho); u.op.value = o.op || .88;
  for (const k of ['bering', 'dorsal', 'titanic', 'fosa']) G[k].visible = k === cual; agua.visible = nivel > -50; agua.position.y = nivel; G.hemi.intensity = o.hemi || 1.0; G.dir.intensity = o.dir || 2.0; mira(S.cam, cam); pinta(es, S.cam);
}
// ------------------------------------------------------------ dibujo 2D
function orion(x, y, e, rot, pose, mood, t, giro, camina = false) { g.save(); g.translate(x, y - 215 * e); g.rotate(rot); PERS3D.dibujar(g, { id: 1, accent: '#ff8a3d', secondary: '#14213d', skin: '#c98e66', hair: '#1d140f', hair2: '#3b2a1e', lips: '#8a4b3a', iris: '#4a3020' }, 0, 215 * e, e, { pose, mood, t, yaw: giro, sombra: false, camina }); g.restore(); }
// Orion de pie en un punto del terreno, a su tamaño real según la cámara (alto en unidades del mundo).
function enSuelo(cual, x, z, alto, o) { const c = S.cam, y = SUELO[cual](x, z) + (o.y || 0), [px, py] = punto(c, x, y, z), [, qy] = punto(c, x, y + alto, z), e = Math.abs(py - qy) / 420; if (o.sombra !== false) { g.save(); g.fillStyle = 'rgba(8,6,14,.42)'; g.beginPath(); g.ellipse(px, py, 105 * e, 22 * e, 0, 0, 7); g.fill(); g.restore(); } orion(px, py + 4, e, o.rot || 0, o.pose, o.mood, o.t, o.yaw || 0, o.camina); return [px, py, e]; }
const sprite = (w, h, bl, dib) => { const c = document.createElement('canvas'); c.width = w; c.height = h; dib(c.getContext('2d')); const d = document.createElement('canvas'); d.width = w; d.height = h; const x = d.getContext('2d'); x.filter = `blur(${bl}px)`; x.drawImage(c, 0, 0); return d; };
const ROCA = [0, 1, 2].map((n) => { const C = [['#8d7656', '#57472f', '#1c150f'], ['#5c4450', '#35242c', '#0e080c'], ['#5a4a78', '#33284c', '#0c0818']][n]; return sprite(720, 520, 7, (q) => { const b = q.createLinearGradient(0, 60, 0, 520); b.addColorStop(0, C[0]); b.addColorStop(.35, C[1]); b.addColorStop(1, C[2]); q.fillStyle = b; q.beginPath(); q.moveTo(0, 520); q.lineTo(0, 120); q.lineTo(90, 60); q.lineTo(210, 110); q.lineTo(300, 210); q.lineTo(430, 250); q.lineTo(520, 370); q.lineTo(700, 520); q.fill(); q.fillStyle = 'rgba(255,240,210,.18)'; q.beginPath(); q.moveTo(90, 60); q.lineTo(210, 110); q.lineTo(170, 230); q.lineTo(70, 170); q.fill(); if (n < 2) { q.strokeStyle = n ? '#7a3550' : '#3f8a5a'; q.lineWidth = 20; q.lineCap = 'round'; for (let i = 0; i < 5; i++) { q.beginPath(); q.moveTo(60 + i * 46, 130 + i * 14); q.quadraticCurveTo(30 + i * 60, 70, 74 + i * 52, 14 + 20 * azar(i)); q.stroke(); } } }); });
function delante(n, t, k = 1, izq = true) { const m = 16 * Math.sin(t * 1.1); g.save(); if (!izq) { g.translate(W, 0); g.scale(-1, 1); } g.drawImage(ROCA[n], -70 + m, H - 400 * k + 8 * Math.cos(t), 720 * k, 520 * k); g.restore(); }
function mancha(x, y, r, col, a) { const b = g.createRadialGradient(x, y, 0, x, y, r); b.addColorStop(0, `rgba(${col},${a})`); b.addColorStop(.55, `rgba(${col},${a * .5})`); b.addColorStop(1, `rgba(${col},0)`); g.fillStyle = b; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
function gotas(t, n, v = 1) { g.save(); for (let i = 0; i < n; i++) { const q = (((t * (.6 + .6 * azar(i)) * v + azar(i + 3)) % 1) + 1) % 1, x = W * (azar(i + 9) * 1.2 - .1) + 260 * (q - .5), y = H + 60 - (900 + 900 * azar(i + 5)) * (q - .75 * q * q), r = (3 + 15 * azar(i + 7) ** 2) * (1.2 - .5 * q); g.globalAlpha = .85 * (1 - q); g.fillStyle = '#e6f8ff'; g.beginPath(); g.ellipse(x, y, r, r * 1.35, .5, 0, 7); g.fill(); } g.restore(); }
const FLOTA = sprite(420, 420, 4, (q) => { q.translate(210, 210); q.lineWidth = 92; q.strokeStyle = '#0a0712'; q.beginPath(); q.arc(0, 0, 130, 0, 7); q.stroke(); for (let i = 0; i < 8; i++) { q.strokeStyle = i % 2 ? '#fff' : '#f0502f'; q.lineWidth = 74; q.beginPath(); q.arc(0, 0, 130, i * .7854, i * .7854 + .79); q.stroke(); } });
function flotador(t, x, y, s, r) { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s * .62); g.drawImage(FLOTA, -210, -210); g.restore(); }
function texto(s, x, y, tam, color, peso = 900, al = 'center') { g.font = `${peso} ${tam}px Mont`; g.textAlign = al; g.lineJoin = 'round'; g.lineWidth = tam * .2; g.strokeStyle = 'rgba(4,6,14,.92)'; g.strokeText(s, x, y); g.fillStyle = color; g.fillText(s, x, y); }
function marcador(t) {
  if (t < K.n1 || t >= K.baja) return; const n = NIVEL.filter((q) => t >= q[0]).length, [a, tam, nota, color, v] = NIVEL[n - 1], e = t - a, pop = 1 + .5 * Math.exp(-e * 9), antes = n > 1 ? NIVEL[n - 2][4] : 0;
  texto(`LEVEL ${n}`, W / 2, 168, 42, '#fff', 800); g.save(); g.translate(W / 2, 262); g.scale(pop, pop); texto(tam, 0, 34, 136, color); g.restore(); texto(nota, W / 2, 386, 52, '#fff', 900);
  // Medidor: un tubo lleno de agua que se vacía, a la izquierda.
  const x = 74, y0 = 470, y1 = 1120, k = mez(antes, v, frena(e / 1.1)), y = mez(y0, y1, k); g.save(); g.fillStyle = 'rgba(4,6,14,.82)'; g.beginPath(); g.roundRect(x - 36, y0 - 24, 72, y1 - y0 + 48, 36); g.fill(); g.beginPath(); g.roundRect(x - 24, y0 - 12, 48, y1 - y0 + 24, 24); g.clip(); g.fillStyle = '#6a4a30'; g.fillRect(x - 24, y0 - 12, 48, 700); const b = g.createLinearGradient(0, y0, 0, y1); b.addColorStop(0, '#5ee9ff'); b.addColorStop(1, '#0d4fa8'); g.fillStyle = b; g.beginPath(); g.moveTo(x - 24, y1 + 20); for (let i = 0; i <= 12; i++) g.lineTo(x - 24 + i * 4, y + 5 * Math.sin(i * .8 + t * 9)); g.lineTo(x + 24, y1 + 20); g.fill(); g.restore();
  NIVEL.forEach((q, i) => { const Y = mez(y0, y1, q[4]); g.strokeStyle = i < n ? q[3] : 'rgba(255,255,255,.5)'; g.lineWidth = 7; g.beginPath(); g.moveTo(x + 14, Y); g.lineTo(x + 36, Y); g.stroke(); }); g.fillStyle = color; g.strokeStyle = '#0a0712'; g.lineWidth = 5; g.beginPath(); g.moveTo(x + 40, y); g.lineTo(x + 78, y - 22); g.lineTo(x + 78, y + 22); g.closePath(); g.fill(); g.stroke();
}
function subtitulos(t) {
  const b = (window.__SUBS || []).find((b) => t >= b.a && t < b.b); if (!b) return;
  g.font = '900 76px Mont'; const esp = 22, lineas = [[]]; let an = 0;
  for (const p of b.p) { const w = g.measureText(p.w).width; if (an && an + w > 860) { lineas.push([]); an = 0; } lineas[lineas.length - 1].push({ ...p, an: w }); an += w + esp; }
  lineas.forEach((l, i) => { let x = W / 2 - (l.reduce((s, p) => s + p.an, 0) + esp * (l.length - 1)) / 2; for (const p of l) { texto(p.w, x, 1280 + i * 90, 76, t >= p.a && t < p.f ? '#38e1ff' : '#fff', 900, 'left'); x += p.an + esp; } });
}
// ------------------------------------------------------------ cuadro
window.__cuadro = (t) => {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const golpe = [K.espacio, K.chorro, ...NIVEL.map((q) => q[0]), K.sella, K.seco].reduce((a, c) => t >= c ? Math.max(a, Math.exp(-(t - c) * 5)) : a, 0), tx = .10 * golpe * Math.sin(t * 61), ty = .10 * golpe * Math.cos(t * 53);
  if (t < K.espacio) extremo(t);
  else if (t < K.n1) { // desde el espacio: se quita el tapón y el mar se va por abajo
    const e = t - K.espacio, v = E, s = suave(.15, 3.3, e), ch = suave(.1, .7, e); v.u.t.value = t; v.u.seco.value = .80 * s; v.u.nub.value = 1 - .75 * s; v.u.sella.value = 0; v.ti.visible = true; centrar(-38 - 9 * e, 12); v.ti.scale.setScalar(1); v.ti.position.set(0, .28, 0); v.lu.visible = true; v.lu.position.set(1.25 - .06 * e, 2.0, -5);
    v.ta.visible = true; v.ta.position.set((.40 + .22 * frena(e / 1.2)), -1.0 - .22 * frena(e / .8), .75); v.ta.rotation.set(.35 + .3 * Math.sin(e * 2), .4, -.5 - .35 * Math.sin(e * 1.7)); v.ta.scale.setScalar(.95); v.ch.visible = true; v.ch.position.set(0, -.72 - 1.25 * ch, .1); v.ch.scale.set(1.15, Math.max(.01, ch), 1.15);
    mira(v.cam, { x: .35 * Math.sin(e * .6) + tx, y: .1 + ty, z: 5.75 - .16 * e, my: .0, mx: 0, fov: 40, rz: -.05 + .03 * e }); pinta(v.es, v.cam); gotas(t * .9, 34, .8);
    const n = Math.round(300 * frena((t - 2.56) / 1.2)); if (t > 2.56) { const p = 1 + .5 * Math.exp(-(t - 2.56) * 7); g.save(); g.translate(W / 2, 250); g.scale(p, p); texto(`${n} MILLION`, 0, 0, 148, '#38e1ff'); g.restore(); texto('CUBIC MILES OF WATER', W / 2, 340, 58, '#fff'); } }
  else if (t < K.n2) { // Bering: baja el agua y queda un camino hasta Rusia
    const e = t - K.n1, q = suave(.0, 1.7, e), ni = mez(1.5, -2.0, q); S.G.peces.forEach((o, i) => { const d = o.userData, y = SUELO.bering(d.x, d.z), f = Math.abs(Math.sin(t * 8 + d.f)); o.position.set(d.x, Math.max(ni, y + .25) + (ni < y ? .7 * f : 0), d.z); o.rotation.set(0, d.f, ni < y ? 1.1 * Math.sin(t * 8 + d.f) : .1); });
    suelo(t, 'bering', ni, { x: .9 - .25 * e + tx, y: 3.3 - .12 * e + ty, z: 9.5 - 1.0 * e, mx: .2, my: 2.6, mz: -14, fov: 54, rz: .02 * Math.sin(e * 1.4) }, {}); const w = t >= K.anda; const z = w ? 3.2 - 1.9 * (t - K.anda) : 3.2; enSuelo('bering', -.35 + .1 * (w ? t - K.anda : 0), z, 2.6, { t, pose: w ? 'hold' : q < .5 ? 'face' : 'up', mood: w ? 'win' : q < .5 ? 'crash' : 'win', yaw: w ? 2.5 : .2, camina: w, y: ni > SUELO.bering(-1, z) ? .0 : 0 }); if (q < .9) gotas(t, 26, 1); delante(0, t, 1, false); }
  else if (t < K.n3) { // el Mediterráneo se queda sin puerta
    const e = t - K.n2, s = suave(.1, 1.3, e), c = suave(K.sella - .15, K.sella + .25, t), v = E; v.u.t.value = t; v.u.seco.value = .20 * s; v.u.nub.value = .22; v.u.sella.value = c; v.ta.visible = v.ch.visible = v.lu.visible = false; centrar(mez(2, 7, suave(0, 3.4, e)), 33); v.ti.position.set(0, -.12, 0); const z = mez(2.75, 2.38, suave(0, 3, e)); mira(v.cam, { x: tx * .2, y: -.05 + ty * .2, z, mx: 0, my: -.02, mz: 0, fov: 40, rz: .07 - .04 * e }); pinta(v.es, v.cam);
    const P = (lon, lat) => { v.ti.updateMatrixWorld(); const a = (lon + 180) / 360 * 2 * Math.PI, b = (90 - lat) / 180 * Math.PI, p = new T.Vector3(-Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b)).applyMatrix4(v.ti.matrixWorld).project(v.cam); return [(p.x + 1) * W / 2, (1 - p.y) * H / 2]; };
    const [gx, gy] = P(-5.9, 35.9); if (c > 0) { const q = t - K.sella, p = 1 + 1.3 * Math.exp(-q * 8); g.save(); g.translate(gx, gy); g.scale(p, p); g.lineCap = 'round'; for (const [an, co] of [[30, '#0a0712'], [17, '#ff4b5f']]) { g.strokeStyle = co; g.lineWidth = an; g.beginPath(); g.moveTo(-34, -34); g.lineTo(34, 34); g.moveTo(34, -34); g.lineTo(-34, 34); g.stroke(); } g.restore(); texto('SEALED', gx + 52, gy - 72, 54, '#ff8a97'); }
    if (t > 11.95) { const [mx, my] = P(14, 36.5), q = t - 11.95; g.save(); g.translate(mx, my + 8); g.rotate(.05); const p = 1 + .6 * Math.exp(-q * 8); g.scale(p, p); texto(t > 13.1 ? 'LAKE' : 'MED SEA', 0, 0, t > 13.1 ? 84 : 50, '#e8fbff'); g.restore(); }
    orion(820 - 24 * e, 1870 + 14 * Math.sin(t * 2), .92, -.16 + .07 * Math.sin(t * 1.7), 'vuela', c > 0 ? 'crash' : 'win', t, -.3); nubesCerca(t); }
  else if (t < K.n4) { // la dorsal asoma y la cámara vuela sobre ella
    const e = t - K.n3, ni = mez(11.5, -7.5, suave(.1, 3.0, e)); S.G.vapor.forEach((m, i) => { const q = ((t * .35 + azar(i)) % 1 + 1) % 1, z = -8 - 9 * (i % 8), x = 5 * Math.sin(z * .035) + 3 * (azar(i + 2) - .5); m.position.set(x, SUELO.dorsal(x, z) + 1 + 9 * q, z); m.scale.setScalar(2.5 + 9 * q); m.material.opacity = .42 * (1 - q) * cl((6 - ni) / 6); });
    suelo(t, 'dorsal', ni, { x: -2.2 + 1.0 * e + tx, y: 19.5 - .5 * e + ty, z: 20 - 5.2 * e, mx: 1.5, my: 1.5, mz: -44 - 5 * e, fov: 56, rz: -.05 + .035 * e }, {}); delante(1, t, 1.25, true); orion(255, 1735 + 4 * Math.sin(t * 3), 1.02, 0, e < 1.1 ? 'hold' : 'up', e < 1.1 ? 'neutral' : 'win', t, .5); if (e < 2.4) gotas(t, 20, .8); }
  else if (t < K.n5) { // el agua baja y descubre el Titanic
    const e = t - K.n4, ni = mez(12.5, -.6, suave(.1, 2.2, e)); S.G.barcoT.position.set(-3.1, 0, -1); S.G.barcoT.rotation.y = .62; suelo(t, 'titanic', ni, { x: -4.2 + .75 * e + tx, y: 3.0 + .25 * e + ty, z: 14.6 - .85 * e, mx: 1.3, my: 5.2, mz: -3, fov: 57, rz: .035 - .018 * e }, { op: .80 });
    // Chorros que escurren de la cubierta mientras baja el agua.
    if (e > .9 && e < 3.3) { g.save(); g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const x = 1.5 + 1.9 * i, v = new T.Vector3(x, 6.9 - .1 * x, 2.8 * Math.pow(Math.min(1, x / 9.5), .62)).applyAxisAngle(new T.Vector3(0, 1, 0), .62).add(S.G.barcoT.position); const [px, py] = punto(S.cam, v.x, v.y, v.z), [, qy] = punto(S.cam, v.x, 0, v.z), k = Math.sin(cl((e - .9 - .08 * i) / 2) * 3.14); if (k <= 0) continue; for (const [w, c] of [[16, 'rgba(120,205,235,.55)'], [7, 'rgba(240,252,255,.85)']]) { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); for (let j = 0; j <= 8; j++) g.lineTo(px + 5 * Math.sin(j * 1.3 - t * 14), mez(py, qy, j / 8)); g.stroke(); } } g.restore(); }
    const pi = t > K.seco; enSuelo('titanic', -1.55, 6.8 - .62 * e, 1.9, { t, pose: pi ? 'up' : 'face', mood: pi ? 'win' : 'crash', yaw: -.35 }); if (e < 2.2) gotas(t, 24, 1); delante(0, t, 1.0, false); }
  else { // la fosa: la cámara cae entre las paredes hasta el charco; al final el charco se vuelve el remolino
    const e = t - K.n5, tau = t - K.fin, k = suave(0, 1.5, e), b = suave(K.baja, K.fin - .5, t), mezc = suave(K.fin - .95, K.fin - .35, t); const c = S.G.charco; c.position.set(-.96, .25, -5); c.scale.set(3.3, 3.3, 3.3); const f = S.G.pezF; f.position.set(1.7, .75 + .8 * Math.abs(Math.sin(t * 7)), -2.0); f.rotation.set(0, .5, .8 * Math.sin(t * 7)); f.scale.setScalar(1.15); f.userData.luz.scale.setScalar(1 + .25 * Math.sin(t * 12));
    suelo(t, 'fosa', -99, { x: mez(1.5, -.9, b) + tx, y: mez(mez(30, 6.6, k), 5.2, b) - .16 * e + ty, z: mez(mez(13, 8.6, k), -2.0, b) - .12 * e, mx: mez(0, -.96, b), my: mez(mez(6, 2.3, k), .2, b), mz: mez(-8, -5, b), fov: mez(58, 50, b), rz: .05 * Math.sin(e * 1.3) + .5 * b }, { hemi: .9 });
    g.save(); g.globalCompositeOperation = 'lighter'; if (b < .6) mancha(540, 700, 700, '90,170,255', .10 * (1 - b)); g.restore(); if (b < .55) enSuelo('fosa', -1.35, -.6, 2.3, { t, pose: t > K.baja ? 'face' : 'hold', mood: t > K.baja - .1 ? 'crash' : 'neutral', yaw: .7 }); if (b < .25) { g.globalAlpha = 1 - b * 4; delante(2, t, 1.15, false); g.globalAlpha = 1; }
    if (mezc > 0) { const q = document.createElement('canvas'); q.width = W; q.height = H; q.getContext('2d').drawImage(stage, 0, 0); extremo(tau); g.save(); g.globalAlpha = 1 - mezc; const z = 1 + .8 * mezc; g.translate(W / 2, H * .52); g.scale(z, z); g.rotate(.4 * mezc); g.translate(-W / 2, -H * .52); g.drawImage(q, 0, 0); g.restore(); } }
  if (golpe > .25 && t > K.espacio) { g.save(); g.globalAlpha = (golpe - .25) * .5; g.fillStyle = '#eaf8ff'; g.fillRect(0, 0, W, H); g.restore(); }
  const v = g.createRadialGradient(W / 2, H / 2, 620, W / 2, H / 2, 1180); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.42)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  marcador(t); subtitulos(t);
};
function nubesCerca(t) { g.save(); for (let i = 0; i < 5; i++) { const x = ((azar(i) * 1500 + t * 46) % 1500) - 210, y = 1700 + 210 * azar(i + 4); mancha(x, y, 210 + 90 * azar(i + 2), '255,255,255', .5); } mancha(60, 1900, 360, '255,255,255', .6); g.restore(); }
})();
