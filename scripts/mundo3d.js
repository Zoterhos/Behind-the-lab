// Escenarios 3D de Behind The Lab, hechos por código con Three.js (scripts/vendor/three.min.js).
// Estilo de caricatura: formas low-poly, sombreado por tonos y contorno negro grueso, para que
// los personajes 2D del elenco se vean del mismo mundo. Cada cuadro depende solo del tiempo.
//
// Escenarios: planeta_para (la Tierra frena en seco), planeta_oceanos (el agua se va a los polos),
// planeta_dia (un lado arde y el otro se congela), superficie (pueblo con casas y árboles),
// superficie_vuela (todo sale disparado de lado), superficie_vacia (queda el suelo pelado y un poste).
(() => {
  if (!window.THREE) return;
  const T = THREE;
  const TINTA = 0x0a0712;
  let renderer = null, ancho = 0, alto = 0;

  const rnd = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const ease = (x) => 1 - Math.pow(1 - Math.min(Math.max(x, 0), 1), 3);
  const easeIn = (x) => Math.pow(Math.min(Math.max(x, 0), 1), 2);

  // Rampa de 3 tonos: sombreado plano de caricatura.
  const tonos = (() => {
    const d = new Uint8Array([90, 170, 255]);
    const tx = new T.DataTexture(d, 3, 1, T.RedFormat);
    tx.minFilter = tx.magFilter = T.NearestFilter; tx.needsUpdate = true;
    return tx;
  })();
  const toon = (color, extra = {}) => new T.MeshToonMaterial(Object.assign({ color, gradientMap: tonos }, extra));
  const tintaMat = new T.MeshBasicMaterial({ color: TINTA, side: T.BackSide });

  // Contorno: copia negra un poco más grande vista por detrás (casco invertido).
  function conContorno(mesh, grosor = 1.06) {
    const borde = new T.Mesh(mesh.geometry, tintaMat);
    borde.scale.setScalar(grosor);
    mesh.add(borde);
    return mesh;
  }

  function cielo(arriba, abajo) {
    const c = document.createElement('canvas'); c.width = 4; c.height = 256;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, arriba); gr.addColorStop(1, abajo);
    g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
    const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace;
    return tx;
  }

  // ---------------------------------------------------------------- planeta
  const P = {};
  function crearPlaneta() {
    P.escena = new T.Scene();
    P.escena.background = new T.Color(0x05080f);
    P.camara = new T.PerspectiveCamera(40, 9 / 16, .1, 200);
    // Estrellas.
    const pos = [];
    for (let i = 0; i < 900; i++) {
      const u = rnd(i) * 2 - 1, a = rnd(i + 500) * Math.PI * 2, r = 60;
      pos.push(Math.sqrt(1 - u * u) * Math.cos(a) * r, u * r, Math.sqrt(1 - u * u) * Math.sin(a) * r);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    P.estrellas = new T.Points(g, new T.PointsMaterial({ color: 0xdff4ff, size: .22, sizeAttenuation: true }));
    P.escena.add(P.estrellas);

    // Tierra: icosaedro con relieve; el mar es otra esfera que lo cubre en lo bajo.
    P.tierra = new T.Group();
    // Continentes reales (mapa_tierra.js): cada cara toma la clase del punto del mapa bajo su centro.
    const M = window.MAPA_TIERRA, clases = new Uint8Array(M ? M.ancho * M.alto : 0);
    if (M) {
      let k = 0;
      for (const fila of M.filas.split('|')) for (const tramo of fila.split(',')) {
        const [c, n] = tramo.split(':').map(Number); clases.fill(c, k, k + n); k += n;
      }
    }
    const claseEn = (x, y, z) => {
      if (!M) return alturaEn(x, y, z) > -.05 ? 1 : 0;
      const r = Math.hypot(x, y, z), lat = Math.asin(y / r), lon = Math.atan2(x, z);
      const u = Math.min(M.ancho - 1, Math.floor((lon / (2 * Math.PI) + .5) * M.ancho));
      const v = Math.min(M.alto - 1, Math.floor((.5 - lat / Math.PI) * M.alto));
      return clases[v * M.ancho + u];
    };
    const PALETA = [[0.2, 0.5, 0.75], [0.38, 0.74, 0.32], [0.93, 0.79, 0.48], [0.97, 0.98, 1], [0.16, 0.55, 0.25], [0.45, 0.6, 0.38]];
    const geo = new T.IcosahedronGeometry(1, 6).toNonIndexed();
    const v = geo.attributes.position, colores = [];
    const alturaEn = (x, y, z) => .55 * Math.sin(x * 3.1 + 1.7) * Math.cos(z * 2.7) + .45 * Math.sin(y * 4.3 + x * 1.3) + .3 * Math.cos(z * 5.2 - y * 2.1);
    for (let i = 0; i < v.count; i += 3) {
      let cx = 0, cy = 0, cz = 0;
      for (let k = 0; k < 3; k++) { cx += v.getX(i + k); cy += v.getY(i + k); cz += v.getZ(i + k); }
      const c = claseEn(cx / 3, cy / 3, cz / 3);
      const sombra = .93 + .07 * Math.sin(cx * 40 + cz * 31);   // leve variación de tono por cara
      const col = PALETA[c].map((q) => Math.min(1, q * sombra));
      const tierra = c !== 0;
      for (let k = 0; k < 3; k++) {
        const x = v.getX(i + k), y = v.getY(i + k), z = v.getZ(i + k);
        const f = tierra ? 1.022 + .012 * Math.max(0, alturaEn(x * 2, y * 2, z * 2)) + (c === 3 ? .006 : 0) : .995;
        v.setXYZ(i + k, x * f, y * f, z * f);
        colores.push(...col);
      }
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colores, 3));
    geo.computeVertexNormals();
    P.suelo = conContorno(new T.Mesh(geo, toon(0xffffff, { vertexColors: true, flatShading: true })), 1.025);
    P.tierra.add(P.suelo);
    P.mar = conContorno(new T.Mesh(new T.IcosahedronGeometry(1.012, 4), toon(0x1f78c8, { flatShading: true })), 1.03);
    P.tierra.add(P.mar);
    // Nubes.
    P.nubes = new T.Group();
    for (let i = 0; i < 9; i++) {
      const n = new T.Group();
      for (let k = 0; k < 3; k++) {
        const b = new T.Mesh(new T.IcosahedronGeometry(.09 + .04 * rnd(i * 3 + k), 1), toon(0xffffff, { flatShading: true }));
        b.position.set(k * .09 - .09, rnd(i + k) * .03, 0); n.add(b);
      }
      const a = rnd(i * 7) * Math.PI * 2, b2 = (rnd(i * 11) - .5) * 2.2;
      n.position.set(Math.cos(a) * Math.cos(b2) * 1.13, Math.sin(b2) * 1.13, Math.sin(a) * Math.cos(b2) * 1.13);
      n.lookAt(0, 0, 0);
      P.nubes.add(n);
    }
    P.tierra.add(P.nubes);
    P.tierra.rotation.z = .41;  // inclinación del eje
    P.escena.add(P.tierra);
    // Luna con cráteres (planeta_luna).
    P.luna = new T.Group();
    const lg = new T.IcosahedronGeometry(.3, 2).toNonIndexed(), lv = lg.attributes.position, lc = [];
    for (let i = 0; i < lv.count; i += 3) {
      const g = .72 + .2 * rnd(i * .37); for (let k = 0; k < 3; k++) lc.push(g, g, g * 1.02);
    }
    lg.setAttribute('color', new T.Float32BufferAttribute(lc, 3)); lg.computeVertexNormals();
    P.luna.add(conContorno(new T.Mesh(lg, toon(0xffffff, { vertexColors: true, flatShading: true })), 1.05));
    for (let i = 0; i < 6; i++) {
      const c = new T.Mesh(new T.CircleGeometry(.04 + .03 * rnd(i), 10), new T.MeshBasicMaterial({ color: 0x8a8f99 }));
      const a = rnd(i * 3) * 2.4 - 1.2, b = rnd(i * 7) * 1.6 - .8;
      c.position.set(Math.sin(a) * Math.cos(b) * .302, Math.sin(b) * .302, Math.cos(a) * Math.cos(b) * .302);
      c.lookAt(c.position.clone().multiplyScalar(2)); P.luna.add(c);
    }
    P.luna.visible = false; P.escena.add(P.luna);
    // Nube de "puf" cuando la Luna desaparece.
    P.puf = new T.Group();
    for (let i = 0; i < 9; i++) {
      const b = conContorno(new T.Mesh(new T.IcosahedronGeometry(.12 + .06 * rnd(i), 1), toon(0xf4f4f8, { flatShading: true })), 1.08);
      b.userData.dir = new T.Vector3(rnd(i) - .5, rnd(i + 3) - .5, rnd(i + 6) - .5).normalize();
      P.puf.add(b);
    }
    P.puf.visible = false; P.escena.add(P.puf);

    P.sol = new T.DirectionalLight(0xffffff, 1.25); P.sol.position.set(3, 1.5, 4);
    P.escena.add(P.sol);
    P.amb = new T.AmbientLight(0x6688aa, .55); P.escena.add(P.amb);
  }

  function planeta(variante, local, t) {
    if (!P.escena) crearPlaneta();
    const giro = P.tierra.children[0];
    P.mar.scale.set(1, 1, 1); P.mar.material.color.set(0x1f78c8); P.sol.position.set(3, 1.5, 4);
    P.sol.color.set(0xffffff); P.sol.intensity = 1.25; P.amb.color.set(0x6688aa); P.amb.intensity = .55;
    let ang = 0, sacudida = 0, dist = 5.6, alturaCam = .4;
    if (variante === 'planeta_para') {
      // Gira rápido y frena en seco hacia el segundo 1.3: todo tiembla.
      const tf = 1.3;
      ang = local < tf ? local * 2.6 - easeIn(local / tf) * 1.0 : tf * 2.6 - 1.0;
      sacudida = local > tf - .1 && local < tf + .9 ? Math.sin(local * 70) * .03 * (1 - (local - tf) / .9) : 0;
      dist = 6.4 - 1 * ease(local / 3);
    } else if (variante === 'planeta_oceanos') {
      // Sin giro no hay abultamiento: el agua se va hacia los polos y aparece tierra en el ecuador.
      const f = ease((local - .2) / 2.2);
      P.mar.scale.set(1 - .1 * f, 1 + .28 * f, 1 - .1 * f);
      ang = .8; dist = 5.6; alturaCam = .4 + 1.6 * ease(local / 3);
    } else if (variante === 'planeta_dia') {
      // Medio planeta bajo el sol sin parar, el otro medio a oscuras y helado.
      ang = 1.6; dist = 5.8 - .4 * ease(local / 4);
      P.sol.color.set(0xffb070); P.sol.intensity = 2.1; P.sol.position.set(6, .5, .5);
      P.amb.color.set(0x2a4a9a); P.amb.intensity = .25;
    }
    P.luna.visible = false; P.puf.visible = false; P.tierra.rotation.set(0, 0, .41);
    if (variante === 'planeta_gira') {
      // Gira tranquilo, como debe ser.
      ang = local * .9; dist = 5.8;
    } else if (variante === 'planeta_luna') {
      // La Luna da la vuelta… y al llegar el sello hace ¡puf!
      ang = local * .5; dist = 7.4; alturaCam = 1.2;
      // Bien a la vista: arriba a la derecha, delante del planeta.
      const ar = P.arranque || 99, d = local - ar;
      P.luna.visible = d < 0; P.luna.position.set(.85 + Math.sin(t * .8) * .12, 1.55 + Math.sin(t * 1.1) * .06, 1.5); P.luna.rotation.y = t;
      if (d >= 0 && d < 1.2) {
        P.puf.visible = true; P.puf.position.copy(P.luna.position);
        P.puf.children.forEach((b) => { b.position.copy(b.userData.dir).multiplyScalar(.1 + ease(d / .6) * .5); b.scale.setScalar(Math.max(.01, 1.2 - d)); });
      }
    } else if (variante === 'planeta_tambalea') {
      // Sin la Luna el eje se tambalea de un lado a otro.
      ang = local * .8; dist = 5.8;
      P.tierra.rotation.set(Math.sin(local * 2.1) * .5, 0, .41 + Math.sin(local * 1.4) * .8);
    } else if (variante === 'planeta_frena') {
      // La Luna frena el giro poco a poco: el día se alarga.
      ang = 6 * (1 - Math.exp(-local * .6)); dist = 7.2; alturaCam = 1;
      P.luna.visible = true; const a = 1.9 + local * .4; P.luna.position.set(Math.cos(a) * 2.3, .75, Math.sin(a) * 2.3);
    }
    giro.rotation.y = ang; P.mar.rotation.y = ang; P.nubes.rotation.y = ang * 1.05;
    P.tierra.position.set(sacudida, sacudida * .6, 0);
    const orb = .25 + local * .05;
    P.camara.position.set(Math.sin(orb) * dist, alturaCam, Math.cos(orb) * dist);
    P.camara.lookAt(0, .5, 0);  // planeta un poco abajo: arriba quedan los subtítulos
    P.estrellas.rotation.y = t * .01;
    return P;
  }

  // ---------------------------------------------------------------- superficie
  const S = {};
  function casa(i) {
    const g = new T.Group();
    const colores = [0xf4efe6, 0xffd23f, 0x9fe7ff, 0xffb4c8, 0xc8f0a0];
    const cuerpo = conContorno(new T.Mesh(new T.BoxGeometry(1, .8, 1), toon(colores[i % colores.length], { flatShading: true })), 1.06);
    cuerpo.position.y = .4; g.add(cuerpo);
    const techo = conContorno(new T.Mesh(new T.ConeGeometry(.85, .6, 4), toon(0xd9473f, { flatShading: true })), 1.06);
    techo.position.y = 1.1; techo.rotation.y = Math.PI / 4; g.add(techo);
    const puerta = new T.Mesh(new T.BoxGeometry(.25, .4, .02), toon(0x5a3a22)); puerta.position.set(0, .2, .51); g.add(puerta);
    return g;
  }
  function arbol(i) {
    const g = new T.Group();
    const tronco = conContorno(new T.Mesh(new T.CylinderGeometry(.07, .1, .6, 6), toon(0x7a4a26, { flatShading: true })), 1.1);
    tronco.position.y = .3; g.add(tronco);
    const copa = conContorno(new T.Mesh(new T.IcosahedronGeometry(.42 + .1 * rnd(i), 0), toon(0x3fae4a, { flatShading: true })), 1.07);
    copa.position.y = .85; g.add(copa);
    return g;
  }
  function crearSuperficie() {
    S.escena = new T.Scene();
    S.escena.background = cielo('#5ab8f0', '#d8f2ff');
    S.escena.fog = new T.Fog(0xcfeeff, 14, 34);
    S.camara = new T.PerspectiveCamera(46, 9 / 16, .1, 120);
    const geo = new T.PlaneGeometry(80, 80, 40, 40);
    geo.rotateX(-Math.PI / 2);
    const v = geo.attributes.position;
    for (let i = 0; i < v.count; i++) {
      const x = v.getX(i), z = v.getZ(i);
      v.setY(i, (Math.abs(x) < 2.2 ? 0 : .35 * Math.sin(x * .5) * Math.cos(z * .4)) + (z < -18 ? (-z - 18) * .25 : 0));
    }
    geo.computeVertexNormals();
    S.suelo = new T.Mesh(geo, toon(0x7cc85a, { flatShading: true }));
    S.escena.add(S.suelo);
    const camino = new T.Mesh(new T.PlaneGeometry(1.6, 80), toon(0xd8c79a)); camino.rotation.x = -Math.PI / 2; camino.position.y = .02;
    S.escena.add(camino);
    // Pueblo: casas y árboles a los lados del camino.
    S.cosas = [];
    for (let i = 0; i < 18; i++) {
      const lado = i % 2 ? 1 : -1, z = 4 - Math.floor(i / 2) * 2.6 - rnd(i) * .8;
      const o = i % 3 === 1 ? arbol(i) : casa(i);
      o.position.set(lado * (1.8 + rnd(i * 3) * 1.6), 0, z);
      o.rotation.y = (rnd(i * 5) - .5) * .6;
      o.userData = { base: o.position.clone(), giro: o.rotation.y, retraso: rnd(i * 9) * .35, vel: 9 + rnd(i * 13) * 7 };
      S.escena.add(o); S.cosas.push(o);
    }
    // Poste al que agarrarse (escena "superficie_vacia").
    S.poste = new T.Group();
    const palo = conContorno(new T.Mesh(new T.CylinderGeometry(.06, .07, 2.4, 6), toon(0x8a6a4a, { flatShading: true })), 1.15);
    palo.position.y = 1.2; S.poste.add(palo);
    const travesano = conContorno(new T.Mesh(new T.BoxGeometry(.9, .08, .08), toon(0x8a6a4a)), 1.15);
    travesano.position.y = 2.25; S.poste.add(travesano);
    S.poste.position.set(.55, 0, 1.2);
    S.escena.add(S.poste);
    // Polvo.
    const pos = [];
    for (let i = 0; i < 400; i++) pos.push((rnd(i) - .5) * 30, rnd(i + 99) * 3, (rnd(i + 199) - .5) * 30 - 4);
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    S.polvo = new T.Points(pg, new T.PointsMaterial({ color: 0xc9a77a, size: .16, transparent: true, opacity: 0 }));
    S.escena.add(S.polvo);
    S.hemi = new T.HemisphereLight(0xffffff, 0x88aa66, .7); S.escena.add(S.hemi);
    S.sol = new T.DirectionalLight(0xffffff, .9); S.sol.position.set(-4, 8, 6); S.escena.add(S.sol);
    S.camino = camino;
    S.cielos = {
      dia: cielo('#5ab8f0', '#d8f2ff'), calor: cielo('#ff7a2e', '#ffd27a'),
      hielo: cielo('#1b2a5a', '#7fa6d6'), noche: cielo('#02040c', '#0b1636'),
    };
    // Estrellas para la noche.
    const ep = [];
    for (let i = 0; i < 500; i++) { const a = rnd(i) * Math.PI - Math.PI, b = .08 + rnd(i + 40) * 1.2; ep.push(Math.sin(a) * 50 * Math.cos(b), Math.sin(b) * 50, Math.cos(a) * 50 * Math.cos(b) - 10); }
    const eg = new T.BufferGeometry(); eg.setAttribute('position', new T.Float32BufferAttribute(ep, 3));
    S.estrellas = new T.Points(eg, new T.PointsMaterial({ color: 0xffffff, size: .35 })); S.escena.add(S.estrellas);
    // Nieve que cae (superficie_hielo).
    const np = []; for (let i = 0; i < 700; i++) np.push((rnd(i) - .5) * 20, rnd(i + 7) * 8, (rnd(i + 9) - .5) * 20);
    const ng = new T.BufferGeometry(); ng.setAttribute('position', new T.Float32BufferAttribute(np, 3));
    S.nieve = new T.Points(ng, new T.PointsMaterial({ color: 0xffffff, size: .12 })); S.escena.add(S.nieve);
  }

  // ---------------------------------------------------------------- playa (mareas)
  const B = {};
  function crearPlaya() {
    B.escena = new T.Scene();
    B.escena.background = cielo('#4fb0ee', '#ffe9c4');
    B.camara = new T.PerspectiveCamera(46, 9 / 16, .1, 120);
    const arena = new T.PlaneGeometry(60, 60, 30, 30); arena.rotateX(-Math.PI / 2);
    const v = arena.attributes.position;
    for (let i = 0; i < v.count; i++) { const z = v.getZ(i); v.setY(i, -z * .06 + .05 * Math.sin(v.getX(i) * 1.3)); }
    arena.computeVertexNormals();
    B.escena.add(new T.Mesh(arena, toon(0xe8c47e, { flatShading: true })));
    const mg = new T.PlaneGeometry(80, 40, 40, 20); mg.rotateX(-Math.PI / 2);
    B.mar = new T.Mesh(mg, toon(0x2a8fd6, { flatShading: true, transparent: true, opacity: .93 }));
    B.escena.add(B.mar);
    B.espuma = new T.Mesh(new T.PlaneGeometry(80, .35), toon(0xffffff)); B.espuma.rotation.x = -Math.PI / 2; B.escena.add(B.espuma);
    // Palmeras, rocas, cangrejos y conchas.
    B.cosas = [];
    for (let i = 0; i < 5; i++) {
      const g = new T.Group(), lado = i % 2 ? 1 : -1;
      const tronco = conContorno(new T.Mesh(new T.CylinderGeometry(.07, .12, 2.2, 6), toon(0x9a6a3a, { flatShading: true })), 1.1);
      tronco.position.y = 1.1; tronco.rotation.z = lado * .15; g.add(tronco);
      for (let k = 0; k < 6; k++) {
        const h = conContorno(new T.Mesh(new T.ConeGeometry(.16, 1.1, 4), toon(0x3fae4a, { flatShading: true })), 1.08);
        h.position.set(lado * .17, 2.2, 0); h.rotation.set(Math.cos(k) * 1.2, k, Math.PI / 2 + Math.sin(k) * 1.1); g.add(h);
      }
      g.position.set(lado * (2.6 + rnd(i) * 1.5), .3, 3 - i * 2.4); B.escena.add(g);
    }
    for (let i = 0; i < 7; i++) {
      const r = conContorno(new T.Mesh(new T.IcosahedronGeometry(.25 + .2 * rnd(i), 0), toon(0x7d8796, { flatShading: true })), 1.08);
      r.position.set((rnd(i * 3) - .5) * 7, .05, -3 - rnd(i * 5) * 6); B.escena.add(r);
    }
    B.cangrejos = [];
    for (let i = 0; i < 3; i++) {
      const c = new T.Group();
      c.add(conContorno(new T.Mesh(new T.SphereGeometry(.16, 10, 8), toon(0xe0483a)), 1.12));
      for (const l of [-1, 1]) { const p = conContorno(new T.Mesh(new T.SphereGeometry(.07, 8, 6), toon(0xe0483a)), 1.15); p.position.set(l * .2, .05, .1); c.add(p); }
      c.position.set(-1 + i * 1.2, .12, -1.5 - i * .8); B.escena.add(c); B.cangrejos.push(c);
    }
    B.escena.add(new T.HemisphereLight(0xffffff, 0xd8b880, .42));
    const sol = new T.DirectionalLight(0xffffff, .62); sol.position.set(-4, 8, 6); B.escena.add(sol);
  }
  function playa(variante, local, t) {
    if (!B.escena) crearPlaya();
    // La marea sube y baja; sin Luna, apenas se mueve.
    const amp = variante === 'playa_quieta' ? .35 + .65 * Math.exp(-local * .8) : 1;
    const orilla = -1.2 + Math.sin(t * 1.4) * 2.6 * amp;
    B.mar.position.set(0, .02 + (orilla + 1.2) * -.06 + .25, orilla - 20);
    const v = B.mar.geometry.attributes.position;
    for (let i = 0; i < v.count; i++) v.setY(i, Math.sin(v.getX(i) * .8 + t * 3) * .05 + Math.cos(v.getZ(i) * .7 + t * 2) * .05);
    v.needsUpdate = true;
    B.espuma.position.set(0, B.mar.position.y + .08, orilla);
    B.cangrejos.forEach((c, i) => { c.position.x = -1 + i * 1.2 + Math.sin(t * 3 + i) * .4; c.rotation.y = Math.sin(t * 2 + i) * .4; });
    B.camara.position.set(Math.sin(t * .3) * .2, 1.5, 7 - local * .2);
    B.camara.lookAt(0, .9, -4);
    return B;
  }

  function superficie(variante, local, t) {
    if (!S.escena) crearSuperficie();
    let empuje = 0;  // 0 = quieto, 1 = todo sale volando hacia la derecha
    if (variante === 'superficie_vuela') empuje = 1;
    const vacio = variante === 'superficie_vacia';
    // Paleta: día normal, calor sin fin, hielo, noche sin Luna.
    const modo = variante === 'superficie_calor' ? 'calor' : variante === 'superficie_hielo' ? 'hielo' : variante === 'superficie_noche' ? 'noche' : 'dia';
    S.escena.background = S.cielos[modo];
    S.suelo.material.color.set(modo === 'calor' ? 0xd9b25a : modo === 'hielo' ? 0xeaf4ff : modo === 'noche' ? 0x2f5a3a : 0x7cc85a);
    S.camino.material.color.set(modo === 'hielo' ? 0xc8dcf0 : modo === 'noche' ? 0x5a5648 : 0xd8c79a);
    S.escena.fog.color.set(modo === 'calor' ? 0xffc070 : modo === 'hielo' ? 0x9ab8e0 : modo === 'noche' ? 0x0b1636 : 0xcfeeff);
    S.hemi.intensity = modo === 'noche' ? .28 : .7; S.sol.intensity = modo === 'noche' ? .15 : modo === 'calor' ? 1.3 : .9;
    S.sol.color.set(modo === 'calor' ? 0xffb070 : modo === 'hielo' ? 0xbcd4ff : 0xffffff);
    S.estrellas.visible = modo === 'noche';
    S.nieve.visible = modo === 'hielo';
    if (modo === 'hielo') {
      const np = S.nieve.geometry.attributes.position;
      for (let i = 0; i < np.count; i++) np.setY(i, 8 - ((rnd(i + 7) * 8 + t * (1.2 + rnd(i) * .8)) % 8));
      np.needsUpdate = true;
    }
    S.cosas.forEach((o) => o.traverse((m) => { if (m.material && m.material.color && m.material !== tintaMat) {
      m.userData.c0 = m.userData.c0 || m.material.color.clone();
      m.material.color.copy(m.userData.c0); if (modo === 'hielo') m.material.color.lerp(new T.Color(0xffffff), .55);
      if (modo === 'calor') m.material.color.lerp(new T.Color(0xc08a40), .35);
    } }));
    S.cosas.forEach((o, i) => {
      const u = o.userData;
      o.visible = !vacio;
      o.position.copy(u.base); o.rotation.set(0, u.giro, 0);
      if (empuje) {
        const tt = Math.max(0, local - .25 - u.retraso);
        o.position.x += u.vel * tt * tt * .45 + tt * 2;
        o.position.y += Math.sin(Math.min(tt * 2.2, Math.PI)) * 1.4 + tt * .8;
        o.rotation.z = -tt * (3 + i % 3); o.rotation.x = tt * (i % 2 ? 2 : -1.5);
      } else if (!vacio) {
        o.rotation.z = Math.sin(t * 1.3 + i) * .015;  // brisa
      }
    });
    S.poste.visible = vacio;
    if (vacio) {
      // El poste aguanta un instante y sale arrancado de cuajo (cuando el sello dice NO).
      const tiron = Math.max(0, local - (S.arranque || 99));
      S.poste.rotation.z = -Math.min(tiron * 2.5, 1.4);
      S.poste.position.set(.55 + tiron * tiron * 14, Math.sin(Math.min(tiron * 3, Math.PI)) * .8, 1.2);
    }
    // Polvo que corre de izquierda a derecha.
    const pol = S.polvo.geometry.attributes.position;
    S.polvo.material.opacity = empuje || vacio ? .85 : 0;
    for (let i = 0; i < pol.count; i++) {
      const x0 = (rnd(i) - .5) * 30;
      pol.setX(i, ((x0 + 15 + t * (8 + 6 * rnd(i * 3))) % 30) - 15);
    }
    pol.needsUpdate = true;
    // Cámara a la altura de una persona, avanzando despacio; tiembla cuando todo vuela.
    const temblor = empuje ? Math.sin(t * 47) * .05 : vacio ? Math.sin(t * 31) * .025 : 0;
    S.camara.position.set(temblor, 1.35 + temblor, 7.2 - local * .25);
    S.camara.lookAt(0, 1.25, -4);
    return S;
  }

  // ---------------------------------------------------------------- API
  window.MUNDO3D = {
    escenarios: ['planeta_para', 'planeta_oceanos', 'planeta_dia', 'planeta_gira', 'planeta_luna', 'planeta_tambalea', 'planeta_frena',
      'superficie', 'superficie_vuela', 'superficie_vacia', 'superficie_calor', 'superficie_hielo', 'superficie_noche', 'playa', 'playa_quieta'],
    // Dibuja el escenario en el contexto 2D (ocupa todo el cuadro).
    dibujar(ctx, lugar, t, local, W, H, opciones = {}) {
      if (!renderer || ancho !== W || alto !== H) {
        renderer = renderer || new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
        renderer.setPixelRatio(1); renderer.setSize(W, H, false);
        renderer.outputColorSpace = T.SRGBColorSpace;
        ancho = W; alto = H;
        if (P.camara) P.camara.aspect = W / H;
        if (S.camara) S.camara.aspect = W / H;
      }
      S.arranque = opciones.arranque; P.arranque = opciones.arranque;
      const m = lugar.startsWith('planeta') ? planeta(lugar, local, t) : lugar.startsWith('playa') ? playa(lugar, local, t) : superficie(lugar, local, t);
      m.camara.aspect = W / H; m.camara.updateProjectionMatrix();
      renderer.render(m.escena, m.camara);
      ctx.drawImage(renderer.domElement, 0, 0, W, H);
      // Dónde queda la cima del planeta en pantalla: ahí se para el personaje.
      if (lugar.startsWith('planeta')) {
        // Cima vista desde la cámara (no la del eje inclinado): centro + "arriba" de la cámara.
        const c3 = new T.Vector3().setFromMatrixPosition(P.tierra.matrixWorld);
        const arriba = new T.Vector3(0, 1, 0).applyQuaternion(P.camara.quaternion).multiplyScalar(1.06);
        const tope = c3.clone().add(arriba).project(P.camara);
        const centro = c3.clone().project(P.camara);
        this.ancla = { x: (tope.x + 1) / 2 * W, y: (1 - tope.y) / 2 * H, cx: (centro.x + 1) / 2 * W, cy: (1 - centro.y) / 2 * H };
      } else this.ancla = null;
      return this.ancla;
    },
  };
})();
true;
