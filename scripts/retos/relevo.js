// Reto por niveles "What if Jupiter replaced the Moon?": Marte, Neptuno, Saturno, Júpiter y el Sol en el sitio de la Luna.
// Todo depende solo de t (segundos): __cuadro(t) dibuja un cuadro completo en #stage.
// En la costa los mundos van a escala entre sí (la Luna mide 22 px de radio): Marte 1,95 veces, Neptuno 14, Saturno 35 y Júpiter 41.
(() => {
const T = THREE, W = 1080, H = 1920;
const stage = document.getElementById('stage'), g = stage.getContext('2d');
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suave = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mez = (a, b, k) => a + (b - a) * k;
const frena = (x) => 1 - Math.pow(1 - cl(x), 3);
const azar = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

const K = window.__TIEMPOS = { huevo: 2.72, n1: 6.66, n2: 10.66, n3: 13.94, lejos: 15.06, n4: 17.7, orbita: 18.66, n5: 21.54, dentro: 23.36, calma: 24.84, vuelve: 27.3, fin: 28.65 };
const NIVEL = [[K.n1, 'MARS', 'TIDES 9×', '#ff8a5a'], [K.n2, 'NEPTUNE', 'TIDES 1,400×', '#5ab0ff'], [K.n3, 'SATURN', 'TIDES 7,700×', '#ffe09a'],
  [K.n4, 'JUPITER', 'TIDES 26,000×', '#ffa45a'], [K.n5, 'THE SUN', 'DOES NOT FIT', '#ffe23f']];

const R = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
R.setPixelRatio(1); R.setSize(W, H, false); R.outputColorSpace = T.LinearSRGBColorSpace;
const tex = {}, carga = new T.TextureLoader(), cam = new T.Camera();
let U, es;
window.__listo = Promise.all(['tierra', 'nubes', 'luna'].map((n) => carga.loadAsync(`texturas/${n}.jpg`).then((x) => { x.wrapS = T.RepeatWrapping; x.anisotropy = 4; x.minFilter = T.LinearFilter; x.generateMipmaps = false; tex[n] = x; })))
  .then(() => document.fonts.load('800 60px Mont')).then(preparar);
function preparar() {
  const v = (x) => ({ value: x });
  U = { t: v(0), modo: v(0), c: v(new T.Vector2()), r: v(1), tipo: v(0), c2: v(new T.Vector2()), r2: v(0), tipo2: v(0), giro: v(0), agua: v(1300), muro: v(0), ola: v(1), fuego: v(0), tc: v(new T.Vector2()), tr: v(0), est: v(0), herida: v(0), tgiro: v(0), detras: v(0), sr: v(0), dia: v(tex.tierra), nubes: v(tex.nubes), lun: v(tex.luna), inc: v(.3) };
  es = new T.Scene(); es.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: U, depthTest: false, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `precision highp float;
uniform float t,r,r2,giro,agua,muro,ola,fuego,tr,est,herida,tgiro,detras,sr,inc;uniform int modo,tipo,tipo2;uniform vec2 c,c2,tc;uniform sampler2D dia,nubes,lun;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n2(p);p=mat2(.8,.6,-.6,.8)*p*2.03+vec2(7.1,3.7);a*=.5;}return s;}
float grieta(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 o=vec3(x,y,z);vec3 k=i+o+50.;vec3 q=o+vec3(h3(k),h3(k+7.),h3(k+13.))-f;float d=dot(q,q);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
vec3 jup(float lon,float lat){
 vec2 m=vec2(lon-.55,lat+.36);float dm=length(m/vec2(.40,.20));float ce=smoothstep(1.9,.8,dm);
 float a=(1.-smoothstep(0.,1.6,dm))*5.;vec2 mg=vec2(cos(a)*m.x-sin(a)*m.y*2.,sin(a)*m.x*.5+cos(a)*m.y);
 float w=fbm(vec2(lon*4.+t*.05,lat*13.));float w2=fbm(vec2(lon*9.+w*2.5-t*.08,lat*30.+w*3.));
 float L=lat+.055*(w-.47)+.03*(w2-.47);L+=.10*ce*sign(m.y)*(1.-smoothstep(0.,1.4,dm));
 float b=.5+.5*sin(L*17.+.7);float b2=.5+.5*sin(L*41.+2.);float hi=n2(vec2(lon*3.+w2*3.,L*95.));
 vec3 k=mix(vec3(.62,.34,.19),vec3(.97,.90,.78),smoothstep(.25,.75,b+.35*(w2-.47)));
 k=mix(k,vec3(.88,.60,.36),b2*.42);k*=.80+.36*hi;k=mix(k,vec3(1.,.97,.9),smoothstep(.62,.78,w2)*.55);k=mix(k,vec3(.50,.50,.56),smoothstep(.95,1.35,abs(lat))*.6);
 float re=fbm(mg*vec2(9.,16.)+3.);k=mix(k,vec3(1.,.93,.82),smoothstep(1.35,1.08,dm)*.7);return mix(k,mix(vec3(.66,.17,.08),vec3(.95,.50,.30),re),smoothstep(1.06,.92,dm));}
vec3 piel(int ti,vec3 n,float g){float lon=atan(n.x,n.z)+g,lat=asin(clamp(n.y,-1.,1.));
 if(ti==0)return pow(texture2D(lun,vec2(.5+(lon-g)/6.28318+.02*g,.5+lat/3.14159)).rgb,vec3(1.1))*1.45;
 if(ti==1){vec3 q=vec3(n.x*cos(g)+n.z*sin(g),n.y,n.z*cos(g)-n.x*sin(g));float f=fbm(q.xy*2.6+q.z*2.),f2=fbm(q.yx*7.+q.z*5.);vec3 k=mix(vec3(.58,.24,.12),vec3(.95,.52,.28),f2);k=mix(k,vec3(.30,.13,.10),smoothstep(.5,.66,f)*.75);return mix(k,vec3(1.,.96,.92),smoothstep(1.16,1.24,abs(lat)+.1*f2));}
 if(ti==2){float w=fbm(vec2(lon*2.+t*.05,lat*9.)),b=.5+.5*sin(lat*9.+w*2.);vec3 k=mix(vec3(.10,.26,.78),vec3(.30,.62,1.),b*.7+.3*w);float w2=fbm(vec2(lon*3.-t*.04,lat*38.));k=mix(k,vec3(.95,.98,1.),smoothstep(.60,.74,w2)*.6);vec2 m=vec2(lon-.3,lat+.32)/vec2(.34,.15);return mix(k,vec3(.05,.13,.45),smoothstep(1.1,.6,length(m))*.8);}
 if(ti==3){float w=fbm(vec2(lon*3.+t*.04,lat*16.)),b=.5+.5*sin(lat*22.+w*1.2),b2=n2(vec2(lon*.6,lat*60.));vec3 k=mix(vec3(.80,.63,.38),vec3(1.,.90,.66),b);k*=.88+.2*b2;return mix(k,vec3(.72,.70,.60),smoothstep(.9,1.35,abs(lat))*.6);}
 return jup(lon,lat);}
vec3 estrellas(vec2 p){vec3 a=vec3(.012,.016,.045);a+=vec3(.10,.06,.20)*smoothstep(.42,.85,fbm(p*.0016+4.))+vec3(.02,.10,.14)*smoothstep(.45,.85,fbm(p*.0021+11.));vec2 i=floor(p/9.);float s=h2(i);a+=step(.992,s)*(.35+.9*h2(i+3.))*smoothstep(3.5,.6,length(fract(p/9.)*9.-4.5));return a;}
float banda(float R){float k=(R-1.24)/(2.27-1.24);if(k<0.||k>1.)return 0.;float b=.45+.55*n2(vec2(k*46.,1.));b*=.72+.5*n2(vec2(k*150.,5.));b*=smoothstep(0.,.18,k)*smoothstep(1.,.97,k);return b*(1.-.93*smoothstep(.040,.030,abs(k-.70)));}
// mundo con luz del Sol, atmósfera y, si es Saturno, anillos delante y detrás
vec3 mundo(vec3 a,vec2 p,vec2 c,float r,int ti,float g,float alfa){
 vec2 q=(p-c)/r;q.y=-q.y;float d=length(q);vec3 S=normalize(vec3(-.5,.42,.78));
 vec3 at=ti==1?vec3(1.,.5,.3):ti==2?vec3(.3,.6,1.):ti==0?vec3(.55,.62,.78):vec3(1.,.75,.48);if(r>1.){a+=at*alfa*(ti==0?.30:.42)*exp(-max(d-1.,0.)*(ti==0?1.6:6.));}
 float ca=cos(.28),sa=sin(.28);vec2 k=mat2(ca,-sa,sa,ca)*q;vec2 e=vec2(k.x,k.y/inc);float Ra=length(e);
 float an=ti==3?banda(Ra):0.;float so=1.-.8*step(0.,k.x*.55+.0)*step(abs(k.x*.42+k.y/inc*.9-.1),.95)*step(0.,k.y)*step(.9,Ra);vec3 ac=mix(vec3(.82,.68,.48),vec3(1.,.94,.78),n2(vec2(Ra*30.,2.)))*so;
 if(an>0.&&k.y>0.)a=mix(a,ac*(.45+an),clamp(an*1.25,0.,.95)*alfa);
 if(d<1.){float z=sqrt(1.-d*d);vec3 n=vec3(ti==3?k:mat2(.985,-.17,.17,.985)*q,z);vec3 col=piel(ti,n,g);float l=clamp(dot(vec3(q,z),S),0.,1.);col*=.09+1.15*pow(l,.8);col+=at*pow(1.-z,3.)*.5*l*(ti==0?.2:1.);
  if(ti==3){float y=k.y/inc;float sm=banda(length(vec2(k.x,(k.y+.16)/inc)));col*=1.-.55*sm*step(k.y+.16,.0);}
  a=mix(a,col,smoothstep(1.,1.-2.5/r,d)*alfa);}
 if(an>0.&&k.y<=0.)a=mix(a,ac*(.45+an),clamp(an*1.25,0.,.95)*alfa);return a;}
vec3 tierra(vec3 a,vec2 p){vec2 q=(p-tc)/tr;q.y=-q.y;q.x/=1.+est;q.y*=1.+est*.35;q.x+=est*.10*(q.x*q.x);float d=length(q);a+=vec3(.25,.55,1.)*.55*exp(-max(d-1.,0.)*9.)*(1.-herida*.5);
 if(d<1.){float z=sqrt(1.-d*d);vec3 n=vec3(q,z);vec2 u=vec2(.5+atan(n.x,n.z)/6.28318+tgiro,.5+asin(clamp(n.y,-1.,1.))/3.14159);vec3 k=pow(texture2D(dia,u).rgb,vec3(.92))*1.6;float nu=texture2D(nubes,u+vec2(t*.004,0.)).r;k=mix(k,vec3(1.1),nu*.8*(1.-.6*herida));float l=clamp(dot(n,normalize(vec3(-.5,.42,.78))),0.,1.);k*=.08+1.15*l;
  if(herida>0.){vec3 w=vec3(n.x*cos(tgiro*6.28)+n.z*sin(tgiro*6.28),n.y,n.z*cos(tgiro*6.28)-n.x*sin(tgiro*6.28));float gr=grieta(w*2.7+.3*n2(w.xy*4.)),g3=grieta(w*6.);k=mix(k,k*vec3(1.1,.55,.4),herida*.6);k+=herida*(vec3(2.4,1.0,.25)*smoothstep(.09,0.,gr)+vec3(1.3,.3,.05)*smoothstep(.28,0.,gr)*.7+vec3(1.4,.5,.1)*smoothstep(.07,0.,g3)*.6);}
  k+=vec3(.3,.6,1.)*pow(1.-z,3.)*(.3+l);a=mix(a,k,smoothstep(1.,1.-2.5/tr,d));}return a;}
// --- costa
float edif(float x,float cap,out float id,out float lx){float an=cap<.5?66.:92.;float k=floor((x+cap*37.)/an);id=k+cap*91.;lx=fract((x+cap*37.)/an)*an;float h=h1_(id);float ce=exp(-pow((x-330.)/330.,2.));float al=(cap<.5?70.:40.)+h*h*(cap<.5?330.:210.)*ce+h*30.;if(lx<4.||lx>an-4.)return 20.;if(h>.72&&abs(lx-an*.5)<3.)al+=40.;return al*step(x,800.);}
vec3 cielo(vec2 p){float v=clamp(p.y/1320.,0.,1.);vec3 a=mix(vec3(.02,.03,.12),vec3(.18,.20,.48),pow(v,1.3));a=mix(a,vec3(.98,.52,.42),smoothstep(.62,1.,v)*.75);a=mix(a,mix(vec3(.10,.02,.05),vec3(.95,.34,.10),pow(v,1.6)),fuego*.8);
 vec2 i=floor(p/9.);a+=step(.994,h2(i))*(.6+.4*sin(t*3.+h2(i)*900.))*(1.-v)*smoothstep(3.5,.6,length(fract(p/9.)*9.-4.5));
 a=mundo(a,p,c,r,tipo,giro,1.);if(r2>1.)a=mundo(a,p,c2,r2,tipo2,giro,1.);
 a=mix(a,mix(vec3(.98,.60,.50),vec3(1.,.42,.14),fuego),smoothstep(900.,1330.,p.y)*.45);
 float nu=fbm(vec2(p.x*.0026+t*.03,p.y*.012));a=mix(a,mix(vec3(1.,.74,.66),vec3(.35,.10,.06),fuego),smoothstep(.52,.80,nu)*.55*smoothstep(820.,1230.,p.y));return a;}
vec3 mar(vec2 p,float li,float k,vec3 tono){float per=1.+k*.018;float w1=fbm(vec2(p.x*.010/per*2.+t*.35,k*.10/per+t*1.1)),w2=fbm(vec2(p.x*.03/per*2.-t*.5,k*.24/per-t*.9));float on=(w1-.47)*2.+(w2-.47);
 vec2 q=vec2(p.x+on*(16.+k*.10),li-k*.85-on*(10.+k*.32));q.y=clamp(q.y,20.,1290.);vec3 a=mix(tono*(.7+.7*w1),cielo(q),.42);a+=mix(vec3(.8,.85,1.),vec3(1.,.5,.2),fuego)*.55*pow(clamp(on*.8+.1,0.,1.),3.);a+=vec3(.75,.85,.9)*smoothstep(.60,.78,fbm(vec2(p.x*.02/per,k*.09/per-t*1.3)))*.35*smoothstep(1.,2.5,ola);return a;}
void main(){vec2 p=vec2(gl_FragCoord.x,1920.-gl_FragCoord.y);vec3 a;
 if(modo==0){
  a=cielo(p);
  if(muro>0.){ // pared de agua al fondo: sube hacia el planeta
   float x=(p.x-560.)/760.;float cr=1320.-muro*(.55+.45*exp(-x*x*2.2))+22.*sin(p.x*.012+t*1.6)+46.*(fbm(vec2(p.x*.007+t*.3,t*.4))-.5);
   if(p.y>cr){float k=p.y-cr;float f=fbm(vec2(p.x*.011+.25*sin(k*.01),k*.0042+t*.55)),f2=fbm(vec2(p.x*.035,k*.011+t*1.1));vec3 w=mix(vec3(.02,.14,.26),vec3(.10,.46,.58),f*.9+.25*exp(-k*.004));w=mix(w,vec3(.25,.10,.10),fuego*.5);w+=vec3(.25,.55,.60)*pow(f2,3.)*1.1;w=mix(w,vec3(.95,.98,1.),smoothstep(95.,0.,k-60.*f2)*.95);w=mix(w,vec3(.92,.96,1.),smoothstep(.60,.74,f2)*.5*exp(-k*.003));a=w;a=mix(a,mix(vec3(.85,.66,.66),vec3(.9,.4,.2),fuego),smoothstep(1100.,1330.,p.y)*.35);}}
  for(int i=0;i<2;i++){float id,lx,cap=float(i),h=edif(p.x,cap,id,lx),y=1320.-h;if(p.y>y&&p.x<800.){vec3 b=mix(vec3(.26,.20,.38),vec3(.08,.07,.18),cap);b=mix(b,vec3(.20,.06,.05),fuego*.6);b*=1.+.9*smoothstep(24.,0.,lx);vec2 w=vec2(lx,p.y-y-12.),ce=floor(w/vec2(13.,18.)),fr=fract(w/vec2(13.,18.));b+=step(.45,h2(ce+id*3.1))*step(.28,fr.x)*step(fr.x,.74)*step(.25,fr.y)*step(fr.y,.72)*step(0.,w.y)*mix(vec3(1.,.72,.34),vec3(.65,.85,1.),step(.85,h2(ce+id)))*(.9-.4*fuego)*step(p.y,agua+20.);a=b;}}
  float li=agua+ola*(9.*sin(p.x*.011+t*1.9)+5.*sin(p.x*.023-t*2.5)+(fbm(vec2(p.x*.012+t*.8,t*.5))-.5)*24.);if(p.y>li){float k=p.y-li;a=mar(p,li,k,mix(vec3(.05,.24,.40),vec3(.26,.08,.05),fuego));a=mix(a,vec3(.95,.98,1.),smoothstep(10.+9.*ola,0.,k)*(.45+.5*n2(vec2(p.x*.06,t*3.)))*.8);}
 }else{
  a=estrellas(p);
  if(modo==2&&detras>.5)a=tierra(a,p);
  if(r>0.&&modo!=3)a=mundo(a,p,c,r,tipo,giro,1.);
  if(modo==3&&r>1.)a=mundo(a,p,c,r,0,0.,1.);
  if(tr>0.&&detras<.5)a=tierra(a,p);
  if(sr>0.){vec2 q=(p-c)/sr;float d=length(q);float an=atan(q.y,q.x);float bo=1.+.018*(fbm(vec2(an*9.,t*.9))-.5)*min(1.,900./sr);
   a+=vec3(1.4,.70,.20)*exp(-max(d-bo,0.)*5.)*.9;if(d<bo){vec2 u=(p-c)*.010+vec2(t*.25,-t*.18);float f=fbm(u),f2=fbm(u*2.3+f*3.+t*.3);float cel=grieta(vec3(u*1.2+.5*f,t*.35));vec3 s=mix(vec3(1.,.38,.05),vec3(1.,.80,.25),smoothstep(.25,.75,f2));s=mix(s,vec3(1.,.97,.75),smoothstep(.55,.8,f2)*.9);s*=.78+.35*smoothstep(0.,.35,cel);s*=.85+.45*sqrt(max(0.,1.-d*d));
    if(detras>.2&&tr>0.){float dt=length(p-tc)/tr;s=mix(s,vec3(1.,.9,.6),.0);}
    a=mix(a,s,smoothstep(0.,.02,bo-d));}
   if(tr>0.&&herida>.6){vec3 b=tierra(vec3(0.),p);float d2=length(p-tc)/tr;a=mix(a,b*vec3(1.2,.8,.6),smoothstep(1.02,.97,d2)*.95);a+=vec3(1.,.9,.5)*exp(-abs(d2-1.03)*16.)*.8;}}
 }
 vec2 vv=p/vec2(1080.,1920.)-.5;a*=1.-.5*dot(vv,vv);a=a/(1.+.18*a);a=pow(clamp(a,0.,1.),vec3(.84));gl_FragColor=vec4(a+(h2(p+t)-.5)*.016,1.);}`.replace('float edif(', 'float h1_(float n){return fract(sin(n*1.7*127.1+381.)*43758.5453);}\nfloat edif(') })));
}
function pinta(t, o) { const d = { modo: 0, r: 0, tipo: 0, r2: 0, tipo2: 0, giro: 0, agua: 1300, muro: 0, ola: 1, fuego: 0, tr: 0, est: 0, herida: 0, tgiro: 0, detras: 0, sr: 0, inc: .3, c: [540, 700], c2: [0, 0], tc: [0, 0], ...o }; U.t.value = t; for (const k in d) if (Array.isArray(d[k])) U[k].value.set(...d[k]); else U[k].value = d[k]; R.render(es, cam); g.drawImage(R.domElement, 0, 0); }

// ------------------------------------------------------------ dibujo 2D
function orion(x, y, e, rot, pose, mood, t, giro) { g.save(); g.translate(x, y - 215 * e); g.rotate(rot); PERS3D.dibujar(g, { id: 1, accent: '#ff8a3d', secondary: '#14213d', skin: '#c98e66', hair: '#1d140f', hair2: '#3b2a1e', lips: '#8a4b3a', iris: '#4a3020' }, 0, 215 * e, e, { pose, mood, t, yaw: giro, sombra: false }); g.restore(); }
function mancha(x, y, r, col, a) { const b = g.createRadialGradient(x, y, 0, x, y, r); b.addColorStop(0, `rgba(${col},${a})`); b.addColorStop(.55, `rgba(${col},${a * .5})`); b.addColorStop(1, `rgba(${col},0)`); g.fillStyle = b; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
const roca2 = (pts, c1, c2, borde) => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); const b = g.createLinearGradient(0, 1500, 0, 1920); b.addColorStop(0, c1); b.addColorStop(1, c2); g.fillStyle = b; g.fill(); g.strokeStyle = borde; g.lineWidth = 7; g.stroke(); };
// Faro a media distancia sobre su peñón; lo tapa el agua que sube (se dibuja antes que la espuma).
function faro(t, agua, fue) {
  g.save(); g.beginPath(); g.rect(-60, -60, W + 120, agua + 60 + 8 * Math.sin(t * 2)); g.clip(); g.translate(880, 1385);
  g.fillStyle = fue ? '#2a1216' : '#2c2547'; g.beginPath(); g.moveTo(-190, 60); g.lineTo(-130, -60); g.lineTo(-70, -96); g.lineTo(80, -100); g.lineTo(150, -40); g.lineTo(210, 60); g.fill(); g.strokeStyle = '#0a0712'; g.lineWidth = 7; g.stroke();
  for (let k = 0; k < 5; k++) { const a = 56 - k * 6, b = a - 6, y = -96 - k * 62; g.fillStyle = k % 2 ? (fue ? '#8a2a1e' : '#e2453c') : (fue ? '#c49a8a' : '#f6f0ea'); g.beginPath(); g.moveTo(-a, y); g.lineTo(a, y); g.lineTo(b, y - 62); g.lineTo(-b, y - 62); g.closePath(); g.fill(); g.stroke(); }
  g.fillStyle = '#1a1830'; g.fillRect(-44, -420, 88, 14); g.fillStyle = '#ffe9a0'; g.fillRect(-24, -466, 48, 46); g.strokeRect(-24, -466, 48, 46); g.fillStyle = '#e2453c'; g.beginPath(); g.moveTo(-36, -466); g.lineTo(0, -512); g.lineTo(36, -466); g.closePath(); g.fill(); g.stroke();
  g.globalCompositeOperation = 'lighter'; const a = Math.sin(t * 1.1) * .5; for (const s of [0, Math.PI]) { g.save(); g.translate(0, -443); g.rotate(a * .35 + s); const b = g.createLinearGradient(0, 0, 900, 0); b.addColorStop(0, 'rgba(255,236,160,.6)'); b.addColorStop(1, 'rgba(255,236,160,0)'); g.fillStyle = b; g.beginPath(); g.moveTo(0, -8); g.lineTo(900, -90); g.lineTo(900, 90); g.lineTo(0, 8); g.fill(); g.restore(); } g.restore();
}
function barco(x, y, s, rot) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.strokeStyle = '#0a0712'; g.lineWidth = 6; g.lineJoin = 'round'; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(6, -20); g.lineTo(6, -165); g.lineTo(86, -28); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(-8, -28); g.lineTo(-8, -140); g.lineTo(-64, -28); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#e2453c'; g.beginPath(); g.moveTo(-90, -22); g.lineTo(100, -22); g.lineTo(66, 26); g.lineTo(-62, 26); g.closePath(); g.fill(); g.stroke(); g.restore(); }
// Peñón de primer término con Orion encima.
function frente(t, o) {
  const f = o.fue || 0; roca2([[-60, 1700], [40, 1660], [170, 1640], [330, 1652], [470, 1690], [560, 1760], [680, 1830], [820, 1980], [-60, 1980]], f ? '#5a2420' : '#3d3560', '#0c0a18', '#0a0712');
  g.fillStyle = f ? '#ff8a3a' : '#7a6aa8'; g.globalAlpha = .5; g.beginPath(); g.moveTo(40, 1664); g.lineTo(170, 1645); g.lineTo(330, 1657); g.lineTo(300, 1676); g.lineTo(160, 1668); g.fill(); g.globalAlpha = 1;
  if (f) { g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,140,40,.95)'; g.lineWidth = 9; g.shadowColor = '#ff6a1a'; g.shadowBlur = 24; g.beginPath(); g.moveTo(60, 1900); g.lineTo(130, 1800); g.lineTo(90, 1740); g.lineTo(190, 1690); g.moveTo(130, 1800); g.lineTo(300, 1770); g.lineTo(380, 1850); g.lineTo(560, 1840); g.stroke(); g.restore(); }
  orion(o.x || 235, 1662, o.e || 1.25, o.rot || 0, o.pose, o.mood, t, o.yaw == null ? .35 : o.yaw);
  for (let i = 0; i < 9; i++) { const x = 560 + i * 74, a = .12 * Math.sin(t * 2.4 + i) + (o.viento || 0); g.save(); g.translate(x, 1950); g.rotate(a + (i - 4) * .05); g.fillStyle = f ? '#2a0f0c' : i % 2 ? '#14302e' : '#1c4440'; g.beginPath(); g.moveTo(-16, 0); g.quadraticCurveTo(-10, -120, 8, -190 - 50 * azar(i)); g.quadraticCurveTo(18, -110, 18, 0); g.fill(); g.restore(); }
}
function rocio(t, y, n, v = 1) { g.save(); for (let i = 0; i < n; i++) { const q = (t * (.7 + .6 * azar(i)) * v + azar(i + 3)) % 1, x = W * azar(i + 9) + 120 * (q - .5), Y = y - 520 * q * (1 - q) * 4 * (.3 + .5 * azar(i + 5)); g.globalAlpha = .9 * (1 - q); g.fillStyle = '#eaf8ff'; g.beginPath(); g.arc(x, Y, 3 + 11 * azar(i + 7), 0, 7); g.fill(); } g.restore(); }
function brasas(t, n) { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const q = (t * (.35 + .4 * azar(i)) + azar(i + 3)) % 1; g.fillStyle = `rgba(255,${120 + 90 * azar(i)},40,${1 - q})`; g.beginPath(); g.arc(W * azar(i + 9) + 90 * Math.sin(t * 2 + i), 1900 - 1500 * q, 3 + 7 * azar(i + 7), 0, 7); g.fill(); } g.restore(); }
function texto(s, x, y, tam, color, peso = 900, al = 'center') { g.font = `${peso} ${tam}px Mont`; g.textAlign = al; g.lineJoin = 'round'; g.lineWidth = tam * .2; g.strokeStyle = 'rgba(4,6,14,.92)'; g.strokeText(s, x, y); g.fillStyle = color; g.fillText(s, x, y); }
function marcador(t) {
  if (t < K.n1 || t >= K.calma) return;
  const n = NIVEL.filter((q) => t >= q[0]).length, [a, nom, nota, color] = NIVEL[n - 1], e = t - a, pop = 1 + .5 * Math.exp(-e * 9);
  texto(`LEVEL ${n}`, W / 2, 168, 42, '#fff', 800); g.save(); g.translate(W / 2, 258); g.scale(pop, pop); texto(nom, 0, 34, 128, color); g.restore(); texto(nota, W / 2, 378, 62, '#fff', 900);
  // Medidor: los cinco mundos en fila, cada vez mayores; se encienden al llegar.
  const rs = [12, 21, 31, 39, 50], xs = [250, 346, 470, 634, 820]; g.fillStyle = 'rgba(4,6,14,.78)'; g.beginPath(); g.roundRect(190, 412, 700, 116, 58); g.fill(); NIVEL.forEach(([, , , c], i) => { const on = i < n, q = i === n - 1 ? 1 + .35 * Math.exp(-e * 6) + .05 * Math.sin(t * 8) : 1; g.globalAlpha = on ? 1 : .28; g.fillStyle = on ? c : '#7a86a0'; if (i === 2) { g.strokeStyle = g.fillStyle; g.lineWidth = 6; g.beginPath(); g.ellipse(xs[i], 470, 55 * q, 15 * q, -.3, 0, 7); g.stroke(); } g.beginPath(); g.arc(xs[i], 470, rs[i] * q, 0, 7); g.fill(); if (i === n - 1) { g.strokeStyle = '#fff'; g.lineWidth = 6; g.stroke(); } g.globalAlpha = 1; });
}
function subtitulos(t) {
  const b = (window.__SUBS || []).find((b) => t >= b.a && t < b.b); if (!b) return;
  g.font = '900 76px Mont'; const esp = 22, lineas = [[]]; let an = 0;
  for (const p of b.p) { const w = g.measureText(p.w).width; if (an && an + w > 860) { lineas.push([]); an = 0; } lineas[lineas.length - 1].push({ ...p, an: w }); an += w + esp; }
  lineas.forEach((l, i) => { let x = W / 2 - (l.reduce((s, p) => s + p.an, 0) + esp * (l.length - 1)) / 2; for (const p of l) { texto(p.w, x, 1420 + i * 92, 76, t >= p.a && t < p.f ? '#38e1ff' : '#fff', 900, 'left'); x += p.an + esp; } });
}
// Cámara 2D: acercamiento y temblor sobre todo el cuadro.
function camara(t, z, s, x, y, rot, dib) { g.save(); g.translate(W / 2 + s * Math.sin(t * 61) + x, H / 2 + s * Math.cos(t * 53) + y); g.rotate(rot); g.scale(z, z); g.translate(-W / 2, -H / 2); dib(); g.restore(); }

// Primer cuadro (tau = 0), al que llega también el último (tau = t - fin): Júpiter llena el cielo y el mar se levanta hacia él.
function extremo(tau) {
  const k = cl(tau / 2.7), z = 1.06 + .05 * tau;
  camara(tau + 30, z, 5 + 8 * k, 0, -10 * tau, .018 * Math.sin(tau * 1.3), () => { pinta(tau + 20, { c: [600 - 18 * tau, 470 + 10 * tau], r: 760 + 26 * tau, tipo: 4, giro: .35 + .10 * tau, muro: 470 + 215 * frena(k), agua: 1300 - 50 * k, ola: 2.4, fuego: .22 }); faro(tau + 20, 1300 - 50 * k + 40, false); barco(380 + 60 * tau, 1205 - 90 * k + 14 * Math.sin(tau * 4), .8, -.42 - .1 * Math.sin(tau * 3)); rocio(tau + 20, 1330, 60); frente(tau + 20, { pose: 'face', mood: 'crash', yaw: .2, viento: -.25, x: 225 + 4 * Math.sin(tau * 30) }); });
}
window.__cuadro = (t) => {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const golpe = [K.huevo, ...NIVEL.map((q) => q[0]), K.lejos, K.orbita, K.dentro].reduce((a, c) => t >= c ? Math.max(a, Math.exp(-(t - c) * 4)) : a, 0);
  if (t < K.huevo) extremo(t);
  else if (t < K.n1) { // desde el espacio: la Tierra estirada como un huevo hacia Júpiter
    const e = t - K.huevo, k = suave(.3, 2.2, e); camara(t, 1.05 + .035 * e, 16 * golpe + 9 * k, -12 * e, 0, -.03 + .02 * e, () => { pinta(t, { modo: 1, c: [1250 - 20 * e, 760], r: 640, tipo: 4, giro: 1.0 + .10 * e, tc: [400 + 14 * Math.sin(e * 1.4), 900], tr: 240, est: .62 * k + .02 * Math.sin(t * 20) * k, herida: k, tgiro: .28 + .02 * e });
      g.save(); g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const q = (t * 1.1 + i / 5) % 1, x = 640 + 230 * q, y = 780 + i * 56; g.globalAlpha = Math.sin(q * 3.14) * k; g.strokeStyle = '#fff'; g.lineWidth = 12; g.beginPath(); g.moveTo(x - 50, y); g.lineTo(x, y); g.moveTo(x - 22, y - 20); g.lineTo(x, y); g.lineTo(x - 22, y + 20); g.stroke(); } g.restore(); });
    if (t > 3.84) { const q = t - 3.84, p = 1 + .6 * Math.exp(-q * 8), n = Math.round(26000 * frena(q / .9)); g.save(); g.translate(W / 2, 330); g.scale(p, p); texto(n.toLocaleString('en-US') + '×', 0, 0, 190, '#ffd23f'); g.restore(); texto('STRONGER TIDES', W / 2, 428, 66, '#fff'); } }
  else if (t < K.n2) { // Marte: la marea trepa al muelle
    const e = t - K.n1, k = suave(.0, .5, e), s = suave(1.3, 2.9, e), ag = 1330 - 92 * s; camara(t, 1.04 + .025 * e, 14 * golpe + 3 * s, -10 * e, 6 * e, .01 * Math.sin(e * 1.5), () => { pinta(t, { c: [mez(560, 1400, k), 760], r: 22, tipo: 0, c2: [mez(-200, 560, k), 760], r2: 43 * (1 + .6 * Math.exp(-Math.max(0, e - .5) * 5) * k), tipo2: 1, giro: .3 * e, agua: ag, ola: 1 + 1.3 * s, muro: 0 }); faro(t, ag + 40, false); barco(470 + 30 * e, ag + 18 + 10 * Math.sin(t * 2.6), 1.0, .10 * Math.sin(t * 2.2)); if (s > .05) rocio(t, ag + 40, Math.round(34 * s)); frente(t, { pose: s > .3 ? 'face' : 'up', mood: s > .3 ? 'crash' : 'win', yaw: .35 });
      g.save(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.setLineDash([18, 14]); g.lineWidth = 6; g.beginPath(); g.moveTo(560, 1332); g.lineTo(770, 1332); g.stroke(); g.setLineDash([]); g.restore(); g.save(); g.fillStyle = '#ffd23f'; g.strokeStyle = '#0a0712'; g.lineWidth = 5; g.globalAlpha = s; g.beginPath(); g.moveTo(665, ag - 70); g.lineTo(710, ag - 14); g.lineTo(620, ag - 14); g.closePath(); g.stroke(); g.fill(); g.restore(); }); }
  else if (t < K.n3) { // Neptuno: media milla de agua sobre la ciudad
    const e = t - K.n2, k = frena(e / .6), m = suave(.5, 2.6, e), mu = 620 * m; camara(t, 1.04 + .03 * e, 18 * golpe + 10 * m, 0, 14 * e, -.012 * e, () => { pinta(t, { c: [560, 800], r: mez(43, 312, k), tipo: 2, giro: .2 + .14 * e, muro: mu, agua: 1325, ola: 1 + 1.6 * m }); faro(t, 1365, false); barco(430 + 20 * e, 1345 + 12 * Math.sin(t * 3), .9, .2 * Math.sin(t * 3)); rocio(t, 1340, Math.round(50 * m)); frente(t, { pose: 'face', mood: 'crash', yaw: .25, viento: -.15 * m });
      if (e > 1.5) { const q = frena((e - 1.5) / .4), y1 = 1320, y0 = 1320 - (mu - 20) * q; g.save(); g.strokeStyle = '#ffd23f'; g.lineWidth = 10; g.beginPath(); g.moveTo(690, y1); g.lineTo(690, y0); g.moveTo(655, y0); g.lineTo(725, y0); g.moveTo(655, y1); g.lineTo(725, y1); g.stroke(); g.restore(); g.save(); g.translate(690, (y0 + y1) / 2 + 20); texto('½ MILE', 0, 0, 84 * (1 + .5 * Math.exp(-(e - 1.5) * 8)), '#ffd23f'); g.restore(); } }); }
  else if (t < K.lejos) { // Saturno, a escala, sobre la costa
    const e = t - K.n3, k = frena(e / .7); camara(t, 1.05 + .05 * e, 16 * golpe + 5, 0, 0, .02 * e, () => { pinta(t, { c: [mez(540, 620, k), mez(760, 560, k)], r: mez(312, 560, k), tipo: 3, inc: .30, giro: .2 * e, muro: 420, agua: 1310, ola: 2.3 }); faro(t, 1350, false); rocio(t, 1330, 50); frente(t, { pose: 'up', mood: 'crash', yaw: .1, viento: -.1 }); }); }
  else if (t < K.n4) { // el ancho de los anillos medido en Lunas: 80 en fila
    const e = t - K.lejos, y = 850, rr = 214; camara(t, 1.0 + .018 * e, 12 * golpe, 0, 0, 0, () => { pinta(t, { modo: 1, c: [540, y], r: rr, tipo: 3, inc: .34, giro: .3 * e }); });
    const n = Math.round(80 * suave(.35, 1.7, e)), x0 = 540 - rr * 2.27, w = rr * 4.54 / 80; g.save(); for (let i = 0; i < n; i++) { const x = x0 + (i + .5) * w, a = 1 + 1.6 * Math.exp(-(e - .35 - 1.35 * i / 80) * 9); g.fillStyle = '#eef2fa'; g.beginPath(); g.arc(x, 1160 - 14 * (a - 1), w * .46 * Math.max(1, Math.min(a, 2)), 0, 7); g.fill(); } g.strokeStyle = '#38e1ff'; g.lineWidth = 7; g.beginPath(); g.moveTo(x0, 1105); g.lineTo(x0, 1215); g.moveTo(x0 + 80 * w, 1105); g.lineTo(x0 + 80 * w, 1215); g.stroke(); g.restore(); texto(`${n} MOONS`, 540, 1270, 92, '#38e1ff'); orion(540 + 330 * Math.cos(e * .6 + .6), 1885 + 14 * Math.sin(t * 2), .8, .18 * Math.sin(t * 1.6), 'vuela', 'win', t, .3); }
  else if (t < K.orbita) { // Júpiter cae sobre la costa
    const e = t - K.n4, k = frena(e / .5); camara(t, 1.06 + .05 * e, 20 * golpe + 12, 0, 0, -.02, () => { pinta(t, { c: [520, mez(300, 420, k)], r: mez(560, 800, k), tipo: 4, giro: .1 + .2 * e, muro: 640, agua: 1240, ola: 2.8, fuego: .85 }); faro(t, 1290, true); rocio(t, 1300, 40, 1.3); frente(t, { pose: 'face', mood: 'crash', yaw: .2, fue: 1, viento: -.3 }); brasas(t, 70); }); }
  else if (t < K.n5) { // la Tierra da vueltas alrededor de Júpiter
    const e = t - K.orbita, cx = 540, cy = 850, rx = 440, ry = 205, P = (a) => { const z = Math.sin(a); return [cx + rx * Math.cos(a), cy + ry * z + 60, 62 + 62 * (z * .5 + .5), z]; }, a = -2.5 + 1.72 * e + .25 * e * e * .4, [x, y, r, z] = P(a);
    const orb = (ini, fin) => { g.save(); g.lineCap = 'round'; g.setLineDash([22, 20]); g.strokeStyle = 'rgba(56,225,255,.9)'; g.lineWidth = 8; g.beginPath(); for (let i = 0; i <= 50; i++) { const [X, Y] = P(ini + (fin - ini) * i / 50); g[i ? 'lineTo' : 'moveTo'](X, Y); } g.stroke(); g.restore(); };
    camara(t, 1.02 + .03 * e, 14 * golpe, 0, 0, -.04 + .03 * e, () => { pinta(t, { modo: 2, c: [cx, cy], r: 345, tipo: 4, giro: .2 + .16 * e, tc: [x, y], tr: r, tgiro: .3 + .12 * e, detras: z < 0 ? 1 : 0 }); orb(0, Math.PI); if (z >= 0) { g.save(); g.beginPath(); g.arc(x, y, r * 1.02, 0, 7); g.clip(); g.drawImage(R.domElement, 0, 0); g.restore(); } });
    if (e > .05 && z > 0) texto('EARTH', x, y - r - 26, 52, '#fff'); if (t > 20.66) { const q = t - 20.66, p = 1 + .7 * Math.exp(-q * 9); g.save(); g.translate(560, 1278); g.rotate(-.06); g.scale(p, p); g.fillStyle = 'rgba(5,8,15,.9)'; g.beginPath(); g.roundRect(-372, -84, 744, 122, 22); g.fill(); g.strokeStyle = '#ff5a6e'; g.lineWidth = 9; g.stroke(); g.fillStyle = '#ff5a6e'; g.font = '900 88px Mont'; g.textAlign = 'center'; g.fillText('JUST A MOON', 0, 10); g.restore(); } }
  else if (t < K.dentro) { // el Sol se infla en el sitio de la Luna y alcanza a la Tierra
    const e = t - K.n5, q = suave(.35, 1.75, e), sr = 30 + 1300 * q * q; camara(t, 1.03 + .02 * e, 14 * golpe + 14 * q, 0, 0, .02 * Math.sin(e * 2), () => { pinta(t, { modo: 3, c: [890, 860], r: e < .35 ? 34 : 0, tc: [250, 1010], tr: 118, tgiro: .3 + .05 * e, sr: e > .3 ? sr : 0, herida: .55 * q }); if (q < .75) { g.save(); g.globalAlpha = 1 - q; g.strokeStyle = '#38e1ff'; g.lineWidth = 7; g.setLineDash([18, 16]); g.beginPath(); g.moveTo(375, 990); g.lineTo(840, 880); g.stroke(); g.restore(); } }); if (q < .6) { texto('238,900 MILES', 560, 1120, 56, '#38e1ff'); } }
  else if (t < K.calma) { // dentro del Sol
    const e = t - K.dentro; camara(t, 1.06 + .05 * e, 16 * golpe + 12, 0, 0, .05 * e, () => { pinta(t, { modo: 3, c: [1100, 500], tc: [540, 920], tr: 205 - 42 * e, tgiro: .35 + .04 * e, sr: 2600, herida: 1 }); brasas(t, 90); }); }
  else { // calma: la Luna pequeña... hasta que la pregunta la vuelve a inflar
    const e = t - K.calma, tau = t - K.fin, v = suave(K.vuelve, K.fin - .28, t), mezc = suave(K.fin - .55, K.fin - .12, t);
    camara(t, 1.12 - .02 * e, 2 + 6 * v, 0, -14 * (1 - cl(e / 2)), 0, () => { pinta(t, { c: [mez(600, 604, v), mez(800, 470, v)], r: 22 * Math.pow(760 / 22, v * v), tipo: 0, agua: 1322 - 15 * v, ola: .8 + 1.6 * v, muro: 470 * v * v, fuego: .22 * v }); faro(t, 1362 - 15 * v, false); barco(330 + 22 * e, 1340 - 120 * v * v + 8 * Math.sin(t * 2), .85, .06 * Math.sin(t * 1.8) - .4 * v); frente(t, { pose: v > .35 ? 'face' : 'up', mood: v > .35 ? 'crash' : 'win', yaw: .2, x: 225 }); });
    if (mezc > 0) { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(stage, 0, 0); extremo(tau); g.save(); g.globalAlpha = 1 - mezc; g.drawImage(c, 0, 0); g.restore(); } }
  for (const c of [K.n1, K.n2, K.n3, K.n4, K.n5, K.calma]) { const e = t - c; if (e >= 0 && e < .16) { g.fillStyle = `rgba(255,255,255,${.5 * (1 - e / .16)})`; g.fillRect(0, 0, W, H); } }
  marcador(t); subtitulos(t);
};
})();
