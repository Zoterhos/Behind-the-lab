// Reto por niveles "What if one wave never stopped growing?".
// Todo depende solo de t (segundos): __cuadro(t) dibuja un cuadro completo en #stage.
// La ola ocupa siempre casi toda la pantalla; lo que cambia de escala es lo que tiene delante
// (casas, surfista, Empire State, dinosaurios, Everest) y la finura de su espuma.
(() => {
const T = THREE, W = 1080, H = 1920;
const stage = document.getElementById('stage'), g = stage.getContext('2d');
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suave = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mez = (a, b, k) => a + (b - a) * k;
const frena = (x) => 1 - Math.pow(1 - cl(x), 3);
const azar = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const ruido2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, h = y - j, a = f * f * (3 - 2 * f), b = h * h * (3 - 2 * h), z = (p, q) => azar(p * 1.37 + q * 57.13);
  return mez(mez(z(i, j), z(i + 1, j), a), mez(z(i, j + 1), z(i + 1, j + 1), a), b); };

const K = window.__TIEMPOS = { n1: 3.3, n2: 6.58, n3: 10.66, n4: 16.82, n5: 20.74, cae: 23.84, calma: 25.95, sube: 28.0, fin: 29.04 };
const NIVEL = [[K.n1, '10 FEET', 'HOUSES GONE', '#38e1ff'], [K.n2, '100 FEET', 'TALLER THAN ANY WAVE SURFED', '#7dffb0'], [K.n3, '1,700 FEET', 'ABOVE THE EMPIRE STATE', '#ffd23f'],
  [K.n4, '1 MILE', 'DINOSAUR ASTEROID', '#ff8a3d'], [K.n5, '6 MILES', 'EVEREST UNDERWATER', '#ff3b3b']];
// Aspecto de cada tramo: cielo, sol, agua, detalle (finura de la espuma), bruma y nubes delante de la ola.
const c3 = (h) => new T.Color(h);
const ASPECTO = {
  abre: { arr: c3(0x0b1626), hor: c3(0x9fb6bd), sol: [.72, .60, 1], solC: c3(0xffe2ae), hondo: c3(0x04202b), medio: c3(0x0d5a66), brillo: c3(0x5fe0c8), det: 3.2, bruma: .22, nubes: .35, nubeC: c3(0x9fb0b8) },
  n1: { arr: c3(0x3f86b8), hor: c3(0xf2dfb8), sol: [.8, .56, 1], solC: c3(0xfff0c0), hondo: c3(0x07404d), medio: c3(0x1a8f96), brillo: c3(0x8ff2d8), det: 1.0, bruma: .04, nubes: 0, nubeC: c3(0xffffff) },
  n2: { arr: c3(0x24476b), hor: c3(0xd9d3c4), sol: [.2, .60, .9], solC: c3(0xffe9c0), hondo: c3(0x052f3f), medio: c3(0x12737f), brillo: c3(0x74ead0), det: 1.9, bruma: .10, nubes: 0, nubeC: c3(0xffffff) },
  n3: { arr: c3(0x2c3d55), hor: c3(0xb9cbd6), sol: [.35, .62, .5], solC: c3(0xeaf4ff), hondo: c3(0x0a2c3c), medio: c3(0x1f6677), brillo: c3(0x9fdfe0), det: 3.4, bruma: .24, nubes: .5, nubeC: c3(0xc4d3dc) },
  n4: { arr: c3(0x2a0b12), hor: c3(0xff9a3c), sol: [.74, .63, 1.6], solC: c3(0xffb050), hondo: c3(0x120d18), medio: c3(0x4a3040), brillo: c3(0xffa060), det: 5.0, bruma: .26, nubes: .85, nubeC: c3(0xb8623a) },
  n5: { arr: c3(0x01030c), hor: c3(0x5f9fd8), sol: [.82, .60, 1], solC: c3(0xffffff), hondo: c3(0x04162c), medio: c3(0x155a8a), brillo: c3(0x9fe4ff), det: 7.5, bruma: .24, nubes: 1.2, nubeC: c3(0xe8f1f8) },
  calma: { arr: c3(0x35679a), hor: c3(0xffd9b0), sol: [.70, .505, 1.2], solC: c3(0xffe0a8), hondo: c3(0x0a3a4c), medio: c3(0x1c7f8c), brillo: c3(0x8ff2d8), det: 1.4, bruma: .1, nubes: 0, nubeC: c3(0xffffff) },
};

const R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
R.setPixelRatio(1); R.setSize(W, H, false); R.outputColorSpace = T.LinearSRGBColorSpace; R.autoClear = false;
const RUIDO = `
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+vec2(7.1,3.7);a*=.5;}return s;}
float encaje(vec2 p){float a=.55,s=0.;for(int i=0;i<3;i++){s+=a*(1.-abs(2.*n2(p)-1.));p=p*2.1+3.3;a*=.5;}return s;}
`;
const NS = 72, ALTO = 10;     // filas del perfil y alto de la ola en unidades
const U = { t: { value: 0 }, arr: { value: c3(0) }, hor: { value: c3(0) }, sol: { value: new T.Vector3() }, solC: { value: c3(0) }, hondo: { value: c3(0) }, medio: { value: c3(0) }, brillo: { value: c3(0) },
  det: { value: 1 }, bruma: { value: 0 }, nubes: { value: 0 }, nubeC: { value: c3(0) }, perfil: { value: [] }, alto: { value: ALTO }, zo: { value: -9 }, estrellas: { value: 0 }, anillo: { value: 0 }, espuma: { value: 1 }, quieto: { value: 0 } };
for (let i = 0; i <= NS; i++) U.perfil.value.push(new T.Vector4());
const cam = new T.PerspectiveCamera(56, W / H, .1, 400);

// ------------------------------------------------------------ cielo
const esCielo = new T.Scene(), camC = new T.Camera();
esCielo.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `precision highp float;uniform float t,estrellas;uniform vec3 arr,hor,sol,solC;${RUIDO}
void main(){vec2 p=gl_FragCoord.xy/vec2(1080.,1920.);float v=clamp((p.y-.36)/.64,0.,1.);vec3 a=mix(hor,arr,pow(v,.62));
 vec2 q=vec2(p.x*1.1,p.y*2.6);float c=fbm(q*2.4+vec2(t*.05,0.)+fbm(q*3.+t*.03)*.8);
 a=mix(a,mix(hor*1.05,arr*.7,.35),smoothstep(.42,.8,c)*.75*(1.-estrellas));
 float d=length((p-sol.xy)*vec2(1.,1.78));a+=solC*(.55*exp(-d*5.)+.9*exp(-d*22.))*sol.z;
 vec2 e=floor(gl_FragCoord.xy/6.);a+=step(.995,h2(e))*estrellas*smoothstep(.45,.9,p.y)*(.5+.5*h2(e+3.))*smoothstep(3.,.5,length(fract(gl_FragCoord.xy/6.)*6.-3.));
 gl_FragColor=vec4(a,1.);}` })));

// ------------------------------------------------------------ mar y ola
const es = new T.Scene();
const NX = 150, geo = new T.PlaneGeometry(1, 1, NX, NS), pp = geo.attributes.position;
for (let j = 0, k = 0; j <= NS; j++) for (let i = 0; i <= NX; i++, k++) pp.setXYZ(k, (i / NX - .5) * 46, j, 0);
const VS = `uniform float t,alto,zo,quieto;uniform vec4 perfil[${NS + 1}];varying float s,y01;varying vec3 w,n;varying vec2 q;${RUIDO}
void main(){int j=int(position.y+.5);vec4 f=perfil[j];s=position.y/${NS}.;float x=position.x;
 float h=1.-.20*smoothstep(2.5,15.,abs(x-1.))+.13*(n2(vec2(x*.32+t*.12,1.))-.5)+.05*(n2(vec2(x*1.1-t*.3,4.))-.5);
 float corr=2.6*(n2(vec2(x*.16,t*.12+3.))-.5);vec3 p=vec3(x,f.y*alto*h,zo+f.x*alto*(.92+.1*h)+corr);
 vec3 N=vec3(-.05*(x-1.)*smoothstep(.2,.8,s)*.3,cos(f.z),sin(f.z));
 float b=n2(vec2(x*.9,s*14.-t*1.6))-.5;p+=N*b*.35*smoothstep(.02,.2,s)*(alto/10.);
 w=p;n=N;y01=f.y;q=vec2(x/10.,s);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const ola = new T.Mesh(geo, new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide, vertexShader: VS, fragmentShader: `precision highp float;
uniform float t,det,bruma,nubes,alto,espuma;uniform vec3 arr,hor,sol,solC,hondo,medio,brillo,nubeC;varying float s,y01;varying vec3 w,n;varying vec2 q;${RUIDO}
void main(){vec3 V=normalize(cameraPosition-w),N=normalize(n);
 vec2 u=vec2(q.x*det,s*det*1.15);float cae=t*(.55+.12*det);
 float ee=fbm(u*vec2(9.,2.2)-vec2(0.,cae*1.3)),e2=fbm(u*vec2(26.,5.)-vec2(0.,cae*2.6));
 N=normalize(N+vec3((ee-.47)*1.3+(e2-.47)*.7,0.,(e2-.47)*.4));
 float dentro=gl_FrontFacing?0.:1.;
 float luz=.5+.5*dot(N,normalize(vec3(-.35,.75,.55)));
 vec3 a=mix(hondo,medio,smoothstep(.12,.75,y01)*.9)*(.45+1.0*luz);
 float cerca=exp(-pow((q.x-(sol.x-.5)*1.3)*1.4,2.));
 a+=brillo*pow(clamp((y01-.42)/.58,0.,1.),1.8)*(.30+.75*cerca)*(.55+.9*ee);                 // luz que atraviesa la cresta
 a+=mix(hor,arr,.4)*pow(1.-max(dot(N,V),0.),3.)*.45;
 a+=solC*pow(max(dot(reflect(-normalize(vec3((sol.x-.5)*2.,.9,.4)),N),V),0.),30.)*.5;
 float en=encaje(u*vec2(7.,3.2)+vec2(ee*1.5,-cae*1.2));float hilo=smoothstep(.62,.86,fbm(u*vec2(17.,1.5)-vec2(0.,cae*1.8))+.10*y01);
 float f=smoothstep(.66,.90,en)*(.55*smoothstep(.75,.1,y01)+.28)+hilo*.75;
 f*=espuma;
 float bo=.80+.10*(fbm(vec2(q.x*det*7.,t*1.1))-.5)*2.;f=max(f,smoothstep(bo-.05,bo+.05,s)*(.55+.75*e2)*espuma);          // cresta blanca
 f=max(f,smoothstep(.30,.0,s)*smoothstep(.40,.70,en)*.65*espuma);
 a=mix(a,mix(vec3(.62,.72,.78),vec3(1.),luz)*mix(vec3(1.),hor*1.25,.35)*(.72+.5*e2),clamp(f,0.,1.));
 a*=1.-.15*dentro*smoothstep(.6,.9,s);a+=vec3(.20,.22,.22)*smoothstep(bo-.02,bo+.08,s)*(.5+e2)*mix(vec3(1.),hor,.5);a*=1.-.42*smoothstep(bo-.26,bo-.05,s)*(1.-smoothstep(bo-.05,bo+.02,s));
 a=mix(a,mix(hor,arr,.25),clamp(bruma*(.35+.9*y01),0.,.8));
 if(nubes>0.){float yy=w.y/alto;float c=fbm(vec2(q.x*3.2+t*.10,yy*5.+1.));float c2=fbm(vec2(q.x*9.-t*.06,yy*14.));
  float ban=exp(-pow((yy-.52)/.13,2.))+.75*exp(-pow((yy-.80)/.07,2.));a=mix(a,nubeC*(.72+.55*c2),clamp(smoothstep(.36,.68,c*.8+c2*.2)*ban*nubes,0.,.93));}
 gl_FragColor=vec4(a,1.);}` }));
ola.frustumCulled = false; es.add(ola);
// Mar delante de la ola (y horizonte en la calma), con el anillo de la última ondita.
const mar = new T.Mesh(new T.PlaneGeometry(400, 260).rotateX(-Math.PI / 2).translate(0, 0, -110), new T.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
  fragmentShader: `precision highp float;uniform float t,det,anillo,quieto,espuma;uniform vec3 arr,hor,sol,solC,hondo,medio;varying vec3 w;${RUIDO}
void main(){vec3 V=normalize(cameraPosition-w);float d=length(cameraPosition-w);vec2 p=w.xz*(.35+.18*det)*mix(1.,.6,quieto);float am=mix(1.,.30,quieto)/(1.+d*.02);
 float a1=fbm(p*vec2(1.,1.6)+vec2(0.,t*.7)),a2=fbm(p*2.7-vec2(t*.4,t*.6));vec3 N=normalize(vec3((a1-.47)*1.1*am,1.,(a2-.47)*1.3*am));
 if(anillo>0.){vec2 c=w.xz-vec2(1.1,1.2);c.y*=1.;float r=length(c);float k=0.;for(int i=0;i<3;i++){float rr=anillo-float(i)*.62;if(rr>0.)k+=cos(clamp((r-rr)*9.,-1.57,1.57))*exp(-rr*.28)*step(abs(r-rr),.175);}
  N=normalize(N+vec3(c.x/r,0.,c.y/r)*k*1.3);}
 float fr=.06+.94*pow(1.-max(dot(N,V),0.),4.);vec3 r=reflect(-V,N);float v=clamp(r.y*1.5,0.,1.);vec3 ci=mix(hor,arr,pow(v,.6));
 vec3 a=mix(mix(hondo,medio,.35)*(.7+.6*a1),ci,clamp(fr,0.,1.));
 vec3 S=normalize(vec3((sol.x-.5)*1.15,.10,-1.));a+=solC*pow(max(dot(r,S),0.),260.)*.8*sol.z*quieto;
 float e=smoothstep(.70,.90,encaje(p*1.3+vec2(a1*1.4,t*.5)))*espuma*(1.-quieto);a=mix(a,vec3(.8,.88,.92)*mix(vec3(1.),hor,.3),e*.32);
 a=mix(a,hor,smoothstep(40.,170.,d)*.85);gl_FragColor=vec4(a,1.);}` }));
es.add(mar);
// Rocío: gotas que salen de la cresta y caen por delante.
const NP = 9000, gp = new T.BufferGeometry(), r1 = new Float32Array(NP * 3), r2 = new Float32Array(NP * 3);
for (let i = 0; i < NP; i++) { r1.set([(azar(i) - .5) * 34, azar(i + .3), azar(i + .6)], i * 3); r2.set([azar(i + .1), azar(i + .2), azar(i + .45)], i * 3); }
gp.setAttribute('position', new T.BufferAttribute(r1, 3)); gp.setAttribute('b', new T.BufferAttribute(r2, 3));
const up = Object.assign({ punta: { value: new T.Vector3() }, fuerza: { value: 1 }, tam: { value: 1 } }, U);
const rocio = new T.Points(gp, new T.ShaderMaterial({ uniforms: up, transparent: true, depthWrite: false, vertexShader: `uniform float t,alto,zo,fuerza,tam;uniform vec3 punta;attribute vec3 b;varying float al;${RUIDO}
void main(){float e=fract(t*(.45+.3*b.x)+position.y);float x=position.x;float h=1.-.20*smoothstep(2.5,15.,abs(x-1.))+.13*(n2(vec2(x*.32+t*.12,1.))-.5);float corr=2.6*(n2(vec2(x*.16,t*.12+3.))-.5);
 vec3 p=vec3(x+(b.y-.5)*2.*e,punta.y*alto*h+(b.z*2.6*e-7.5*e*e)*(alto/10.)*(.4+b.x),zo+punta.x*alto+corr+(b.y*3.5*e-.5)*(alto/10.));
 vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp((26.+90.*b.z*b.z*e)*tam*10./-m.z,1.5,90.);al=(1.-e)*smoothstep(0.,.06,e)*fuerza*(.25+.5*b.x);}`,
  fragmentShader: 'uniform vec3 hor;varying float al;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(vec3(1.),hor,.25),al*smoothstep(.5,.0,d)*.8);}' }));
rocio.frustumCulled = false; rocio.renderOrder = 5; es.add(rocio);

// ------------------------------------------------------------ lo que da la escala
const luzS = new T.DirectionalLight(0xfff2dd, 1.5); luzS.position.set(-5, 8, 7); const luzA = new T.HemisphereLight(0xcfe4ff, 0x33404a, .8); es.add(luzS, luzA);
const mat = (c, e = {}) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .9, flatShading: true }, e));
const caja = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; };
const objetos = {};
const grupo = (n) => { const o = new T.Group(); objetos[n] = o; es.add(o); return o; };
// n1: casas de madera que saltan en tablas.
const casas = grupo('n1'), tablas = [];
[[1.2, -.6, 0xd9a25e, 0], [3.7, -2.6, 0xc9584a, 1], [-2.2, -3.0, 0x86a8b0, 2]].forEach(([x, z, col, n]) => {
  const ca = new T.Group(); ca.position.set(x, .0, z); ca.rotation.y = -.35 + n * .3; ca.scale.setScalar(1.7); casas.add(ca); ca.userData.n = n;
  const pon = (m) => { m.userData = { p: m.position.clone(), r: m.rotation.clone(), k: tablas.length, n }; ca.add(m); tablas.push(m); };
  const mm = [mat(col), mat(new T.Color(col).multiplyScalar(.84))], bl = mat(0xf2ead8), te = [mat(0x5a4038), mat(0x4a342e)];
  for (let k = 0; k < 7; k++) { pon(caja(1.7, .19, .06, mm[k % 2], 0, .55 + k * .195, .7)); pon(caja(1.7, .19, .06, mm[k % 2], 0, .55 + k * .195, -.7)); pon(caja(.06, .19, 1.4, mm[(k + 1) % 2], .85, .55 + k * .195, 0)); pon(caja(.06, .19, 1.4, mm[(k + 1) % 2], -.85, .55 + k * .195, 0)); }
  for (let k = 0; k < 6; k++) for (const l of [-1, 1]) { const b = caja(.37, .06, 1.12, te[k % 2], -.95 + k * .38, 2.17, l * .46); b.rotation.x = l * .72; pon(b); }
  pon(caja(.44, .85, .07, mat(0x4a2c1e), -.35, .87, .74)); pon(caja(.5, .46, .07, bl, .42, 1.15, .74)); pon(caja(.4, .36, .08, mat(0x8fd0e8, { roughness: .2 }), .42, 1.15, .75));
  for (const a of [-.75, .75]) for (const b of [-.6, .6]) pon(caja(.1, .6, .1, bl, a, .2, b));
});
// n3: Empire State a escala y laderas con pinos; n5: el Everest.
function montana(ancho, fondo, n, altura, nieve, roca, semilla) {
  const q = new T.PlaneGeometry(ancho, fondo, n, n).rotateX(-Math.PI / 2).toNonIndexed(), v = q.attributes.position, col = [];
  for (let i = 0; i < v.count; i++) v.setY(i, altura(v.getX(i), v.getZ(i)));
  q.computeVertexNormals(); const nn = q.attributes.normal, c = new T.Color();
  for (let i = 0; i < v.count; i++) { const y = v.getY(i), ny = nn.getY(i), k = suave(nieve - .7, nieve + .7, y + (ruido2(v.getX(i) * 3 + semilla, v.getZ(i) * 3) - .5) * 1.6) * suave(.30, .55, ny); c.copy(roca[i % 2]).lerp(c3(0xdfe9f5), k); col.push(c.r, c.g, c.b); }
  q.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return new T.Mesh(q, mat(0xffffff, { vertexColors: true }));
}
const cresta = (x, z, s) => { let a = 1, f = 1, y = 0; for (let i = 0; i < 5; i++) { y += a * (1 - Math.abs(2 * ruido2(x * f + s, z * f + s * 2) - 1)); a *= .5; f *= 2.05; } return y / 1.9; };
const fiordo = grupo('n3');
fiordo.add(montana(40, 16, 70, (x, z) => { const l = Math.max(0, (x < 0 ? -x - 2.6 : x - 2.2)); return -1.4 + Math.min(l * 2.3, 6.8) * (.45 + .8 * cresta(x * .22, z * .22, 4)); }, 2.4, [c3(0x35523f), c3(0x2b4536)], 3)); fiordo.children[0].position.set(0, 0, -3);
const esb = new T.Group(), fach = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 512; const q = c.getContext('2d'); q.fillStyle = '#b9ad9c'; q.fillRect(0, 0, 128, 512);
  for (let x = 0; x < 12; x++) { q.fillStyle = '#8d8375'; q.fillRect(x * 10.7 + 7.5, 0, 3, 512); for (let y = 0; y < 64; y++) { q.fillStyle = azar(x * 7 + y * 13) > .72 ? '#ffe9a8' : '#3c4654'; q.fillRect(x * 10.7 + 1.5, y * 8 + 2, 5, 5); } } const tx = new T.CanvasTexture(c); tx.wrapS = tx.wrapT = T.RepeatWrapping; return tx; })();
[[1.5, .9, 1.2, 0], [1.25, 1.2, 1.0, .9], [.95, 2.6, .8, 2.1], [.8, .35, .68, 4.7], [.6, .25, .5, 5.05]].forEach(([w, h, d, y]) => { const tx = fach.clone(); tx.needsUpdate = true; tx.repeat.set(w / 2.6, h / 6); esb.add(caja(w, h, d, new T.MeshStandardMaterial({ map: tx, roughness: .8 }), 0, y + h / 2, 0)); });
const pt = new T.Mesh(new T.CylinderGeometry(.13, .22, .55, 10), mat(0xcfd6dd)); pt.position.y = 5.55; const an = new T.Mesh(new T.CylinderGeometry(.02, .05, 1.0, 6), mat(0xe8edf2)); an.position.y = 6.3; esb.add(pt, an);
esb.position.set(1.35, -.3, -3.2); esb.rotation.y = .5; fiordo.add(esb);
const everest = grupo('n5');
{ const pico = (x, z) => { const d = Math.hypot(x - 1.5, (z + .5) * 1.1); return 5.9 * Math.exp(-Math.pow(d / 2.7, 1.12)) + 3.0 * Math.exp(-Math.pow(Math.hypot(x + 2.6, z + 2) / 2.4, 1.3)) + 2.6 * Math.exp(-Math.pow(Math.hypot(x - 5.2, z + 1.5) / 2.2, 1.3)); };
  everest.add(montana(30, 14, 110, (x, z) => -1.5 + pico(x, z) * (.72 + .48 * cresta(x * .42, z * .42, 9)) + .9 * cresta(x * .6, z * .6, 2) - .35 * Math.max(0, z - 2.6), 2.6, [c3(0x5a6472), c3(0x4a5361)], 5)); everest.position.set(.2, 0, -3); }
// Barco carguero diminuto para la apertura.
const barco = grupo('abre'); barco.add(caja(2.6, .34, .5, mat(0x9c2f28), 0, 0, 0), caja(2.2, .08, .52, mat(0xe8e2d4), 0, .2, 0), caja(.32, .55, .42, mat(0xf4f1ea), -1.0, .5, 0));
for (let i = 0; i < 12; i++) barco.add(caja(.27, .17, .4, mat([0x2f7de1, 0xf2c230, 0x34b57a, 0xe2703c][i % 4]), -.6 + (i % 6) * .3, .33 + Math.floor(i / 6) * .18, 0));

// ------------------------------------------------------------ perfil de la ola
let punta = new T.Vector2();
function perfil(enrosca) {
  const an = (s) => Math.PI * (.52 + .78 * enrosca) * Math.pow(suave(.12, 1.18, s), 1.25) * 1.12;
  let z = 0, y = 0, mx = 0; const pts = [];
  for (let i = 0; i <= NS; i++) { const a = an(i / NS); pts.push([z, y, a]); z -= Math.cos(a) / NS * (i < NS * .3 ? 1.5 : 1); y += Math.sin(a) / NS; mx = Math.max(mx, y); }
  const e = 1 / mx, zm = Math.min(...pts.map(p => p[0]));
  pts.forEach((p, i) => U.perfil.value[i].set((p[0] - zm) * e, p[1] * e, p[2], 0)); punta.set((pts[NS][0] - zm) * e, pts[NS][1] * e);
}
const enPantalla = (v) => { v.project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
function puntoOla(x, s) { const i = Math.floor(s * NS), f = U.perfil.value[i].clone().lerp(U.perfil.value[Math.min(NS, i + 1)], s * NS - i); return new T.Vector3(x, f.y * U.alto.value * .97, U.zo.value + f.x * U.alto.value + .1); }

// ------------------------------------------------------------ dibujo 2D
function orion(x, y, e, pose, mood, t, giro, sombra = true) {
  PERS3D.dibujar(g, { id: 1, accent: '#ff8a3d', secondary: '#14213d', skin: '#c98e66', hair: '#1d140f', hair2: '#3b2a1e', lips: '#8a4b3a', iris: '#4a3020' }, x, y, e, { pose, mood, t, yaw: giro, sombra });
}
function saliente(y, c1, c2, borde, semilla) { // roca en primer plano donde está Orion
  g.save(); g.beginPath(); g.moveTo(-60, H + 60); g.lineTo(-60, y - 6); let x = -60;
  const p = []; for (let i = 0; i <= 15; i++) { x = -60 + i * 50; const yy = y + (i < 11 ? (azar(i + semilla) - .5) * 16 : (i - 10) * 46 + azar(i + semilla) * 26); p.push([x, yy]); g.lineTo(x, yy); }
  g.lineTo(x + 60, H + 60); g.closePath(); const gr = g.createLinearGradient(0, y, 0, H); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fill();
  g.strokeStyle = borde; g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.stroke();
  g.globalAlpha = .28; g.strokeStyle = '#000'; g.lineWidth = 5; for (let i = 0; i < 9; i++) { const a = 20 + i * 70, b = y + 60 + azar(i + semilla * 2) * 130; g.beginPath(); g.moveTo(a, b); g.lineTo(a + 40, b + 46); g.lineTo(a + 22, b + 100); g.stroke(); } g.restore();
}
function bote(x, y, inc, t) {
  g.save(); g.translate(x, y); g.rotate(inc); g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = '#120a10';
  g.beginPath(); g.moveTo(-250, -70); g.quadraticCurveTo(0, -20, 270, -84); g.quadraticCurveTo(215, 66, 120, 70); g.lineTo(-130, 70); g.quadraticCurveTo(-215, 50, -250, -70); g.closePath();
  const gr = g.createLinearGradient(0, -70, 0, 70); gr.addColorStop(0, '#d9823f'); gr.addColorStop(1, '#7a3a1c'); g.fillStyle = gr; g.fill(); g.stroke();
  g.lineWidth = 4; g.strokeStyle = 'rgba(40,14,6,.6)'; for (const k of [-18, 18]) { g.beginPath(); g.moveTo(-222, k - 6); g.quadraticCurveTo(0, k + 26, 236, k - 16); g.stroke(); }
  g.lineWidth = 14; g.strokeStyle = '#f7ead2'; g.beginPath(); g.moveTo(-250, -72); g.quadraticCurveTo(0, -22, 270, -86); g.stroke(); g.restore();
}
function dinos(t) { // siluetas a contraluz sobre el risco de la derecha
  g.save(); g.fillStyle = '#160a0c'; g.beginPath(); g.moveTo(560, H + 40); g.lineTo(640, 1330); g.quadraticCurveTo(820, 1225, W + 40, 1250); g.lineTo(W + 40, H + 40); g.fill();
  g.strokeStyle = 'rgba(255,150,70,.75)'; g.lineWidth = 6; g.beginPath(); g.moveTo(560, H + 40); g.lineTo(640, 1330); g.quadraticCurveTo(820, 1225, W + 40, 1250); g.stroke();
  g.lineCap = 'round'; g.lineJoin = 'round'; const m = Math.sin(t * 3) * 10;
  const cuello = (dx, dy, e, mm) => { g.save(); g.translate(dx, dy); g.scale(e, e); g.fillStyle = g.strokeStyle = '#1d0d10';
    g.beginPath(); g.ellipse(0, -120, 120, 66, -.06, 0, 7); g.fill(); for (const [x, l] of [[-70, 0], [-30, 1], [48, 0], [82, 1]]) { g.lineWidth = 34; g.beginPath(); g.moveTo(x, -90); g.lineTo(x + (l ? 6 : -4), -8); g.stroke(); }
    const lin = (ps) => { for (const [a, b, c, d, w1] of ps) { g.lineWidth = w1; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } };
    lin([[-90, -135, -130, -190, 58], [-130, -190, -160, -262, 44], [-160, -262, -178, -330 + mm, 34], [-178, -330 + mm, -222, -346 + mm, 34], [95, -120, 165, -92, 50], [165, -92, 240, -76, 28], [240, -76, 310, -88 - mm, 14]]); g.restore(); };
  cuello(850, 1262, .85, m); cuello(1035, 1254, .42, -m);
  g.restore();
}
function meteoros(t) {
  g.save(); g.globalCompositeOperation = 'lighter'; const e = t - K.n4;
  for (let i = 0; i < 9; i++) { const f = ((e * (.5 + .3 * azar(i)) + azar(i + 3)) % 1), x = mez(1250, 60, f) * (.5 + azar(i + 5) * .9), y = -100 + f * 820, l = 150 + 160 * azar(i + 8);
    const gr = g.createLinearGradient(x, y, x + l, y - l * .72); gr.addColorStop(0, 'rgba(255,235,190,.95)'); gr.addColorStop(.2, 'rgba(255,140,50,.7)'); gr.addColorStop(1, 'rgba(255,60,0,0)'); g.strokeStyle = gr; g.lineWidth = 7 + 9 * azar(i + 2); g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y - l * .72); g.stroke(); }
  g.restore();
}
function surfista(t) {
  const e = t - K.n2, x = (q) => 4.2 - q * 1.65, s = (q) => .50 - .045 * q + .035 * Math.sin(q * 2.6);
  g.save(); g.lineCap = 'round';
  for (let k = 34; k > 0; k--) { const q = e - k * .045; if (q < -.6) continue; const [a, b] = enPantalla(puntoOla(x(q), s(q))), [c, d] = enPantalla(puntoOla(x(q + .05), s(q + .05))); g.strokeStyle = `rgba(255,255,255,${.85 * (1 - k / 35)})`; g.lineWidth = 5 + k * .75; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
  const [a, b] = enPantalla(puntoOla(x(e), s(e))); g.translate(a, b); g.rotate(-.35 + .15 * Math.sin(e * 5)); g.scale(1.25, 1.25);
  g.fillStyle = '#ffd23f'; g.strokeStyle = '#0a0712'; g.lineWidth = 4; g.beginPath(); g.ellipse(0, 0, 38, 7, 0, 0, 7); g.fill(); g.stroke();
  g.strokeStyle = '#10131c'; g.lineWidth = 9; g.beginPath(); g.moveTo(-12, -4); g.lineTo(-6, -20); g.lineTo(12, -4); g.moveTo(-6, -20); g.lineTo(-2, -42); g.moveTo(-26, -40); g.lineTo(-2, -38); g.lineTo(20, -30); g.stroke();
  g.fillStyle = '#c98e66'; g.beginPath(); g.arc(1, -53, 8.5, 0, 7); g.fill(); g.restore();
}
function etiqueta(s, x, y, x2, y2, k) { if (k <= 0) return; g.save(); g.globalAlpha = k; g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y + 14); g.lineTo(x2, y2); g.stroke(); texto(s, x, y, 34, '#fff', 800); g.restore(); }
function texto(s, x, y, tam, color, peso = 900, al = 'center') { g.font = `${peso} ${tam}px Mont`; g.textAlign = al; g.lineJoin = 'round'; g.lineWidth = tam * .2; g.strokeStyle = 'rgba(4,6,14,.92)'; g.strokeText(s, x, y); g.fillStyle = color; g.fillText(s, x, y); }
function marcador(t) {
  if (t < K.n1 || t > K.cae) return;
  const n = NIVEL.filter(q => t >= q[0]).length, [a, cifra, nota, color] = NIVEL[n - 1], e = t - a, pop = 1 + .55 * Math.exp(-e * 9);
  texto(`LEVEL ${n}`, W / 2, 196, 44, '#fff', 800);
  g.save(); g.translate(W / 2, 290); g.scale(pop, pop); texto(cifra, 0, 30, 132, color); g.restore();
  for (let i = 0; i < 5; i++) { const x = 200 + i * 138; g.fillStyle = 'rgba(4,6,14,.8)'; g.beginPath(); g.roundRect(x, 356, 128, 26, 13); g.fill(); g.fillStyle = i <= n - 1 ? color : 'rgba(255,255,255,.16)'; const w = i === n - 1 ? 120 * cl(e / .5) : 120; if (w > 4) { g.beginPath(); g.roundRect(x + 4, 360, w, 18, 9); g.fill(); } }
  if (e > 1.0) { const q = frena((e - 1) / .25); g.globalAlpha = q; texto(nota, W / 2, 446 + 20 * (1 - q), 46, color); g.globalAlpha = 1; }
}
function subtitulos(t) {
  const b = (window.__SUBS || []).find(b => t >= b.a && t < b.b); if (!b) return;
  g.font = '900 76px Mont'; const esp = 22, lineas = [[]]; let an = 0;
  for (const p of b.p) { const w = g.measureText(p.w).width; if (an + w > 860) { lineas.push([]); an = 0; } lineas[lineas.length - 1].push({ ...p, an: w }); an += w + esp; }
  lineas.forEach((l, i) => { let x = W / 2 - (l.reduce((s, p) => s + p.an, 0) + esp * (l.length - 1)) / 2; for (const p of l) { texto(p.w, x, 1306 + i * 92, 76, t >= p.a && t < p.f ? '#38e1ff' : '#fff', 900, 'left'); x += p.an + esp; } });
}
function espuma(t, k) { // pared de espuma que tapa la pantalla al desplomarse
  if (k <= 0) return; g.save();
  for (let i = 0; i < 105; i++) { const a = azar(i), r = (100 + 330 * azar(i + 2)) * (.5 + k), x = azar(i + 5) * 1400 - 160 + Math.sin(t * 3 + i) * 20, y0 = H + 300 - (H + 700) * cl(k * 1.35 - a * .35) + (azar(i + 7)) * 1500, y = y0 + Math.sin(t * 9 + i) * 14;
    const c = 214 + Math.floor(41 * azar(i + 9)), b = g.createRadialGradient(x, y - r * .2, 0, x, y, r); b.addColorStop(0, `rgba(${c},${c + 4 > 255 ? 255 : c + 4},255,${.62 * Math.min(1, k * 2)})`); b.addColorStop(.6, `rgba(${c - 8},${c},${Math.min(255, c + 6)},${.45 * Math.min(1, k * 2)})`); b.addColorStop(1, 'rgba(225,238,245,0)'); g.fillStyle = b; g.fillRect(x - r, y - r, r * 2, r * 2); }
  g.fillStyle = `rgba(236,244,248,${.12 * suave(.55, 1, k)})`; g.fillRect(0, 0, W, H); g.restore();
}

// Bahía de Lituya, 1958: se desprende media ladera y el chapuzón trepa por la montaña.
function derrumbe(t) {
  const e = t - (K.n3 + 2.3); if (e < 0) return; g.save(); g.lineJoin = 'round';
  for (let i = 0; i < 26; i++) { const q = e - azar(i) * .7; if (q < 0 || q > 1.15) continue; const x = -90 + azar(i + 3) * 150 + 330 * q, y = 640 + azar(i + 5) * 220 + 260 * q + 560 * q * q, r = 34 + 62 * azar(i + 7);
    g.save(); g.translate(x, y); g.rotate(q * 5 * (azar(i + 2) - .2)); g.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283, rr = r * (.7 + .45 * azar(i * 7 + k)); g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fillStyle = ['#59636b', '#465058', '#e6eef4'][i % 3]; g.fill(); g.strokeStyle = '#10161c'; g.lineWidth = 6; g.stroke(); g.restore(); }
  const f = e - 1.1; if (f > 0) for (let i = 0; i < 260; i++) { const q = f - azar(i) * 1.7; if (q < 0 || q > 1.5) continue; const v = .45 + .55 * azar(i + 4), x = 300 + (azar(i + 2) - .5) * 200 + (azar(i + 3) - .5) * 460 * q, y = 1480 - 1900 * v * q + 900 * q * q, r = (22 + 80 * azar(i + 6)) * (.5 + q);
    g.globalAlpha = cl(q * 8) * cl(1.5 - q) * .62; const b = g.createRadialGradient(x, y, 0, x, y, r); b.addColorStop(0, '#fff'); b.addColorStop(.5, 'rgba(226,240,248,.7)'); b.addColorStop(1, 'rgba(210,230,242,0)'); g.fillStyle = b; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  g.restore();
}

// ------------------------------------------------------------ cuadro
window.__listo = document.fonts.load('800 60px Mont').then(() => { R.compile(es, cam); });
function mezclaAspecto(a, b, k) { for (const n of ['arr', 'hor', 'solC', 'hondo', 'medio', 'brillo', 'nubeC']) U[n].value.copy(a[n]).lerp(b[n], k); U.sol.value.set(...a.sol.map((v, i) => mez(v, b.sol[i], k))); for (const n of ['det', 'bruma', 'nubes']) U[n].value = mez(a[n], b[n], k); }
window.__cuadro = (t) => {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const n = NIVEL.filter(q => t >= q[0]).length, cayendo = t >= K.cae, calma = t >= K.calma - .35;
  const tramo = calma ? 'calma' : n ? 'n' + n : 'abre', e = t - (n ? NIVEL[n - 1][0] : 0), dur = n ? (n < 5 ? NIVEL[n][0] : K.cae) - NIVEL[n - 1][0] : K.n1, k = cl(e / dur);
  const vuelve = suave(K.sube, K.fin, t);
  if (tramo === 'calma') mezclaAspecto(ASPECTO.calma, ASPECTO.abre, vuelve); else mezclaAspecto(ASPECTO[tramo], ASPECTO[tramo], 0);
  U.t.value = t; U.estrellas.value = tramo === 'n5' ? 1 : 0; U.quieto.value = calma ? 1 - vuelve : 0; U.anillo.value = calma ? Math.max(.01, (t - K.calma + .1) * 1.5) : 0; U.espuma.value = 1;
  // Alto, avance y enrosque de la ola en cada tramo.
  let alto = 10, zo = -9, enr = .8, golpe = 0, ojo = [0, 1.5, 9], mira = [0, 4.9, -6];
  if (tramo === 'abre') { alto = 12.2 + .7 * k; zo = -11.5 + 3.0 * k; enr = .72 + .28 * k; mira = [0, 5.6, -6]; }
  else if (tramo === 'calma') { alto = .001 + 12.2 * Math.pow(vuelve, 1.6); zo = -16 + 4.5 * vuelve; enr = .72 * vuelve; mira = [0, mez(1.5, 5.6, vuelve), -6]; ojo = [0, 2.3 - .8 * vuelve, 9]; }
  else {
    const crece = frena(e / .85); alto = mez(1.5, 9.3, crece) + .9 * k; zo = mez(-14, -10.5, crece) + 1.6 * k; enr = .30 + .42 * crece + .28 * k; golpe = Math.exp(-e * 4);
    if (n === 1) { alto = mez(2.2, 5.6, crece) * (1 - .52 * suave(1.35, 2.3, e)); const av = suave(.8, 2.1, e); zo = -11 + 1.0 * crece + 7.2 * av; ojo = [0, 1.7, 9]; mira = [0, 3.4, -6]; }
    if (n === 5) { const av = suave(1.5, 2.9, e); alto += 1.1 * av; zo += 6.0 * av; }
    if (cayendo) { const f = t - K.cae, c = cl(f / 1.5); alto = mez(alto, 1.2, c * c); zo += 6 * c; enr = 1; }
  }
  U.alto.value = alto; U.zo.value = zo; perfil(enr); up.punta.value.set(punta.x, punta.y, 0); up.fuerza.value = calma ? vuelve * .5 : 1; up.tam.value = [1, 1.15, 1, .75, .6, .5][n];
  ola.visible = alto > .05;
  for (const q in objetos) objetos[q].visible = q === tramo;
  if (tramo === 'n1') for (const m of tablas) {
    const u = m.userData, toca = [1.42, 1.18, 1.05][u.n], f = Math.max(0, e - toca - azar(u.k + 1) * .12), r = azar(u.k);
    m.position.set(u.p.x + (r - .5) * 5 * f, u.p.y + (3.2 + 3.4 * azar(u.k + 5)) * f - 4.6 * f * f, u.p.z + (1.4 + 3.2 * azar(u.k + 9)) * f); m.rotation.set(u.r.x + 9 * f * (r - .3), u.r.y + 7 * f * r, u.r.z + 8 * f * (azar(u.k + 3) - .5)); }
  if (tramo === 'abre') { const p = puntoOla(2.35, .60 + .05 * k); barco.position.copy(p); barco.rotation.set(-.75, .15, -.16 + .08 * Math.sin(t * 3)); barco.scale.setScalar(.62); }
  const sac = (tramo === 'abre' ? .05 : calma ? .03 * vuelve : .035 + .11 * golpe + (n === 1 ? .10 * Math.exp(-Math.abs(e - 1.6) * 2.5) : 0) + (cayendo ? .16 : 0));
  cam.position.set(ojo[0] + sac * Math.sin(t * 61), ojo[1] + sac * Math.cos(t * 53), ojo[2] - (calma ? 0 : .7 * k)); cam.lookAt(mira[0] + sac * Math.sin(t * 47), mira[1], mira[2]); cam.updateMatrixWorld();
  luzS.color.copy(U.solC.value); luzA.color.copy(U.hor.value); luzS.intensity = tramo === 'n4' ? .5 : 1.35;
  R.clear(); R.render(esCielo, camC); R.render(es, cam); g.drawImage(R.domElement, 0, 0);
  if (tramo === 'n2') surfista(t);
  if (tramo === 'n3' && !cayendo) { const v = new T.Vector3(0, 6.7, 0).applyMatrix4(esb.matrixWorld), [x, y] = enPantalla(v); etiqueta('EMPIRE STATE: 1,454 FT', Math.min(x, 800), y - 60, x, y + 4, suave(.7, 1, e)); }
  if (tramo === 'n5' && !cayendo) { const v = new T.Vector3(1.5, 6.0, -.5).applyMatrix4(everest.matrixWorld), [x, y] = enPantalla(v); etiqueta('EVEREST', x, y - 130, x, y - 75, suave(.35, .6, e) * (1 - suave(1.7, 2.0, e))); }
  if (tramo === 'n3') derrumbe(t);
  if (tramo === 'n4') { meteoros(t); dinos(t); }
  // Orion en primer plano.
  const mece = Math.sin(t * 2.1);
  if (tramo === 'abre' || calma) {
    const q = calma ? vuelve : 1, y = 1690 + mece * (5 + 13 * q), inc = (.02 + .05 * q) * Math.sin(t * 1.7) - .10 * q;
    g.save(); g.fillStyle = 'rgba(2,16,24,.35)'; g.beginPath(); g.ellipse(400, y + 66, 290, 26, 0, 0, 7); g.fill(); g.restore();
    orion(390, y + 26, 1.3, calma && q < .25 ? 'hold' : 'face', calma && q < .25 ? 'neutral' : 'crash', t, calma ? .45 : .2, false); bote(400, y, inc, t);
  } else if (!cayendo || t < K.cae + .8) {
    const S = [null, ['#c9a468', '#8a6a3c', '#f3dba6'], ['#4d5a5c', '#161d22', '#8fa3a3'], ['#50606a', '#141b24', '#e6f0f6'], ['#3a1c18', '#0d0608', '#ff9a50'], ['#d6e4f2', '#5a6c86', '#ffffff']][n];
    saliente(1690, S[0], S[1], S[2], n * 7); const susto = n === 1 && e < 1.0;
    orion(300, 1700, 1.38, n === 2 && e < 1.6 ? 'up' : 'face', susto ? 'neutral' : 'crash', t, .3);
  }
  // Salpicón del golpe contra las casas y desplome final.
  if (n === 1) { const f = e - 1.35; if (f > 0 && f < 1.9) { g.save(); for (let i = 0; i < 90; i++) { const q = f - azar(i) * .35; if (q < 0) continue; const x = 640 + (azar(i + 2) - .5) * 900 + (azar(i + 3) - .5) * 700 * q, y = 1330 - 1150 * q * (.5 + azar(i + 4)) + 1000 * q * q, r = 16 + 60 * azar(i + 6) * (1 + q); g.globalAlpha = cl(1 - q / 1.3) * .5; const b = g.createRadialGradient(x, y, 0, x, y, r); b.addColorStop(0, '#fff'); b.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = b; g.fillRect(x - r, y - r, 2 * r, 2 * r); } g.restore(); } }
  if (cayendo) espuma(t, t < 25.3 ? suave(K.cae + .3, 25.3, t) : 1 - suave(25.55, 26.3, t));
  for (const [a] of NIVEL) { const f = t - a; if (f >= 0 && f < .16) { g.fillStyle = `rgba(255,255,255,${.55 * (1 - f / .16)})`; g.fillRect(0, 0, W, H); } }
  marcador(t); subtitulos(t);
};
})();
