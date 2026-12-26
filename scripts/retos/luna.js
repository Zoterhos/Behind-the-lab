// Reto por niveles "What if the Moon kept getting closer?".
// Todo depende solo de t (segundos): __cuadro(t) dibuja un cuadro completo en #stage.
// Tamaño de la Luna y distancias a escala entre niveles (2×, 5×, 10×, 21×).
(() => {
const T = THREE, W = 1080, H = 1920;
const stage = document.getElementById('stage'), g = stage.getContext('2d');
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suave = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mez = (a, b, k) => a + (b - a) * k;
const azar = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

const R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
R.setPixelRatio(1); R.setSize(W, H, false); R.outputColorSpace = T.LinearSRGBColorSpace;
const cargador = new T.TextureLoader();
const tex = {};
window.__listo = Promise.all(['luna', 'tierra', 'noche', 'nubes'].map(n =>
  cargador.loadAsync(`texturas/${n}.jpg`).then(x => { x.wrapS = T.RepeatWrapping; x.anisotropy = 4; tex[n] = x; })))
  .then(() => document.fonts.load('800 60px Mont')).then(preparar);

const RUIDO = `
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n2(p);p*=2.03;a*=.5;}return s;}
// Distancia al borde de celdas 3D: grietas.
float grieta(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 o=vec3(x,y,z);
  vec3 c=i+o;vec3 r=o+vec3(h3(c),h3(c+7.),h3(c+13.))-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}
 return sqrt(b)-sqrt(a);}
`;

// ------------------------------------------------------------ costa (shader a pantalla completa)
let costa, espacio;
function hacerCosta() {
  const u = { t: { value: 0 }, r: { value: 45 }, c: { value: new T.Vector2(540, 620) }, agua: { value: 1290 },
    fuego: { value: 0 }, anillo: { value: 0 }, luna: { value: tex.luna }, luz: { value: 1 }, ola: { value: 1 }, grietas: { value: 0 } };
  const mat = new T.ShaderMaterial({ uniforms: u, depthTest: false,
    vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `precision highp float;
uniform float t,r,agua,fuego,anillo,luz,ola,grietas;uniform vec2 c;uniform sampler2D luna;${RUIDO}
float edificio(float x,float cap,out float id,out float lx){ // altura del edificio en x
 float an=cap<.5?74.:cap<1.5?98.:132.;float k=floor((x+cap*37.)/an);id=k+cap*91.;lx=fract((x+cap*37.)/an)*an;
 float h=h1(id*1.7+3.);float centro=exp(-pow((x-600.)/420.,2.));
 float alto=(cap<.5?150.:cap<1.5?110.:60.)+h*h*(cap<.5?430.:cap<1.5?300.:150.)*centro+h*50.;
 if(lx<5.||lx>an-5.)return cap<.5?90.:50.;
 if(h1(id+.7)>.6&&abs(lx-an*.5)<3.)alto+=46.;
 return alto;}
float monte(float x){return 1190.-210.*exp(-pow((x-235.)/170.,2.))-280.*exp(-pow((x-850.)/200.,2.))-70.*fbm(vec2(x*.008,3.));}
vec3 cielo(vec2 p){
 float v=clamp(p.y/1250.,0.,1.);
 vec3 a=mix(vec3(.012,.018,.05),vec3(.10,.16,.30),pow(v,1.7));
 a=mix(a,mix(vec3(.05,.012,.012),vec3(.62,.16,.03),pow(v,1.8)),fuego*.85);
 vec2 e=floor(p/7.);float s=h2(e);a+=step(.9965,s)*(.5+.5*sin(t*3.+s*900.))*(1.-v)*smoothstep(3.,.5,length(fract(p/7.)*7.-3.5))*1.3;
 // Luna
 float d=length(p-c);float halo=r/(d+1.);
 a+=vec3(.55,.62,.78)*luz*.42*pow(clamp(halo,0.,1.),2.2)*(1.-anillo);
 if(d<r&&anillo<.5){vec2 q=(p-c)/r;q.y=-q.y;float z=sqrt(max(0.,1.-dot(q,q)));vec3 n=vec3(q,z);
  vec2 uv=vec2(.5+atan(n.x,n.z)/6.28318+.0025*t,.5+asin(clamp(n.y,-1.,1.))/3.14159);
  vec3 m=texture2D(luna,uv).rgb;m=pow(m,vec3(1.25))*1.5;
  float dif=clamp(dot(n,normalize(vec3(-.45,.35,.85))),0.,1.);
  vec3 col=m*vec3(1.,.97,.9)*(dif*1.25+.03);
  if(grietas>0.){float gr=grieta(n*3.2);col+=vec3(1.,.32,.05)*smoothstep(.07,.0,gr)*grietas*1.8;}
  col=mix(col,vec3(.75,.24,.07)*(.35+dif*.6),fuego*.32);
  float borde=smoothstep(r,r-max(1.5,r*.004),d);
  col=mix(col,a,.30*pow(clamp((p.y-500.)/800.,0.,1.),1.5));
  a=mix(a,col,borde);}
 // Anillos vistos desde el suelo: arcos muy abiertos
 if(anillo>0.){vec2 q=p-vec2(540.,1900.);q=mat2(.978,.208,-.208,.978)*q;float ro=length(q*vec2(.62,1.));
  float k=(ro-1010.)/470.;if(k>0.&&k<1.){float b=.35+.65*n2(vec2(k*38.,1.));b*=.75+.5*n2(vec2(k*140.,5.));
   b*=smoothstep(0.,.05,k)*smoothstep(1.,.9,k);b*=1.-.93*smoothstep(.022,.012,abs(k-.61));
   float gr=.86+.28*h2(floor(vec2(atan(q.y,q.x)*900.,k*220.)));
   a=mix(a,vec3(.95,.86,.70)*b*gr*1.12,clamp(b*1.2,0.,.94)*anillo);}}
 float nu=fbm(vec2(p.x*.0032+t*.02,p.y*.011));a=mix(a,mix(vec3(.13,.17,.27),vec3(.32,.09,.04),fuego)*(1.+.8*halo*luz*(1.-anillo)),smoothstep(.52,.85,nu)*.55*smoothstep(500.,1100.,p.y));
 return a;}
vec3 escena(vec2 p){
 vec3 a=cielo(p);
 float m=monte(p.x);if(p.y>m){float al=(p.y-m);vec3 q=mix(vec3(.045,.06,.11),vec3(.09,.12,.19),clamp(al/230.,0.,1.));
  float f=abs(p.x-(abs(p.x-850.)<260.?850.:235.)+26.*sin(al*.03)+30.*(fbm(vec2(p.y*.02,7.))-.5));
  float la=smoothstep(10.+al*.05,0.,f)*smoothstep(250.,0.,al);
  q+=fuego*(vec3(1.6,.5,.08)*la+vec3(.45,.10,.02)*exp(-al*.008)*.7);a=q;}
 float neb=smoothstep(960.,1270.,p.y);a=mix(a,mix(vec3(.13,.19,.32),vec3(.55,.17,.05),fuego),neb*.45);
 for(int i=0;i<3;i++){float cap=float(i),id,lx;float h=edificio(p.x,cap,id,lx);float yb=1300.-h;
  if(p.y>yb){vec3 b=mix(vec3(.07,.095,.16),vec3(.014,.02,.04),cap*.5);b=mix(b,b*vec3(3.,1.1,.7),fuego*.6);
   b*=1.+.8*smoothstep(26.,0.,lx)*luz*(1.-fuego);
   vec2 w=vec2(lx,p.y-yb-14.);vec2 ce=floor(w/vec2(13.,19.));vec2 fr=fract(w/vec2(13.,19.));
   float on=step(.52,h2(ce+id*3.1))*step(.28,fr.x)*step(fr.x,.74)*step(.25,fr.y)*step(fr.y,.72)*step(0.,w.y);
   float corte=step(ola*.0+fuego*.62,h1(floor(id)+5.));
   b+=on*corte*mix(vec3(1.,.74,.38),vec3(.65,.82,1.),step(.8,h2(ce+id)))*(.35+.35*cap)*(1.-.25*h2(ce+2.));
   a=b;}}
 return a;}
void main(){
 vec2 p=vec2(gl_FragCoord.x,1920.-gl_FragCoord.y);
 float li=agua+ola*(16.*sin(p.x*.011+t*1.7)+6.*sin(p.x*.023-t*2.3)+(fbm(vec2(p.x*.012+t*.8,t*.5))-.5)*26.);
 vec3 a;
 if(p.y<li)a=escena(p);
 else{float k=p.y-li;float per=1.+k*.018;
  float w1=fbm(vec2(p.x*.010/per*2.+t*.35,k*.10/per+t*1.0));float w2=fbm(vec2(p.x*.03/per*2.-t*.5,k*.24/per-t*.9));
  float on=(w1-.47)*2.+(w2-.47);
  vec2 q=vec2(p.x+on*(16.+k*.10),li-k*.85-on*(10.+k*.32));q.y=max(q.y,20.);
  vec3 re=escena(q);vec3 base=mix(vec3(.02,.11,.19)*(1.+.5*w1),vec3(.12,.03,.015),fuego);
  a=mix(base,re,clamp(.46-k*.0003,.24,.46));
  a+=mix(vec3(.55,.65,.8),vec3(1.,.4,.12),fuego)*luz*.5*pow(clamp(on*.8+.1,0.,1.),3.)*(.4+.6*exp(-pow((p.x-c.x)/(120.+r*.7),2.)));
  float es=smoothstep(12.+16.*step(1.8,ola),0.,k)*(.4+.6*n2(vec2(p.x*.06,t*3.)));a+=vec3(.6,.7,.8)*es*.6*ola*(1.-.5*fuego);float cr=smoothstep(.62,.8,fbm(vec2(p.x*.02/per,k*.09/per-t*1.3)));a+=vec3(.35,.45,.55)*cr*.35*step(1.8,ola)*(1.-fuego*.6);
  }
 vec2 vv=p/vec2(1080.,1920.)-.5;a*=1.-.55*dot(vv,vv);
 a=a/(1.+.25*a);a=pow(clamp(a,0.,1.),vec3(.80));
 gl_FragColor=vec4(a+(h2(p+t)-.5)*.018,1.);}` });
  const es = new T.Scene(); es.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat));
  costa = { u, es, cam: new T.Camera() };
}

// ------------------------------------------------------------ espacio
const SOL = new T.Vector3(-.75, .38, .62).normalize();
function hacerEspacio() {
  const es = new T.Scene(), cam = new T.PerspectiveCamera(38, W / H, .01, 400);
  const vs = 'varying vec3 n,w;varying vec2 u;void main(){u=uv;n=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}';
  const ut = { dia: { value: tex.tierra }, noche: { value: tex.noche }, nubes: { value: tex.nubes }, sol: { value: SOL }, t: { value: 0 }, herida: { value: 0 } };
  const tierra = new T.Mesh(new T.SphereGeometry(1, 160, 100), new T.ShaderMaterial({ uniforms: ut, vertexShader: vs, fragmentShader: `
uniform sampler2D dia,noche,nubes;uniform vec3 sol;uniform float t,herida;varying vec3 n,w;varying vec2 u;${RUIDO}
void main(){vec3 N=normalize(n),V=normalize(cameraPosition-w);float d=dot(N,sol);float l=smoothstep(-.12,.35,d);
 vec3 a=texture2D(dia,u).rgb;float mar=smoothstep(.02,.16,a.b-a.r);a=pow(a,vec3(.9))*1.55;
 float c=texture2D(nubes,u+vec2(t*.002,0.)).r;a=mix(a,vec3(1.05),c*.85);
 vec3 o=a*(l*1.15+.012);o+=texture2D(noche,u).rgb*vec3(1.2,.9,.55)*(1.-l)*1.2*(1.-c*.7);
 o+=vec3(1.,.9,.7)*mar*(1.-c)*pow(max(dot(reflect(-sol,N),V),0.),40.)*.7;
 if(herida>0.){float g=smoothstep(.05,0.,grieta(N*4.));o+=vec3(1.,.3,.05)*g*herida*1.6*(1.-mar*.8);}
 float f=pow(1.-max(dot(N,V),0.),3.);o+=vec3(.25,.55,1.)*f*(l*.95+.04);
 gl_FragColor=vec4(pow(o,vec3(.88)),1.);}` }));
  es.add(tierra);
  const aire = new T.Mesh(new T.SphereGeometry(1.045, 96, 64), new T.ShaderMaterial({ side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: ut, vertexShader: vs, fragmentShader: 'uniform vec3 sol;varying vec3 n,w;void main(){vec3 V=normalize(cameraPosition-w);float f=pow(clamp(dot(-normalize(n),V)*2.6,0.,1.),2.2);float l=smoothstep(-.3,.5,dot(normalize(n),sol));gl_FragColor=vec4(vec3(.22,.5,1.)*f*l*1.1,1.);}' }));
  es.add(aire);
  const ul = { luna: { value: tex.luna }, sol: { value: SOL }, k: { value: 0 } };
  const luna = new T.Mesh(new T.SphereGeometry(.273, 128, 80), new T.ShaderMaterial({ uniforms: ul,
    vertexShader: 'varying vec3 n,o;varying vec2 u;void main(){u=uv;o=normalize(position);n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D luna;uniform vec3 sol;uniform float k;varying vec3 n,o;varying vec2 u;${RUIDO}
void main(){vec3 a=pow(texture2D(luna,u).rgb,vec3(1.5))*1.35;float l=max(dot(normalize(n),sol),0.);vec3 c=a*(l*1.2+.03);
 if(k>0.){vec3 q=o+.12*vec3(n2(o.xy*6.),n2(o.yz*6.),n2(o.zx*6.));float g=grieta(q*2.6),g2=grieta(q*7.);float an=.02+.08*k;
  c*=1.-.6*k*smoothstep(an*2.,0.,g);
  c+=k*(vec3(1.7,.55,.1)*smoothstep(an,0.,g)+vec3(1.,.25,.03)*smoothstep(an*3.,0.,g)*.35+vec3(1.,.3,.05)*smoothstep(.05*k,0.,g2)*.7);}
 gl_FragColor=vec4(pow(c,vec3(.85)),1.);}` }));
  es.add(luna);
  // Pedazos: cada uno sale de su sitio en la Luna y acaba en su órbita del anillo.
  const N = 2600, geo = new T.IcosahedronGeometry(1, 1), pp = geo.attributes.position;
  for (let i = 0; i < pp.count; i++) { const v = new T.Vector3().fromBufferAttribute(pp, i); const s = .72 + .5 * azar(Math.round(v.x * 50) * 3.1 + Math.round(v.y * 50) * 7.7 + Math.round(v.z * 50) * 1.3); pp.setXYZ(i, v.x * s, v.y * s, v.z * s); }
  geo.computeVertexNormals();
  const rocas = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ color: 0x6a645b, roughness: 1, flatShading: true, emissive: 0xff5a14, emissiveIntensity: 0 }), N);
  rocas.frustumCulled = false; es.add(rocas);
  const sol = new T.DirectionalLight(0xfff4e0, 2.1); sol.position.copy(SOL.clone().multiplyScalar(10)); es.add(sol, new T.AmbientLight(0x8899bb, .12));
  const datos = []; for (let i = 0; i < N; i++) { const a = azar(i + .1) * 6.283, z = azar(i + .2) * 2 - 1, q = Math.cbrt(azar(i + .3)), s = Math.sqrt(1 - z * z);
    datos.push({ x: Math.cos(a) * s * q, y: z * q, z: Math.sin(a) * s * q, tam: .004 + .026 * Math.pow(azar(i + .4), 7), ro: 1.55 + 1.35 * azar(i + .5), vel: azar(i + .6) * 2 - 1, h: azar(i + .7) - .5, g: azar(i + .8) * 6 }); }
  // Polvo fino del anillo
  const M = 90000, pos = new Float32Array(M * 3), br = new Float32Array(M);
  for (let i = 0; i < M; i++) { let k = azar(i + .11); const ro = 1.5 + 1.45 * k, a = azar(i + .37) * 6.283; pos[i * 3] = a; pos[i * 3 + 1] = ro; pos[i * 3 + 2] = (azar(i + .71) - .5) * .012;
    br[i] = (.35 + .65 * azar(Math.floor(k * 34) + 900)) * (Math.abs(k - .62) < .02 ? .05 : 1); }
  const gp = new T.BufferGeometry(); gp.setAttribute('position', new T.BufferAttribute(pos, 3)); gp.setAttribute('br', new T.BufferAttribute(br, 1));
  const up = { k: { value: 0 }, sol: { value: SOL }, t: { value: 0 }, a0: { value: 0 } };
  const polvo = new T.Points(gp, new T.ShaderMaterial({ uniforms: up, transparent: true, depthWrite: false, vertexShader: `
uniform float k,t,a0;uniform vec3 sol;attribute float br;varying float b;
void main(){float ro=position.y;float an=a0+(position.x-3.14159)*k+t*.9/pow(ro,1.5);vec3 q=vec3(cos(an)*ro,position.z*(1.+3.*(1.-k)),sin(an)*ro);
 float so=dot(q,sol);float sombra=(so<0.&&length(q-sol*so)<1.)?.06:1.;b=br*sombra;vec4 m=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(9./-m.z,1.4,5.);}`,
    fragmentShader: 'uniform float k;varying float b;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.9,.74)*(.6+b),b*smoothstep(.5,.1,d)*.8*smoothstep(.02,.2,k));}' }));
  polvo.frustumCulled = false; es.add(polvo);
  // Satélites de TV (órbita geoestacionaria: 6.6 radios)
  const sats = new T.Group(); const mS = new T.MeshBasicMaterial({ color: 0xdfeaff }), mP = new T.MeshBasicMaterial({ color: 0x2f6dff });
  for (let i = 0; i < 90; i++) { const s = new T.Group(); s.add(new T.Mesh(new T.BoxGeometry(.035, .035, .05), mS)); const p = new T.Mesh(new T.BoxGeometry(.17, .004, .042), mP); s.add(p);
    const a = i / 90 * 6.283 + azar(i) * .02; s.position.set(Math.cos(a) * 6.62, 0, Math.sin(a) * 6.62); s.rotation.y = -a + 1.2; s.rotation.x = .5; sats.add(s); }
  const an = []; for (let i = 0; i <= 200; i++) an.push(new T.Vector3(Math.cos(i / 200 * 6.2832) * 6.62, 0, Math.sin(i / 200 * 6.2832) * 6.62));
  sats.add(new T.Line(new T.BufferGeometry().setFromPoints(an), new T.LineBasicMaterial({ color: 0x38e1ff, transparent: true, opacity: .55 })));
  es.add(sats);
  // Estrellas
  const S = 2600, sp = new Float32Array(S * 3), sc = new Float32Array(S * 3);
  for (let i = 0; i < S; i++) { const z = azar(i + .15) * 2 - 1, a = azar(i + .25) * 6.283, s = Math.sqrt(1 - z * z); sp.set([Math.cos(a) * s * 150, z * 150, Math.sin(a) * s * 150], i * 3); const b = .2 + .8 * Math.pow(azar(i + .35), 4); sc.set([b, b, b * 1.1], i * 3); }
  const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.BufferAttribute(sp, 3)); ge.setAttribute('color', new T.BufferAttribute(sc, 3));
  es.add(new T.Points(ge, new T.PointsMaterial({ size: 2.6, sizeAttenuation: false, vertexColors: true })));
  espacio = { es, cam, tierra, aire, luna, ul, ut, rocas, datos, polvo, up, sats };
}
function preparar() { hacerCosta(); hacerEspacio(); }

// ------------------------------------------------------------ guion visual
const K = window.__TIEMPOS = { n1: 2.75, n2: 6.72, n3: 11.36, suelo: 14.9, n4: 18.12, rompe: 21.9, anillos: 24.0, final: 25.45, atras: 27.75, fin: 29.0 };
const NIVEL = [[K.n1, 2, 119400, 'TIDES 8× STRONGER'], [K.n2, 5, 47800, 'COASTS UNDERWATER'], [K.n3, 10, 23900, 'QUAKES + LAVA'], [K.n4, 21, 11400, 'POINT OF NO RETURN']];
const escalaLuna = (t) => { // cuántas veces más cerca, con llegada rápida a cada nivel
  if (t < K.n1 - .35) return 10 + 5 * Math.pow(t / 2.4, 1.6);
  if (t < K.n1) return mez(15, 1, suave(K.n1 - .35, K.n1, t));
  let v = 1; for (const [a, x] of NIVEL) if (t >= a) v = mez(v, x, 1 - Math.pow(1 - cl((t - a) / .9), 3));
  return v * (1 + .012 * (t % 5)); };

function orion(x, y, e, pose, mood, t, giro) {
  PERS3D.dibujar(g, { id: 1, accent: '#ff8a3d', secondary: '#14213d', skin: '#c98e66', hair: '#1d140f', hair2: '#3b2a1e', lips: '#8a4b3a', iris: '#4a3020' }, x, y, e, { pose, mood, t, yaw: giro, sombra: true });
}
function azotea(t, tono) { // techo donde está Orion, en primer plano
  g.save(); const y = 1650;
  const gr = g.createLinearGradient(0, y, 0, H); gr.addColorStop(0, tono ? '#3a1a14' : '#232c42'); gr.addColorStop(.12, tono ? '#1c0e0d' : '#111727'); gr.addColorStop(1, '#05070d');
  g.fillStyle = gr; g.fillRect(-60, y, W + 120, H - y + 60);
  g.fillStyle = tono ? '#7a3a22' : '#4a5a80'; g.fillRect(-60, y, W + 120, 6);
  g.fillStyle = tono ? '#1d0f0e' : '#141b2c'; g.fillRect(760, y - 120, 190, 122); g.fillStyle = tono ? '#5a2a1a' : '#33415f'; g.fillRect(760, y - 120, 190, 6);
  g.fillStyle = '#0a0e18'; for (let i = 0; i < 5; i++) g.fillRect(780, y - 98 + i * 18, 150, 8);
  g.strokeStyle = '#0d1220'; g.lineWidth = 9; g.beginPath(); g.moveTo(1000, y); g.lineTo(1000, y - 330); g.stroke();
  g.fillStyle = Math.sin(t * 9) > 0 ? '#ff3b3b' : '#5a1010'; g.beginPath(); g.arc(1000, y - 334, 10, 0, 7); g.fill(); g.restore();
}
function lava(t, k) { // chorros de lava sobre las dos montañas
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const [x0, y0, f] of [[850, 868, 1.2], [235, 945, .85]]) {
    const b = g.createRadialGradient(x0, y0, 0, x0, y0, 330 * f); b.addColorStop(0, `rgba(255,120,30,${.75 * k})`); b.addColorStop(1, 'rgba(255,60,0,0)'); g.fillStyle = b; g.fillRect(x0 - 400, y0 - 400, 800, 800);
    for (let i = 0; i < 170; i++) { const v = 1.5 + azar(i + 3) * .5, e = ((t * .8 + azar(i) * 2) % 1.5), vx = (azar(i + 9) - .5) * 330 * f, vy = -(420 + 420 * azar(i + 5)) * f;
      const x = x0 + vx * e, y = y0 + vy * e + 420 * e * e * v / 1.5, a = cl(1.3 - e) * k; g.strokeStyle = `rgba(255,${120 + 100 * azar(i + 2) - 60 * e},40,${a})`; g.lineWidth = (2.5 + 5 * azar(i + 7)) * f;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x - vx * .035, y - (vy + 840 * e * v / 1.5) * .035); g.stroke(); } }
  g.restore();
}

function dibujarCosta(t) {
  const u = costa.u, abre = t < K.n1, fin = t >= K.final;
  const es = fin ? 10 : escalaLuna(t);
  const r = 45 * es; u.t.value = t; u.r.value = r;
  u.c.value.set(540 + 40 * Math.sin(t * .4), mez(640, 700, cl((es - 2) / 8)));
  const fuego = t >= K.suelo && t < K.n4 ? suave(K.suelo, K.suelo + .7, t) : fin ? .12 : 0;
  const sube = abre ? 1265 : t < K.n2 ? 1290 - 150 * suave(4.1, 5.3, t) : mez(1140, 990, suave(K.n2 + .7, K.n3 - .7, t));
  u.agua.value = fin ? 1060 : sube; u.ola.value = abre ? 1.4 : t < K.n2 ? 1.2 + 1.5 * suave(4.1, 4.9, t) : fin ? .8 : 2.5; u.fuego.value = fuego;
  const at = suave(K.atras, K.atras + .7, t);           // rebobinado: los anillos vuelven a ser Luna
  u.anillo.value = fin ? 1 - at : 0; u.luz.value = fin ? at : cl(.45 + es * .1);
  if (fin && at > .5) { u.anillo.value = 0; u.r.value = 450 * suave(.5, 1, at); u.agua.value = mez(1060, 1265, at); u.fuego.value *= 1 - at; u.c.value.set(540, 700); }
  R.render(costa.es, costa.cam);
  const nivel = NIVEL.filter(n => t >= n[0]).length, golpe = NIVEL.reduce((a, n) => t >= n[0] ? Math.max(a, Math.exp(-(t - n[0]) * 4)) : a, 0);
  const s = (abre ? 5 + 9 * t / 2.4 : 16 * golpe + (fuego > 0 ? 9 : 0) + (nivel === 2 ? 4 : 0) + (nivel === 1 ? 6 * suave(4.1, 4.7, t) : 0)) * (fin ? .1 : 1);
  g.save(); g.translate(W / 2 + s * Math.sin(t * 61), H / 2 + s * Math.cos(t * 53));
  const z = 1.03 + (abre ? .05 * t / 2.4 : fin ? .02 + .03 * (t - K.final) / 3 : .05 * golpe); g.scale(z, z); g.translate(-W / 2, -H / 2);
  g.drawImage(R.domElement, 0, 0); if (fuego > .2 && !fin) lava(t, fuego);
  azotea(t, fuego > .3 && !fin);
  const pose = fin ? (at > .3 ? 'face' : 'up') : abre ? 'face' : nivel < 2 ? 'up' : 'face';
  const mood = fin ? (at > .3 ? 'crash' : 'win') : nivel === 1 && !abre ? 'neutral' : 'crash';
  orion(330, 1662, 1.42, pose, mood, t, nivel === 1 ? .35 : .15);
  g.restore();
}
// Coloca un punto del mundo en un píxel exacto del cuadro, sin deformar la perspectiva.
function encuadrar(cam, punto, x, y, mira, giro = 0) {
  cam.clearViewOffset(); cam.lookAt(mira); cam.rotateZ(giro); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const q = new T.Vector3().copy(punto).project(cam);
  cam.setViewOffset(W, H, (q.x + 1) / 2 * W - x, (1 - q.y) / 2 * H - y, W, H);
}
const m4 = new T.Matrix4(), qt = new T.Quaternion(), eu = new T.Euler(), v3 = new T.Vector3(), v4 = new T.Vector3();
function dibujarEspacio(t) {
  const E = espacio, { cam } = E; E.ut.t.value = t; E.tierra.rotation.y = 3.5 + t * .05; E.aire.rotation.copy(E.tierra.rotation);
  E.sats.visible = t < K.suelo; E.luna.scale.set(1, 1, 1); E.ul.k.value = 0; E.rocas.visible = false; E.polvo.visible = false; E.luna.visible = true; E.ut.herida.value = 0;
  let temblor = 0;
  if (t < K.suelo) { // Luna entrando por dentro del anillo de satélites
    const k = 1 - Math.pow(1 - cl((t - K.n3) / 1.1), 3), a = 1.75 - .03 * (t - K.n3), d = mez(7.5, 6.03, k);
    E.luna.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); E.luna.rotation.y = -a + 3.0;
    cam.up.set(0, 1, 0); const az = a + .105, D = mez(8.9, 8.35, k); cam.position.set(Math.cos(az) * D, .42, Math.sin(az) * D); cam.fov = 40;
    encuadrar(cam, E.luna.position, mez(120, 390, k), mez(980, 800, k), v4.copy(E.luna.position).multiplyScalar(.82), .95);
  } else {
    const a0 = .95, d = mez(3.85, 2.87, 1 - Math.pow(1 - cl((t - K.n4) / 1.1), 3)), u = E.ul.k;
    const rompe = K.rompe - .25, j = cl((t - rompe) / (K.final - rompe)), carga = suave(K.n4 + .7, rompe, t);
    E.luna.position.set(Math.cos(a0) * d, 0, Math.sin(a0) * d); E.luna.rotation.y = -a0 + .2 + .1 * t;
    u.value = carga; E.ut.herida.value = .9 * suave(K.n4, K.n4 + 1, t) * (1 - suave(K.anillos, K.final, t));
    const est = 1 + .28 * carga; E.luna.rotation.set(0, -a0, 0); E.luna.scale.set(est, 1 - .07 * carga, 1 - .07 * carga);
    temblor = t < rompe ? .012 * carga : .03 * Math.exp(-(t - rompe) * 3);
    if (t >= rompe) {
      E.luna.visible = false; E.rocas.visible = E.polvo.visible = true; const e = t - rompe, expl = 1 - Math.exp(-e * 2.6), abre = suave(.25, 1, j);
      E.rocas.material.emissiveIntensity = 1.0 * Math.exp(-e * 1.7);
      E.datos.forEach((o, i) => { const an = a0 + o.vel * Math.PI * abre + .16 * e * abre, ro = mez(2.87, o.ro, abre);
        const f = .273 * (1 + 1.9 * expl) * (1 - abre); v3.set(Math.cos(an) * ro + o.x * f, o.y * f + o.h * .02, Math.sin(an) * ro + o.z * f);
        eu.set(o.g + e * 2 * o.vel, o.g * 2 + e, 0); qt.setFromEuler(eu); const s = o.tam * mez(1.55, .75, abre) * (.7 + .3 * expl); m4.compose(v3, qt, v4.set(s, s, s)); E.rocas.setMatrixAt(i, m4); });
      E.rocas.instanceMatrix.needsUpdate = true; E.up.k.value = abre; E.up.t.value = e * .4; E.up.a0.value = a0;
    }
    const v = suave(rompe + .3, K.final, t);              // de plano cercano a vista general con anillos
    const az = a0 + mez(.2, 1.1, v), D = mez(4.5, 10.2, v), alto = mez(.12, 3.6, v);
    cam.position.set(Math.cos(az) * D, alto, Math.sin(az) * D); cam.fov = 40;
    cam.up.set(Math.cos(a0) * (1 - v) + .28 * v, mez(.05, 1, v), Math.sin(a0) * (1 - v));
    v3.set(Math.cos(a0) * 2.87, 0, Math.sin(a0) * 2.87).multiplyScalar(1 - v);
    encuadrar(cam, v3, 540, mez(790, 830, v), v4.set(Math.cos(a0), 0, Math.sin(a0)).multiplyScalar(2.1 * (1 - v)));
  }
  cam.position.x += temblor * Math.sin(t * 71) * 3; cam.position.y += temblor * Math.cos(t * 63) * 3;
  cam.updateMatrixWorld(); R.render(E.es, cam); g.drawImage(R.domElement, 0, 0);
  const e = t - (K.rompe - .25);
  if (e > -.03 && e < 1.1 && t > K.suelo) { v3.set(Math.cos(.95) * 2.87, 0, Math.sin(.95) * 2.87).project(cam); const x = (v3.x + 1) / 2 * W, y = (1 - v3.y) / 2 * H, f = Math.exp(-Math.max(e, 0) * 4.2);
    g.save(); g.globalCompositeOperation = 'lighter'; const b = g.createRadialGradient(x, y, 0, x, y, 1500); b.addColorStop(0, `rgba(255,240,215,${f})`); b.addColorStop(.25, `rgba(255,150,60,${.8 * f})`); b.addColorStop(1, `rgba(255,60,0,0)`); g.fillStyle = b; g.fillRect(0, 0, W, H);
    g.strokeStyle = `rgba(255,210,160,${f * .9})`; g.lineWidth = 46 * f + 3; g.beginPath(); g.arc(x, y, 1500 * (1 - Math.exp(-Math.max(e, 0) * 2.4)) + 1, 0, 7); g.stroke(); g.restore(); }
}
function texto(s, x, y, tam, color, peso = 900, al = 'center') { g.font = `${peso} ${tam}px Mont`; g.textAlign = al; g.lineJoin = 'round'; g.lineWidth = tam * .2; g.strokeStyle = 'rgba(4,6,14,.92)'; g.strokeText(s, x, y); g.fillStyle = color; g.fillText(s, x, y); }
function marcador(t) {
  if (t < K.n1 || t > K.rompe - .25) return;
  const n = NIVEL.filter(q => t >= q[0]).length, [a, x, mi, nota] = NIVEL[n - 1], e = t - a, antes = n > 1 ? NIVEL[n - 2][2] : 238900;
  const color = ['#38e1ff', '#ffd23f', '#ff8a3d', '#ff3b3b'][n - 1], pop = 1 + .55 * Math.exp(-e * 9);
  g.save(); g.translate(W / 2, 262); g.scale(pop, pop); texto(`${x}× CLOSER`, 0, 36, 112, color); g.restore();
  texto(Math.round(mez(antes, mi, 1 - Math.pow(1 - cl(e / .9), 3))).toLocaleString('en-US') + ' MILES AWAY', W / 2, 366, 44, '#fff', 800);
  for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(4,6,14,.8)'; g.beginPath(); g.roundRect(248 + i * 148, 392, 140, 26, 13); g.fill(); g.fillStyle = i < n - 1 ? color : i === n - 1 ? color : 'rgba(255,255,255,.16)'; const w = i === n - 1 ? 132 * cl(e / .5) : 132; if (w > 4) { g.beginPath(); g.roundRect(252 + i * 148, 396, w, 18, 9); g.fill(); } }
  if (e > 1.0) { const q = 1 - Math.pow(1 - cl((e - 1) / .25), 3); g.globalAlpha = q; texto(nota, W / 2, 478 + 20 * (1 - q), 46, color, 900); g.globalAlpha = 1; }
}
function subtitulos(t) {
  const b = (window.__SUBS || []).find(b => t >= b.a && t < b.b); if (!b) return;
  g.font = '900 76px Mont'; const esp = 22, lineas = [[]]; let an = 0;
  for (const p of b.p) { const w = g.measureText(p.w).width; if (an + w > 860) { lineas.push([]); an = 0; } lineas[lineas.length - 1].push({ ...p, an: w }); an += w + esp; }
  lineas.forEach((l, i) => { let x = W / 2 - (l.reduce((s, p) => s + p.an, 0) + esp * (l.length - 1)) / 2; for (const p of l) { texto(p.w, x, 1235 + i * 92, 76, t >= p.a && t < p.f ? '#38e1ff' : '#fff', 900, 'left'); x += p.an + esp; } });
}
window.__cuadro = (t) => {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  if ((t >= K.n3 && t < K.suelo) || (t >= K.n4 && t < K.final)) dibujarEspacio(t); else dibujarCosta(t);
  for (const c of [K.suelo, K.final]) { const e = t - c; if (e >= 0 && e < .16) { g.fillStyle = `rgba(255,255,255,${.5 * (1 - e / .16)})`; g.fillRect(0, 0, W, H); } }
  marcador(t); subtitulos(t);
};
})();
