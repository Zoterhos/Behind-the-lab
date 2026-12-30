// Reto por niveles "What if the Sun never stopped growing?": 2, 10, 50, 155 y 215 veces más ancho.
// Todo depende solo de t (segundos): __cuadro(t) dibuja un cuadro completo en #stage.
// Dos mundos 3D: el espacio (un Sol con gajos de fuego, la Tierra que se quema, Venus que se hunde) y la superficie
// (el mar que hierve, una estatua de plomo que se derrite, montañas que se vuelven lava, el cielo entero en llamas).
(() => {
const T = THREE, W = 1080, H = 1920;
const stage = document.getElementById('stage'), g = stage.getContext('2d');
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suave = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mez = (a, b, k) => a + (b - a) * k;
const frena = (x) => 1 - Math.pow(1 - cl(x), 3);
const azar = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

const K = window.__TIEMPOS = { cerca: 2.92, tuesta: 5.34, n1: 6.36, n2: 9.88, n3: 13.0, n4: 16.52, traga: 18.0, n5: 19.72, toca: 22.68, real: 24.04, crece: 26.3, fin: 28.5 };
const NIVEL = [[K.n1, 2, 'OCEANS BOIL', '#38e1ff', '250°F'], [K.n2, 10, 'LEAD MELTS', '#ffd23f', '1,100°F'], [K.n3, 50, 'ROCK MELTS', '#ff9a3d', '3,000°F'],
  [K.n4, 155, 'VENUS IS GONE', '#ff6a4d', '5,800°F'], [K.n5, 215, 'EARTH IS NEXT', '#ff3b5c', '6,900°F']];

const R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
R.setPixelRatio(1); R.setSize(W, H, false); R.outputColorSpace = T.LinearSRGBColorSpace;
const tex = {}, carga = new T.TextureLoader();
window.__listo = Promise.all(['tierra', 'noche', 'nubes'].map((n) => carga.loadAsync(`texturas/${n}.jpg`).then((x) => { x.wrapS = T.RepeatWrapping; x.anisotropy = 4; tex[n] = x; })))
  .then(() => document.fonts.load('800 60px Mont')).then(() => { hacerEspacio(); hacerSuelo(); });

const RUIDO = `
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n2(p);p*=2.03;a*=.5;}return s;}
float fb3(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n3(p);p=p*2.03+1.7;a*=.5;}return s;}
float grieta(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 o=vec3(x,y,z);vec3 c=i+o+50.;vec3 r=o+vec3(h3(c),h3(c+7.),h3(c+13.))-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}
 return sqrt(b)-sqrt(a);}
// Piel del Sol: células que hierven con bordes blancos y manchas oscuras.
vec3 fuego(vec3 p,float t,float rojo){vec3 q=p+.55*vec3(fb3(p*.9+vec3(0.,t*.22,0.)),fb3(p*.9+vec3(5.,-t*.18,2.)),fb3(p*.9+vec3(2.,9.,t*.2)));float f=fb3(q*1.6+vec3(0.,t*.16,t*.1)),k=fb3(q*5.+vec3(t*.4,0.,-t*.3));
 float e=smoothstep(.22,.72,f*.72+k*.36);vec3 a=mix(vec3(.62,.07,.01),vec3(1.,.36,.03),smoothstep(0.,.42,e));a=mix(a,vec3(1.,.70,.16),smoothstep(.40,.74,e));a=mix(a,vec3(1.,.97,.72),smoothstep(.74,1.,e));
 return mix(a*vec3(1.05,1.18,1.1)+vec3(.10,.10,.02),a,rojo);}
`;
const VS = 'varying vec3 n,w,o;varying vec2 u;void main(){u=uv;o=position;n=normalize(mat3(modelMatrix)*normal);vec4 z=modelMatrix*vec4(position,1.);w=z.xyz;gl_Position=projectionMatrix*viewMatrix*z;}';
// ------------------------------------------------------------ espacio
let E;
function hacerEspacio() {
  const es = new T.Scene(), cam = new T.PerspectiveCamera(40, W / H, .05, 900);
  const u = { t: { value: 0 }, rojo: { value: 1 }, f: { value: 6 }, cen: { value: new T.Vector3() }, dia: { value: tex.tierra }, noche: { value: tex.noche }, nubes: { value: tex.nubes }, sol: { value: new T.Vector3() }, giro: { value: 0 }, quema: { value: 0 } };
  const cielo = new T.Mesh(new T.SphereGeometry(600, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: u, vertexShader: VS, fragmentShader: `uniform float rojo;varying vec3 o;${RUIDO}
void main(){vec3 D=normalize(o);float f=fbm(D.xy*3.+D.z*2.),k=fbm(D.yx*4.+7.);vec3 a=mix(vec3(.012,.02,.06),vec3(.10,.06,.22),smoothstep(.35,.75,f));a+=mix(vec3(0.,.07,.13),vec3(.20,.05,.02),rojo)*smoothstep(.4,.8,k);vec2 s0=vec2(atan(D.x,-D.z)*120.,D.y*130.),s=floor(s0);a+=step(.972,h2(s+3.))*smoothstep(.30,.05,length(fract(s0)-.5))*.95;gl_FragColor=vec4(a,1.);}` })); es.add(cielo);
  const sol = new T.Mesh(new T.SphereGeometry(1, 180, 120), new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: `uniform float t,rojo,f;varying vec3 n,w,o;${RUIDO}
void main(){vec3 N=normalize(n),V=normalize(cameraPosition-w);vec3 a=fuego(normalize(o)*f,t,rojo);float b=1.-max(dot(N,V),0.);a=mix(a,mix(vec3(1.,.92,.55),vec3(1.,.55,.14),rojo),pow(b,3.)*.85);gl_FragColor=vec4(a*(.96+.25*pow(b,6.)),1.);}` })); es.add(sol);
  // Corona con lenguas de fuego: un disco de cara a la cámara detrás del Sol.
  const corona = new T.Mesh(new T.PlaneGeometry(3.4, 3.4), new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'varying vec2 u;void main(){u=uv*3.4-1.7;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float t,rojo,f;varying vec2 u;${RUIDO}
void main(){float r=length(u),h=r-1.;if(h<-.03)discard;vec2 d=u/r;float l=fbm(d*f*2.2+vec2(t*.10,-t*.07)+h*3.),l2=fbm(d*f*6.+vec2(-t*.3,t*.25)-h*vec2(9.)),al=.06+.34*pow(l,2.6)*2.2;float a=smoothstep(al,al*.15,h)*(.45+.9*l2);vec3 c=mix(vec3(1.,.78,.34),vec3(1.,.36,.06),cl2(h/al));c=mix(c*1.1,c,rojo);
 float g=exp(-max(h,0.)*5.5)*.55*(1.-smoothstep(.45,.7,h));gl_FragColor=vec4(c*a+mix(vec3(1.,.72,.3),vec3(1.,.30,.05),rojo)*g,1.);}`.replace('void main', 'float cl2(float x){return clamp(x,0.,1.);}\nvoid main') })); corona.renderOrder = 1; es.add(corona);
  const planeta = (frag, ex) => new T.Mesh(new T.SphereGeometry(1, 120, 80), new T.ShaderMaterial({ uniforms: { ...u, ...ex }, vertexShader: VS, fragmentShader: frag }));
  const tierra = planeta(`uniform sampler2D dia,noche,nubes;uniform vec3 sol;uniform float t,giro,quema,rojo;varying vec3 n,w,o;varying vec2 u;${RUIDO}
void main(){vec3 N=normalize(n),V=normalize(cameraPosition-w);float d=dot(N,sol),l=smoothstep(-.25,.5,d);vec2 q=u+vec2(giro,0.);vec3 a=pow(texture2D(dia,q).rgb,vec3(.8))*1.9;float c=texture2D(nubes,q+vec2(t*.004,0.)).r;
 float an=(u.x+giro)*6.2832,r=sqrt(max(0.,1.-o.y*o.y));vec3 p=vec3(cos(an)*r,o.y,sin(an)*r);float qm=smoothstep(0.,1.,quema*1.7-.7*(1.-l)-.25*n3(p*4.));
 vec3 luz=mix(vec3(1.05),vec3(1.25,.80,.52),rojo);vec3 s=mix(a,vec3(1.15),c*.85*(1.-qm))*luz*(.66+.62*l);
 float g=grieta(p*3.2+.3*n3(p*8.)),g2=grieta(p*8.);vec3 cos0=vec3(.10,.035,.03)*(.4+.9*l)+vec3(.12,.03,.01)*l;vec3 la=cos0+vec3(1.5,.55,.10)*smoothstep(.16,.0,g)+vec3(.9,.22,.03)*smoothstep(.42,0.,g)*.7+vec3(1.,.35,.05)*smoothstep(.12,0.,g2)*.6;
 s=mix(s,la,qm);s+=vec3(2.,.9,.2)*smoothstep(.02,.25,qm)*smoothstep(.75,.25,qm)*.9;
 float f=pow(1.-max(dot(N,V),0.),2.6);s+=mix(vec3(.25,.6,1.)*(.35+l),vec3(1.6,.62,.14)*(.35+1.1*l),max(qm,rojo*.75))*f;gl_FragColor=vec4(s,1.);}`); es.add(tierra);
  const venus = planeta(`uniform vec3 sol;uniform float t;varying vec3 n,w,o;varying vec2 u;${RUIDO}
void main(){vec3 N=normalize(n),V=normalize(cameraPosition-w);float l=smoothstep(-.3,.6,dot(N,sol));float f=fbm(vec2(u.x*14.+3.*fbm(vec2(u.x*6.,o.y*5.)+t*.1),o.y*9.));vec3 a=mix(vec3(.72,.44,.16),vec3(1.,.90,.66),smoothstep(.25,.7,f));vec3 s=a*(.42+.85*l)*vec3(1.1,.95,.8);s+=vec3(1.5,.7,.2)*pow(1.-max(dot(N,V),0.),2.6);gl_FragColor=vec4(s,1.);}`); es.add(venus);
  // Brasas: se sueltan de la Tierra (o de Venus) y se alejan del Sol.
  const M = 9000, pos = new Float32Array(M * 3), dat = new Float32Array(M * 3);
  for (let i = 0; i < M; i++) { const a = azar(i + .1) * 6.2832, y = azar(i + .2) * 2 - 1, r = Math.sqrt(1 - y * y); pos.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3); dat.set([azar(i + .3), azar(i + .4), azar(i + .5)], i * 3); }
  const gp = new T.BufferGeometry(); gp.setAttribute('position', new T.BufferAttribute(pos, 3)); gp.setAttribute('dat', new T.BufferAttribute(dat, 3));
  const ub = { t: u.t, k: { value: 1 }, dir: { value: new T.Vector3(0, 1, 0) }, cen: { value: new T.Vector3() }, r: { value: 1 } };
  const brasa = new T.Points(gp, new T.ShaderMaterial({ uniforms: ub, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `uniform float t,k,r;uniform vec3 dir,cen;attribute vec3 dat;varying vec4 c;
void main(){float s=fract(t*(.28+.35*dat.x)+dat.y);vec3 q=position*(1.0+.10*s)+dir*s*s*(2.2+2.6*dat.z)*(.35+.65*k);q+=.16*s*vec3(sin(t*3.+dat.x*40.),cos(t*2.6+dat.y*40.),sin(t*2.+dat.z*30.));vec4 m=modelViewMatrix*vec4(cen+q*r,1.);gl_Position=projectionMatrix*m;
 c=vec4(mix(vec3(1.,.88,.45),vec3(1.,.22,.03),smoothstep(0.,.6,s)),k*smoothstep(1.,.35,s)*smoothstep(.05,.35,s)*.5);gl_PointSize=(16.+58.*dat.z*dat.z*dat.z)*(1.-.4*s)*7./-m.z*r;}`, fragmentShader: 'varying vec4 c;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c.rgb,c.a*smoothstep(.5,.0,d));}' })); brasa.frustumCulled = false; brasa.renderOrder = 3; es.add(brasa);
  E = { es, cam, sol, corona, tierra, venus, brasa, ub, u };
}
const v3 = new T.Vector3(), v4 = new T.Vector3(), m4 = new T.Matrix4(), qt = new T.Quaternion(), eu = new T.Euler();
// o: sol [x,y,z,R], f (tamaño de las células), rojo, tierra [x,y,z,r], quema, giro, cola; venus [x,y,z,r]; cam {x,y,z,rz}
function espacio(t, o) {
  const [x, y, z, r] = o.sol, u = E.u; u.t.value = t; u.rojo.value = o.rojo; u.f.value = o.f; u.quema.value = o.quema || 0; u.giro.value = o.giro || 0;
  const c = E.cam, k = o.cam || {}; c.position.set(k.x || 0, k.y || 0, k.z || 8); c.lookAt((k.x || 0) * .6, (k.y || 0) * .6, 0); c.rotateZ(k.rz || 0); c.fov = k.fov || 40; c.updateProjectionMatrix(); c.updateMatrixWorld();
  E.sol.position.set(x, y, z); E.sol.scale.setScalar(r); E.sol.rotation.set(.3, t * .03, 0);
  // El borde visible de la esfera queda en un círculo algo menor: ahí se apoya la corona.
  v3.set(x, y, z).sub(c.position); const D = v3.length(), s = Math.sqrt(Math.max(.02, 1 - (r / D) * (r / D))); E.corona.position.copy(c.position).addScaledVector(v3, s * s); E.corona.scale.setScalar(r * s); E.corona.lookAt(c.position);
  const cuerpo = (m, p) => { m.visible = !!p; if (p) { m.position.set(p[0], p[1], p[2]); m.scale.setScalar(p[3]); m.rotation.z = .35; } };
  cuerpo(E.tierra, o.tierra); cuerpo(E.venus, o.venus); const b = o.deVenus ? o.venus : o.tierra; u.sol.value.set(x - b[0], y - b[1], z - b[2]).normalize(); if (o.luz) u.sol.value.set(...o.luz).normalize();
  E.brasa.visible = o.cola > 0; E.ub.k.value = o.cola || 0; E.ub.cen.value.set(b[0], b[1], b[2]); E.ub.r.value = b[3]; E.ub.dir.value.set(b[0] - x, b[1] - y, b[2] - z).normalize(); if (o.viento) E.ub.dir.value.set(...o.viento).normalize();
  R.render(E.es, c); g.drawImage(R.domElement, 0, 0);
}
// Primer cuadro (tau = 0), al que también llega el último (tau = t - fin).
const extremo = (tau, q = 1) => espacio(tau + 40, { sol: [mez(-5.2 - .25 * (tau + 2.2), 1.2, Math.min(1, q * 2.2)), mez(9.2, -17.5, q) + .35 * tau * q, mez(-40, -30, q), mez(2.5 + .12 * Math.sin(tau * 7), 26, q)], f: mez(3, 11, q), rojo: q, tierra: [mez(.30, .05, q) + .03 * tau, mez(-.45, -.10, q) + .03 * tau, 0, mez(1.12, 1.06, q) + mez(.10, .03, q) * tau], quema: mez(0, .40, Math.pow(q, 1.6)) + .055 * tau * q, giro: .32 + mez(.09, .02, q) * tau, cola: .5 * suave(.35, 1, q), luz: [mez(-.6, .1, q), mez(.6, -.75, q), mez(.5, .15, q)], viento: [-.10, 1, .25], cam: { x: .15 * Math.sin(tau * .7), y: .1 * tau, z: 8 - .18 * tau, rz: .02 * tau } });

// ------------------------------------------------------------ superficie
let C;
const FUNDE = `uniform float k,h,base,calor,t;varying vec3 w;varying float al;${RUIDO}
void main(){vec4 z=modelMatrix*vec4(position,1.);vec3 c=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;float y=max(0.,z.y-base)/h,q=n3(vec3(z.xz*1.7,2.)),b=1.-k*(.80+.17*q)*(.88+.12*y);vec2 d=z.xz-CENTRO.xz;
 float s=k*pow(1.-clamp(y*b,0.,1.),4.);z.y=base+y*h*max(b,.03);z.xz=CENTRO.xz+d*(1.+s*ANCHO)+k*.12*h*vec2(sin(y*5.+1.),cos(y*4.))*y*.35;al=y;w=z.xyz;gl_Position=projectionMatrix*viewMatrix*z;}`;
const matFunde = (col, h, ancho, centro, uni, brillo) => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...uni, h: { value: h }, base: { value: 0 }, col: { value: new T.Color(col) }, bri: { value: brillo } }, vertexShader: FUNDE.replace(/CENTRO/g, `vec3(${centro.map((x) => x.toFixed(2)).join(',')})`).replace('ANCHO', ancho.toFixed(2)),
  fragmentShader: `uniform vec3 col;uniform float k,calor,bri,t;varying vec3 w;varying float al;${RUIDO}
void main(){vec3 N=normalize(cross(dFdx(w),dFdy(w))),V=normalize(cameraPosition-w);if(dot(N,V)<0.)N=-N;vec3 L=normalize(vec3(-.35,.75,.35)),B=normalize(vec3(.1,.35,-1.));float d=max(dot(N,L),0.),r=max(dot(N,B),0.);vec3 a=col*(.34+.75*d)*mix(vec3(1.),vec3(1.2,.75,.5),calor);a+=vec3(1.,.62,.28)*r*(.5+.8*calor);a+=bri*vec3(1.,.93,.85)*pow(max(dot(reflect(-L,N),V),0.),24.);
 float g=grieta(w*.16+vec3(0.,-t*.05,0.));float m=smoothstep(.05,.9,k)*(1.-bri);a+=m*(vec3(1.6,.55,.08)*smoothstep(.20,0.,g)+vec3(.8,.18,.02)*smoothstep(.6,0.,al)*.9);gl_FragColor=vec4(a,1.);}` });
function hacerSuelo() {
  const es = new T.Scene(), cam = new T.PerspectiveCamera(60, W / H, .1, 1500); es.fog = new T.Fog(0xffffff, 60, 420);
  const mt = (color, ex = {}) => new T.MeshStandardMaterial(Object.assign({ color, roughness: .85, flatShading: true }, ex));
  const uc = { t: { value: 0 }, sol: { value: new T.Vector3(0, .3, -1) }, rad: { value: .1 }, calor: { value: 0 }, k: { value: 0 }, nivel: { value: 0 } };
  const cielo = new T.Mesh(new T.SphereGeometry(1000, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: uc, vertexShader: VS, fragmentShader: `uniform vec3 sol;uniform float t,rad,calor;varying vec3 o;${RUIDO}
void main(){vec3 D=normalize(o),S=normalize(sol);float y=max(D.y,0.),c=dot(D,S),an=acos(clamp(c,-1.,1.));vec3 a=mix(mix(vec3(.86,.93,1.),vec3(.16,.46,.90),pow(y,.5)),mix(vec3(1.,.55,.16),vec3(.42,.10,.05),pow(y,.6)),smoothstep(0.,.6,calor));a=mix(a,mix(vec3(1.,.42,.08),vec3(.36,.05,.02),pow(y,.7)),smoothstep(.6,1.,calor));
 vec2 q=D.xz/(D.y+.22);float n=fbm(q*1.3+vec2(t*.10,t*.03));a=mix(a,mix(vec3(1.),vec3(1.,.72,.45),calor),smoothstep(.52,.8,n)*.7*smoothstep(0.,.1,D.y)*(1.-calor*.6));
 float g=max(an-rad,0.);a+=vec3(1.,.66,.30)*(exp(-g*7.)*.75+exp(-g*26.)*.7);
 if(an<rad+.25){vec3 X=normalize(cross(S,vec3(0.,1.,0.))),Y=cross(X,S);vec2 p=vec2(dot(D,X),dot(D,Y))/sin(min(rad,1.57));vec2 d=normalize(p+1e-4);float l=fbm(d*4.+vec2(t*.3,-t*.2)),bor=rad*(1.+.16*l*l*smoothstep(.12,.3,rad));
  float fz=mix(3.,6.5,smoothstep(.15,1.2,rad));vec3 F=fuego(vec3(p*fz*.62,sqrt(max(0.,1.-dot(p,p)))*fz*.62),t*1.3,smoothstep(.05,.3,rad));float cen=1.-smoothstep(0.,1.,length(p));F=mix(F,vec3(1.,.96,.80),(1.-smoothstep(.04,.24,rad))*(.65+.35*cen));
  a=mix(a,F,smoothstep(bor+.006,bor-.006,an));}
 gl_FragColor=vec4(a,1.);}` })); es.add(cielo);
  const G = {}, gr = (n) => { const o = new T.Group(); es.add(o); G[n] = o; return o; }, pz = (p, geo, m, x, y, z) => { const q = new T.Mesh(geo, m); q.position.set(x, y, z); p.add(q); return q; };
  // --- mar que hierve
  const mar = gr('mar'); { const ge = new T.PlaneGeometry(260, 260, 150, 150); ge.rotateX(-Math.PI / 2); ge.translate(0, 0, -128);
    G.agua = new T.Mesh(ge, new T.ShaderMaterial({ uniforms: uc, vertexShader: `uniform float t,k;varying vec3 w;varying float al;${RUIDO}
void main(){vec3 p=position;float f=n2(p.xz*.32+vec2(t*.4,t*.7)),b=n2(p.xz*1.3+vec2(-t*1.6,t*2.2)),c=pow(n2(p.xz*.8+vec2(t*.9,-t*2.8)),3.);al=f*.4+c;p.y+=(f-.5)*(.7+.8*k)+k*(b*.7+c*2.4);vec4 z=modelMatrix*vec4(p,1.);w=z.xyz;gl_Position=projectionMatrix*viewMatrix*z;}`, fragmentShader: `uniform float t,k;uniform vec3 sol;varying vec3 w;varying float al;${RUIDO}
void main(){vec3 N=normalize(cross(dFdx(w),dFdy(w)));if(N.y<0.)N=-N;vec3 V=normalize(cameraPosition-w);float f=fbm(w.xz*1.4+vec2(t*.8,-t*1.5));vec3 a=mix(vec3(.02,.24,.42),vec3(.08,.56,.68),smoothstep(.2,.9,al+f*.4));
 vec2 c=w.xz*1.15,i=floor(c);float s=h2(i),e=fract(t*(.9+s)+s*7.);vec2 d=fract(c)-.5-.25*(vec2(h2(i+3.),h2(i+9.))-.5);float r=length(d),b=smoothstep(.05,0.,abs(r-.40*e))*(1.-e)+smoothstep(.40*e,.40*e-.1,r)*.25*(1.-e);a+=k*b*vec3(.8,.95,1.)*exp(-length(w-cameraPosition)*.018);
 a=mix(a,vec3(.92,.98,1.),smoothstep(.62,.95,f+k*al*.35)*(.35+.5*k));vec3 L=normalize(sol);a+=vec3(1.,.80,.45)*pow(max(dot(reflect(-L,N),V),0.),18.)*.9;float z=1.-exp(-length(w-cameraPosition)*.010);gl_FragColor=vec4(mix(a,vec3(.98,.86,.70),z),1.);}` })); mar.add(G.agua);
    // Fondo que asoma al bajar el agua, playa y un velero que se queda en seco.
    const f = new T.PlaneGeometry(260, 220, 90, 80); f.rotateX(-Math.PI / 2); f.translate(0, 0, -100); const v = f.attributes.position; for (let i = 0; i < v.count; i++) { const x = v.getX(i), z = v.getZ(i); v.setY(i, mez(1.1, -4.6, suave(4, -14, z)) + 1.5 * (azar(i) - .5) * suave(2, -20, z) + 1.4 * Math.sin(x * .16 + z * .1) * suave(0, -20, z)); } f.computeVertexNormals(); G.fondo = pz(mar, f, mt(0xd9b377), 0, 0, 0);
    for (let i = 0; i < 26; i++) { const c = pz(mar, new T.ConeGeometry(.5 + 1.1 * azar(i), 1.4 + 2.4 * azar(i + 3), 5), mt([0xff6f7d, 0xffa04d, 0xc77dff][i % 3]), (azar(i + 5) - .5) * 40, -4, -12 - 30 * azar(i + 7)); c.rotation.z = (azar(i) - .5) * .5; }
    const b = G.barco = new T.Group(); mar.add(b); const cs = new T.Shape(); cs.moveTo(-4.4, 1.2); cs.lineTo(4.6, 1.5); cs.lineTo(3, -1); cs.lineTo(-3.4, -1); cs.closePath(); pz(b, new T.ExtrudeGeometry(cs, { depth: 2.4, bevelEnabled: true, bevelSize: .2, bevelThickness: .2 }), mt(0xc0392b), 0, 0, -1.2); pz(b, new T.BoxGeometry(7.4, .25, 2.3), mt(0xe9d4a8), 0, 1.35, 0); pz(b, new T.CylinderGeometry(.13, .16, 9, 7), mt(0x7a5230), .2, 5.4, 0);
    const vela = (pts, col) => { const s = new T.Shape(); pts.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); pz(b, new T.ShapeGeometry(s), mt(col, { side: T.DoubleSide, emissive: 0x886a44, emissiveIntensity: .5 }), 0, 0, .1); }; vela([[.5, 2.4], [.5, 9.6], [4.4, 2.5]], 0xfffaf0); vela([[-.1, 2.6], [-.1, 8.4], [-3.7, 2.6]], 0xffd9a0); }
  // --- plaza con una estatua de plomo que se derrite
  const plaza = gr('plaza'); { pz(plaza, new T.PlaneGeometry(300, 300), mt(0xc9a583), 0, 0, -80).rotation.x = -Math.PI / 2; for (let i = 0; i < 12; i++) for (let j = 0; j < 14; j++) if ((i + j) % 2) { const q = pz(plaza, new T.PlaneGeometry(2.6, 2.6), mt(0xa98263), (i - 5.5) * 2.6, .02, 8 - j * 2.6); q.rotation.x = -Math.PI / 2; }
    const colE = ['#d9b08c', '#c98f6a', '#e6cba0', '#b98a78']; for (let i = 0; i < 12; i++) { const l = i % 2 ? 1 : -1, f = Math.floor(i / 2), al = 11 + 9 * azar(i + 3), c = document.createElement('canvas'); c.width = 128; c.height = 192; const q = c.getContext('2d'); q.fillStyle = colE[i % 4]; q.fillRect(0, 0, 128, 192); for (let x = 0; x < 4; x++) for (let y = 0; y < 6; y++) { q.fillStyle = '#5a3a34'; q.fillRect(10 + x * 30, 12 + y * 30, 18, 21); q.fillStyle = '#ffce85'; q.fillRect(12 + x * 30, 14 + y * 30, 6, 17); } const m = mt(0xffffff, { map: new T.CanvasTexture(c) }); pz(plaza, new T.BoxGeometry(9, al, 10), m, l * (14 + 1.5 * azar(i)), al / 2, -6 - f * 11); pz(plaza, new T.ConeGeometry(7, 4, 4), mt(0xa14a34), l * (14 + 1.5 * azar(i)), al + 2, -6 - f * 11).rotation.y = Math.PI / 4; }
    pz(plaza, new T.CylinderGeometry(2.6, 3, .8, 8), mt(0xe8d9c0), 2, .4, -7); pz(plaza, new T.BoxGeometry(3.4, 2.4, 3), mt(0xf4e8d2), 2, 2, -7); pz(plaza, new T.BoxGeometry(3.8, .4, 3.4), mt(0xe0cfae), 2, 3.3, -7);
    const pl = document.createElement('canvas'); pl.width = 256; pl.height = 128; const q = pl.getContext('2d'); q.fillStyle = '#4a3a30'; q.fillRect(0, 0, 256, 128); q.fillStyle = '#ffe2a0'; q.font = '900 92px Mont'; q.textAlign = 'center'; q.fillText('LEAD', 128, 97); pz(plaza, new T.PlaneGeometry(2.6, 1.3), new T.MeshBasicMaterial({ map: new T.CanvasTexture(pl) }), 2, 2, -5.48);
    const u = G.uEst = { t: uc.t, calor: uc.calor, k: { value: 0 } }, m = matFunde(0x9aa6b8, 7.2, 1.0, [2, 0, -7], u, 1); m.uniforms.base.value = 3.5; G.est = new T.Group(); plaza.add(G.est); const p = (ge, x, y, z, rx = 0, rz = 0) => { ge.rotateX(rx); ge.rotateZ(rz); pz(G.est, ge, m, 2 + x, 3.5 + y, -7 + z); };
    // General con sombrero y sable en alto.
    for (const l of [-1, 1]) { p(new T.CylinderGeometry(.42, .5, 2.6, 14, 14), l * .55, 1.3, 0); p(new T.SphereGeometry(.55, 14, 10), l * .55, .25, .25); } p(new T.CylinderGeometry(1.0, 1.25, 2.4, 20, 14), 0, 3.4, 0); p(new T.SphereGeometry(1.05, 20, 14), 0, 4.5, 0); p(new T.SphereGeometry(.78, 20, 16), 0, 5.75, 0); p(new T.SphereGeometry(.2, 10, 8), 0, 5.65, .78); p(new T.CylinderGeometry(.3, 1.5, .75, 3, 6), 0, 6.55, 0); p(new T.CylinderGeometry(.3, .36, 2.1, 12, 10), -1.45, 3.6, .1, 0, -.35); p(new T.CylinderGeometry(.3, .36, 2.1, 12, 10), 1.55, 5.2, 0, 0, -.75); p(new T.BoxGeometry(.18, 3.4, .12, 1, 16, 1), 2.6, 7.2, 0, 0, -.35); p(new T.SphereGeometry(.4, 12, 10), 2.2, 5.95, 0);
    G.charco = pz(plaza, new T.CylinderGeometry(1, 1, .12, 40), mt(0x5c6675, { roughness: .4 }), 2, .1, -5.6); G.hilos = []; for (let i = 0; i < 5; i++) { const h = pz(plaza, new T.CapsuleGeometry(.12 + .16 * azar(i), 1, 4, 10), mt(0xb4bfd0, { metalness: .3, roughness: .2 }), 2 - 1.75 + i * .8 + .4 * azar(i + 8), 3, -5.3); G.hilos.push(h); } }
  // --- montañas que se vuelven lava
  const lava = gr('lava'); { const ge = new T.PlaneGeometry(700, 500, 1, 1); G.rio = new T.Mesh(ge, new T.ShaderMaterial({ uniforms: uc, vertexShader: VS, fragmentShader: `uniform float t,k;varying vec3 w;${RUIDO}
void main(){vec2 p=w.xz*.22+vec2(0.,-t*.35);p+=.9*vec2(fbm(p+t*.1),fbm(p+5.-t*.12));float f=fbm(p*1.3),g=grieta(vec3(p*1.1,t*.05));float c=smoothstep(.55-.42*k,.10,g)+smoothstep(.5,.75,f)*k;vec3 a=mix(vec3(.16,.05,.04),mix(vec3(1.,.30,.03),vec3(1.,.86,.34),smoothstep(.2,.65,f)),clamp(c,0.,1.));gl_FragColor=vec4(mix(a,vec3(1.,.50,.14),1.-exp(-length(w-cameraPosition)*.007)),1.);}` })); G.rio.rotation.x = -Math.PI / 2; G.rio.position.set(0, 0, -200); lava.add(G.rio);
    const u = G.uMon = { t: uc.t, calor: uc.calor, k: { value: 0 } }; [[-26, -62, 24, 34], [24, -78, 30, 44], [-4, -110, 34, 40], [-62, -96, 34, 42], [66, -100, 36, 38], [12, -44, 11, 13]].forEach(([x, z, r, h], i) => { const ge2 = new T.ConeGeometry(r, h, 26, 22), p = ge2.attributes.position; for (let j = 0; j < p.count; j++) { const s = 1 + .5 * (azar(Math.round(p.getX(j) * 9) + Math.round(p.getZ(j) * 7) * 1.7 + i) - .5); p.setXYZ(j, p.getX(j) * s, p.getY(j), p.getZ(j) * s); } pz(lava, ge2, matFunde([0x8a6a58, 0x74584c, 0x5e4640, 0x7a5c4e, 0x6a4e44, 0x94705a][i], h, .9, [x, 0, z], u, 0), x, h / 2 - .5, z); });
    G.balsa = new T.Group(); lava.add(G.balsa); const ro = new T.CylinderGeometry(3.6, 2.6, 1.6, 9, 2), p = ro.attributes.position; for (let j = 0; j < p.count; j++) p.setXYZ(j, p.getX(j) * (1 + .3 * (azar(Math.round(p.getX(j) * 5 + p.getZ(j) * 9)) - .5)), p.getY(j), p.getZ(j)); ro.computeVertexNormals(); pz(G.balsa, ro, mt(0x4a352e), 0, 0, 0); G.rocas = []; for (let i = 0; i < 22; i++) { const q = pz(lava, new T.DodecahedronGeometry(.8 + 2.2 * azar(i), 0), mt(0x3e2a26), (azar(i + 2) - .5) * 60, .2, -4 - 46 * azar(i + 4)); G.rocas.push(q); } }
  // Vapor, humo y ascuas: puntos grandes y suaves.
  const M = 260, pos = new Float32Array(M * 3), dat = new Float32Array(M * 3); for (let i = 0; i < M; i++) { pos.set([(azar(i + .1) - .5) * 60, 0, -2 - 46 * azar(i + .2)], i * 3); dat.set([azar(i + .3), azar(i + .4), azar(i + .5)], i * 3); }
  const gp = new T.BufferGeometry(); gp.setAttribute('position', new T.BufferAttribute(pos, 3)); gp.setAttribute('dat', new T.BufferAttribute(dat, 3)); G.uv = { t: uc.t, k: { value: 1 }, y0: { value: 0 }, c1: { value: new T.Color(1, 1, 1) }, vel: { value: 1 }, tam: { value: 1 } };
  G.vapor = new T.Points(gp, new T.ShaderMaterial({ uniforms: G.uv, transparent: true, depthWrite: false, vertexShader: `uniform float t,k,y0,vel,tam;attribute vec3 dat;varying float a,gi;void main(){float s=fract(t*vel*(.22+.2*dat.x)+dat.y);vec3 p=position;p.y=y0+s*(9.+9.*dat.z);p.x+=sin(t*.8+dat.x*20.)*1.4*s;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;a=k*smoothstep(0.,.12,s)*smoothstep(1.,.4,s)*smoothstep(1.,6.,-m.z);gi=dat.z*6.28+t*.4;gl_PointSize=min(1000.,tam*(2.4+6.5*s)*1650./-m.z);}`, fragmentShader: `uniform vec3 c1;varying float a,gi;${RUIDO}void main(){vec2 q=gl_PointCoord-.5;float d=length(q);if(d>.5)discard;q=mat2(cos(gi),-sin(gi),sin(gi),cos(gi))*q;float n=n2(q*7.+gi)*.65+n2(q*15.)*.35;gl_FragColor=vec4(c1*(.82+.35*n),a*smoothstep(.5,.12,d+.28*(n-.4))*.5);}` })); G.vapor.frustumCulled = false; G.vapor.renderOrder = 5; es.add(G.vapor);
  const hemi = new T.HemisphereLight(0xffffff, 0xb08a60, .8), dl = new T.DirectionalLight(0xffe2b8, 1.6), contra = new T.DirectionalLight(0xff9a4a, 1.2); dl.position.set(-30, 60, 40); contra.position.set(0, 20, -60); es.add(hemi, dl, contra);
  C = { es, cam, cielo, uc, G, hemi, dl, contra };
}
// o: mundo, rad (radio del Sol en radianes), alt (altura del centro), az, calor, k; cam
function suelo(t, o, cam) {
  const { uc, G } = C; uc.t.value = t; uc.rad.value = o.rad; uc.calor.value = o.calor; uc.k.value = o.k || 0; uc.sol.value.set(Math.sin(o.az || 0) * Math.cos(o.alt), Math.sin(o.alt), -Math.cos(o.az || 0) * Math.cos(o.alt));
  for (const n of ['mar', 'plaza', 'lava']) G[n].visible = n === o.mundo; const q = o.calor; C.hemi.color.setRGB(1, mez(1, .62, q), mez(1, .42, q)); C.dl.intensity = mez(1.7, .9, q); C.contra.intensity = mez(.6, 3, q); C.es.fog.color.setRGB(1, mez(.88, .5, q), mez(.76, .2, q));
  if (o.mundo === 'mar') { G.agua.position.y = o.nivel; G.barco.position.set(4.6, Math.max(o.nivel + .3, -3.4), -21); G.barco.rotation.set(0, -.35, .07 * Math.sin(t * 2.6) * (1 + 2 * o.k) + .42 * suave(-2.6, -3.9, o.nivel)); }
  if (o.mundo === 'plaza') { G.uEst.k.value = o.k; const f = suave(.12, .9, o.k); G.charco.scale.set(.3 + 4.2 * f, 1, .3 + 3.2 * f); G.charco.visible = f > .02; G.hilos.forEach((h, i) => { const a = cl(o.k * 1.9 - .25 - .5 * azar(i + 2)); h.visible = a > 0; const l = 1 + 1.6 * azar(i + 4); h.scale.set(1, .2 + l * a, 1); h.position.y = 3.6 - .75 * l * a; }); }
  if (o.mundo === 'lava') { G.uMon.k.value = o.k; G.balsa.position.set(o.bx || 0, .35 + .18 * Math.sin(t * 2.2), o.bz || 1); G.balsa.rotation.set(.05 * Math.sin(t * 1.7), t * .1, .06 * Math.sin(t * 2.1)); G.rocas.forEach((m, i) => { m.position.y = mez(.3, -1.6, o.k) + .2 * Math.sin(t * 2 + i); m.rotation.set(i, t * .1 + i, 0); }); }
  G.vapor.visible = (o.vapor || 0) > 0; G.uv.k.value = o.vapor || 0; G.uv.y0.value = o.vy || 0; G.uv.vel.value = o.vvel || 1; G.uv.tam.value = o.vtam || 1; G.uv.c1.value.setRGB(...(o.vcol || [1, 1, 1]));
  const c = C.cam; c.fov = cam.fov || 60; c.position.set(cam.x || 0, cam.y || 3, cam.z || 12); c.lookAt(cam.mx || 0, cam.my || 5, -20); c.rotateZ(cam.rz || 0); c.updateProjectionMatrix(); C.cielo.position.copy(c.position); R.render(C.es, c); g.drawImage(R.domElement, 0, 0);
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
function piedras(tau, n = 7, op = 1) { for (let i = 0; i < n; i++) { const f = (((tau * (.42 + .3 * azar(i)) + azar(i + 3)) % 1) + 1) % 1, l = i % 2, x = l ? mez(700, W + 340, f) : mez(380, -340, f), y = l ? mez(1250, 1750 - 1500 * azar(i + 4), f) : mez(1250, 300 + 1500 * azar(i + 4), f), s = .12 + 1.35 * f * f; g.save(); g.globalAlpha = cl(f * 5) * .96 * op; g.translate(x, y); g.rotate(tau * (1.5 + azar(i)) + i); g.scale(s, s); g.drawImage(PIEDRA, -210, -210); g.restore(); } g.globalAlpha = 1; }
function texto(s, x, y, tam, color, peso = 900, al = 'center') { g.font = `${peso} ${tam}px Mont`; g.textAlign = al; g.lineJoin = 'round'; g.lineWidth = tam * .2; g.strokeStyle = 'rgba(4,6,14,.92)'; g.strokeText(s, x, y); g.fillStyle = color; g.fillText(s, x, y); }
function hojas(t, k = 1, quem = 0) { g.save(); if (quem) g.filter = `brightness(${1 - .7 * quem}) sepia(${quem})`; g.translate(-70, H - 560 * k); g.rotate(.03 * Math.sin(t * 2)); g.scale(k, k); g.drawImage(HOJAS, 0, 0); g.restore(); g.save(); if (quem) g.filter = `brightness(${1 - .7 * quem}) sepia(${quem})`; g.translate(W + 80, H - 470 * k); g.scale(-k * .86, k * .86); g.rotate(.035 * Math.sin(t * 2.3 + 1)); g.drawImage(HOJAS, 0, 0); g.restore(); }
function marcador(t) {
  if (t < K.n1 || t >= K.real) return;
  const n = NIVEL.filter((q) => t >= q[0]).length, [a, veces, nota, color, temp] = NIVEL[n - 1], e = t - a, pop = 1 + .55 * Math.exp(-e * 9), antes = n > 1 ? NIVEL[n - 2][1] : 1;
  texto(`LEVEL ${n}`, W / 2, 180, 42, '#fff', 800); g.save(); g.translate(W / 2, 270); g.scale(pop, pop); texto(`${veces}× WIDER`, 0, 34, 128, color); g.restore();
  // Medidor: el borde del Sol avanza hacia Venus y la Tierra (escala real: 155 y 215 radios).
  const x0 = 150, x1 = 930, y = 388, v = mez(antes, veces, frena(e / 1.1)), X = x0 + (x1 - x0) * v / 215; g.fillStyle = 'rgba(4,6,14,.82)'; g.beginPath(); g.roundRect(x0 - 40, y - 34, x1 - x0 + 90, 68, 34); g.fill();
  const b = g.createLinearGradient(x0, 0, X + 1, 0); b.addColorStop(0, '#fff3b0'); b.addColorStop(.5, '#ffb02e'); b.addColorStop(1, '#ff4a1f'); g.fillStyle = b; g.beginPath(); g.roundRect(x0 - 32, y - 25, X - x0 + 32 + 14, 50, 25); g.fill(); g.fillStyle = '#ff7a2a'; g.beginPath(); g.arc(X + 6, y, 27 + 2 * Math.sin(t * 22), -1.6, 1.6); g.fill();
  const xv = x0 + (x1 - x0) * 155 / 215; g.lineWidth = 5; g.strokeStyle = '#05080f'; if (X < xv - 4) { g.fillStyle = '#f2cf8a'; g.beginPath(); g.arc(xv, y, 17, 0, 7); g.fill(); g.stroke(); }
  g.save(); g.translate(x1 + 12, y); const s = 1 + (n === 5 ? .16 * Math.sin(t * 14) : 0); g.scale(s, s); g.fillStyle = '#2f8fe0'; g.beginPath(); g.arc(0, 0, 24, 0, 7); g.fill(); g.stroke(); g.save(); g.clip(); g.fillStyle = '#4fbf5a'; for (const [x, yy, r] of [[-9, -7, 11], [9, 8, 10], [12, -14, 6]]) { g.beginPath(); g.arc(x, yy, r, 0, 7); g.fill(); } g.restore(); g.restore();
  if (X < xv - 60) texto('VENUS', xv, y + 74, 28, '#f2cf8a', 800); texto('EARTH', x1 + 2, y + 74, 28, '#8fd0ff', 800);
  const q = suave(1.15, 1.4, e); if (q < 1) { g.globalAlpha = 1 - q; texto(temp, 380, 482, 62, '#fff', 900); } if (q > 0) { g.globalAlpha = q; texto(nota, 380, 482 + 14 * (1 - q), nota.length > 11 ? 50 : 56, color); } g.globalAlpha = 1;
}
function subtitulos(t) {
  const b = (window.__SUBS || []).find((b) => t >= b.a && t < b.b); if (!b) return;
  g.font = '900 76px Mont'; const esp = 22, lineas = [[]]; let an = 0;
  for (const p of b.p) { const w = g.measureText(p.w).width; if (an && an + w > 860) { lineas.push([]); an = 0; } lineas[lineas.length - 1].push({ ...p, an: w }); an += w + esp; }
  lineas.forEach((l, i) => { let x = W / 2 - (l.reduce((s, p) => s + p.an, 0) + esp * (l.length - 1)) / 2; for (const p of l) { texto(p.w, x, 1390 + i * 92, 76, t >= p.a && t < p.f ? '#38e1ff' : '#fff', 900, 'left'); x += p.an + esp; } });
}
// ------------------------------------------------------------ cuadro
// ------------------------------------------------------------ cuadro
function onda(d, x, y, col) { if (d <= 0 || d > .9) return; const f = Math.exp(-d * 4.5), r = 1700 * (1 - Math.exp(-d * 3)); g.save(); g.globalCompositeOperation = 'lighter'; mancha(x, y, 1000, col, .85 * f); g.strokeStyle = `rgba(${col},${f})`; g.lineWidth = 46 * f + 3; g.beginPath(); g.arc(x, y, r + 1, 0, 7); g.stroke(); g.restore(); }
window.__cuadro = (t) => {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const golpe = [K.cerca, K.tuesta, ...NIVEL.map((q) => q[0]), K.traga, K.toca].reduce((a, x) => t >= x ? Math.max(a, Math.exp(-(t - x) * 5)) : a, 0);
  const calma = t >= K.real && t < K.crece, sac = calma ? 0 : 20 * golpe + (t < K.n1 ? 4 : t >= K.fin - .6 ? 4 : t >= K.n5 && t < K.real ? 10 : 2), mx = Math.sin(t * 1.7), my = Math.sin(t * 2.3);
  g.save(); g.translate(W / 2 + sac * Math.sin(t * 61), H / 2 + sac * Math.cos(t * 53)); const z = 1.045 + .03 * golpe; g.scale(z, z); g.rotate(.006 * Math.sin(t * 1.1) * (t < 3 || t > K.crece ? 0 : 1)); g.translate(-W / 2, -H / 2);
  if (t < K.cerca) { extremo(t); piedras(t); }
  else if (t < K.n1) { // más cerca: la Tierra ya es una brasa y en "toast" revienta en llamas
    const e = t - K.cerca, r = suave(K.tuesta, K.tuesta + .5, t); espacio(t + 40, { sol: [-3.5, 13 - .5 * e, -28, 21 + .5 * e], f: 9, rojo: 1, tierra: [.15 - .05 * e, -.42 + .05 * e, 0, 1.22 + .05 * e + .06 * r], quema: .46 + .09 * e + .45 * r, giro: .30 + .03 * e, cola: .5 + .5 * r, luz: [-.25, .8, .25], viento: [.25, -1, .5], cam: { x: -.3 + .14 * e, y: .1, z: 7.6 - .22 * e, rz: -.10 + .035 * e } }); onda(t - K.tuesta, 540, 1010, '255,170,70'); piedras(t + 5, 6); }
  else if (t < K.n2) { // nivel 1: hierve el mar
    const e = t - K.n1, k = suave(.3, 1.8, e), baja = suave(1.7, 3.5, e); suelo(t, { mundo: 'mar', rad: mez(.035, .085, frena(e / 1.2)), alt: .155, az: -.02, calor: .16 + .10 * k, k: .25 + .75 * k, nivel: 1.0 - 5.2 * baja, vapor: .30 + .65 * k, vy: .5 - 3.5 * baja, vcol: [1, .99, .97], vtam: .9 }, { x: -1.6 + .7 * e, y: 5.2 - .35 * e, z: 12 - 1.1 * e, my: 5.4 });
    orion(250 + 8 * mx, 1700, 1.5, .03 * mx, e < 1.4 ? 'up' : 'face', 'crash', t, .45, true); hojas(t, 1); }
  else if (t < K.n3) { // nivel 2: la estatua de plomo se derrite
    const e = t - K.n2, k = suave(.45, 2.9, e); suelo(t, { mundo: 'plaza', rad: mez(.085, .23, frena(e / 1.1)), alt: .40, az: -.30, calor: .42 + .12 * k, k, vapor: .20, vy: 0, vcol: [1, .80, .58], vtam: .8 }, { x: -1.2 + .75 * e, y: 3.0 + .25 * e, z: 11.5 - 1.3 * e, my: 6.6 - .5 * e, mx: .8 });
    orion(235 + 8 * mx, 1735, 1.45, -.04 + .03 * mx, 'face', 'crash', t, .5, true); hojas(t, .95, .75); }
  else if (t < K.n4) { // nivel 3: las montañas se vuelven lava
    const e = t - K.n3, k = suave(.5, 3.2, e); suelo(t, { mundo: 'lava', rad: mez(.23, .42, frena(e / 1.1)), alt: .55, az: .12, calor: .74 + .1 * k, k, bx: 0, bz: 2.5, vapor: .28, vy: 0, vcol: [.75, .30, .14], vtam: .9 }, { x: 1.6 - 1.0 * e, y: 4.4 + .3 * e, z: 14 - .75 * e, my: 8.5, rz: .04 * Math.sin(t * 1.9) });
    orion(560 + 14 * mx, 1610 + 12 * Math.sin(t * 2.2), 1.35, .09 * Math.sin(t * 2.1), 'up', 'crash', t, .5 * mx, true); piedras(t * .8 + 3, 5); }
  else if (t < K.n5) { // nivel 4: Venus se hunde en el Sol
    const e = t - K.n4, h = suave(.25, 2.3, e), d = t - K.traga; espacio(t + 60, { sol: [-15 + .3 * e, 4 - .4 * e, -26, 15.6 + 1.5 * h], f: 9, rojo: .85, venus: [mez(1.35, -3.1, h), mez(.75, .7, h), mez(-2.5, -16.8, h * h), 1.0], tierra: [1.45 - .06 * e, -2.65 + .06 * e, 1.2, .95], quema: .55, giro: .1 + .02 * e, cola: .6 + .5 * h, deVenus: true, luz: [-.8, .3, -.1], viento: [1, .1, .5], cam: { x: .5 - .2 * e, y: 0, z: 8.4 - .3 * e, rz: .05 * e - .06 } }); g.save(); g.globalAlpha = .55; onda(d, 440, 830, '255,170,80'); g.restore(); if (e < 1.5) { g.globalAlpha = 1 - suave(1.1, 1.5, e); texto('VENUS', mez(760, 660, h), mez(560, 640, h), 60, '#ffe2a8'); g.globalAlpha = 1; } piedras(t + 1, 5); }
  else if (t < K.toca) { // nivel 5: el cielo entero es fuego y baja
    const e = t - K.n5, k = suave(0, 2.8, e); suelo(t, { mundo: 'lava', rad: mez(.75, 1.32, k), alt: mez(1.35, 1.42, k), az: 0, calor: 1, k: 1, bx: 0, bz: 2.5, vapor: .45, vy: 0, vvel: 2.4, vcol: [1, .42, .12], vtam: .7 }, { x: Math.sin(e * 1.2), y: 3.4 + .4 * e, z: 13 - 1.0 * e, my: 12 + 2.2 * e, fov: 72, rz: .06 * Math.sin(e * 2) });
    orion(540 + 50 * mx, mez(1660, 1330, suave(.6, 2.6, e)), 1.45, .9 * suave(.7, 2.9, e) * Math.sin(e * 1.6), e < .8 ? 'up' : 'vuela', 'crash', t, .5 * Math.sin(t * 2)); piedras(t * 1.2 + 2, 7); }
  else if (t < K.real) { // la Tierra roza el Sol
    const e = t - K.toca, h = suave(-.3, 1.75, e); espacio(t + 80, { sol: [1, -21 + 5.2 * h, -8, 19.2], f: 13, rojo: 1, tierra: [0, mez(.75, -.25, h), -.4, 1.15], quema: .95, giro: .8, cola: 1.3, luz: [0, -1, .2], viento: [-.2, 1, .3], cam: { x: .4 * e, y: .2, z: 7.6 - .5 * e, rz: .08 * e } }); onda(t - K.toca - .55, 540, 1150, '255,190,90'); piedras(t + 4, 7); }
  else { // hoy: Sol pequeño y Tierra azul… y vuelve a crecer hasta el primer cuadro
    extremo(t - K.fin, Math.pow(suave(K.crece, K.fin, t), 1.25) * .94 + .06 * suave(K.real + .4, K.fin, t)); const q = t > K.crece ? suave(K.crece + .6, K.fin, t) : 0; g.save(); g.globalAlpha = 1 - q; g.drawImage(PANEL, -150 - 16 * (t - K.real), H - 600 + 12 * my, 700, 645); g.restore(); if (q > 0) piedras(t - K.fin, 7, q); }
  g.restore();
  for (const [a, d, c] of [[K.cerca, .14, '255,240,210'], [K.tuesta, .25, '255,200,120'], ...NIVEL.map((q) => [q[0], .16, '255,255,255']), [K.traga, .22, '255,220,160'], [K.toca, .14, '255,220,160'], [K.real, .3, '255,255,255']]) { const f = t - a; if (f >= 0 && f < d) { g.fillStyle = `rgba(${c},${.7 * (1 - f / d)})`; g.fillRect(0, 0, W, H); } }
  if (t > 3.0 && t < K.n1 - .1) { const q = t - 3.0, s = 1 + .5 * Math.exp(-q * 9); g.save(); g.translate(W / 2, 270); g.scale(s, s); texto('200× WIDER', 0, 30, 124, '#ffd23f'); g.restore(); }
  if (t > K.real + .1 && t < K.crece + .5) { const q = t - K.real - .1, s = 1 + .5 * Math.exp(-q * 9); g.save(); g.globalAlpha = 1 - suave(K.crece, K.crece + .5, t); g.translate(W / 2, 270); g.scale(s, s); texto('TODAY', 0, 30, 124, '#fff'); g.restore(); }
  marcador(t); subtitulos(t);
};
})();
