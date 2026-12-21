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

  // Dónde va cada personaje según el tipo de plano.
  function colocar(plano) {
    const cs = plano.personajes;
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
    fondo(plano.mood, t, plano.semilla, plano.lugar);
    for (const v of TL.visuales || []) if (v.escena === plano.escena) visual(v, t);
    ctx.restore();

    ctx.save();
    const zc = zoom * (1 + .32 * empuje);  // en el empuje parallax los personajes llegan más rápido
    ctx.translate(W / 2 + dx, H / 2 + dy + 120 * empuje); ctx.scale(zc, zc); ctx.translate(-W / 2, -H / 2);
    const desdeEscena = t - plano.escena_inicio;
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
      const k = plano.entra === false ? 1 : ease(desdeEscena / .7);
      const lado = lista.length === 1 ? (plano.dir > 0 ? 1 : -1) : (i < lista.length / 2 ? -1 : 1);
      let px = x + (1 - k) * lado * W * .75, py = y;
      if (k < 1) py -= Math.abs(Math.sin(desdeEscena * 14)) * 28 * s;
      // Se pasean un poco por el escenario.
      if (plano.tipo === 'grupo') px += Math.sin(t * .9 + i * 2) * 35;
      accion(c.accion, ch, px, py, s, t, local, plano, i);
    });
    ctx.restore();
  }

  // ---- Acciones: lo que hace cada personaje dentro del plano.
  function accion(nombre, ch, px, py, s, t, local, plano, i) {
    const dur = plano.fin - plano.inicio;
    let sy = 1, rot = 0;
    if (nombre === 'camina') { px += (local / dur - .5) * 260 * (plano.dir || 1); py -= Math.abs(Math.sin(t * 9 + i)) * 16 * s; }
    if (nombre === 'salta') py -= Math.abs(Math.sin(t * 5.5 + i)) * 70 * s;
    if (nombre === 'tiembla') px += Math.sin(t * 70 + i) * 6 * s;
    if (nombre === 'abatido') { sy = .86; rot = -.06; }
    ctx.save(); ctx.translate(px, py); ctx.rotate(rot); ctx.scale(1, sy);
    drawCharacter(ch, 0, 0, s, true);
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
    const y0 = H * (W < H ? .47 : .86), maxAncho = W - 110;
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

  let bufA = null, bufB = null;
  function lienzo() { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }

  // Un plano completo (escenario, personajes, acabado), sin textos encima.
  function dibujarPlano(plano, t, empuje = 0) {
    const local = t - plano.inicio;
    ctx.save();
    if (plano.mood === 'crash') ctx.translate(Math.sin(t * 9) * 3, Math.cos(t * 7) * 2);
    personajes(plano, t, local, empuje);
    ctx.restore();
    const v = ctx.createRadialGradient(W / 2, H / 2, W * .45, W / 2, H / 2, H * .75);
    v.addColorStop(0, 'transparent'); v.addColorStop(1, 'rgba(0,0,0,.75)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = .3; ctx.fillStyle = ctx.createPattern(grainCanvas, 'repeat');
    ctx.translate((t * 613) % 256, (t * 331) % 256); ctx.fillRect(-256, -256, W + 512, H + 512); ctx.restore();
    if (plano.mood === 'crash' && Math.sin(t * 9) > .6) { ctx.fillStyle = 'rgba(220,38,38,.12)'; ctx.fillRect(0, 0, W, H); }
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

    for (const ob of TL.objetos || []) objeto(ob, t);
    for (const ed of TL.editoriales || []) editorial(ed, t);
    for (const st of TL.sellos) sello(st, t);
    for (const g of TL.subtitulos) subtitulo(g, t);
  };
})();
true;
