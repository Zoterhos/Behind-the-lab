// Miniatura automática de Behind The Lab, limpia y de alto contraste:
// fondo azul noche, 2-3 palabras grandes (marfil + cian) y los personajes principales
// con luz de contorno cian. Sin sellos, cifras sueltas ni marcas: nada más.
// Se inyecta en el HTML del elenco después de escenarios.js, rostros.js y motor.js.
(() => {
  const C = { negro: '#05080F', pizarra: '#0B1220', oro: '#38E1FF', marfil: '#EEF4FA', rojo: '#FF4D6D' };
  window.requestAnimationFrame = () => 0;

  // Sin la ficha de saldo de la hoja.
  const fuente = drawCharacter.toString().replace(/const badgeY=[\s\S]*?ctx\.fillText\(char\.ticker,0,badgeY-4\);/, '');
  const dibujar = fuente === drawCharacter.toString() ? drawCharacter : eval('(' + fuente + ')');
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };

  function fondo(W, H, glow, cx, cy) {
    ctx.fillStyle = C.negro; ctx.fillRect(0, 0, W, H);
    const R = Math.max(W, H);
    let g = ctx.createRadialGradient(cx, cy, R * .03, cx, cy, R * .6);
    g.addColorStop(0, rgba(glow, .38)); g.addColorStop(.5, rgba(C.pizarra, .85)); g.addColorStop(1, C.negro);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Campo de estrellas fijo: el cielo de Behind The Lab sin ruido visual.
    ctx.save();
    let semilla = 11;
    const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; };
    for (let i = 0; i < 160; i++) {
      const x = azar() * W, y = azar() * H, r = .6 + azar() * 1.8;
      ctx.fillStyle = `rgba(220,245,255,${.25 + azar() * .55})`;
      ctx.beginPath(); ctx.arc(x, y, r * Math.max(W, H) / 1280, 0, 7); ctx.fill();
    }
    ctx.restore();
  }

  // Luz de contorno: el personaje se pinta dos veces, primero como silueta dorada
  // difuminada (el halo del rim light) y encima el dibujo normal.
  function personaje(id, x, y, s, mood) {
    currentMood = mood; time = 1.3;
    const ch = CAST[id];
    ctx.save();
    ctx.shadowColor = rgba(C.oro, .95); ctx.shadowBlur = 40 * s / 2.7;
    dibujar(ch, x, y, s, false);
    ctx.restore();
    ctx.save();
    ctx.shadowColor = rgba('#9EF3FF', .6); ctx.shadowBlur = 12 * s / 2.7;
    dibujar(ch, x, y, s, false);
    ctx.restore();
  }

  function contraluz(x, y, r) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(56,225,255,.30)'); g.addColorStop(.55, 'rgba(56,225,255,.08)'); g.addColorStop(1, 'rgba(56,225,255,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Tamaño común para las dos líneas: el de la que menos cabe. Así no se pisan.
  function ajustar(lineas, tam, max) {
    let t = tam;
    const cabe = () => lineas.every((l) => { ctx.font = `900 ${t}px "BTD Serif"`; return ctx.measureText(l).width <= max; });
    while (!cabe() && t > 20) t -= 4;
    return t;
  }

  function texto(str, x, y, opts) {
    const { tam, color, max, align = 'center' } = opts;
    let t = tam;
    ctx.font = `900 ${t}px "BTD Serif"`;
    while (ctx.measureText(str).width > max && t > 20) { t -= 4; ctx.font = `900 ${t}px "BTD Serif"`; }
    ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.95)'; ctx.shadowBlur = t * .2; ctx.shadowOffsetY = t * .04;
    ctx.fillStyle = color; ctx.fillText(str, x, y);
    ctx.restore();
    return { ancho: ctx.measureText(str).width, tam: t };
  }

  function grano(W, H) {
    const img = ctx.getImageData(0, 0, W, H), d = img.data;
    let seed = 7;
    for (let i = 0; i < d.length; i += 4) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const n = ((seed >> 16) % 13) - 6;
      d[i] += n; d[i + 1] += n; d[i + 2] += n;
    }
    ctx.putImageData(img, 0, 0);
    const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .45, W / 2, H / 2, Math.max(W, H) * .7);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.65)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }

  // cfg: { ancho, alto, lineas: ['$5M', 'GONE'], personajes: [{id, mood}], tono: 'crash'|'win'|'neutral' }
  window.__miniatura_auto = (cfg) => {
    const W = cfg.ancho, H = cfg.alto, hor = W > H;
    canvas.width = W; canvas.height = H;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const glow = cfg.tono === 'crash' ? '#8E1C3A' : cfg.tono === 'win' ? C.oro : '#2A4A7A';
    const ps = cfg.personajes.slice(0, 2);
    const lineas = cfg.lineas.slice(0, 2);

    if (hor) {
      // 16:9 — texto a la izquierda, personajes a la derecha.
      const cx = W * .72, cy = H * .55;
      fondo(W, H, glow, cx, cy);
      const s = ps.length > 1 ? 1.75 : 2.05, pie = H * 1.12;
      contraluz(cx, H * .42, H * .7);
      ps.forEach((p, i) => personaje(Number(p.id), ps.length > 1 ? W * (.6 + .24 * i) : cx, pie, s, p.mood));
      const g = ctx.createLinearGradient(0, 0, W * .62, 0);
      g.addColorStop(0, 'rgba(5,8,15,.92)'); g.addColorStop(.75, 'rgba(5,8,15,.55)'); g.addColorStop(1, 'rgba(5,8,15,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W * .62, H);
      const x = W * .06, max = W * .5;
      if (lineas.length === 1) texto(lineas[0], x, H * .6, { tam: 190, color: C.oro, max, align: 'left' });
      else {
        const t = ajustar(lineas, 170, max), y0 = H * .5 - t * .1;
        texto(lineas[0], x, y0, { tam: t, color: C.marfil, max, align: 'left' });
        texto(lineas[1], x, y0 + t * .92, { tam: t, color: C.oro, max, align: 'left' });
      }
    } else {
      // 9:16 — texto arriba, personajes abajo.
      const cx = W / 2, cy = H * .7;
      fondo(W, H, glow, cx, cy);
      contraluz(cx, H * .62, W * .85);
      const s = ps.length > 1 ? 2.75 : 3.3, pie = ps.length > 1 ? H * 1.07 : H * 1.2;
      ps.forEach((p, i) => personaje(Number(p.id), ps.length > 1 ? W * (.28 + .44 * i) : cx, pie, s, p.mood));
      const g = ctx.createLinearGradient(0, H * .78, 0, H);
      g.addColorStop(0, 'rgba(5,8,15,0)'); g.addColorStop(1, 'rgba(5,8,15,.9)');
      ctx.fillStyle = g; ctx.fillRect(0, H * .78, W, H * .22);
      const max = W * .88;
      if (lineas.length === 1) texto(lineas[0], W / 2, H * .3, { tam: 250, color: C.oro, max });
      else {
        const t = ajustar(lineas, 210, max);
        texto(lineas[0], W / 2, H * .24, { tam: t, color: C.marfil, max });
        texto(lineas[1], W / 2, H * .24 + t * .95, { tam: t, color: C.oro, max });
      }
    }
    grano(W, H);
    return canvas.toDataURL('image/png');
  };
})();
true;
