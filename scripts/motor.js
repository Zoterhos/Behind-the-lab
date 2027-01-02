// Motor de video para redes. Se inyecta en el HTML del elenco y usa solo su
// función drawCharacter (los personajes), nunca las fichas, textos ni colores
// de la hoja de diseño. Python le pasa una línea de tiempo y pide cuadros con
// __cuadro(t).
(() => {
  let W = 1080, H = 1920, TL = null;

  // El saldo que lleva cada personaje sobre la cabeza lo marca la historia:
  // copiamos drawCharacter cambiando solo el color de esa etiqueta.
  let fuente = drawCharacter.toString()
    .replace("ctx.strokeStyle=char.accent;ctx.lineWidth=2;drawRoundedRect(-72", "ctx.strokeStyle=(char.tickerColor||char.accent);ctx.lineWidth=2;drawRoundedRect(-72")
    .replace("ctx.fillStyle=char.accent;ctx.font='bold 12px", "ctx.fillStyle=(char.tickerColor||char.accent);ctx.font='bold 12px");
  // Rostros: la cabeza y el pelo los dibuja rostros.js (ver ahí el porqué).
  const PARCHES = [
    ["ctx.fillStyle=char.skin;drawRoundedRect(-14,-314,28,30,8);ctx.fill();drawRoundedRect(-36,-388,72,82,24);ctx.fill();", "__cabeza(char);"],
    [/if\(char\.id===2\)\{ctx\.fillStyle='rgba\(15,23,42,\.42\)'[\s\S]*?ctx\.closePath\(\);ctx\.fill\(\);\}/, ""],
    ["ctx.fillStyle='rgba(0,0,0,.18)';ctx.beginPath();ctx.moveTo(4,-388);ctx.lineTo(36,-388);ctx.lineTo(36,-306);ctx.lineTo(4,-306);ctx.closePath();ctx.fill();", ""],
    [/ctx\.fillStyle=char\.hair;if\(char\.hairStyle==='slick'\)[\s\S]*?(?=const eyeY)/, "__pelo(char);\n"],
  ];
  if (window.__cabeza) for (const [a, b] of PARCHES) {
    const antes = fuente;
    fuente = fuente.replace(a, b);
    if (fuente === antes) throw new Error('No se pudo mejorar el rostro: el dibujo del elenco cambió (' + String(a).slice(0, 40) + ')');
  }
  // Behind The Lab: sin el letrero de encima de cada personaje (MIKE, 21-dic).
  const sinLetrero = fuente.replace(/const badgeY=[\s\S]*?ctx\.fillText\(char\.ticker,0,badgeY-4\);/, '');
  if (sinLetrero === fuente) throw new Error('No se encontró el letrero del personaje en el elenco');
  fuente = sinLetrero;
  window.drawCharacter = eval('(' + fuente + ')');
  // Personajes ya pasados a 3D (personaje3d.js): mismo sitio y escala que el dibujo 2D.
  const dibujo2D = window.drawCharacter;
  window.drawCharacter = (ch, cx, cy, s, spot) => {
    if (window.PERS3D && PERS3D.tiene(ch)) {
      return PERS3D.dibujar(ctx, ch, cx, cy, s, { mood: currentMood, t: time, pose: window.__pose3d, camina: window.__camina3d, giro: window.__giro3d });
    }
    return dibujo2D(ch, cx, cy, s, spot);
  };
  const ORIGINAL = CAST.map((c) => c.ticker);
  const dinero = (v) => (v < 0 ? '-' : '') + '$' + Math.round(Math.abs(v)).toLocaleString('en-US');

  window.__configurar = (tl) => {
    // Traduce las etiquetas originales del elenco (p. ej. "+14.8% ANUAL").
    const et = (tl.textos || {}).etiquetas || {};
    CAST.forEach((c, i) => { let x = ORIGINAL[i]; for (const [a, b] of Object.entries(et)) x = x.replace(a, b); ORIGINAL[i] = x; });
    TL = tl; W = tl.ancho; H = tl.alto; window.TEXTOS_VIDEO = tl.textos;
    canvas.width = W; canvas.height = H;
  };

  const rr = (x, y, w, h, r) => drawRoundedRect(x, y, w, h, r);
  const ease = (x) => 1 - Math.pow(1 - Math.min(Math.max(x, 0), 1), 3);
  const easeBack = (x) => { x = Math.min(Math.max(x, 0), 1); const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const rnd = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const PALETA = {
    win:     { a: '#06202a', b: '#03080f', luz: '56,225,255', linea: '56,225,255' },
    crash:   { a: '#2b0612', b: '#070103', luz: '255,77,109', linea: '255,77,109' },
    neutral: { a: '#0b1220', b: '#05080f', luz: '120,170,255', linea: '148,163,184' },
  };

  function fondo(mood, t, semilla, lugar) {
    const p = PALETA[mood] || PALETA.neutral;
    if (lugar && window.ESCENARIOS[lugar]) {
      window.ESCENARIOS[lugar](t, mood, W, H, H * .76);
      atmosfera(mood, t);
      return;
    }
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, p.a); g.addColorStop(1, p.b);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // Rayos giratorios (euforia) o pulso de alarma (pánico).
    ctx.save(); ctx.translate(W / 2, H * 0.42);
    if (mood === 'win') {
      ctx.rotate(t * 0.25);
      for (let i = 0; i < 18; i++) {
        ctx.rotate(Math.PI * 2 / 18);
        ctx.fillStyle = `rgba(${p.luz},${i % 2 ? .09 : .035})`;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-170, -2200); ctx.lineTo(170, -2200); ctx.closePath(); ctx.fill();
      }
    }
    const pulso = mood === 'crash' ? .35 + .25 * Math.sin(t * 9) : .25;
    const r = ctx.createRadialGradient(0, 0, 50, 0, 0, H * .7);
    r.addColorStop(0, `rgba(${p.luz},${pulso})`); r.addColorStop(1, 'transparent');
    ctx.fillStyle = r; ctx.fillRect(-W, -H, W * 2, H * 2);
    ctx.restore();

    // Gráfica de bolsa que se dibuja en vivo: sube en euforia, se desploma en pánico.
    const tendencia = mood === 'win' ? -1 : mood === 'crash' ? 1.4 : 0;
    const prog = Math.min(1, ((t % 3.2) / 2.4));
    ctx.save(); ctx.lineWidth = 9; ctx.lineJoin = 'round';
    ctx.strokeStyle = `rgba(${p.linea},.55)`; ctx.shadowColor = `rgba(${p.linea},.8)`; ctx.shadowBlur = 25;
    ctx.beginPath();
    const pasos = 26;
    for (let i = 0; i <= pasos * prog; i++) {
      const x = -40 + i * (W + 80) / pasos;
      const y = H * .55 + tendencia * (i / pasos - .5) * H * .35 + (rnd(semilla + i) - .5) * 140;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke(); ctx.restore();

    atmosfera(mood, t, true);
  }

  // Encima del escenario: billetes en euforia, flechas rojas y tinte en pánico.
  function atmosfera(mood, t, generico) {
    const p = PALETA[mood] || PALETA.neutral;
    // Haz de luz con polvo flotando: micro-movimiento constante en todas las escenas.
    ctx.save();
    const haz = ctx.createLinearGradient(W * .2, 0, W * .65, H);
    haz.addColorStop(0, 'rgba(200,240,255,.08)'); haz.addColorStop(1, 'rgba(200,240,255,0)');
    ctx.fillStyle = haz; ctx.beginPath(); ctx.moveTo(W * .15, 0); ctx.lineTo(W * .45, 0); ctx.lineTo(W * .9, H); ctx.lineTo(W * .35, H); ctx.fill();
    for (let i = 0; i < 46; i++) {
      const x = W * .2 + rnd(i * 9.1) * W * .6 + Math.sin(t * .4 + i) * 30;
      const y = (rnd(i * 4.7) * H + t * (8 + rnd(i) * 14)) % H;
      ctx.fillStyle = `rgba(210,245,255,${.25 + .35 * Math.abs(Math.sin(t * 1.3 + i))})`;
      ctx.beginPath(); ctx.arc(x, y, 1.5 + rnd(i * 2.2) * 2.5, 0, 7); ctx.fill();
    }
    ctx.restore();
    if (!generico) {
      if (mood === 'crash') { ctx.fillStyle = 'rgba(127,20,45,.22)'; ctx.fillRect(0, 0, W, H); }
      if (mood === 'win') { const r = ctx.createRadialGradient(W / 2, H * .45, 50, W / 2, H * .45, H * .6); r.addColorStop(0, 'rgba(56,225,255,.16)'); r.addColorStop(1, 'transparent'); ctx.fillStyle = r; ctx.fillRect(0, 0, W, H); }
      if (mood === 'neutral') return;
    }
    const n = mood === 'neutral' ? 10 : generico ? 26 : 14;
    for (let i = 0; i < n; i++) {
      const vel = 260 + rnd(i * 3.1) * 520;
      const x = rnd(i * 7.7) * W;
      const y = ((rnd(i * 1.3) * (H + 300) + t * vel) % (H + 300)) - 150;
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * (rnd(i) - .5) * 4 + i);
      const esc = .7 + rnd(i * 5.5) * .9;
      ctx.scale(esc, esc);
      if (mood === 'crash') {
        // Esquirlas incandescentes que caen: peligro.
        ctx.fillStyle = 'rgba(255,90,90,.6)';
        ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(9, 0); ctx.lineTo(0, 26); ctx.lineTo(-9, 0); ctx.closePath(); ctx.fill();
      } else {
        // Destello de estrella de cuatro puntas: descubrimiento.
        const a = mood === 'win' ? .8 : .25;
        ctx.fillStyle = `rgba(160,240,255,${a})`;
        ctx.beginPath();
        for (let q = 0; q < 8; q++) { const r = q % 2 ? 7 : 30, an = q * Math.PI / 4; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); }
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fill();
      }
      ctx.restore();
    }
  }

  // ---- Viaje continuo al fondo del mar (Behind The Lab, estilo de la referencia):
  // una sola toma; la cámara baja de una parada a otra mientras la voz avanza.
  const YM = (d) => 1500 * Math.log10(1 + Math.max(d, 0) / 40);  // profundidad -> mundo (px)
  function profundidadEn(t) {
    const ps = (TL.viaje && TL.viaje.paradas) || [];
    let d = 0;
    for (const p of ps) {
      const k = ease((t - (p.inicio - .9)) / 1.5);  // baja en 1.5 s y llega cuando lo dice la voz
      if (k <= 0) break;
      d = d + (p.valor - d) * k;
    }
    return d;
  }
  function colorAgua(d) {
    const tramos = [[0, [47, 166, 217]], [200, [20, 90, 143]], [1000, [6, 26, 51]], [4000, [2, 8, 20]], [11000, [1, 3, 9]]];
    for (let i = 1; i < tramos.length; i++) {
      const [d0, c0] = tramos[i - 1], [d1, c1] = tramos[i];
      if (d <= d1) { const f = Math.max(0, (d - d0) / (d1 - d0)); return c0.map((c, j) => Math.round(c + (c1[j] - c) * f)); }
    }
    return tramos[tramos.length - 1][1];
  }
  const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  function pez(x, y, s, color, t, dir = 1) {
    ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s); ctx.rotate(Math.sin(t * 3) * .05);
    ctx.beginPath(); ctx.ellipse(0, 0, 40, 18, 0, 0, 7); ctx.fillStyle = color; ctx.fill(); contorno(4);
    ctx.beginPath(); ctx.moveTo(-36, 0); ctx.lineTo(-62, -18 + Math.sin(t * 9) * 4); ctx.lineTo(-62, 18 + Math.sin(t * 9) * 4); ctx.closePath(); ctx.fill(); contorno(4);
    ctx.beginPath(); ctx.arc(20, -4, 5, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.beginPath(); ctx.arc(21, -4, 2.5, 0, 7); ctx.fillStyle = TINTA; ctx.fill();
    ctx.restore();
  }
  function medusa(x, y, s, t, i) {
    ctx.save(); ctx.translate(x, y + Math.sin(t * 1.5 + i) * 14); ctx.scale(s, s);
    halo(0, 0, 90, '255,95,184', .35);
    ctx.beginPath(); ctx.arc(0, 0, 40, Math.PI, 0); ctx.quadraticCurveTo(0, 14 + Math.sin(t * 3 + i) * 5, -40, 0);
    ctx.fillStyle = 'rgba(255,140,210,.75)'; ctx.fill(); contorno(4);
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,170,220,.8)';
    for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(k * 10, 6); for (let j = 1; j < 8; j++) ctx.lineTo(k * 10 + Math.sin(t * 3 + j + k) * 6, 6 + j * 12); ctx.stroke(); }
    ctx.restore();
  }
  function rape(x, y, s, t) {  // pez abisal con señuelo de luz
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const lx = 70 + Math.sin(t * 2) * 6, ly = -95;
    halo(lx, ly, 120, '160,255,230', .7);
    ctx.beginPath(); ctx.moveTo(30, -40); ctx.quadraticCurveTo(60, -110, lx, ly); ctx.lineWidth = 4; ctx.strokeStyle = '#3a3f55'; ctx.stroke();
    ctx.beginPath(); ctx.arc(lx, ly, 9, 0, 7); ctx.fillStyle = '#c8fff2'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, 0, 80, 58, 0, 0, 7); ctx.fillStyle = '#2b3047'; ctx.fill(); contorno(5);
    ctx.beginPath(); ctx.moveTo(30, 18); ctx.lineTo(80, 4); ctx.lineTo(70, 40); ctx.closePath(); ctx.fillStyle = '#12141f'; ctx.fill();
    ctx.fillStyle = '#eef4fa';
    for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(38 + k * 8, 14 + k * 2); ctx.lineTo(42 + k * 8, 26 + k * 2); ctx.lineTo(46 + k * 8, 13 + k * 2); ctx.fill(); }
    ctx.beginPath(); ctx.arc(30, -14, 11, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.beginPath(); ctx.arc(32, -14, 5, 0, 7); ctx.fillStyle = TINTA; ctx.fill();
    ctx.restore();
  }
  function ballena(x, y, s, t) {
    ctx.save(); ctx.translate(x + Math.sin(t * .4) * 30, y); ctx.scale(s, s);
    ctx.beginPath(); ctx.moveTo(-260, 10); ctx.quadraticCurveTo(-240, -90, 40, -80); ctx.quadraticCurveTo(200, -70, 240, 0);
    ctx.quadraticCurveTo(200, 60, 0, 60); ctx.quadraticCurveTo(-200, 60, -260, 10); ctx.closePath();
    ctx.fillStyle = 'rgba(30,60,95,.9)'; ctx.fill(); contorno(5);
    ctx.beginPath(); ctx.moveTo(230, 0); ctx.lineTo(320, -60 + Math.sin(t * 2) * 12); ctx.lineTo(300, 0); ctx.lineTo(320, 60 + Math.sin(t * 2) * 12); ctx.closePath(); ctx.fill(); contorno(5);
    ctx.beginPath(); ctx.arc(-200, -10, 7, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.restore();
  }
  function oceano(t, cam) {
    const yc = YM(cam), yAt = (d) => H * .45 + (YM(d) - yc);
    const arriba = colorAgua(Math.max(cam - 150, 0)), abajo = colorAgua(cam + 300);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, rgb(arriba)); g.addColorStop(1, rgb(abajo));
    ctx.fillStyle = g; ctx.fillRect(-W, -H, W * 3, H * 3);
    // Superficie: cielo, sol y olas.
    const ys = yAt(0) - H * .2;
    if (ys > -H) {
      const cielo = ctx.createLinearGradient(0, ys - H, 0, ys);
      cielo.addColorStop(0, '#7fd3ff'); cielo.addColorStop(1, '#d9f3ff');
      ctx.fillStyle = cielo; ctx.fillRect(-W, ys - H * 2, W * 3, H * 2);
      dibSol(W * .78, ys - 230, 70, t);
      ctx.beginPath(); ctx.moveTo(-W, ys);
      for (let x = -W; x <= W * 2; x += 20) ctx.lineTo(x, ys + Math.sin(x * .02 + t * 2.2) * 14);
      ctx.lineTo(W * 2, ys + 60); ctx.lineTo(-W, ys + 60); ctx.closePath();
      ctx.fillStyle = '#4fc0ec'; ctx.fill(); contorno(6);
    }
    // Rayos de sol que se apagan con la profundidad.
    const luz = Math.max(0, 1 - cam / 260);
    if (luz > 0) {
      ctx.save(); ctx.globalAlpha = .22 * luz;
      for (let i = 0; i < 7; i++) {
        const x0 = W * (.1 + i * .14) + Math.sin(t * .5 + i) * 30;
        const gr = ctx.createLinearGradient(0, ys, 0, ys + H * 1.2);
        gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(1, 'rgba(255,255,230,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x0, ys); ctx.lineTo(x0 + 50, ys); ctx.lineTo(x0 + 220, ys + H * 1.4); ctx.lineTo(x0 + 60, ys + H * 1.4); ctx.fill();
      }
      ctx.restore();
    }
    // Vida según la profundidad (cada animal vive a su profundidad real aproximada).
    for (let i = 0; i < 4; i++) pez(W * (.15 + i * .22) + Math.sin(t * .7 + i) * 50, yAt(40 + i * 15), .9, ['#ffd23f', '#ff8a3d', '#38e1ff', '#ffd23f'][i], t + i, i % 2 ? -1 : 1);
    ballena(W * .3, yAt(320), 1.1, t);
    for (let i = 0; i < 4; i++) medusa(W * (.15 + i * .25), yAt(800 + i * 180), .9 + (i % 2) * .3, t, i);
    rape(W * .26, yAt(1700), 1.15, t);
    medusa(W * .82, yAt(2600), 1.1, t, 7);
    rape(W * .75, yAt(5200), .9, t + 2);
    // Fondo de la fosa.
    const yf = yAt(10935) + H * .38;
    if (yf < H * 2) {
      ctx.beginPath(); ctx.moveTo(-W, yf);
      for (let x = -W; x <= W * 2; x += 40) ctx.lineTo(x, yf + Math.sin(x * .013) * 30);
      ctx.lineTo(W * 2, yf + H); ctx.lineTo(-W, yf + H); ctx.closePath();
      ctx.fillStyle = '#1a1712'; ctx.fill(); contorno(6);
      for (let i = 0; i < 6; i++) { const x = W * (.08 + i * .17); ctx.beginPath(); ctx.moveTo(x, yf + 10); ctx.quadraticCurveTo(x + Math.sin(t + i) * 14, yf - 50, x + 6, yf - 90); ctx.lineWidth = 9; ctx.strokeStyle = '#d8d2c4'; ctx.stroke(); ctx.beginPath(); ctx.arc(x + 6, yf - 92, 9, 0, 7); ctx.fillStyle = '#ff4d6d'; ctx.fill(); }
    }
    // Nieve marina: sube cuando la cámara baja (da la sensación de descenso).
    for (let i = 0; i < 70; i++) {
      const x = rnd(i * 3.3) * W + Math.sin(t * .6 + i) * 12;
      const y = ((rnd(i * 7.1) * H - (YM(cam) * .9) - t * 18) % H + H) % H;
      ctx.fillStyle = `rgba(230,245,255,${.25 + .35 * rnd(i)})`;
      ctx.beginPath(); ctx.arc(x, y, 1.5 + rnd(i * 1.7) * 3, 0, 7); ctx.fill();
    }
    // Viñeta de oscuridad que se cierra al bajar.
    const os = Math.min(.85, cam / 4000);
    const v = ctx.createRadialGradient(W / 2, H * .62, W * .25, W / 2, H * .62, H * .75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${os})`);
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }
  function indicadorProfundidad(t) {
    const ps = (TL.viaje && TL.viaje.paradas) || [];
    if (!ps.length || t < ps[0].inicio - .9) return;
    const d = profundidadEn(t), a = Math.min(1, (t - (ps[0].inicio - .9)) / .3);
    const texto = '▼ ' + Math.round(d).toLocaleString('en-US') + ' M';
    ctx.save(); ctx.globalAlpha = a; ctx.translate(W / 2, H * .95);
    ctx.font = '900 66px Montserrat, sans-serif';
    const ancho = Math.max(ctx.measureText('▼ 10,935 M').width + 80, 420), alto = 104;
    rr(-ancho / 2, -alto / 2, ancho, alto, 20); ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = TINTA; ctx.stroke();
    ctx.fillStyle = TINTA; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(texto, 0, 4);
    ctx.restore();
  }

  // Dónde va cada personaje según el tipo de plano.
  function colocar(plano) {
    const cs = plano.personajes;
    const an = window.MUNDO3D && MUNDO3D.ancla;
    if (an && (plano.lugar.startsWith('planeta') || plano.lugar === 'sahara_agua')) {
      // Diminuto, de pie sobre el planeta: la escala cuenta el chiste.
      return cs.map((c, i) => ({ c, x: an.x + (i - (cs.length - 1) / 2) * 120, y: an.y + 6, s: an.s || .6, fijo: true }));
    }
    if (TL.viaje) {
      const s = cs.length > 1 ? 1.25 : 1.4;
      return cs.map((c, i) => ({ c, x: cs.length > 1 ? W * (.32 + .36 * i) : W / 2, y: H * .9, s }));
    }
    if (plano.tipo === 'primer') {
      const c = cs[plano.foco % cs.length];
      return [{ c, x: W / 2, y: H * .30 + 400 * 3.7, s: 3.7 }];
    }
    // Behind The Lab: el visual va arriba y los subtítulos al centro; los personajes,
    // de cuerpo entero en la mitad de abajo.
    if (plano.tipo === 'medio') {
      const c = cs[plano.foco % cs.length];
      return [{ c, x: W / 2, y: H * .965, s: 1.75 }];
    }
    const n = cs.length, s = n === 1 ? 1.75 : n === 2 ? 1.65 : n === 3 ? 1.4 : .95;
    const margen = n === 2 ? W * .28 : W / (n + 1);
    return cs.map((c, i) => ({ c, x: n === 1 ? W / 2 : margen + i * (W - 2 * margen) / (n - 1), y: H * .965, s }));
  }

  function personajes(plano, t, local, empuje = 0) {
    const dur = plano.fin - plano.inicio, k = ease(local / dur);
    let zoom = 1, dx = 0, dy = 0;
    if (plano.mov === 'acercar') zoom = 1 + .14 * k;
    if (plano.mov === 'alejar') zoom = 1.16 - .14 * k;
    if (plano.mov === 'izquierda') { dx = 70 - 140 * k; zoom = 1.06; }
    if (plano.mov === 'derecha') { dx = -70 + 140 * k; zoom = 1.06; }
    if (plano.mov === 'subir') { dy = 60 - 120 * k; zoom = 1.05; }
    // Respiración de cámara: nunca queda quieta del todo.
    dx += Math.sin(t * .7 + plano.semilla) * 8; dy += Math.cos(t * .55 + plano.semilla) * 6;
    // El escenario se mueve la mitad que los personajes: da profundidad.
    ctx.save();
    const zf = (1 + (zoom - 1) * .5) * (1 + .12 * empuje);
    ctx.translate(W / 2 + dx * .4, H / 2 + dy * .4); ctx.scale(zf, zf); ctx.translate(-W / 2, -H / 2);
    const es3d = window.MUNDO3D && MUNDO3D.escenarios.includes(plano.lugar);
    if (TL.viaje) oceano(t, profundidadEn(t));
    else if (es3d) {
      MUNDO3D.dibujar(ctx, plano.lugar, t, t - plano.escena_inicio, W, H, { arranque: plano.arranque });
      efectos3d(plano, t, t - plano.escena_inicio);
    } else fondo(plano.mood, t, plano.semilla, plano.lugar);
    if (!TL.viaje) for (const v of TL.visuales || []) if (v.escena === plano.escena) visual(v, t);
    ctx.restore();

    ctx.save();
    const zc = zoom * (1 + .32 * empuje);  // en el empuje parallax los personajes llegan más rápido
    ctx.translate(W / 2 + dx, H / 2 + dy + 120 * empuje); ctx.scale(zc, zc); ctx.translate(-W / 2, -H / 2);
    const desdeEscena = t - plano.escena_inicio;
    // Escenas en que manda el planeta: nadie delante, un solo foco.
    if (/^((tam|era|pod)_.*|duelo_eras|duelo_poder|planeta_(volcan|fulgor|roza|ruleta)|fosa_(grieta|pesas|implosion)|orb_(grieta|moneda|estacion|reentrada|rompe))$/.test(plano.lugar || '')) { ctx.restore(); return; }
    const lista = colocar(plano);
    lista.forEach(({ c, x, y, s }, i) => {
      currentMood = c.mood;
      const ch = CAST[Number(c.id)];
      if (c.saldo != null) {
        // La cifra corre del saldo anterior al nuevo al empezar la escena.
        const v = c.antes + (c.saldo - c.antes) * ease(desdeEscena / 1.2);
        ch.ticker = dinero(v);
        ch.tickerColor = v < 0 ? '#ef4444' : c.saldo > c.antes ? '#22c55e' : c.saldo < c.antes ? '#f97316' : null;
      } else { ch.ticker = ORIGINAL[Number(c.id)]; ch.tickerColor = null; }
      // Al empezar la escena entran caminando desde los lados.
      const k = TL.viaje || plano.entra === false || /^duelo_/.test(plano.lugar || '') || lista[0].fijo || plano.escena_inicio < .05 ? 1 : ease(desdeEscena / .7);
      const lado = lista.length === 1 ? (plano.dir > 0 ? 1 : -1) : (i < lista.length / 2 ? -1 : 1);
      let px = x + (1 - k) * lado * W * .75, py = y;
      if (k < 1) py -= Math.abs(Math.sin(desdeEscena * 14)) * 28 * s;
      // Se pasean un poco por el escenario.
      if (plano.tipo === 'grupo') px += Math.sin(t * .9 + i * 2) * 35;
      if (TL.viaje) {
        // Nada: entra zambulléndose desde arriba y luego flota con un vaivén suave.
        px += Math.sin(t * .8 + i) * 22; py += Math.sin(t * 1.3 + i) * 12;
        if (t < 1.1) py -= (1 - ease(t / 1.1)) * H * .9;
        burbujas(px, py - 400 * s, t, i);
      }
      window.__entrando = k < 1;
      accion(c.accion, ch, px, py, s, t, local, plano, i);
    });
    ctx.restore();
  }

  // Efectos 2D encima de los escenarios 3D: chispas del frenazo, calor y nieve, rayas de viento.
  function efectos3d(plano, t, local) {
    const an = window.MUNDO3D && MUNDO3D.ancla;
    if (plano.lugar === 'planeta_para' && an && local > 1.15 && local < 2.4) {
      const f = (local - 1.15) / 1.25;
      for (let k = 0; k < 26; k++) {
        const a = -Math.PI * (.1 + .8 * rnd(k)), v = 300 + 500 * rnd(k * 3);
        const x = an.cx + Math.cos(a) * (an.cy - an.y) * 1.02, y = an.cy + Math.sin(a) * (an.cy - an.y) * 1.02;
        ctx.strokeStyle = `rgba(255,${180 + 60 * rnd(k)},60,${1 - f})`; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * v * f, y + Math.sin(a) * v * f); ctx.lineTo(x + Math.cos(a) * v * (f + .08), y + Math.sin(a) * v * (f + .08)); ctx.stroke();
      }
      ctx.save(); ctx.translate(an.cx, an.y - 120); ctx.rotate(-.12);
      ctx.font = '900 110px Montserrat, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 16; ctx.strokeStyle = TINTA;
      ctx.globalAlpha = Math.min(1, (local - 1.15) / .15) * (1 - Math.max(0, (local - 2.1) / .3));
      ctx.strokeText('SCREECH!', 0, 0); ctx.fillStyle = '#ffd23f'; ctx.fillText('SCREECH!', 0, 0);
      ctx.restore();
    }
    if (plano.lugar === 'planeta_colapso' && local > 1.3 && local < 1.9) {
      // Destello al colapsar el Sol.
      ctx.fillStyle = `rgba(255,240,200,${Math.max(0, .85 * (1 - (local - 1.3) / .6))})`; ctx.fillRect(-W, -H, W * 3, H * 3);
    }
    if (['tunel_rapido', 'tunel_veloz', 'tunel_lava'].includes(plano.lugar)) {
      // Rayas de velocidad que salen del centro.
      ctx.save(); ctx.translate(W / 2, H * .5); ctx.lineCap = 'round';
      for (let k = 0; k < 46; k++) {
        const f = (t * (1.6 + rnd(k)) + rnd(k * 5)) % 1, a = rnd(k * 3) * Math.PI * 2, r = 220 + 1000 * f * f;
        ctx.strokeStyle = `rgba(255,255,255,${.75 * f})`; ctx.lineWidth = 3 + 7 * f; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(Math.cos(a) * r * 1.25, Math.sin(a) * r * 1.25); ctx.stroke();
      }
      ctx.restore();
    }
    if (plano.lugar === 'tunel_centro' || plano.lugar === 'tunel_cero') {
      // Flechas que tiran hacia todos lados; en "cero" se encogen y desaparecen.
      const f = plano.lugar === 'tunel_cero' ? Math.max(0, 1 - ease((local - .1) / .8)) : ease(local / .5);
      for (let k = 0; k < 8 && f > .02; k++) {
        const a = k / 8 * Math.PI * 2 + .39, r = 345 + 28 * Math.sin(t * 9 + k);
        ctx.save(); ctx.translate(W / 2 + Math.cos(a) * r, H * .655 + Math.sin(a) * r * 1.1); ctx.rotate(a); ctx.scale(f, f);
        ctx.beginPath(); ctx.moveTo(-70, -24); ctx.lineTo(20, -24); ctx.lineTo(20, -62); ctx.lineTo(95, 0); ctx.lineTo(20, 62); ctx.lineTo(20, 24); ctx.lineTo(-70, 24); ctx.closePath();
        ctx.fillStyle = '#38E1FF'; ctx.fill(); ctx.lineWidth = 12; ctx.lineJoin = 'round'; ctx.strokeStyle = TINTA; ctx.stroke(); ctx.restore();
      }
    }
    if (plano.lugar === 'planeta_lunas_choque' && local > 2.05 && local < 2.7) {
      ctx.fillStyle = `rgba(255,245,215,${Math.max(0, .95 * (1 - (local - 2.05) / .65))})`; ctx.fillRect(-W, -H, W * 3, H * 3);
    }
    if (plano.lugar === 'fondo_marino') burbujas(W * .2, H * .95, t, 1), burbujas(W * .82, H * .9, t, 2);
    if (plano.lugar === 'planeta_impacto' && local > .3 && local < 1.1) {
      // Destello del choque.
      ctx.fillStyle = `rgba(255,250,225,${Math.max(0, 1 - (local - .3) / .8)})`; ctx.fillRect(-W, -H, W * 3, H * 3);
    }
    if (plano.lugar === 'planeta_dia' && an) {
      // Lado del sol: ondas de calor. Lado oscuro: copos de nieve.
      for (let k = 0; k < 5; k++) {
        const f = (t * .6 + k / 5) % 1;
        ctx.strokeStyle = `rgba(255,120,40,${.6 * (1 - f)})`; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(an.cx + 250, an.cy - 80, 80 + f * 260, -1.2, .6); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(230,245,255,.9)';
      for (let k = 0; k < 40; k++) {
        const x = an.cx - 520 + rnd(k) * 420 + Math.sin(t + k) * 15, y = ((rnd(k * 3) * H + t * 90) % (H * .7)) + H * .15;
        ctx.beginPath(); ctx.arc(x, y, 4 + 3 * rnd(k * 5), 0, 7); ctx.fill();
      }
    }
    if (plano.lugar === 'superficie_vuela' || plano.lugar === 'superficie_vacia') {
      // Rayas de viento a 1,600 km/h.
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineCap = 'round';
      for (let k = 0; k < 16; k++) {
        const y = H * (.15 + .7 * rnd(k * 7)), largo = 160 + 260 * rnd(k);
        const x = ((rnd(k * 3) * W * 2 + t * 2600) % (W * 2)) - W * .5;
        ctx.lineWidth = 4 + 5 * rnd(k * 9); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + largo, y); ctx.stroke();
      }
    }
  }

  // Globo de pensamiento con lo que imagina el personaje (aquí: agarrarse a un poste).
  function globo(g, t) {
    const local = t - g.inicio;
    if (local < 0 || t > g.fin) return;
    const k = easeBack(local / .35), cx = W * .5, cy = H * .38;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k);
    for (const [x, y, r] of [[-40, 300, 22], [-10, 250, 34]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); contorno(6); }
    ctx.beginPath();
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ctx.arc(Math.cos(a) * 250, Math.sin(a) * 170, 70, a - 1.2, a + 1.2); }
    ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill(); contorno(8);
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, 270, 190, 0, 0, 7); ctx.clip();
    // Dentro: el personaje abrazado a un poste, muy tranquilo.
    ctx.fillStyle = '#8a6a4a'; ctx.fillRect(30, -150, 26, 300); ctx.strokeStyle = TINTA; ctx.lineWidth = 6; ctx.strokeRect(30, -150, 26, 300);
    const ch = CAST[Number((TL.planos.find((p) => p.escena === g.escena) || TL.planos[0]).personajes[0].id)];
    currentMood = 'win';
    drawCharacter(ch, 0, 150 + Math.sin(t * 4) * 4, .62, true);
    ctx.restore();
    ctx.restore();
  }

  function burbujas(x, y, t, i) {
    for (let k = 0; k < 7; k++) {
      const f = (t * .7 + k / 7 + i * .3) % 1;
      ctx.beginPath(); ctx.arc(x + Math.sin(f * 9 + k) * 18, y - f * 380, 5 + k % 3 * 3, 0, 7);
      ctx.lineWidth = 3; ctx.strokeStyle = `rgba(220,245,255,${.8 * (1 - f)})`; ctx.stroke();
    }
  }

  // ---- Acciones: lo que hace cada personaje dentro del plano.
  function accion(nombre, ch, px, py, s, t, local, plano, i) {
    if (TL.viaje && (nombre === 'abatido' || nombre === 'llora')) nombre = 'suda';  // bajo el agua no hay nube de lluvia
    if (nombre === 'vuela') {
      // Sale disparado de lado dando vueltas, como un muñeco.
      const f = Math.min(1, Math.max(0, local - .3) / 1.1);
      ctx.save(); ctx.translate(px + f * f * W * 1.3, py - Math.sin(f * Math.PI) * 420 - f * 200);
      ctx.rotate(f * 9); ctx.translate(0, -200 * s);
      window.__pose3d = 'vuela'; drawCharacter(ch, 0, 200 * s, s, true); window.__pose3d = null; ctx.restore();
      return;
    }
    if (nombre === 'agarra') {
      // Se agarra a un poste que no aguanta: queda estirado como bandera con el viento.
      const tiron = Math.max(0, local - (plano.arranque || 99));
      const x = px - 120 + tiron * tiron * W * 1.6, y = py - Math.min(tiron * 3, 1) * 300;
      ctx.save(); ctx.translate(x, y - 320 * s); ctx.rotate(-Math.PI / 2 + .25 + Math.sin(t * 30) * .06 + tiron * 6);
      window.__pose3d = 'agarra'; drawCharacter(ch, 0, 320 * s, s, true); window.__pose3d = null; ctx.restore();
      return;
    }
    if (nombre === 'flota' || nombre === 'cae') {
      // Sin gravedad: sube despacio dando vueltas suaves. "cae": cuelga arriba y se estampa contra el suelo.
      const alto = nombre === 'flota' ? 110 + 150 * ease(local / 3) + Math.sin(t * 2) * 14 : local < .7 ? 420 * (1 - Math.pow(local / .7, 2)) : 0;
      const giro = nombre === 'flota' ? Math.sin(t * .9) * .22 : local < .7 ? .5 * (1 - local / .7) : 0;
      const plasta = nombre === 'cae' && local >= .7 ? 1 - .28 * Math.exp(-(local - .7) * 5) * Math.cos((local - .7) * 18) : 1;
      ctx.save(); ctx.translate(px, py - alto - 200 * s); ctx.rotate(giro); ctx.translate(0, 200 * s); ctx.scale(2 - plasta, plasta);
      window.__pose3d = nombre === 'flota' || local < .7 ? 'vuela' : null; window.__sinSombra = plano.lugar.startsWith('tunel'); drawCharacter(ch, 0, 0, s, true); window.__pose3d = null; window.__sinSombra = false; ctx.restore();
      return;
    }
    if (['asoma', 'brota', 'hunde'].includes(nombre)) {
      // En el pozo: "asoma" se agarra al borde y patalea, "brota" sale disparado, "hunde" se resbala y desaparece.
      const borde = (window.MUNDO3D && MUNDO3D.pozo ? MUNDO3D.pozo.y : H * .86) - 6, alto = 400 * s;
      const saca = nombre === 'brota' ? -.1 + 1.35 * Math.sin(Math.min(local / 1.5, 1) * Math.PI * .62) : nombre === 'hunde' ? .62 - .6 * Math.pow(Math.max(0, local - .55), 2) : .62 + .05 * Math.sin(t * 9);
      ctx.save(); ctx.beginPath(); ctx.rect(-W, -H, W * 3, H + borde); ctx.clip();
      ctx.translate(px + Math.sin(t * 11) * 8, borde + alto * (1 - saca)); ctx.rotate(Math.sin(t * 7) * .04);
      window.__pose3d = nombre === 'asoma' ? 'agarra' : 'vuela'; drawCharacter(ch, 0, 0, s, true); window.__pose3d = null; ctx.restore();
      return;
    }
    if (nombre === 'aplasta') {
      // La presión lo prensa a tirones: cada vez más bajo y más ancho.
      const f = ease((local - .15) / 1.1), q = 1 - .34 * f + .035 * Math.sin(t * 26) * f;
      ctx.save(); ctx.translate(px + Math.sin(t * 60) * 5, py); ctx.scale(1 + (1 - q) * .75, q); drawCharacter(ch, 0, 0, s, true); ctx.restore();
      return;
    }
    if (nombre === 'hierve') {
      // El agua de los ojos hierve: burbujas y vapor que salen de la cara.
      ctx.save(); ctx.translate(Math.sin(t * 60) * 4, 0); drawCharacter(ch, px, py, s, true); ctx.restore();
      for (let k = 0; k < 34; k++) {
        const f = (t * (.7 + .5 * rnd(k)) + rnd(k * 3)) % 1, l = k % 2 ? 1 : -1, x = px + l * (20 + 26 * f * rnd(k * 5)) * s + Math.sin(t * 6 + k) * 5 * s, y = py - 342 * s - f * 105 * s, r = (3 + 8 * rnd(k * 7)) * s * Math.sin(Math.min(1, f * 1.4) * Math.PI * .9 + .1);
        if (r <= .5) continue; ctx.globalAlpha = 1 - f * .6; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = 'rgba(170,228,255,.75)'; ctx.fill(); ctx.lineWidth = 2.2 * s; ctx.strokeStyle = '#eefaff'; ctx.stroke();
        ctx.beginPath(); ctx.arc(x - r * .3, y - r * .3, r * .25, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.globalAlpha = 1;
      }
      return;
    }
    if (nombre === 'congela') {
      // Tirita mientras un bloque de hielo le sube desde los pies.
      ctx.save(); ctx.translate(Math.sin(t * 70) * 5 * s, 0); drawCharacter(ch, px, py, s, true); ctx.restore();
      const f = ease((local - .25) / 1.2), al = 60 * s + 270 * s * f, an = 105 * s;
      ctx.save(); ctx.translate(px, py + 14); ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-an * 1.1, 0); ctx.lineTo(-an, -al * .8);
      [[-.72, -1.02], [-.4, -.9], [-.12, -1.08], [.2, -.93], [.5, -1.05], [.8, -.9]].forEach(([x, y]) => ctx.lineTo(x * an, y * al)); ctx.lineTo(an, -al * .75); ctx.lineTo(an * 1.1, 0); ctx.closePath();
      const q = ctx.createLinearGradient(-an, -al, an, 0); q.addColorStop(0, 'rgba(225,246,255,.86)'); q.addColorStop(.5, 'rgba(130,205,250,.62)'); q.addColorStop(1, 'rgba(80,160,230,.8)'); ctx.fillStyle = q; ctx.fill(); ctx.lineWidth = 9; ctx.strokeStyle = '#f4fcff'; ctx.stroke();
      ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(255,255,255,.85)'; for (const [a, b, c, d] of [[-.75, -.7, -.5, -.35], [-.55, -.75, -.42, -.55], [.35, -.3, .7, -.62]]) { ctx.beginPath(); ctx.moveTo(a * an, b * al); ctx.lineTo(c * an, d * al); ctx.stroke(); } ctx.restore(); return;
    }
    if (nombre === 'carga') {
      // El doble de peso: camina encorvado con otro igual a él sentado en los hombros.
      const paso = Math.abs(Math.sin(t * 6)), hunde = .9 - .05 * paso;
      ctx.save(); ctx.translate(px + Math.sin(t * 3) * 14, py); ctx.rotate(Math.sin(t * 3) * .03);
      drawCharacter(ch, 0, -330 * s * hunde + 105 * s, s * .62, true);
      ctx.scale(1.06, hunde); window.__camina3d = true; drawCharacter(ch, 0, 0, s, true); window.__camina3d = false; ctx.restore();
      return;
    }
    if (nombre === 'desmaya') {
      // Se levanta de golpe, se tambalea y cae redondo, con estrellitas.
      const f = Math.min(1, Math.max(0, (local - .9) / .45)), cae = f * f, bote = f >= 1 ? Math.abs(Math.sin((local - 1.35) * 10)) * 30 * Math.exp(-(local - 1.35) * 5) : 0;
      ctx.save(); ctx.translate(px + cae * 290 * s, py - bote - cae * 60 * s); ctx.rotate((f ? 0 : Math.sin(t * 7) * .09) - cae * 1.45);
      drawCharacter(ch, 0, 0, s, true); ctx.restore();
      if (f >= 1) for (let k = 0; k < 5; k++) {
        const a = t * 4 + k * Math.PI * 2 / 5, x = px - 135 * s + Math.cos(a) * 120 * s, y = py - 210 * s + Math.sin(a) * 34 * s;
        ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath();
        for (let q = 0; q < 10; q++) { const r = (q % 2 ? 12 : 28) * s, b = q * Math.PI / 5; ctx.lineTo(Math.cos(b) * r, Math.sin(b) * r); }
        ctx.closePath(); ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = TINTA; ctx.stroke(); ctx.restore();
      }
      return;
    }
    if (nombre === 'nada') {
      // Con el agua a la cintura: sube y baja con las olas, que tapan las piernas.
      const sube = ease(local / 2.2), base = py - 60 * s * sube + Math.sin(t * 2.4) * 14;
      ctx.save(); ctx.translate(px, base); ctx.rotate(Math.sin(t * 1.7) * .05); drawCharacter(ch, 0, 0, s, true); ctx.restore();
      const nivel = base - (30 + 155 * sube) * s;
      for (const [d, col] of [[0, 'rgba(47,159,224,.82)'], [70, 'rgba(24,110,190,.75)']]) {
        ctx.beginPath(); ctx.moveTo(-W, H * 2);
        for (let x = -W; x <= W * 2; x += 30) ctx.lineTo(x, nivel + d + Math.sin(x * .011 + t * 3 + d) * 16 + Math.sin(x * .023 - t * 2) * 8);
        ctx.lineTo(W * 2, H * 2); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
        if (!d) { ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke(); }
      }
      return;
    }
    const dur = plano.fin - plano.inicio;
    let sy = 1, rot = 0;
    if (nombre === 'camina') { px += (local / dur - .5) * 260 * (plano.dir || 1); py -= Math.abs(Math.sin(t * 9 + i)) * 16 * s; }
    if (nombre === 'salta') py -= Math.abs(Math.sin(t * 5.5 + i)) * 70 * s;
    if (nombre === 'tiembla') px += Math.sin(t * 70 + i) * 6 * s;
    if (nombre === 'abatido') { sy = .86; rot = -.06; }
    ctx.save(); ctx.translate(px, py); ctx.rotate(rot); ctx.scale(1, sy);
    window.__camina3d = nombre === 'camina' || window.__entrando;
    // Patinadora: gira sobre sí misma con los brazos abiertos, cada vez más despacio.
    if (nombre === 'patina') { window.__pose3d = 'patina'; window.__giro3d = 16 * (1 - Math.exp(-local * .75)); }
    drawCharacter(ch, 0, 0, s, true); window.__camina3d = false; window.__pose3d = null; window.__giro3d = 0;
    ctx.restore();
    const cabeza = py - 392 * s * sy + 12 * s;
    if (nombre === 'tira') {
      // Chispas de energía que salen de la mano.
      for (let k = 0; k < 10; k++) {
        const f = (t * 1.3 + k / 10) % 1, dir = k % 2 ? 1 : -1;
        const x = px + 60 * s + dir * f * 300 * s, y = py - 250 * s - Math.sin(f * Math.PI) * 260 * s + f * 120 * s;
        ctx.save(); ctx.translate(x, y); ctx.rotate(f * 6 * dir); ctx.globalAlpha = 1 - f * .7;
        ctx.fillStyle = '#9ef3ff';
        ctx.beginPath();
        for (let q = 0; q < 8; q++) { const r = (q % 2 ? 5 : 20) * s, an = q * Math.PI / 4; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); }
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }
    if (nombre === 'late') {
      // El corazón late a lo bruto en el pecho para subir la sangre.
      const l = Math.pow(Math.abs(Math.sin(t * 5.2)), 6), r = (30 + 13 * l) * s;
      ctx.save(); ctx.translate(px + 8 * s, py - 268 * s);
      for (let k = 0; k < 2; k++) { const f = (t * 1.65 + k / 2) % 1; ctx.beginPath(); ctx.arc(0, 0, (45 + f * 90) * s, 0, 7); ctx.lineWidth = 7; ctx.strokeStyle = `rgba(255,70,90,${.8 * (1 - f)})`; ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(0, r); ctx.bezierCurveTo(-r * 1.9, -r * .1, -r * .95, -r * 1.35, 0, -r * .45); ctx.bezierCurveTo(r * .95, -r * 1.35, r * 1.9, -r * .1, 0, r); ctx.closePath();
      ctx.fillStyle = '#ff2e4d'; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = TINTA; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(-r * .5, -r * .5, r * .2, r * .13, -.6, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fill(); ctx.restore();
    }
    if (nombre === 'llora') {
      ctx.fillStyle = '#60a5fa';
      for (const lado of [-1, 1]) for (let k = 0; k < 4; k++) {
        const f = (t * 1.6 + k / 4 + (lado > 0 ? .12 : 0)) % 1;
        ctx.globalAlpha = 1 - f;
        ctx.beginPath(); ctx.ellipse(px + lado * 17 * s, cabeza + 10 * s + f * 150 * s, 5 * s, 8 * s, 0, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    if (nombre === 'suda') {
      ctx.fillStyle = '#bae6fd';
      for (let k = 0; k < 5; k++) {
        const f = (t * 1.8 + k / 5) % 1, lado = k % 2 ? 1 : -1;
        ctx.globalAlpha = 1 - f;
        ctx.beginPath(); ctx.ellipse(px + lado * (45 + f * 50) * s, cabeza - 40 * s + f * 60 * s, 6 * s, 10 * s, lado * .4, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    if (nombre === 'abatido') {
      // Nube de lluvia sobre la cabeza.
      const cx = px, cy = cabeza - 190 * s;
      ctx.fillStyle = '#475569';
      [[-50, 0, 45], [0, -25, 55], [50, 0, 45], [0, 15, 50]].forEach(([dx, dy, r]) => { ctx.beginPath(); ctx.arc(cx + dx * s, cy + dy * s, r * s, 0, 7); ctx.fill(); });
      ctx.strokeStyle = '#93c5fd'; ctx.lineWidth = 3 * s;
      for (let k = 0; k < 8; k++) { const f = (t * 2.5 + k / 8) % 1, x = cx + (-70 + k * 20) * s; ctx.beginPath(); ctx.moveTo(x, cy + 40 * s + f * 120 * s); ctx.lineTo(x - 4 * s, cy + 60 * s + f * 120 * s); ctx.stroke(); }
    }
  }

  // ---- Objetos que cuentan la historia, sobre el plano.
  function objeto(ob, t) {
    const local = t - ob.inicio;
    if (local < 0 || t > ob.fin) return;
    const k = easeBack(local / .3), salida = Math.min(1, (ob.fin - t) / .25);
    ctx.save();
    ctx.globalAlpha = salida;
    ctx.translate(W / 2, H * .36 + Math.sin(t * 3) * 10);
    ctx.scale(k, k); ctx.rotate(Math.sin(t * 2) * .03);
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(-W, -H, W * 2, H * 2);
    const verde = '#22c55e', rojo = '#ef4444';
    if (ob.tipo === 'movil') {
      rr(-230, -420, 460, 840, 60); ctx.fillStyle = '#0f172a'; ctx.fill(); ctx.lineWidth = 12; ctx.strokeStyle = '#334155'; ctx.stroke();
      rr(-205, -390, 410, 780, 40); ctx.fillStyle = '#f8fafc'; ctx.fill();
      ctx.fillStyle = '#1e3a8a'; ctx.fillRect(-205, -350, 410, 110);
      ctx.fillStyle = '#fff'; ctx.font = '900 44px Montserrat'; ctx.textAlign = 'center'; ctx.fillText(TL.textos.banco, 0, -280);
      // Notificación que cae.
      const n = ease((local - .25) / .3);
      ctx.save(); ctx.translate(0, -460 + n * 300);
      rr(-190, -60, 380, 130, 24); ctx.fillStyle = 'rgba(255,255,255,.97)'; ctx.fill(); ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#0f172a'; ctx.font = '800 28px Montserrat'; ctx.fillText(ob.titulo || 'NOTIFICACIÓN', 0, -10);
      ctx.fillStyle = ob.valor < 0 ? rojo : verde; ctx.font = '900 38px Montserrat'; ctx.fillText(ob.valor != null ? (ob.valor < 0 ? '-' : '+') + dinero(Math.abs(ob.valor)) : '', 0, 40);
      ctx.restore();
      ctx.fillStyle = '#64748b'; ctx.font = '700 30px Montserrat'; ctx.fillText(TL.textos.saldo, 0, 40);
      const saldo = ob.saldo ?? ob.valor ?? 0;
      ctx.fillStyle = saldo < 0 ? rojo : '#0f172a'; ctx.font = '900 64px Montserrat';
      ctx.fillText(dinero(saldo * ease((local - .4) / .8)), 0, 120);
    } else if (ob.tipo === 'tarjeta') {
      const g = ctx.createLinearGradient(-300, -190, 300, 190); g.addColorStop(0, '#1f2937'); g.addColorStop(1, '#000');
      rr(-300, -190, 600, 380, 30); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#d4a017'; ctx.lineWidth = 6; ctx.stroke();
      rr(-240, -90, 90, 70, 12); ctx.fillStyle = '#d4a017'; ctx.fill();
      ctx.fillStyle = '#e5e7eb'; ctx.font = '700 44px "JetBrains Mono", monospace'; ctx.textAlign = 'left'; ctx.fillText('**** **** **** 4821', -240, 60);
      ctx.fillStyle = '#d4a017'; ctx.font = '900 34px "Playfair Display"'; ctx.fillText('PLATINUM', -240, 140);
      if (local > .5) {
        const e = easeBack((local - .5) / .2);
        ctx.save(); ctx.rotate(-.2); ctx.scale(2.2 - 1.2 * e, 2.2 - 1.2 * e); ctx.textAlign = 'center';
        ctx.strokeStyle = rojo; ctx.lineWidth = 12; ctx.strokeRect(-280, -70, 560, 140);
        ctx.fillStyle = rojo; ctx.font = '900 96px Montserrat'; ctx.fillText(ob.titulo || TL.textos.rechazada, 0, 35);
        ctx.restore();
      }
    } else if (ob.tipo === 'billetes') {
      const v = ob.desde + (ob.valor - ob.desde) * ease((local - .2) / (Math.max(ob.fin - ob.inicio, 1) - .6));
      const max = Math.max(Math.abs(ob.desde), Math.abs(ob.valor), 1);
      const fajos = Math.max(0, Math.round(14 * v / max));
      for (let i = 0; i < fajos; i++) {
        ctx.fillStyle = i % 2 ? '#16a34a' : '#22c55e'; ctx.fillRect(-200, 300 - i * 42, 400, 38);
        ctx.fillStyle = '#facc15'; ctx.fillRect(-25, 300 - i * 42, 50, 38);
      }
      ctx.fillStyle = v < 0 ? rojo : '#fff'; ctx.font = '900 92px Montserrat'; ctx.textAlign = 'center';
      ctx.lineWidth = 14; ctx.strokeStyle = '#000'; ctx.strokeText(dinero(v), 0, -380); ctx.fillText(dinero(v), 0, -380);
    }
    ctx.restore();
  }

  // Tarjeta de dato (Behind The Lab): cifras y conceptos clave abajo al centro, en el
  // momento en que se dicen. La cifra corre hasta su valor.
  function editorial(ed, t) {
    const local = t - ed.inicio;
    if (local < 0 || t > ed.fin) return;
    const salida = Math.min(1, (ed.fin - t) / .25), k = easeBack(local / .35);
    let texto = ed.texto;
    const m = /^(-?\$?)([\d,.]+)(.*)$/.exec(texto);
    if (m && !/[.,]\d/.test(m[2]) && Number(m[2].replace(/,/g, '')) >= 100) {  // contar hasta 8 se ve raro
      const v = Number(m[2].replace(/,/g, '')) * ease(local / .7);
      texto = m[1] + Math.round(v).toLocaleString('en-US') + m[3];
    }
    const y = H * (W < H ? .885 : .85);
    ctx.save(); ctx.globalAlpha = salida; ctx.translate(W / 2, y); ctx.scale(k, k);
    let tam = 74; ctx.font = `900 ${tam}px Montserrat, sans-serif`;
    while (ctx.measureText(ed.texto).width > W - 260 && tam > 36) { tam -= 4; ctx.font = `900 ${tam}px Montserrat, sans-serif`; }
    const ancho = ctx.measureText(ed.texto).width + 90, alto = tam * 1.55;
    ctx.shadowColor = 'rgba(56,225,255,.55)'; ctx.shadowBlur = 30;
    rr(-ancho / 2, -alto / 2, ancho, alto, 22); ctx.fillStyle = 'rgba(5,8,15,.92)'; ctx.fill();
    ctx.shadowBlur = 0; ctx.lineWidth = 5; ctx.strokeStyle = '#38E1FF'; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = ed.color || '#EEF4FA'; ctx.fillText(texto, 0, 4);
    ctx.restore();
  }

  // ---- Visuales de Behind The Lab: lo que cuenta la voz, dibujado arriba del plano.
  const TINTA = '#0a0712';
  function contorno(w) { ctx.lineWidth = w || 7; ctx.strokeStyle = TINTA; ctx.stroke(); }
  function halo(x, y, r, color, a) {
    const g = ctx.createRadialGradient(x, y, r * .3, x, y, r);
    g.addColorStop(0, `rgba(${color},${a})`); g.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function dibSol(x, y, r, t) {
    halo(x, y, r * 2.6, '255,170,40', .55);
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * .25);
    for (let i = 0; i < 14; i++) {
      ctx.rotate(Math.PI * 2 / 14);
      const l = r * (1.32 + .08 * Math.sin(t * 3 + i));
      ctx.beginPath(); ctx.moveTo(-r * .16, -r * .9); ctx.lineTo(0, -l); ctx.lineTo(r * .16, -r * .9); ctx.closePath();
      ctx.fillStyle = '#ffb02e'; ctx.fill(); contorno(5);
    }
    ctx.restore();
    const g = ctx.createRadialGradient(x - r * .3, y - r * .3, r * .1, x, y, r);
    g.addColorStop(0, '#fff6b0'); g.addColorStop(.55, '#ffd23f'); g.addColorStop(1, '#ff8a1e');
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = g; ctx.fill(); contorno(8);
    ctx.beginPath(); ctx.arc(x - r * .35, y - r * .38, r * .16, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fill();
  }
  function dibTierra(x, y, r, t) {
    halo(x, y, r * 1.5, '56,225,255', .35);
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = '#1f6fd1'; ctx.fill(); ctx.clip();
    ctx.fillStyle = '#3fbf5a';
    const off = (t * .18 % 2) * r * 2;
    for (const [cx, cy, a, b] of [[-.4, -.3, .42, .3], [.35, .15, .35, .45], [-.1, .55, .3, .18], [.9, -.4, .3, .22], [1.5, .2, .4, .3]]) {
      for (const rep of [0, -2, 2]) { ctx.beginPath(); ctx.ellipse(x + (cx + rep) * r - off + r, y + cy * r, a * r, b * r, .4, 0, 7); ctx.fill(); }
    }
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.beginPath(); ctx.ellipse(x, y - r * .92, r * .5, r * .14, 0, 0, 7); ctx.fill();
    const sombra = ctx.createLinearGradient(x - r, y, x + r, y);
    sombra.addColorStop(0, 'rgba(0,0,0,0)'); sombra.addColorStop(1, 'rgba(0,0,20,.45)');
    ctx.fillStyle = sombra; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); contorno(7);
  }
  function dibLuna(x, y, r) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = '#c9ccd6'; ctx.fill();
    ctx.fillStyle = '#a3a8b8';
    for (const [cx, cy, cr] of [[-.3, -.2, .22], [.3, .25, .16], [.1, -.45, .12], [-.2, .45, .1]]) { ctx.beginPath(); ctx.arc(x + cx * r, y + cy * r, cr * r, 0, 7); ctx.fill(); }
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); contorno(7);
  }
  function dibEstrella(x, y, r, t) {
    halo(x, y, r * 3, '160,220,255', .6);
    const p = 1 + .08 * Math.sin(t * 5);
    ctx.beginPath();
    for (let q = 0; q < 8; q++) { const rr2 = (q % 2 ? .32 : 1.15) * r * p, an = q * Math.PI / 4 - Math.PI / 2; ctx.lineTo(x + Math.cos(an) * rr2, y + Math.sin(an) * rr2); }
    ctx.closePath(); ctx.fillStyle = '#eaf8ff'; ctx.fill(); contorno(6);
  }
  function dibAtomo(x, y, r, t) {
    halo(x, y, r * 1.6, '178,107,255', .35);
    for (let k = 0; k < 3; k++) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(k * Math.PI / 3 + t * .2);
      ctx.beginPath(); ctx.ellipse(0, 0, r, r * .36, 0, 0, 7); ctx.lineWidth = 6; ctx.strokeStyle = '#38E1FF'; ctx.stroke();
      const a = t * (2.2 + k * .5) + k * 2;
      ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r * .36, r * .09, 0, 7); ctx.fillStyle = '#ffd23f'; ctx.fill(); contorno(4);
      ctx.restore();
    }
    for (const [dx, dy, c] of [[-.1, -.08, '#ff4d6d'], [.1, -.06, '#4d8bff'], [0, .1, '#ff4d6d'], [-.08, .1, '#4d8bff'], [.1, .1, '#ff4d6d']]) {
      ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, r * .12, 0, 7); ctx.fillStyle = c; ctx.fill(); contorno(4);
    }
  }
  function dibCelula(x, y, r, t) {
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) { const an = i / 40 * Math.PI * 2, rr2 = r * (1 + .06 * Math.sin(an * 5 + t * 2)); ctx.lineTo(x + Math.cos(an) * rr2, y + Math.sin(an) * rr2 * .8); }
    ctx.closePath(); ctx.fillStyle = 'rgba(80,220,150,.55)'; ctx.fill(); contorno(7);
    ctx.beginPath(); ctx.arc(x + r * .1, y, r * .32, 0, 7); ctx.fillStyle = '#7a4dff'; ctx.fill(); contorno(5);
    ctx.fillStyle = '#ffd23f';
    for (let i = 0; i < 7; i++) { const an = i * .9 + t * .3; ctx.beginPath(); ctx.ellipse(x + Math.cos(an) * r * .65, y + Math.sin(an) * r * .5, r * .1, r * .05, an, 0, 7); ctx.fill(); }
  }
  function dibAgujero(x, y, r, t) {
    halo(x, y, r * 2.4, '255,138,61', .45);
    ctx.save(); ctx.translate(x, y);
    for (let k = 0; k < 3; k++) {
      ctx.beginPath(); ctx.ellipse(0, 0, r * (1.7 - k * .18), r * (.42 - k * .05), -.15, 0, 7);
      ctx.lineWidth = r * .16; ctx.strokeStyle = ['#ff8a3d', '#ffd23f', '#fff1c0'][k]; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(0, 0, r * .78, 0, 7); ctx.fillStyle = '#000'; ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,220,150,.9)'; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.7, r * .42, -.15, Math.PI, Math.PI * 2); ctx.lineWidth = r * .1; ctx.strokeStyle = 'rgba(255,190,90,.6)'; ctx.stroke();
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 10; i++) { const a = t * (1.5 + i * .1) + i, rr2 = r * (1.1 + .5 * ((i * .37 + t * .2) % 1)); ctx.beginPath(); ctx.arc(Math.cos(a) * rr2, Math.sin(a) * rr2 * .3, 3, 0, 7); ctx.fill(); }
    ctx.restore();
  }
  function dibGalaxia(x, y, r, t) {
    halo(x, y, r * 1.3, '178,107,255', .4);
    for (let i = 0; i < 260; i++) {
      const brazo = i % 2, d = (i / 260) * r, an = d / r * 4.2 + brazo * Math.PI + t * .3;
      ctx.fillStyle = i % 5 ? 'rgba(200,220,255,.85)' : 'rgba(255,95,184,.9)';
      ctx.beginPath(); ctx.arc(x + Math.cos(an) * d, y + Math.sin(an) * d * .55, 2 + (i % 3), 0, 7); ctx.fill();
    }
    halo(x, y, r * .35, '255,240,200', .9);
  }
  function dibCerebro(x, y, r, t) {
    ctx.beginPath(); ctx.ellipse(x, y, r, r * .78, 0, 0, 7); ctx.fillStyle = '#ff9ec8'; ctx.fill(); contorno(7);
    ctx.lineWidth = 5; ctx.strokeStyle = '#c2457f';
    for (let k = -2; k <= 2; k++) { ctx.beginPath(); for (let i = 0; i <= 12; i++) { const xx = x - r * .8 + i * r * .135; ctx.lineTo(xx, y + k * r * .25 + Math.sin(i * 1.7 + k) * r * .07); } ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(x, y - r * .75); ctx.lineTo(x, y + r * .75); ctx.lineWidth = 6; ctx.strokeStyle = TINTA; ctx.stroke();
    for (let i = 0; i < 6; i++) { const f = (t * 1.5 + i / 6) % 1, an = i * 1.1; ctx.globalAlpha = 1 - f; halo(x + Math.cos(an) * r * f * 1.4, y + Math.sin(an) * r * f, 18, '56,225,255', .9); }
    ctx.globalAlpha = 1;
  }

  // Visuales del viaje: en la franja entre los subtítulos y la cabeza del personaje.
  function visualViaje(v, t) {
    const local = t - v.inicio;
    if (local < 0 || t > v.fin + .3) return;
    const sale = Math.min(1, (v.fin + .3 - t) / .3), entra = easeBack(local / .4);
    const cx = W / 2, cy = H * .43;
    ctx.save(); ctx.globalAlpha = Math.max(0, sale);
    ctx.translate(cx, cy); ctx.scale(entra, entra);
    if (v.tipo === 'presion') {
      // Un coche aplastando un pulgar: la presión a esa profundidad.
      const baja = Math.min(1, local / .6), apl = .5 + .5 * Math.sin(Math.min(local, 3) * 9) * Math.exp(-local * 2);
      ctx.beginPath(); ctx.ellipse(0, 120, 70, 120, 0, Math.PI, 0); ctx.lineTo(70, 200); ctx.lineTo(-70, 200); ctx.closePath();
      ctx.fillStyle = '#e2b08c'; ctx.fill(); contorno(7);
      ctx.beginPath(); ctx.ellipse(0, 40, 42, 32, 0, 0, 7); ctx.fillStyle = '#f6d8c6'; ctx.fill(); contorno(4);
      ctx.save(); ctx.translate(0, -230 + 210 * ease(baja) + apl * 8);
      rr(-170, -70, 340, 90, 30); ctx.fillStyle = '#ff4d6d'; ctx.fill(); contorno(7);
      rr(-95, -130, 190, 70, 26); ctx.fillStyle = '#ff4d6d'; ctx.fill(); contorno(7);
      rr(-75, -115, 70, 45, 10); ctx.fillStyle = '#9fe7ff'; ctx.fill(); contorno(4);
      rr(10, -115, 65, 45, 10); ctx.fillStyle = '#9fe7ff'; ctx.fill(); contorno(4);
      for (const x of [-100, 100]) { ctx.beginPath(); ctx.arc(x, 25, 36, 0, 7); ctx.fillStyle = '#20232e'; ctx.fill(); contorno(5); }
      ctx.restore();
      if (local > .6) {
        ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 8; ctx.lineCap = 'round';
        for (const [dx, dy] of [[-150, 60], [150, 60], [-130, 160], [130, 160]]) { const o = Math.sin(t * 14) * 6; ctx.beginPath(); ctx.moveTo(dx * 1.3 + o, dy); ctx.lineTo(dx, dy); ctx.stroke(); }
      }
    } else if (v.tipo === 'vaso') {
      // Vaso de espuma que la presión encoge.
      const f = ease(Math.max(0, (local - .8) / 1.1)), esc = 1 - .72 * f;
      const temblor = f > 0 && f < 1 ? Math.sin(t * 50) * 5 : 0;
      ctx.save(); ctx.translate(temblor, 140); ctx.scale(esc, esc * (1 - .08 * Math.sin(f * Math.PI)));
      ctx.beginPath(); ctx.moveTo(-110, -300); ctx.lineTo(110, -300); ctx.lineTo(75, 0); ctx.lineTo(-75, 0); ctx.closePath();
      ctx.fillStyle = '#f7f3ea'; ctx.fill(); contorno(8);
      ctx.beginPath(); ctx.ellipse(0, -300, 110, 22, 0, 0, 7); ctx.fillStyle = '#e6e0d2'; ctx.fill(); contorno(6);
      ctx.fillStyle = '#38e1ff'; ctx.font = '900 46px Montserrat, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('LAB', 0, -130);
      ctx.restore();
      if (f > .1) {
        ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 6;
        for (let k = 0; k < 8; k++) { const an = k / 8 * Math.PI * 2, r1 = 230 - 60 * f; ctx.beginPath(); ctx.moveTo(Math.cos(an) * (r1 + 50), 60 + Math.sin(an) * (r1 + 50)); ctx.lineTo(Math.cos(an) * r1, 60 + Math.sin(an) * r1); ctx.stroke(); }
      }
    }
    ctx.restore();
  }

  function visual(v, t) {
    const local = t - v.inicio;
    if (local < 0 || t > v.fin + .3) return;
    const cx = W / 2, cy = H * (W < H ? .24 : .3), R = Math.min(W, H) * .27;
    // El escenario se apaga un poco detrás del visual: la vista va a lo que cuenta la voz.
    const velo = Math.min(1, local / .5) * Math.max(0, Math.min(1, (v.fin + .3 - t) / .3));
    ctx.fillStyle = `rgba(5,8,15,${.42 * velo})`; ctx.fillRect(-W, -H, W * 3, H * 3);
    const entra = easeBack(local / .45), sale = v.fin < v.escena_fin ? Math.min(1, (v.fin + .3 - t) / .3) : 1;
    ctx.save(); ctx.globalAlpha = Math.max(0, sale);
    const flotar = Math.sin(t * 1.4) * 10;
    const escala = (c, y, f) => { ctx.translate(c, y); ctx.scale(f, f); ctx.translate(-c, -y); };
    if (v.tipo === 'sol') { escala(cx, cy, entra); dibSol(cx, cy + flotar, R * .8, t); }
    else if (v.tipo === 'tierra') { escala(cx, cy, entra); dibTierra(cx, cy + flotar, R, t); }
    else if (v.tipo === 'luna') { escala(cx, cy, entra); dibLuna(cx, cy + flotar, R * .9); }
    else if (v.tipo === 'estrella') { escala(cx, cy, entra); dibEstrella(cx, cy + flotar, R * .8, t); }
    else if (v.tipo === 'atomo') { escala(cx, cy, entra); dibAtomo(cx, cy + flotar, R * 1.2, t); }
    else if (v.tipo === 'celula') { escala(cx, cy, entra); dibCelula(cx, cy + flotar, R * 1.2, t); }
    else if (v.tipo === 'agujero') { escala(cx, cy, entra); dibAgujero(cx, cy + flotar, R * .75, t); }
    else if (v.tipo === 'galaxia') { escala(cx, cy, entra); dibGalaxia(cx, cy + flotar, R * 1.5, t); }
    else if (v.tipo === 'cerebro') { escala(cx, cy, entra); dibCerebro(cx, cy + flotar, R * 1.1, t); }
    else if (v.tipo === 'apagon') {
      // El Sol tiembla, se encoge y desaparece: queda su silueta punteada.
      const f = Math.min(Math.max((local - 1.3) / .8, 0), 1);
      if (f < 1) {
        ctx.save(); escala(cx, cy, entra * (1 - ease(f)));
        const tiembla = f > 0 ? Math.sin(t * 60) * 6 : 0;
        ctx.globalAlpha *= 1 - f * .3;
        dibSol(cx + tiembla, cy + flotar, R * .8, t); ctx.restore();
      }
      if (f > 0) {
        ctx.fillStyle = `rgba(0,0,8,${.35 * f})`; ctx.fillRect(0, 0, W, H);
        ctx.setLineDash([18, 16]); ctx.beginPath(); ctx.arc(cx, cy, R * .8, 0, 7);
        ctx.lineWidth = 5; ctx.strokeStyle = `rgba(255,190,90,${.7 * f})`; ctx.stroke(); ctx.setLineDash([]);
        if (f < 1) halo(cx, cy, R * 2 * (1 - f) + 10, '255,230,180', 1 - f);
      }
    } else if (v.tipo === 'deriva') {
      // Sin Sol: la Tierra sale disparada en línea recta y su órbita queda vacía.
      ctx.fillStyle = 'rgba(0,0,8,.35)'; ctx.fillRect(0, 0, W, H);
      ctx.setLineDash([14, 14]); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(160,200,255,.45)';
      ctx.beginPath(); ctx.arc(cx, cy, R * 1.3, 0, 7); ctx.stroke();
      const f = ease(local / Math.max(v.fin - v.inicio, 1)), x0 = cx, y0 = cy + R * 1.3;
      const x = x0 + f * W * .42, y = y0 - f * R * 1.6;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y); ctx.strokeStyle = 'rgba(56,225,255,.75)'; ctx.stroke(); ctx.setLineDash([]);
      dibTierra(x, y, R * .42 * (1 - .45 * f) * entra, t);
    } else if (v.tipo === 'luz') {
      // Un rayo de luz que viaja del Sol a la Tierra.
      const xs = W * .2, xt = W * .8;
      ctx.save(); escala(cx, cy, entra);
      dibSol(xs, cy, R * .45, t); dibTierra(xt, cy, R * .32, t);
      const ciclo = 2.6, f = ease(((local % ciclo) / ciclo) * 1.15);
      const xh = xs + R * .5 + (xt - xs - R * .85) * Math.min(f, 1);
      const g = ctx.createLinearGradient(xs, 0, xh, 0);
      g.addColorStop(0, 'rgba(255,230,120,0)'); g.addColorStop(1, 'rgba(255,240,170,.95)');
      ctx.fillStyle = g; ctx.fillRect(xs + R * .5, cy - 7, xh - xs - R * .5, 14);
      halo(xh, cy, 46, '255,245,190', 1);
      ctx.restore();
    } else if (v.tipo === 'reloj') {
      // Cronómetro que corre: el tiempo que tarda lo que cuenta la voz.
      ctx.save(); escala(cx, cy, entra);
      const r = R * .95;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fillStyle = '#0b1220'; ctx.fill(); contorno(9);
      ctx.beginPath(); ctx.arc(cx, cy, r - 12, 0, 7); ctx.lineWidth = 6; ctx.strokeStyle = '#38E1FF'; ctx.stroke();
      for (let i = 0; i < 60; i++) {
        const an = i / 60 * Math.PI * 2, l = i % 5 ? 12 : 26;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * (r - 22), cy + Math.sin(an) * (r - 22));
        ctx.lineTo(cx + Math.cos(an) * (r - 22 - l), cy + Math.sin(an) * (r - 22 - l));
        ctx.lineWidth = i % 5 ? 3 : 6; ctx.strokeStyle = '#EEF4FA'; ctx.stroke();
      }
      const an = local * 2.4 - Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(an) * r * .78, cy + Math.sin(an) * r * .78);
      ctx.lineWidth = 9; ctx.strokeStyle = '#ffd23f'; ctx.lineCap = 'round'; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, 14, 0, 7); ctx.fillStyle = '#ffd23f'; ctx.fill(); contorno(5);
      const mm = /^(\d+):(\d\d)$/.exec(v.titulo || ''), tope = mm ? Number(mm[1]) * 60 + Number(mm[2]) : 500;
      const seg = Math.min(tope, Math.floor(tope * ease(local / Math.max(v.fin - v.inicio - .3, 1))));
      ctx.font = '900 64px Montserrat, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#EEF4FA'; ctx.fillText(`${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}`, cx, cy + r * .45);
      ctx.restore();
    } else if (v.tipo === 'supernova') {
      const f = Math.min(Math.max((local - .8) / .9, 0), 1);
      ctx.save(); escala(cx, cy, entra);
      if (f < .3) dibEstrella(cx, cy, R * .7 * (1 + f * 1.5), t * 3);
      if (f > 0) {
        halo(cx, cy, R * (1 + 2.5 * f), '255,200,120', 1 - f * .6);
        ctx.beginPath(); ctx.arc(cx, cy, R * 2.4 * ease(f), 0, 7); ctx.lineWidth = 14 * (1 - f) + 2; ctx.strokeStyle = 'rgba(255,240,200,.9)'; ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function sello(st, t) {
    const local = t - st.inicio;
    if (local < 0 || t > st.fin) return;
    const k = easeBack(local / .22), alfa = Math.min(1, (st.fin - t) / .2);
    ctx.save(); ctx.globalAlpha = alfa;
    if (TL.sub_y) {
      // Sello de caricatura: grande, rojo, con contorno negro, en medio de la acción.
      // En la calle va más arriba para no tapar la cara.
      const pl = TL.planos.find((p) => st.inicio >= p.inicio && st.inicio < p.fin);
      ctx.translate(W / 2, H * (pl && pl.lugar.startsWith('superficie') ? .35 : .46)); ctx.rotate(-.14); ctx.scale(2.6 - 1.6 * k, 2.6 - 1.6 * k);
      ctx.font = '900 250px Montserrat, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const a2 = ctx.measureText(st.texto).width + 110;
      rr(-a2 / 2, -150, a2, 300, 40); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 16; ctx.strokeStyle = TINTA; ctx.stroke();
      rr(-a2 / 2 + 22, -128, a2 - 44, 256, 28); ctx.lineWidth = 12; ctx.strokeStyle = '#e0243b'; ctx.stroke();
      ctx.lineWidth = 20; ctx.strokeStyle = TINTA; ctx.strokeText(st.texto, 0, 12);
      ctx.fillStyle = '#e0243b'; ctx.fillText(st.texto, 0, 12);
      ctx.restore();
      return;
    }
    ctx.translate(W / 2, H * .2); ctx.rotate(-.12); ctx.scale(2.4 - 1.4 * k, 2.4 - 1.4 * k);
    ctx.font = '900 120px Montserrat, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const ancho = ctx.measureText(st.texto).width + 80;
    ctx.lineWidth = 14; ctx.strokeStyle = st.color; ctx.strokeRect(-ancho / 2, -85, ancho, 170);
    ctx.fillStyle = st.color; ctx.fillText(st.texto, 0, 6);
    ctx.restore();
  }

  // Subtítulo en pantalla: el bloque del SRT (1 o 2 líneas) con la palabra que
  // suena resaltada. Entra con un pequeño impulso y no parpadea entre bloques.
  function subtitulo(g, t) {
    if (t < g.inicio || t > g.fin) return;
    const y0 = H * (W < H ? (TL.sub_y || (TL.viaje ? .2 : .47)) : .86), maxAncho = W - 110;
    ctx.save(); ctx.textBaseline = 'middle';
    // Tamaño que hace caber la línea más larga (hasta 42 caracteres).
    let tam = W < H ? 62 : 54;
    const medir = () => g.lineas.map((ln) => ln.reduce((s, w) => s + ctx.measureText(w.w).width, 0) + tam * .28 * (ln.length - 1));
    ctx.font = `800 ${tam}px Montserrat, sans-serif`;
    let anchos = medir();
    while (Math.max(...anchos) > maxAncho && tam > 36) { tam -= 2; ctx.font = `800 ${tam}px Montserrat, sans-serif`; anchos = medir(); }
    const esp = tam * .28, alto = tam * 1.24;
    // Entra el bloque entero con un leve impulso (sin deformar los espacios).
    const k = Math.min(1, (t - g.inicio) / .16), escala = .92 + .08 * ease(k);
    ctx.translate(W / 2, y0); ctx.scale(escala, escala); ctx.translate(-W / 2, -y0);
    ctx.globalAlpha = Math.min(1, k * 1.5);
    const placaW = Math.max(...anchos) + 64, placaH = alto * g.lineas.length + 30;
    ctx.save(); ctx.globalAlpha *= .62;
    rr(W / 2 - placaW / 2, y0 - placaH / 2, placaW, placaH, 18); ctx.fillStyle = '#05080F'; ctx.fill();
    ctx.restore();
    g.lineas.forEach((ln, i) => {
      let x = W / 2 - anchos[i] / 2;
      const y = y0 + (i - (g.lineas.length - 1) / 2) * alto;
      for (const w of ln) {
        const a = ctx.measureText(w.w).width;
        const activa = t >= w.inicio && t < w.fin + .08;
        const dicha = t >= w.fin + .08;
        ctx.fillStyle = activa ? '#38E1FF' : w.clave && dicha ? w.clave : dicha ? '#ffffff' : 'rgba(255,255,255,.72)';
        ctx.lineWidth = Math.max(6, tam * .13); ctx.strokeStyle = '#000'; ctx.lineJoin = 'round'; ctx.textAlign = 'left';
        ctx.strokeText(w.w, x, y); ctx.fillText(w.w, x, y);
        x += a + esp;
      }
    });
    ctx.restore();
  }

  // Pregunta fija arriba durante todo el video: "WHO WINS: LOYALTY OR LOGIC?".
  // Lo que va antes de ":" sale en color de marca y el resto en claro.
  // Entra a los 1,5 s: el primer segundo es solo para la imagen (28-dic, retención).
  function preguntaFija(texto, t) {
    const entra = ease((t - 1.5) / .35);
    if (entra <= 0) return;
    const tx = texto.toUpperCase(), corte = tx.indexOf(':') + 1;
    const a = tx.slice(0, corte), b = tx.slice(corte).trim();
    const y = H * .07;
    ctx.save(); ctx.translate(0, -H * .12 * (1 - entra)); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    let tam = 60, wa, wb, esp;
    do {
      tam -= 2; ctx.font = `900 ${tam}px Montserrat, sans-serif`;
      wa = a ? ctx.measureText(a).width : 0; wb = ctx.measureText(b).width; esp = a ? tam * .32 : 0;
    } while (wa + esp + wb > W - 150 && tam > 30);
    const ancho = wa + esp + wb, x = W / 2 - ancho / 2;
    rr(x - 36, y - tam * .95, ancho + 72, tam * 1.9, 20);
    ctx.fillStyle = '#05080F'; ctx.globalAlpha = .82; ctx.fill(); ctx.globalAlpha = 1;
    ctx.lineWidth = 4; ctx.strokeStyle = '#38E1FF'; ctx.stroke();
    ctx.fillStyle = '#38E1FF'; ctx.fillText(a, x, y + 3);
    ctx.fillStyle = '#EEF4FA'; ctx.fillText(b, x + wa + esp, y + 3);
    ctx.restore();
  }

  let bufA = null, bufB = null;
  function lienzo() { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }

  // Un plano completo (escenario, personajes, acabado), sin textos encima.
  // Cámara dinámica (MIKE, 22-dic): dentro de cada escena la cámara no se queda quieta.
  // En la superficie abre y luego se acerca de golpe a la cara del personaje (o al torso, alternando);
  // en el planeta empuja hacia el personaje de la cima. Subtítulos y tarjetas no se mueven.
  function camaraDinamica(plano, local) {
    if (!(window.MUNDO3D && MUNDO3D.escenarios.includes(plano.lugar))) return null;
    const dur = plano.fin - plano.inicio, k = TL.planos.indexOf(plano);
    const fino = (x) => Math.min(Math.max(x, 0), 1), suave = (x) => { x = fino(x); return x * x * (3 - 2 * x); };
    // Escenarios que se cuentan en plano abierto: acercamiento lento, sin salto a la cara.
    if (/^(fosa|orb|tam|era|pod)_|^duelo_(fuga|asiento|eras|poder)$/.test(plano.lugar) || ['planeta_volcan', 'planeta_fulgor', 'planeta_roza', 'planeta_ruleta', 'yellow_nube', 'yellow_piedras', 'yellow_techo', 'yellow_ayuda', 'yellow_bruma', 'yellow_cosecha', 'yellow_geiser', 'florida_aurora', 'florida_apagon', 'florida_grifo', 'florida_bano', 'florida_luces', 'duelo_fuego', 'duelo_fuego_final',
      'sahara_termo', 'sahara_huevo', 'sahara_espejismo', 'sahara_huesos', 'sahara_noche', 'sahara_agua', 'antartida_hielo', 'antartida_cueva', 'antartida_dentro', 'antartida_noche', 'antartida_desierto', 'duelo_polos', 'duelo_rescate',
      'venus_horno', 'venus_presion', 'venus_acido', 'venus_sonda', 'venus_sube', 'venus_nubes', 'venus_ciudad', 'marte3d_polvo', 'marte3d_rover', 'marte3d_cueva', 'planeta_deshielo', 'planeta_florida', 'planeta_ecuador', 'planeta_nucleo', 'planeta_expande', 'planeta_aire', 'superficie_torre',
      'planeta_anillos', 'planeta_anillos_sombra', 'planeta_asteroide', 'planeta_impacto', 'planeta_crater', 'planeta_ceniza', 'planeta_rompe',
      'superficie_meteoro', 'superficie_everest', 'superficie_anillos', 'superficie_anillos_noche', 'superficie_linea', 'superficie_bolidos', 'superficie_dino', 'playa_tsunami',
      'planeta_doble', 'planeta_cohete', 'planeta_sol', 'planeta_colapso', 'planeta_luz', 'planeta_luna_oscura', 'planeta_succion', 'planeta_balanza', 'planeta_orbita', 'planeta_congela', 'superficie_cohete', 'superficie_pesada', 'superficie_montana', 'superficie_montana_alta', 'superficie_montana_baja', 'superficie_hoyo', 'playa_congela', 'fondo_marino',
      'planeta_tunel', 'planeta_tunel_centro', 'planeta_tunel_sale', 'planeta_tunel_vaiven', 'planeta_tunel_total', 'planeta_rasguno', 'superficie_pozo', 'planeta_dos_lunas', 'planeta_marea', 'planeta_estira', 'planeta_lunas_alejan', 'planeta_lunas_choque', 'planeta_hermana', 'planeta_hermana_choque', 'planeta_cicatriz', 'superficie_dos_lunas', 'superficie_lunas_brillo', 'superficie_eclipse'].includes(plano.lugar)) {
      return { z: 1 + .1 * suave(local / dur), fx: W / 2, fy: H * .55, cx: W / 2, cy: H * .55, p: 0 };
    }
    if (plano.lugar.startsWith('planeta')) {
      const an = MUNDO3D.ancla; if (!an) return null;
      // Empuje lento hacia ella; en planos alternos, a mitad de escena, acercamiento hasta la cara.
      if (dur < 1.5 || k % 2 === 0) return { z: 1 + .45 * suave(local / dur), fx: an.x, fy: an.y - 100, cx: W / 2, cy: H * .5, p: suave(local / dur) };
      const ini = Math.min(dur * .35, 1), p = suave((local - ini) / .3);
      return { z: 1.15 + 1.05 * p + .03 * local, fx: an.x, fy: an.y - 100 - 120 * p, cx: W / 2, cy: H * .5 + (H * .58 - H * .5) * p, p: Math.max(p, .5) };
    }
    const acc = (plano.personajes[0] || {}).accion;
    const fx = W / 2, cara = H * .965 - 700, torso = H * .965 - 520;
    if (['vuela', 'agarra', 'flota', 'cae', 'nada', 'carga', 'desmaya', 'aplasta', 'congela'].includes(acc) || dur < 1.5) return { z: 1 + .06 * local, fx, fy: H * .55, cx: fx, cy: H * .55, p: 0 };
    const inicio = Math.min(dur * .38, 1.1), p = suave((local - inicio) / .26);
    const fy = k % 2 ? torso : cara, zmax = k % 2 ? 1.45 : 1.85;
    return { z: 1 + (zmax - 1) * p + .03 * local, fx, fy, cx: fx, cy: fy + (H * .6 - fy) * p, p };
  }

  // ---- Primer término (MIKE, 27-dic): en todo escenario hay algo delante, en medio y atrás.
  // Lo de atrás y lo de en medio lo pone el escenario; aquí va lo de delante: desenfocado, pegado
  // a los bordes (nunca sobre la cara, los subtítulos ni la tarjeta) y moviéndose más que el fondo.
  const DELANTE = {
    roca:   { a: '#5a6c94', b: '#1f2b47', filo: '#a9c4f0' },
    lava:   { a: '#6b2f14', b: '#2a0f07', filo: '#ffb35c' },
    marte:  { a: '#7a3a22', b: '#2c120a', filo: '#e58a5a' },
    hielo:  { a: '#b9dcf2', b: '#4f7fa6', filo: '#ffffff' },
    mar:    { a: '#0f4a4a', b: '#04191d', filo: '#2fb39a' },
    hojas:  { a: '#2f7d3a', b: '#0f3a1b', filo: '#7ccf62' },
    quemado:{ a: '#33231c', b: '#0d0806', filo: '#ff7a3c' },
    palma:  { a: '#2c8a4a', b: '#0d3d22', filo: '#8fe08a' },
    nube:   { a: '#fff3d6', b: '#ffe2a8', filo: '#ffffff' },
    arena:  { a: '#c9853a', b: '#5e3312', filo: '#ffe0a0' },
    vidrio: { a: '#1c4a63', b: '#08202e', filo: '#38E1FF' },
  };
  function tipoDelante(l) {
    if (/^(fosa_chorro|orb_(moneda|fuga|cinta|fuego))$/.test(l)) return 'vidrio';
    if (/^era_(rex|mordida|corre|escapa|nido|idea|tri|anochece|ojos|playa|luz)$|^duelo_eras$/.test(l)) return 'hojas';
    if (l.startsWith('era_')) return 'hielo';
    if (/^pod_(bala|horno|gana|escudo|imparable|parpado|muro)$/.test(l)) return 'quemado';
    if (l.startsWith('pod_') || l === 'duelo_poder') return 'hojas';
    if (l === 'fosa_sube' || /^tam_(pluma|salto|dedo)$/.test(l)) return 'nube';
    if (/^tam_(mar|flota|manana)$/.test(l)) return 'roca';
    if (/^tam_(noche|frio)$/.test(l)) return 'hielo';
    if (l.startsWith('tam_')) return 'hojas';
    if (l.startsWith('fosa')) return 'mar';
    if (l.startsWith('orb')) return 'roca';
    if (/^venus_(sube|nubes|ciudad)/.test(l)) return 'nube';
    if (l.startsWith('venus') || l.startsWith('tunel') || l === 'volcan') return 'lava';
    if (l.startsWith('marte')) return 'marte';
    if (l === 'yellow_geiser') return 'hojas';
    if (l.startsWith('yellow')) return 'quemado';
    if (l.startsWith('florida')) return l === 'florida_bano' ? 'vidrio' : 'palma';
    if (l.startsWith('sahara')) return 'arena';
    if (l.startsWith('antartida')) return 'hielo';
    if (/hielo|congel|frio/.test(l)) return 'hielo';
    if (/fondo_marino|oceano/.test(l)) return 'mar';
    if (/calor|fuego|ceniza|meteoro|bolidos/.test(l) && l.startsWith('superficie')) return 'quemado';
    if (l.startsWith('playa')) return 'palma';
    if (l.startsWith('superficie')) return 'hojas';
    if (/laboratorio|estacion|celula|observatorio/.test(l)) return 'vidrio';
    return 'roca';
  }
  const spritesDelante = {};
  function spriteDelante(tipo) {
    if (spritesDelante[tipo]) return spritesDelante[tipo];
    // Esquina inferior izquierda (abajo) y esquina superior izquierda (arriba), ya desenfocadas.
    const hacer = (w, h, dib) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
      dib(g); const d = document.createElement('canvas'); d.width = w; d.height = h; const x = d.getContext('2d');
      x.filter = 'blur(7px)'; x.drawImage(c, 0, 0); return d;
    };
    const col = DELANTE[tipo];
    const tinta = (g, y0, y1) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, col.a); q.addColorStop(1, col.b); g.fillStyle = q; };
    const poli = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); g.lineWidth = 7; g.strokeStyle = col.filo; g.globalAlpha = .55; g.stroke(); g.globalAlpha = 1; };
    const hoja = (g, x, y, largo, ancho, an) => {
      g.save(); g.translate(x, y); g.rotate(an); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(largo * .45, -ancho, largo, 0); g.quadraticCurveTo(largo * .45, ancho, 0, 0); g.fill();
      g.strokeStyle = col.filo; g.lineWidth = 5; g.globalAlpha = .5; g.beginPath(); g.moveTo(0, 0); g.lineTo(largo * .92, 0); g.stroke(); g.restore();
    };
    const abajo = hacer(460, 520, (g) => {
      tinta(g, 120, 520);
      if (tipo === 'hojas' || tipo === 'palma' || tipo === 'mar') {
        for (let i = 0; i < 9; i++) hoja(g, 30 + rnd(i) * 90, 505, 250 + rnd(i + 9) * 190, tipo === 'mar' ? 26 : 44, -1.5 + i * .15);
      } else if (tipo === 'quemado') {
        g.lineCap = 'round'; g.strokeStyle = col.b;
        const rama = (x, y, l, an, w) => { if (l < 45) return; const X = x + Math.cos(an) * l, Y = y + Math.sin(an) * l; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); rama(X, Y, l * .7, an - .45, w * .65); rama(X, Y, l * .66, an + .5, w * .65); };
        rama(60, 520, 170, -1.35, 40);
      } else if (tipo === 'nube') {
        [[40, 420, 130], [170, 450, 110], [290, 480, 80], [90, 330, 80]].forEach(([x, y, r]) => { g.globalAlpha = .9; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
      } else if (tipo === 'vidrio') {
        g.globalAlpha = .85; poli(g, [[95, 180], [165, 180], [165, 300], [270, 505], [10, 505], [95, 300]]); poli(g, [[290, 330], [345, 330], [345, 505], [290, 505]]);
      } else if (tipo === 'hielo') {
        poli(g, [[20, 510], [60, 150], [130, 510]]); poli(g, [[100, 510], [185, 270], [240, 510]]); poli(g, [[215, 510], [290, 380], [345, 510]]);
      } else {
        poli(g, [[15, 510], [25, 300], [95, 205], [185, 240], [240, 350], [265, 510]]); poli(g, [[215, 510], [250, 420], [320, 395], [385, 450], [405, 510]]);
      }
    });
    const arriba = hacer(460, 420, (g) => {
      tinta(g, 0, 380);
      if (tipo === 'hojas' || tipo === 'palma' || tipo === 'mar') for (let i = 0; i < 7; i++) hoja(g, 15, 25 + i * 6, 240 + rnd(i + 3) * 170, tipo === 'palma' ? 30 : 42, .05 + i * .22);
      else if (tipo === 'nube') [[30, 60, 105], [150, 50, 80], [40, 170, 65]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
      else if (tipo === 'roca') poli(g, [[55, 130], [120, 60], [215, 85], [240, 170], [165, 235], [75, 215]]);
      else if (tipo === 'hielo') { poli(g, [[15, 15], [95, 15], [50, 260]]); poli(g, [[90, 15], [160, 15], [125, 170]]); }
    });
    return (spritesDelante[tipo] = { abajo, arriba });
  }
  function delante(plano, t, local, cam) {
    if (TL.viaje) return;
    const sp = spriteDelante(tipoDelante(plano.lugar || '')), dur = Math.max(plano.fin - plano.inicio, .5);
    const lado = plano.dir > 0 ? 1 : -1, z = 1 + ((cam ? cam.z : 1) - 1) * .18;  // al acercarse la cámara, se abre un poco hacia los bordes
    const q = Math.min(local / dur, 1), px = (q - .5) * 70 + Math.sin(t * 1.1) * 12, py = Math.cos(t * .9) * 9;
    const poner = (img, izq, y, k, giro) => {
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
      if (!izq) { ctx.translate(W, 0); ctx.scale(-1, 1); }
      ctx.translate(-45 + (izq ? px : -px), y + py); ctx.rotate(giro); ctx.scale(k, k); ctx.drawImage(img, 0, 0); ctx.restore();
    };
    if (/^duelo_(fuga|asiento)/.test(plano.lugar || '')) { poner(spriteDelante('mar').abajo, true, H - 520, 1.05, 0); poner(spriteDelante('vidrio').abajo, false, H - 520, 1.05, 0); return; }
    if (/^duelo_fuego/.test(plano.lugar || '')) { poner(spriteDelante('quemado').abajo, true, H - 520, 1.05, 0); poner(spriteDelante('palma').abajo, false, H - 520, 1.05, 0); return; }
    if (/^duelo_/.test(plano.lugar || '')) { poner(spriteDelante('arena').abajo, true, H - 520, 1.05, 0); poner(spriteDelante('hielo').abajo, false, H - 520, 1.05, 0); return; }
    poner(sp.abajo, lado > 0, H - 610, 1.25, Math.sin(t * .8) * .012);
    poner(sp.arriba, lado < 0, H * .115, .95, Math.sin(t * .7) * .03);
  }

  // Deriva de cámara: siempre se mueve algo todo el cuadro, lento en lo tranquilo y rápido en el pánico.
  const DERIVA = { neutral: { v: .8, a: 13, g: .004 }, win: { v: 1.4, a: 15, g: .006 }, crash: { v: 2.6, a: 17, g: .009 } };
  function deriva(plano, t) {
    const d = { lenta: DERIVA.neutral, rapida: DERIVA.crash }[plano.camara] || DERIVA[plano.mood] || DERIVA.neutral;
    ctx.translate(W / 2 + Math.sin(t * d.v) * d.a, H / 2 + Math.cos(t * d.v * .77) * d.a);
    ctx.rotate(Math.sin(t * d.v * .6) * d.g); ctx.scale(1.055, 1.055); ctx.translate(-W / 2, -H / 2);
  }

  function dibujarPlano(plano, t, empuje = 0) {
    const local = t - plano.inicio;
    ctx.save();
    deriva(plano, t);
    ctx.save();
    if (plano.mood === 'crash') ctx.translate(Math.sin(t * 9) * 3, Math.cos(t * 7) * 2);
    const cam = camaraDinamica(plano, local);
    if (cam) {
      // El foco va de su sitio al punto de llegada mientras la cámara se acerca.
      const cx = cam.fx + (cam.cx - cam.fx) * cam.p, cy = cam.fy + (cam.cy - cam.fy) * cam.p;
      ctx.translate(cx, cy); ctx.scale(cam.z, cam.z); ctx.translate(-cam.fx, -cam.fy);
    }
    personajes(plano, t, local, empuje);
    ctx.restore();
    delante(plano, t, local, cam);
    ctx.restore();
    const v = ctx.createRadialGradient(W / 2, H / 2, W * .45, W / 2, H / 2, H * .75);
    v.addColorStop(0, 'transparent'); v.addColorStop(1, 'rgba(0,0,0,.75)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = .3; ctx.fillStyle = ctx.createPattern(grainCanvas, 'repeat');
    ctx.translate((t * 613) % 256, (t * 331) % 256); ctx.fillRect(-256, -256, W + 512, H + 512); ctx.restore();
    const es3d = window.MUNDO3D && MUNDO3D.escenarios.includes(plano.lugar);
    if (plano.mood === 'crash' && !es3d && Math.sin(t * 9) > .6) { ctx.fillStyle = 'rgba(220,38,38,.12)'; ctx.fillRect(0, 0, W, H); }
  }

  window.__cuadro = (t) => {
    let i = TL.planos.findIndex((p) => t >= p.inicio && t < p.fin);
    if (i < 0) i = TL.planos.length - 1;
    const plano = TL.planos[i], local = t - plano.inicio;
    time = t * 0.96;  // reloj de las animaciones del dibujo original
    const tr = i > 0 ? plano.transicion : null;

    if (tr && local < tr.dur && window.TRANSICIONES[tr.tipo]) {
      // Transición: dibujamos el plano que sale y el que entra, y los mezclamos.
      if (!bufA) { bufA = lienzo(); bufB = lienzo(); }
      const p = local / tr.dur;
      dibujarPlano(TL.planos[i - 1], t);
      bufA.getContext('2d').drawImage(canvas, 0, 0);
      dibujarPlano(plano, t, tr.tipo === 'parallax' ? 1 - ease(p) : 0);
      bufB.getContext('2d').drawImage(canvas, 0, 0);
      ctx.clearRect(0, 0, W, H);
      window.TRANSICIONES[tr.tipo](ctx, bufA, bufB, p, tr, W, H);
    } else {
      dibujarPlano(plano, t);
    }

    if (TL.viaje) {
      for (const v of TL.visuales || []) visualViaje(v, t);
      indicadorProfundidad(t);
    }
    for (const g of TL.globos || []) globo(g, t);
    for (const ob of TL.objetos || []) objeto(ob, t);
    for (const ed of TL.editoriales || []) editorial(ed, t);
    for (const st of TL.sellos) sello(st, t);
    if (TL.pregunta) preguntaFija(TL.pregunta, t);
    for (const g of TL.subtitulos) subtitulo(g, t);
  };
})();
true;
