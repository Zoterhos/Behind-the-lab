// Reto por niveles "What if Earth kept spinning faster?": días de 20 h, 12 h, 6 h, 3 h y 84 minutos.
// Todo depende solo de t (segundos): __cuadro(t) dibuja un cuadro completo en #stage.
// Dos mundos 3D: el planeta (se achata, el mar se amontona, el ecuador sale volando) y una avenida en el ecuador
// (el Sol corre, el suelo se abre, todo pesa la mitad y al final todo se va al cielo).
(() => {
const T = THREE, W = 1080, H = 1920;
const stage = document.getElementById('stage'), g = stage.getContext('2d');
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suave = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mez = (a, b, k) => a + (b - a) * k;
const frena = (x) => 1 - Math.pow(1 - cl(x), 3);
const azar = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

const K = window.__TIEMPOS = { cerca: 2.66, parte: 5.3, n1: 6.62, n2: 10.62, n3: 14.2, abre: 16.1, n4: 18.14, n5: 21.54, vuela: 24.34, fin: 29.5 };
const NIVEL = [[K.n1, '20-HOUR DAY', 1250, 'THE EQUATOR FLOODS', '#38e1ff'], [K.n2, '12-HOUR DAY', 2080, 'SUNRISE EVERY 12 HOURS', '#ffd23f'], [K.n3, '6-HOUR DAY', 4150, 'THE CRUST SPLITS', '#ff9a3d'],
  [K.n4, '3-HOUR DAY', 8300, 'HALF YOUR WEIGHT', '#ff6a4d'], [K.n5, '84-MINUTE DAY', 17800, 'GRAVITY LOSES', '#ff3b5c']];

const R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
R.setPixelRatio(1); R.setSize(W, H, false); R.outputColorSpace = T.LinearSRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
const tex = {}, carga = new T.TextureLoader();
window.__listo = Promise.all(['luna', 'tierra', 'noche', 'nubes'].map((n) => carga.loadAsync(`texturas/${n}.jpg`).then((x) => { x.wrapS = T.RepeatWrapping; x.anisotropy = 4; tex[n] = x; })))
  .then(() => document.fonts.load('800 60px Mont')).then(() => { hacerEspacio(); hacerCalle(); });

const RUIDO = `
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n2(p);p*=2.03;a*=.5;}return s;}
float grieta(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 o=vec3(x,y,z);vec3 c=i+o;vec3 r=o+vec3(h3(c),h3(c+7.),h3(c+13.))-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}
 return sqrt(b)-sqrt(a);}
`;
// ------------------------------------------------------------ planeta
const SOL = new T.Vector3(-.55, .45, .75).normalize(), EJE = .42;   // inclinación con que se ve el disco
let E;
function hacerEspacio() {
  const es = new T.Scene(), cam = new T.PerspectiveCamera(38, W / H, .01, 600), grupo = new T.Group(); grupo.rotation.z = EJE; es.add(grupo);
  const u = { dia: { value: tex.tierra }, noche: { value: tex.noche }, nubes: { value: tex.nubes }, sol: { value: SOL }, t: { value: 0 }, giro: { value: 0 }, bor: { value: 0 }, a: { value: 0 }, b: { value: 0 }, her: { value: 0 }, agua: { value: 0 } };
  // Perfil: a = panza, b = filo del ecuador (la forma de lente que toma un planeta a punto de romperse).
  const vs = `uniform float a,b,agua;varying vec3 n,w,o;varying vec2 u;
vec2 per(float l){float c=max(cos(l),0.);return vec2(c*(1.+a*pow(c,5.)+b*pow(c,34.)+agua*(.24*pow(c,6.)-.062)+step(.0001,agua)*.003),sin(l)*(1.-.42*a-agua*.10));}
void main(){u=uv;o=position;float l=asin(clamp(position.y,-1.,1.));vec2 q=per(l),dq=(per(l+.01)-per(l-.01));float m=max(length(position.xz),1e-5);vec2 d=position.xz/m;
 vec3 N=vec3(d.x*dq.y,-dq.x,d.y*dq.y);n=normalize(mat3(modelMatrix)*N);vec4 z=modelMatrix*vec4(d.x*q.x,q.y,d.y*q.x,1.);w=z.xyz;gl_Position=projectionMatrix*viewMatrix*z;}`;
  const tierra = new T.Mesh(new T.SphereGeometry(1, 220, 200), new T.ShaderMaterial({ uniforms: { ...u, agua: { value: 0 } }, vertexShader: vs, fragmentShader: `
uniform sampler2D dia,noche,nubes;uniform vec3 sol;uniform float t,her,giro,bor,b;varying vec3 n,w,o;varying vec2 u;${RUIDO}
void main(){vec3 N=normalize(n),V=normalize(cameraPosition-w);float d=dot(N,sol),l=smoothstep(-.12,.4,d);vec3 a=vec3(0.),no=vec3(0.);float c=0.;
 for(int i=0;i<7;i++){vec2 q=u+vec2(giro+(float(i)/6.-.5)*bor,0.);a+=texture2D(dia,q).rgb;no+=texture2D(noche,q).rgb;c+=texture2D(nubes,q+vec2(t*.004,0.)).r;}a/=7.;no/=7.;c/=7.;
 float mar=smoothstep(.02,.16,a.b-a.r);a=pow(a,vec3(.95))*mix(1.6,1.15,her);a=mix(a,vec3(1.05-.25*her),c*(.85-.45*her));
 vec3 s=a*(l*1.15+.02);s+=no*vec3(1.2,.9,.55)*(1.-l)*1.2*(1.-c*.7);s+=vec3(1.,.9,.7)*mar*(1.-c)*pow(max(dot(reflect(-sol,N),V),0.),36.)*.7;
 if(her>0.){float ec=exp(-o.y*o.y*9.);float an=(u.x+giro)*6.28318;float r=sqrt(max(0.,1.-o.y*o.y));vec3 q=vec3(cos(an)*r,o.y,sin(an)*r);float g=grieta(q*3.4+.25*n2(q.xy*7.)),g2=grieta(q*9.);float an2=.03+.10*her*ec;
  s*=1.-.55*her*ec*smoothstep(an2*2.4,0.,g);s+=her*ec*(vec3(1.9,.62,.10)*smoothstep(an2,0.,g)+vec3(1.,.25,.03)*smoothstep(an2*3.,0.,g)*.5+vec3(1.1,.32,.05)*smoothstep(.06,0.,g2)*.8);
  s+=vec3(2.,.75,.18)*her*smoothstep(.16,0.,abs(o.y))*(.35+.65*fbm(vec2(an*9.,o.y*30.)));}
 float f=pow(1.-max(dot(N,V),0.),3.);s+=vec3(.25,.55,1.)*f*(l*.95+.05)*(1.-.6*her);gl_FragColor=vec4(pow(s,vec3(.88)),1.);}` }));
  grupo.add(tierra);
  // El mar amontonado: una segunda capa que solo asoma donde el agua ya pasó a la tierra.
  const mar = new T.Mesh(new T.SphereGeometry(1, 200, 160), new T.ShaderMaterial({ uniforms: { ...u, a: { value: 0 }, b: { value: 0 } }, vertexShader: vs, fragmentShader: `
uniform sampler2D nubes;uniform vec3 sol;uniform float t,giro,agua;varying vec3 n,w,o;varying vec2 u;${RUIDO}
void main(){vec3 N=normalize(n),V=normalize(cameraPosition-w);vec2 q=vec2((u.x+giro)*90.,o.y*26.);float f=fbm(q+vec2(t*.8,0.)),f2=fbm(q*2.7-vec2(t*1.3,t*.4));N=normalize(N+.10*vec3(f-.47,f2-.47,f-f2));
 float l=smoothstep(-.12,.4,dot(N,sol));float an0=(u.x+giro)*6.28318;float alto=agua*(.24*pow(max(1.-o.y*o.y,0.),3.)-.062)+.085*(fbm(vec2(an0*4.,o.y*11.))-.47)+.03*(fbm(vec2(an0*22.,o.y*50.))-.5);if(alto<0.)discard;vec3 a=mix(vec3(.05,.42,.62),vec3(.01,.13,.36),smoothstep(0.,.12,alto));a+=vec3(.5,.7,.8)*smoothstep(.62,.8,f*.5+f2*.55)*.5;
 a=mix(vec3(.95,1.,1.),a,smoothstep(0.,.010,alto));float c=texture2D(nubes,u+vec2(giro+t*.004,0.)).r;a=mix(a,vec3(1.),c*.45);
 vec3 s=a*(l*1.2+.02);s+=vec3(1.,.95,.8)*pow(max(dot(reflect(-sol,N),V),0.),60.)*1.1;s+=vec3(.25,.6,1.)*pow(1.-max(dot(normalize(n),V),0.),3.)*(l+.05);gl_FragColor=vec4(pow(s,vec3(.88)),1.);}` }));
  grupo.add(mar);
  const aire = new T.Mesh(new T.SphereGeometry(1, 120, 90), new T.ShaderMaterial({ side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: u, vertexShader: vs,
    fragmentShader: 'uniform vec3 sol;uniform float her;varying vec3 n,w;void main(){vec3 V=normalize(cameraPosition-w);float f=pow(clamp(dot(-normalize(n),V)*2.6,0.,1.),2.2);float l=smoothstep(-.3,.5,dot(normalize(n),sol));gl_FragColor=vec4(mix(vec3(.22,.5,1.),vec3(1.,.45,.15),her*.7)*f*l*1.1,1.);}' })); aire.scale.setScalar(1.05); grupo.add(aire);
  // Lo que sale disparado del ecuador: cada grano se suelta y sigue recto (tangente), lo que dibuja brazos en espiral.
  const M = 70000, pos = new Float32Array(M * 3), dat = new Float32Array(M * 3);
  for (let i = 0; i < M; i++) { const brazo = Math.floor(azar(i + .3) * 7), an = brazo / 7 * 6.2832 + Math.pow(azar(i + .11) - .5, 3) * 2.6; pos.set([an, azar(i + .37), (azar(i + .71) - .5)], i * 3); dat.set([azar(i + .51), .6 + .8 * azar(i + .61), Math.floor(azar(i + .81) * 10)], i * 3); }
  const gp = new T.BufferGeometry(); gp.setAttribute('position', new T.BufferAttribute(pos, 3)); gp.setAttribute('dat', new T.BufferAttribute(dat, 3));
  const up = { t: { value: 0 }, w: { value: 2.4 }, r: { value: 1.6 }, k: { value: 1 }, L: { value: 2.6 }, sol: { value: SOL } };
  const chispa = new T.Points(gp, new T.ShaderMaterial({ uniforms: up, transparent: true, depthWrite: false, vertexShader: `
uniform float t,w,r,k,L;attribute vec3 dat;varying vec3 c;varying float al;
void main(){float s=fract(t/L*dat.y*.9+position.y);float e=s*L*k;float t0=t-s*L;float f=position.x+w*t0;float ro=r*(.96+.04*dat.x);
 vec3 q=vec3(cos(f)*ro-(-sin(f))*0.,position.z*(.05+.28*e*dat.x),-sin(f)*ro)+vec3(-sin(f),0.,-cos(f))*w*.62*e*(.75+.5*dat.x)+vec3(cos(f),0.,-sin(f))*e*.18;
 c=dat.z<4.?mix(vec3(1.,.80,.38),vec3(.75,.16,.03),s*1.6):dat.z<7.?vec3(.62,.85,1.):vec3(.62,.50,.40);al=k*smoothstep(1.,.55,s)*smoothstep(0.,.04,s)*(dat.z<4.?1.:.75);
 vec4 m=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp((dat.x*dat.x*20.+5.)/-m.z*2.4,1.5,22.);}`,
    fragmentShader: 'varying vec3 c;varying float al;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c,al*smoothstep(.5,.12,d));}' }));
  chispa.frustumCulled = false; grupo.add(chispa);
  const N = 900, geo = new T.IcosahedronGeometry(1, 1), pp = geo.attributes.position;
  for (let i = 0; i < pp.count; i++) { const v = new T.Vector3().fromBufferAttribute(pp, i), s = .68 + .55 * azar(Math.round(v.x * 50) * 3.1 + Math.round(v.y * 50) * 7.7 + Math.round(v.z * 50) * 1.3); pp.setXYZ(i, v.x * s, v.y * s, v.z * s); }
  geo.computeVertexNormals();
  const rocas = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true, emissive: 0xff4a10, emissiveIntensity: .22 }), N); rocas.frustumCulled = false; grupo.add(rocas);
  const co = new T.Color(); for (let i = 0; i < N; i++) rocas.setColorAt(i, co.set([0x3a2c22, 0x241a16, 0x22301a, 0x4a3826, 0x1c2c3c][i % 5]));
  const sol = new T.DirectionalLight(0xfff4e0, 2.3); sol.position.copy(SOL).multiplyScalar(10); es.add(sol, new T.AmbientLight(0x8899bb, .35));
  const luna = new T.Mesh(new T.SphereGeometry(.42, 64, 40), new T.MeshStandardMaterial({ map: tex.luna, roughness: 1 })); es.add(luna);
  // Resplandor del Sol y nebulosa: el fondo nunca es negro puro.
  const fondo = new T.Mesh(new T.SphereGeometry(300, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: u, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float her;varying vec3 d;${RUIDO}
void main(){vec3 D=normalize(d);float f=fbm(D.xy*3.+D.z*2.),k=fbm(D.yz*4.+7.);vec3 a=mix(vec3(.012,.02,.055),vec3(.09,.06,.20),smoothstep(.35,.75,f));a+=mix(vec3(.0,.06,.12),vec3(.20,.06,.03),her)*smoothstep(.4,.8,k);float m=max(dot(D,normalize(vec3(-.42,.62,-.70))),0.);a+=vec3(1.,.72,.42)*(pow(m,14.)*.30+pow(m,220.)*1.3);gl_FragColor=vec4(a,1.);}` })); fondo.renderOrder = -2; es.add(fondo);
  const S = 2600, sp = new Float32Array(S * 3), sc = new Float32Array(S * 3);
  for (let i = 0; i < S; i++) { const z = azar(i + .15) * 2 - 1, a = azar(i + .25) * 6.283, s = Math.sqrt(1 - z * z); sp.set([Math.cos(a) * s * 200, z * 200, Math.sin(a) * s * 200], i * 3); const b = .25 + .8 * Math.pow(azar(i + .35), 4); sc.set([b, b, b * 1.1], i * 3); }
  const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.BufferAttribute(sp, 3)); ge.setAttribute('color', new T.BufferAttribute(sc, 3)); es.add(new T.Points(ge, new T.PointsMaterial({ size: 2.8, sizeAttenuation: false, vertexColors: true })));
  E = { es, cam, grupo, tierra, mar, aire, u, um: mar.material.uniforms, chispa, up, rocas, N, luna };
}
const m4 = new T.Matrix4(), qt = new T.Quaternion(), eu = new T.Euler(), v3 = new T.Vector3(), v4 = new T.Vector3();
// o: a, b, her, agua, giro (vueltas), bor, chorro (0-1), tau (reloj de lo que sale volando), roto (0-1)
function planeta(t, o, cam) {
  const { u, up } = E; u.t.value = t; u.a.value = o.a; u.b.value = o.b; u.her.value = o.her || 0; u.giro.value = -o.giro; u.bor.value = o.bor || 0;
  E.um.agua.value = o.agua || 0; E.mar.visible = o.agua > 0; const r = 1 + o.a + o.b, w = 2.4;
  E.chispa.visible = E.rocas.visible = o.chorro > 0; up.t.value = o.tau; up.r.value = r; up.k.value = o.chorro; up.w.value = w;
  if (o.chorro > 0) {
    for (let i = 0; i < E.N; i++) {
      const L = 3.1, vel = .6 + .5 * azar(i + .2), s = (((o.tau / L * vel + azar(i + .4)) % 1) + 1) % 1, t0 = o.tau - s * L / vel, f = Math.floor(azar(i + .3) * 7) / 7 * 6.2832 + (azar(i + .6) - .5) * .7 + w * t0, e = s * L * o.chorro, x = azar(i + .9);
      const v = w * .60 * (.7 + .5 * x) * e, ro = r * .97 + e * .16;
      v3.set(Math.cos(f) * ro - Math.sin(f) * v, (azar(i + .5) - .5) * (.06 + .34 * e), -Math.sin(f) * ro - Math.cos(f) * v);
      eu.set(o.tau * 3 * vel + i, i * 2 + o.tau * 2, 0); qt.setFromEuler(eu); const q = (.012 + .085 * Math.pow(azar(i + .7), 5)) * (1 + (o.roto || 0) * 1.1) * Math.min(1, s * 14) * Math.min(1, (1 - s) * 6); m4.compose(v3, qt, v4.set(q, q, q)); E.rocas.setMatrixAt(i, m4);
    }
    E.rocas.instanceMatrix.needsUpdate = true;
  }
  E.luna.position.set(...(o.luna || [3.1, 3.4, -7])); E.luna.rotation.y = 1 + t * .05;
  const c = E.cam; c.fov = cam.fov || 38; c.up.set(0, 1, 0); c.position.set(Math.sin(cam.az) * Math.cos(cam.el) * cam.d, Math.sin(cam.el) * cam.d, Math.cos(cam.az) * Math.cos(cam.el) * cam.d);
  c.lookAt(cam.x || 0, cam.y || 0, 0); c.rotateZ(cam.rz || 0); c.updateProjectionMatrix(); R.render(E.es, c); g.drawImage(R.domElement, 0, 0);
}
// Plano extremo: el del primer cuadro (tau = 0) y al que llega el último (tau = t - fin).
const extremo = (tau, chorro, roto = 0) => planeta(tau + 40, { a: .30, b: .26, her: .9, giro: .30 + .55 * tau, bor: .022, chorro, tau: tau + 40, roto },
  { az: .10 + .07 * tau, el: .56 + .014 * tau, d: 7.3 - .40 * tau, y: -.02, x: 0, rz: .05 * Math.sin(tau * .9) });

// ------------------------------------------------------------ avenida en el ecuador
let C;
function ventanas(n, base) {
  const hacer = (luz) => { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const q = c.getContext('2d'); q.fillStyle = luz ? '#000' : base; q.fillRect(0, 0, 128, 256);
    for (let x = 0; x < 6; x++) for (let y = 0; y < 14; y++) { const s = azar(n * 91 + x * 13 + y * 7); q.fillStyle = luz ? (s > .42 ? (s > .8 ? '#cfe4ff' : '#ffc968') : '#000') : (s > .5 ? '#3d566f' : '#2b3e54'); q.fillRect(7 + x * 20, 8 + y * 18, 13, 11); }
    const x = new T.CanvasTexture(c); x.wrapS = x.wrapT = T.RepeatWrapping; x.anisotropy = 4; return x; };
  return [hacer(false), hacer(true)];
}
function hacerCalle() {
  const es = new T.Scene(), cam = new T.PerspectiveCamera(66, W / H, .1, 900); es.fog = new T.Fog(0xffffff, 60, 420);
  const mt = (color, ex = {}) => new T.MeshStandardMaterial(Object.assign({ color, roughness: .9 }, ex)), som = (m) => { m.castShadow = m.receiveShadow = true; return m; };
  const uc = { sol: { value: new T.Vector3(0, 1, 0) }, t: { value: 0 }, lava: { value: 0 } };
  const cielo = new T.Mesh(new T.SphereGeometry(700, 32, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: uc, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `
uniform vec3 sol;uniform float t,lava;varying vec3 d;${RUIDO}
void main(){vec3 D=normalize(d);float e=sol.y,dia=smoothstep(-.12,.28,e),oc=exp(-e*e*22.),y=max(D.y,0.);
 vec3 a=mix(vec3(.012,.02,.07),vec3(.16,.42,.86),dia);vec3 h=mix(vec3(.04,.06,.16),vec3(.72,.88,1.),dia);h=mix(h,vec3(1.,.46,.16),oc*.9);a=mix(a,vec3(.36,.16,.38),oc*.6);vec3 k=mix(h,a,pow(y,.55));
 k=mix(k,mix(vec3(.75,.20,.06),vec3(.16,.05,.07),pow(y,.5)),lava*.72);
 float m=dot(D,normalize(sol));k+=vec3(1.,.72,.38)*pow(max(m,0.),10.)*.55*(.3+.7*max(dia,oc));k+=vec3(1.,.85,.6)*pow(max(m,0.),160.)*.9;k=mix(k,vec3(1.,.98,.88)*1.3,smoothstep(.9962,.9972,m));
 vec2 q=D.xz/(D.y+.18);float n=fbm(q*1.5+vec2(t*.5,0.));k=mix(k,mix(vec3(.10,.12,.22),mix(vec3(1.),vec3(1.,.62,.42),oc),max(dia,oc*.7))*(1.-.5*lava),smoothstep(.5,.78,n)*.75*smoothstep(.0,.12,D.y));
 vec2 s0=vec2(atan(D.x,D.z)*150.,D.y*170.),s=floor(s0);k+=step(.985,h2(s))*smoothstep(.32,.08,length(fract(s0)-.5))*(1.-dia)*(1.-oc*.6)*(1.-lava)*.9*smoothstep(.02,.2,D.y);gl_FragColor=vec4(k,1.);}` })); es.add(cielo);
  // El suelo son dos mitades con borde roto que se separan sobre la lava.
  const borde = (z) => 1.1 * Math.sin(z * .55) + .8 * Math.sin(z * 1.37 + 1) + .5 * Math.sin(z * 3.1), mitad = [-1, 1].map((l) => {
    const o = new T.Group(); es.add(o); const s = new T.Shape(); s.moveTo(l * 160, -8); for (let z = -8; z <= 260; z += .8) s.lineTo(borde(z), z); s.lineTo(l * 160, 260); s.closePath();
    const gx = new T.ExtrudeGeometry(s, { depth: 7, bevelEnabled: false }); gx.rotateX(-Math.PI / 2); gx.translate(0, -7, 0);
    const m = new T.Mesh(gx, [mt(0x6f8f55), mt(0x5a3a28, { emissive: 0xff3a08, emissiveIntensity: .25 })]); m.receiveShadow = true; o.add(m); return o; });
  // Asfalto y aceras pintados encima, cortados por la misma grieta.
  mitad.forEach((o, k) => { const l = k ? 1 : -1, cara = (x0, x1, y, col) => { const s = new T.Shape(); s.moveTo(l * x1, -8); for (let z = -8; z <= 200; z += .8) s.lineTo(x0 ? l * x0 : borde(z), z); s.lineTo(l * x1, 200); const q = new T.ShapeGeometry(s); q.rotateX(-Math.PI / 2); const m = new T.Mesh(q, mt(col, { side: T.DoubleSide })); m.position.y = y; m.receiveShadow = true; o.add(m); };
    cara(0, 6.4, .03, 0x3a3d46); cara(6.4, 10, .16, 0xa9a59c); for (let i = 0; i < 26; i++) { const r = new T.Mesh(new T.PlaneGeometry(.28, 3), new T.MeshStandardMaterial({ color: 0xffe08a })); r.rotation.x = -Math.PI / 2; r.position.set(l * 3.3, .05, 5 - i * 7); r.receiveShadow = true; o.add(r); } });
  const lava = new T.Mesh(new T.PlaneGeometry(60, 260), new T.ShaderMaterial({ uniforms: uc, vertexShader: 'varying vec2 u;void main(){u=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float t;varying vec2 u;${RUIDO}void main(){float f=fbm(u*.7+vec2(t*.3,-t*.6)),k=fbm(u*1.6+f*3.);gl_FragColor=vec4(mix(vec3(.75,.10,.01),vec3(1.,.82,.30),smoothstep(.3,.65,k)),1.);}` })); lava.rotation.x = -Math.PI / 2; lava.position.set(0, -4, -110); es.add(lava);
  const luzLava = new T.PointLight(0xff6a20, 0, 60, 1.2); luzLava.position.set(0, 1.5, -6); es.add(luzLava);
  // Edificios con un cono de tierra debajo, para cuando se arrancan.
  const cosas = [], pon = (o, x, z, d) => { o.position.set(x, 0, z); o.userData = Object.assign({ x, z, l: x < 0 ? 0 : 1, i: cosas.length }, d); es.add(o); cosas.push(o); return o; };
  const luces = [], col = ['#c9b79c', '#b8c4cf', '#d9a27a', '#a9b7a4', '#e0d6c2', '#9fb0c6'];
  for (let i = 0; i < 26; i++) { const l = i % 2 ? 1 : -1, f = Math.floor(i / 2), al = 6 + 9 * azar(i + 3) + f * 1.1, an = 9 + 3 * azar(i + 5), o = new T.Group(), [a, b] = ventanas(i, col[i % 6]); a.repeat.set(2, al / 16); b.repeat.set(2, al / 16);
    const m = mt(0xffffff, { map: a, emissiveMap: b, emissive: 0xffffff, emissiveIntensity: 0 }); luces.push(m); const c = som(new T.Mesh(new T.BoxGeometry(an, al, 11), m)); c.position.y = al / 2; o.add(c); const te = som(new T.Mesh(new T.BoxGeometry(an + .6, .7, 11.6), mt(0x6b625a))); te.position.y = al; o.add(te); const ta = som(new T.Mesh(new T.CylinderGeometry(1.1, 1.1, 2.4, 12), mt(0x8a4a30))); ta.position.set(2, al + 1.5, 1); o.add(ta);
    const ra = new T.Mesh(new T.ConeGeometry(8.4, 7, 9), mt(0x5a3f2c, { flatShading: true })); ra.rotation.x = Math.PI; ra.position.y = -3.4; ra.castShadow = true; o.add(ra); pon(o, l * (12.5 + an / 2), 3 - f * 12.6, { tipo: 'casa', giro: 0 }); }
  const rueda = new T.CylinderGeometry(.42, .42, .35, 14); rueda.rotateZ(Math.PI / 2);
  for (let i = 0; i < 14; i++) { const o = new T.Group(), c = mt([0xd8322a, 0x2f7de1, 0xf2c230, 0xffffff, 0x2fae78, 0x20242e][i % 6], { roughness: .35, metalness: .3 }), p = (geo, m, x, y, z) => { const q = som(new T.Mesh(geo, m)); q.position.set(x, y, z); o.add(q); };
    p(new T.BoxGeometry(2, .7, 4.4), c, 0, .75, 0); p(new T.BoxGeometry(1.75, .65, 2.3), mt(0x1b2836, { roughness: .2 }), 0, 1.4, -.1); p(new T.BoxGeometry(1.6, .12, 1.9), c, 0, 1.76, -.1); for (const x of [-.95, .95]) for (const z of [-1.4, 1.4]) p(rueda, mt(0x14161c), x, .42, z);
    for (const x of [-.65, .65]) { const f = new T.Mesh(new T.CircleGeometry(.18, 12), new T.MeshBasicMaterial({ color: 0xfff3c0 })); f.position.set(x, .8, 2.21); o.add(f); }
    pon(o, (i % 2 ? 1 : -1) * (4.7 + .5 * azar(i)), -1.5 - Math.floor(i / 2) * 9.5 - 3 * azar(i + 2), { tipo: 'auto', giro: i % 2 ? 0 : Math.PI }); }
  for (let i = 0; i < 16; i++) { const o = new T.Group(), tr = som(new T.Mesh(new T.CylinderGeometry(.16, .28, 6.4, 7), mt(0x8a6a48))); tr.position.y = 3.2; o.add(tr); for (let k = 0; k < 9; k++) { const h = som(new T.Mesh(new T.ConeGeometry(.42, 3.4, 4), mt(k % 2 ? 0x3f9a48 : 0x2f7d3a, { flatShading: true }))), a = k / 9 * 6.283; h.scale.z = .25; h.position.set(Math.cos(a) * 1.35, 6.2, Math.sin(a) * 1.35); h.rotation.set(0, -a, 0); h.rotateZ(-1.85); o.add(h); }
    pon(o, (i % 2 ? 1 : -1) * 8.4, 2 - Math.floor(i / 2) * 10.5, { tipo: 'palma', giro: i }); }
  const mon = new T.Group(); es.add(mon); [[-80, -250, 95, 70], [70, -270, 110, 92], [-10, -320, 130, 80], [170, -300, 120, 85], [-190, -290, 120, 80]].forEach(([x, z, r, h], i) => { const m = new T.Mesh(new T.ConeGeometry(r, h, 9, 3), mt([0x5f7a86, 0x6d8790][i % 2], { flatShading: true })); m.position.set(x, h / 2 - 4, z); mon.add(m); });
  const N = 420, geo = new T.IcosahedronGeometry(1, 0), roc = new T.InstancedMesh(geo, mt(0x7a5a42, { flatShading: true }), N); roc.castShadow = true; roc.frustumCulled = false; es.add(roc);
  const hemi = new T.HemisphereLight(0xbfdcff, 0x8a7a5a, 1), sol = new T.DirectionalLight(0xffffff, 3); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 260 }); sol.shadow.bias = -.0008; sol.shadow.normalBias = .08; es.add(hemi, sol, sol.target);
  C = { es, cam, cielo, uc, mitad, lava, luzLava, cosas, luces, roc, N, hemi, sol };
}
// o: ang (0 = sale el Sol, PI = se pone), grieta (0-1), bota (0-1), sube (segundos sin gravedad, <0 nada)
function calle(t, o, cam) {
  const th = o.ang, s = v3.set(-Math.cos(th) * 1.05, Math.sin(th) * .60, -1.05).normalize().clone(), e = s.y, dia = cl((e + .1) / .35), oc = Math.exp(-e * e * 22), noche = 1 - cl((e + .06) / .2);
  C.uc.sol.value.copy(s); C.uc.t.value = t; C.uc.lava.value = o.grieta * .8;
  C.sol.position.copy(s).multiplyScalar(120).add(new T.Vector3(0, 0, -25)); C.sol.target.position.set(0, 0, -25); C.sol.intensity = 2.3 * (1 - .35 * o.grieta) * cl(e * 7); C.sol.color.setRGB(1, mez(.95, .55, oc), mez(.86, .28, oc));
  C.hemi.intensity = mez(.38, .95, dia) * (1 - .25 * o.grieta); C.hemi.color.setRGB(mez(.35, .75, dia), mez(.45, .88, dia), 1); if (o.grieta) { C.hemi.color.lerp(new T.Color(1, .62, .42), .6 * o.grieta); }
  C.es.fog.color.setRGB(mez(.05, .70, dia) + .28 * oc, mez(.07, .84, dia) - .22 * oc, mez(.17, .97, dia) - .5 * oc).lerp(new T.Color(.55, .17, .06), o.grieta * .7);
  C.luces.forEach((m, i) => { m.emissiveIntensity = noche * (.9 + .2 * azar(i)); });
  const ab = o.grieta * 2.6; C.mitad[0].position.x = -ab; C.mitad[1].position.x = ab; C.mitad[0].rotation.z = -.05 * o.grieta; C.mitad[1].rotation.z = .05 * o.grieta; C.lava.visible = o.grieta > 0; C.luzLava.intensity = 15 * o.grieta * (.85 + .15 * Math.sin(t * 17));
  const su = Math.max(o.sube, 0);
  C.cosas.forEach((c) => {
    const d = c.userData, i = d.i, l = d.l ? 1 : -1; let y = 0, rz = 0, rx = 0, x = d.x + l * ab * .9; const tb = o.tiembla || 0; x += tb * Math.sin(t * 47 + i * 2); rz = l * -.05 * o.grieta * (d.tipo === 'casa' ? 1.1 : .6) + tb * .3 * Math.sin(t * 31 + i);
    if (o.bota && d.tipo !== 'casa') { const f = ((t * .62 + azar(i)) % 1); y += o.bota * (d.tipo === 'auto' ? 7.5 : 1.2) * 4 * f * (1 - f) * (.5 + .5 * azar(i + 4)); rz += o.bota * .22 * Math.sin(t * 2.4 + i); rx = o.bota * .2 * Math.sin(t * 3 + i * 2); }
    if (su > 0) { const q = Math.max(0, su - (d.tipo === 'casa' ? .35 + .5 * azar(i) : .1 * azar(i))), a = d.tipo === 'casa' ? 5.5 : d.tipo === 'auto' ? 8 : 7; y += a * q * q * (.6 + .7 * azar(i + 6)) + 1.5 * q; rz += q * .32 * (azar(i + 1) - .5) * (d.tipo === 'casa' ? 1 : 3.2); rx += q * .3 * (azar(i + 2) - .5) * (d.tipo === 'casa' ? 1 : 3.2); }
    c.position.set(x, y, d.z); c.rotation.set(rx, d.giro, rz);
  });
  C.roc.visible = su > 0 || o.grieta > 0; for (let i = 0; i < C.N; i++) { const f = su > 0 ? 0 : (t * (.5 + .4 * azar(i)) + azar(i + 5)) % 1, z = 4 - 70 * azar(i + 1); let x, y; if (su > 0) { x = (azar(i + 2) - .5) * 34; y = 13 * su * su * azar(i + 3) + 3 * su * azar(i + 9); } else { x = (azar(i + 2) - .5) * 5 * (1 + f); y = -3 + o.grieta * (30 * f * (1 - f)) * (.4 + .6 * azar(i + 3)); }
    eu.set(t * 3 + i, i + t * 2, 0); qt.setFromEuler(eu); const q = (.10 + .5 * Math.pow(azar(i + 7), 3)) * (su > 0 ? Math.min(1, su * 3) : .8); m4.compose(v3.set(x, y, z), qt, v4.set(q, q, q)); C.roc.setMatrixAt(i, m4); } C.roc.instanceMatrix.needsUpdate = true;
  const c = C.cam; c.position.set(cam.x || 0, cam.y || 3, cam.z || 13); c.lookAt(cam.mx || 0, cam.my || 6, -20); c.rotateZ(cam.rz || 0); c.updateProjectionMatrix(); C.cielo.position.copy(c.position); R.render(C.es, c); g.drawImage(R.domElement, 0, 0);
}

// ------------------------------------------------------------ dibujo 2D
function orion(x, y, e, rot, pose, mood, t, giro, sombra = false) { // (x, y) = pies si rot = 0; si gira, lo hace por la cintura
  g.save(); g.translate(x, y - 215 * e); g.rotate(rot); PERS3D.dibujar(g, { id: 1, accent: '#ff8a3d', secondary: '#14213d', skin: '#c98e66', hair: '#1d140f', hair2: '#3b2a1e', lips: '#8a4b3a', iris: '#4a3020' }, 0, 215 * e, e, { pose, mood, t, yaw: giro, sombra }); g.restore();
}
function mancha(x, y, r, col, a) { const b = g.createRadialGradient(x, y, 0, x, y, r); b.addColorStop(0, `rgba(${col},${a})`); b.addColorStop(.55, `rgba(${col},${a * .55})`); b.addColorStop(1, `rgba(${col},0)`); g.fillStyle = b; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
const sprite = (w, h, bl, dib) => { const c = document.createElement('canvas'); c.width = w; c.height = h; dib(c.getContext('2d')); const d = document.createElement('canvas'); d.width = w; d.height = h; const x = d.getContext('2d'); x.filter = `blur(${bl}px)`; x.drawImage(c, 0, 0); return d; };
const PIEDRA = sprite(420, 420, 9, (q) => { q.translate(210, 210); q.beginPath(); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283, r = 120 + 55 * azar(i); q[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } q.closePath(); const b = q.createLinearGradient(-150, -150, 150, 150); b.addColorStop(0, '#b59a7c'); b.addColorStop(.45, '#54402f'); b.addColorStop(1, '#140c0a'); q.fillStyle = b; q.fill(); q.strokeStyle = 'rgba(255,120,40,.8)'; q.lineWidth = 9; q.beginPath(); q.moveTo(-90, 30); q.lineTo(-20, -10); q.lineTo(30, 50); q.lineTo(110, 20); q.stroke(); });
const HOJAS = sprite(620, 620, 8, (q) => { for (let i = 0; i < 9; i++) { const a = -1.75 + i * .24; q.save(); q.translate(40, 600); q.rotate(a); const b = q.createLinearGradient(0, 0, 560, 0); b.addColorStop(0, '#0c2a16'); b.addColorStop(1, i % 2 ? '#3f9a48' : '#256b34'); q.fillStyle = b; q.beginPath(); q.moveTo(0, 0); q.quadraticCurveTo(260, -58, 520 + 50 * azar(i), 0); q.quadraticCurveTo(260, 58, 0, 0); q.fill(); q.restore(); } });
const PANEL = sprite(760, 700, 5, (q) => { q.translate(20, 690); q.rotate(-.5); q.fillStyle = '#c9ced8'; q.fillRect(-40, -34, 700, 40); q.strokeStyle = '#5a606c'; q.lineWidth = 8; for (let i = 0; i < 9; i++) { q.beginPath(); q.moveTo(i * 78 - 40, 6); q.lineTo(i * 78, -34); q.lineTo(i * 78 + 38, 6); q.stroke(); } q.fillStyle = '#12306a'; q.fillRect(80, -330, 460, 270); q.strokeStyle = '#8fb4ff'; q.lineWidth = 5; for (let i = 0; i <= 6; i++) { q.beginPath(); q.moveTo(80 + i * 76.6, -330); q.lineTo(80 + i * 76.6, -60); q.stroke(); } for (let i = 0; i <= 3; i++) { q.beginPath(); q.moveTo(80, -330 + i * 90); q.lineTo(540, -330 + i * 90); q.stroke(); } q.fillStyle = '#d9b05a'; q.fillRect(296, -64, 26, 40); });
function hojas(t, k = 1) { g.save(); g.translate(-70, H - 560 * k); g.rotate(.03 * Math.sin(t * 2)); g.scale(k, k); g.drawImage(HOJAS, 0, 0); g.restore(); g.save(); g.translate(W + 80, H - 470 * k); g.scale(-k * .86, k * .86); g.rotate(.035 * Math.sin(t * 2.3 + 1)); g.drawImage(HOJAS, 0, 0); g.restore(); }
function piedras(tau, n = 7) { for (let i = 0; i < n; i++) { const f = (((tau * (.42 + .3 * azar(i)) + azar(i + 3)) % 1) + 1) % 1, l = i % 2, x = l ? mez(700, W + 340, f) : mez(380, -340, f), y = l ? mez(1250, 1750 - 1500 * azar(i + 4), f) : mez(1250, 300 + 1500 * azar(i + 4), f), s = .12 + 1.35 * f * f; g.save(); g.globalAlpha = cl(f * 5) * .96; g.translate(x, y); g.rotate(tau * (1.5 + azar(i)) + i); g.scale(s, s); g.drawImage(PIEDRA, -210, -210); g.restore(); } g.globalAlpha = 1; }
function texto(s, x, y, tam, color, peso = 900, al = 'center') { g.font = `${peso} ${tam}px Mont`; g.textAlign = al; g.lineJoin = 'round'; g.lineWidth = tam * .2; g.strokeStyle = 'rgba(4,6,14,.92)'; g.strokeText(s, x, y); g.fillStyle = color; g.fillText(s, x, y); }
function marcador(t) {
  if (t < K.n1 || t >= K.vuela) return;
  const n = NIVEL.filter((q) => t >= q[0]).length, [a, cifra, mph, nota, color] = NIVEL[n - 1], e = t - a, pop = 1 + .55 * Math.exp(-e * 9), antes = n > 1 ? NIVEL[n - 2][2] : 1040;
  texto(`LEVEL ${n}`, W / 2, 190, 42, '#fff', 800); g.save(); g.translate(W / 2, 280); g.scale(pop, pop); texto(cifra, 0, 30, cifra.length > 11 ? 112 : 124, color); g.restore();
  // Velocímetro: barra continua con aguja, en millas por hora.
  const v = mez(antes, mph, frena(e / .9)), k = Math.log(v / 1000) / Math.log(18.5); g.fillStyle = 'rgba(4,6,14,.8)'; g.beginPath(); g.roundRect(190, 346, 700, 34, 17); g.fill(); const b = g.createLinearGradient(190, 0, 890, 0); b.addColorStop(0, '#38e1ff'); b.addColorStop(.5, '#ffd23f'); b.addColorStop(1, '#ff3b5c'); g.fillStyle = b; g.beginPath(); g.roundRect(196, 352, Math.max(24, 688 * cl(k)), 22, 11); g.fill();
  g.fillStyle = '#fff'; g.strokeStyle = '#05080f'; g.lineWidth = 6; g.beginPath(); g.arc(196 + 688 * cl(k), 363, 21 + 2 * Math.sin(t * 30), 0, 7); g.fill(); g.stroke();
  const q = suave(1.2, 1.4, e); if (q < 1) { g.globalAlpha = 1 - q; texto(`${(Math.round(v / 10) * 10).toLocaleString('en-US')} MPH`, W / 2, 440, 50, '#fff', 900); } if (q > 0) { g.globalAlpha = q; texto(nota, W / 2, 440 + 16 * (1 - q), 48, color); } g.globalAlpha = 1;
}
function subtitulos(t) {
  const b = (window.__SUBS || []).find((b) => t >= b.a && t < b.b); if (!b) return;
  g.font = '900 76px Mont'; const esp = 22, lineas = [[]]; let an = 0;
  for (const p of b.p) { const w = g.measureText(p.w).width; if (an && an + w > 860) { lineas.push([]); an = 0; } lineas[lineas.length - 1].push({ ...p, an: w }); an += w + esp; }
  lineas.forEach((l, i) => { let x = W / 2 - (l.reduce((s, p) => s + p.an, 0) + esp * (l.length - 1)) / 2; for (const p of l) { texto(p.w, x, 1390 + i * 92, 76, t >= p.a && t < p.f ? '#38e1ff' : '#fff', 900, 'left'); x += p.an + esp; } });
}
// ------------------------------------------------------------ cuadro
window.__cuadro = (t) => {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const golpe = [K.cerca, K.parte, ...NIVEL.map((q) => q[0]), K.abre, K.vuela].reduce((a, x) => t >= x ? Math.max(a, Math.exp(-(t - x) * 5)) : a, 0);
  const sac = 20 * golpe + (t < K.n1 || t >= K.vuela ? 5 : t >= K.abre && t < K.n4 ? 12 : t >= K.n5 ? 9 : 2), mx = Math.sin(t * 1.7), my = Math.sin(t * 2.3);
  g.save(); g.translate(W / 2 + sac * Math.sin(t * 61), H / 2 + sac * Math.cos(t * 53)); const z = 1.045 + .03 * golpe; g.scale(z, z); g.rotate(.006 * Math.sin(t * 1.1)); g.translate(-W / 2, -H / 2);
  if (t < K.cerca) { extremo(t, 1); piedras(t); }
  else if (t < K.n1) { // más cerca y desde arriba: el disco se abre y, en "apart", revienta
    const e = t - K.cerca, r = suave(K.parte, K.parte + .9, t), d = Math.max(0, t - K.parte); planeta(t, { a: .38 + .05 * Math.sin(t * 9) * .3 + .10 * r, b: .34 + .30 * r, her: 1 + .5 * r, giro: 1.65 + .66 * e, bor: .03, chorro: 1, tau: t + 20 + d * .8, roto: .5 + r, luna: [-2.6, 2.6, -6] }, { az: -.5 + .10 * e, el: .78 - .05 * e, d: 7.6 - .5 * e + .6 * r, y: -.15, rz: -.25 + .04 * e });
    if (d > 0 && d < .8) { const f = Math.exp(-d * 5); g.save(); g.globalCompositeOperation = 'lighter'; mancha(540, 960, 1300, '255,170,80', .9 * f); g.strokeStyle = `rgba(255,225,180,${f})`; g.lineWidth = 50 * f + 3; g.beginPath(); g.ellipse(540, 960, 1500 * (1 - Math.exp(-d * 3)) + 1, 1050 * (1 - Math.exp(-d * 3)) + 1, -.25, 0, 7); g.stroke(); g.restore(); }
    piedras(t + 5, 5); }
  else if (t < K.n2) { // nivel 1: el mar se amontona en el ecuador
    const e = t - K.n1, k = suave(.5, 2.9, e); planeta(t, { a: .012, b: 0, her: 0, agua: .02 + .98 * k, giro: .60 + .07 * e, chorro: 0, luna: [2.4, 3.1, -7] }, { az: .12 - .05 * e, el: .16 + .03 * e, d: 6.5 - .38 * e, y: .12, rz: -.18 });
    g.drawImage(PANEL, -120 - 26 * e, H - 640 + 14 * my, 700, 645); orion(236 - 14 * e, 1330 + 14 * my, .92, .12 + .05 * mx, 'vuela', 'crash', t, .5); }
  else if (t < K.n3) { // nivel 2: tres días en tres segundos y medio
    const e = t - K.n2, th = .25 + 4.4 * e + .55 * e * e; calle(t, { ang: th % (2 * Math.PI), grieta: 0, bota: 0, sube: -1 }, { x: 1.5 - 1.1 * e, y: 2.4 + .25 * e, z: 14 - 1.3 * e, my: 9.5 }); orion(540 + 6 * mx, 1640, 1.6, 0, 'up', 'crash', t, .5 * Math.sin(t * 3.4), true); hojas(t); }
  else if (t < K.abre) { // nivel 3: el planeta se ensancha…
    const e = t - K.n3, k = frena(e / 1.1); planeta(t, { a: .02 + .27 * k + .02 * Math.sin(e * 16) * Math.exp(-e * 2), b: 0, her: .75 * suave(.5, 1.6, e), agua: 0, giro: .5 + .28 * e, bor: .02, chorro: 0, luna: [-2.2, 3, -6] }, { az: .25 + .12 * e, el: .14, d: 4.9 - .35 * e, y: 0, rz: -.1 }); g.save(); g.translate(W + 130, H - 640 + 12 * my); g.scale(-1, 1); g.drawImage(PANEL, 0, 0, 700, 645); g.restore(); }
  else if (t < K.n4) { // …y el suelo se abre
    const e = t - K.abre, k = frena((e - .08) / 1.0); calle(t, { ang: .55 + .5 * e, grieta: k, bota: 0, sube: -1, tiembla: .16 }, { x: -.6 + .8 * e, y: 3.4 + 1.2 * e, z: 14 - 1.6 * e, my: 5, rz: .05 * Math.sin(t * 5) }); orion(290 - 60 * k, 1620 + 10 * Math.sin(t * 30), 1.5, -.14 * k, 'face', 'crash', t, .5); g.save(); g.globalCompositeOperation = 'lighter'; mancha(560, 1150, 620, '255,110,30', .45 * k); g.restore(); hojas(t); }
  else if (t < K.n5) { // nivel 4: la mitad de peso, saltos de gigante
    const e = t - K.n4, f = (e / 1.7) % 1, h = 4 * f * (1 - f), v = 1 - 2 * f; calle(t, { ang: 1.0 + 1.0 * e, grieta: .35, bota: 1, sube: -1 }, { x: 1.2 * Math.sin(e * 1.4), y: 2.8 + 4.2 * h, z: 13 - .7 * e, my: 6 + 4 * h });
    orion(540 + 70 * Math.sin(e * 1.8), 1640 - 480 * h, 1.45, .25 * Math.sin(e * 3.7), h > .12 ? 'vuela' : 'up', e < .5 ? 'crash' : 'win', t, .5 * v); hojas(t, .9); }
  else if (t < K.vuela) { // nivel 5: la gravedad pierde
    const e = t - K.n5; calle(t, { ang: 1.1 + 2.2 * e, grieta: .35, bota: 0, sube: e - .15, tiembla: .1 * (1 - cl(e)) }, { x: .8 * Math.sin(e), y: 2.6 + 1.1 * e * e, z: 14 - .6 * e, my: 7 + 3.2 * e, rz: .10 * Math.sin(e * 1.6) });
    orion(540 + 40 * mx, mez(1640, 1180, suave(.1, 1.4, e)), 1.45, 1.5 * suave(.3, 2.8, e), 'vuela', 'crash', t, .5 * Math.sin(t)); piedras(t * 1.2 + 2, 6); }
  else { const e = t - K.vuela; extremo(t - K.fin, mez(.08, 1, frena(e / 1.5)), .5 * Math.exp(-e)); piedras(t - K.fin); }
  g.restore();
  for (const [a, d, c] of [[K.cerca, .14, '255,255,255'], [K.parte, .3, '255,225,180'], ...NIVEL.map((q) => [q[0], .16, '255,255,255']), [K.abre, .2, '255,170,90'], [K.vuela, .25, '255,220,180']]) { const f = t - a; if (f >= 0 && f < d) { g.fillStyle = `rgba(${c},${.7 * (1 - f / d)})`; g.fillRect(0, 0, W, H); } }
  if (t > 3.3 && t < K.n1 - .1) { const q = t - 3.3, s = 1 + .5 * Math.exp(-q * 9); g.save(); g.translate(W / 2, 270); g.scale(s, s); texto('1 DAY = 84 MIN', 0, 30, 104, '#ff5a4d'); g.restore(); }
  marcador(t); subtitulos(t);
};
})();
