// Reto por niveles "What if you fell into Jupiter?": una caída sin suelo, de las nubes al centro.
// Todo depende solo de t (segundos): __cuadro(t) dibuja un cuadro completo en #stage.
// Fondo por shader (un modo por capa del planeta), Orion cayendo en medio y nubes/gotas desenfocadas delante.
(() => {
const T = THREE, W = 1080, H = 1920;
const stage = document.getElementById('stage'), g = stage.getContext('2d');
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suave = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mez = (a, b, k) => a + (b - a) * k;
const frena = (x) => 1 - Math.pow(1 - cl(x), 3);
const azar = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

const K = window.__TIEMPOS = { choque: 2.75, n1: 6.78, n2: 10.98, muere: 13.0, n3: 14.08, n4: 17.68, n5: 21.32, corte: 24.9, cae: 27.35, fin: 29.36 };
const NIVEL = [[K.n1, '40 MILES', 'MONSTER STORMS', '#8fb8ff'], [K.n2, '100 MILES', 'SIGNAL LOST', '#ffb35c'], [K.n3, '1,000 MILES', 'LIQUID HYDROGEN', '#4fe3e0'],
  [K.n4, '25,000 MILES', 'LIQUID METAL', '#c9b8ff'], [K.n5, '40,000 MILES', "HOTTER THAN THE SUN'S SURFACE", '#fff07a']];

// ------------------------------------------------------------ fondo
const R = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
R.setPixelRatio(1); R.setSize(W, H, false); R.outputColorSpace = T.LinearSRGBColorSpace;
const U = { t: { value: 0 }, e: { value: 0 }, modo: { value: 0 }, c: { value: new T.Vector2() }, r: { value: 1 }, giro: { value: 0 }, luz: { value: 0 }, corte: { value: 0 } };
const es = new T.Scene(), cam = new T.Camera();
es.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: U, depthTest: false, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `precision highp float;
uniform float t,e,r,giro,luz,corte;uniform int modo;uniform vec2 c;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n2(p);p=mat2(.8,.6,-.6,.8)*p*2.03+vec2(7.1,3.7);a*=.5;}return s;}
// Bandas de Júpiter y la Gran Mancha Roja, en latitud/longitud.
vec3 bandas(float lon,float lat){
 vec2 m=vec2(lon-.55,lat+.36);float dm=length(m/vec2(.40,.20));float cerca=smoothstep(1.9,.8,dm);
 float a=(1.-smoothstep(0.,1.6,dm))*5.;vec2 mg=vec2(cos(a)*m.x-sin(a)*m.y*2.,sin(a)*m.x*.5+cos(a)*m.y);
 float w=fbm(vec2(lon*4.+t*.05,lat*13.));float w2=fbm(vec2(lon*9.+w*2.5-t*.08,lat*30.+w*3.));
 float L=lat+.055*(w-.47)+.03*(w2-.47);L+=.10*cerca*sign(m.y)*(1.-smoothstep(0.,1.4,dm));
 float b=.5+.5*sin(L*17.+.7);float b2=.5+.5*sin(L*41.+2.);float hilo=n2(vec2(lon*3.+w2*3.,L*95.));
 vec3 k=mix(vec3(.62,.34,.19),vec3(.97,.90,.78),smoothstep(.25,.75,b+.35*(w2-.47)));
 k=mix(k,vec3(.88,.60,.36),b2*.42);k*=.80+.36*hilo;
 k=mix(k,vec3(1.,.97,.9),smoothstep(.62,.78,w2)*.55);
 k=mix(k,vec3(.50,.50,.56),smoothstep(.95,1.35,abs(lat))*.6);
 float re=fbm(mg*vec2(9.,16.)+3.);vec3 mr=mix(vec3(.66,.17,.08),vec3(.95,.50,.30),re);
 k=mix(k,vec3(1.,.93,.82),smoothstep(1.35,1.08,dm)*.7);k=mix(k,mr,smoothstep(1.06,.92,dm));return k;}
vec3 estrellas(vec2 p){vec3 a=vec3(.010,.014,.035);vec2 i=floor(p/8.);float s=h2(i);a+=step(.994,s)*(.3+.9*h2(i+3.))*smoothstep(3.5,.5,length(fract(p/8.)*8.-4.));
 a+=vec3(.10,.05,.14)*smoothstep(.5,.9,fbm(p*.0016+4.));return a;}
vec3 planeta(vec2 p){
 vec2 q=(p-c)/r;float d=length(q);vec3 a=estrellas(p);
 a+=vec3(.95,.62,.36)*.5*exp(-max(d-1.,0.)*9.);
 if(d<1.){float z=sqrt(1.-d*d);q=mat2(.985,.17,-.17,.985)*q;vec3 n=vec3(q,z);
  vec3 k=bandas(atan(n.x,n.z)+giro,asin(clamp(n.y,-1.,1.)));
  float l=clamp(dot(n,normalize(vec3(-.45,.45,.75))),0.,1.);k*=.10+1.12*l;k+=vec3(1.,.7,.45)*pow(1.-z,3.)*.45*l;
  if(corte>0.&&q.x>mix(1.,-.02+.02*sin(q.y*9.),corte)){ // media esfera quitada: se ven las capas
   float f=fbm(q*7.+vec2(0.,t*.35)),g2=d+.025*(f-.47);
   vec3 m=mix(vec3(.95,.72,.45),vec3(.10,.62,.68),smoothstep(.955,.93,g2));m=mix(m,vec3(.10,.38,.62),smoothstep(.93,.60,g2));
   m=mix(m,vec3(.60,.52,.86),smoothstep(.54,.49,g2));m=mix(m,vec3(.42,.32,.66),smoothstep(.49,.30,g2));
   m=mix(m,vec3(1.,.62,.22),smoothstep(.27,.12,g2+.08*(f-.47)));m=mix(m,vec3(1.,.96,.80),smoothstep(.14,.0,g2));
   k=m*(.78+.5*f);k+=vec3(1.,.5,.2)*exp(-g2*7.)*.6;k*=1.-.5*smoothstep(.06,0.,q.x+.02);}
  a=mix(a,k,smoothstep(1.,1.-2.5/r,d));}
 return a;}
float torre(vec2 p,float x0,float an,float al){ // cumulonimbo: >0 dentro
 float y=(p.y)/al;float w=an*(.62+.25*sin(y*7.+x0*9.)*.5+.55*smoothstep(.80,1.,y));
 return min(1.-abs(p.x-x0)/w,(1.03-y)*3.);}
vec3 cum(vec3 a,vec2 p,float x0,float an,float al,vec3 os,vec3 cla,float sem){
 vec2 q=p*5.5+sem;q.y-=t*.12;float f=fbm(q),f2=fbm(q+vec2(-.16,.20));float d=torre(p,x0,an,al)+(f-.5)*1.25;
 float den=smoothstep(.10,.24,d);float s=clamp(.42+(f-f2)*3.6+.30*(p.y/al-.4),0.,1.);
 vec3 k=mix(os,cla,s);float dl=length((p-vec2(x0,al*.55))*vec2(1.3,1.));k+=vec3(.75,.82,1.25)*luz*exp(-dl*2.6)*(.35+1.1*f);
 return mix(a,k,den);}
void main(){
 vec2 px=vec2(gl_FragCoord.x,gl_FragCoord.y);vec2 p=px/1080.;vec3 a=vec3(0.);
 if(modo==0)a=planeta(px);
 else if(modo==1){ // capas de nubes que pasan a toda velocidad
  vec2 q=p-vec2(.5,.62);float an=atan(q.x,q.y),ro=length(q);float v=e*3.2;
  float f=fbm(vec2(an*2.6,1.1/(ro+.22)+v)),f2=fbm(vec2(an*7.,2.6/(ro+.22)+v*2.+f*1.5));
  a=mix(vec3(.55,.24,.10),vec3(.98,.80,.56),smoothstep(.28,.72,f*.65+f2*.4));a=mix(a,vec3(1.,.95,.85),smoothstep(.55,.78,f2)*.6);
  float ra=pow(n2(vec2(an*46.,v*.7)),7.);a+=vec3(1.,.8,.5)*ra*smoothstep(.15,.9,ro)*.8;
  a*=.45+.75*smoothstep(0.,.75,ro);a+=vec3(.9,.42,.12)*exp(-ro*4.5)*.55;}
 else if(modo==2){ // tormentas
  a=mix(vec3(.24,.17,.28),vec3(.035,.045,.13),smoothstep(0.,1.7,p.y));float n=fbm(p*vec2(2.2,4.)+vec2(t*.06,-t*.25));a=mix(a,vec3(.33,.25,.40),smoothstep(.45,.75,n)*.7);a+=vec3(.4,.45,.8)*luz*.45;
  vec2 s=p+vec2(0.,-e*.05);
  a=cum(a,s-vec2(0.,-.02),.60,.34,1.22,vec3(.15,.12,.26),vec3(.62,.52,.72),9.);
  a=cum(a,s,.13,.24,1.42,vec3(.12,.10,.22),vec3(.88,.76,.80),2.);
  a=cum(a,s-vec2(0.,-.1),.97,.27,1.62,vec3(.11,.09,.20),vec3(.94,.78,.74),5.);
  float ni=fbm(vec2(p.x*3.+t*.2,p.y*5.-t*.7));a=mix(a,vec3(.46,.35,.50)*(1.+luz*.6),smoothstep(.62,.05,p.y+.28*(ni-.5))*.88);}
 else if(modo==3){ // bruma parda y caliente
  float f=fbm(vec2(p.x*2.4,p.y*1.5-t*1.0)),f2=fbm(vec2(p.x*5.+f*2.,p.y*2.6-t*1.9));
  a=mix(vec3(.16,.045,.02),vec3(.78,.36,.12),smoothstep(.25,.8,f*.6+f2*.45));a*=mix(1.35,.5,p.y/1.78);
  a+=vec3(1.,.36,.06)*exp(-p.y*2.2)*.55*(.6+.8*f2);float ca=smoothstep(.60,.75,fbm(vec2(p.x*1.6+3.,p.y*3.2-t*.6)));a=mix(a,vec3(.95,.62,.34),ca*.35);}
 else if(modo==4){ // océano de hidrógeno
  float y=p.y/1.78;vec2 q=p*vec2(2.6,2.2);q.y-=t*.55;float w=fbm(q),w2=fbm(q*1.7+w*2.4+vec2(t*.15,0.));
  a=mix(vec3(.005,.055,.12),vec3(.05,.52,.58),smoothstep(-.1,1.1,y+(w2-.5)*.6));
  float cr=pow(1.-abs(2.*w2-1.),7.);a+=vec3(.45,1.,.95)*cr*(.16+.5*y);
  float ra=fbm(vec2((p.x-.5)/(2.5-y)*13.+t*.25,2.));a+=vec3(.35,.85,.8)*smoothstep(.45,.8,ra)*y*y*.75;
  float su=exp(-abs(p.y-(1.55+1.6*e+.05*sin(p.x*9.+t*4.)))*22.);a+=vec3(.8,1.,1.)*su;}
 else if(modo==5){ // hidrógeno metálico: espejo líquido
  vec2 q=p*vec2(1.7,1.25);q.y-=t*.42;vec2 d=vec2(.018,0.);
  #define AL(z) fbm((z)+1.5*vec2(fbm((z)*.9+t*.12),fbm((z)*.9+5.-t*.10)))
  float h=AL(q),hx=AL(q+d.xy),hy=AL(q+d.yx);vec3 n=normalize(vec3((h-hx)*52.,(h-hy)*52.,1.));
  float v=n.y*.5+.5+.25*n.x;vec3 am=mix(vec3(.05,.03,.13),vec3(.46,.40,.68),smoothstep(.1,.5,v));am=mix(am,vec3(.96,.95,1.),smoothstep(.58,.80,v));am=mix(am,vec3(.30,.20,.50),smoothstep(.86,1.,v));
  a=am+vec3(1.)*pow(max(dot(n,normalize(vec3(-.4,.55,.7))),0.),26.)*.8;a*=.62+.5*h;a+=vec3(.4,.3,1.)*luz*.35;}
 else { // cerca del centro: más caliente que la superficie del Sol
  vec2 q=p*2.1;q.y-=t*.7;float w=fbm(q+t*.1),w2=fbm(q*1.9+w*3.-vec2(0.,t*.6));float k=w*.45+w2*.65;float ce=exp(-length(p-vec2(.5,.25))*1.5);
  k+=ce*.38-.10;a=mix(vec3(.45,.04,.01),vec3(1.,.35,.04),smoothstep(.28,.52,k));a=mix(a,vec3(1.,.78,.25),smoothstep(.5,.72,k));a=mix(a,vec3(1.,.98,.88),smoothstep(.70,.95,k));}
 vec2 vv=px/vec2(1080.,1920.)-.5;a*=1.-.7*dot(vv,vv);
 gl_FragColor=vec4(a+(h2(px+t)-.5)*.02,1.);}` })));

// ------------------------------------------------------------ dibujo 2D
function orion(x, y, e, rot, pose, mood, t, giro) { // (x, y) es el centro del cuerpo
  g.save(); g.translate(x, y); g.rotate(rot);
  PERS3D.dibujar(g, { id: 1, accent: '#ff8a3d', secondary: '#14213d', skin: '#c98e66', hair: '#1d140f', hair2: '#3b2a1e', lips: '#8a4b3a', iris: '#4a3020' }, 0, 215 * e, e, { pose, mood, t, yaw: giro, sombra: false });
  g.restore();
}
function mancha(x, y, r, col, a) { const b = g.createRadialGradient(x, y, 0, x, y, r); b.addColorStop(0, `rgba(${col},${a})`); b.addColorStop(.55, `rgba(${col},${a * .55})`); b.addColorStop(1, `rgba(${col},0)`); g.fillStyle = b; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
function delante(t, col, vel, a = .62, n = 9) { // jirones desenfocados pegados a los bordes, subiendo: eso da la caída
  for (let i = 0; i < n; i++) { const f = (t * vel * (.8 + .5 * azar(i)) + azar(i + 4)) % 1, lado = i % 2, x = lado ? W + 40 - 150 * azar(i + 7) : -40 + 150 * azar(i + 7), y = mez(H + 420, -420, f), r = 190 + 170 * azar(i + 2);
    g.save(); g.translate(x, y); g.scale(1, 1.5); mancha(0, 0, r, col, a); g.restore(); }
}
function fuego(x, y, t, k) { // bola de plasma de la entrada
  g.save(); g.globalCompositeOperation = 'lighter';
  mancha(x, y + 60, 520, '255,120,30', .55 * k); mancha(x, y + 150, 300, '255,220,150', .6 * k);
  for (let i = 0; i < 120; i++) { const f = (t * (1.8 + azar(i)) + azar(i + 5)) % 1, an = (azar(i + 9) - .5) * 2, x0 = x + an * 250 * (1 - .35 * f), y0 = y + 300 - Math.abs(an) * 170 - f * 1000, l = 90 + 190 * azar(i + 3);
    const b = g.createLinearGradient(0, y0, 0, y0 - l); b.addColorStop(0, `rgba(255,${200 - 120 * f},${90 - 80 * f},${(1 - f) * .6 * k})`); b.addColorStop(1, 'rgba(255,60,0,0)'); g.strokeStyle = b; g.lineWidth = 9 + 22 * azar(i + 1); g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + an * 40, y0 - l); g.stroke(); }
  g.lineWidth = 26; const b = g.createLinearGradient(x - 300, 0, x + 300, 0); b.addColorStop(0, 'rgba(255,120,30,0)'); b.addColorStop(.5, `rgba(255,250,220,${k})`); b.addColorStop(1, 'rgba(255,120,30,0)'); g.strokeStyle = b; g.beginPath(); g.ellipse(x, y + 20, 290, 300 + 8 * Math.sin(t * 50), 0, .25, Math.PI - .25); g.stroke(); g.restore();
}
function rayo(x0, y0, x1, y1, sem, a, ancho = 12, col = '170,200,255') {
  if (a <= 0) return; g.save(); g.lineJoin = g.lineCap = 'round'; const p = [[x0, y0]]; for (let i = 1; i < 14; i++) { const k = i / 14; p.push([mez(x0, x1, k) + (azar(sem + i) - .5) * 150, mez(y0, y1, k) + (azar(sem + i + 40) - .5) * 40]); } p.push([x1, y1]);
  const tr = (pp, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pp.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.stroke(); };
  const ram = [4, 7, 10].map((k, j) => { const r = [p[k]]; for (let i = 1; i < 6; i++) r.push([p[k][0] + (j % 2 ? 1 : -1) * i * 34 + (azar(sem + i * 3 + j) - .5) * 50, p[k][1] + i * 42]); return r; });
  g.globalCompositeOperation = 'lighter'; tr(p, ancho * 5, `rgba(${col},${.16 * a})`); tr(p, ancho * 2.2, `rgba(${col},${.4 * a})`); ram.forEach(r => tr(r, ancho, `rgba(${col},${.35 * a})`)); g.globalCompositeOperation = 'source-over'; tr(p, ancho * .8, `rgba(255,255,255,${a})`); ram.forEach(r => tr(r, ancho * .35, `rgba(255,255,255,${.9 * a})`)); g.restore();
}
const RAYOS = [[.18, 200, 520, 330, 1230], [.95, 890, 480, 760, 1300], [1.55, 640, 560, 500, 1250], [2.25, 180, 560, 90, 1330], [2.75, 930, 520, 990, 1280], [3.4, 800, 470, 640, 1260]];
const destello = (e) => RAYOS.reduce((s, [a]) => { const f = e - a; return s + (f >= 0 && f < .5 ? Math.exp(-f * 8) * (.65 + .35 * Math.cos(f * 60)) : 0); }, 0);
function everest(x, y, h, k) { // a escala: la tormenta mide unas 7 veces más
  if (k <= 0) return; g.save(); g.globalAlpha = k; g.translate(x, y); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = '#0a0b16';
  g.beginPath(); g.moveTo(-h * 1.1, 0); g.lineTo(-h * .5, -h * .55); g.lineTo(-h * .3, -h * .48); g.lineTo(0, -h); g.lineTo(h * .28, -h * .55); g.lineTo(h * .48, -h * .66); g.lineTo(h * 1.1, 0); g.closePath(); g.fillStyle = '#5d6c8c'; g.fill(); g.stroke();
  g.beginPath(); g.moveTo(-h * .22, -h * .62); g.lineTo(0, -h); g.lineTo(h * .2, -h * .67); g.lineTo(h * .06, -h * .72); g.lineTo(-h * .04, -h * .60); g.lineTo(-h * .1, -h * .72); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.restore(); if (k > .5) texto('EVEREST', x, y + 44, 36, '#fff', 800);
}
function sonda(x, y, s, t, muerte) { // sonda Galileo con su paracaídas; al morir se aplasta y se apaga
  g.save(); g.translate(x, y); g.rotate(.10 * Math.sin(t * 2.4) + muerte * .5); g.scale(s, s); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#140805'; const pl = 1 - .55 * muerte;
  g.lineWidth = 4; g.strokeStyle = 'rgba(250,235,215,.85)'; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * 52, -300 * pl); g.lineTo(0, -62); g.stroke(); }
  g.strokeStyle = '#140805'; g.lineWidth = 8; for (let i = -3; i < 3; i++) { g.fillStyle = i % 2 ? '#f6f1e6' : '#e8632c'; g.beginPath(); g.moveTo(i * 58, -300 * pl); g.quadraticCurveTo(i * 46, -470 * pl, 0, -490 * pl); g.quadraticCurveTo((i + 1) * 46, -470 * pl, (i + 1) * 58, -300 * pl); g.quadraticCurveTo((i + .5) * 58, -322 * pl, i * 58, -300 * pl); g.fill(); g.stroke(); }
  g.scale(1 + .18 * muerte, 1 - .52 * muerte); const c = g.createLinearGradient(-110, 0, 110, 0); c.addColorStop(0, '#fff4d8'); c.addColorStop(.5, muerte > .3 ? '#c9743a' : '#d9b46a'); c.addColorStop(1, '#6b431f');
  g.fillStyle = c; g.beginPath(); g.moveTo(-62, -64); g.lineTo(62, -64); g.lineTo(118, 34); g.quadraticCurveTo(0, 124, -118, 34); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#5b3a22'; g.beginPath(); g.moveTo(-118, 34); g.quadraticCurveTo(0, 124, 118, 34); g.quadraticCurveTo(0, 66, -118, 34); g.fill(); g.stroke();
  if (muerte > .1) { g.lineWidth = 7; g.beginPath(); g.moveTo(-70, -50); g.lineTo(-30, -8); g.lineTo(-54, 24); g.moveTo(56, -52); g.lineTo(18, -14); g.lineTo(46, 30); g.stroke(); }
  g.fillStyle = muerte > .5 ? '#3a1410' : Math.sin(t * 14) > 0 ? '#ff3b3b' : '#7a1414'; g.beginPath(); g.arc(0, -22, 17, 0, 7); g.fill(); g.stroke(); g.restore();
  if (muerte < .1) texto('NASA', x, y + 24 * s, 34 * s, '#fff', 900);
}
function gotas(t, modo) { // burbujas (océano) o gotas de metal, a media distancia y delante
  for (let i = 0; i < 34; i++) { const cerca = i > 27, f = (t * (.35 + .5 * azar(i)) * (cerca ? 1.7 : 1) + azar(i + 5)) % 1, lado = azar(i + 8) > .5, x = cerca ? (lado ? W - 130 * azar(i + 2) : 130 * azar(i + 2)) : azar(i + 2) * W, y = mez(H + 200, -200, f), r = cerca ? 70 + 60 * azar(i + 3) : 9 + 34 * azar(i + 3) ** 2, x2 = x + Math.sin(t * 3 + i) * 20;
    const b = g.createRadialGradient(x2 - r * .35, y - r * .4, r * .05, x2, y, r);
    if (modo) { b.addColorStop(0, '#fff'); b.addColorStop(.35, '#cfc6ee'); b.addColorStop(.75, '#4a3d78'); b.addColorStop(1, '#b8aee6'); } else { b.addColorStop(0, 'rgba(255,255,255,.95)'); b.addColorStop(.3, 'rgba(140,240,235,.22)'); b.addColorStop(.85, 'rgba(90,220,220,.18)'); b.addColorStop(1, 'rgba(210,255,255,.75)'); }
    g.globalAlpha = cerca ? .75 : 1; g.fillStyle = b; g.beginPath(); g.ellipse(x2, y, r * (1 + .1 * Math.sin(t * 8 + i)), r * (1.08 - .1 * Math.sin(t * 8 + i)), 0, 0, 7); g.fill(); } g.globalAlpha = 1;
}
function solecito(x, y, r, t, k) { if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); const b = g.createRadialGradient(-r * .2, -r * .2, 0, 0, 0, r); b.addColorStop(0, '#ffb52e'); b.addColorStop(.8, '#e8700f'); b.addColorStop(1, '#a83c05'); g.fillStyle = b; g.strokeStyle = '#2a0a02'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.stroke();
  g.globalAlpha = .35; g.fillStyle = '#7a2a04'; for (const [a, d, q] of [[.4, .5, 14], [2.2, .45, 10], [4.1, .6, 17]]) { g.beginPath(); g.ellipse(Math.cos(a + t * .3) * d * r, Math.sin(a + t * .3) * d * r, q, q * .7, 0, 0, 7); g.fill(); } g.restore(); if (k > .8) { texto("SUN'S SURFACE", x, y + r + 48, 32, '#fff', 800); texto('10,000°F', x, y + 16, 44, '#fff'); } }
function texto(s, x, y, tam, color, peso = 900, al = 'center') { g.font = `${peso} ${tam}px Mont`; g.textAlign = al; g.lineJoin = 'round'; g.lineWidth = tam * .2; g.strokeStyle = 'rgba(4,6,14,.92)'; g.strokeText(s, x, y); g.fillStyle = color; g.fillText(s, x, y); }
function marcador(t) {
  if (t < K.n1 || t >= K.corte) return;
  const n = NIVEL.filter(q => t >= q[0]).length, [a, cifra, nota, color] = NIVEL[n - 1], e = t - a, pop = 1 + .55 * Math.exp(-e * 9);
  texto(`LEVEL ${n}`, W / 2, 196, 44, '#fff', 800);
  g.save(); g.translate(W / 2, 290); g.scale(pop, pop); texto(cifra, 0, 30, cifra.length > 10 ? 116 : 132, color); g.restore();
  for (let i = 0; i < 5; i++) { const x = 200 + i * 138; g.fillStyle = 'rgba(4,6,14,.8)'; g.beginPath(); g.roundRect(x, 356, 128, 26, 13); g.fill(); g.fillStyle = i <= n - 1 ? color : 'rgba(255,255,255,.16)'; const w = i === n - 1 ? 120 * cl(e / .5) : 120; if (w > 4) { g.beginPath(); g.roundRect(x + 4, 360, w, 18, 9); g.fill(); } }
  const ini = n === 2 ? K.muere - K.n2 : 1; if (e > ini) { const q = frena((e - ini) / .25); g.globalAlpha = q; texto(nota, W / 2, 446 + 20 * (1 - q), 46, color); g.globalAlpha = 1; }
}
function subtitulos(t) {
  const b = (window.__SUBS || []).find(b => t >= b.a && t < b.b); if (!b) return;
  g.font = '900 76px Mont'; const esp = 22, lineas = [[]]; let an = 0;
  for (const p of b.p) { const w = g.measureText(p.w).width; if (an && an + w > 860) { lineas.push([]); an = 0; } lineas[lineas.length - 1].push({ ...p, an: w }); an += w + esp; }
  lineas.forEach((l, i) => { let x = W / 2 - (l.reduce((s, p) => s + p.an, 0) + esp * (l.length - 1)) / 2; for (const p of l) { texto(p.w, x, 1366 + i * 92, 76, t >= p.a && t < p.f ? '#38e1ff' : '#fff', 900, 'left'); x += p.an + esp; } });
}
function capas(t, e) { // nombres de las capas en el corte
  const cx = U.c.value.x, cy = H - U.c.value.y, r = U.r.value;
  [['LIQUID', .74, -.50, '#8ff2ee'], ['METAL', .36, .02, '#e6dcff'], ['FUZZY CORE', .0, .30, '#ffe9b0']].forEach(([s, x, y, col], i) => { const k = frena((e - .35 - i * .3) / .25); if (k > 0) { g.globalAlpha = k; texto(s, cx + x * r + (i === 2 ? 170 : 0), cy + y * r, 42, col, 900); g.globalAlpha = 1; } });
}

// ------------------------------------------------------------ cuadro
window.__listo = document.fonts.load('800 60px Mont').then(() => { R.compile(es, cam); });
// Encuadre del planeta en la apertura; el final llega justo a este mismo encuadre en t = 0.
const apertura = (t) => ({ r: 760 * Math.exp(.10 * t + 1.9 * Math.pow(Math.max(0, t - .9) / 1.85, 3)), x: 560 - 20 * t, y: 640 - 60 * t, giro: .12 * t });
function luna(t, k) { // Ío, a media distancia
  const x = 175 - 46 * t, y = 470 - 26 * t, r = 74 + 13 * t; if (r < 5) return; g.save(); g.globalAlpha = k; const b = g.createRadialGradient(x - r * .4, y - r * .4, 0, x, y, r * 1.05); b.addColorStop(0, '#fff3b0'); b.addColorStop(.5, '#dba93f'); b.addColorStop(1, '#3a2208'); g.fillStyle = b; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.clip(); for (let i = 0; i < 16; i++) { g.fillStyle = i % 3 ? 'rgba(150,70,20,.5)' : 'rgba(255,250,215,.45)'; g.beginPath(); g.ellipse(x + (azar(i) - .5) * 1.8 * r, y + (azar(i + 4) - .5) * 1.8 * r, r * .17 * (.4 + azar(i + 2)), r * .11 * (.4 + azar(i + 3)), i, 0, 7); g.fill(); } g.restore(); }
function cayendo(t, k) { // Orion cayendo hacia el planeta, visto de cerca
  const b = 1.55 * k; orion(570 + 24 * Math.sin(t * 2.2), 850 + 26 * Math.sin(t * 3), b, -.42 + .16 * Math.sin(t * 2.6), 'vuela', 'crash', t, .35); }
window.__cuadro = (t) => {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const n = t >= K.corte ? 0 : NIVEL.filter(q => t >= q[0]).length, corte = t >= K.corte && t < K.cae, vuelve = t >= K.cae, abre = t < K.choque;
  const e = abre ? t : corte ? t - K.corte : vuelve ? t - K.cae : n ? t - NIVEL[n - 1][0] : t - K.choque;
  U.t.value = t; U.e.value = e; U.luz.value = 0; U.corte.value = 0;
  let sac = .0;
  if (abre) { const a = apertura(t); U.modo.value = 0; U.r.value = a.r; U.c.value.set(a.x, a.y); U.giro.value = a.giro; sac = 4 + 14 * suave(1.4, 2.7, t); }
  else if (corte) { const k = frena(e / .9); U.modo.value = 0; U.corte.value = 1; U.r.value = mez(3200, 500, k) - 14 * e; U.c.value.set(540 + 8 * Math.sin(t), H - 880); U.giro.value = -.9 + .25 * e; sac = 3; }
  else if (vuelve) { const d = K.fin - K.cae, k = cl(e / d), f = apertura(t - K.fin); U.modo.value = 0; const q = suave(0, .8, k); U.corte.value = 1 - suave(0, .35, k); U.r.value = mez(468, f.r, q); U.c.value.set(mez(540, f.x, q), mez(H - 880, f.y, q)); U.giro.value = mez(-.3, f.giro, suave(0, .9, k)); sac = 4 * q; }
  else { U.modo.value = n ? n + 1 : 1; sac = (n ? 5 : 20 * Math.exp(-e * .5)) + 26 * Math.exp(-e * 5) + (n === 5 ? 5 : 0); }
  if (n === 1) U.luz.value = cl(destello(e), 0, 1.3);
  if (n === 4) U.luz.value = .5 + .5 * Math.sin(t * 23) * Math.sin(t * 7);
  if (n === 2) sac += 24 * Math.exp(-Math.abs(t - K.muere - .1) * 5);
  R.render(es, cam);
  // Cámara: deriva y giro continuos, más el temblor de cada golpe.
  g.save(); g.translate(W / 2 + Math.sin(t * 1.3) * 14 + sac * Math.sin(t * 61), H / 2 + Math.cos(t * 1.1) * 14 + sac * Math.cos(t * 53));
  g.rotate(Math.sin(t * .9) * (abre || vuelve ? .0 : .022)); const zz = 1.075 + (n || corte ? .02 * e : 0); g.scale(zz, zz); g.translate(-W / 2, -H / 2); g.drawImage(R.domElement, 0, 0);
  const mx = Math.sin(t * 1.7), my = Math.sin(t * 2.3);
  if (abre || vuelve) {
    const k = vuelve ? suave(.15, .75, e / (K.fin - K.cae)) : 1, ph = vuelve ? t - K.fin : t;
    g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 40; i++) { const f = (ph * (1.1 + azar(i)) + azar(i + 5) + 9) % 1, x = azar(i + 2) * W, y = mez(H + 200, -300, f); g.strokeStyle = `rgba(255,225,190,${.30 * k * Math.sin(f * 3.14)})`; g.lineWidth = 2 + 5 * azar(i + 3); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 180); g.stroke(); } g.restore();
    luna(ph, vuelve ? suave(.35, .7, e / (K.fin - K.cae)) : 1);
    if (k > 0) cayendo(ph, mez(.12, 1, k)); if (abre) fuego(570, 850, t, suave(1.0, 2.6, t));
  }
  if (!abre && !vuelve && !corte && n === 0) { delante(t, '255,226,180', 1.9, .5, 12); fuego(540 + 30 * mx, 850 + 20 * my, t, 1 - .25 * k01(e / 4)); orion(540 + 30 * mx, 850 + 20 * my, 1.5, .18 * Math.sin(t * 4), 'face', 'crash', t, .25); }
  if (n === 1) {
    everest(760, 1190, 150, suave(2.3, 2.6, e)); RAYOS.forEach(([a, x0, y0, x1, y1], i) => { const f = e - a; if (f >= 0 && f < .55) rayo(x0, y0, x1, y1, i * 31 + 5, Math.exp(-f * 3.2) * (.75 + .25 * Math.cos(f * 60)), 17); });
    orion(330 + 30 * mx, mez(560, 900, frena(e / .8)) + 26 * my, 1.12, .55 + .22 * mx, 'vuela', 'crash', t, -.3); delante(t, '70,58,92', 1.1, .7);
  }
  if (n === 2) {
    const m = frena((t - K.muere) / .22), baja = Math.max(0, t - K.muere - .35); g.save(); g.globalAlpha = 1; sonda(710 + 14 * mx, mez(300, 1010, frena(e / .9)) - 60 * my * .3 + 260 * baja * baja, 1.12, t, m); g.restore();
    if (m > 0 && t < K.muere + .6) { const f = (t - K.muere) / .6; g.strokeStyle = `rgba(255,235,200,${1 - f})`; g.lineWidth = 16 * (1 - f) + 2; g.beginPath(); g.arc(710, 1010, 60 + 420 * f, 0, 7); g.stroke(); for (let i = 0; i < 26; i++) { const a = azar(i) * 6.28, d = f * (160 + 420 * azar(i + 3)); mancha(710 + Math.cos(a) * d, 1010 + Math.sin(a) * d, 26 * (1 - f) + 6, i % 2 ? '255,190,90' : '255,250,220', .9 * (1 - f)); } }
    orion(265 + 24 * mx, 860 + 26 * my, 1.18, -.18 + .1 * mx, 'face', 'crash', t, .5); delante(t, '88,34,14', 1.0, .72);
  }
  if (n === 3) { gotas(t, 0); orion(540 + 40 * mx, mez(600, 870, frena(e / .9)) + 26 * my, 1.42, .5 * Math.sin(t * 1.1) + .2, 'vuela', 'crash', t, .5 * Math.sin(t)); delante(t, '6,60,84', .7, .7, 7); }
  if (n === 4) {
    for (let i = 0; i < 4; i++) { const c = Math.floor(t * 7) + i * 17, f = (t * 7) % 1; if (azar(c) > .35) rayo(azar(c + 1) * W, 480 + 300 * azar(c + 2), azar(c + 3) * W, 1100 + 300 * azar(c + 4), c, 1 - f, 7, '190,150,255'); }
    orion(540 + 40 * mx, 930 + 26 * my, 1.42, -.35 * Math.sin(t * 1.3), 'face', 'crash', t, .4 * Math.sin(t * 1.4)); gotas(t, 1); delante(t, '40,28,78', .8, .6, 6);
  }
  if (n === 5) {
    solecito(800 + 10 * mx, 860 + 12 * my, 150, t, frena((e - 1.7) / .3)); g.save(); g.globalCompositeOperation = 'lighter'; mancha(400, 930, 420, '255,230,170', .55); g.restore();
    orion(mez(540, 330, suave(1.5, 1.9, e)) + 20 * mx, 930 + 22 * my, 1.4, .16 * Math.sin(t * 2), 'face', 'crash', t, .3); delante(t, '255,120,30', 1.2, .55); for (let i = 0; i < 40; i++) { const f = (t * (.6 + azar(i)) + azar(i + 5)) % 1; mancha(azar(i + 2) * W, mez(H + 40, -40, f), 8 + 12 * azar(i), '255,250,210', .9); }
  }
  if (corte) { const cy = 880; orion(540, mez(-300, 880, frena(e / 1.1)) , .20 + .02 * Math.sin(t * 5), t * 2.2, 'vuela', 'crash', t, .3);
    g.strokeStyle = '#fff'; g.lineWidth = 6; const k = suave(.9, 1.2, e); if (k > 0) { g.globalAlpha = k; g.beginPath(); g.arc(540, cy, 86 + 8 * Math.sin(t * 7), 0, 7); g.stroke(); g.globalAlpha = 1; }
    capas(t, e); delante(t, '30,40,80', .35, .55, 6); }
  g.restore();
  if (corte && t > K.corte + 1.45) { const q = t - K.corte - 1.45, s = 1 + .8 * Math.exp(-q * 10); g.save(); g.translate(W / 2, 270); g.rotate(-.05); g.scale(s, s); g.globalAlpha = cl(q * 8); texto('NO GROUND', 0, 30, 128, '#ff5a3b'); g.restore(); g.globalAlpha = 1; }
  // Golpes de luz: el choque con las nubes y la entrada de cada nivel.
  for (const [a, d, col] of [[K.choque, .45, '255,240,210'], ...NIVEL.map(q => [q[0], .18, '255,255,255']), [K.corte, .22, '255,240,200']]) { const f = t - a; if (f >= 0 && f < d) { g.fillStyle = `rgba(${col},${.8 * (1 - f / d)})`; g.fillRect(0, 0, W, H); } }
  marcador(t); if (!corte && !vuelve && n === 0 && !abre) { const q = t - 3.75; if (q > 0) { const s = 1 + .5 * Math.exp(-q * 9); g.save(); g.translate(W / 2, 290); g.scale(s, s); texto('100,000+ MPH', 0, 30, 118, '#ffd23f'); g.restore(); } }
  subtitulos(t);
};
function k01(x) { return cl(x); }
})();
