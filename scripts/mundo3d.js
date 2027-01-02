// Escenarios 3D de Behind The Lab, hechos por código con Three.js (scripts/vendor/three.min.js).
// Estilo de caricatura: formas low-poly, sombreado por tonos y contorno negro grueso, para que
// los personajes 2D del elenco se vean del mismo mundo. Cada cuadro depende solo del tiempo.
//
// Escenarios: planeta_para (la Tierra frena en seco), planeta_oceanos (el agua se va a los polos),
// planeta_dia (un lado arde y el otro se congela), superficie (pueblo con casas y árboles),
// superficie_vuela (todo sale disparado de lado), superficie_vacia (queda el suelo pelado y un poste),
// superficie_flota (sin gravedad: todo sube despacio), superficie_cae (todo se desploma y rebota),
// superficie_tiembla (terremoto con grietas), superficie_torre (edificio de 20 pisos y nivel del mar),
// superficie_inundada (el agua sube por la calle), playa_sube (el mar se come la playa),
// planeta_deshielo (se derrite el hielo), planeta_nucleo (corte con el núcleo), planeta_expande
// (el planeta se hincha), planeta_aire (la atmósfera se escapa), planeta_ecuador (el agua se va al
// ecuador), planeta_florida (Florida desaparece bajo el mar).
// Asteroide: planeta_asteroide (se acerca), planeta_impacto, planeta_crater, planeta_ceniza (hollín),
// superficie_meteoro (segundo sol), superficie_everest (tamaños), superficie_fuego, superficie_ceniza,
// superficie_dino, playa_tsunami. Anillos: planeta_anillos, planeta_anillos_sombra, planeta_rompe,
// superficie_anillos, superficie_anillos_noche, superficie_linea (ecuador), superficie_bolidos.
// Tierra doble: planeta_doble (crece junto a la Tierra normal), planeta_grande, planeta_cohete (sube y
// vuelve a caer), superficie_cohete (no despega), superficie_montana (el Everest se encoge),
// superficie_pesada (árboles aplastados). Agujero negro: planeta_sol, planeta_colapso (el Sol se vuelve
// agujero), planeta_luz (la última luz), planeta_luna_oscura, planeta_succion, planeta_balanza,
// planeta_orbita, planeta_congela, superficie_apagon, superficie_congelada, superficie_hoyo (sobre la
// ciudad), playa_congela (el mar se hiela), fondo_marino (chimeneas volcánicas bajo el hielo).
// Hoyo por el centro de la Tierra: superficie_pozo, planeta_tunel (corte con el túnel; el personaje cae),
// planeta_tunel_centro, _sale, _vaiven, _total, planeta_rasguno (lo que hemos cavado), tunel_roca,
// tunel_rapido (bala), tunel_lava, tunel_centro (flechas), tunel_cero, tunel_veloz, tunel_frena, tunel_salida.
// Dos lunas: planeta_dos_lunas, planeta_marea, planeta_estira, planeta_lunas_alejan, planeta_lunas_choque,
// superficie_dos_lunas, superficie_lunas_brillo, superficie_eclipse, planeta_hermana, planeta_hermana_choque,
// planeta_cicatriz (la cara oculta de la Luna).
// Venus y Marte (video 15): venus (volcanes y lava), venus_aplasta (flechas de presión), venus_horno (plomo que se
// derrite), venus_presion (submarino aplastado), venus_acido, venus_sonda (muere a los 2 s), venus_sube (sale de las
// nubes), venus_nubes (cubierta de un dirigible), venus_ciudad; marte3d, marte3d_polvo (tormenta), marte3d_frio,
// marte3d_ojos, marte3d_rover, marte3d_cueva.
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

  // Roca espacial de caricatura: icosaedro abollado (misma abolladura para vértices que coinciden).
  function roca(radio, semilla, color = 0x8a7466, grosor = 1.05) {
    const g = new T.IcosahedronGeometry(radio, 2), v = g.attributes.position;
    for (let i = 0; i < v.count; i++) {
      const x = v.getX(i), y = v.getY(i), z = v.getZ(i);
      const f = .82 + .3 * rnd(Math.round(x / radio * 50) * 1.7 + Math.round(y / radio * 50) * 3.1 + Math.round(z / radio * 50) * 5.3 + semilla);
      v.setXYZ(i, x * f, y * f, z * f);
    }
    g.computeVertexNormals();
    return conContorno(new T.Mesh(g, toon(color, { flatShading: true })), grosor);
  }
  // Bola de fuego: roca con estela de llamas que apunta hacia +Y (se orienta con apuntar()).
  function bolaDeFuego(radio, semilla) {
    const g = new T.Group();
    [[1.35, 7, 0xff5a1f, .55], [1.05, 5, 0xffa51f, .8], [.7, 3.2, 0xfff0a0, .95]].forEach(([r, h, col, op], k) => {
      const m = new T.Mesh(new T.ConeGeometry(radio * r, radio * h, 14, 1, true), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, side: T.DoubleSide, depthWrite: false, fog: false }));
      m.position.y = radio * h / 2; m.renderOrder = 3 + k; g.add(m);
    });
    const r = roca(radio, semilla, 0x6e4a3c); r.material.emissive = new T.Color(0x7a2408); g.add(r); g.userData.roca = r;
    return g;
  }
  const ARRIBA = new T.Vector3(0, 1, 0);
  const apuntar = (g, dx, dy, dz) => g.quaternion.setFromUnitVectors(ARRIBA, new T.Vector3(-dx, -dy, -dz).normalize());
  // Banda de anillos como los de Saturno: textura radial con franjas y huecos.
  function geoAnillo(r1, r2, ini = 0, largo = Math.PI * 2) {
    const g = new T.RingGeometry(r1, r2, 160, 1, ini, largo), v = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < v.count; i++) uv.setXY(i, (Math.hypot(v.getX(i), v.getY(i)) - r1) / (r2 - r1), .5);
    return g;
  }
  const texAnillo = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 4; const g = c.getContext('2d');
    const col = ['#cdb48c', '#f2e2bd', '#e3cb9d', '#fff3d6', '#d8bd8e', '#f7e7c4', '#bfa57e', '#ecd9b0'];
    for (let x = 0; x < 256; x++) {
      const hueco = (x > 168 && x < 182) || (x > 70 && x < 75);
      g.globalAlpha = hueco ? .08 : x < 5 || x > 250 ? 1 : .8 + .2 * rnd(Math.floor(x / 9)); g.fillStyle = x < 5 || x > 250 ? '#3a2c22' : col[Math.floor(x / 11 + rnd(Math.floor(x / 17)) * 3) % 8];
      g.fillRect(x, 0, 1, 4);
    }
    const tx = new T.CanvasTexture(c); return tx;
  })();
  const matAnillo = (op = 1) => new T.MeshBasicMaterial({ map: texAnillo, transparent: true, opacity: op, side: T.DoubleSide, depthWrite: false, fog: false });

  // Agujero negro de radio r: esfera negra, anillo de luz y disco inclinado.
  const texDisco = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 4; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 256, 0);
    [[0, 'rgba(255,250,220,1)'], [.18, 'rgba(255,205,90,1)'], [.5, 'rgba(255,120,30,.85)'], [.8, 'rgba(190,40,90,.45)'], [1, 'rgba(90,20,120,0)']].forEach(([p, col]) => gr.addColorStop(p, col));
    g.fillStyle = gr; g.fillRect(0, 0, 256, 4); return new T.CanvasTexture(c);
  })();
  const texHalo = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const gr = g.createRadialGradient(128, 128, 20, 128, 128, 128); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.45, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return new T.CanvasTexture(c);
  })();
  const halo = (tam, color, op) => { const m = new T.Sprite(new T.SpriteMaterial({ map: texHalo, color, transparent: true, opacity: op, depthWrite: false, fog: false })); m.scale.setScalar(tam); return m; };
  function agujero(r) {
    const g = new T.Group(), luz = (geo, extra) => new T.Mesh(geo, new T.MeshBasicMaterial(Object.assign({ side: T.DoubleSide, transparent: true, fog: false }, extra)));
    const h = halo(r * 7, 0xff8a3a, .55); h.position.z = -r * 1.2; h.renderOrder = 1; g.add(h);
    const bola = luz(new T.SphereGeometry(r, 48, 32), { color: 0x000000 }); bola.renderOrder = 2; g.add(bola);
    // Arco de luz doblada por detrás, siempre de cara a la cámara.
    const arco = luz(new T.RingGeometry(r * 1.03, r * 1.22, 72), { color: 0xffd98a }); arco.renderOrder = 3; g.add(arco);
    const disco = luz(geoAnillo(r * 1.3, r * 2.7), { map: texDisco, depthWrite: false }); disco.rotation.set(-1.02, .18, 0); disco.renderOrder = 4; g.add(disco);
    g.userData = { disco, arco }; return g;
  }
  function solBola(r) {
    const g = new T.Group(); const h = halo(r * 6, 0xffb02e, .8); h.position.z = -r; h.renderOrder = 1; g.add(h);
    g.add(conContorno(new T.Mesh(new T.SphereGeometry(r, 40, 28), new T.MeshBasicMaterial({ color: 0xffd23f, fog: false })), 1.05));
    const claro = new T.Mesh(new T.SphereGeometry(r * .82, 32, 20), new T.MeshBasicMaterial({ color: 0xfff0a0, fog: false })); claro.position.z = r * .3; g.add(claro);
    g.userData.rayos = new T.Group();
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, c = conContorno(new T.Mesh(new T.ConeGeometry(r * .16, r * .42, 4), new T.MeshBasicMaterial({ color: 0xffa51f, fog: false })), 1.12); c.position.set(Math.cos(a) * r * 1.38, Math.sin(a) * r * 1.38, 0); c.rotation.z = a - Math.PI / 2; g.userData.rayos.add(c); }
    g.add(g.userData.rayos); return g;
  }
  // Cohete lunar de caricatura, de 1 de alto, con llama que se enciende aparte.
  function cohete() {
    const g = new T.Group(), pz = (geo, col, y, x = 0) => { const m = conContorno(new T.Mesh(geo, toon(col)), 1.06); m.position.set(x, y, 0); g.add(m); return m; };
    pz(new T.CylinderGeometry(.085, .085, .38, 20), 0xf6f8fb, .25); pz(new T.CylinderGeometry(.086, .086, .05, 20), 0x20242e, .4);
    pz(new T.CylinderGeometry(.075, .085, .24, 20), 0xf6f8fb, .56); pz(new T.CylinderGeometry(.045, .075, .1, 20), 0x20242e, .73);
    pz(new T.CylinderGeometry(.045, .045, .09, 16), 0xf6f8fb, .82); pz(new T.ConeGeometry(.045, .1, 16), 0xe2453c, .915); pz(new T.CylinderGeometry(.008, .008, .08, 6), 0xe2453c, 1);
    for (const x of [-.1, .1]) pz(new T.BoxGeometry(.07, .14, .02), 0xe2453c, .12, x);
    for (const x of [-.045, .045]) pz(new T.CylinderGeometry(.025, .045, .07, 12), 0x4a4d57, .035, x);
    const f = new T.Group(); [[.1, .5, 0xff5a1f], [.07, .36, 0xffb01f], [.04, .22, 0xfff6c0]].forEach(([r, h, col], k) => { const m = new T.Mesh(new T.ConeGeometry(r, h, 14), new T.MeshBasicMaterial({ color: col, fog: false })); m.rotation.x = Math.PI; m.position.set(0, -h / 2, k * .05); f.add(m); });
    g.add(f); g.userData.llama = f; return g;
  }

  // Luna de caricatura con mares oscuros y cráteres; no le afectan la luz ni la niebla.
  function lunaBola(r, tono = 0xffffff) {
    const g = new T.Group(), geo = new T.IcosahedronGeometry(r, 3), v = geo.attributes.position, col = [];
    for (let i = 0; i < v.count; i += 3) {
      const x = (v.getX(i) + v.getX(i + 1) + v.getX(i + 2)) / 3 / r, y = (v.getY(i) + v.getY(i + 1) + v.getY(i + 2)) / 3 / r;
      const c = .84 + .1 * rnd(i * .37) + .06 * (y - x); for (let k = 0; k < 3; k++) col.push(c, c, c * 1.03);
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    g.add(conContorno(new T.Mesh(geo, new T.MeshBasicMaterial({ color: tono, vertexColors: true, fog: false })), 1.045));
    for (let i = 0; i < 13; i++) {
      const a = (rnd(i * 3) - .5) * 2.5, b = (rnd(i * 7) - .5) * 2.1, q = (i < 4 ? .2 + .08 * rnd(i) : .07 + .06 * rnd(i)) * r;
      const c = new T.Mesh(new T.CircleGeometry(q, 20), new T.MeshBasicMaterial({ color: i < 4 ? 0xa9afbd : 0x8e94a4, fog: false }));
      const d = new T.Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)); c.position.copy(d).multiplyScalar(r * (1.004 + i * .0007)); c.lookAt(d.multiplyScalar(r * 3)); g.add(c);
    }
    return g;
  }

  // ---------------------------------------------------------------- planeta
  const P = {};
  function crearPlaneta() {
    P.escena = new T.Scene();
    P.escena.background = (() => {
      // Fondo de espacio profundo: nebulosas suaves y estrellas de varios tamaños y colores.
      const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
      const g = c.getContext('2d');
      g.fillStyle = '#04060e'; g.fillRect(0, 0, c.width, c.height);
      for (const [x, y, r, col] of [[200, 400, 700, 'rgba(90,60,180,.30)'], [900, 1300, 800, 'rgba(30,110,170,.28)'], [600, 1800, 600, 'rgba(150,50,140,.22)'], [850, 250, 500, 'rgba(40,150,160,.18)']]) {
        const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
      }
      for (let q = 0; q < 1400; q++) {
        const x = rnd(q * 1.3) * c.width, y = rnd(q * 2.7 + 5) * c.height, r = rnd(q * 4.1) < .93 ? .6 + rnd(q) * 1.4 : 2 + rnd(q) * 2;
        g.fillStyle = ['#ffffff', '#cfe8ff', '#fff1c9', '#ffd6e8'][q % 4]; g.globalAlpha = .5 + rnd(q * 9) * .5;
        g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
        if (r > 2) { g.globalAlpha = .35; g.fillRect(x - r * 4, y - .7, r * 8, 1.4); g.fillRect(x - .7, y - r * 4, 1.4, r * 8); }
      }
      g.globalAlpha = 1;
      const tx = new T.CanvasTexture(c); return tx;
    })();
    P.camara = new T.PerspectiveCamera(40, 9 / 16, .1, 200);
    // Estrellas.
    const pos = [];
    for (let i = 0; i < 900; i++) {
      const u = rnd(i) * 2 - 1, a = rnd(i + 500) * Math.PI * 2, r = 60;
      pos.push(Math.sqrt(1 - u * u) * Math.cos(a) * r, u * r, Math.sqrt(1 - u * u) * Math.sin(a) * r);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    P.estrellas = new T.Points(g, new T.PointsMaterial({ color: 0xdff4ff, size: .45, sizeAttenuation: true }));
    P.escena.add(P.estrellas);

    // Tierra con los continentes reales; el mar aparte solo para cuando se mueve el agua.
    P.tierra = new T.Group();
    // Continentes reales (mapa_tierra.js, Natural Earth): textura con costas suaves, aguas someras
    // claras en la orilla, selvas, desiertos y hielo; sombreado de caricatura encima.
    const M = window.MAPA_TIERRA;
    const textura = (fondoMar, sinHielo, sinFlorida) => {
      const c = document.createElement('canvas'); c.width = 2048; c.height = 1024;
      const g = c.getContext('2d');
      g.fillStyle = fondoMar; g.fillRect(0, 0, c.width, c.height);
      if (M) {
        const mk = (colorDe) => {
          const im = new ImageData(M.ancho, M.alto); let k = 0;
          for (const fila of M.filas.split('|')) for (const tramo of fila.split(',')) {
            const [cl, n] = tramo.split(':').map(Number);
            const col = colorDe(cl);
            for (let q = 0; q < n; q++, k++) if (col) { im.data[k * 4] = col[0]; im.data[k * 4 + 1] = col[1]; im.data[k * 4 + 2] = col[2]; im.data[k * 4 + 3] = 255; }
          }
          const cv = document.createElement('canvas'); cv.width = M.ancho; cv.height = M.alto; cv.getContext('2d').putImageData(im, 0, 0);
          return cv;
        };
        const PAL = [null, [86, 170, 66], [214, 164, 88], sinHielo ? [150, 122, 92] : [246, 250, 255], [38, 128, 62], [104, 140, 88]];
        g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
        // Aguas someras: halo claro alrededor de las costas.
        g.save(); g.filter = 'blur(10px)'; g.globalAlpha = .8;
        g.drawImage(mk((cl) => cl ? [120, 214, 240] : null), 0, 0, c.width, c.height); g.restore();
        // Capa de tierra con manchas de relieve (solo sobre tierra).
        const capa = document.createElement('canvas'); capa.width = c.width; capa.height = c.height;
        const cg = capa.getContext('2d'); cg.imageSmoothingEnabled = true; cg.imageSmoothingQuality = 'high';
        cg.drawImage(mk((cl) => PAL[cl]), 0, 0, c.width, c.height);
        cg.globalCompositeOperation = 'source-atop'; cg.globalAlpha = .16;
        for (let q = 0; q < 3000; q++) { cg.fillStyle = q % 2 ? '#1f5a2a' : '#fff6d0'; cg.beginPath(); cg.arc(rnd(q) * c.width, rnd(q + 77) * c.height, 2 + rnd(q * 3) * 7, 0, 7); cg.fill(); }
        g.drawImage(capa, 0, 0);
        // Borde de costa oscuro y fino, como el contorno de los personajes.
        g.save(); g.globalCompositeOperation = 'destination-over'; g.filter = 'blur(1.5px)';
        g.drawImage(mk((cl) => cl ? [30, 60, 40] : null), -1, -1, c.width + 2, c.height + 2); g.restore();
      }
      if (sinFlorida) {
        // Florida y la costa baja del Golfo, bajo el agua (lon/lat → píxel del mapa).
        g.fillStyle = '#4aa6dc'; g.filter = 'blur(2px)';
        for (const [lon, lat, rx, ry] of [[-81.5, 27.5, 3.4, 4], [-83.5, 30, 4, 1.6], [-90.5, 29.8, 3.6, 1.6], [-79.8, 32.6, 2.2, 1.6]]) {
          g.beginPath(); g.ellipse((lon + 180) / 360 * c.width, (90 - lat) / 180 * c.height, rx / 360 * c.width, ry / 180 * c.height, 0, 0, 7); g.fill();
        }
        g.filter = 'none';
      }
      const tx = new T.CanvasTexture(c); tx.anisotropy = 8;
      return tx;
    };
    P.texMar = textura('#1f78c8');
    P.texFondo = textura('#b08a5a');   // fondo marino al descubierto (cuando el agua se va a los polos)
    P.texSinHielo = textura('#1f78c8', true);
    P.texSinFlorida = textura('#1f78c8', true, true);
    P.suelo = conContorno(new T.Mesh(new T.SphereGeometry(1, 128, 80), toon(0xffffff, { map: P.texMar })), 1.022);
    P.suelo.rotation.y = -Math.PI / 2;   // alinea el meridiano de Greenwich con el mapa
    P.tierra.add(P.suelo);
    P.mar = new T.Mesh(new T.SphereGeometry(1.01, 64, 40), toon(0x1f78c8, { transparent: true, opacity: .96 }));
    P.mar.visible = false;
    P.tierra.add(P.mar);
    // Nubes.
    P.nubes = new T.Group();
    const nubeMat = toon(0xffffff, { transparent: true, opacity: .85 });
    for (let i = 0; i < 16; i++) {
      const n = new T.Group();
      for (let k = 0; k < 4; k++) {
        const b = new T.Mesh(new T.SphereGeometry(.06 + .04 * rnd(i * 3 + k), 10, 8), nubeMat);
        b.position.set(k * .07 - .1, (rnd(i + k) - .5) * .05, 0); b.scale.set(1.4, 1, .35); n.add(b);
      }
      const a = rnd(i * 7) * Math.PI * 2, b2 = (rnd(i * 11) - .5) * 2.4;
      n.position.set(Math.cos(a) * Math.cos(b2) * 1.025, Math.sin(b2) * 1.025, Math.sin(a) * Math.cos(b2) * 1.025);
      n.lookAt(0, 0, 0);
      P.nubes.add(n);
    }
    P.tierra.add(P.nubes);
    // Capa del planeta sin hielo: se funde encima cuando todo se derrite (planeta_deshielo).
    P.deshielo = new T.Mesh(new T.SphereGeometry(1.002, 128, 80), toon(0xffffff, { map: P.texSinHielo, transparent: true, opacity: 0 }));
    P.deshielo.rotation.y = -Math.PI / 2; P.deshielo.visible = false; P.tierra.add(P.deshielo);
    // Corte de la Tierra: a la corteza le falta una cuña y se ven manto, núcleo externo e interno.
    P.corte = new T.Group();
    const ini = Math.PI * .84, largo = Math.PI * 1.32;
    const cascara = new T.SphereGeometry(1, 128, 80, ini, largo), uv = cascara.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, (ini + uv.getX(i) * largo) / (Math.PI * 2));
    P.texMar.wrapS = T.RepeatWrapping;
    P.corte.add(conContorno(new T.Mesh(cascara, toon(0xffffff, { map: P.texMar })), 1.022));
    for (const phi of [ini, ini + largo]) {
      const cara = new T.Group(); cara.rotation.y = phi + Math.PI;
      [[1, 0x5a3420], [.955, 0xd9481f], [.75, 0xf26a21], [.55, 0xffa51f]].forEach(([r, col], k) => {
        const m = new T.Mesh(new T.CircleGeometry(r, 64, -Math.PI / 2, Math.PI), new T.MeshBasicMaterial({ color: col, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -k * 2, polygonOffsetUnits: -k * 8 }));
        m.renderOrder = k; cara.add(m);
      });
      P.corte.add(cara);
    }
    P.nucleo = conContorno(new T.Mesh(new T.SphereGeometry(.34, 40, 28), new T.MeshBasicMaterial({ color: 0xfff3a0 })), 1.05);
    P.corte.add(P.nucleo); P.corte.visible = false; P.escena.add(P.corte);
    // Capas de aire que se escapan (planeta_aire).
    P.aire = [0, 1, 2].map(() => {
      const m = new T.Mesh(new T.SphereGeometry(1, 48, 32), new T.MeshBasicMaterial({ color: 0x8fe6ff, transparent: true, opacity: 0, side: T.BackSide, depthWrite: false }));
      m.visible = false; P.escena.add(m); return m;
    });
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

    // Anillos, sombra de los anillos, asteroide, impacto, trozos y ceniza (videos 07 y 08).
    P.anillo = new T.Mesh(geoAnillo(1.32, 1.98), matAnillo()); P.anillo.rotation.x = -Math.PI / 2; P.tierra.add(P.anillo);
    P.sombra = new T.Mesh(new T.SphereGeometry(1.012, 64, 16, 0, Math.PI * 2, .62, .5), new T.MeshBasicMaterial({ color: 0x050a1c, transparent: true, opacity: .72, depthWrite: false })); P.tierra.add(P.sombra);
    P.asteroide = bolaDeFuego(.2, 3); P.escena.add(P.asteroide);
    P.rocaFria = roca(.3, 8); P.escena.add(P.rocaFria);
    P.trozos = new T.Group(); for (let i = 0; i < 70; i++) P.trozos.add(roca(.025 + .05 * rnd(i), i, i % 2 ? 0x9a8474 : 0xbfa78c, 1.12)); P.tierra.add(P.trozos);
    P.golpe = new T.Group(); P.escena.add(P.golpe);
    P.crater = [[.36, 0x3a1a12], [.3, 0xd9381f], [.21, 0xff8a1f], [.12, 0xfff0a0]].map(([r, col], k) => {
      const m = new T.Mesh(new T.SphereGeometry(1.012 + k * .004, 32, 8, 0, Math.PI * 2, 0, r), new T.MeshBasicMaterial({ color: col })); P.golpe.add(m); return m;
    });
    P.ondas = [0, 1, 2].map(() => { const m = new T.Mesh(new T.TorusGeometry(1, .022, 8, 80), new T.MeshBasicMaterial({ color: 0xffd9a0, transparent: true })); m.rotation.x = Math.PI / 2; P.golpe.add(m); return m; });
    P.chorro = new T.Group(); for (let i = 0; i < 40; i++) { const m = new T.Mesh(new T.IcosahedronGeometry(.03 + .05 * rnd(i), 0), new T.MeshBasicMaterial({ color: [0xff5a1f, 0xffa51f, 0x4a2a20][i % 3] })); P.chorro.add(m); } P.golpe.add(P.chorro);
    P.golpe.quaternion.setFromUnitVectors(ARRIBA, new T.Vector3(.62, .3, .95).normalize());
    P.ceniza = new T.Group();
    for (let i = 0; i < 150; i++) {
      const y = 1 - (i + .5) / 150 * 2, a = i * 2.39996, q = Math.sqrt(1 - y * y);
      const b = new T.Mesh(new T.IcosahedronGeometry(.17 + .07 * rnd(i), 1), toon([0x5a4a44, 0x6e5c52, 0x453a3a][i % 3], { flatShading: true }));
      b.position.set(Math.cos(a) * q, y, Math.sin(a) * q); b.userData.d = b.position.angleTo(new T.Vector3(.62, .3, .95)); P.ceniza.add(b);
    }
    P.escena.add(P.ceniza);
    // Tierra doble (video 09) y agujero negro (video 10).
    const poner = (o) => { P.escena.add(o); return o; };
    P.chica = poner(new T.Group()); const chB = conContorno(new T.Mesh(new T.SphereGeometry(.75, 64, 40), toon(0xffffff, { map: P.texMar })), 1.03); P.chica.add(chB); P.chica.userData.bola = chB;
    P.cohete = poner(cohete()); P.solB = poner(solBola(.5)); P.hoyo = poner(agujero(.34));
    P.fotones = poner(new T.Group()); for (let i = 0; i < 26; i++) { const m = new T.Mesh(new T.CapsuleGeometry(.022, .22, 4, 8), new T.MeshBasicMaterial({ color: i % 3 ? 0xffe066 : 0xffffff, transparent: true })); P.fotones.add(m); }
    P.jalon = poner(new T.Group()); for (let i = 0; i < 40; i++) P.jalon.add(new T.Mesh(new T.CapsuleGeometry(.012, .3, 3, 6), new T.MeshBasicMaterial({ color: [0xffffff, 0xffb070, 0x9fd8ff][i % 3], transparent: true })));
    P.hielo = new T.Mesh(new T.SphereGeometry(1.006, 96, 60), toon(0xe6f3ff, { transparent: true, opacity: 0 })); P.tierra.add(P.hielo);
    const pt = []; for (let k = 0; k <= 120; k++) { const a = k / 120 * Math.PI * 2; pt.push(new T.Vector3(Math.cos(a), 0, Math.sin(a))); }
    P.via = poner(new T.Group()); for (let k = 0; k < 60; k++) { const a = k / 60 * Math.PI * 2, m = new T.Mesh(new T.SphereGeometry(.018, 8, 6), new T.MeshBasicMaterial({ color: 0x8fe6ff })); m.position.set(Math.cos(a), 0, Math.sin(a)); P.via.add(m); }
    P.balanza = poner(new T.Group());
    const oro = 0xffc93c, bz = (geo, x, y, z, col = oro) => { const m = conContorno(new T.Mesh(geo, toon(col)), 1.12); m.position.set(x, y, z); return m; };
    P.balanza.add(bz(new T.CylinderGeometry(.035, .05, 1.75, 10), 0, .87, 0), bz(new T.SphereGeometry(.08, 14, 10), 0, 1.78, 0));
    P.brazo = new T.Group(); P.brazo.position.y = 1.72; P.brazo.add(bz(new T.BoxGeometry(2.05, .06, .06), 0, 0, 0)); P.balanza.add(P.brazo);
    P.platos = [-1, 1].map((l) => {
      const g = new T.Group(); g.add(bz(new T.CylinderGeometry(.4, .28, .08, 28), 0, -.95, 0));
      for (const x of [-.33, .33]) { const c = new T.Mesh(new T.CylinderGeometry(.01, .01, 1, 5), new T.MeshBasicMaterial({ color: 0xffe9a8 })); c.position.set(x / 2, -.47, 0); c.rotation.z = Math.atan2(x, .95); g.add(c); }
      const cosa = l < 0 ? solBola(.25) : agujero(.13); cosa.position.set(0, l < 0 ? -.58 : -.62, .12); g.add(cosa); g.userData.cosa = cosa; P.balanza.add(g); return g;
    });
    // Corte de la Tierra con un túnel de lado a lado (video 11).
    P.media = poner(new T.Group());
    const mg = new T.SphereGeometry(1, 96, 64, Math.PI, Math.PI), mu = mg.attributes.uv; for (let i = 0; i < mu.count; i++) mu.setX(i, .5 + mu.getX(i) * .5);
    P.media.add(conContorno(new T.Mesh(mg, toon(0xffffff, { map: P.texMar })), 1.03));
    [[1.03, TINTA], [1, 0x4fae5a], [.965, 0x6b4028], [.93, 0xd9481f], [.75, 0xf26a21], [.55, 0xffa51f], [.22, 0xfff3a0]].forEach(([r, col], k) => {
      const m = new T.Mesh(new T.CircleGeometry(r, 80), new T.MeshBasicMaterial({ color: col })); m.position.z = .002 + k * .004; P.media.add(m);
    });
    P.tunel = new T.Group(); P.media.add(P.tunel);
    [[.62, TINTA, .034], [.56, 0x8a5a48, .038], [.46, 0x2c1a33, .042]].forEach(([w, col, z]) => { const m = new T.Mesh(new T.PlaneGeometry(w, 2.08), new T.MeshBasicMaterial({ color: col })); m.position.z = z; P.tunel.add(m); });
    P.rasguno = new T.Group(); P.media.add(P.rasguno);
    const ra = new T.Mesh(new T.PlaneGeometry(.05, .035), new T.MeshBasicMaterial({ color: 0xffffff })); ra.position.set(.42, .895, .05); ra.rotation.z = -.44; P.rasguno.add(ra);
    P.flecha = new T.Group(); const fc = conContorno(new T.Mesh(new T.ConeGeometry(.1, .2, 4), new T.MeshBasicMaterial({ color: 0xffd23f })), 1.2), fp = conContorno(new T.Mesh(new T.BoxGeometry(.07, .3, .07), new T.MeshBasicMaterial({ color: 0xffd23f })), 1.2);
    fc.rotation.x = Math.PI; fp.position.y = .22; P.flecha.add(fc, fp); P.flecha.rotation.z = -.44; P.rasguno.add(P.flecha);
    // Dos lunas (video 12): la de siempre, la nueva y la Luna en grande con su hermana y su cicatriz.
    P.l1 = poner(lunaBola(.24)); P.l2 = poner(lunaBola(.24, 0xffe9c4));
    P.orbitas = [0, 1].map((k) => { const g = poner(new T.Group()); for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, m = new T.Mesh(new T.SphereGeometry(.016, 6, 5), new T.MeshBasicMaterial({ color: k ? 0xffd98a : 0x8fe6ff })); m.position.set(Math.cos(a), 0, Math.sin(a)); g.add(m); } return g; });
    P.pedazos = poner(new T.Group()); for (let i = 0; i < 60; i++) P.pedazos.add(roca(.04 + .08 * rnd(i), i, i % 2 ? 0x8e94a4 : 0xb98a54, 1.12));
    P.granLuna = poner(new T.Group()); P.granLuna.add(lunaBola(1)); P.hermana = poner(lunaBola(.36, 0xffe0b0));
    P.costra = new T.Group(); P.granLuna.add(P.costra);
    for (let i = 0; i < 120; i++) {
      // Tierras altas amontonadas en la cara oculta (hacia -Z de la Luna).
      const q = Math.sqrt((i + .5) / 120) * 1.0, a = i * 2.39996, d = new T.Vector3(Math.sin(q) * Math.cos(a), Math.sin(q) * Math.sin(a), -Math.cos(q));
      const m = conContorno(new T.Mesh(new T.IcosahedronGeometry(.08 + .06 * rnd(i), 1), toon([0xa98558, 0x94714a, 0xbd9868][i % 3], { flatShading: true })), 1.07);
      m.position.copy(d); m.scale.set(1, 1, .5 + .5 * rnd(i * 3)); m.lookAt(d.clone().multiplyScalar(3)); P.costra.add(m);
    }
    // Video 19: columna de Yellowstone clavada en su sitio del mapa, llamarada del Sol y nube de plasma.
    P.erup = new T.Group(); P.suelo.add(P.erup); { const la = 44.6 * Math.PI / 180, ph = (-110.7 + 180) / 360 * Math.PI * 2, d = new T.Vector3(-Math.cos(ph) * Math.cos(la), Math.sin(la), Math.sin(ph) * Math.cos(la)); P.erup.quaternion.setFromUnitVectors(ARRIBA, d);
      [[.30, 0x3a1a12], [.235, 0xd9381f], [.17, 0xff8a1f], [.10, 0xfff0a0]].forEach(([r, col], k) => { P.erup.add(new T.Mesh(new T.SphereGeometry(1.012 + k * .004, 32, 8, 0, Math.PI * 2, 0, r), new T.MeshBasicMaterial({ color: col }))); });
      P.erupB = new T.Group(); P.erup.add(P.erupB); for (let i = 0; i < 130; i++) P.erupB.add(conContorno(new T.Mesh(new T.IcosahedronGeometry(1, 1), toon([0x5a4640, 0x453630, 0x725a50, 0x8a6a5c][i % 4], { flatShading: true, emissive: 0xff5a14, emissiveIntensity: 0 })), 1.06));
      P.erupC = new T.Group(); P.erup.add(P.erupC); for (let i = 0; i < 60; i++) P.erupC.add(new T.Mesh(new T.IcosahedronGeometry(.016 + .024 * rnd(i), 0), new T.MeshBasicMaterial({ color: [0xffe08a, 0xff8a2a, 0xff5a1f][i % 3] })));
      P.erupO = [0, 1].map(() => { const o = new T.Mesh(new T.TorusGeometry(1, .014, 8, 80), new T.MeshBasicMaterial({ color: 0xffd9a0, transparent: true })); o.rotation.x = Math.PI / 2; P.erup.add(o); return o; }); }
    P.furia = new T.Group(); P.escena.add(P.furia); { const h = halo(9.5, 0xff8a2a, .9); h.position.z = -1.7; P.furia.add(h);
      const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g2 = c.getContext('2d'); g2.fillStyle = '#ff9a1f'; g2.fillRect(0, 0, 512, 256); for (let i = 0; i < 900; i++) { g2.fillStyle = ['rgba(255,220,90,.5)', 'rgba(255,245,170,.45)', 'rgba(220,70,10,.4)', 'rgba(150,30,5,.35)'][i % 4]; g2.beginPath(); g2.ellipse(rnd(i) * 512, rnd(i * 3) * 256, 4 + 16 * rnd(i * 5), 3 + 7 * rnd(i * 7), rnd(i) * 3, 0, 7); g2.fill(); }
      P.furiaB = conContorno(new T.Mesh(new T.SphereGeometry(1.7, 64, 40), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), fog: false })), 1.03); P.furia.add(P.furiaB);
      P.arcos = [0, 1, 2, 3, 4].map((k) => { const a = [-.62, .5, 1.9, 2.9, 4.1][k], m = new T.Mesh(new T.TorusGeometry(.42 + .16 * (k % 3), .075, 10, 40, Math.PI), new T.MeshBasicMaterial({ color: k % 2 ? 0xffd23f : 0xff7a1f, fog: false })); m.position.set(Math.cos(a) * 1.66, Math.sin(a) * 1.66, .3); m.rotation.z = a - Math.PI / 2; P.furia.add(m); return m; }); }
    P.plasma = new T.Group(); P.escena.add(P.plasma); for (let i = 0; i < 120; i++) { const m = new T.Mesh(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial({ color: [0xff5a1f, 0xffa51f, 0xffe27a, 0xff3a6a][i % 4], transparent: true, opacity: .8, depthWrite: false, fog: false })); P.plasma.add(m); }
    P.escudo = new T.Mesh(new T.SphereGeometry(1.32, 48, 32), new T.MeshBasicMaterial({ color: 0xff5ac0, transparent: true, opacity: .3, side: T.BackSide, depthWrite: false })); P.escena.add(P.escudo);
    P.extras = [P.erup, P.furia, P.plasma, P.escudo, P.media, P.l1, P.l2, ...P.orbitas, P.pedazos, P.granLuna, P.hermana, P.chica, P.cohete, P.solB, P.hoyo, P.fotones, P.jalon, P.hielo, P.via, P.balanza, P.anillo, P.sombra, P.asteroide, P.rocaFria, P.trozos, P.golpe, P.ceniza];

    P.sol = new T.DirectionalLight(0xffffff, 1.25); P.sol.position.set(3, 1.5, 4);
    P.escena.add(P.sol);
    P.amb = new T.AmbientLight(0x6688aa, .55); P.escena.add(P.amb);
  }

  function planeta(variante, local, t) {
    if (!P.escena) crearPlaneta();
    const giro = P.tierra.children[0];
    P.mar.scale.set(1, 1, 1); P.mar.material.color.set(0x1f78c8); P.mar.visible = false; P.suelo.material.map = P.texMar; P.sol.position.set(3, 1.5, 4);
    P.sol.color.set(0xffffff); P.sol.intensity = 1.25; P.amb.color.set(0x6688aa); P.amb.intensity = .55;
    let ang = 0, sacudida = 0, dist = 5.6, alturaCam = .4, mira = .92;
    if (variante === 'planeta_para') {
      // Gira rápido y frena en seco hacia el segundo 1.3: todo tiembla.
      const tf = 1.3;
      ang = local < tf ? local * 2.6 - easeIn(local / tf) * 1.0 : tf * 2.6 - 1.0;
      sacudida = local > tf - .1 && local < tf + .9 ? Math.sin(local * 70) * .03 * (1 - (local - tf) / .9) : 0;
      dist = 6.4 - 1 * ease(local / 3);
    } else if (variante === 'planeta_oceanos') {
      // Sin giro no hay abultamiento: el agua se va hacia los polos y aparece tierra en el ecuador.
      const f = .35 + .65 * ease((local - .2) / 2.2);
      P.mar.visible = true; P.suelo.material.map = P.texFondo;
      P.mar.scale.set(1 - .1 * f, 1 + .28 * f, 1 - .1 * f);
      ang = .8; dist = 5.6; alturaCam = .4 + 1.6 * ease(local / 3);
    } else if (variante === 'planeta_dia') {
      // Medio planeta bajo el sol sin parar, el otro medio a oscuras y helado.
      ang = 1.6; dist = 5.8 - .4 * ease(local / 4);
      P.sol.color.set(0xffb070); P.sol.intensity = 2.1; P.sol.position.set(6, .5, .5);
      P.amb.color.set(0x2a4a9a); P.amb.intensity = .25;
    }
    P.extras.forEach((o) => { o.visible = false; }); P.anillo.material.opacity = 1;
    P.luna.visible = false; P.puf.visible = false; P.tierra.rotation.set(0, 0, .41);
    P.tierra.visible = true; P.tierra.scale.setScalar(1); P.corte.visible = false; P.corte.scale.setScalar(1);
    P.deshielo.visible = false; P.deshielo.material.map = P.texSinHielo; P.nubes.visible = true; P.mar.material.opacity = .96; P.nubes.scale.setScalar(1); P.aire.forEach((a) => { a.visible = false; });
    if (variante === 'planeta_gira') {
      // Gira tranquilo, como debe ser.
      ang = local * .9; dist = 5.8; mira = 1.15;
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
    } else if (variante === 'planeta_deshielo') {
      // El polo norte y Groenlandia miran a la cámara; el blanco se funde y queda roca.
      ang = .75 + local * .12; dist = 5.8; P.tierra.rotation.set(.75, 0, 0);
      P.deshielo.visible = true; P.deshielo.material.opacity = ease((local - 1.5) / 1.3);
    } else if (variante === 'planeta_ecuador') {
      // El agua del deshielo se reparte y engorda el ecuador; los polos quedan más ligeros.
      const f = ease((local - .2) / 2);
      ang = 1.1 + local * .5; dist = 6; P.mar.visible = true; P.mar.material.opacity = .6; P.tierra.rotation.set(0, 0, .12);
      P.suelo.material.map = P.texSinHielo; P.mar.scale.set(.985 + .2 * f, .985 - .2 * f, .985 + .2 * f);
      P.nubes.visible = false;
    } else if (variante === 'planeta_florida') {
      // Primer plano de Norteamérica: el mar se traga Florida.
      ang = 1.72; dist = 4.1; P.tierra.rotation.set(.3, 0, 0); P.nubes.visible = false;
      P.deshielo.visible = true; P.deshielo.material.map = P.texSinFlorida; P.deshielo.material.opacity = ease((local - .75) / .7);
    } else if (variante === 'planeta_nucleo' || variante === 'planeta_expande') {
      // Corte: el núcleo late a presión; al soltarlo, todo el planeta se hincha a tirones.
      const suelta = variante === 'planeta_expande', f = suelta ? ease(local / 1.6) : 0;
      dist = suelta ? 7.4 : 5.6;
      P.tierra.visible = false; P.corte.visible = true;
      P.corte.scale.setScalar(1 + .2 * f + (suelta ? Math.abs(Math.sin(local * 9)) * .02 : 0));
      P.corte.rotation.y = .25 + Math.sin(local * .8) * .12;
      P.nucleo.scale.setScalar(suelta ? 1 + .45 * f + Math.sin(local * 22) * .04 : 1 - .14 * Math.abs(Math.sin(local * 4)));
      sacudida = suelta ? Math.sin(local * 60) * .02 : 0;
    } else if (variante === 'planeta_aire') {
      // Sin gravedad el aire se escapa: nubes que se alejan y ondas de atmósfera.
      ang = 1.2 + local * .4; dist = 6.4;
      P.nubes.scale.setScalar(1 + .5 * easeIn(local / 3));
      P.aire.forEach((a, k) => { const f = (local * .45 + k / 3) % 1; a.visible = true; a.scale.setScalar(1.03 + f * .75); a.material.opacity = .3 * (1 - f); });
    } else if (variante === 'planeta_anillos' || variante === 'planeta_anillos_sombra') {
      // La Tierra con anillos; en la variante "sombra" una franja oscura cae sobre el lado de invierno.
      ang = 1.2 + local * .5; dist = 9.4 - .5 * ease(local / 3); P.tierra.rotation.set(.32, 0, .3); P.anillo.visible = true;
      if (variante === 'planeta_anillos_sombra') { P.sombra.visible = true; P.sombra.material.opacity = .74 * ease((local - .3) / .8); }
    } else if (variante === 'planeta_asteroide') {
      // Se acerca a toda velocidad por la derecha.
      ang = 1.2 + local * .3; dist = 7.6; const f = Math.min(local / 3, 1);
      P.asteroide.visible = true; P.asteroide.scale.setScalar(1.1 + f * .5);
      P.asteroide.position.set(1.75 - f * .6, 2.35 - f * 1.1, 1.3); apuntar(P.asteroide, -.8, -1, .1); P.asteroide.userData.roca.rotation.y = local * 4;
    } else if (variante === 'planeta_impacto' || variante === 'planeta_crater') {
      // Choca, sale el chorro de roca fundida y la onda recorre el planeta; "crater" enseña la herida.
      const g = variante === 'planeta_impacto' ? local - .35 : local + 2.5;
      ang = 1.35; dist = variante === 'planeta_impacto' ? 6.4 : 5.4 - .5 * ease(local / 3);
      if (g < 0) { const f = -g / .35; P.asteroide.visible = true; P.asteroide.scale.setScalar(1.5); P.asteroide.position.set(.55 + f * 1.1, .28 + f * 1.8, .85 + f * .8); apuntar(P.asteroide, -1, -1.6, -.7); }
      else {
        P.golpe.visible = true; P.crater.forEach((m, k) => m.scale.setScalar(k ? 1 + .004 * Math.sin(t * 9 + k) : 1)); P.crater.forEach((m) => { m.visible = g > .05; });
        P.ondas.forEach((o, k) => { const a = (((g - k * .28) * .75)); o.visible = a > .1 && a < 2.9; o.position.y = Math.cos(a) * 1.02; o.scale.set(Math.sin(a) * 1.02, Math.sin(a) * 1.02, 1); o.material.opacity = 1 - a / 3; });
        P.chorro.children.forEach((m, i) => { const q = (g * .8 + (g > 1.2 ? rnd(i * 3) : 0)) % 1.25, a = i * 2.4, v = .35 + .6 * rnd(i * 7); m.visible = variante === 'planeta_impacto' || i % 2 === 0; m.position.set(Math.cos(a) * v * q, 1 + 1.7 * q * (.5 + rnd(i)) - 1.3 * q * q, Math.sin(a) * v * q); m.scale.setScalar(Math.max(.01, 1.3 - q)); });
        sacudida = Math.sin(local * 70) * .05 * Math.exp(-g * 1.4);
      }
    } else if (variante === 'planeta_ceniza') {
      // El hollín sale del cráter y envuelve el planeta entero.
      ang = 1.35; dist = 6.2; P.golpe.visible = true; P.crater.forEach((m) => { m.visible = true; }); P.ondas.forEach((o) => { o.visible = false; }); P.chorro.children.forEach((m) => { m.visible = false; });
      P.ceniza.visible = true; P.ceniza.children.forEach((b, i) => { b.scale.setScalar(Math.max(.001, ease((local + .1 - b.userData.d * .85) / .5)) * (1 + .06 * Math.sin(t * 2 + i))); });
      const f = ease(local / 2.4); P.sol.intensity = 1.25 - .65 * f; P.nubes.visible = false;
    } else if (variante === 'planeta_rompe') {
      // La roca pasa demasiado cerca, se parte y los trozos se reparten hasta formar un anillo.
      ang = 1.2 + local * .5; dist = 9.2; P.tierra.rotation.set(.32, 0, .3);
      const g = local - .55; P.rocaFria.visible = g < 0; P.rocaFria.position.set(1.35 - g * .8, 1.1 - g * 1.6, 1.2); P.rocaFria.rotation.set(local * 2, local * 3, 0);
      P.trozos.visible = g >= 0;
      P.trozos.children.forEach((m, i) => { const a = -.75 + (rnd(i * 3) * Math.PI * 2 - .3) * ease(g / 2.2) + g * .5, r = 1.65 + (rnd(i * 5) - .5) * .6 * ease(g / 1.2); m.position.set(Math.cos(a) * r, (rnd(i * 7) - .5) * .35 * Math.max(0, 1 - g / 1.8), -Math.sin(a) * r); m.rotation.set(t * 2 + i, i, 0); });
      P.anillo.visible = g > .9; P.anillo.material.opacity = ease((g - .9) / 1.5);
    } else if (variante === 'planeta_doble' || variante === 'planeta_grande' || variante === 'planeta_cohete') {
      // Una Tierra del doble de ancho; al lado, la de siempre para comparar.
      const crece = variante === 'planeta_doble' ? ease((local - .5) / 1) : 1;
      ang = 1.2 + local * .35; dist = 10.5; mira = 1.75; P.tierra.scale.setScalar(.75 + .75 * crece + (crece > 0 && crece < 1 ? Math.sin(local * 30) * .02 : 0));
      if (variante === 'planeta_doble') { P.chica.visible = true; P.chica.scale.setScalar(1); P.chica.position.set(1.05, 2.5, .6); P.chica.userData.bola.rotation.y = local * .5; }
      if (variante === 'planeta_cohete') {
        // Sube, se queda sin fuerza y vuelve a caer.
        const f = Math.min(local / 2.6, 1), a = .62 + .5 * f, r = 1.5 + 1.25 * Math.sin(f * Math.PI), sube = f < .42;
        P.cohete.visible = true; P.cohete.scale.setScalar(.75); P.cohete.position.set(Math.sin(a) * r * .8, Math.cos(a) * r, .9);
        P.cohete.rotation.z = -a - (sube ? 0 : ease((f - .42) / .3) * 2.7); P.cohete.userData.llama.visible = sube; P.cohete.userData.llama.scale.y = 1 + .3 * Math.sin(t * 40);
      }
    } else if (['planeta_sol', 'planeta_colapso', 'planeta_luz', 'planeta_luna_oscura', 'planeta_succion', 'planeta_congela'].includes(variante)) {
      ang = 1.2 + local * .4; dist = 8.2; mira = 1.55;
      const px = .85, py = 2.3, tc = variante === 'planeta_colapso' ? 1.1 : variante === 'planeta_sol' ? 99 : -9, d = local - tc;
      P.solB.position.set(px, py, 0); P.solB.userData.rayos.rotation.z = t * .4; P.hoyo.position.set(px, py, 0); P.hoyo.userData.disco.rotation.x = -1.02; P.hoyo.userData.arco.lookAt(P.camara.position); P.hoyo.userData.disco.rotation.z = t * 1.5;
      P.solB.visible = d < .32; P.solB.scale.setScalar(d < 0 ? 1 + .03 * Math.sin(t * 5) + (d > -.25 ? .35 * (d + .25) / .25 : 0) : Math.max(.01, 1.35 * (1 - d / .32)));
      P.hoyo.visible = d >= .2; P.hoyo.scale.setScalar(Math.max(.01, ease((d - .2) / .4) * (1 + .15 * Math.exp(-Math.max(d - .3, 0) * 3) * Math.sin(d * 25))));
      sacudida = d > 0 && d < .8 ? Math.sin(local * 70) * .03 * (1 - d / .8) : 0;
      if (variante === 'planeta_luz') {
        // Los últimos rayos de sol siguen viajando hacia la Tierra.
        P.fotones.visible = true; const v = new T.Vector3(-px * .9, -(py - .7), .7);
        P.fotones.children.forEach((m, i) => { const f = (rnd(i * 3) * .75 + local * .28); m.visible = f > .12 && f < .92; m.position.set(px + v.x * f + (rnd(i * 5) - .5) * .55, py + v.y * f + (rnd(i * 7) - .5) * .4, v.z * f); m.quaternion.setFromUnitVectors(ARRIBA, v.clone().normalize()); m.scale.setScalar(1.2); });
      }
      if (variante === 'planeta_luna_oscura') {
        const f = ease((local - .35) / .7); P.hoyo.visible = false; P.luna.visible = true; P.luna.position.set(.55, 2.2, 1.2); P.luna.rotation.y = local * .4;
        P.sol.intensity = 1.25 - 1.12 * f; P.amb.intensity = .55 - .25 * f;
      }
      if (variante === 'planeta_succion') {
        P.jalon.visible = true; P.sol.intensity = .7; const s = Math.sin(t * 38) * .02; P.hoyo.scale.setScalar(1.35); P.tierra.scale.set(1, 1, 1); sacudida = s;
        P.jalon.children.forEach((m, i) => { const f = (local * .9 + rnd(i)) % 1, a = rnd(i * 3) * Math.PI * 2, r = 2.6 * (1 - f) + .3; m.position.set(px + Math.cos(a) * r, py + Math.sin(a) * r * .8, .1); m.quaternion.setFromUnitVectors(ARRIBA, new T.Vector3(Math.cos(a), Math.sin(a) * .8, 0).normalize()); m.material.opacity = f; m.scale.y = 1 + f; });
      }
      if (variante === 'planeta_congela') {
        // Sin sol: el planeta se queda a oscuras y se vuelve una bola de hielo.
        P.hielo.visible = true; P.hielo.material.opacity = .84 * ease((local - .4) / 2); P.sol.color.set(0x9cc4ff); P.sol.intensity = .75; P.amb.color.set(0x4a6ab0); P.nubes.visible = false;
      }
    } else if (variante === 'planeta_balanza') {
      // Sol y agujero negro en la balanza: pesan lo mismo, queda nivelada.
      ang = 1.2 + local * .4; dist = 8.2; mira = 1.6; P.balanza.visible = true; P.balanza.position.set(0, .95, -.35); P.balanza.scale.setScalar(.95); P.balanza.rotation.y = .25 + local * .05;
      const inc = .3 * Math.cos(local * 5) * Math.exp(-local * 1.5); P.brazo.rotation.z = inc;
      P.platos.forEach((g, k) => { const l = k ? 1 : -1; g.position.set(Math.cos(inc) * l, 1.72 + Math.sin(inc) * l, .05); });
      const c = P.platos[1].userData.cosa.userData; c.arco.lookAt(P.camara.position); c.disco.rotation.z = t * 1.5; P.platos[0].userData.cosa.userData.rayos.rotation.z = t * .4;
    } else if (variante === 'planeta_orbita') {
      // La Tierra sigue dando vueltas alrededor de la oscuridad como si nada.
      ang = local; dist = 8; alturaCam = 2.6; P.sol.intensity = .95; P.tierra.scale.setScalar(.36);
      P.hoyo.visible = true; P.hoyo.position.set(0, 1.3, -.6); P.hoyo.scale.setScalar(1.25); P.hoyo.userData.disco.rotation.x = -1.28; P.hoyo.userData.arco.lookAt(P.camara.position); P.hoyo.userData.disco.rotation.z = t * 1.5;
      P.via.visible = true; P.via.scale.set(1.45, 1, 2.1); P.via.position.set(0, .55, -.6);
    } else if (variante.startsWith('planeta_tunel') || variante === 'planeta_rasguno') {
      // Media Tierra abierta: el personaje viaja por el túnel (P.viajero = altura, 1 arriba, -1 abajo).
      dist = 5.2; mira = .42; alturaCam = .5; if (variante === 'planeta_tunel_total') { dist = 6; mira = .3; } P.tierra.visible = false; P.media.visible = true; P.media.rotation.y = .12 + .06 * Math.sin(local);
      const hoyo = variante !== 'planeta_rasguno'; if (!hoyo) { dist = 5.7; mira = .98; } P.tunel.visible = hoyo; P.rasguno.visible = !hoyo; P.flecha.position.set(.55 + .05 * Math.abs(Math.sin(t * 5)), 1.17 + .1 * Math.abs(Math.sin(t * 5)), .06);
      P.viajero = !hoyo ? null : variante === 'planeta_tunel' ? 1.02 - 1.5 * easeIn((local - .75) / 1.5) : variante.endsWith('_centro') ? 1 - ease(local / 1.7) : variante.endsWith('_sale') ? .1 - 1 * ease(local / 2.8)
        : variante.endsWith('_total') ? Math.cos(Math.PI * Math.min(local / 1.7, 1)) * .92 : Math.cos(local * 3.4) * .86;
    } else if (variante === 'planeta_dos_lunas' || variante === 'planeta_marea' || variante === 'planeta_estira') {
      // La Luna de siempre, pequeña y lejos; la nueva aparece de golpe mucho más cerca.
      ang = 1.2 + local * .4; dist = 7.8; mira = 1.4; P.l1.visible = P.l2.visible = true;
      P.l1.position.set(-1.3, 2.3, -1.6); P.l2.position.set(.82 + .05 * Math.sin(t), 2, 1); P.l1.rotation.y = t * .3; P.l2.rotation.y = -t * .4; P.l1.scale.setScalar(.85);
      const f = variante === 'planeta_dos_lunas' ? ease((local - .9) / .35) : 1; P.l2.scale.setScalar(Math.max(.001, 1.25 * f * (1 + .25 * Math.sin(local * 22) * Math.exp(-Math.max(local - 1.1, 0) * 5) * (variante === 'planeta_dos_lunas' ? 1 : 0))));
      if (variante === 'planeta_marea') {
        // El agua se abulta hacia la luna cercana (y al otro lado).
        const m = ease((local - .1) / 1.2) * (1 + .1 * Math.sin(t * 5)); P.mar.visible = true; P.mar.material.opacity = .62; P.mar.scale.set(1.01 + .36 * m, 1.0 - .02 * m, 1.01); P.nubes.visible = false; P.tierra.rotation.set(0, 0, .5); ang = 1.2;
        P.l1.visible = false; P.l2.position.set(1.12, 2, .5);
      }
      if (variante === 'planeta_estira') { const a = .1 * Math.sin(local * 5); P.tierra.scale.set(1 - a * .7, 1 + a, 1 - a * .7); P.l1.visible = false; P.tierra.rotation.set(0, 0, 0); }
    } else if (variante === 'planeta_lunas_alejan' || variante === 'planeta_lunas_choque') {
      // Las mareas empujan las dos lunas hacia afuera; la cercana corre más y alcanza a la otra.
      ang = local; dist = 11.2; alturaCam = 3.4; mira = .95; P.tierra.scale.setScalar(.62); const ch = variante === 'planeta_lunas_choque', f = ch ? 1 : ease(local / 3.2);
      const r1 = 2.0 + .1 * f, r2 = ch ? 2.1 : 1.15 + .75 * f, tc = 2.1, d = local - tc, a1 = ch ? 1.12 : 2.5 - local * .35, a2 = ch ? 1.12 + 1.9 * Math.max(-d / tc, 0) : .2 + local * 1.1;
      P.orbitas.forEach((o, k) => { o.visible = !ch || d < 0; o.scale.setScalar(k ? r2 : r1); });
      P.l1.visible = P.l2.visible = !ch || d < 0; P.l1.scale.setScalar(1.15); P.l2.scale.setScalar(1.15); P.l1.position.set(Math.cos(a1) * r1, 0, Math.sin(a1) * r1); P.l2.position.set(Math.cos(a2) * r2, 0, Math.sin(a2) * r2);
      if (ch && d >= 0) {
        P.pedazos.visible = true; sacudida = Math.sin(local * 70) * .05 * Math.exp(-d * 2);
        P.pedazos.children.forEach((m, i) => { const u = rnd(i * 3) * 2 - 1, a = i * 2.4, q = Math.sqrt(1 - u * u), v = (.3 + 1.1 * rnd(i * 7)) * ease(d / 1.8); m.position.set(Math.cos(a1) * r1 + Math.cos(a) * q * v, u * v * .8, Math.sin(a1) * r1 + Math.sin(a) * q * v); m.rotation.set(t * 3 + i, t * 2, 0); m.scale.setScalar(1.3); });
      }
    } else if (variante === 'planeta_hermana' || variante === 'planeta_hermana_choque' || variante === 'planeta_cicatriz') {
      // La Luna en grande: su hermana pequeña, el choque lento y la costra que quedó en la cara oculta.
      dist = 5.8; mira = 1.1; P.tierra.visible = false; P.granLuna.visible = true; P.hermana.visible = variante !== 'planeta_cicatriz';
      if (variante === 'planeta_hermana') { P.granLuna.rotation.set(0, .3 + local * .15, 0); P.costra.visible = false; P.hermana.scale.setScalar(.85); P.hermana.position.set(.72 + .05 * Math.sin(t * 2), 1.62 + .07 * Math.sin(t * 2.6), .1); P.hermana.rotation.y = t * .5; }
      else if (variante === 'planeta_hermana_choque') {
        // La costra mira a la cámara, algo a la derecha: la hermana se aplasta ahí como un panqueque.
        const g = local - .55, f = ease(g / .6); P.granLuna.rotation.set(0, Math.PI + .4, 0); P.costra.visible = g > 0; P.costra.children.forEach((m, i) => { m.scale.setScalar(Math.max(.001, ease((g - i * .004) / .4))); });
        const e = new T.Vector3(Math.sin(.4), .1, Math.cos(.4)), r = g < 0 ? 1.3 - g * 1.6 : 1.3 - .75 * f; P.hermana.position.copy(e.multiplyScalar(r)); P.hermana.position.y += g < 0 ? -g * .9 : 0; P.hermana.scale.setScalar(1 - .3 * f); P.hermana.visible = f < .95;
        sacudida = g > 0 ? Math.sin(local * 70) * .04 * Math.exp(-g * 3) : 0;
      } else { P.costra.visible = true; P.costra.children.forEach((m) => m.scale.setScalar(1)); P.granLuna.rotation.set(0, .5 + (Math.PI - .3) * ease((local - .2) / 1.6), 0); }
      P.granLuna.position.set(sacudida, sacudida * .6, 0);
    } else if (variante === 'planeta_volcan') {
      // Yellowstone visto desde el espacio: la columna ya está arriba y sigue creciendo sobre Norteamérica.
      ang = 2.0 + local * .035; dist = 5.3 - .22 * local; mira = .62; P.tierra.rotation.set(.02, 0, -.10); P.erup.visible = true; P.nubes.visible = false; P.sol.position.set(4, 2.2, 3); const f = .66 + .05 * local;
      P.erupB.children.forEach((m, i) => { const q = (local * .16 + i / 130) % 1, copa = Math.max(0, q - .5) / .5, a = i * 2.4, r = (.06 + .09 * q + .74 * Math.pow(copa, .9)) * Math.sqrt(rnd(i * 7)) * f; m.position.set(Math.cos(a) * r, 1 + .98 * Math.min(1, q / .55) * f + .10 * Math.sin(i * 3) * copa - .10 * copa, Math.sin(a) * r); m.scale.setScalar((.055 + .125 * Math.min(1, q * 1.5)) * f); m.rotation.set(i, t * .5 + i, 0); m.material.emissiveIntensity = Math.max(0, .9 * (1 - q * 3)); });
      P.erupC.children.forEach((m, i) => { const q = (local * .8 + rnd(i * 3)) % 1, a = i * 2.4, r = .62 * rnd(i * 7) * q; m.position.set(Math.cos(a) * r, 1 + 1.25 * q * (.4 + .6 * rnd(i)) - 1.1 * q * q, Math.sin(a) * r); });
      P.erupO.forEach((o, k) => { const a = ((local * .55 + k * .55 + .25) % 1.1) + .1; o.position.y = Math.cos(a) * 1.02; o.scale.set(Math.sin(a) * 1.02, Math.sin(a) * 1.02, 1); o.material.opacity = 1 - a / 1.2; }); sacudida = Math.sin(local * 60) * .008;
    } else if (variante === 'planeta_fulgor' || variante === 'planeta_roza' || variante === 'planeta_ruleta') {
      // El Sol enorme escupe una nube de plasma: da en la Tierra (fulgor), pasa de largo (roza) o se repite sin parar (ruleta).
      const roza = variante === 'planeta_roza', rul = variante === 'planeta_ruleta'; ang = 1.2 + local * .4; dist = 9.2 - .25 * local; mira = 1.45; P.tierra.scale.setScalar(.72); P.tierra.position.set(0, 0, 0); P.nubes.visible = true;
      P.furia.visible = P.plasma.visible = true; const sx = -1.35, sy = 3.55, sz = -1.6; P.furia.position.set(sx, sy, sz); P.furia.scale.setScalar(1.12 + .02 * Math.sin(t * 6)); P.furiaB.rotation.y = t * .35; P.arcos.forEach((m, k) => { m.scale.setScalar(.75 + .35 * Math.abs(Math.sin(t * 2.2 + k * 1.4))); });
      P.sol.position.set(-3, 5, 3); P.sol.color.set(0xffd8a0); const T0 = rul ? 1.7 : 1, l2 = rul ? local % T0 : local, fin = roza ? [3.4, -.6, .4] : [0, 0, .3], v = new T.Vector3(fin[0] - sx, fin[1] - sy, fin[2] - sz);
      P.plasma.children.forEach((m, i) => { const chorro = i < 50, q = chorro ? (local * .9 + rnd(i)) % 1 : 0, cab = Math.min(roza ? 1.7 : .93, .12 + (roza ? .75 : .9) * l2), f = chorro ? q * cab : cab + (rnd(i * 5) - .5) * .30, an = (chorro ? .12 + .22 * f : .40) * (roza ? .9 : 1), a = i * 2.4 + t, r = an * Math.sqrt(rnd(i * 7)); m.position.set(sx + v.x * f + Math.cos(a) * r, sy + v.y * f + Math.sin(a) * r * .8, sz + v.z * f + 1.1 * Math.sin(Math.min(1, f) * 3.14)); m.scale.setScalar((chorro ? .05 + .08 * rnd(i) : .10 + .15 * rnd(i)) * (1 + .3 * Math.sin(t * 9 + i))); m.material.opacity = .82; });
      const dado = !roza && l2 > .85; P.escudo.visible = dado; P.escudo.scale.setScalar(.72 * (1 + .16 * Math.sin(t * 22))); P.escudo.material.opacity = .55; sacudida = dado ? Math.sin(local * 70) * .03 * Math.exp(-(l2 - .85) * 2) : 0;
    } else if (variante === 'planeta_tambalea') {
      // Sin la Luna el eje se tambalea de un lado a otro.
      ang = local * .8; dist = 5.8;
      P.tierra.rotation.set(Math.sin(local * 2.1) * .5, 0, .41 + Math.sin(local * 1.4) * .8);
    } else if (variante === 'planeta_frena') {
      // La Luna frena el giro poco a poco: el día se alarga.
      ang = 6 * (1 - Math.exp(-local * .6)); dist = 7.2; alturaCam = 1;
      P.luna.visible = true; const a = 1.9 + local * .4; P.luna.position.set(Math.cos(a) * 2.3, .75, Math.sin(a) * 2.3);
    }
    P.deshielo.rotation.y = ang - Math.PI / 2; P.corte.position.set(sacudida, sacudida * .6, 0);
    giro.rotation.y = ang - Math.PI / 2 + (P.mira || 0); P.mar.rotation.y = ang; P.nubes.rotation.y = ang * 1.05;
    P.tierra.position.set(sacudida, sacudida * .6, 0);
    if (variante === 'planeta_orbita') { const a = 2.45 - local * .55; P.tierra.position.set(Math.cos(a) * 1.45, .55, -.6 + Math.sin(a) * 2.1); }
    const orb = .25 + local * .05;
    P.camara.position.set(Math.sin(orb) * dist, alturaCam, Math.cos(orb) * dist);
    P.camara.lookAt(0, mira, 0);  // planeta abajo: arriba quedan los subtítulos sin tapar al personaje
    P.estrellas.rotation.y = t * .01;
    return P;
  }

  // ---------------------------------------------------------------- superficie
  const S = {};
  // Texturas de ventanas (fachadas): de día cristales azules, de noche se encienden.
  const ventanas = (cols, filas, base) => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 256;
    const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 128, 256);
    const w = 128 / cols, h = 256 / filas;
    for (let x = 0; x < cols; x++) for (let y = 0; y < filas; y++) {
      g.fillStyle = '#1b2433'; g.fillRect(x * w + w * .2 - 2, y * h + h * .2 - 2, w * .6 + 4, h * .55 + 4);
      g.fillStyle = rnd(x * 13 + y * 7) > .5 ? '#7fc6ec' : '#a9dcf5'; g.fillRect(x * w + w * .2, y * h + h * .2, w * .6, h * .55);
      g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(x * w + w * .22, y * h + h * .22, w * .15, h * .5);
    }
    const tx = new T.CanvasTexture(c); return tx;
  };
  const luces = (cols, filas) => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 256;
    const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 256);
    const w = 128 / cols, h = 256 / filas;
    for (let x = 0; x < cols; x++) for (let y = 0; y < filas; y++) if (rnd(x * 5 + y * 11 + cols) > .35) {
      g.fillStyle = '#ffcf6a'; g.fillRect(x * w + w * .2, y * h + h * .2, w * .6, h * .55);
    }
    return new T.CanvasTexture(c);
  };
  const NOCHE = [];   // materiales que se encienden de noche
  function casa(i) {
    const g = new T.Group();
    const colores = [0xf4efe6, 0xffd66b, 0x9fd8ef, 0xffb4c8, 0xc8eea0, 0xf2a65a];
    const ancho = 1.1 + rnd(i * 3) * .5, alto = .9 + rnd(i * 5) * .5;
    const mat = toon(colores[i % colores.length], { map: ventanas(3, 2, '#ffffff'), emissive: 0x000000, emissiveMap: luces(3, 2) });
    NOCHE.push(mat);
    const cuerpo = conContorno(new T.Mesh(new T.BoxGeometry(ancho, alto, 1), mat), 1.05);
    cuerpo.position.y = alto / 2; g.add(cuerpo);
    const techo = conContorno(new T.Mesh(new T.ConeGeometry(ancho * .82, .6, 4), toon([0xd9473f, 0x6b4a8a, 0x3a6ea5, 0x8a4a2a][i % 4], { flatShading: true })), 1.06);
    techo.position.y = alto + .3; techo.rotation.y = Math.PI / 4; techo.scale.z = .78; g.add(techo);
    const chimenea = conContorno(new T.Mesh(new T.BoxGeometry(.14, .4, .14), toon(0x9a5a3a)), 1.1); chimenea.position.set(ancho * .25, alto + .45, -.1); g.add(chimenea);
    const puerta = conContorno(new T.Mesh(new T.BoxGeometry(.26, .45, .04), toon(0x6a3e22)), 1.08); puerta.position.set(0, .23, .51); g.add(puerta);
    const escalon = new T.Mesh(new T.BoxGeometry(.4, .06, .2), toon(0xcfcfcf)); escalon.position.set(0, .03, .6); g.add(escalon);
    const cerca = new T.Group();
    for (let k = 0; k < 7; k++) { const b = new T.Mesh(new T.BoxGeometry(.04, .25, .03), toon(0xffffff)); b.position.set(-ancho / 2 + k * ancho / 6, .12, .95); cerca.add(b); }
    const riel = new T.Mesh(new T.BoxGeometry(ancho, .03, .03), toon(0xffffff)); riel.position.set(0, .2, .95); cerca.add(riel);
    g.add(cerca);
    return g;
  }
  function arbol(i) {
    const g = new T.Group();
    const tronco = conContorno(new T.Mesh(new T.CylinderGeometry(.06, .1, .7, 6), toon(0x7a4a26, { flatShading: true })), 1.1);
    tronco.position.y = .35; g.add(tronco);
    const verdes = [0x3fae4a, 0x4cc05a, 0x2f9a44];
    for (let k = 0; k < 3; k++) {
      const copa = conContorno(new T.Mesh(new T.IcosahedronGeometry(.3 + .1 * rnd(i + k), 1), toon(verdes[(i + k) % 3], { flatShading: true })), 1.07);
      copa.position.set((k - 1) * .2, .9 + (k === 1 ? .25 : 0), (rnd(i * k) - .5) * .2); g.add(copa);
    }
    return g;
  }
  function farola() {
    const g = new T.Group();
    const palo = conContorno(new T.Mesh(new T.CylinderGeometry(.035, .05, 2.2, 6), toon(0x3a3f4a)), 1.2); palo.position.y = 1.1; g.add(palo);
    const brazo = conContorno(new T.Mesh(new T.BoxGeometry(.5, .05, .05), toon(0x3a3f4a)), 1.2); brazo.position.set(-.22, 2.18, 0); g.add(brazo);
    const lamp = new T.MeshToonMaterial({ color: 0xfff3c4, gradientMap: tonos, emissive: 0x000000 }); NOCHE.push(lamp);
    const foco = conContorno(new T.Mesh(new T.SphereGeometry(.1, 10, 8), lamp), 1.15); foco.position.set(-.45, 2.1, 0); g.add(foco);
    return g;
  }
  function auto(i) {
    const g = new T.Group();
    const col = [0xe2453c, 0x2f7de1, 0xf2c230, 0x34b57a, 0xffffff][i % 5];
    const base = conContorno(new T.Mesh(new T.BoxGeometry(.75, .28, 1.5), toon(col)), 1.06); base.position.y = .3; g.add(base);
    const cab = conContorno(new T.Mesh(new T.BoxGeometry(.65, .26, .8), toon(col)), 1.06); cab.position.set(0, .56, -.05); g.add(cab);
    const vid = new T.Mesh(new T.BoxGeometry(.66, .18, .82), toon(0x9fd7f2)); vid.position.set(0, .58, -.05); g.add(vid);
    for (const x of [-.38, .38]) for (const z of [-.5, .5]) {
      const r = conContorno(new T.Mesh(new T.CylinderGeometry(.13, .13, .1, 12), toon(0x1e1e24)), 1.1); r.rotation.z = Math.PI / 2; r.position.set(x, .15, z); g.add(r);
    }
    return g;
  }
  function edificio(i) {
    const alto = 3 + rnd(i * 7) * 6, ancho = 1.6 + rnd(i * 3) * 1.6;
    const tonos2 = ['#c9d6e8', '#e8d7c3', '#b9c7d9', '#d8c9e6'];
    const tex = ventanas(4, Math.round(alto * 1.6), tonos2[i % 4]); tex.wrapS = tex.wrapT = T.RepeatWrapping;
    const mat = toon(0xffffff, { map: tex, emissive: 0x000000, emissiveMap: luces(4, Math.round(alto * 1.6)) }); NOCHE.push(mat);
    const m = conContorno(new T.Mesh(new T.BoxGeometry(ancho, alto, 1.6), mat), 1.02);
    m.position.y = alto / 2; return m;
  }
  function crearSuperficie() {
    S.escena = new T.Scene();
    S.escena.background = cielo('#5ab8f0', '#d8f2ff');
    S.escena.fog = new T.Fog(0xcfeeff, 26, 95);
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
    // Calle: asfalto con raya amarilla discontinua y aceras con bordillo.
    const camino = new T.Mesh(new T.PlaneGeometry(2.4, 80), toon(0x4a4d57)); camino.rotation.x = -Math.PI / 2; camino.position.set(0, .02, -20);
    S.escena.add(camino);
    S.calle = [camino]; S.ciudad = [];
    for (let k = 0; k < 30; k++) { const r = new T.Mesh(new T.PlaneGeometry(.09, .7), toon(0xffd23f)); r.rotation.x = -Math.PI / 2; r.position.set(0, .03, 6 - k * 1.6); S.escena.add(r); S.calle.push(r); }
    for (const lado of [-1, 1]) {
      const acera = conContorno(new T.Mesh(new T.BoxGeometry(.9, .1, 80), toon(0x9ea3ad)), 1.01); acera.position.set(lado * 1.65, .05, -20); S.escena.add(acera); S.calle.push(acera);
    }
    // Auto rojo en primer plano que flota o se estrella (superficie_flota, superficie_cae).
    S.autoCerca = auto(0); S.autoCerca.scale.setScalar(.85); S.autoCerca.visible = false; S.escena.add(S.autoCerca);
    // Fondo en capas: montañas lejanas, colinas y una ciudad al fondo.
    S.fondo = new T.Group();
    for (let k = 0; k < 9; k++) {
      const m = new T.Mesh(new T.ConeGeometry(6 + rnd(k) * 6, 9 + rnd(k * 3) * 8, 5), toon(0x8aa3cf, { flatShading: true }));
      m.position.set(-34 + k * 8.5, 2, -58 - rnd(k * 5) * 8); S.fondo.add(m);
      const nieve = new T.Mesh(new T.ConeGeometry(2, 2.4, 5), toon(0xf4f8ff, { flatShading: true }));
      nieve.position.set(m.position.x, m.position.y + m.geometry.parameters.height / 2 - 1.1, m.position.z + .2); S.fondo.add(nieve);
    }
    for (let k = 0; k < 14; k++) {
      const e = edificio(k); e.position.x = -20 + k * 3.1 + rnd(k) * 1.2; e.position.z = -30 - rnd(k * 9) * 5; S.fondo.add(e); S.ciudad.push(e);
    }
    for (let k = 0; k < 6; k++) {
      const n = new T.Group();
      for (let q = 0; q < 4; q++) { const b = new T.Mesh(new T.SphereGeometry(1 + rnd(k + q), 10, 8), toon(0xffffff)); b.position.set(q * 1.4, rnd(k * q) * .6, 0); b.scale.y = .6; n.add(b); }
      n.position.set(-25 + k * 10, 14 + rnd(k) * 6, -50); S.fondo.add(n);
    }
    S.escena.add(S.fondo);
    // Barrio: casas con ventanas, cercas y chimeneas; árboles, farolas y autos estacionados.
    S.cosas = [];
    const pon = (o, x, z, giro) => {
      o.position.set(x, 0, z); o.rotation.y = giro;
      o.userData = { base: o.position.clone(), giro, retraso: rnd(S.cosas.length * 9) * .35, vel: 9 + rnd(S.cosas.length * 13) * 7 };
      S.escena.add(o); S.cosas.push(o);
    };
    for (let i = 0; i < 16; i++) {
      const lado = i % 2 ? 1 : -1, z = 3 - Math.floor(i / 2) * 2.4;
      pon(casa(i), lado * (2.75 + rnd(i * 3) * .3), z, lado > 0 ? -Math.PI / 2 : Math.PI / 2);
      if (i % 2 === 0) pon(arbol(i), lado * (3.9 + rnd(i) * .4), z - 1.2, 0);
      if (i % 3 === 0) pon(farola(), lado * 1.95, z - 1.2, lado > 0 ? 0 : Math.PI);
      if (i % 4 === 1 && z < -2) pon(auto(i), lado * .7, z - .3, 0);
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
    // Grietas en la calle (superficie_tiembla): zigzags negros con borde de lava que se abren.
    S.grietas = new T.Group();
    for (let g = 0; g < 5; g++) {
      const zigzag = (ancho, y, col) => {
        const pts = [], z0 = 3.6 - g * 2.3, n = 12, inc = (rnd(g * 4) - .5) * 1.6;
        const eje = (k) => [-2.6 + k / n * 5.2, z0 + inc * (k / n - .5) + (k % 2 ? .22 : -.22) * (.5 + rnd(g * 9 + k))];
        for (let k = 0; k < n; k++) {
          const [x1, z1] = eje(k), [x2, z2] = eje(k + 1), a1 = ancho * Math.sin(Math.PI * k / n), a2 = ancho * Math.sin(Math.PI * (k + 1) / n);
          pts.push(x1, y, z1 - a1, x1, y, z1 + a1, x2, y, z2 + a2, x1, y, z1 - a1, x2, y, z2 + a2, x2, y, z2 - a2);
        }
        const geo2 = new T.BufferGeometry(); geo2.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
        return new T.Mesh(geo2, new T.MeshBasicMaterial({ color: col, side: T.DoubleSide }));
      };
      const gr = new T.Group(); gr.add(zigzag(.27, .125, 0xff6a1f), zigzag(.17, .135, 0x120a10)); S.grietas.add(gr);
    }
    S.grietas.visible = false; S.escena.add(S.grietas);
    // Torre de 20 pisos con regla de altura (superficie_torre).
    S.torre = new T.Group();
    const pisos = conContorno(new T.Mesh(new T.BoxGeometry(3, 12, 2.4), toon(0xffffff, { map: ventanas(5, 20, '#e8d7c3') })), 1.03);
    pisos.position.y = 6; S.torre.add(pisos);
    const azotea = conContorno(new T.Mesh(new T.BoxGeometry(3.3, .35, 2.7), toon(0xd9473f)), 1.04); azotea.position.y = 12.1; S.torre.add(azotea);
    S.torre.position.set(-1.1, 0, -9.5); S.torre.visible = false; S.escena.add(S.torre);
    // Agua que sube: la usan la torre (al fondo) y la calle inundada.
    const wg = new T.PlaneGeometry(80, 80, 70, 70); wg.rotateX(-Math.PI / 2); wg.translate(0, 0, -30);
    S.agua = new T.Mesh(wg, toon(0x2f9fe0, { transparent: true, opacity: .88, flatShading: true })); S.agua.visible = false; S.escena.add(S.agua);
    S.columna = conContorno(new T.Mesh(new T.BoxGeometry(1.7, 1, 1.7), toon(0x2fa8ea, { transparent: true, opacity: .92 })), 1.03);
    S.columna.position.set(1.9, 0, -9); S.columna.visible = false; S.escena.add(S.columna);
    // Cielo de los videos 07 y 08: segundo sol, bolas de fuego, anillos, Everest contra asteroide y dinosaurios.
    const cieloGr = (o) => { o.visible = false; S.escena.add(o); return o; };
    const disco = (r, col, op) => new T.Mesh(new T.CircleGeometry(r, 48), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, fog: false, depthWrite: false }));
    S.solCielo = cieloGr(new T.Group()); [[4.2, 0xfff3b0, .35], [3, 0xffe066, .6], [2.2, 0xfff8d0, 1]].forEach(([r, c, o], k) => { const d = disco(r, c, o); d.position.z = k * .05; d.renderOrder = k; S.solCielo.add(d); }); S.solCielo.position.set(-7, 10, -52);
    S.meteoro = cieloGr(new T.Group()); S.meteoro.add(disco(4.4, 0xff8a1f, .4)); S.bola = bolaDeFuego(2, 5); S.meteoro.add(S.bola);
    S.bolidos = cieloGr(new T.Group()); for (let i = 0; i < 16; i++) S.bolidos.add(bolaDeFuego(.22 + .25 * rnd(i), i));
    S.arco = cieloGr(new T.Mesh(geoAnillo(21, 28, 0, Math.PI), matAnillo(.85))); S.arco.position.set(3, -7, -78); S.arco.rotation.z = -.12;
    S.linea = cieloGr(new T.Group()); [[1.3, .25], [.32, 1]].forEach(([w, o]) => { const m = new T.Mesh(new T.PlaneGeometry(w, 60), new T.MeshBasicMaterial({ color: 0xfff6dc, transparent: true, opacity: o, fog: false, depthWrite: false })); m.position.y = 30; S.linea.add(m); }); S.linea.position.set(-6, 0, -78);
    S.everest = cieloGr(new T.Group());
    const pico = conContorno(new T.Mesh(new T.ConeGeometry(2.1, 4.4, 7, 1), toon(0x6f7f9c, { flatShading: true })), 1.04); pico.position.set(-2.2, 2.2, 0); S.everest.add(pico);
    const nievePico = new T.Mesh(new T.ConeGeometry(.83, 1.65, 7, 1), toon(0xffffff, { flatShading: true })); nievePico.position.set(-2.2, 3.62, .02); S.everest.add(nievePico);
    S.rocaGigante = roca(2.75, 12, 0x8a6a58, 1.03); S.rocaGigante.position.set(2, 2.75, 0); S.everest.add(S.rocaGigante); S.everest.position.set(0, 3, -13);
    const dino = (col, panza, cuello) => {
      const g = new T.Group(), m = toon(col, { flatShading: true }), bola = (r, x, y, z, sx = 1, sy = 1, sz = 1, mm = m) => { const b = conContorno(new T.Mesh(new T.IcosahedronGeometry(r, 2), mm), 1.06); b.position.set(x, y, z); b.scale.set(sx, sy, sz); g.add(b); return b; };
      bola(.8, 0, 1.5, 0, 1.35, 1, .95); bola(.62, .1, 1.3, .32, 1.25, .8, .8, toon(panza));
      for (let k = 0; k < 6; k++) bola(.42 - k * .06, -1 - k * .4, 1.45 - k * .13, 0, 1.2);
      if (cuello) { for (let k = 0; k < 6; k++) bola(.36 - k * .025, .9 + k * .17, 1.9 + k * .42, 0); for (const x of [-.6, .6]) for (const z of [-.4, .4]) { const p = conContorno(new T.Mesh(new T.CylinderGeometry(.2, .24, 1.1, 8), m), 1.1); p.position.set(x, .55, z); g.add(p); } }
      else { bola(.5, .85, 2.1, 0); for (const z of [-.4, .4]) { bola(.4, -.1, 1, z, .9, 1.1, .7); const p = conContorno(new T.Mesh(new T.CylinderGeometry(.15, .19, .9, 8), m), 1.1); p.position.set(0, .45, z); g.add(p); bola(.2, .15, .12, z, 1.6, .6, 1); const br = bola(.11, 1.05, 1.55, z * .9, 2, .8, .8); br.rotation.z = -.5; } }
      const cx = cuello ? 1.95 : 1.25, cy = cuello ? 4.25 : 2.6, cab = new T.Group();
      const c1 = conContorno(new T.Mesh(new T.BoxGeometry(cuello ? .7 : 1.15, cuello ? .42 : .62, .6), m), 1.07); cab.add(c1);
      const boca = new T.Mesh(new T.BoxGeometry(cuello ? .3 : .75, .05, .62), new T.MeshBasicMaterial({ color: TINTA })); boca.position.set(.18, -.12, 0); cab.add(boca);
      if (!cuello) for (let k = 0; k < 5; k++) { const d = new T.Mesh(new T.ConeGeometry(.05, .13, 4), new T.MeshBasicMaterial({ color: 0xffffff })); d.rotation.x = Math.PI; d.position.set(-.1 + k * .14, -.18, .31); cab.add(d); }
      for (const l of [-1, 1]) {
        const ojo = new T.Mesh(new T.SphereGeometry(.13, 12, 10), new T.MeshBasicMaterial({ color: 0xffffff })); ojo.position.set(-.05, .16, .3 * l); cab.add(ojo);
        const pup = new T.Mesh(new T.SphereGeometry(.065, 10, 8), new T.MeshBasicMaterial({ color: TINTA })); pup.position.set(0, .19, .41 * l); cab.add(pup);
      }
      cab.position.set(cx, cy, 0); g.add(cab); g.userData.cab = cab; return g;
    };
    S.dinos = cieloGr(new T.Group()); const d1 = dino(0x4fae5a, 0xd8e8a0, false), d2 = dino(0x5a8ad0, 0xcfe0f4, true);
    d1.position.set(-2.3, 0, -4.2); d1.scale.setScalar(.95); d1.rotation.y = -.25; d2.position.set(2.9, 0, -8); d2.rotation.y = Math.PI + .35; d2.scale.setScalar(.8); S.dinos.add(d1, d2);
    // Tierra doble: cohete en su plataforma y Everest que se encoge. Agujero negro sobre la ciudad.
    S.lanza = cieloGr(new T.Group()); S.lanza.position.set(0, 0, -11);
    S.cohete = cohete(); S.cohete.scale.setScalar(5.5); S.cohete.position.set(.5, 2.9, 0); S.lanza.add(S.cohete);
    const met = toon(0xb0463a), base = conContorno(new T.Mesh(new T.BoxGeometry(6, 1, 3), toon(0x8a8f99)), 1.03); base.position.set(0, 1.7, -.2); S.lanza.add(base);
    for (const x of [-2.4, -1.5]) { const m = conContorno(new T.Mesh(new T.BoxGeometry(.14, 7, .14), met), 1.3); m.position.set(x, 5.6, -.3); S.lanza.add(m); }
    for (let k = 0; k < 7; k++) { const m = conContorno(new T.Mesh(new T.BoxGeometry(1, .1, .14), met), 1.2); m.position.set(-1.95, 2.8 + k, -.3); S.lanza.add(m); const d = conContorno(new T.Mesh(new T.BoxGeometry(1.25, .08, .1), met), 1.2); d.position.set(-1.95, 3.3 + k, -.3); d.rotation.z = k % 2 ? .8 : -.8; S.lanza.add(d); }
    for (const y of [5, 7.4]) { const m = conContorno(new T.Mesh(new T.BoxGeometry(1.5, .12, .14), met), 1.2); m.position.set(-.8, y, -.3); S.lanza.add(m); }
    S.humo = new T.Group(); for (let i = 0; i < 46; i++) S.humo.add(conContorno(new T.Mesh(new T.IcosahedronGeometry(.5 + .3 * rnd(i), 1), toon(i % 4 ? 0xf4f2ee : 0xffc27a, { flatShading: true })), 1.05)); S.lanza.add(S.humo);
    S.monte = cieloGr(new T.Group()); S.monte.position.set(0, 2.6, -13); S.monte.scale.setScalar(.82);
    S.cerro = new T.Group(); S.monte.add(S.cerro);
    [[0, 0, 3.4, 6.6], [-2.3, -.6, 2, 3.6], [2.4, -.5, 2.1, 3.2]].forEach(([x, z, r, h], k) => {
      const m = conContorno(new T.Mesh(new T.ConeGeometry(r, h, 7, 1), toon(k ? 0x7d8cab : 0x6f7f9c, { flatShading: true })), 1.03); m.position.set(x, h / 2, z); S.cerro.add(m);
      const n = new T.Mesh(new T.ConeGeometry(r * .37, h * .36, 7, 1), toon(0xffffff, { flatShading: true })); n.position.set(x, h * .825, z + .03); S.cerro.add(n);
    });
    S.fantasma = new T.Group(); const linea = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .95, fog: false });
    for (let k = 0; k < 13; k++) for (const l of [-1, 1]) { const f = (k + .5) / 13, m = new T.Mesh(new T.BoxGeometry(.09, .34, .05), linea); m.position.set(l * 3.4 * (1 - f), 6.6 * f, 1.2); m.rotation.z = l * Math.atan2(3.4, 6.6); S.fantasma.add(m); }
    S.monte.add(S.fantasma);
    S.hoyo = cieloGr(agujero(3.1)); S.hoyo.position.set(1.2, 9.6, -34);
    // Árboles en primer plano que se aplastan (superficie_pesada).
    S.arboles = cieloGr(new T.Group()); [[-1.3, .2, 3], [1.35, -.6, 8]].forEach(([x, z, i]) => { const a = arbol(i); a.position.set(x, .1, z); S.arboles.add(a); });
    // Pozo sin fondo en medio de la calle (video 11): círculos cada vez más oscuros corridos hacia la cámara.
    S.pozo = cieloGr(new T.Group()); S.pozo.position.set(0, .05, 1.3);
    [[1.5, 0x0a0712, 0], [1.42, 0x8a5a38, 0], [1.33, 0x5e3a28, .08], [1.22, 0x36212a, .17], [1.08, 0x150b18, .29], [.9, 0x050308, .45]].forEach(([r, c, z], k) => { const m = new T.Mesh(new T.CircleGeometry(r, 48), new T.MeshBasicMaterial({ color: c })); m.rotation.x = -Math.PI / 2; m.position.set(0, .004 + k * .006, z); S.pozo.add(m); });
    for (let k = 0; k < 22; k++) { const a = k / 22 * Math.PI * 2, r = roca(.13 + .08 * rnd(k), k, k % 2 ? 0x9ea3ad : 0x7a6a5e, 1.12); r.position.set(Math.cos(a) * 1.52, .05, Math.sin(a) * 1.52); S.pozo.add(r); }
    // Dos lunas en el cielo y eclipse (video 12).
    S.lunas = cieloGr(new T.Group()); S.l1 = lunaBola(2.1); S.l2 = lunaBola(4.2, 0xfff0d2); S.brillo = halo(17, 0xcfe0ff, .5); S.lunas.add(S.brillo, S.l1, S.l2);
    S.eclipse = cieloGr(new T.Group()); S.corona = halo(26, 0xfff0c8, .9); const sol = disco(3.4, 0xfff3b0, 1); S.tapa = lunaBola(3.6, 0x3a3f58); S.eclipse.add(S.corona, sol, S.tapa); S.eclipse.position.set(1, 13, -52);
    S.extras = [S.pozo, S.lunas, S.eclipse, S.arboles, S.lanza, S.monte, S.hoyo, S.solCielo, S.meteoro, S.bolidos, S.arco, S.linea, S.everest, S.dinos];
    S.hemi = new T.HemisphereLight(0xffffff, 0x88aa66, .7); S.escena.add(S.hemi);
    S.sol = new T.DirectionalLight(0xffffff, .9); S.sol.position.set(-4, 8, 6); S.escena.add(S.sol);
    S.camino = camino;
    S.cielos = {
      dia: cielo('#5ab8f0', '#d8f2ff'), calor: cielo('#ff7a2e', '#ffd27a'),
      fuego: cielo('#5a0a0a', '#ff6a2a'), ceniza: cielo('#0c0a0e', '#3a3236'), congelado: cielo('#02040c', '#1c3560'), hielo: cielo('#1b2a5a', '#7fa6d6'), noche: cielo('#02040c', '#0b1636'),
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
  // Playa vista desde la arena seca, un poco elevada: arena seca → arena mojada → agua turquesa
  // poco profunda → mar azul profundo hasta el horizonte. La orilla sale de donde el agua corta
  // la arena (que baja hacia el mar), así que la marea la mueve de verdad. Olas con espuma que
  // llegan a la orilla, y detalles: sombrilla, toalla, castillo, palmeras, rocas, gaviotas, isla.
  const PENDIENTE = .06, ORILLA0 = -2.2;          // la arena cruza el nivel del mar en z = ORILLA0
  const alturaArena = (x, z) => PENDIENTE * (z - ORILLA0) + .03 * Math.sin(x * .9) * Math.cos(z * .7);
  function crearPlaya() {
    B.escena = new T.Scene();
    B.escena.background = cielo('#2f8fe0', '#bfe6ff');
    B.camara = new T.PerspectiveCamera(48, 9 / 16, .1, 200);
    // Arena con color por zona: seca, mojada (más oscura) y el fondo marino que se ve bajo el agua.
    const ag = new T.PlaneGeometry(70, 70, 70, 70); ag.rotateX(-Math.PI / 2);
    const av = ag.attributes.position, col = [];
    const seca = new T.Color(0xe9c47c), mojada = new T.Color(0xc79d5c), fondo = new T.Color(0x1d6e8c), c = new T.Color();
    for (let i = 0; i < av.count; i++) {
      const x = av.getX(i), z = av.getZ(i) - 20; av.setZ(i, z); av.setY(i, alturaArena(x, z));
      const d = z - ORILLA0;                       // >0 tierra, <0 bajo el agua
      if (d > 2.2) c.copy(seca); else if (d > -.2) c.copy(seca).lerp(mojada, Math.min(1, (2.2 - d) / 1.6));
      else c.copy(mojada).lerp(fondo, Math.min(1, -d / 6));
      if (d > 0) c.offsetHSL(0, 0, (rnd(i) - .5) * .04);
      col.push(c.r, c.g, c.b);
    }
    ag.setAttribute('color', new T.Float32BufferAttribute(col, 3)); ag.computeVertexNormals();
    B.escena.add(new T.Mesh(ag, toon(0xffffff, { vertexColors: true })));
    // Mar: turquesa y transparente cerca de la orilla, azul profundo lejos.
    const mg = new T.PlaneGeometry(160, 110, 80, 60); mg.rotateX(-Math.PI / 2);
    const mv = mg.attributes.position, mc = [], turq = new T.Color(0x3fe0d8), azul = new T.Color(0x0f5bb5);
    for (let i = 0; i < mv.count; i++) {
      const z = mv.getZ(i) - 55 + ORILLA0 + 4; mv.setZ(i, z);
      c.copy(turq).lerp(azul, Math.min(1, Math.max(0, (ORILLA0 - z) / 14))); mc.push(c.r, c.g, c.b);
    }
    mg.setAttribute('color', new T.Float32BufferAttribute(mc, 3));
    B.mar = new T.Mesh(mg, toon(0xffffff, { vertexColors: true, transparent: true, opacity: .8, flatShading: true }));
    B.marBase = Float32Array.from(mv.array); B.escena.add(B.mar);
    // Espuma: la línea de la orilla y tres olas que avanzan y rompen.
    const espumaMat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true });
    const tira = (ancho) => { const g = new T.PlaneGeometry(60, ancho, 120, 1); g.rotateX(-Math.PI / 2); return g; };
    B.espuma = new T.Mesh(tira(.22), espumaMat.clone()); B.escena.add(B.espuma);
    B.olas = [0, 1, 2].map(() => { const m = new T.Mesh(tira(.16), espumaMat.clone()); B.escena.add(m); return m; });
    B.espumaBase = Float32Array.from(B.espuma.geometry.attributes.position.array);
    // Horizonte: isla con palmeras, velero y sol.
    const isla = conContorno(new T.Mesh(new T.SphereGeometry(4, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon(0x3f9a4a, { flatShading: true })), 1.02);
    isla.scale.set(1.6, .5, 1); isla.position.set(-14, -.2, -58); B.escena.add(isla);
    const islaArena = new T.Mesh(new T.CylinderGeometry(6.8, 7.2, .3, 24), toon(0xf3d692)); islaArena.position.set(-14, -.1, -58); islaArena.scale.z = .6; B.escena.add(islaArena);
    const velero = new T.Group();
    velero.add(conContorno(new T.Mesh(new T.BoxGeometry(1.4, .3, .4), toon(0xffffff)), 1.1));
    const vela = conContorno(new T.Mesh(new T.ConeGeometry(.55, 1.5, 3), toon(0xff6b5a, { flatShading: true })), 1.08); vela.position.y = .9; velero.add(vela);
    velero.position.set(10, .1, -50); B.escena.add(velero); B.velero = velero;
    const sol = new T.Mesh(new T.CircleGeometry(3.2, 32), new T.MeshBasicMaterial({ color: 0xfff3b0 })); sol.position.set(16, 22, -90); B.escena.add(sol);
    // Nubes esponjosas.
    for (let i = 0; i < 7; i++) {
      const n = new T.Group();
      for (let k = 0; k < 5; k++) { const b = conContorno(new T.Mesh(new T.SphereGeometry(1 + rnd(i * 7 + k) * .8, 14, 10), toon(0xffffff)), 1.04); b.position.set(k * 1.3 - 2.6, Math.sin(k * 1.7) * .4, 0); b.scale.y = .7; n.add(b); }
      n.position.set((rnd(i * 3) - .5) * 60, 9 + rnd(i * 5) * 12, -60 - rnd(i) * 20); B.escena.add(n);
    }
    // Gaviotas.
    B.gaviotas = [];
    for (let i = 0; i < 4; i++) {
      const g = new T.Group(), ala = new T.MeshBasicMaterial({ color: 0x2a2a36 });
      for (const l of [-1, 1]) { const a = new T.Mesh(new T.BoxGeometry(.55, .05, .12), ala); a.position.x = l * .25; a.rotation.z = l * .35; g.add(a); }
      B.escena.add(g); B.gaviotas.push(g);
    }
    // Palmeras a los lados.
    const palmera = (x, z, s) => {
      const g = new T.Group();
      for (let k = 0; k < 6; k++) { const tr = conContorno(new T.Mesh(new T.CylinderGeometry(.12, .15, .55, 7), toon(k % 2 ? 0x9a6a3a : 0x8a5c30)), 1.08); tr.position.set(Math.sin(k * .3) * .25 * k / 5, .28 + k * .5, 0); tr.rotation.z = -.08 * k / 5; g.add(tr); }
      const copa = new T.Group(); copa.position.set(.3, 3.1, 0); g.add(copa);
      for (let k = 0; k < 7; k++) {
        const h = conContorno(new T.Mesh(new T.SphereGeometry(.5, 10, 6), toon(k % 2 ? 0x2f9e44 : 0x47b85a, { flatShading: true })), 1.06);
        h.scale.set(2.4, .18, .55); const a = k / 7 * Math.PI * 2; h.position.set(Math.cos(a) * .9, -.25, Math.sin(a) * .9); h.rotation.set(0, -a, -.45); copa.add(h);
      }
      for (let k = 0; k < 3; k++) { const coco = conContorno(new T.Mesh(new T.SphereGeometry(.13, 8, 6), toon(0x6b4423)), 1.1); coco.position.set(Math.cos(k * 2) * .18, -.2, Math.sin(k * 2) * .18); copa.add(coco); }
      g.scale.setScalar(s); g.position.set(x, alturaArena(x, z), z); g.rotation.y = rnd(x) * 3; return g;
    };
    B.escena.add(palmera(-2.5, -2.6, .95), palmera(2.9, -1.2, 1.05), palmera(-3.6, -6.5, .85), palmera(4.2, -8, .9));
    // Sombrilla, toalla, castillo de arena, cubo, estrella de mar, conchas y rocas.
    const sombrilla = new T.Group();
    const palo = conContorno(new T.Mesh(new T.CylinderGeometry(.04, .04, 2.2, 6), toon(0xeeeeee)), 1.2); palo.position.y = 1.1; sombrilla.add(palo);
    for (let k = 0; k < 8; k++) {
      const gaj = conContorno(new T.Mesh(new T.ConeGeometry(1.3, .55, 8, 1, true, k * Math.PI / 4, Math.PI / 4), toon(k % 2 ? 0xff5a5f : 0xffffff, { side: T.DoubleSide })), 1.03);
      gaj.position.y = 2.25; sombrilla.add(gaj);
    }
    sombrilla.rotation.z = .12; sombrilla.position.set(1.7, alturaArena(1.7, .6), .6); B.escena.add(sombrilla);
    const toalla = new T.Mesh(new T.BoxGeometry(1, .03, 1.9), toon(0x38b6ff)); toalla.position.set(1.25, alturaArena(1.25, 1.7) + .03, 1.7); toalla.rotation.y = .3; B.escena.add(toalla);
    for (let k = 0; k < 3; k++) { const r = new T.Mesh(new T.BoxGeometry(1.02, .035, .22), toon(0xffffff)); r.position.set(0, 0, -.6 + k * .6); toalla.add(r); }
    const castillo = new T.Group(), arenaC = toon(0xe0b86e, { flatShading: true });
    castillo.add(conContorno(new T.Mesh(new T.CylinderGeometry(.45, .55, .5, 8), arenaC), 1.06));
    for (let k = 0; k < 4; k++) { const tq = conContorno(new T.Mesh(new T.CylinderGeometry(.14, .16, .55, 8), arenaC), 1.1); const a = k * Math.PI / 2 + .4; tq.position.set(Math.cos(a) * .4, .35, Math.sin(a) * .4); castillo.add(tq); }
    const torre = conContorno(new T.Mesh(new T.ConeGeometry(.2, .45, 8), arenaC), 1.1); torre.position.y = .5; castillo.add(torre);
    const bandera = new T.Mesh(new T.PlaneGeometry(.22, .14), new T.MeshBasicMaterial({ color: 0xff4d6d, side: T.DoubleSide })); bandera.position.set(.11, .92, 0); castillo.add(bandera);
    const asta = new T.Mesh(new T.CylinderGeometry(.012, .012, .4, 4), new T.MeshBasicMaterial({ color: 0x3a2a1a })); asta.position.y = .8; castillo.add(asta); castillo.scale.setScalar(.85);
    castillo.position.set(-1.35, alturaArena(-1.35, .9) + .2, .9); B.escena.add(castillo);
    const cubo = conContorno(new T.Mesh(new T.CylinderGeometry(.2, .15, .3, 10), toon(0xffc93c)), 1.1); cubo.position.set(-.8, alturaArena(-.8, 1.6) + .15, 1.6); B.escena.add(cubo);
    const estrella = new T.Mesh(new T.ConeGeometry(.22, .06, 5), toon(0xff8a3d)); estrella.position.set(.8, alturaArena(.8, -.9) + .03, -.9); B.escena.add(estrella);
    for (let i = 0; i < 10; i++) {
      const x = (rnd(i * 11) - .5) * 9, z = -1.5 + rnd(i * 13) * 4;
      const con = new T.Mesh(new T.SphereGeometry(.06 + rnd(i) * .04, 6, 4, 0, Math.PI * 2, 0, Math.PI / 2), toon([0xffe0e6, 0xfff4d6, 0xffd0a8][i % 3]));
      con.position.set(x, alturaArena(x, z), z); B.escena.add(con);
    }
    for (let i = 0; i < 6; i++) {
      const x = (i % 2 ? 1 : -1) * (5 + rnd(i) * 3), z = -3 - rnd(i * 5) * 4;
      const r = conContorno(new T.Mesh(new T.IcosahedronGeometry(.4 + .4 * rnd(i), 0), toon(0x6f7a88, { flatShading: true })), 1.06);
      r.position.set(x, alturaArena(x, z), z); B.escena.add(r);
    }
    B.cangrejos = [];
    for (let i = 0; i < 2; i++) {
      const cg = new T.Group();
      cg.add(conContorno(new T.Mesh(new T.SphereGeometry(.16, 10, 8), toon(0xe0483a)), 1.12));
      for (const l of [-1, 1]) { const pz = conContorno(new T.Mesh(new T.SphereGeometry(.07, 8, 6), toon(0xe0483a)), 1.15); pz.position.set(l * .2, .05, .1); cg.add(pz); }
      cg.scale.y = .7; B.escena.add(cg); B.cangrejos.push(cg);
    }
    // Ola gigante (playa_tsunami): pared de agua con la cresta enroscada y espuma arriba.
    const perfil = [[-9, 0], [-5, .25], [-2.6, .55], [-1, .82], [.6, .97], [2, 1], [2.9, .93], [2.6, .84], [1.5, .78], [.5, .62], [.1, .4], [.4, .18], [1.6, 0]];
    const NX = 60, og = [], oc = [], oi = [];
    for (let i = 0; i <= NX; i++) for (const [k3, [z, y]] of perfil.entries()) { const x = (i / NX - .5) * 130, a = 1 + .1 * Math.sin(i * .9) + .05 * Math.sin(i * 2.3); og.push(x, y * a, z * .9 + Math.sin(i * .6) * .5); c.set(k3 % 2 ? 0x1565b8 : 0x1f86d6).lerp(turq, y * y * .9); oc.push(c.r, c.g, c.b); }
    for (let i = 0; i < NX; i++) for (let k = 0; k < perfil.length - 1; k++) { const a = i * perfil.length + k, b = a + perfil.length; oi.push(a, b, a + 1, b, b + 1, a + 1); }
    const ogg = new T.BufferGeometry(); ogg.setAttribute('position', new T.Float32BufferAttribute(og, 3)); ogg.setAttribute('color', new T.Float32BufferAttribute(oc, 3)); ogg.setIndex(oi); ogg.computeVertexNormals();
    B.gigante = new T.Group(); B.gigante.add(new T.Mesh(ogg, toon(0xffffff, { vertexColors: true, side: T.DoubleSide, flatShading: true })));
    B.crestas = []; for (let k = 0; k < 90; k++) { const b = conContorno(new T.Mesh(new T.IcosahedronGeometry(.25 + .3 * rnd(k), 1), toon(0xffffff, { flatShading: true })), 1.06); b.userData.x = (k / 90 - .5) * 90; b.userData.s = rnd(k * 3); B.escena.add(b); B.crestas.push(b); }
    B.escena.add(B.gigante);
    B.solB = sol; B.frio = new T.Color(0x3a4a6a);
    B.tempanos = new T.Group(); B.escena.add(B.tempanos);
    for (let i = 0; i < 26; i++) { const m = conContorno(new T.Mesh(new T.ConeGeometry(.35 + .7 * rnd(i), .8 + 1.8 * rnd(i * 3), 5), toon(i % 2 ? 0xeaf6ff : 0xb8dcff, { flatShading: true })), 1.05), z = -6 - rnd(i * 5) * 22; m.position.set((i % 2 ? 1 : -1) * (1.2 + rnd(i * 7) * (3 - z * .45)), .3, z); m.rotation.set((rnd(i) - .5) * .5, i, (rnd(i * 2) - .5) * .5); B.tempanos.add(m); }
    B.hemi = new T.HemisphereLight(0xffffff, 0xe0c080, .45); B.escena.add(B.hemi);
    const luz = B.luz = new T.DirectionalLight(0xffffff, .75); luz.position.set(-4, 8, 6); B.escena.add(luz);
  }
  function playa(variante, local, t) {
    if (!B.escena) crearPlaya();
    // La marea sube y baja el nivel del agua; sin Luna, casi no se mueve.
    const amp = variante === 'playa_quieta' ? .2 + .8 * Math.exp(-local * .8) : 1;
    const nivel = Math.sin(t * 1.1) * .13 * amp + (variante === 'playa_sube' ? 1.15 * ease(local / 2.4) : variante === 'playa_congela' ? .12 : 0);
    const orilla = ORILLA0 + nivel / PENDIENTE;
    // playa_congela: noche sin Sol, las olas se paran y el mar se vuelve hielo desde la superficie.
    const helada = variante === 'playa_congela', fr = helada ? ease((local - .3) / 1.6) : 0;
    B.fondoDia = B.fondoDia || B.escena.background; B.fondoNoche = B.fondoNoche || cielo('#02040c', '#1c3560'); B.escena.background = helada ? B.fondoNoche : B.fondoDia;
    B.hemi.intensity = helada ? .3 : .45; B.luz.intensity = helada ? .42 : .75; B.luz.color.set(helada ? 0x9cc4ff : 0xffffff); B.solB.visible = !helada;
    B.mar.material.emissive.set(0xcfe6ff); B.mar.material.emissiveIntensity = .62 * fr; B.mar.material.color.set(0xffffff).lerp(B.frio, fr); B.mar.material.opacity = .8 + .2 * fr; B.tempanos.visible = helada;
    B.tempanos.children.forEach((m, i) => { m.scale.setScalar(Math.max(.001, ease((local - .5 - rnd(i) * .9) / .5))); });
    B.mar.position.y = nivel;
    const mv = B.mar.geometry.attributes.position, base = B.marBase;
    for (let i = 0; i < mv.count; i++) {
      const x = base[i * 3], z = base[i * 3 + 2], lejos = Math.min(1, Math.max(0, (orilla - z) / 3));
      mv.setY(i, (Math.sin(x * .6 + t * 2.2) * .06 + Math.sin(z * 1.1 + t * 3) * .05) * lejos * (1 - fr));
    }
    mv.needsUpdate = true;
    const ondula = (m, zc, fase) => {
      const p = m.geometry.attributes.position, b = B.espumaBase;
      for (let i = 0; i < p.count; i++) { const x = b[i * 3]; p.setZ(i, b[i * 3 + 2] + Math.sin(x * 1.3 + fase) * .12 + Math.sin(x * .37 + fase * .6) * .2); }
      p.needsUpdate = true; m.position.set(0, nivel + .03, zc);
    };
    ondula(B.espuma, orilla, t * 1.5); B.espuma.material.opacity = .95; B.gaviotas.forEach((g) => { g.visible = !helada; }); B.cangrejos.forEach((g) => { g.visible = !helada; });
    // Olas: nacen a ~5 m, avanzan hacia la orilla y se deshacen al llegar.
    B.olas.forEach((o, k) => {
      const f = ((t * .45 + k / 3) % 1), fuerza = variante === 'playa_quieta' ? amp : 1;
      ondula(o, orilla - 5.5 * (1 - f), t + k * 2); o.material.opacity = Math.sin(f * Math.PI) * .9 * (.4 + .6 * fuerza) * (1 - fr);
      o.scale.z = 1 + f * 1.5;
    });
    B.cangrejos.forEach((cg, i) => { const x = -2.5 + i * 4 + Math.sin(t * 2 + i) * .5, z = orilla + .9 + i * .4; cg.position.set(x, alturaArena(x, z) + .08, z); cg.rotation.y = Math.sin(t * 3 + i) * .5; });
    B.gaviotas.forEach((g, i) => { const a = t * .25 + i * 1.6; g.position.set(Math.cos(a) * (6 + i), 7 + i * .8 + Math.sin(t * 2 + i) * .3, -12 - i * 3 + Math.sin(a) * 3); g.rotation.y = -a; g.children.forEach((w, l) => { w.rotation.z = (l ? 1 : -1) * (.35 + Math.sin(t * 7 + i) * .35); }); });
    B.velero.position.x = 10 - t * .3; B.velero.rotation.z = Math.sin(t * 1.5) * .05;
    B.camara.position.set(Math.sin(t * .3) * .25, 2.7, 7.6 - local * .15);
    B.camara.lookAt(0, .7, -5);
    const gigante = variante === 'playa_tsunami'; B.gigante.visible = gigante;
    B.crestas.forEach((b) => { b.visible = gigante; });
    if (gigante) {
      const f = Math.min(local / 2.6, 1), z = -40 + 28.5 * f, h = 4.6 + .1 * f;
      B.gigante.position.set(0, -.3, z); B.gigante.scale.set(1, h, 1.5);
      B.crestas.forEach((b, i) => { b.position.set(b.userData.x, h * (.9 + .1 * Math.sin(i * .62)) + Math.sin(t * 5 + i) * .15, z + 2.4 + b.userData.s * 1.5); b.rotation.set(t + i, t, 0); });
      B.camara.position.x += Math.sin(t * 45) * .03; B.camara.lookAt(0, 1.6, -5);
    }
    return B;
  }

  // ---------------------------------------------------------------- fondo marino
  // Chimeneas volcánicas en la oscuridad, con gusanos de tubo, cangrejos y peces abisales; arriba, el techo de hielo.
  const F = {};
  function fondoMarino(variante, local, t) {
    if (!F.escena) {
      F.escena = new T.Scene(); F.escena.background = cielo('#0d3a66', '#020a18'); F.escena.fog = new T.Fog(0x04142a, 9, 34);
      F.camara = new T.PerspectiveCamera(46, 9 / 16, .1, 80);
      const g = new T.PlaneGeometry(60, 50, 50, 40); g.rotateX(-Math.PI / 2); const v = g.attributes.position;
      for (let i = 0; i < v.count; i++) v.setY(i, Math.sin(v.getX(i) * .8) * Math.cos(v.getZ(i) * .6) * .18);
      g.computeVertexNormals(); F.escena.add(new T.Mesh(g, toon(0x3a4a66, { flatShading: true })));
      const techo = new T.Mesh(new T.PlaneGeometry(60, 40, 24, 16), toon(0xcfe8ff, { flatShading: true, side: T.DoubleSide, fog: false })); techo.rotation.x = Math.PI / 2; const tv = techo.geometry.attributes.position;
      for (let i = 0; i < tv.count; i++) tv.setZ(i, (rnd(i) - .5) * 1.1); techo.geometry.computeVertexNormals(); techo.position.set(0, 9.6, -16); F.escena.add(techo);
      F.humo = []; F.gusanos = []; F.peces = [];
      [[-2.3, -3.6, 3.3], [2.5, -4.6, 4], [-.4, -9.5, 4.6], [4.6, -8, 3], [-5, -8.5, 3.6]].forEach(([x, z, h], k) => {
        for (let q = 0; q < 6; q++) { const r = .75 - q * .09, m = conContorno(new T.Mesh(new T.CylinderGeometry(r * .82, r, h / 6 + .06, 8), toon(q % 2 ? 0x5a4a4a : 0x6e5852, { flatShading: true })), 1.05); m.position.set(x + (rnd(k * 7 + q) - .5) * .16, h / 6 * (q + .5), z); m.rotation.y = q; F.escena.add(m); }
        const boca = new T.Mesh(new T.SphereGeometry(.24, 14, 10), new T.MeshBasicMaterial({ color: 0xff8a2a })); boca.position.set(x, h + .02, z); boca.scale.y = .5; F.escena.add(boca);
        const luz = new T.PointLight(0xff7a2a, 1.4, 7); luz.position.set(x, h + .5, z + .6); F.escena.add(luz);
        const hl = halo(3, 0xff7a2a, .6); hl.position.set(x, h + .2, z + .2); F.escena.add(hl);
        for (let q = 0; q < 9; q++) { const m = conContorno(new T.Mesh(new T.IcosahedronGeometry(.3, 1), toon([0x2a2630, 0x3c3540, 0x57424a][q % 3], { flatShading: true })), 1.06); F.escena.add(m); F.humo.push({ m, x, y: h, z, q }); }
        for (let q = 0; q < 9; q++) {
          const a = q / 9 * Math.PI * 2, l = .55 + .6 * rnd(k * 9 + q), tubo = new T.Group();
          const c = conContorno(new T.Mesh(new T.CylinderGeometry(.06, .07, l, 8), toon(0xf4efe2)), 1.12); c.position.y = l / 2; tubo.add(c);
          for (let w = 0; w < 5; w++) { const b = w / 5 * Math.PI * 2, p = conContorno(new T.Mesh(new T.ConeGeometry(.06, .34, 6), toon(w % 2 ? 0xff3d5a : 0xff7a8a)), 1.12); p.position.set(Math.cos(b) * .09, l + .13, Math.sin(b) * .09); p.rotation.set(Math.sin(b) * .5, 0, -Math.cos(b) * .5); tubo.add(p); }
          tubo.position.set(x + Math.cos(a) * 1.05, 0, z + Math.sin(a) * .9); F.escena.add(tubo); F.gusanos.push(tubo);
        }
      });
      for (let i = 0; i < 6; i++) {
        const p = new T.Group(), col = [0x38e1ff, 0xb07aff, 0x7dffb0][i % 3];
        const c = conContorno(new T.Mesh(new T.SphereGeometry(.2, 14, 10), toon(col, { emissive: col, emissiveIntensity: .35 })), 1.1); c.scale.set(1.6, 1, .7); p.add(c);
        const q = conContorno(new T.Mesh(new T.ConeGeometry(.16, .26, 4), toon(col)), 1.12); q.rotation.z = -Math.PI / 2; q.position.x = -.42; p.add(q);
        const o = new T.Mesh(new T.SphereGeometry(.055, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff })); o.position.set(.17, .06, .13); p.add(o); const u = new T.Mesh(new T.SphereGeometry(.028, 8, 6), new T.MeshBasicMaterial({ color: TINTA })); u.position.set(.19, .06, .18); p.add(u);
        F.escena.add(p); F.peces.push(p);
      }
      F.escena.add(new T.HemisphereLight(0x7fb8ff, 0x20304a, .75)); const d = new T.DirectionalLight(0x9cc4ff, .5); d.position.set(-3, 8, 6); F.escena.add(d);
    }
    F.humo.forEach(({ m, x, y, z, q }) => { const f = (t * .32 + q / 9) % 1; m.position.set(x + Math.sin(f * 6 + q) * .25 * f, y + f * 3, z); m.scale.setScalar(.45 + f * 1.4 * (f > .8 ? (1 - f) * 5 : 1)); m.rotation.y = t + q; });
    F.gusanos.forEach((g, i) => { g.rotation.z = Math.sin(t * 2 + i) * .12; });
    F.peces.forEach((p, i) => { const l = i % 2 ? 1 : -1; p.position.set(l * (((t * .8 + rnd(i) * 9) % 9) - 4.5), 3.4 + rnd(i * 5) * 2.6 + Math.sin(t * 2 + i) * .15, -1.5 - rnd(i * 3) * 4); p.scale.set(l, 1, 1); });
    F.camara.position.set(Math.sin(t * .4) * .2, 2, 7.4 - local * .25); F.camara.lookAt(0, 2.9, -4);
    return F;
  }

  // ---------------------------------------------------------------- túnel por el centro de la Tierra
  // Se mira hacia abajo por el hoyo: los anillos de roca pasan junto a la cámara a la velocidad de la caída.
  const U = {};
  function tunel(variante, local, t) {
    const N = 22, L = 1.5;
    if (!U.escena) {
      U.escena = new T.Scene(); U.camara = new T.PerspectiveCamera(58, 9 / 16, .1, 80); U.escena.fog = new T.Fog(0x000000, 4, 30);
      U.anillos = [];
      for (let k = 0; k < N; k++) {
        const g = new T.Group(), geo = new T.CylinderGeometry(2.7, 2.7, L * 1.02, 14, 1, true); geo.rotateX(Math.PI / 2); geo.rotateZ(rnd(k) * 6);
        const v = geo.attributes.position; for (let i = 0; i < v.count; i++) { const f = 1 + .1 * Math.sin(Math.atan2(v.getY(i), v.getX(i)) * 5 + Math.round(v.getZ(i) / L + k) * 2); v.setXY(i, v.getX(i) * f, v.getY(i) * f); }
        geo.computeVertexNormals(); const pared = new T.Mesh(geo, toon(0xffffff, { side: T.BackSide, flatShading: true })); g.add(pared); g.userData = { pared, rocas: [] };
        for (let q = 0; q < 5; q++) { const a = rnd(k * 5 + q) * Math.PI * 2, r = roca(.28 + .3 * rnd(k * 7 + q), k + q, 0xffffff, 1.1); r.position.set(Math.cos(a) * 2.55, Math.sin(a) * 2.55, (rnd(q + k) - .5) * L); g.add(r); g.userData.rocas.push(r); }
        U.escena.add(g); U.anillos.push(g);
      }
      U.fin = new T.Mesh(new T.CircleGeometry(3.6, 40), new T.MeshBasicMaterial({ color: 0, fog: false })); U.fin.position.z = -31; U.escena.add(U.fin);
      U.halo = halo(9, 0xffffff, .8); U.halo.position.z = -30; U.escena.add(U.halo);
      U.salida = new T.Group(); [[1.12, 0xffffff], [1, 0x7fd0f7]].forEach(([r, c], k) => { const m = new T.Mesh(new T.CircleGeometry(r, 40), new T.MeshBasicMaterial({ color: c, fog: false })); m.position.z = k * .02; U.salida.add(m); });
      for (let k = 0; k < 4; k++) { const b = new T.Mesh(new T.CircleGeometry(.2, 20), new T.MeshBasicMaterial({ color: 0xffffff, fog: false })); b.position.set(-.35 + k * .2, .15 + (k % 2) * .1, .05); U.salida.add(b); }
      U.salida.position.z = -28; U.escena.add(U.salida);
      // Bala que se queda atrás.
      U.bala = new T.Group(); const laton = toon(0xc08a1e), cu = conContorno(new T.Mesh(new T.CylinderGeometry(.16, .16, .5, 18), laton), 1.12), pu = conContorno(new T.Mesh(new T.ConeGeometry(.16, .34, 18), toon(0xa8502a)), 1.12); pu.position.y = .42; U.bala.add(cu, pu); U.bala.rotation.set(-.55, 0, 2.55); U.bala.scale.setScalar(1.25); U.escena.add(U.bala);
      U.hemi = new T.HemisphereLight(0xffffff, 0xcfa890, .75); U.escena.add(U.hemi); const d = new T.DirectionalLight(0xffffff, .8); d.position.set(-1, 2, 4); U.escena.add(d);
    }
    // [paredes, rocas, fondo, velocidad]
    const E = { tunel_roca: [[0x9a6b42, 0x7d5333, 0xb58452], 0x8f8076, 0x120a10, 9], tunel_rapido: [[0x8a5638, 0x6b3f2c, 0xa8663c], 0x7a6a66, 0x3a1410, 20], tunel_lava: [[0xd9481f, 0xb8351a, 0xf26a21], 0x5a2a20, 0xffb03a, 17],
      tunel_centro: [[0xffb02e, 0xf28a1f, 0xffc95a], 0xe0741f, 0xfff3b0, 1.2], tunel_cero: [[0xffb02e, 0xf28a1f, 0xffc95a], 0xe0741f, 0xfff3b0, .5], tunel_veloz: [[0xf2801f, 0xd9581f, 0xffa52e], 0x8a3a20, 0xffe08a, 34],
      tunel_frena: [[0x8a5638, 0x6b3f2c, 0xa8663c], 0x7a6a66, 0x1a0c12, 14], tunel_salida: [[0x9a6b42, 0x7d5333, 0xb58452], 0x8f8076, 0x2a1a1a, 8] }[variante];
    const frena = variante === 'tunel_frena', sale = variante === 'tunel_salida', av = frena ? 14 * (local - Math.min(local, 3.4) ** 2 / 7.4) : E[3] * local;
    U.anillos.forEach((g, k) => {
      const z = ((k * L - av) % (N * L) + N * L) % (N * L); g.position.z = 1.5 - z; g.userData.pared.material.color.set(E[0][k % 3]); g.userData.rocas.forEach((r) => { r.material.color.set(E[1]); });
    });
    U.escena.fog.color.set(E[2]); U.escena.background = new T.Color(E[2]); U.fin.material.color.set(E[2]);
    const caliente = ['tunel_lava', 'tunel_centro', 'tunel_cero', 'tunel_veloz'].includes(variante); U.halo.visible = caliente; U.halo.scale.setScalar(13 + Math.sin(t * 6));
    U.salida.visible = sale || frena; U.salida.scale.setScalar(sale ? 1.6 + 4.6 * easeIn(local / 2.2) : .7 + .25 * local);
    U.bala.visible = variante === 'tunel_rapido'; U.bala.position.set(.66, .78 + .04 * Math.sin(t * 30), -3.9 + 3.4 * easeIn((local - 1.3) / 1.6));
    const vib = E[3] > 15 ? Math.sin(t * 50) * .025 : 0; U.camara.position.set(vib, vib * .6, 0); U.camara.rotation.set(0, 0, Math.sin(t * .5) * .12 + (E[3] > 15 ? local * .12 : 0));
    return U;
  }

  function superficie(variante, local, t) {
    if (!S.escena) crearSuperficie();
    let empuje = 0;  // 0 = quieto, 1 = todo sale volando hacia la derecha
    if (variante === 'superficie_vuela') empuje = 1;
    const vacio = variante === 'superficie_vacia';
    const flota = variante === 'superficie_flota', cae = variante === 'superficie_cae', sismo = variante === 'superficie_tiembla';
    const torre = variante === 'superficie_torre', agua = variante === 'superficie_inundada';
    // Paleta: día normal, calor sin fin, hielo, noche sin Luna.
    const modo = variante === 'superficie_eclipse' && local > 1.15 ? 'noche' : variante === 'superficie_congelada' ? 'congelado' : variante === 'superficie_hoyo' || (variante === 'superficie_apagon' && local > .55) ? 'noche' : variante === 'superficie_calor' ? 'calor' : variante === 'superficie_hielo' ? 'hielo' : ['superficie_dos_lunas', 'superficie_lunas_brillo', 'superficie_noche', 'superficie_anillos_noche', 'superficie_bolidos'].includes(variante) ? 'noche' : variante === 'superficie_fuego' ? 'fuego' : variante === 'superficie_ceniza' ? 'ceniza' : 'dia';
    S.escena.background = S.cielos[modo];
    S.suelo.material.color.set(modo === 'calor' ? 0xd9b25a : modo === 'hielo' ? 0xeaf4ff : modo === 'noche' ? 0x2f5a3a : 0x7cc85a);
    S.camino.material.color.set(modo === 'hielo' ? 0xc8d6e6 : modo === 'noche' ? 0x24262e : modo === 'calor' ? 0x6a5544 : 0x50535e);
    for (const m of NOCHE) m.emissive.set(modo === 'noche' ? (m.emissiveMap ? 0xffffff : 0xffe39a) : 0x000000);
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
    S.nieve.material.color.set(0xffffff);
    if (modo === 'fuego') {
      S.suelo.material.color.set(0x9a5a34); S.camino.material.color.set(0x4a2c2a); S.escena.fog.color.set(0xe0561f); S.hemi.intensity = .55; S.sol.color.set(0xff7a3a); S.sol.intensity = 1.1;
    } else if (modo === 'ceniza') {
      S.suelo.material.color.set(0x5a5458); S.camino.material.color.set(0x2a282c); S.escena.fog.color.set(0x352e32); S.hemi.intensity = .45; S.sol.intensity = .3;
      S.nieve.visible = true; S.nieve.material.color.set(0x8a8288); const np = S.nieve.geometry.attributes.position;
      for (let i = 0; i < np.count; i++) np.setY(i, 8 - ((rnd(i + 7) * 8 + t * (.6 + rnd(i) * .5)) % 8));
      np.needsUpdate = true;
    }
    if (modo === 'congelado') {
      // Noche eterna bajo cero: todo blanco azulado, estrellas y ventisca.
      S.suelo.material.color.set(0xb4cdf0); S.camino.material.color.set(0x8fabd4); S.escena.fog.color.set(0x1c3560); S.hemi.intensity = .5; S.sol.color.set(0x9cc4ff); S.sol.intensity = .4;
      S.estrellas.visible = true; S.nieve.visible = true; const np = S.nieve.geometry.attributes.position;
      for (let i = 0; i < np.count; i++) { np.setY(i, 8 - ((rnd(i + 7) * 8 + t * (1.4 + rnd(i))) % 8)); np.setX(i, (((rnd(i) * 20 + t * 2.5) % 20) - 10)); }
      np.needsUpdate = true;
    }
    // Cielos y figuras de los videos 07 y 08.
    S.extras.forEach((o) => { o.visible = false; });
    const dinos = variante === 'superficie_dino', everest = variante === 'superficie_everest', meteoro = variante === 'superficie_meteoro';
    const lanza = variante === 'superficie_cohete', monte = variante.startsWith('superficie_montana'), pesada = variante === 'superficie_pesada';
    S.calle.forEach((o) => { o.visible = !dinos; }); S.ciudad.forEach((o) => { o.visible = !dinos && !everest && !lanza && !monte; });
    S.estrellas.material.transparent = true; S.estrellas.material.opacity = 1;
    if (meteoro) {
      S.solCielo.visible = S.meteoro.visible = true; const f = Math.min(local / 3, 1);
      S.meteoro.position.set(7.2 - f * 1.4, 12 - f * 2.4, -50); S.meteoro.scale.setScalar(.75 + f * .75); apuntar(S.bola, -.55, -1, .2);
    }
    if (variante === 'superficie_fuego' || variante === 'superficie_bolidos') {
      S.bolidos.visible = true; const lluvia = modo === 'fuego';
      S.bolidos.children.forEach((b, i) => {
        const f = (local * (.55 + .25 * rnd(i * 3)) + rnd(i * 7)) % 1, z = -9 - rnd(i * 5) * 24, an = 5 + (7 - z) * .24;
        b.visible = lluvia || i < 7; b.scale.setScalar(lluvia ? 1.1 : 1.3); b.position.set((rnd(i * 11) - .2) * an * 1.3 - f * 5, (lluvia ? 0 : 4) + (1 - f) * 15, z); apuntar(b, -.35, -1, 0);
      });
    }
    if (variante === 'superficie_anillos' || variante === 'superficie_anillos_noche' || variante === 'superficie_bolidos') {
      S.arco.visible = true; const noche = modo === 'noche'; S.arco.material.opacity = noche ? 1 : .85; S.arco.material.color.setScalar(noche ? 1.35 : 1);
      if (noche) {
        // La luz de los anillos borra las estrellas y aclara la calle.
        const f = ease(local / 1.6); S.estrellas.material.opacity = 1 - .9 * f; S.hemi.intensity = .28 + .35 * f; S.sol.intensity = .15 + .35 * f; S.sol.color.set(0xfff0d0);
      }
    }
    if (variante === 'superficie_linea') S.linea.visible = true;
    if (everest) { S.everest.visible = true; S.rocaGigante.rotation.y = local * .5; }
    if (pesada) {
      // Con el doble de gravedad los árboles crecen bajos y gruesos.
      const f = ease((local - .5) / .7), g = 1 + (f > 0 ? .12 * Math.sin(local * 16) * Math.exp(-(local - .5) * 3) : 0);
      S.arboles.visible = true; S.arboles.children.forEach((a) => a.scale.set(.95 * (1 + .5 * f), 2 * (1 - .55 * f) * g, .95 * (1 + .5 * f)));
    }
    if (monte) {
      // El Everest se hunde por su propio peso; la línea de puntos recuerda su altura de siempre.
      const f = variante.endsWith('_alta') ? 0 : variante.endsWith('_baja') ? 1 : ease((local - .4) / 1.4); S.monte.visible = true; S.fantasma.visible = f > .02;
      S.cerro.scale.set(1 + .16 * f, 1 - .5 * f + (f > 0 && f < 1 ? Math.sin(local * 40) * .006 : 0), 1);
    }
    if (lanza) {
      // Ruge, tiembla, llena todo de humo… y no se mueve del sitio.
      S.lanza.visible = true; const f = ease(local / .8); S.cohete.userData.llama.visible = local > .15;
      S.cohete.userData.llama.scale.set(1 + .15 * Math.sin(t * 37), .55 + .12 * Math.sin(t * 45), 1);
      S.cohete.position.set(.5 + Math.sin(t * 55) * .05 * f, 2.75 + Math.abs(Math.sin(t * 13)) * .12 * f, 0); S.cohete.rotation.z = Math.sin(t * 6) * .012;
      S.humo.children.forEach((m, i) => { const q = (local * (.4 + .3 * rnd(i * 5)) + rnd(i * 3)) % 1, l = i % 2 ? 1 : -1; m.visible = local > .2 + (1 - q) * .1 && local * .8 > q; m.position.set(.5 + l * (.4 + q * 4.6), 1.9 + q * .9 * rnd(i * 7), 1 + rnd(i * 11) * 1.4); m.scale.setScalar(.5 + q * 1.1); m.rotation.set(t + i, i, 0); });
    }
    if (variante === 'superficie_hoyo') { S.hoyo.visible = true; S.hoyo.userData.arco.lookAt(S.camara.position); S.hoyo.userData.disco.rotation.z = t * 1.2; S.hemi.intensity = .5; S.sol.intensity = .4; S.sol.color.set(0xffb070); }
    const pozo = variante === 'superficie_pozo', lunas = variante === 'superficie_dos_lunas' || variante === 'superficie_lunas_brillo', eclipse = variante === 'superficie_eclipse';
    if (pozo) S.pozo.visible = true;
    if (lunas) {
      // La nueva se ve el doble de ancha; con el brillo se apagan las estrellas y se aclara la calle.
      const b = variante === 'superficie_lunas_brillo', f = b ? ease(local / 1.6) : 0, g = b ? 1 : .5 + .5 * ease((local - .2) / .7); S.lunas.visible = true;
      S.l1.position.set(-6.8, 11.4, -46); S.l2.position.set(4.4, 11.6, -46); S.l2.scale.setScalar(g); S.l1.rotation.y = t * .1; S.l2.rotation.y = -t * .1; S.brillo.position.set(4.4, 11.6, -51); S.brillo.scale.setScalar(17 + 9 * f); S.brillo.material.opacity = .4 + .4 * f;
      S.estrellas.material.opacity = 1 - .95 * f; S.hemi.intensity = .34 + .36 * f; S.sol.intensity = .2 + .45 * f; S.sol.color.set(0xcfe0ff);
    }
    if (eclipse) {
      S.eclipse.visible = true; const f = ease(local / 1.4), o = f > .93; S.tapa.position.set(9 * (1 - f), 3 * (1 - f), .8); S.corona.scale.setScalar(o ? 21 + Math.sin(t * 5) : 13); S.corona.position.z = -1;
      if (o) { S.hemi.intensity = .4; S.sol.intensity = .25; S.sol.color.set(0xffd9a0); }
    }
    if (dinos) {
      S.dinos.visible = true;
      S.dinos.children.forEach((d, i) => { d.position.y = Math.abs(Math.sin(t * 3 + i * 1.3)) * .07; d.userData.cab.rotation.z = Math.sin(t * 2.2 + i) * .14 + .1; });
    }
    S.cosas.forEach((o) => o.traverse((m) => { if (m.material && m.material.color && m.material !== tintaMat) {
      m.userData.c0 = m.userData.c0 || m.material.color.clone();
      m.material.color.copy(m.userData.c0); if (modo === 'hielo' || modo === 'congelado') m.material.color.lerp(new T.Color(modo === 'hielo' ? 0xffffff : 0xbcd6ff), .55);
      if (modo === 'calor') m.material.color.lerp(new T.Color(0xc08a40), .35);
      if (modo === 'fuego') m.material.color.lerp(new T.Color(0xb0401f), .4); if (modo === 'ceniza') m.material.color.lerp(new T.Color(0x4a4448), .7);
    } }));
    S.cosas.forEach((o, i) => {
      const u = o.userData;
      o.visible = !vacio && !(dinos && (o.children.length !== 4 || o.position.z > -2)) && !((everest || lanza || monte) && u.base.z < -3);
      o.position.copy(u.base); o.rotation.set(0, u.giro, 0);
      if (empuje) {
        const tt = Math.max(0, local - .25 - u.retraso);
        o.position.x += u.vel * tt * tt * .45 + tt * 2;
        o.position.y += Math.sin(Math.min(tt * 2.2, Math.PI)) * 1.4 + tt * .8;
        o.rotation.z = -tt * (3 + i % 3); o.rotation.x = tt * (i % 2 ? 2 : -1.5);
      } else if (flota) {
        // Sin peso: cada cosa se despega a su ritmo y gira despacio.
        const tt = Math.max(0, local + .5 - u.retraso * .8), alto = .35 * tt * (.7 + rnd(i * 5));
        o.position.y += alto + Math.sin(t * 1.5 + i) * .05;
        o.rotation.z = Math.sin(i * 2.3) * .14 * tt; o.rotation.x = Math.cos(i * 1.7) * .1 * tt;
      } else if (cae) {
        // Cuelga un instante, se desploma y rebota.
        const y0 = 2 + rnd(i * 5) * 1.5, tc = local - .15 - u.retraso * .6, tg = Math.sqrt(y0 / 7);
        const y = tc < 0 ? y0 : tc < tg ? y0 - 7 * tc * tc : Math.abs(Math.sin((tc - tg) * 9)) * .5 * Math.exp(-(tc - tg) * 4);
        o.position.y += y; o.rotation.z = Math.sin(i * 2.3) * (tc < tg ? .4 : .16);
      } else if (sismo) {
        o.position.x += Math.sin(t * 38 + i * 2) * .05; o.position.y += Math.abs(Math.sin(t * 24 + i)) * .1;
        o.rotation.z = Math.sin(t * 15 + i) * .07;
      } else if (agua) {
        const flotan = o.children.length === 7;  // los autos flotan; casas y árboles no
        o.rotation.z = flotan ? Math.sin(t * 2 + i) * .12 : 0; if (flotan) o.position.y += Math.max(0, .25 + .95 * ease(local / 2.2) - .3);
      } else if (!vacio) {
        o.rotation.z = Math.sin(t * 1.3 + i) * .015;  // brisa
      }
    });
    S.autoCerca.visible = flota || cae;
    if (flota) {
      S.autoCerca.position.set(-1.05, .35 + .3 * local, 1.6); S.autoCerca.rotation.set(.25 * Math.sin(local * .8), .7 + local * .25, .2 + .12 * local);
    } else if (cae) {
      const q = Math.min(local / .7, 1), bote = local > .7 ? Math.abs(Math.sin((local - .7) * 9)) * .35 * Math.exp(-(local - .7) * 4) : 0;
      S.autoCerca.position.set(-1.05, 2.4 * (1 - q * q) + bote, 1.6); S.autoCerca.rotation.set(0, 1.1, .5 * (1 - q) + .1 * q);
    }
    S.poste.visible = vacio;
    S.grietas.visible = sismo;
    if (sismo) S.grietas.children.forEach((g, k) => { const f = Math.max(.001, ease((local - k * .12) / .5)); g.scale.set(f, 1, 1); });
    S.torre.visible = S.columna.visible = torre;
    if (torre) {
      S.cosas.forEach((o) => { if (o.position.z < -3 && Math.abs(o.position.x) < 2.5) o.visible = false; });
      const h = Math.max(.05, 12.2 * ease(local / 1.5)); S.columna.scale.y = h; S.columna.position.y = h / 2;
    }
    S.agua.visible = agua;
    if (agua) {
      const w = S.agua.geometry.attributes.position;
      for (let i = 0; i < w.count; i++) w.setY(i, Math.sin(w.getX(i) * .9 + t * 2.4) * .05 + Math.sin(w.getZ(i) * .8 + t * 3) * .06);
      w.needsUpdate = true; S.agua.position.y = .25 + .95 * ease(local / 2.2);
    }
    if (vacio) {
      // El poste aguanta un instante y sale arrancado de cuajo (cuando el sello dice NO).
      const tiron = Math.max(0, local - (S.arranque || 99));
      S.poste.rotation.z = -Math.min(tiron * 2.5, 1.4);
      S.poste.position.set(.55 + tiron * tiron * 14, Math.sin(Math.min(tiron * 3, Math.PI)) * .8, 1.2);
    }
    // Polvo que corre de izquierda a derecha.
    const pol = S.polvo.geometry.attributes.position;
    S.polvo.material.opacity = empuje || vacio ? .85 : (sismo || cae && local > .7) ? .5 : 0;
    for (let i = 0; i < pol.count; i++) {
      const x0 = (rnd(i) - .5) * 30;
      pol.setX(i, ((x0 + 15 + t * (8 + 6 * rnd(i * 3))) % 30) - 15);
    }
    pol.needsUpdate = true;
    S.polvo.visible = S.polvo.material.opacity > 0;
    S.estrellas.material.size = modo === 'noche' || modo === 'congelado' ? .6 : .35;
    // Cámara a la altura de una persona, avanzando despacio; tiembla cuando todo vuela.
    const golpeSuelo = cae && local > .65 ? Math.exp(-(local - .65) * 2.5) : 0;
    const temblor = sismo || golpeSuelo ? Math.sin(t * 53) * .06 * (sismo ? 1 : golpeSuelo * 1.6) : empuje ? Math.sin(t * 47) * .05 : vacio ? Math.sin(t * 31) * .025 : 0;
    S.camara.position.set(temblor, 1.35 + temblor, 7.2 - local * .25);
    if (lanza || monte) { S.camara.position.y = 2.2; if (lanza) S.camara.position.x += Math.sin(t * 50) * .03; S.camara.lookAt(0, 4.3, -9); }
    else if (variante === 'superficie_hoyo') S.camara.lookAt(0, 2.1, -4);
    else if (pozo) { S.camara.position.set(0, 3.1, 7.4 - local * .1); S.camara.lookAt(0, .9, -1.5); S.cosas.forEach((o) => { if (o.children.length === 7) o.visible = false; }); }
    else if (lunas || eclipse) S.camara.lookAt(0, 1.9, -4);
    else if (everest) { S.camara.position.y = 2.2; S.camara.lookAt(0, 4.1, -9); }
    else if (meteoro || variante.includes('anillos') || variante === 'superficie_linea' || variante === 'superficie_bolidos') S.camara.lookAt(0, 1.9, -4);
    else if (torre) { S.camara.position.y = 2.2; S.camara.lookAt(0, 4.3, -9); }
    else if (agua) { S.camara.position.y = 2.3; S.camara.lookAt(0, 1.6, -4); }
    else S.camara.lookAt(0, 1.25, -4);
    return S;
  }

  // ---------------------------------------------------------------- Venus y Marte (video 15)
  // Mismo truco que la superficie: un suelo, un cielo por variante y las piezas que se encienden según la escena.
  const V = {};
  function crearVecinos() {
    V.escena = new T.Scene(); V.camara = new T.PerspectiveCamera(46, 9 / 16, .1, 160); V.escena.fog = new T.Fog(0xffffff, 14, 80);
    V.cielos = { venus: cielo('#8a2f0c', '#ffc255'), horno: cielo('#6a1206', '#ff9a2e'), acido: cielo('#6b5a10', '#f0c648'), nubes: cielo('#3f8fd6', '#fff0c4'),
      marte: cielo('#a4563a', '#f3cfa4'), polvo: cielo('#6e2f1a', '#c9743c'), frio: cielo('#0a0f2a', '#5f9ad2'), cueva: cielo('#0c0506', '#2a1210') };
    const g = new T.PlaneGeometry(110, 90, 54, 44); g.rotateX(-Math.PI / 2); const v = g.attributes.position;
    for (let i = 0; i < v.count; i++) { const x = v.getX(i), z = v.getZ(i) - 26; v.setZ(i, z); v.setY(i, (.5 * Math.sin(x * .55) * Math.cos(z * .5) + .35 * rnd(i)) * Math.min(1, Math.max(0, (Math.hypot(x, z - 3) - 2.4) / 5)) - .04); }
    g.computeVertexNormals(); V.suelo = new T.Mesh(g, toon(0xffffff, { flatShading: true })); V.escena.add(V.suelo);
    const gr = () => { const o = new T.Group(); V.escena.add(o); return o; }, pz = (p, geo, col, x, y, z, b = 1.06, ex = {}) => { const m = conContorno(new T.Mesh(geo, toon(col, ex)), b); m.position.set(x, y, z); p.add(m); return m; };
    // Venus: lajas de basalto, volcanes con lava y techo de nubes amarillas.
    V.venus = gr();
    for (let i = 0; i < 26; i++) { const x = (rnd(i) - .5) * 16, z = 3 - rnd(i * 3) * 18; if (Math.abs(x) < 1.7 && z > -1) continue; const m = pz(V.venus, new T.CylinderGeometry(.7 + .5 * rnd(i * 5), .8 + .5 * rnd(i * 5), .22, 6), i % 2 ? 0x8a4a26 : 0x6e3a22, x, .12, z, 1.05, { flatShading: true }); m.rotation.y = i; m.scale.z = .7; }
    V.volcanes = [[-3.4, -17, 5.6], [6.2, -26, 8]].map(([x, z, h], k) => {
      const o = new T.Group(); o.position.set(x, 0, z); V.venus.add(o);
      pz(o, new T.CylinderGeometry(h * .17, h * .85, h, 11), 0x57281a, 0, h / 2, 0, 1.03, { flatShading: true });
      const b = new T.Mesh(new T.CylinderGeometry(h * .15, h * .15, .1, 11), new T.MeshBasicMaterial({ color: 0xffd060, fog: false })); b.position.y = h + .02; o.add(b);
      for (let q = 0; q < 4; q++) { const a = .5 + q * .75, s = new T.Shape(); for (let w = 0; w <= 10; w++) s[w ? 'lineTo' : 'moveTo'](-.16 * h * .4 + Math.sin(w * 1.3 + q) * .12, -w / 10); for (let w = 10; w >= 0; w--) s.lineTo(.16 * h * .4 + Math.sin(w * 1.3 + q) * .12 + w * .01, -w / 10);
        const m = new T.Mesh(new T.ShapeGeometry(s), new T.MeshBasicMaterial({ color: q % 2 ? 0xff7a1f : 0xffb43a, side: T.DoubleSide, fog: false })); m.scale.y = h * (q % 2 ? 1.05 : .8); const p = new T.Group(); p.rotation.y = a - Math.PI / 2 + .3; const i2 = new T.Group(); i2.position.set(0, h + .03, h * .178); i2.rotation.x = -Math.atan(.68); i2.add(m); p.add(i2); o.add(p); }
      const hl = halo(h * 2.4, 0xff7a2a, .75); hl.position.set(0, h + .4, .4); o.add(hl);
      const chorro = new T.Group(); o.add(chorro); for (let q = 0; q < 26; q++) chorro.add(new T.Mesh(new T.IcosahedronGeometry(.12 * h / 5 + .1 * rnd(q), 0), new T.MeshBasicMaterial({ color: [0xffe08a, 0xff8a2a, 0xff5a1f][q % 3], fog: false })));
      const humo = new T.Group(); o.add(humo); for (let q = 0; q < 12; q++) humo.add(conContorno(new T.Mesh(new T.IcosahedronGeometry(.8, 1), toon(q % 2 ? 0x3c2622 : 0x5a3a2c, { flatShading: true })), 1.05));
      return { h, chorro, humo };
    });
    V.techo = gr(); for (let i = 0; i < 60; i++) { const m = new T.Mesh(new T.SphereGeometry(1.5 + 1.4 * rnd(i), 14, 10), toon([0xf0c45a, 0xe0a63e, 0xf8dc8c][i % 3])); m.scale.y = .55; m.userData = { x: (rnd(i * 3) - .5) * 34, z: -6 - rnd(i * 7) * 30 }; m.position.y = 9.2 + rnd(i * 5) * 2 + rnd(i * 7) * 4; V.techo.add(m); }
    V.lava = gr(); [[-1.9, -1.2, 1.1], [2.3, .4, .9], [1.6, -3.4, 1.5], [-3.2, -4.6, 1.6]].forEach(([x, z, r], k) => { [[1.12, 0x3a1410, .1], [1, 0xff5a1f, .13], [.72, 0xffa52e, .15], [.4, 0xffec9a, .17]].forEach(([f, c, y]) => { const m = new T.Mesh(new T.CircleGeometry(r * f, 9), new T.MeshBasicMaterial({ color: c, fog: false })); m.rotation.x = -Math.PI / 2; m.rotation.z = k; m.scale.y = .6; m.position.set(x, y, z); V.lava.add(m); }); });
    // Bloque de plomo sobre una piedra: se derrite.
    V.plomo = gr(); V.plomo.position.set(1.45, 0, -5); V.plomo.scale.setScalar(1.3); pz(V.plomo, new T.CylinderGeometry(1, 1.2, 1.9, 7), 0x6e3a22, 0, .95, 0, 1.05, { flatShading: true });
    V.bloque = pz(V.plomo, new T.BoxGeometry(1.15, 1, .9), 0x6f7a8e, 0, 2.4, 0, 1.06, { emissive: 0x1a2230 }); V.charco = pz(V.plomo, new T.CylinderGeometry(1.02, 1.08, .12, 20), 0x566176, 0, 1.95, 0, 1.04, { emissive: 0x1a2230 });
    V.gotas = [0, 1, 2, 3, 4].map((k) => pz(V.plomo, new T.SphereGeometry(.085, 12, 9), 0x566176, 0, 0, 0, 1.14, { emissive: 0x1a2230 }));
    V.letras = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 200; const q = c.getContext('2d'); q.fillStyle = '#8d97a8'; q.fillRect(0, 0, 256, 200); q.font = '900 92px Montserrat, sans-serif'; q.textAlign = 'center'; q.fillStyle = '#20242e'; q.fillText('LEAD', 128, 132); const m = new T.Mesh(new T.PlaneGeometry(1.1, .92), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), fog: false })); m.position.z = .456; V.bloque.add(m); return m; })();
    // Submarino que se aplasta.
    V.sub = gr(); { const am = 0xffc62e, c = pz(V.sub, new T.CapsuleGeometry(.95, 2.3, 8, 22), am, 0, 0, 0, 1.05); c.rotation.z = Math.PI / 2; pz(V.sub, new T.CylinderGeometry(.4, .5, .8, 16), am, .1, 1.2, 0, 1.08); const pe = pz(V.sub, new T.CylinderGeometry(.06, .06, .8, 8), 0x3a3f4a, .1, 1.9, 0, 1.3); const p2 = pz(V.sub, new T.BoxGeometry(.4, .12, .12), 0x3a3f4a, .25, 2.28, 0, 1.2);
      for (const x of [-1, 0, 1]) { pz(V.sub, new T.CylinderGeometry(.34, .34, .1, 20), 0x3a3f4a, x, .1, .93, 1.1).rotation.x = Math.PI / 2; const w = new T.Mesh(new T.CircleGeometry(.25, 20), new T.MeshBasicMaterial({ color: 0x9fe4ff })); w.position.set(x, .1, 1.0); V.sub.add(w); }
      V.helice = new T.Group(); V.helice.position.set(-2.25, 0, 0); for (let k = 0; k < 4; k++) { const a = pz(V.helice, new T.BoxGeometry(.1, .75, .22), 0xd9473f, 0, 0, 0, 1.15); a.position.set(0, Math.cos(k * 1.571) * .4, Math.sin(k * 1.571) * .4); a.rotation.x = k * 1.571; } V.sub.add(V.helice); }
    V.flechas = gr(); for (let k = 0; k < 8; k++) { const f = new T.Group(), cab = conContorno(new T.Mesh(new T.ConeGeometry(.34, .5, 4), new T.MeshBasicMaterial({ color: 0xff4d3a, fog: false })), 1.18), cu = conContorno(new T.Mesh(new T.BoxGeometry(.22, .65, .22), new T.MeshBasicMaterial({ color: 0xff4d3a, fog: false })), 1.18); cab.position.y = .3; cu.position.y = -.25; f.add(cab, cu); V.flechas.add(f); }
    V.acido = gr(); for (let i = 0; i < 90; i++) { const m = new T.Mesh(new T.CapsuleGeometry(.045, .34, 3, 7), new T.MeshBasicMaterial({ color: i % 3 ? 0xd8ff3a : 0xf6ffb0, fog: false })); V.acido.add(m); }
    V.vapor = gr(); for (let i = 0; i < 26; i++) { const h = halo(1.5, 0xf6ffb0, .4); V.vapor.add(h); }
    // Sonda: esfera sobre un aro, medio derretida y echando humo.
    V.sonda = gr(); V.sonda.position.set(1.35, 0, -7.4); V.sonda.scale.setScalar(1.5); { const s = V.sondaC = new T.Group(); V.sonda.add(s);
      pz(s, new T.TorusGeometry(.95, .15, 10, 26), 0x9aa3b2, 0, .22, 0, 1.12).rotation.x = Math.PI / 2; for (let k = 0; k < 6; k++) { const a = k * 1.047, m = pz(s, new T.CylinderGeometry(.05, .05, 1, 6), 0x6b7280, Math.cos(a) * .66, .66, Math.sin(a) * .66, 1.3); m.rotation.set(Math.sin(a) * -.5, 0, Math.cos(a) * .5); }
      pz(s, new T.SphereGeometry(.68, 26, 18), 0xc9ced8, 0, 1.35, 0, 1.06); pz(s, new T.CylinderGeometry(.95, .95, .1, 26), 0xd9b05a, 0, 1.95, 0, 1.06); pz(s, new T.CylinderGeometry(.3, .34, .75, 16), 0xaab2c0, 0, 2.35, 0, 1.08); V.antena = pz(s, new T.CylinderGeometry(.03, .03, .8, 6), 0x3a3f4a, .1, 3, 0, 1.4);
      V.foco = new T.Mesh(new T.CircleGeometry(.17, 18), new T.MeshBasicMaterial({ color: 0x5dff8a })); V.foco.position.set(0, 1.4, .71); s.add(V.foco); }
    V.humoS = gr(); for (let i = 0; i < 16; i++) V.humoS.add(conContorno(new T.Mesh(new T.IcosahedronGeometry(.42, 1), toon(i % 2 ? 0x2e2a30 : 0x4a4248, { flatShading: true })), 1.06));
    // Marte: mesetas, rocas, tormenta de polvo, escarcha y rover.
    V.marte = gr();
    [[-8, -26, 5, 6.5], [7.5, -30, 6.5, 8.5], [-1.5, -40, 6, 5.5], [15, -38, 6, 6]].forEach(([x, z, r, h], k) => { pz(V.marte, new T.CylinderGeometry(r * .72, r, h, 9), 0xa8492a, x, h / 2, z, 1.02, { flatShading: true }); pz(V.marte, new T.CylinderGeometry(r * .74, r * .76, h * .13, 9), 0xd9774a, x, h * .72, z, 1.015, { flatShading: true }); });
    for (let i = 0; i < 26; i++) { const x = (rnd(i * 2) - .5) * 15, z = 3 - rnd(i * 3) * 17; if (Math.abs(x) < 1.6 && z > -2) continue; const r = roca(.16 + .42 * rnd(i * 5), i, i % 2 ? 0xa14a2c : 0x7c3a26, 1.08); r.position.set(x, .1, z); V.marte.add(r); }
    V.polvo = gr(); for (let i = 0; i < 110; i++) { const m = new T.Mesh(new T.IcosahedronGeometry(1.1 + 1.3 * rnd(i), 1), toon([0xb9622f, 0xa04f26, 0xd08347][i % 3], { flatShading: true })); m.userData = { x: (rnd(i * 3) - .5) * 26, y: rnd(i * 5) * 10, z: rnd(i * 7) * 5 }; V.polvo.add(m); }
    V.solF = gr(); { const a = halo(17, 0x8fd0ff, .85), b = new T.Mesh(new T.CircleGeometry(.9, 32), new T.MeshBasicMaterial({ color: 0xf2fbff, fog: false })); b.position.z = .2; V.solF.add(a, b); V.solF.position.set(3.4, 6.2, -52); }
    const ep = []; for (let i = 0; i < 260; i++) ep.push((rnd(i) - .5) * 70, 9 + rnd(i * 3) * 34, -60); const eg = new T.BufferGeometry(); eg.setAttribute('position', new T.Float32BufferAttribute(ep, 3)); V.estr = new T.Points(eg, new T.PointsMaterial({ color: 0xffffff, size: .32, fog: false })); V.escena.add(V.estr);
    V.hielos = gr(); for (let i = 0; i < 30; i++) { const m = pz(V.hielos, new T.ConeGeometry(.14 + .22 * rnd(i), .6 + 1.4 * rnd(i * 3), 5), i % 2 ? 0xd8f0ff : 0x9fd0f5, (i % 2 ? 1 : -1) * (1.5 + rnd(i * 7) * 4.6), .3, 1.6 - rnd(i * 5) * 9, 1.08, { flatShading: true }); m.rotation.set((rnd(i) - .5) * .5, i, (rnd(i * 2) - .5) * .5); }
    V.rover = gr(); { const o = V.rover, bl = 0xf1ede4; pz(o, new T.BoxGeometry(2.1, .5, 1.4), bl, 0, 1.25, 0, 1.05); pz(o, new T.BoxGeometry(1.7, .1, 1.5), 0x3a3f4a, 0, 1.55, 0, 1.05); pz(o, new T.CylinderGeometry(.08, .1, 1.3, 8), bl, .75, 2.15, 0, 1.2); V.cabR = new T.Group(); V.cabR.position.set(.75, 2.95, 0); o.add(V.cabR); pz(V.cabR, new T.BoxGeometry(.85, .42, .42), bl, 0, 0, 0, 1.08);
      for (const x of [-.2, .2]) { const w = new T.Mesh(new T.CircleGeometry(.15, 18), new T.MeshBasicMaterial({ color: 0x10131c })); w.position.set(x, 0, .235); const w2 = new T.Mesh(new T.CircleGeometry(.06, 12), new T.MeshBasicMaterial({ color: 0x8fe6ff })); w2.position.set(x + .04, .04, .24); V.cabR.add(w, w2); }
      pz(o, new T.CylinderGeometry(.26, .3, .7, 10), 0x5a606c, -1.35, 1.6, 0, 1.08).rotation.z = .7; V.ruedas = []; for (const x of [-1.05, 0, 1.05]) for (const z of [-.85, .85]) { const r = pz(o, new T.CylinderGeometry(.42, .42, .3, 14), 0x2a2d36, x, .42, z, 1.07); r.rotation.x = Math.PI / 2; const e2 = new T.Mesh(new T.BoxGeometry(.1, .32, .7), toon(0x8a92a0)); r.add(e2); V.ruedas.push(r); }
      for (const z of [-.78, .78]) pz(o, new T.BoxGeometry(2.2, .1, .08), 0x8a92a0, 0, .85, z, 1.2); }
    // Cueva marciana: boca de roca, casita con luz y plantas.
    V.cueva = gr(); for (let i = 0; i < 40; i++) { const a = -.25 + i / 39 * (Math.PI + .5), r = 5.1 + .8 * rnd(i), m = roca(1.25 + .7 * rnd(i * 3), i, i % 2 ? 0x8a3e26 : 0x6e2f20, 1.05); m.position.set(Math.cos(a) * r * .74, Math.sin(a) * r * 1.35 + .2, -2.2 - (i % 3) * 1.3); V.cueva.add(m); }
    { const dm = pz(V.cueva, new T.SphereGeometry(2.3, 26, 14, 0, Math.PI * 2, 0, Math.PI / 2), 0xe8edf4, 0, 0, -7.5, 1.03); const pu = new T.Mesh(new T.CircleGeometry(.62, 24), new T.MeshBasicMaterial({ color: 0xffdf8a, fog: false })); pu.position.set(0, .75, -5.15); V.cueva.add(pu); for (const x of [-1.25, 1.25]) { const w = new T.Mesh(new T.CircleGeometry(.32, 20), new T.MeshBasicMaterial({ color: 0xffe9b0, fog: false })); w.position.set(x, 1.3, -5.5); V.cueva.add(w); }
      const hl = halo(11, 0xffb45a, .6); hl.position.set(0, 1.8, -8); V.cueva.add(hl); for (let i = 0; i < 9; i++) { const p = arbol(i); p.scale.setScalar(.85); p.position.set((i - 4) * .95 + (i < 4 ? -.6 : .6), 0, -4.4 + (i % 2) * .5); if (Math.abs(p.position.x) > .7) V.cueva.add(p); } }
    // Cielo de Venus: mar de nubes, dirigibles y la cubierta donde se para el personaje.
    V.marNubes = gr(); for (let i = 0; i < 190; i++) { const z = 3 - rnd(i * 7) * 52, m = new T.Mesh(new T.SphereGeometry(1.3 + 1.5 * rnd(i), 14, 10), toon([0xfff3cf, 0xffe2a0, 0xf7cd7c][i % 3])); m.scale.y = .6; m.userData = { x: (rnd(i * 3) - .5) * (18 + (3 - z) * 1.1), z }; m.position.y = -2.3 + rnd(i * 5) * .7 + Math.max(0, -z - 20) * .03; V.marNubes.add(m); }
    V.cubierta = gr(); pz(V.cubierta, new T.BoxGeometry(5.4, .3, 3.6), 0xdfe5ee, 0, -.17, 1.2, 1.02); for (let k = 0; k < 9; k++) pz(V.cubierta, new T.CylinderGeometry(.035, .035, 1, 6), 0x38e1ff, -2.4 + k * .6, .5, -.5, 1.4); pz(V.cubierta, new T.BoxGeometry(5.2, .08, .08), 0xffffff, 0, 1, -.5, 1.3);
    const dirigible = (col) => { const o = new T.Group(); const b = pz(o, new T.SphereGeometry(1, 30, 20), col, 0, 0, 0, 1.03); b.scale.set(3, 1.15, 1.15); for (let k = 0; k < 3; k++) { const f = conContorno(new T.Mesh(new T.TorusGeometry([.97, 1.12, .97][k], .05, 8, 40), toon(0xffffff)), 1.02); f.rotation.y = Math.PI / 2; f.position.x = (k - 1) * 1.25; f.scale.setScalar(1.03); o.add(f); }
      pz(o, new T.BoxGeometry(2.1, .5, .75), 0xeef4fa, .1, -1.42, 0, 1.06); for (let k = 0; k < 5; k++) { const w = new T.Mesh(new T.PlaneGeometry(.26, .24), new T.MeshBasicMaterial({ color: 0x1d5f8a })); w.position.set(-.7 + k * .4, -1.4, .4); o.add(w); } for (const s of [-1, 1]) { const a = pz(o, new T.BoxGeometry(.9, .85, .08), 0xe2453c, -2.6, s * .75, 0, 1.08); a.rotation.z = s * -.35; } return o; };
    V.naves = gr(); [[0xf6b23c, 1.5, 5.0, -10, 1], [0x5fc4e8, -4.6, 7.4, -22, 1.1], [0xf08a6a, 6.5, 4.6, -27, 1.05], [0xb79af0, -6.5, 3.7, -34, 1.1]].forEach(([c, x, y, z, s], k) => { const o = dirigible(c); o.scale.setScalar(s); o.userData = { x, y, z, k }; V.naves.add(o); });
    V.domos = gr(); [[-3.9, 2.2, -16, 1.5], [4.8, 6.5, -30, 1.9]].forEach(([x, y, z, s]) => { const o = new T.Group(); o.position.set(x, y, z); o.scale.setScalar(s); o.userData = { y }; pz(o, new T.CylinderGeometry(1.7, 1, .5, 20), 0xdfe5ee, 0, 0, 0, 1.04); pz(o, new T.SphereGeometry(1.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), 0x9fe4ff, 0, .25, 0, 1.03, { transparent: true, opacity: .5 }); for (let k = 0; k < 7; k++) { const e = pz(o, new T.BoxGeometry(.32, .5 + .8 * rnd(k), .32), [0xffffff, 0xffd66b, 0x9fd8ef][k % 3], -.9 + k * .3, .6, (k % 2 - .5) * .5, 1.08); } V.domos.add(o); });
    V.solV = gr(); { const a = halo(30, 0xfff2b0, .95), b = new T.Mesh(new T.CircleGeometry(2.4, 40), new T.MeshBasicMaterial({ color: 0xfffbe6, fog: false })); b.position.z = .2; V.solV.add(a, b); V.solV.position.set(-8, 17, -70); }
    V.hemi = new T.HemisphereLight(0xffffff, 0xc08050, .7); V.sol = new T.DirectionalLight(0xffffff, .9); V.sol.position.set(-4, 8, 6); V.escena.add(V.hemi, V.sol);
    V.grupos = [V.venus, V.techo, V.lava, V.plomo, V.sub, V.flechas, V.acido, V.vapor, V.sonda, V.humoS, V.marte, V.polvo, V.solF, V.estr, V.hielos, V.rover, V.cueva, V.marNubes, V.cubierta, V.naves, V.domos, V.solV];
  }
  function vecinos(variante, local, t) {
    if (!V.escena) crearVecinos();
    const ven = variante.startsWith('venus'), que = variante.split('_')[1] || '', alto = que === 'nubes' || que === 'ciudad' || que === 'sube';
    V.grupos.forEach((o) => { o.visible = false; });
    const tono = alto ? 'nubes' : ven ? (que === 'acido' ? 'acido' : que === 'horno' || que === 'aplasta' ? 'horno' : 'venus') : que === 'polvo' ? 'polvo' : que === 'frio' || que === 'ojos' ? 'frio' : que === 'cueva' ? 'cueva' : 'marte';
    const C = { nubes: [0xffffff, 0xfff0c4, 0xffffff, .85, .85], venus: [0x9a5228, 0xf0a040, 0xffc070, .62, .95], horno: [0x8a3a1c, 0xff7a24, 0xff9a50, .6, 1.05], acido: [0x7d6a2a, 0xd8b440, 0xfff0a0, .62, .8], marte: [0xc8623a, 0xeeb88a, 0xfff0dc, .72, .95], polvo: [0xa04f2a, 0xb9622f, 0xffb070, .6, .6], frio: [0x5a5f96, 0x3f6aa8, 0xa8d4ff, .55, .6], cueva: [0x7a3826, 0x2a1210, 0xffc080, .55, .6] }[tono];
    V.escena.background = V.cielos[tono]; V.suelo.material.color.set(C[0]); V.escena.fog.color.set(C[1]); V.sol.color.set(C[2]); V.hemi.intensity = C[3]; V.sol.intensity = C[4]; V.suelo.visible = !alto;
    V.escena.fog.near = ven && !alto ? 9 : 16; V.escena.fog.far = ven && !alto ? 62 : 100;
    let tiembla = 0, cy = 1.9, cz = 7.2, my = 2.9, mz = -7;
    if (ven && !alto) {
      V.venus.visible = V.techo.visible = true; V.lava.visible = que !== 'sonda';
      V.techo.children.forEach((m, i) => { m.position.x = ((m.userData.x + t * .9 + 17) % 34 + 34) % 34 - 17; m.position.z = m.userData.z; });
      V.volcanes.forEach(({ h, chorro, humo }, k) => {
        chorro.children.forEach((m, i) => { const q = (t * .7 + rnd(i * 3 + k)) % 1, a = i * 2.4, r = h * .55 * rnd(i * 7) * q; m.position.set(Math.cos(a) * r, h + h * (1.5 * q * (.5 + rnd(i)) - 1.5 * q * q), Math.sin(a) * r); m.scale.setScalar(1.3 - q); });
        humo.children.forEach((m, i) => { const q = (t * .22 + i / 12) % 1; m.position.set(Math.sin(i * 2 + q * 3) * .7 + q * 2.4, h + .4 + q * h * .85, -.6); m.scale.setScalar(h / 6 * (.6 + 1.5 * q)); });
      });
      tiembla = que === '' || que === 'aplasta' ? .03 : .01;
    }
    if (que === 'aplasta') {
      // El aire empuja desde todos lados: flechas rojas alrededor del personaje.
      V.flechas.visible = true; V.flechas.children.forEach((f, k) => { const a = k / 8 * Math.PI * 2 + .39, r = 1.05 + .16 * Math.abs(Math.sin(t * 7)); f.scale.setScalar(.62); f.position.set(Math.cos(a) * r, 1.55 + Math.sin(a) * r * 1.25, 1); f.rotation.z = a + Math.PI / 2; });
    }
    if (que === 'horno') {
      // El bloque de plomo se hunde, chorrea y acaba en charco.
      const f = ease((local - 2.1) / 1.7); V.plomo.visible = true; V.bloque.scale.set(1 + .55 * f, Math.max(.05, 1 - .93 * f), 1 + .45 * f); V.bloque.position.y = 1.92 + .5 * Math.max(.05, 1 - .93 * f); V.charco.scale.set(.25 + .85 * f, 1, .25 + .85 * f); V.charco.visible = f > .05;
      V.gotas.forEach((g, k) => { const q = (t * .75 + k / 5) % 1, a = .3 + k * .62; g.visible = f > .2; g.position.set(Math.cos(a) * 1.12, 1.9 - 1.8 * q * q, Math.sin(a) * 1.12); g.scale.y = 1.2 + q; });
    }
    if (que === 'presion') {
      // El submarino baja y, de golpe, se arruga como una lata.
      const f = ease((local - 1.35) / .22), v = Math.sin(local * 45) * .05 * Math.exp(-Math.max(0, local - 1.4) * 4); V.sub.visible = V.flechas.visible = true; tiembla = local > 1.3 && local < 2 ? .06 : .01;
      V.sub.position.set(.15, 3.75 - .25 * local, -3.6); V.sub.rotation.set(0, -.25, .06 * Math.sin(t * 2) - .22 * f); V.sub.scale.set(1 - .3 * f + v, 1 - .52 * f - v, 1 - .3 * f); V.helice.rotation.x = t * 12 * (1 - f);
      V.flechas.children.forEach((q, k) => { const a = k / 8 * Math.PI * 2 + .39, r = 1.75 - .5 * f + .16 * Math.sin(t * 9); q.scale.setScalar(.85); q.position.set(.15 + Math.cos(a) * r * 1.2, V.sub.position.y + .2 + Math.sin(a) * r, -1.8); q.rotation.z = a + Math.PI / 2; });
    }
    if (que === 'acido') {
      // Lluvia ácida que se evapora antes de tocar el suelo.
      V.acido.visible = V.vapor.visible = true; V.techo.children.forEach((m) => { m.position.y -= 0; });
      V.acido.children.forEach((m, i) => { const q = (t * (.55 + .3 * rnd(i)) + rnd(i * 3)) % 1, z = 1.5 - rnd(i * 7) * 13; m.position.set((rnd(i * 5) - .5) * (5 + (4 - z) * .8), 9.5 - 5.9 * q, z); m.scale.setScalar(1.25 * (q > .8 ? Math.max(.01, (1 - q) * 5) : 1)); });
      V.vapor.children.forEach((m, i) => { const q = (t * .5 + rnd(i)) % 1; m.position.set((rnd(i * 5) - .5) * 9, 3.3 + q * .9, -1 - rnd(i * 7) * 7); m.material.opacity = .4 * Math.sin(q * Math.PI); m.scale.setScalar(1.2 + q); });
    }
    if (que === 'sonda') {
      const f = ease((local - 1.6) / .9); V.sonda.visible = V.humoS.visible = true; V.sondaC.rotation.z = -.2 * f + (f < 1 ? Math.sin(t * 40) * .01 : 0); V.sondaC.scale.set(1 + .12 * f, 1 - .3 * f, 1); V.antena.rotation.z = -1.5 * f; V.foco.material.color.set(f > .3 ? (Math.sin(t * 18) > 0 && f < 1 ? 0xff4d3a : 0x2a1010) : 0x5dff8a);
      V.humoS.children.forEach((m, i) => { const q = (t * .4 + i / 16) % 1; m.visible = local > 1.1; m.position.set(1.2 + Math.sin(i * 2 + q * 4) * .5 + q * .8, 3.6 + q * 3.4, -7.8); m.scale.setScalar(.5 + 1.6 * q); }); my = 2.7;
    }
    if (!ven) {
      V.marte.visible = true;
      if (que === 'polvo') {
        const f = ease(local / 2.2); V.polvo.visible = true; tiembla = .03; V.polvo.children.forEach((m, i) => { const u = m.userData; m.position.set(u.x + Math.sin(t * 2 + i) * .7, u.y * (.75 + .25 * f) + Math.sin(t * 3 + i) * .3, -34 + 27 * f + u.z); m.rotation.set(t * 1.5 + i, t * 2, 0); });
      }
      if (que === 'frio' || que === 'ojos') { V.solF.visible = V.estr.visible = V.hielos.visible = true; V.hielos.children.forEach((m, i) => { m.scale.setScalar(Math.max(.001, ease((local - rnd(i) * .6 + (que === 'ojos' ? 9 : 0)) / .5))); }); }
      if (que === 'rover') { V.rover.visible = true; V.rover.scale.setScalar(1.45); const x = -4.4 + 5 * ease(local / 3); V.rover.position.set(x, .05 + .04 * Math.abs(Math.sin(t * 9)), -7.6); V.rover.rotation.set(0, -.3, Math.sin(t * 7) * .02); V.ruedas.forEach((r) => { r.rotation.y = -x * 2.4; }); V.cabR.rotation.y = Math.sin(t * 2) * .5; }
      if (que === 'cueva') { V.cueva.visible = true; V.marte.visible = false; }
    }
    if (alto) {
      const f = que === 'sube' ? ease(local / 1.5) : 1; V.marNubes.visible = V.solV.visible = V.naves.visible = true; V.cubierta.visible = que !== 'sube'; V.domos.visible = que === 'ciudad';
      V.marNubes.children.forEach((m, i) => { const u = m.userData, an = 26; m.position.x = (((u.x + t * .8 + an) % (2 * an)) + 2 * an) % (2 * an) - an; m.position.z = u.z; });
      V.marNubes.position.y = que === 'sube' ? 9 - 9.5 * f : -.5; if (que === 'sube') V.marNubes.scale.y = 1 + 2 * (1 - f); else V.marNubes.scale.y = 1;
      V.naves.children.forEach((o) => { const u = o.userData; o.position.set(u.x + Math.sin(t * .35 + u.k * 2) * 1.1, u.y + Math.sin(t * .9 + u.k) * .22, u.z); o.rotation.set(0, -.3 + .1 * Math.sin(t * .5 + u.k), Math.sin(t * .8 + u.k) * .03); });
      V.domos.children.forEach((o, k) => { o.position.y = o.userData.y + Math.sin(t * .8 + k * 2) * .2; });
      cy = 2; my = 3;
    }
    const s = Math.sin(t * 51) * tiembla; V.camara.position.set(s, cy + s * .7, cz - local * .18); V.camara.lookAt(0, my, mz);
    return V;
  }

  // ---------------------------------------------------------------- Sahara y Antártida (video 17)
  // sahara (dunas, sol enorme y avión estrellado), _sol, _termo, _huevo, _espejismo, _huesos (buitres), _noche (cae la noche), _luna (ya de noche),
  // _agua (corte del suelo: el agua fósil muy abajo); antartida, _viento, _hielo (acantilado), _cueva, _dentro, _noche (aurora), _desierto;
  // duelo_polos y duelo_rescate parten la pantalla: arena a la izquierda y hielo a la derecha.
  const A = {};
  function crearPolos() {
    A.escena = new T.Scene(); A.camara = new T.PerspectiveCamera(46, 9 / 16, .1, 200); A.escena.fog = new T.Fog(0xffffff, 20, 95);
    A.cielos = { dia: cielo('#e2701c', '#ffeaa6'), noche: cielo('#0a0f36', '#7a4a78'), frio: cielo('#3f7fb8', '#eaf7ff'), ventisca: cielo('#6d8cab', '#dbe7f1'), polar: cielo('#02040f', '#14405a'), dentro: cielo('#12325a', '#3f7fb0') };
    const gr = () => { const o = new T.Group(); A.escena.add(o); return o; }, pz = (p, geo, col, x, y, z, b = 1.05, ex = {}) => { const m = conContorno(new T.Mesh(geo, toon(col, ex)), b); m.position.set(x, y, z); p.add(m); return m; };
    const luzPlana = (col, ex = {}) => new T.MeshBasicMaterial(Object.assign({ color: col, fog: false }, ex));
    const terreno = (alto) => { const q = new T.PlaneGeometry(130, 100, 120, 90); q.rotateX(-Math.PI / 2); const v = q.attributes.position; for (let i = 0; i < v.count; i++) { const x = v.getX(i), z = v.getZ(i) - 38; v.setZ(i, z); v.setY(i, alto(x, z) - .04); } q.computeVertexNormals(); return q; };
    const lejos = (x, z) => Math.min(1, Math.max(0, (Math.hypot(x * .8, z - 4) - 5) / 26));
    A.dunas = new T.Mesh(terreno((x, z) => { const a = Math.abs(Math.sin(x * .13 + z * .09 + .8 * Math.sin(z * .12))), b = Math.abs(Math.sin(x * .31 - z * .2 + 1.3)); return lejos(x, z) * (8.2 * (1 - a) + 1.7 * (1 - b)) ; }), toon(0xf2ae4e)); A.escena.add(A.dunas);
    A.nieve = new T.Mesh(terreno((x, z) => lejos(x, z) * (1.6 * Math.sin(x * .2 + z * .13) + 1.2 * Math.abs(Math.sin(x * .43 - z * .3)) + 1.1)), toon(0xe6f3ff, { flatShading: true })); A.escena.add(A.nieve);
    // --- arena
    A.sol = gr(); { const a = halo(30, 0xfff0a0, .95), b = new T.Mesh(new T.CircleGeometry(5.2, 48), luzPlana(0xfffbe0)); b.position.z = .3; A.sol.add(a, b); A.sol.position.set(4.5, 21, -70); }
    A.arena = gr(); for (let i = 0; i < 18; i++) { const x = (rnd(i * 2 + 1) - .5) * 15, z = 2 - rnd(i * 3 + 2) * 15; if (Math.abs(x) < 1.8 && z > -3) continue; const r = roca(.18 + .5 * rnd(i * 5), i, i % 2 ? 0xb8763a : 0x9a5c2e, 1.07); r.position.set(x, .1, z); A.arena.add(r); }
    const humear = (n) => { const o = gr(); for (let i = 0; i < n; i++) o.add(conContorno(new T.Mesh(new T.IcosahedronGeometry(.75, 1), toon(i % 2 ? 0x2e2a30 : 0x514a52, { flatShading: true })), 1.05)); return o; };
    A.humo = humear(16); A.humo2 = humear(16);
    // Avión partido: el morro clavado en la duna, la cola en el hielo.
    A.morro = gr(); { const o = A.morro; const f = pz(o, new T.CylinderGeometry(1.25, 1.25, 4.6, 22), 0xf2f4f7, 0, 0, 0, 1.03); pz(o, new T.SphereGeometry(1.25, 22, 14), 0xf2f4f7, 0, -2.3, 0, 1.03).scale.y = 1.15; const fr = new T.Mesh(new T.CylinderGeometry(1.27, 1.27, .42, 22), toon(0xe2453c)); fr.position.y = .9; o.add(fr);
      for (let k = 0; k < 3; k++) { const w = new T.Mesh(new T.CircleGeometry(.23, 18), luzPlana(0x1d3f5f)); w.position.set(0, 1.75 - k * .85 - (k > 0 ? .35 : 0), 1.29); o.add(w); } for (let k = 0; k < 9; k++) { const p = pz(o, new T.ConeGeometry(.3, .8, 3), 0xc7ccd4, Math.cos(k * .7) * 1.08, 2.5, Math.sin(k * .7) * 1.08, 1.08); p.rotation.y = k; }
      const al = pz(o, new T.BoxGeometry(5.4, 1.4, .16), 0xaeb8c6, 0, -.6, -.2, 1.03); al.rotation.z = .08; o.rotation.set(.12, -.35, .95); o.position.set(-1.6, 1.5, -9); }
    A.cola = gr(); { const o = A.cola; pz(o, new T.CylinderGeometry(1.25, .45, 5, 22), 0xf2f4f7, 0, 0, 0, 1.03); const fr = new T.Mesh(new T.CylinderGeometry(1.0, .92, .4, 22), toon(0xe2453c)); fr.position.y = .2; o.add(fr); const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(2.3, .2); s.lineTo(2.5, 1.2); s.lineTo(0, 2.1); s.closePath();
      const al = (ry, k) => { const m = pz(o, new T.ExtrudeGeometry(s, { depth: .14, bevelEnabled: false }), 0xe2453c, 0, -2.3, 0, 1.02); m.rotation.y = ry; m.scale.setScalar(k); }; al(0, 1.05); al(Math.PI * .62, .8); al(-Math.PI * .62, .8); o.rotation.set(.1, .5, Math.PI + .55); o.position.set(1.2, 2.0, -9); }
    // Termómetro gigante.
    A.termo = gr(); { const o = A.termo; pz(o, new T.CapsuleGeometry(.42, 3.4, 8, 20), 0xffffff, 0, 2.9, 0, 1.06); pz(o, new T.SphereGeometry(.72, 24, 16), 0xe2281c, 0, .8, .06, 1.06); A.rojo = new T.Mesh(new T.CylinderGeometry(.2, .2, 1, 14), luzPlana(0xe2281c)); o.add(A.rojo); for (let k = 0; k < 7; k++) { const l = new T.Mesh(new T.BoxGeometry(k % 2 ? .2 : .32, .05, .02), luzPlana(0x20242e)); l.position.set(.26, 1.75 + k * .45, .43); o.add(l); } o.position.set(1.6, 1.3, -5.4); o.scale.setScalar(.85); o.rotation.z = -.07; }
    // Huevo friéndose en una piedra.
    A.huevo = gr(); { const o = A.huevo; o.position.set(1.35, 0, -4.2); pz(o, new T.CylinderGeometry(1.15, 1.45, 2.6, 8), 0xa8642f, 0, 1.3, 0, 1.04, { flatShading: true }); A.plato = new T.Group(); A.plato.position.set(0, 2.95, .1); A.plato.rotation.x = .75; o.add(A.plato); pz(A.plato, new T.CylinderGeometry(1.35, 1.25, .3, 9), 0x7a4522, 0, 0, 0, 1.05, { flatShading: true });
      const s = new T.Shape(); for (let k = 0; k <= 40; k++) { const a = k / 40 * 6.2832, r = .88 + .1 * Math.sin(a * 5) + .07 * Math.sin(a * 3 + 1); s[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } A.clara = new T.Mesh(new T.ShapeGeometry(s), luzPlana(0xffffff)); A.clara.rotation.x = -Math.PI / 2; A.clara.position.y = .18; A.plato.add(A.clara); A.yema = pz(A.plato, new T.SphereGeometry(.36, 22, 12, 0, 6.2832, 0, Math.PI / 2), 0xffb400, 0, .18, 0, 1.08); A.vapor = new T.Group(); A.vapor.position.set(0, 3.2, .4); for (let k = 0; k < 10; k++) A.vapor.add(halo(1, 0xffffff, .5)); o.add(A.vapor); }
    // Espejismo: laguna con palmeras.
    const palma = (h) => { const o = new T.Group(); let x = 0; for (let k = 0; k < 7; k++) { x += .05 * k * .5; const m = pz(o, new T.CylinderGeometry(.13, .17, h / 6, 8), k % 2 ? 0x8a5a30 : 0x9e6a3a, x, h / 12 + k * h / 7, 0, 1.08); m.rotation.z = -.05 * k; } for (let k = 0; k < 9; k++) { const p = new T.Group(); p.position.set(x + .05, h * 1.02, 0); p.rotation.y = k * .698; const l = pz(p, new T.ConeGeometry(.24, 1.9, 4), k % 2 ? 0x2f9a44 : 0x44b555, .82, -.12, 0, 1.06); l.rotation.z = -1.95; l.scale.z = .35; o.add(p); } return o; };
    A.oasis = gr(); { const ag = new T.Mesh(new T.CircleGeometry(4.2, 40), luzPlana(0x2fb6e8)); ag.rotation.x = -Math.PI / 2; ag.scale.y = .5; ag.position.y = .5; const ag2 = new T.Mesh(new T.CircleGeometry(3.3, 40), luzPlana(0x8fe6ff)); ag2.rotation.x = -Math.PI / 2; ag2.scale.y = .32; ag2.position.y = .56; A.oasis.add(ag, ag2); [[-2.7, 0, 4.4], [2.4, -.6, 5.2], [3.7, .6, 3.6], [-1.1, -1.8, 5.8]].forEach(([x, z, h]) => { const p = palma(h); p.position.set(x, .3, z); A.oasis.add(p); }); A.oasis.position.set(0, .1, -11); }
    // Costillas y calavera; buitres en círculo.
    A.huesos = gr(); { const hu = 0xf6ecd6; for (let k = 0; k < 6; k++) { const m = pz(A.huesos, new T.TorusGeometry(1.05 - Math.abs(k - 2.2) * .12, .09, 8, 22, Math.PI * 1.05), hu, k * .52, .1, 0, 1.0); m.rotation.y = Math.PI / 2; const m2 = new T.Mesh(new T.TorusGeometry(1.05 - Math.abs(k - 2.2) * .12, .13, 8, 22, Math.PI * 1.05), tintaMat); m.add(m2); } const e = pz(A.huesos, new T.CapsuleGeometry(.12, 3.4, 5, 10), hu, 1.3, 1.1, 0, 1.12); e.rotation.z = Math.PI / 2; const c = pz(A.huesos, new T.SphereGeometry(.42, 18, 12), hu, -1.0, .75, .1, 1.08); c.scale.x = 1.3; const h = pz(A.huesos, new T.CapsuleGeometry(.2, .55, 5, 10), hu, -1.6, .52, .12, 1.1); h.rotation.z = 1.2; const oj = new T.Mesh(new T.CircleGeometry(.13, 14), luzPlana(0x2a1408)); oj.position.set(-1.05, .85, .56); A.huesos.add(oj); A.huesos.position.set(-1.1, 0, -5.6); A.huesos.scale.setScalar(1.35); A.huesos.rotation.y = -.25; }
    A.buitres = gr(); for (let i = 0; i < 6; i++) { const o = new T.Group(); const c = pz(o, new T.SphereGeometry(.34, 14, 10), 0x2c1c18, 0, 0, 0, 1.08); c.scale.set(1, .8, 1.7); pz(o, new T.SphereGeometry(.16, 12, 8), 0xe8a08a, 0, .12, .72, 1.12); o.userData.alas = [-1, 1].map((l) => { const a = new T.Group(); const m = pz(a, new T.BoxGeometry(1.5, .07, .6), 0x3a2620, l * .85, 0, 0, 1.08); m.rotation.y = l * .15; o.add(a); return a; }); A.buitres.add(o); }
    // Corte del suelo.
    A.corte = gr(); { let y = 0; [[1.2, 0xf2ae4e], [1.7, 0xd98a3a], [1.5, 0xb8662c], [1.9, 0x96502a], [1.6, 0x7a4230]].forEach(([h, c], k) => { const s = new T.Shape(); s.moveTo(-14, 0); for (let i = 0; i <= 28; i++) s.lineTo(-14 + i, h + .16 * Math.sin(i * .8 + k * 2)); s.lineTo(14, -2.4); s.lineTo(-14, -2.4); s.closePath(); y -= h; const m = new T.Mesh(new T.ShapeGeometry(s), luzPlana(c)); m.position.set(0, y, 3 - k * .02 + k * .05); A.corte.add(m); for (let i = 0; i < 9; i++) { const r = new T.Mesh(new T.CircleGeometry(.08 + .16 * rnd(i + k * 9), 7), luzPlana(k % 2 ? 0x5e2f1c : 0xffd28a, { transparent: true, opacity: .45 })); r.position.set((rnd(i * 3 + k) - .5) * 9, y + h * (.2 + .6 * rnd(i * 5 + k)), 3.3 + k * .05); A.corte.add(r); } });
      A.agua = new T.Mesh(new T.PlaneGeometry(28, 3.0, 60, 1), luzPlana(0x1f9fe0)); A.agua.position.set(0, y - 1.35, 3.35); A.corte.add(A.agua); A.brillos = []; for (let k = 0; k < 16; k++) { const b = new T.Mesh(new T.CapsuleGeometry(.05, .7 + rnd(k), 3, 6), luzPlana(0xb8f0ff)); b.rotation.z = Math.PI / 2; b.userData = { x: (rnd(k * 3) - .5) * 10, y: y - .7 - 1.9 * rnd(k * 5) }; b.position.z = 3.4; A.corte.add(b); A.brillos.push(b); } const fo = new T.Mesh(new T.PlaneGeometry(28, 5), luzPlana(0x3a221c)); fo.position.set(0, y - 5.2, 3.36); A.corte.add(fo); A.fondoAgua = y;
      A.cuerda = new T.Group(); const cu = new T.Mesh(new T.BoxGeometry(.07, 2.6, .05), luzPlana(0xfff0c8)); cu.position.y = -1.3; const cb = pz(A.cuerda, new T.CylinderGeometry(.3, .22, .45, 14), 0x9aa3b2, 0, -2.8, 0, 1.12); A.cuerda.add(cu); A.cuerda.position.set(1.15, .1, 3.6); A.corte.add(A.cuerda); }
    // --- hielo
    A.hielo = gr(); [[-9, -34, 5, 12], [6, -40, 7, 16], [15, -32, 5, 10], [-2, -48, 7, 13], [-18, -42, 6, 13]].forEach(([x, z, r, h], k) => { const m = pz(A.hielo, new T.ConeGeometry(r, h, 6), 0xcfe6f8, x, h / 2 - .5, z, 1.02, { flatShading: true }); m.rotation.y = k; const m2 = pz(A.hielo, new T.ConeGeometry(r * .7, h * .6, 5), 0x8fbfe6, x + r * .8, h * .28, z + 2, 1.02, { flatShading: true }); m2.rotation.y = k * 2; });
    for (let i = 0; i < 26; i++) { const x = (i % 2 ? 1 : -1) * (1.9 + rnd(i * 7) * 5), m = pz(A.hielo, new T.ConeGeometry(.2 + .3 * rnd(i), .8 + 1.9 * rnd(i * 3), 5), i % 3 ? 0xd4ecff : 0x8cc6f2, x, .35, 1 - rnd(i * 5) * 11, 1.07, { flatShading: true }); m.rotation.set((rnd(i) - .5) * .5, i, (rnd(i * 2) - .5) * .5); }
    A.solF = gr(); A.solF.add(halo(16, 0xffffff, .8), new T.Mesh(new T.CircleGeometry(1.3, 32), luzPlana(0xffffff))); A.solF.position.set(-5, 11, -60);
    A.muro = gr(); for (let i = 0; i < 15; i++) { const h = 6.6 + 1.6 * rnd(i), m = pz(A.muro, new T.BoxGeometry(1.7, h, 2.4), [0x7cc0ee, 0x9ad4f6, 0x5aa6de][i % 3], (i - 7) * 1.45, h / 2 - .3, -11 - 1.6 * rnd(i * 3), 1.02, { flatShading: true }); m.rotation.y = (rnd(i * 7) - .5) * .5; const t2 = pz(A.muro, new T.BoxGeometry(1.85, .5, 2.6), 0xffffff, m.position.x, h - .1, m.position.z, 1.03); t2.rotation.y = m.rotation.y; }
    A.gotas = gr(); for (let i = 0; i < 26; i++) { const m = new T.Mesh(new T.SphereGeometry(.1 + .08 * rnd(i), 10, 8), luzPlana(0x2fa6ec)); m.scale.y = 1.4; A.gotas.add(m); }
    A.copos = gr(); for (let i = 0; i < 230; i++) A.copos.add(new T.Mesh(new T.SphereGeometry(.05 + .05 * rnd(i), 7, 5), luzPlana(0xffffff)));
    A.cueva = gr(); { const o = A.cueva; const d = pz(o, new T.SphereGeometry(3.2, 26, 14, 0, 6.2832, 0, Math.PI / 2), 0xf2f9ff, 0, 0, 0, 1.03); d.scale.y = 1.25; for (let i = 0; i < 13; i++) { const a = i / 12 * Math.PI, m = pz(o, new T.BoxGeometry(.75, .62, .7), i % 2 ? 0xcfe8fb : 0xe6f4ff, Math.cos(a) * 1.55, Math.sin(a) * 2.1 + .1, 3.05 - .4 * Math.sin(a), 1.05); m.rotation.z = a; } const b = new T.Mesh(new T.CircleGeometry(1.45, 30), luzPlana(0x16345c)); b.scale.y = 1.35; b.position.set(0, .15, 3.02); o.add(b); const h = halo(3.6, 0xffa040, .95); h.position.set(0, .9, 3.2); o.add(h); o.position.set(.1, 0, -8.6); o.scale.setScalar(1.3); A.terrones = new T.Group(); for (let i = 0; i < 22; i++) A.terrones.add(conContorno(new T.Mesh(new T.IcosahedronGeometry(.17 + .16 * rnd(i), 0), toon(0xffffff, { flatShading: true })), 1.1)); A.escena.add(A.terrones); }
    A.dentro = gr(); for (let f = 0; f < 4; f++) for (let i = 0; i < 17; i++) { const a = -.12 + i / 16 * (Math.PI + .24), r = 4.3 - f * .28, m = pz(A.dentro, new T.BoxGeometry(1.05, .95, 1.9), [0xdff1ff, 0xb5dbf7, 0x9accf2][(i + f) % 3], Math.cos(a) * r * .82, Math.sin(a) * r * 1.62 + .1, .6 - f * 2.4, 1.04, { flatShading: true }); m.rotation.z = a; }
    { const p = new T.Mesh(new T.CircleGeometry(5, 30), luzPlana(0x1a4272)); p.position.set(0, 2, -9.5); p.scale.y = 1.6; const h = halo(13, 0xff9a3a, .95); h.position.set(0, 2.7, -5); A.calor = h; A.dentro.add(p, h); A.ondas = [0, 1, 2].map(() => { const m = new T.Mesh(new T.TorusGeometry(1, .05, 8, 60), luzPlana(0xffc070, { transparent: true })); m.position.set(0, 2.1, -1.5); A.dentro.add(m); return m; }); }
    // Aurora.
    { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const q = c.getContext('2d'); for (let x = 0; x < 256; x++) { const k = .45 + .55 * Math.abs(Math.sin(x * .13) * Math.sin(x * .041 + 1)), l = q.createLinearGradient(0, 0, 0, 128); l.addColorStop(0, 'rgba(170,80,255,0)'); l.addColorStop(.35, `rgba(120,110,255,${.4 * k})`); l.addColorStop(.75, `rgba(60,255,170,${.95 * k})`); l.addColorStop(1, 'rgba(60,255,170,0)'); q.fillStyle = l; q.fillRect(x, 0, 1, 128); }
      const tx = new T.CanvasTexture(c); A.aurora = gr(); for (let k = 0; k < 3; k++) { const m = new T.Mesh(new T.PlaneGeometry(70, 15, 70, 1), luzPlana(0xffffff, { map: tx, transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); m.position.set(0, 18 + k * 6, -50 - k * 6); m.userData.b = m.geometry.attributes.position.array.slice(); A.aurora.add(m); } }
    const ep = []; for (let i = 0; i < 420; i++) ep.push((rnd(i) - .5) * 90, 6 + rnd(i * 3) * 46, -85); const eg = new T.BufferGeometry(); eg.setAttribute('position', new T.Float32BufferAttribute(ep, 3)); A.estr = new T.Points(eg, new T.PointsMaterial({ color: 0xffffff, size: .42, fog: false })); A.escena.add(A.estr);
    A.luna = gr(); { A.luna.add(halo(11, 0xcfd8ff, .7), new T.Mesh(new T.CircleGeometry(2.1, 36), luzPlana(0xf4f1e2))); for (const [x, y, r] of [[-.6, .5, .4], [.7, -.3, .55], [-.2, -.9, .3]]) { const m = new T.Mesh(new T.CircleGeometry(r, 18), luzPlana(0xd5d0bd)); m.position.set(x, y, .05); A.luna.add(m); } A.luna.position.set(5.5, 19, -68); }
    A.hemi = new T.HemisphereLight(0xffffff, 0xc08050, .7); A.luz = new T.DirectionalLight(0xffffff, .9); A.luz.position.set(8, 5, 1); A.escena.add(A.hemi, A.luz);
    A.grupos = [A.dunas, A.nieve, A.sol, A.arena, A.humo, A.humo2, A.morro, A.cola, A.termo, A.huevo, A.oasis, A.huesos, A.buitres, A.corte, A.hielo, A.solF, A.muro, A.gotas, A.copos, A.cueva, A.terrones, A.dentro, A.aurora, A.estr, A.luna];
  }
  const mezclaCol = (a, b, k) => new T.Color(a).lerp(new T.Color(b), k);
  function polos(lugar, local, t) {
    if (!A.escena) crearPolos();
    const [zona, que = ''] = lugar.split('_'), arena = zona === 'sahara', ver = (...o) => o.forEach((x) => { x.visible = true; }); A.grupos.forEach((o) => { o.visible = false; }); A.corteVista = false;
    let cx = 0, cy = 1.9, cz = 7.2, my = 2.9, mz = -7, tiembla = 0;
    const humo = (o, x, y, z) => { o.visible = true; o.children.forEach((m, i) => { const q = (t * .28 + i / 16) % 1; m.position.set(x + Math.sin(i * 2 + q * 4) * .5 + q * 1.6, y + q * 7, z); m.scale.setScalar(.5 + 1.9 * q); m.rotation.set(i, t * .4 + i, 0); }); };
    if (arena) {
      const n = que === 'luna' ? 1 : que === 'noche' ? ease((local - .5) / 1.3) : 0; ver(A.dunas, A.arena);
      A.escena.background = n > .5 ? A.cielos.noche : A.cielos.dia; A.dunas.material.color.copy(mezclaCol(0xc9803a, 0x4a4680, n)); A.escena.fog.color.copy(mezclaCol(0xf6c074, 0x5a4478, n)); A.escena.fog.near = 22; A.escena.fog.far = 105;
      A.luz.color.copy(mezclaCol(0xfff0c8, 0x9fb4ff, n)); A.hemi.color.set(0xffffff); A.hemi.groundColor.set(0xc08050); A.hemi.intensity = .5 - .02 * n; A.luz.intensity = .72 - .1 * n;
      ver(A.sol); A.sol.position.y = 21 - 26 * n; A.sol.scale.setScalar(1 + .04 * Math.sin(t * 5)); if (n > .5) ver(A.estr, A.luna); if (n >= .98) A.sol.visible = false; A.luna.position.y = 8 + 11 * n;
      if (que === '' || que === 'noche' || que === 'luna') { ver(A.morro); if (!que) humo(A.humo, -.7, 3.1, -9.6); }
      if (que === 'sol') { A.sol.position.set(0, 19, -62); A.sol.scale.setScalar(1.35 + .12 * local + .04 * Math.sin(t * 6)); ver(A.huesos); A.huesos.position.z = -8; } else { A.sol.position.x = 4.5; A.huesos.position.z = -5.6; }
      if (que === 'termo') { ver(A.termo); const f = ease((local - .15) / 1.3), h = .6 + 3.6 * f; A.rojo.scale.y = h; A.rojo.position.set(-.04, 1.1 + h / 2, .36); A.termo.rotation.z = -.07 + (f > .95 ? Math.sin(t * 34) * .02 : 0); }
      if (que === 'huevo') { ver(A.huevo); const f = ease((local - .1) / .8); A.clara.scale.setScalar(.15 + .95 * f); A.yema.scale.set(1, 1 + .12 * Math.sin(t * 16), 1); A.vapor.children.forEach((m, i) => { const q = (t * .7 + i / 10) % 1; m.position.set((rnd(i) - .5) * 1.6, q * 2.4, 0); m.material.opacity = .5 * Math.sin(q * Math.PI) * f; m.scale.setScalar(.7 + 1.2 * q); }); }
      if (que === 'espejismo') { const f = local < 1.0 ? 1 : Math.max(0, 1 - (local - 1.0) / .3), p = Math.sin(t * 9) * .05; A.oasis.visible = f > .02 && (f === 1 || Math.sin(t * 60) > -.3); A.oasis.scale.set(1 + p + .4 * (1 - f), Math.max(.02, f * (1 - p)), 1); if (f < .5) { ver(A.huesos); } }
      if (que === 'huesos') { ver(A.huesos, A.buitres); A.buitres.children.forEach((o, i) => { const a = t * 1.0 + i * 1.047, r = 3.0 + .7 * (i % 2); o.position.set(Math.cos(a) * r, 4.0 + .8 * (i % 3) + .2 * Math.sin(t * 2 + i), -9 + Math.sin(a) * 2.6); o.rotation.y = -a; o.userData.alas.forEach((w, l) => { w.rotation.z = (l ? 1 : -1) * (.2 + .4 * Math.sin(t * 6 + i)); }); }); }
      if (que === 'agua') { ver(A.corte, A.morro); A.arena.visible = false; A.corteVista = true; const f = ease(local / 1.3), l2 = 2.2 - 3.5 * f; cx = 0; cy = l2 + .8; cz = 14 + 12 * f + .5 * Math.max(0, local - 1.3); my = l2; mz = 0; A.brillos.forEach((b, i) => { b.position.x = ((b.userData.x + t * (.5 + .4 * rnd(i)) + 6) % 12 + 12) % 12 - 6; b.position.y = b.userData.y + .06 * Math.sin(t * 3 + i); }); const v = A.agua.geometry.attributes.position; for (let i = 0; i <= 60; i++) v.setY(i, 1.5 + .12 * Math.sin(i * .6 + t * 3)); v.needsUpdate = true; const b = Math.max(.05, ease((local - .9) / .9)); A.cuerda.scale.set(1, b, 1); }
    } else {
      const noche = que === 'noche', vent = que === 'viento' || que === 'congela', den = que === 'dentro'; if (!den) ver(A.nieve, A.hielo, A.copos); else { ver(A.nieve, A.dentro); }
      A.escena.background = A.cielos[noche ? 'polar' : vent ? 'ventisca' : den ? 'dentro' : 'frio']; A.escena.fog.color.set(noche ? 0x16405a : vent ? 0xcfdde9 : den ? 0x3f7fb0 : 0xe2f2fd); A.escena.fog.near = vent ? 7 : 20; A.escena.fog.far = vent ? 40 : 100;
      A.nieve.material.color.set(noche ? 0x5f8fc0 : den ? 0xbfe0f8 : 0xc4dcf0); A.luz.color.set(noche ? 0x7fffd0 : den ? 0xffc080 : 0xffffff); A.hemi.color.set(noche ? 0x7fa8ff : 0xffffff); A.hemi.groundColor.set(0x6fa8d8); A.hemi.intensity = noche ? .6 : .62; A.luz.intensity = noche ? .45 : .6;
      const vel = vent ? 13 : 2.4; A.copos.children.forEach((m, i) => { const z = 1.5 - rnd(i * 7) * 13, an = 5 + (5 - z) * .5, u = rnd(i * 3) * 2 * an + t * vel * (.7 + .6 * rnd(i)); m.position.set(an - (u % (2 * an)), ((rnd(i * 5) * 9 - t * (vent ? 1.5 : 1.2) * (.6 + rnd(i))) % 9 + 9) % 9, z); m.scale.set(vent ? 6 : 1.2, vent ? .8 : 1.2, 1); m.rotation.z = vent ? .12 : 0; });
      if (!noche && !vent && !den) ver(A.solF);
      if (que === '') { ver(A.cola); humo(A.humo2, .6, 3.4, -9.8); }
      if (vent) { tiembla = .035; ver(A.cola); }
      if (que === 'hielo') { ver(A.muro); A.muro.position.y = -7 * (1 - ease(local / .9)); if (local < .9) tiembla = .05; ver(A.gotas); A.gotas.children.forEach((m, i) => { const q = (t * .8 + rnd(i)) % 1; m.position.set((rnd(i * 3) - .5) * 8, 6.4 - 6 * q * q, -9.2); m.visible = local > .9; }); }
      if (que === 'cueva') { ver(A.cueva, A.terrones); const f = ease(local / .9); A.cueva.scale.set(1.3 * f + .01, 1.3 * f + .01, 1.3 * f + .01); A.terrones.children.forEach((m, i) => { const q = (t * 1.1 + rnd(i)) % 1, l = i % 2 ? 1 : -1; m.position.set(l * (.6 + 3.2 * q * rnd(i * 3)), .5 + (5.5 + 2 * rnd(i * 5)) * q - 7 * q * q, -4.2 + 2 * q); m.rotation.set(t * 5 + i, t * 3, 0); }); }
      if (den) { cz = 7.0; my = 2.6; const l = 1 + .1 * Math.sin(t * 5); A.calor.scale.setScalar(8 + 5 * ease(local / 1.5) * l); A.ondas.forEach((m, k) => { const q = (t * .6 + k / 3) % 1; m.scale.setScalar(.6 + 3.2 * q); m.material.opacity = .8 * (1 - q); }); }
      if (noche) { ver(A.aurora, A.estr); A.aurora.children.forEach((m, k) => { const b = m.userData.b, v = m.geometry.attributes.position; for (let i = 0; i < v.count; i++) { const x = b[i * 3]; v.setZ(i, 4 * Math.sin(x * .12 + t * .9 + k * 2)); v.setY(i, b[i * 3 + 1] + 2.2 * Math.sin(x * .09 + t * .7 + k)); } v.needsUpdate = true; m.material.opacity = .75 + .25 * Math.sin(t * 1.7 + k); }); }
      if (que === 'desierto') { ver(A.muro); A.muro.position.y = -2.5; }
    }
    const s = Math.sin(t * 51) * tiembla; A.camara.position.set(cx + s + .25 * Math.sin(t * .8), cy + s * .7, cz - (A.corteVista ? 0 : local * .2)); A.camara.lookAt(cx, my, mz);
    return A;
  }
  // ---------------------------------------------------------------- Yellowstone contra tormenta solar (video 19)
  // yellow_nube (la pared de ceniza viene hacia ti), _piedras (llueve roca), _techo (la casa se hunde bajo la ceniza), _ayuda (llegan camiones),
  // _bruma (Sol rojo y apagado), _cosecha (maíz seco con nieve), _geiser (un día tranquilo); florida_aurora (cielo rosa), _apagon, _grifo (última gota),
  // _bano, _luces (vuelve la luz); duelo_fuego y duelo_fuego_final parten la pantalla: volcán a la izquierda y playa a la derecha.
  const Y = {};
  function crearFuego() {
    Y.escena = new T.Scene(); Y.camara = new T.PerspectiveCamera(46, 9 / 16, .1, 220); Y.escena.fog = new T.Fog(0xffffff, 20, 95);
    Y.cielos = { nube: cielo('#2a1016', '#ff8a3a'), oscuro: cielo('#120d12', '#7a3a24'), gris: cielo('#4a4448', '#b09a8a'), bruma: cielo('#5a3a34', '#d08a58'), frio: cielo('#5f6672', '#c0b8b0'), dia: cielo('#3f9fe6', '#dff4ff'), rosa: cielo('#1a0838', '#c0307a'), noche: cielo('#04050f', '#141a3a'), bano: cielo('#8fc7c4', '#d8efe8') };
    const gr = () => { const o = new T.Group(); Y.escena.add(o); return o; }, pz = (p, geo, col, x, y, z, b = 1.05, ex = {}) => { const m = conContorno(new T.Mesh(geo, toon(col, ex)), b); m.position.set(x, y, z); p.add(m); return m; };
    const luz = (col, ex = {}) => new T.MeshBasicMaterial(Object.assign({ color: col, fog: false }, ex));
    const q = new T.PlaneGeometry(130, 100, 70, 50); q.rotateX(-Math.PI / 2); { const v = q.attributes.position; for (let i = 0; i < v.count; i++) { const x = v.getX(i), z = v.getZ(i) - 38; v.setZ(i, z); v.setY(i, Math.min(1, Math.max(0, (Math.hypot(x * .8, z - 4) - 6) / 26)) * (1.3 * Math.sin(x * .2 + z * .13) + 1.1 * rnd(i)) - .04); } q.computeVertexNormals(); }
    Y.suelo = new T.Mesh(q, toon(0x6f9a4a, { flatShading: true })); Y.escena.add(Y.suelo);
    // --- volcán: caldera ancha, columna que sube y se abre como un paraguas, chorros de lava y rayos.
    Y.volcan = gr(); Y.volcan.position.set(0, 0, -44); { const c = pz(Y.volcan, new T.CylinderGeometry(6.2, 21, 8.5, 15), 0x4a342c, 0, 3.6, 0, 1.015, { flatShading: true }); const b = new T.Mesh(new T.CylinderGeometry(6, 6, .2, 15), luz(0xffc050)); b.position.y = 7.95; Y.volcan.add(b);
      for (let k = 0; k < 7; k++) { const a = -1.2 + k * .4, r = new T.Mesh(new T.PlaneGeometry(.8 + .5 * rnd(k), 13), luz(k % 2 ? 0xff7a1f : 0xffb43a, { side: T.DoubleSide })); const p = new T.Group(); p.rotation.y = a; r.position.set(0, 4.2, 14.4); r.rotation.x = -1.05; p.add(r); Y.volcan.add(p); } }
    Y.brasa = halo(44, 0xff7a2a, .85); Y.brasa.position.set(0, 14, -3); Y.volcan.add(Y.brasa);
    const bola = new T.IcosahedronGeometry(1, 1);
    Y.pluma = new T.Group(); Y.volcan.add(Y.pluma); for (let i = 0; i < 90; i++) { const m = conContorno(new T.Mesh(bola, toon([0x4a3a3a, 0x5e4a46, 0x352a2e, 0x6e5650][i % 4], { flatShading: true, fog: false, emissive: 0xff5a14, emissiveIntensity: 0 })), 1.04); Y.pluma.add(m); }
    Y.chorro = new T.Group(); Y.volcan.add(Y.chorro); for (let i = 0; i < 60; i++) Y.chorro.add(new T.Mesh(new T.IcosahedronGeometry(.5 + .7 * rnd(i), 0), luz([0xffe08a, 0xff8a2a, 0xff5a1f][i % 3])));
    Y.rayos = new T.Group(); Y.volcan.add(Y.rayos); for (let k = 0; k < 4; k++) { const s = new T.Shape(), p = []; for (let i = 0; i <= 9; i++) p.push([(rnd(k * 20 + i) - .5) * 4, 12 - i * 1.5]); p.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x - .28, y)); p.reverse().forEach(([x, y]) => s.lineTo(x + .28, y)); const m = new T.Mesh(new T.ShapeGeometry(s), luz(0xe8e4ff, { side: T.DoubleSide })); m.position.set([-9, 8, -4, 12][k], 24 + 3 * (k % 2), 9); Y.rayos.add(m); }
    Y.pared = gr(); for (let i = 0; i < 120; i++) { const m = conContorno(new T.Mesh(bola, toon([0x5a4640, 0x453630, 0x725a50, 0x362a2a][i % 4], { flatShading: true, emissive: 0xff5a14, emissiveIntensity: i % 5 ? .02 : .35 })), 1.04); m.userData = { x: (rnd(i * 3) - .5) * 44, y: Math.pow(rnd(i * 5), 1.4) * 11, z: rnd(i * 7) * 7, r: 1.6 + 2 * rnd(i) }; Y.pared.add(m); }
    Y.pinos = gr(); for (let i = 0; i < 34; i++) { const x = (i % 2 ? 1 : -1) * (2.5 + rnd(i * 3) * 11), z = 1 - rnd(i * 5) * 24, o = new T.Group(), h = 1 + .7 * rnd(i); pz(o, new T.CylinderGeometry(.12, .16, .8, 6), 0x5a3a24, 0, .4, 0, 1.12); for (let k = 0; k < 3; k++) pz(o, new T.ConeGeometry(.95 - .24 * k, 1.35, 7), [0x2f7a44, 0x3a8c50, 0x2a6b3c][(i + k) % 3], 0, 1.25 + k * .78, 0, 1.06, { flatShading: true }); o.scale.setScalar(h * 1.15); o.position.set(x, 0, z); o.userData = { x, z }; Y.pinos.add(o); }
    Y.lluvia = gr(); for (let i = 0; i < 90; i++) { const m = roca(.10 + .22 * rnd(i) * rnd(i * 3), i, [0x2a2428, 0x4a4044, 0x6a5a56][i % 3], 1.12); Y.lluvia.add(m); }
    Y.ceniza = gr(); for (let i = 0; i < 150; i++) Y.ceniza.add(new T.Mesh(new T.CircleGeometry(.05 + .05 * rnd(i), 6), luz([0xd8ccc4, 0xa89a94, 0x7a6e6c][i % 3], { transparent: true, opacity: .9 })));
    // Casa grande con montones de ceniza: el techo cede.
    Y.casa = gr(); Y.casa.position.set(.2, 0, -8.6); pz(Y.casa, new T.BoxGeometry(5.4, 2.7, 3.4), 0xf4e6c8, 0, 1.35, 0, 1.03); for (const x of [-1.7, 1.7]) { pz(Y.casa, new T.BoxGeometry(1.05, 1.05, .1), 0xffffff, x, 1.5, 1.72, 1.08); pz(Y.casa, new T.BoxGeometry(.8, .8, .12), 0x5d8fb0, x, 1.5, 1.75, 1.01); } pz(Y.casa, new T.BoxGeometry(.95, 1.8, .12), 0xb0452f, 0, .95, 1.74, 1.06);
    Y.techo = [-1, 1].map((l) => { const p = new T.Group(); p.position.set(l * 3.1, 2.7, 0); Y.casa.add(p); const a = new T.Group(); p.add(a); pz(a, new T.BoxGeometry(3.75, .24, 4), 0xa8412f, -l * 1.72, 0, 0, 1.03); const c = pz(a, new T.BoxGeometry(3.5, .75, 3.8), 0x8f8684, -l * 1.68, .48, 0, 1.03, { flatShading: true }); a.rotation.z = -l * .5; p.userData = { a, c, l }; return p; });
    Y.polvo = gr(); for (let i = 0; i < 26; i++) Y.polvo.add(conContorno(new T.Mesh(bola, toon(i % 2 ? 0x9a8e8a : 0xb8aca6, { flatShading: true })), 1.05));
    // Camiones de ayuda.
    const camion = (col) => { const o = new T.Group(); pz(o, new T.BoxGeometry(2.1, 2.1, 3.6), col, 0, 1.75, -.9, 1.03); pz(o, new T.BoxGeometry(2, 1.5, 1.3), 0xf6f8fb, 0, 1.35, 1.7, 1.04); const w = new T.Mesh(new T.PlaneGeometry(1.6, .7), luz(0x9fe0ff)); w.position.set(0, 1.65, 2.37); o.add(w); for (const x of [-.7, .7]) { const f = new T.Mesh(new T.CircleGeometry(.2, 14), luz(0xfff3b0)); f.position.set(x, .9, 2.38); o.add(f); const h = halo(1.5, 0xfff0b0, .7); h.position.set(x, .9, 2.5); o.add(h); } for (const x of [-.95, .95]) for (const z of [-1.8, 1.5]) pz(o, new T.CylinderGeometry(.48, .48, .35, 14), 0x20242e, x, .48, z, 1.06).rotation.z = Math.PI / 2;
      for (const [a, b] of [[.95, .28], [.28, .95]]) { const m = new T.Mesh(new T.PlaneGeometry(a, b), luz(0xffffff)); m.position.set(0, 2.55, .93); o.add(m); } pz(o, new T.BoxGeometry(.9, .22, .3), 0xff4a3a, 0, 2.25, 1.6, 1.1); return o; };
    Y.camiones = gr(); [0xe2453c, 0x2f8fd8, 0xe2453c].forEach((c) => Y.camiones.add(camion(c)));
    Y.solR = gr(); { const a = halo(15, 0xff7a4a, .55), b = new T.Mesh(new T.CircleGeometry(2.7, 40), luz(0xe8562f)); b.position.z = .2; Y.solR.add(a, b); Y.solR.position.set(2.2, 15.5, -52); Y.solRb = b; Y.solRa = a; }
    Y.velo = gr(); for (let i = 0; i < 7; i++) { const m = new T.Mesh(new T.PlaneGeometry(90, 3 + 3 * rnd(i)), luz(i % 2 ? 0x6a4238 : 0x8a5a44, { transparent: true, opacity: .42, depthWrite: false })); m.position.set(0, 8 + i * 2.6, -47 + i * .3); Y.velo.add(m); }
    Y.maiz = gr(); for (let i = 0; i < 90; i++) { const f = Math.floor(i / 10), x = (i % 10 - 4.5) * 1.5, z = .4 - f * 2.1; const o = new T.Group(); if (Math.abs(x) < 1.6 && f < 1) { continue; } pz(o, new T.CylinderGeometry(.05, .07, 2.3, 5), 0x9a7a40, 0, 1.15, 0, 1.2); for (let k = 0; k < 4; k++) { const h = pz(o, new T.ConeGeometry(.13, 1.15, 3), k % 2 ? 0xb08a48 : 0x8a6a38, (k % 2 ? .36 : -.36), .9 + k * .34, 0, 1.12); h.rotation.z = (k % 2 ? -1 : 1) * 2.2; } o.position.set(x + (rnd(i) - .5) * .4, 0, z); o.userData = { i }; Y.maiz.add(o); }
    Y.granero = gr(); pz(Y.granero, new T.BoxGeometry(6, 4, 4), 0xb03a2c, 4.4, 2, -24, 1.02); { const t2 = pz(Y.granero, new T.CylinderGeometry(.01, 4.5, 2.6, 4), 0x5a4a48, 4.4, 5.3, -24, 1.03); t2.rotation.y = Math.PI / 4; pz(Y.granero, new T.CylinderGeometry(1.4, 1.4, 7, 16), 0xc9ced8, -5.2, 3.5, -25, 1.03); pz(Y.granero, new T.SphereGeometry(1.4, 16, 8, 0, 7, 0, 1.57), 0xaab2c0, -5.2, 7, -25, 1.03); }
    // Géiser y poza de colores (un día normal en Yellowstone).
    Y.geiser = gr(); [[3.6, 0xd8682a, .05], [3.1, 0xf2b23a, .07], [2.6, 0x6cc46a, .09], [2.1, 0x2fb7c9, .11], [1.3, 0x1b6fb5, .13]].forEach(([r, c, y]) => { const m = new T.Mesh(new T.CircleGeometry(r, 32), new T.MeshBasicMaterial({ color: c })); m.rotation.x = -Math.PI / 2; m.scale.y = .8; m.position.set(1.3, y, -10); Y.geiser.add(m); }); Y.agua = new T.Group(); Y.geiser.add(Y.agua); for (let i = 0; i < 70; i++) Y.agua.add(new T.Mesh(new T.IcosahedronGeometry(.28 + .3 * rnd(i), 1), toon(i % 3 ? 0xffffff : 0xbfe6ff, { flatShading: true })));
    Y.montes = gr(); for (let k = 0; k < 8; k++) pz(Y.montes, new T.ConeGeometry(8 + 5 * rnd(k), 9 + 7 * rnd(k * 3), 6), 0x5f7a9a, -34 + k * 10, 3.5, -58 - 6 * rnd(k * 5), 1.01, { flatShading: true });
    // --- Florida: arena, mar, palmeras, ciudad que se apaga y aurora rosa.
    Y.mar = new T.Mesh(new T.PlaneGeometry(140, 50), toon(0x1c3f7a)); Y.mar.rotation.x = -Math.PI / 2; Y.mar.position.set(0, .12, -36); Y.escena.add(Y.mar);
    Y.brilloM = gr(); for (let i = 0; i < 60; i++) { const m = new T.Mesh(new T.PlaneGeometry(1 + 2.6 * rnd(i), .16), luz(0xff8ad0, { transparent: true, opacity: .6 })); m.rotation.x = -Math.PI / 2; m.position.set((rnd(i * 3) - .5) * 40, .16, -13 - rnd(i * 5) * 22); Y.brilloM.add(m); }
    Y.ciudad = gr(); Y.vent = []; for (let k = 0; k < 13; k++) { const al = 5 + 9 * rnd(k * 7), an = 2.6 + 1.2 * rnd(k), tx = luces(4, Math.round(al * 1.2)), mt = toon(0x28345a, { emissive: 0xffffff, emissiveMap: tx, fog: false }), m = conContorno(new T.Mesh(new T.BoxGeometry(an, al, 2), mt), 1.015); m.position.set(-20 + k * 3.35, al / 2, -36 - 3 * (k % 2)); Y.ciudad.add(m); Y.vent.push(mt); }
    Y.palmas = gr(); [[-3.7, -3.5, .16, 1.1], [3.9, -5, -.14, 1.25], [-6, -11, .1, 1.1], [6.6, -12, -.2, 1]].forEach(([x, z, inc, s], i) => { const o = new T.Group(); for (let k = 0; k < 6; k++) pz(o, new T.CylinderGeometry(.13, .17, .95, 7), k % 2 ? 0x8a6238 : 0x9d7344, inc * k * k * .18, .45 + k * .85, 0, 1.1); const c = new T.Group(); c.position.set(inc * 36 * .18, 5.4, 0); o.add(c); for (let k = 0; k < 9; k++) { const h = pz(c, new T.ConeGeometry(.3, 2.3, 4), k % 2 ? 0x2f8f4a : 0x3aa858, Math.cos(k * .7) * .95, -.12, Math.sin(k * .7) * .95, 1.08); h.scale.z = .3; h.rotation.set(0, -k * .7, 0); h.rotateZ(-1.95); } o.scale.setScalar(s); o.position.set(x, 0, z); o.userData = { c }; Y.palmas.add(o); });
    { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); for (let i = 0; i < 256; i++) { const a = .35 + .65 * rnd(Math.floor(i / 5)), g2 = x.createLinearGradient(0, 128, 0, 0); g2.addColorStop(0, `rgba(120,255,190,${.55 * a})`); g2.addColorStop(.25, `rgba(255,90,190,${a})`); g2.addColorStop(.6, `rgba(255,40,110,${.6 * a})`); g2.addColorStop(1, 'rgba(120,20,160,0)'); x.fillStyle = g2; x.fillRect(i, 0, 1, 128); }
      const tx = new T.CanvasTexture(c); Y.aurora = gr(); for (let k = 0; k < 4; k++) { const m = new T.Mesh(new T.PlaneGeometry(80, 17, 70, 1), luz(0xffffff, { map: tx, transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); m.position.set(0, 17 + k * 5.5, -56 - k * 5); m.userData.b = m.geometry.attributes.position.array.slice(); Y.aurora.add(m); } }
    const ep = []; for (let i = 0; i < 320; i++) ep.push((rnd(i) - .5) * 90, 6 + rnd(i * 3) * 42, -80); const eg = new T.BufferGeometry(); eg.setAttribute('position', new T.Float32BufferAttribute(ep, 3)); Y.estr = new T.Points(eg, new T.PointsMaterial({ color: 0xffffff, size: .4, fog: false })); Y.escena.add(Y.estr);
    // Transformador que revienta.
    Y.torre = gr(); Y.torre.position.set(2.9, 0, -9); pz(Y.torre, new T.CylinderGeometry(.14, .18, 7.4, 7), 0x6b4a30, 0, 3.7, 0, 1.1); pz(Y.torre, new T.BoxGeometry(3.2, .2, .2), 0x6b4a30, 0, 6.8, 0, 1.1); pz(Y.torre, new T.CylinderGeometry(.5, .5, 1.3, 14), 0x8a92a0, -.6, 5.6, .3, 1.06); for (const x of [-1.4, 0, 1.4]) pz(Y.torre, new T.CylinderGeometry(.09, .12, .35, 8), 0x9fe4ff, x, 7.05, 0, 1.15); Y.chispas = new T.Group(); Y.torre.add(Y.chispas); for (let i = 0; i < 44; i++) Y.chispas.add(new T.Mesh(new T.IcosahedronGeometry(.08 + .1 * rnd(i), 0), luz(i % 2 ? 0xfff3b0 : 0x8fe6ff))); Y.destello = halo(9, 0xcfefff, .9); Y.destello.position.set(-.6, 5.6, 1); Y.torre.add(Y.destello);
    // Grifo gigante con su última gota.
    Y.grifo = gr(); Y.grifo.position.set(.3, 5.1, -7.4); { const me = 0xc4ccd8; const a = pz(Y.grifo, new T.CylinderGeometry(.55, .55, 4.4, 18), me, 2.4, 0, 0, 1.05); a.rotation.z = Math.PI / 2; const c = pz(Y.grifo, new T.TorusGeometry(.75, .52, 12, 20, Math.PI / 2), me, .2, -.75, 0, 1.05); c.rotation.z = Math.PI / 2; pz(Y.grifo, new T.CylinderGeometry(.62, .68, .5, 18), 0x9aa3b2, -.55, -1.0, 0, 1.06); pz(Y.grifo, new T.CylinderGeometry(.2, .2, .9, 10), 0x9aa3b2, 1.2, .9, 0, 1.1); Y.llave = new T.Group(); Y.llave.position.set(1.2, 1.4, 0); Y.grifo.add(Y.llave); for (const r of [0, Math.PI / 2]) { const b = pz(Y.llave, new T.CapsuleGeometry(.17, 1.5, 4, 10), 0xe2453c, 0, 0, 0, 1.1); b.rotation.set(0, 0, Math.PI / 2); const p = new T.Group(); Y.llave.remove(b); p.add(b); p.rotation.y = r; Y.llave.add(p); } Y.gota = pz(Y.grifo, new T.SphereGeometry(.3, 16, 12), 0x4fc0ff, -.55, -1.6, 0, 1.1); Y.gota.scale.set(1, 1.35, 1); }
    // Baño: pared de azulejos, cisterna e inodoro.
    Y.bano = gr(); { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#5fa8a4'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#a8dcd6'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) x.fillRect(i * 64 + 4, j * 64 + 4, 56, 56); const tx = new T.CanvasTexture(c); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(4, 4); const w = new T.Mesh(new T.PlaneGeometry(26, 18), toon(0xffffff, { map: tx })); w.position.set(0, 8, -9.5); Y.bano.add(w); const p = new T.Mesh(new T.PlaneGeometry(26, 20), toon(0x5a7f8a)); p.rotation.x = -Math.PI / 2; p.position.set(0, .02, 0); Y.bano.add(p);
      const b = Y.wc = new T.Group(); b.position.set(1.15, 0, -6); b.scale.setScalar(1.5); Y.bano.add(b); const bl = 0xf8fbff; pz(b, new T.BoxGeometry(2, 1.5, .8), bl, 0, 2.65, -.9, 1.04); pz(b, new T.BoxGeometry(2.15, .2, .95), 0xe6ecf4, 0, 3.5, -.9, 1.04); Y.palanca = pz(b, new T.BoxGeometry(.5, .12, .12), 0xf2c230, -.75, 3.05, -.42, 1.15); pz(b, new T.CylinderGeometry(1, .55, 1.1, 22), bl, 0, 1.25, .35, 1.04); pz(b, new T.CylinderGeometry(.6, .7, .8, 18), 0xe6ecf4, 0, .4, .25, 1.04); const as = pz(b, new T.TorusGeometry(.85, .17, 10, 28), 0xffffff, 0, 1.85, .4, 1.05); as.rotation.x = Math.PI / 2 - .12; const ag = new T.Mesh(new T.CircleGeometry(.72, 24), luz(0x3a4a58)); ag.rotation.x = -Math.PI / 2 + .12; ag.position.set(0, 1.82, .4); b.add(ag); const tapa = pz(b, new T.CylinderGeometry(.95, .95, .12, 24), 0xffffff, 0, 2.75, -.38, 1.04); tapa.rotation.x = Math.PI / 2 - .12; pz(Y.bano, new T.CylinderGeometry(.42, .42, .8, 18), 0xffffff, -2.6, 3.6, -9, 1.05).rotation.z = Math.PI / 2; Y.vela = halo(9, 0xffd08a, .6); Y.vela.position.set(-2.4, 6.5, -8.5); Y.bano.add(Y.vela); }
    Y.hemi = new T.HemisphereLight(0xffffff, 0x8a7a70, .6); Y.luz = new T.DirectionalLight(0xffffff, .7); Y.luz.position.set(-4, 8, 6); Y.escena.add(Y.hemi, Y.luz);
    Y.grupos = [Y.volcan, Y.pared, Y.pinos, Y.lluvia, Y.ceniza, Y.casa, Y.polvo, Y.camiones, Y.solR, Y.velo, Y.maiz, Y.granero, Y.geiser, Y.montes, Y.mar, Y.brilloM, Y.ciudad, Y.palmas, Y.aurora, Y.estr, Y.torre, Y.grifo, Y.bano];
  }
  function fuego(lugar, local, t) {
    if (!Y.escena) crearFuego();
    const [zona, que = ''] = lugar.split('_'), ver = (...o) => o.forEach((x) => { x.visible = true; }); Y.grupos.forEach((o) => { o.visible = false; }); Y.suelo.visible = true;
    let cy = 1.9, cz = 7.2, my = 2.9, mz = -7, tiembla = 0;
    const tono = (c, suelo, niebla, luz, hi, li, cerca = 20, lejos = 100) => { Y.escena.background = Y.cielos[c]; Y.suelo.material.color.set(suelo); Y.escena.fog.color.set(niebla); Y.escena.fog.near = cerca; Y.escena.fog.far = lejos; Y.luz.color.set(luz); Y.hemi.intensity = hi; Y.luz.intensity = li; };
    const erupcion = (fuerza = 1) => { ver(Y.volcan); Y.pluma.children.forEach((m, i) => { const q = (t * .13 * (1 + .4 * rnd(i)) + i / 90) % 1, a = i * 2.4, copa = Math.max(0, q - .55) / .45, r = (2.2 + 5 * q + 26 * Math.pow(copa, 1.2)) * Math.sqrt(rnd(i * 7)); m.position.set(Math.cos(a) * r, 8 + 27 * Math.min(1, q / .62) + 3 * Math.sin(i) * copa, Math.sin(a) * r * .6 + 1); m.scale.setScalar((2.2 + 5.2 * q) * fuerza); m.rotation.set(i, t * .3 + i, 0); m.material.emissiveIntensity = Math.max(0, .75 * (1 - q * 3.4)); });
      Y.chorro.children.forEach((m, i) => { const q = (t * .75 + rnd(i * 3)) % 1, a = i * 2.4, r = 15 * rnd(i * 7) * q; m.position.set(Math.cos(a) * r, 8 + 46 * q * (.4 + .6 * rnd(i)) - 40 * q * q, Math.sin(a) * r * .5 + 4); }); Y.rayos.children.forEach((m, k) => { m.visible = rnd(Math.floor(t * 9) + k * 13) > .72; }); Y.brasa.scale.setScalar(46 + 5 * Math.sin(t * 9)); };
    const cae = (g, n, vel, an0 = 5) => { ver(g); g.children.forEach((m, i) => { m.visible = i < n; const z = 1.6 - rnd(i * 7) * 12, an = an0 + (4 - z) * .45; m.position.set((rnd(i * 3) - .5) * 2 * an + Math.sin(t + i) * .2, ((rnd(i * 5) * 10 - t * vel * (.7 + .6 * rnd(i))) % 10 + 10) % 10, z); m.rotation.set(g === Y.lluvia ? t * 4 + i : 0, i, 0); }); };
    if (zona === 'yellow') {
      if (que === 'nube') { // la pared de ceniza avanza y se traga el bosque
        tono('nube', 0x6a5a34, 0xd06a34, 0xffa060, .55, .85, 18, 90); erupcion(1.15); ver(Y.pinos, Y.pared); const f = local / 3; tiembla = .06; Y.pared.children.forEach((m, i) => { const u = m.userData; m.position.set(u.x + Math.sin(t * 2 + i) * .6, u.y * (.6 + .5 * f) + .8 * Math.sin(t * 3 + i), -34 + 24 * f + u.z - u.y * .5); m.scale.setScalar(u.r * (.8 + .4 * f)); m.rotation.set(t * 1.6 + i, t, 0); });
        Y.pinos.children.forEach((o, i) => { const g = Math.max(0, local - 1.0 - (o.position.z + 24) * .02); o.rotation.set(Math.min(1.45, g * g * 1.8), 0, .1 * Math.sin(t * 14 + i)); }); }
      else if (que === 'piedras') { tono('oscuro', 0x5a5050, 0x6a3a2a, 0xffa070, .55, .6, 14, 80); erupcion(); ver(Y.pinos); cae(Y.lluvia, 90, 9); cae(Y.ceniza, 150, 2.4); tiembla = .035; Y.pinos.children.forEach((o) => { o.rotation.set(0, 0, .03 * Math.sin(t * 9 + o.position.x)); }); }
      else if (que === 'techo') { // el peso de la ceniza hunde el techo a los 0.75 s
        tono('gris', 0x8f8684, 0x9a8a80, 0xffe0c8, .6, .6, 16, 80); ver(Y.casa, Y.montes); cae(Y.ceniza, 150, 2.6); const g = local - .72, f = ease(g / .28), b = g > 0 ? Math.sin(local * 38) * .05 * Math.exp(-g * 5) : 0; Y.techo.forEach((p) => { p.userData.a.rotation.z = -p.userData.l * (.5 - 1.02 * f + b); p.userData.c.scale.y = .55 + .8 * Math.min(1, local / .7); }); Y.casa.scale.set(1 + .03 * f, 1 - .05 * f, 1); tiembla = g > 0 ? .1 * Math.exp(-g * 3) : .01;
        if (g > 0) { ver(Y.polvo); Y.polvo.children.forEach((m, i) => { const q = ease(g / 1.5), a = i * 2.4; m.position.set(.2 + Math.cos(a) * (1 + 3.2 * q * rnd(i)), 2.4 + 2.6 * q * rnd(i * 3), -7.4 + Math.sin(a) * 1.4 * q); m.scale.setScalar(Math.max(.01, (.35 + .8 * q) * Math.min(1, 1.7 - g))); }); } }
      else if (que === 'ayuda') { tono('gris', 0x8f8684, 0xa8968a, 0xffe0c8, .6, .65, 16, 85); ver(Y.camiones, Y.pinos, Y.montes); cae(Y.ceniza, 90, 1.4); Y.camiones.children.forEach((o, i) => { const f = ease((local - .5 - i * .25) / 1.8); o.position.set([1.9, -2.6, 3.4][i], .05 * Math.abs(Math.sin(t * 11 + i)), mezcla1(-46, [-5.4, -11, -15][i], f)); o.rotation.y = [-.32, .22, -.2][i]; o.scale.setScalar(1.15); }); Y.pinos.children.forEach((o) => { o.rotation.set(0, 0, 0); }); }
      else if (que === 'bruma') { tono('bruma', 0x6e6256, 0xb07850, 0xff9a70, .5, .5, 14, 80); ver(Y.solR, Y.velo, Y.montes, Y.pinos); const f = ease(local / 2); Y.solR.scale.setScalar(1.25); Y.solRb.material.color.copy(mezclaCol(0xffb050, 0xc8402a, f)); Y.solRa.material.opacity = .8 - .4 * f; Y.velo.children.forEach((m, i) => { m.position.x = 6 * Math.sin(t * .4 + i * 1.7); m.material.opacity = .16 + .34 * f; }); cae(Y.ceniza, 70, .9); Y.pinos.children.forEach((o) => { o.rotation.set(0, 0, 0); }); }
      else if (que === 'cosecha') { const f = ease((local - 1.3) / 1.2); tono('frio', 0xa8a09c, 0xb8b4b4, 0xe8e4f4, .6, .55, 16, 80); Y.suelo.material.color.copy(mezclaCol(0x8a7a5a, 0xdfe6f0, .3 + .5 * f)); ver(Y.maiz, Y.granero); cae(Y.ceniza, 150, 1.5); Y.maiz.children.forEach((o) => { const g = ease((local - 1.3 - .5 * rnd(o.userData.i)) / .7); o.rotation.set(.1 * g, o.userData.i, (rnd(o.userData.i * 3) > .5 ? 1 : -1) * (.12 + 1.15 * g)); }); }
      else { tono('dia', 0x6fae4a, 0xcfeeff, 0xffffff, .65, .8); ver(Y.geiser, Y.pinos, Y.montes); Y.agua.children.forEach((m, i) => { const q = (t * .7 + rnd(i * 3)) % 1, a = i * 2.4, r = (.2 + 1.7 * q * q) * rnd(i * 7); m.position.set(1.3 + Math.cos(a) * r + q * q, .3 + 9.5 * q * (.55 + .45 * rnd(i)) - 3 * q * q, -10 + Math.sin(a) * r); m.scale.setScalar(.5 + 1.8 * q); }); Y.pinos.children.forEach((o) => { o.rotation.set(0, 0, .02 * Math.sin(t * 2 + o.position.x)); o.visible = Math.abs(o.position.x - 1.3) > 3 || o.position.z > -6; }); }
      if (que !== 'geiser') Y.pinos.children.forEach((o) => { o.visible = true; });
    } else {
      const aur = que === 'aurora' || que === 'duelo', apa = que === 'apagon', luz = que === 'luces', gri = que === 'grifo';
      if (que === 'bano') { tono('bano', 0x5a7f8a, 0xa8dcd6, 0xffd8a0, .5, .55); Y.suelo.visible = false; ver(Y.bano); my = 2.7; const j = Math.max(0, Math.sin(local * 13)); Y.palanca.rotation.z = -.7 * j; Y.wc.rotation.z = .025 * Math.sin(local * 26) * j; Y.vela.scale.setScalar(9 + Math.sin(t * 13)); }
      else {
        tono(aur ? 'rosa' : 'noche', aur ? 0xc98a9a : 0x6a6a8a, aur ? 0x7a2a68 : 0x141a3a, aur ? 0xffa0d8 : 0x9fb4ff, aur ? .62 : .46, aur ? .6 : .42, 24, 110); ver(Y.mar, Y.brilloM, Y.ciudad, Y.palmas, Y.estr, Y.aurora); Y.mar.material.color.set(aur ? 0x4a2a78 : 0x16244a);
        const op = aur ? 1 : apa ? .6 : .28; Y.aurora.children.forEach((m, k) => { const b = m.userData.b, v = m.geometry.attributes.position; for (let i = 0; i < v.count; i++) { const x = b[i * 3]; v.setZ(i, 4 * Math.sin(x * .12 + t * 1.3 + k * 2)); v.setY(i, b[i * 3 + 1] + 2.6 * Math.sin(x * .09 + t * 1.1 + k)); } v.needsUpdate = true; m.material.opacity = op * (.75 + .25 * Math.sin(t * 1.7 + k)); });
        Y.brilloM.children.forEach((m, i) => { m.material.opacity = op * (.3 + .4 * Math.abs(Math.sin(t * 2 + i))); });
        Y.vent.forEach((m, k) => { let l = 1; if (apa) l = local < .25 + (12 - k) * .085 ? 1 : 0; if (gri) l = 0; if (luz) { const d = local - .25 - k * .1; l = d < 0 ? 0 : d < .5 ? (Math.sin(d * 60 + k) > 0 ? 1 : .1) : 1; } m.emissiveIntensity = l; });
        Y.palmas.children.forEach((o, i) => { o.userData.c.rotation.set(.07 * Math.sin(t * 1.9 + i), 0, .07 * Math.sin(t * 1.5 + i)); });
        if (apa) { ver(Y.torre); const g = local - .3; Y.destello.visible = g > 0; Y.destello.scale.setScalar(Math.max(.01, 13 * Math.exp(-Math.max(g, 0) * 2.6) * (.7 + .3 * Math.sin(t * 60)))); Y.chispas.children.forEach((m, i) => { const q = g < 0 ? 9 : (g * (.8 + .5 * rnd(i)) + (g > .9 ? rnd(i * 3) : 0)) % 1.2, a = i * 2.4, v = 1 + 3 * rnd(i * 7); m.visible = g > 0; m.position.set(-.6 + Math.cos(a) * v * q, 5.6 + 3.4 * q * rnd(i * 5) - 5 * q * q, 1 + Math.sin(a) * v * q * .5); m.scale.setScalar(Math.max(.01, 1.3 - q)); }); tiembla = g > 0 ? .07 * Math.exp(-g * 3) : 0; }
        if (gri) { ver(Y.grifo); const g = local - .35, a = Math.sin(local * 9) * .5; Y.llave.rotation.y = a; Y.grifo.rotation.z = .02 * Math.sin(t * 21); const cr = Math.min(1, Math.max(0, local / .9)), c = Math.max(0, local - 1.1); Y.gota.scale.set(cr + .01, 1.35 * cr + .01, cr + .01); Y.gota.position.y = -1.55 - 9 * c * c; Y.gota.visible = Y.gota.position.y > -5; }
      }
    }
    const s = Math.sin(t * 51) * tiembla; Y.camara.position.set(s + .25 * Math.sin(t * .8), cy + s * .7, cz - local * .2); Y.camara.lookAt(0, my, mz); return Y;
  }
  const mezcla1 = (a, b, k) => a + (b - a) * k;

  // ---------------------------------------------------------------- fuga: el fondo del mar y la órbita (video 21)
  // fosa_grieta (el submarino se raja), _chorro (por dentro: el agua entra), _pesas (suelta lastre y sube), _sube (sale al sol), _elefante (8 toneladas
  // en una pulgada), _implosion; orb_grieta (la nave pierde aire), _moneda (el agujero junto a un níquel), _fuga, _cinta (por dentro), _estacion,
  // _reentrada, _fuego (la ventana en llamas), _rompe, _abierta, _rescate. duelo_fuga y duelo_asiento parten la pantalla: mar a la izquierda, espacio a la derecha.
  const X = {};
  function crearFuga() {
    if (!P.escena) crearPlaneta();
    X.escena = new T.Scene(); X.camara = new T.PerspectiveCamera(46, 9 / 16, .1, 260); X.escena.fog = new T.Fog(0x03121f, 8, 40);
    X.cielos = { fosa: cielo('#0e4a6e', '#010509'), agua: cielo('#3fc4e8', '#0a4a78'), dia: cielo('#2f9be8', '#e6f7ff'), espacio: P.escena.background };
    const gr = (p = X.escena) => { const o = new T.Group(); p.add(o); return o; }, pz = (p, geo, col, x, y, z, b = 1.05, ex = {}) => { const m = conContorno(new T.Mesh(geo, toon(col, ex)), b); m.position.set(x, y, z); p.add(m); return m; };
    const luz = (col, ex = {}) => new T.MeshBasicMaterial(Object.assign({ color: col, fog: false }, ex)), bola = new T.IcosahedronGeometry(1, 1), burb = new T.SphereGeometry(1, 12, 9);
    const raja = (n, esc) => { const s = new T.Shape(), a = [], b = []; for (let i = 0; i <= n; i++) { const x = (i / n - .5) * 2, y = (rnd(i * 3 + n) - .5) * .5, w = .09 * (1 - Math.abs(x)) + .015; a.push([x, y + w]); b.push([x, y - w]); } a.concat(b.reverse()).forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x * esc, y * esc)); return new T.ShapeGeometry(s); };
    // --- fondo de la fosa: paredes, suelo de lodo, ojos en la oscuridad.
    X.fosa = gr(); { const g = new T.PlaneGeometry(70, 60, 44, 36); g.rotateX(-Math.PI / 2); const v = g.attributes.position; for (let i = 0; i < v.count; i++) { const x = v.getX(i), z = v.getZ(i) - 18; v.setZ(i, z); v.setY(i, .5 * rnd(i) * Math.min(1, Math.hypot(x, z - 3) / 6) + Math.max(0, Math.abs(x) - 6) * .5); } g.computeVertexNormals(); X.fosa.add(new T.Mesh(g, toon(0x2f5a6e, { flatShading: true }))); }
    for (let i = 0; i < 26; i++) { const l = i % 2 ? 1 : -1, z = 0 - Math.floor(i / 2) * 2.6, m = roca(2.4 + 1.6 * rnd(i), i, [0x24506a, 0x1b3f58, 0x2d6078][i % 3], 1.03); m.position.set(l * (6.3 + 2 * rnd(i * 3)), 1 + 9 * rnd(i * 7), z - 3); m.scale.y = 1.7; X.fosa.add(m); }
    X.pez = gr(); X.pez.position.set(3.1, 6.6, -15); { const c = pz(X.pez, new T.SphereGeometry(1.5, 20, 14), 0x4a3a78, 0, 0, 0, 1.05); c.scale.set(1.35, 1, 1); const q = pz(X.pez, new T.ConeGeometry(1, 1.6, 4), 0x4a3a78, 2.6, 0, 0, 1.07); q.rotation.z = Math.PI / 2; q.scale.z = .3; for (const z of [.55, -.55]) { const o = new T.Mesh(new T.SphereGeometry(.34, 12, 10), luz(0xf4ffd0)); o.position.set(-1.35, .45, z + .55); X.pez.add(o); const u = new T.Mesh(new T.SphereGeometry(.15, 10, 8), luz(0x05080f)); u.position.set(-1.6, .45, z + .7); X.pez.add(u); }
      for (let k = 0; k < 6; k++) { const d = new T.Mesh(new T.ConeGeometry(.13, .5, 4), luz(0xf4f8ff)); d.position.set(-1.75, -.42, -.3 + k * .28); d.rotation.x = Math.PI * (k % 2); X.pez.add(d); } const f = new T.Mesh(new T.SphereGeometry(.24, 12, 10), luz(0x9fffe0)), h = halo(3.4, 0x6fffd8, .8); f.position.set(-2.5, 1.7, .6); h.position.copy(f.position); X.pez.add(f, h); }
    // --- submarino amarillo (proa a la izquierda, con ventana grande).
    const submarino = () => { const o = new T.Group(), am = 0xffc21f; const c = pz(o, new T.CapsuleGeometry(1.35, 3.0, 12, 28), am, 0, 0, 0, 1.03); c.rotation.z = Math.PI / 2; for (const x of [-1.1, .3, 1.6]) { const a = pz(o, new T.TorusGeometry(1.36, .07, 8, 36), 0xe08a12, x, 0, 0, 1.02); a.rotation.y = Math.PI / 2; }
      pz(o, new T.CylinderGeometry(.62, .72, 1.1, 20), am, .3, 1.65, 0, 1.05); pz(o, new T.CylinderGeometry(.7, .7, .16, 20), 0xe2453c, .3, 2.24, 0, 1.05); pz(o, new T.CylinderGeometry(.07, .07, 1, 8), 0x8a92a0, .55, 2.7, 0, 1.2);
      const v = [-.45, .95].map((x) => { const a = pz(o, new T.TorusGeometry(.4, .1, 10, 26), 0x8a4a12, x, .3, 1.27, 1.03); const w = new T.Mesh(new T.CircleGeometry(.4, 24), luz(0xbff4ff)); w.position.set(x, .3, 1.28); o.add(w); return w; });
      const f = pz(o, new T.SphereGeometry(1.02, 24, 18), 0x8fe9ff, -2.05, .1, .28, 1.05, { emissive: 0x2f9fc8, emissiveIntensity: .6 }); f.scale.set(1, .92, 1.05); const an = pz(o, new T.TorusGeometry(1.0, .12, 10, 30), 0xe08a12, -1.75, .1, .2, 1.03); an.rotation.y = Math.PI / 2 - .3;
      const h = new T.Group(); h.position.set(3.1, 0, 0); o.add(h); for (let k = 0; k < 4; k++) { const p = pz(h, new T.BoxGeometry(.12, 1.1, .42), 0xe2453c, 0, 0, 0, 1.1); p.geometry.translate(0, .6, 0); p.rotation.x = k * Math.PI / 2; } for (const s of [-1, 1]) pz(o, new T.BoxGeometry(.8, .95, .12), 0xe2453c, 2.35, s * 1.15, 0, 1.08);
      for (const y of [-.7]) { const l = pz(o, new T.CylinderGeometry(.2, .28, .4, 14), 0xf4f8ff, -2.2, y - .3, .7, 1.08); l.rotation.z = Math.PI / 2; const q = halo(2.6, 0xfff6c8, .9); q.position.set(-2.6, y - .3, .8); o.add(q); const co = new T.Mesh(new T.ConeGeometry(1.6, 6, 24, 1, true), luz(0xfff6c8, { transparent: true, opacity: .13, side: T.DoubleSide, depthWrite: false })); co.rotation.z = -Math.PI / 2 + .25; co.position.set(-5.4, y - 1, .8); o.add(co); }
      const pe = new T.Group(); o.add(pe); for (const x of [-1, .1, 1.2]) { pz(pe, new T.BoxGeometry(.85, .6, 1), 0x4a4f5c, x, -1.62, .1, 1.05); pz(pe, new T.TorusGeometry(.16, .05, 6, 14), 0x8a92a0, x, -1.25, .5, 1.1); }
      const r = new T.Group(); r.position.set(.15, -.35, 1.42); o.add(r); const r1 = new T.Mesh(raja(9, 1), luz(0x05080f)), r2 = new T.Mesh(raja(9, .82), luz(0xdffaff)); r2.position.z = .02; r2.scale.y = .55; r.add(r1, r2); for (const [a, s] of [[1.1, .55], [2.2, .45], [-.8, .6]]) { const m = new T.Mesh(raja(6, .8), luz(0x05080f)); m.rotation.z = a; m.scale.setScalar(s); m.position.set(Math.cos(a) * .5, Math.sin(a) * .4, .01); r.add(m); }
      o.userData = { h, pe, r, v }; return o; };
    X.sub = submarino(); X.escena.add(X.sub);
    X.burb = gr(); for (let i = 0; i < 110; i++) X.burb.add(conContorno(new T.Mesh(burb, toon(i % 3 ? 0xc8f4ff : 0xffffff, { transparent: true, opacity: .85, emissive: 0x4fb8e0, emissiveIntensity: .45 })), 1.14));
    X.nieve = gr(); for (let i = 0; i < 90; i++) X.nieve.add(new T.Mesh(new T.CircleGeometry(.035 + .04 * rnd(i), 6), luz(0xbfe8ff, { transparent: true, opacity: .7 })));
    // --- nave: cápsula, módulo de servicio y paneles.
    const nave = () => { const o = new T.Group(), bl = 0xf4f7fc; const s = gr(o), ca = gr(o); pz(s, new T.CylinderGeometry(1.15, 1.15, 2, 26), 0xdfe5ee, 0, -1.1, 0, 1.03); for (const y of [-.4, -1.8]) pz(s, new T.CylinderGeometry(1.18, 1.18, .16, 26), 0xe08a12, 0, y, 0, 1.02); pz(s, new T.CylinderGeometry(.4, .75, .7, 18), 0x4a4f5c, 0, -2.45, 0, 1.05);
      for (const l of [-1, 1]) { pz(s, new T.CylinderGeometry(.06, .06, .8, 6), 0x8a92a0, l * 1.5, -1.1, 0, 1.2).rotation.z = Math.PI / 2; const c = document.createElement('canvas'); c.width = 192; c.height = 96; const q = c.getContext('2d'); q.fillStyle = '#1c3f9a'; q.fillRect(0, 0, 192, 96); q.strokeStyle = '#8fb8ff'; q.lineWidth = 4; for (let i = 0; i <= 6; i++) { q.beginPath(); q.moveTo(i * 32, 0); q.lineTo(i * 32, 96); q.stroke(); } for (let i = 0; i <= 3; i++) { q.beginPath(); q.moveTo(0, i * 32); q.lineTo(192, i * 32); q.stroke(); } const p = conContorno(new T.Mesh(new T.BoxGeometry(2.7, 1.3, .08), toon(0xffffff, { map: new T.CanvasTexture(c), emissive: 0x1c3f9a, emissiveIntensity: .3 })), 1.03); p.position.set(l * 3.1, -1.1, 0); s.add(p); }
      pz(ca, new T.CylinderGeometry(.55, 1.18, 1.5, 28), bl, 0, .72, 0, 1.03); pz(ca, new T.CylinderGeometry(.42, .55, .35, 24), 0x8a92a0, 0, 1.65, 0, 1.05); pz(ca, new T.CylinderGeometry(1.2, 1.12, .18, 28), 0x3a3f4a, 0, -.1, 0, 1.03);
      for (const x of [-.42, .42]) { const w = new T.Mesh(new T.CircleGeometry(.24, 22), luz(0x8fe6ff)); w.position.set(x, .8, .87); w.rotation.x = -.4; ca.add(w); const a = pz(ca, new T.TorusGeometry(.25, .055, 8, 22), 0x3a3f4a, x, .8, .86, 1.04); a.rotation.x = -.4; }
      const r = new T.Group(); r.position.set(.35, -1.05, 1.2); s.add(r); const r1 = new T.Mesh(raja(8, .62), luz(0x05080f)); r.add(r1); const m = new T.Mesh(raja(6, .4), luz(0x05080f)); m.rotation.z = 1.2; r.add(m); o.userData = { s, ca, r }; return o; };
    X.nave = nave(); X.escena.add(X.nave);
    X.gas = gr(); for (let i = 0; i < 46; i++) X.gas.add(new T.Mesh(burb, luz(i % 2 ? 0xffffff : 0xd4f0ff, { transparent: true, opacity: .8, depthWrite: false })));
    X.llama = gr(); for (let i = 0; i < 90; i++) X.llama.add(new T.Mesh(bola, luz([0xfff2b0, 0xffb02e, 0xff6a1f, 0xff3d5a][i % 4], { transparent: true, opacity: .85, depthWrite: false })));
    X.arco = halo(9, 0xff8a2a, .9); X.escena.add(X.arco);
    X.tierra = new T.Mesh(new T.SphereGeometry(1, 96, 60), toon(0xffffff, { map: P.texMar, fog: false })); X.escena.add(X.tierra); X.aire = halo(1, 0x5fc4ff, .75); X.escena.add(X.aire);
    X.trozos = gr(); for (let i = 0; i < 46; i++) { const k = i % 4; pz(X.trozos, k === 0 ? new T.BoxGeometry(.8, .5, .06) : k === 1 ? new T.CylinderGeometry(.1, .1, .8, 7) : k === 2 ? new T.TorusGeometry(.3, .07, 6, 14, 4) : new T.TetrahedronGeometry(.35), [0x2a55c8, 0xdfe5ee, 0xe08a12, 0xb4bfd0][k], 0, 0, 0, 1.1, { fog: false }); }
    // --- estación.
    X.est = gr(); { const bl = 0xf0f4fa, h = (x, y, z, r, l, c = bl) => { const m = pz(X.est, new T.CylinderGeometry(r, r, l, 22), c, x, y, z, 1.04); m.rotation.z = Math.PI / 2; return m; }; h(0, 0, 0, .62, 5); h(-1.2, 0, 0, .66, .2, 0xe08a12); h(1.2, 0, 0, .66, .2, 0x8a92a0); pz(X.est, new T.CylinderGeometry(.5, .5, 2.6, 20), 0xdfe5ee, .2, 1.3, 0, 1.04); pz(X.est, new T.BoxGeometry(9.6, .22, .22), 0x8a92a0, 0, 2.7, 0, 1.08);
      for (const x of [-4.1, -2.7, 2.7, 4.1]) for (const s of [-1, 1]) { const p = pz(X.est, new T.BoxGeometry(1.05, 2.5, .06), 0x2a55c8, x, 2.7 + s * 1.5, 0, 1.04, { emissive: 0x1a3a9a, emissiveIntensity: .4 }); for (let k = -2; k <= 2; k++) { const q = new T.Mesh(new T.PlaneGeometry(1.0, .035), luz(0x9fc4ff)); q.position.set(0, k * .5, .05); p.add(q); } }
      const so = X.soyuz = gr(X.est); so.position.set(-.9, -1.75, .2); pz(so, new T.SphereGeometry(.55, 20, 14), 0x7f9a6a, 0, .5, 0, 1.05); pz(so, new T.CylinderGeometry(.42, .68, .75, 20), 0x6a8558, 0, -.25, 0, 1.05); pz(so, new T.CylinderGeometry(.68, .72, .9, 20), 0x8aa574, 0, -1.05, 0, 1.05); X.aro = new T.Mesh(new T.RingGeometry(.42, .54, 36), luz(0xff3d5a, { side: T.DoubleSide, depthTest: false })); X.aro.position.set(-.9, -1.3, 1.4); X.aro.renderOrder = 9; X.est.add(X.aro); const pu = new T.Mesh(new T.CircleGeometry(.1, 16), luz(0x05080f, { depthTest: false })); pu.position.set(-.9, -1.3, 1.38); pu.renderOrder = 8; X.est.add(pu); }
    // --- interiores: mamparo curvo del submarino y cabina acolchada de la nave.
    X.intS = gr(); { for (let k = 0; k < 6; k++) { const a = pz(X.intS, new T.TorusGeometry(4.4, .24, 10, 40), 0xd99a1c, 0, 3.2, 1 - k * 2.2, 1.04); a.scale.y = 1.25; } const c = new T.Mesh(new T.CylinderGeometry(4.5, 4.5, 16, 36, 1, true), toon(0x8a6a2a, { side: T.BackSide })); c.rotation.x = Math.PI / 2; c.scale.z = 1.25; c.position.set(0, 3.2, -5); X.intS.add(c); const f = pz(X.intS, new T.CylinderGeometry(4.5, 4.5, .3, 36), 0xb8862a, 0, 3.2, -11.5, 1.01); f.rotation.x = Math.PI / 2; f.scale.z = 1.25;
      const v = pz(X.intS, new T.TorusGeometry(1.55, .3, 12, 34), 0x6a4a1a, 0, 4.6, -11.1, 1.03); const w = new T.Mesh(new T.CircleGeometry(1.5, 34), luz(0x06304a)); w.position.set(0, 4.6, -11.15); X.intS.add(w); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283, b = pz(X.intS, new T.SphereGeometry(.13, 8, 6), 0xf0d080, Math.cos(a) * 1.57, 4.6 + Math.sin(a) * 1.57, -10.85, 1.15); }
      for (const [x, y] of [[-3.4, 3.4], [3.4, 3], [3.2, 5.2]]) { const g = pz(X.intS, new T.CylinderGeometry(.5, .5, .2, 22), 0xf4f7fc, x, y, -7, 1.06); g.rotation.x = Math.PI / 2; g.rotation.z = -x * .15; const ag = new T.Mesh(new T.BoxGeometry(.07, .42, .05), luz(0xe2453c)); ag.position.set(x, y, -6.85); ag.userData.ag = true; X.intS.add(ag); } for (const x of [-2.6, 2.9]) { const c2 = pz(X.intS, new T.CylinderGeometry(.13, .13, 12, 8), 0xc8543a, x, 7.4, -5, 1.1); c2.rotation.x = Math.PI / 2; }
      X.alarma = halo(12, 0xff2a2a, .8); X.alarma.position.set(0, 8, -9); X.intS.add(X.alarma); X.agujS = new T.Group(); X.agujS.position.set(-2.35, 5.1, -5.6); X.intS.add(X.agujS); const r = new T.Mesh(raja(9, 1.1), luz(0x05080f)); r.rotation.y = .9; X.agujS.add(r); X.chorro = new T.Group(); X.agujS.add(X.chorro); [[.60, 0x0a0712, 1], [.53, 0x5fd0ff, 1], [.30, 0xffffff, 1]].forEach(([q, col, op], k) => { const g = new T.CylinderGeometry(q, q * .34, 9, 16, 1, true); g.translate(0, 4.5, 0); const m = new T.Mesh(g, luz(col, { side: k ? T.FrontSide : T.BackSide })); if (k === 2) m.position.set(0, 0, .3); X.chorro.add(m); });
      X.salpica = gr(X.intS); for (let i = 0; i < 90; i++) X.salpica.add(conContorno(new T.Mesh(burb, toon(i % 3 ? 0x8fdcff : 0xffffff, { emissive: 0x3f9fd0, emissiveIntensity: .4 })), 1.12)); X.piso = new T.Mesh(new T.PlaneGeometry(12, 18, 24, 30), toon(0x2f9fd8, { flatShading: true, transparent: true, opacity: .93 })); X.piso.rotation.x = -Math.PI / 2; X.piso.position.z = -4; X.intS.add(X.piso); X.pisoB = X.piso.geometry.attributes.position.array.slice(); }
    X.intN = gr(); { const c = new T.Mesh(new T.BoxGeometry(9.6, 11, 16), toon(0xc4d0e2, { side: T.BackSide })); c.position.set(0, 4, -4.5); X.intN.add(c); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) for (const l of [-1, 1]) { const m = pz(X.intN, new T.BoxGeometry(.25, 1.75, 2.6), (i + j) % 2 ? 0xe8eef7 : 0xd6e0ee, l * 4.65, .3 + j * 2, 1 - i * 3, 1.04); }
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if (Math.hypot(i - 2, (j - 2.4) * .95) > 1.35) pz(X.intN, new T.BoxGeometry(1.75, 1.85, .3), (i + j) % 2 ? 0xe8eef7 : 0xd6e0ee, (i - 2) * 1.9, .3 + j * 2, -12, 1.03); X.vent = new T.Mesh(new T.CircleGeometry(2.1, 44), luz(0x050a1a)); X.vent.position.set(0, 5.1, -11.9); X.intN.add(X.vent); pz(X.intN, new T.TorusGeometry(2.15, .32, 12, 44), 0x5a6478, 0, 5.1, -11.7, 1.03); X.tv = new T.Mesh(new T.CircleGeometry(2.05, 44), luz(0xffffff, { map: (() => { const c2 = document.createElement('canvas'); c2.width = c2.height = 256; const q = c2.getContext('2d'); q.fillStyle = '#050a1c'; q.fillRect(0, 0, 256, 256); for (let i = 0; i < 50; i++) { q.fillStyle = '#fff'; q.fillRect(rnd(i) * 256, rnd(i * 3) * 130, 2, 2); } const gg = q.createRadialGradient(128, 330, 150, 128, 330, 236); gg.addColorStop(0, '#1f78c8'); gg.addColorStop(.86, '#3fa8ee'); gg.addColorStop(.9, '#bfeaff'); gg.addColorStop(1, 'rgba(80,170,255,0)'); q.fillStyle = gg; q.fillRect(0, 0, 256, 256); q.fillStyle = '#58a842'; for (const [x, y, r] of [[80, 190, 30], [112, 205, 26], [180, 180, 22], [195, 205, 28]]) { q.beginPath(); q.ellipse(x, y, r, r * .6, .3, 0, 7); q.fill(); } q.fillStyle = 'rgba(255,255,255,.8)'; for (const [x, y, r] of [[60, 160, 26], [150, 150, 30], [140, 215, 34]]) { q.beginPath(); q.ellipse(x, y, r, 6, -.1, 0, 7); q.fill(); } return new T.CanvasTexture(c2); })() })); X.tv.position.set(0, 5.1, -11.85); X.intN.add(X.tv);
      for (const l of [-1, 1]) { const b = pz(X.intN, new T.CylinderGeometry(.1, .1, 14, 8), 0x2f7de1, l * 3.6, 7.8, -5, 1.15); b.rotation.x = Math.PI / 2; } const p = pz(X.intN, new T.BoxGeometry(2.2, 1.3, .5), 0x3a4358, -3.3, 2.6, -8, 1.05); p.rotation.y = .6; X.teclas = []; for (let i = 0; i < 12; i++) { const m = new T.Mesh(new T.CircleGeometry(.13, 12), luz([0xff5a4d, 0xffd23f, 0x4fe08a, 0x38e1ff][i % 4])); m.position.set(-.75 + (i % 4) * .5, .38 - Math.floor(i / 4) * .38, .28); p.add(m); X.teclas.push(m); }
      X.agujN = gr(X.intN); X.agujN.position.set(2.75, 4.6, -6.2); X.agujN.rotation.y = -.45; pz(X.agujN, new T.BoxGeometry(2.7, 2.7, .25), 0xf4f7fc, 0, 0, 0, 1.04); const r = new T.Mesh(raja(9, .85), luz(0x05080f)); r.position.z = .15; X.agujN.add(r); const c3 = new T.Mesh(new T.CircleGeometry(.17, 18), luz(0x05080f)); c3.position.z = .16; X.agujN.add(c3); X.cinta = [0, 1].map((k) => { const m = pz(X.agujN, new T.BoxGeometry(2.5, .62, .06), k ? 0xaeb6c2 : 0x9aa3b2, 0, 0, .22 + k * .07, 1.05); m.rotation.z = k ? -.7 : .7; return m; });
      X.hilos = gr(X.intN); for (let i = 0; i < 26; i++) X.hilos.add(new T.Mesh(new T.BoxGeometry(1, .035, .035), luz(0x5fb8f0, { transparent: true, opacity: .85 }))); X.flotan = gr(X.intN); const hoja = () => { const o = new T.Group(); pz(o, new T.BoxGeometry(.7, .95, .02), 0xffffff, 0, 0, 0, 1.07); for (let k = 0; k < 4; k++) { const l = new T.Mesh(new T.PlaneGeometry(.5, .05), luz(0x8a92a0)); l.position.set(0, .3 - k * .18, .02); o.add(l); } return o; }; for (let i = 0; i < 4; i++) X.flotan.add(hoja()); { const b = new T.Group(); pz(b, new T.SphereGeometry(.42, 18, 10, 0, 7, 0, 1.57), 0xd98a3a, 0, .1, 0, 1.06); pz(b, new T.CylinderGeometry(.44, .44, .12, 18), 0x5a2e1a, 0, .04, 0, 1.05); pz(b, new T.CylinderGeometry(.47, .47, .06, 18), 0x5fc24a, 0, .13, 0, 1.05); pz(b, new T.CylinderGeometry(.42, .38, .18, 18), 0xd98a3a, 0, -.12, 0, 1.06); X.flotan.add(b); } X.flotan.add(pz(X.flotan, new T.CylinderGeometry(.06, .06, .9, 8), 0xe2453c, 0, 0, 0, 1.2)); X.brilloF = halo(16, 0xff7a1f, .9); X.brilloF.position.set(0, 5.1, -10.8); X.intN.add(X.brilloF); X.fuegoV = gr(X.intN); for (let i = 0; i < 34; i++) X.fuegoV.add(new T.Mesh(new T.ConeGeometry(.42, 1.7, 7), luz([0xffe08a, 0xffa02e, 0xff5a1f][i % 3], { transparent: true, opacity: .92 }))); }
    // --- agujero de cerca, con un níquel de canto.
    X.macro = gr(); { pz(X.macro, new T.BoxGeometry(12, 16, .5), 0xb4bfd0, 0, 4, -8, 1.01); for (let i = 0; i < 24; i++) { const l = i % 2 ? 1 : -1; const m = pz(X.macro, new T.SphereGeometry(.24, 12, 8), 0x8a92a0, l * 3.1, -2.5 + Math.floor(i / 2) * 1.15, -7.7, 1.1); m.scale.z = .5; } for (const x of [-3.1, 3.1]) { const m = new T.Mesh(new T.PlaneGeometry(.95, 18), luz(0x9aa6ba)); m.position.set(x, 4, -7.74); X.macro.add(m); } const r = new T.Mesh(raja(12, 1.9), luz(0x05080f)); r.position.set(-.1, 5.5, -7.7); r.rotation.z = .3; X.macro.add(r); const h = new T.Mesh(new T.CircleGeometry(.27, 30), luz(0x02040a)); h.position.set(-.1, 5.5, -7.69); X.macro.add(h); const b = new T.Mesh(new T.RingGeometry(.26, .36, 30), luz(0x5a6478)); b.position.set(-.1, 5.5, -7.68); X.macro.add(b);
      X.niquel = gr(X.macro); X.niquel.position.set(.1, 2.3, -5.6); const cv = document.createElement('canvas'); cv.width = cv.height = 256; const q = cv.getContext('2d'); q.fillStyle = '#d5dbe6'; q.fillRect(0, 0, 256, 256); q.lineWidth = 12; q.strokeStyle = '#7f8a9c'; q.beginPath(); q.arc(128, 128, 112, 0, 7); q.stroke(); q.fillStyle = '#5f6a7c'; q.font = '900 118px Montserrat, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('5¢', 128, 136); const tx = new T.CanvasTexture(cv); const m = conContorno(new T.Mesh(new T.CylinderGeometry(1.7, 1.7, .5, 48), [toon(0xb4bfd0), toon(0xffffff, { map: tx }), toon(0xffffff, { map: tx })]), 1.03); m.rotation.set(Math.PI / 2, Math.PI / 2, 0); X.niquel.add(m); }
    // --- superficie del mar, para la salida.
    X.mar = gr(); { X.olas = new T.Mesh(new T.PlaneGeometry(120, 90, 60, 44), toon(0x2fa8dc, { flatShading: true })); X.olas.geometry.rotateX(-Math.PI / 2); X.olas.position.z = -38; X.olasB = X.olas.geometry.attributes.position.array.slice(); X.mar.add(X.olas); for (let i = 0; i < 7; i++) { const m = pz(X.mar, new T.ConeGeometry(4 + 3 * rnd(i), 4 + 5 * rnd(i * 3), 7), i % 2 ? 0x4f9a5a : 0x6fae5a, -26 + i * 9, 1.4, -56, 1.02, { flatShading: true }); } for (let i = 0; i < 9; i++) { const n = new T.Group(); for (let k = 0; k < 4; k++) { const b = new T.Mesh(new T.SphereGeometry(1.4 + .6 * rnd(i + k), 12, 9), luz(0xffffff)); b.position.set(k * 1.6, .5 * Math.sin(k * 2), 0); b.scale.y = .65; n.add(b); } n.position.set(-24 + i * 6.5, 14 + 9 * rnd(i), -62); X.mar.add(n); } X.solM = halo(20, 0xfff2b0, .95); X.solM.position.set(-7, 19, -64); X.mar.add(X.solM); X.cub = pz(X.mar, new T.BoxGeometry(5.2, .5, 2.4), 0xffc21f, 0, -.28, 3.2, 1.02); X.espuma = gr(X.mar); for (let i = 0; i < 60; i++) X.espuma.add(conContorno(new T.Mesh(burb, toon(i % 3 ? 0xffffff : 0xbfeaff)), 1.1)); }
    // --- elefante sobre una placa de una pulgada.
    X.elef = gr(); { const gz = 0x9aa3b8, e = X.elefante = gr(X.elef); const c = pz(e, new T.SphereGeometry(1.45, 22, 16), gz, 0, 0, 0, 1.03); c.scale.set(1.25, 1, 1); for (const x of [-.85, .85]) for (const z of [-.5, .5]) { const l = pz(e, new T.CylinderGeometry(.36, .3, 1.5, 12), gz, x, -1.1, z, 1.05); l.rotation.z = x * .62; } const ca = X.cabE = gr(e); ca.position.set(-1.75, .65, .35); pz(ca, new T.SphereGeometry(.95, 20, 14), gz, 0, 0, 0, 1.04); for (const z of [-1, 1]) { const o = pz(ca, new T.CylinderGeometry(.85, .85, .12, 22), 0x7f8aa2, .25 + z * .1, .1, z * .85, 1.06); o.rotation.set(Math.PI / 2, 0, z * .5); } X.tromp = []; for (let k = 0; k < 7; k++) X.tromp.push(pz(ca, new T.SphereGeometry(.33 - .028 * k, 12, 9), gz, -.8 - k * .12, -.3 - k * .3, .1, 1.08)); for (const z of [-.05, .62]) { const o = new T.Mesh(new T.SphereGeometry(.2, 12, 10), luz(0xffffff)); o.position.set(-.62, .3, z + .25); ca.add(o); const u = new T.Mesh(new T.SphereGeometry(.09, 8, 6), luz(0x05080f)); u.position.set(-.76, .3, z + .36); ca.add(u); } const cl = pz(ca, new T.ConeGeometry(.12, .8, 8), 0xfffaf0, -.75, -.55, .55, 1.1); cl.rotation.z = 2.1;
      pz(X.elef, new T.BoxGeometry(.62, .22, .62), 0xe2453c, 0, -1.95, 0, 1.08); pz(X.elef, new T.CylinderGeometry(.2, .2, 7, 10), 0xb4bfd0, 0, -5.5, 0, 1.12); }
    // --- escotilla de rescate y cuerda.
    X.resc = gr(); { const b = pz(X.resc, new T.CylinderGeometry(2.1, 2.1, 1, 34), 0xdfe5ee, 0, 0, -.6, 1.03); b.rotation.x = Math.PI / 2; pz(X.resc, new T.TorusGeometry(1.45, .24, 12, 36), 0xe08a12, 0, 0, 0, 1.03); const h = new T.Mesh(new T.CircleGeometry(1.42, 36), luz(0xfff3c0)); X.resc.add(h); h.position.z = -.05; const q = halo(6.5, 0xffe08a, .8); q.position.z = .3; X.resc.add(q); for (const l of [-1, 1]) pz(X.resc, new T.BoxGeometry(2.6, 1.3, .08), 0x2a55c8, l * 3.6, 0, -.6, 1.03, { emissive: 0x1a3a9a, emissiveIntensity: .4 }); X.cuerda = gr(); for (let i = 0; i < 26; i++) X.cuerda.add(conContorno(new T.Mesh(new T.SphereGeometry(.09, 8, 6), luz(0xffd23f)), 1.3)); }
    X.hemi = new T.HemisphereLight(0xffffff, 0x406080, .6); X.dir = new T.DirectionalLight(0xffffff, .75); X.dir.position.set(-4, 7, 7); X.escena.add(X.hemi, X.dir);
    X.grupos = [X.fosa, X.pez, X.sub, X.burb, X.nieve, X.nave, X.gas, X.llama, X.arco, X.tierra, X.aire, X.trozos, X.est, X.intS, X.intN, X.macro, X.mar, X.elef, X.resc, X.cuerda];
  }
  function fuga(lugar, local, t) {
    if (!X.escena) crearFuga();
    const [zona, que = ''] = lugar.split('_'), ver = (...o) => o.forEach((x) => { x.visible = true; }); X.grupos.forEach((o) => { o.visible = false; });
    let cx = 0, cy = 2.6, cz = 7.2, mx = 0, my = 3.4, mz = -7, rz = 0, tiembla = .01;
    const tono = (c, niebla, a, b, hi, di, dc = 0xffffff) => { X.escena.background = X.cielos[c]; X.escena.fog.color.set(niebla); X.escena.fog.near = a; X.escena.fog.far = b; X.hemi.intensity = hi; X.dir.intensity = di; X.dir.color.set(dc); };
    const orbita = (x, y, z, r, g = 0) => { tono('espacio', 0x000000, 200, 400, .5, .95); ver(X.tierra, X.aire); X.tierra.position.set(x, y, z); X.tierra.scale.setScalar(r); X.tierra.rotation.set(.5, 1.2 + g + t * .02, .2); X.aire.position.set(x, y, z - r * .3); X.aire.scale.setScalar(r * 2.75); };
    const sube = (n, vel, x0, y0, z0, ab) => { ver(X.burb); X.burb.children.forEach((m, i) => { m.visible = i < n; const q = (t * vel * (.6 + .6 * rnd(i)) + rnd(i * 3)) % 1; m.position.set(x0 + (rnd(i * 5) - .5) * ab * (.4 + q) + .2 * Math.sin(t * 3 + i), y0 + q * 8, z0 + (rnd(i * 7) - .5) * 2); m.scale.setScalar((.05 + .17 * rnd(i * 9)) * Math.min(1, q * 8)); }); };
    const nieve = (v = .4) => { ver(X.nieve); X.nieve.children.forEach((m, i) => { m.position.set((rnd(i * 3) - .5) * 11 + .3 * Math.sin(t + i), (((rnd(i * 5) * 11 - t * v * (.6 + rnd(i))) % 11) + 11) % 11, 2 - rnd(i * 7) * 10); }); };
    const resetSub = () => { const s = X.sub, u = s.userData; s.scale.setScalar(1); s.rotation.set(0, 0, 0); u.pe.visible = true; u.pe.position.set(0, 0, 0); u.pe.rotation.set(0, 0, 0); u.r.visible = false; u.h.rotation.x = t * 7; u.v.forEach((w) => w.material.color.set(0xbff4ff)); ver(s); return [s, u]; };
    const resetNave = () => { const n = X.nave, u = n.userData; n.scale.setScalar(1); n.rotation.set(0, 0, 0); u.r.visible = false; for (const p of [u.s, u.ca]) { p.position.set(0, 0, 0); p.rotation.set(0, 0, 0); p.visible = true; } ver(n); return [n, u]; };
    if (zona === 'fosa') {
      tono('fosa', 0x04202f, 9, 38, .55, .75, 0xcfefff);
      if (que === 'grieta') { ver(X.fosa, X.pez); const [s, u] = resetSub(), g = ease(local / 1.5), p = Math.max(0, Math.sin(local * 5.2)) ** 6; s.position.set(.25, 3.55 - .10 * local, -3.3); s.rotation.set(.12 + .03 * Math.sin(t * 13), .62 - .07 * local, .10 + .05 * Math.sin(t * 2.3)); s.scale.set(.86 + .03 * p, .86 - .09 * p - .05 * g, .86); u.r.visible = true; u.r.scale.set(.8 + .55 * g, .95 + .7 * g, 1); u.v.forEach((w, i) => w.material.color.set(rnd(Math.floor(t * 12) + i) > .45 ? 0xfff0a0 : 0x3a2a10)); nieve(-.5);
        ver(X.burb); X.burb.children.forEach((m, i) => { const q = (t * (.8 + .7 * rnd(i)) + rnd(i * 3)) % 1, a = i * 2.4; m.visible = true; m.visible = i < 70; m.position.set(.9 + 2.6 * q * rnd(i * 7) + .3 * Math.cos(a) * q, 3.2 + q * q * 5.5 + Math.sin(a) * .8 * q, -2.1 + 1.6 * q * rnd(i * 5)); m.scale.setScalar((.05 + .16 * rnd(i * 9)) * Math.min(1, q * 6)); }); X.pez.position.x = 3.3 - .3 * local; tiembla = .05; my = 3.2; cz = 7 - .25 * local; }
      else if (que === 'chorro') { // dentro del submarino: chorro que cruza la cabina y agua que sube
        tono('fosa', 0x04202f, 12, 60, .55, .75, 0xffe2b0); ver(X.intS); const pu = .5 + .5 * Math.sin(t * 9); X.alarma.material.opacity = .25 + .65 * pu; X.hemi.color.set(0xffffff); const c = X.chorro, l = Math.min(1, local / .12 + .15); c.rotation.set(.62, 0, -1.72 + .02 * Math.sin(t * 40)); c.scale.set(1 + .12 * Math.sin(t * 47), l, 1 + .12 * Math.cos(t * 43));
        X.salpica.children.forEach((m, i) => { const q = (t * (1.5 + rnd(i)) + rnd(i * 3)) % 1, a = i * 2.4; if (i % 3) m.position.set(3.4 - 2.6 * q * rnd(i * 5), 3.9 + 3.2 * q * (rnd(i * 7) - .25) - 4 * q * q + .5 * Math.sin(a), -2.6 + 2.8 * q * (rnd(i * 9) - .3)); else m.position.set(-2.7 + 2 * q, 5.2 + Math.sin(a) * 1.4 * q - q, -5.3 + 2 * q + Math.cos(a) * q); m.scale.setScalar((.07 + .17 * rnd(i * 11)) * (1 - q * .6)); });
        X.piso.position.y = .1 + .22 * local; const v = X.piso.geometry.attributes.position, b = X.pisoB; for (let i = 0; i < v.count; i++) v.setZ(i, .16 * Math.sin(b[i * 3] * 1.6 + t * 5) + .14 * Math.sin(b[i * 3 + 1] * 1.4 - t * 6)); v.needsUpdate = true; X.intS.children.forEach((m) => { if (m.userData.ag) m.rotation.z = -1.2 + .4 * Math.sin(t * 23 + m.position.y); }); tiembla = .07; my = 3.7; rz = .02 * Math.sin(t * 3); }
      else if (que === 'pesas') { // las pesas caen y el submarino sale hacia arriba
        const g = Math.max(0, local - 1.0), y = 1.5 * g * g; tono(g > .8 ? 'agua' : 'fosa', g > .8 ? 0x1a6a98 : 0x04202f, 9, 38, .6, .8, 0xdff4ff); ver(X.fosa); X.fosa.position.y = -y * 1.4; const [s, u] = resetSub(); s.position.set(.1, 3.7 + .7 * ease(g), -3.8); s.rotation.set(.04, -.38 + .1 * local, .05 * Math.sin(t * 2) - .16 * ease(g)); s.scale.setScalar(.74); u.pe.position.y = -4.2 * g * g - .02; u.pe.rotation.z = .35 * g; nieve(1 + 6 * Math.min(1, g)); sube(g > 0 ? 70 : 18, .7, .1, 0, -3.4, 4); tiembla = g > 0 ? .05 * Math.exp(-g * 3) : .01; my = 3.3; }
      else if (que === 'sube') { // salta a la superficie, con sol
        tono('dia', 0xd6f0ff, 40, 110, .7, .85); ver(X.mar); const [s, u] = resetSub(), f = ease(local / .55); u.pe.visible = false; s.position.set(.3, mezcla1(-2, 1.5, f) + 1.5 * Math.sin(Math.min(1, local / .9) * Math.PI) + .15 * Math.sin(t * 2.4), -8.4); s.rotation.set(0, -.35, .38 * (1 - ease(local / 1.1)) + .04 * Math.sin(t * 2)); s.scale.setScalar(1.12); const v = X.olas.geometry.attributes.position, b = X.olasB; for (let i = 0; i < v.count; i++) v.setY(i, .4 * Math.sin(b[i * 3] * .5 + t * 2) + .35 * Math.sin(b[i * 3 + 2] * .45 - t * 1.6) + .3 * rnd(i)); v.needsUpdate = true;
        X.espuma.children.forEach((m, i) => { const q = Math.min(1.4, local * (.8 + .5 * rnd(i))), a = i * 2.4; m.position.set(.3 + Math.cos(a) * (2 + 3.4 * q), .3 + (3 + 6 * rnd(i * 3)) * q - 6.5 * q * q, -8 + Math.sin(a) * 2.6); m.scale.setScalar((.16 + .3 * rnd(i * 5)) * Math.max(.01, 1.2 - q * .8)); }); my = 3.6; cy = 2.4; }
      else if (que === 'elefante') { ver(X.fosa, X.elef, X.pez); nieve(); sube(20, .4, 0, 0, -5, 9); const f = Math.min(1, local / .55), b = f < 1 ? 7 * (1 - f * f) : 0, e = local > .55 ? Math.exp(-(local - .55) * 4) * Math.cos((local - .55) * 22) : 0; X.elef.scale.setScalar(.72); X.elef.position.set(.35, 5.35, -5.4); X.elefante.position.set(0, b - .12 * e, 0); X.elefante.scale.set(1 + .13 * e, 1 - .17 * e, 1); X.elefante.rotation.z = .09 * Math.sin(t * 5); X.elefante.rotation.y = .35; X.cabE.rotation.z = .12 * Math.sin(t * 6); X.tromp.forEach((m, k) => { m.position.x = -.8 - k * .12 - .05 * k * Math.sin(t * 4 + k * .4); }); X.pez.position.x = -3.2; tiembla = local > .55 ? .12 * Math.exp(-(local - .55) * 5) : .01; my = 3.9; X.hemi.intensity = .75; X.dir.intensity = .9; }
      else { // implosión: se arruga de golpe y queda una nube de burbujas
        ver(X.fosa); const [s, u] = resetSub(), g = local - .45, f = ease(g / .16), e = Math.max(0, g - .13); s.position.set(.15, 3.9, -3.6); s.rotation.set(.1, .5, .04 * Math.sin(t * 3) - .5 * f); s.scale.set(.8 - .5 * f, .8 - .66 * f, .8 - .56 * f); u.r.visible = true; u.r.scale.setScalar(1.8); nieve(); tiembla = g > 0 ? .28 * Math.exp(-g * 3.5) : .03; ver(X.burb); X.burb.children.forEach((m, i) => { m.visible = e > 0; const a = i * 2.4, v = ease(e / .8), h = (rnd(i * 5) - .5) * 2, r = (.8 + 3.6 * rnd(i * 3)) * v; m.position.set(.15 + Math.cos(a) * r, 3.9 + h * r * .9 + 1.6 * e * e, -3.4 + Math.sin(a) * r * .5); m.scale.setScalar(.12 + .42 * rnd(i * 9) * (1 - .3 * v)); }); my = 3.7; }
    } else {
      X.hemi.color.set(0xffffff);
      const interior = () => { tono('espacio', 0x000000, 200, 400, .62, .7); ver(X.intN); X.tv.visible = true; X.brilloF.visible = X.fuegoV.visible = false; X.cinta.forEach((m) => { m.visible = false; }); X.hilos.visible = true; X.teclas.forEach((m, i) => { m.visible = rnd(Math.floor(t * 4) + i * 7) > .3; }); X.tv.rotation.z = .05 * Math.sin(t * .4);
        X.flotan.children.forEach((o, i) => { const q = t * .5 + i * 1.7; o.position.set([-2.4, -1.1, 1.2, -2.9, 2.5, -.2][i % 6] + .4 * Math.sin(q), [3.4, 6.7, 7.0, 6, 2.6, 4.2][i % 6] + .3 * Math.cos(q * 1.3), -5.5 - i * .4); o.rotation.set(q * .7, q, q * .4); });
        X.hilos.children.forEach((m, i) => { const q = (t * (1.1 + rnd(i)) + rnd(i * 3)) % 1, a = i * 2.4, d = 3.4 * (1 - q); m.position.set(2.7 + Math.cos(a) * d * .8 - d * .5, 4.6 + Math.sin(a) * d * .75, -5.9 + d * .5); m.rotation.z = a + (Math.cos(a) < -.2 ? .1 : 0); m.scale.x = .35 + .8 * q; m.material.opacity = .9 * q; }); my = 4; };
      if (que === 'grieta') { orbita(-1, -12.5, -26, 15); const [n, u] = resetNave(); n.position.set(-.2, 3.9 + .1 * Math.sin(t * 2), -4.4); n.rotation.set(.12, -.25 + .12 * local, .42 + .10 * local); n.scale.setScalar(.92); u.r.visible = true; ver(X.gas, X.trozos); X.gas.children.forEach((m, i) => { const q = (t * (1.1 + .5 * rnd(i)) + i / 46) % 1, a = i * 2.4; m.position.set(.7 + 3.6 * q + Math.cos(a) * .7 * q, 2.9 - .9 * q + Math.sin(a) * .8 * q, -3.0 + 1.6 * q); m.scale.setScalar(.06 + .42 * q); m.material.opacity = .85 * (1 - q); }); X.trozos.children.forEach((m, i) => { m.visible = i < 9; const q = (t * .45 + i / 9) % 1; m.position.set(.8 + 4.5 * q, 2.8 - 1.6 * q + 1.6 * (rnd(i) - .5) * q, -2.8 + 2 * q); m.rotation.set(t * 3 + i, t * 2, i); m.scale.setScalar(.3); }); my = 3.4; tiembla = .02; }
      else if (que === 'moneda') { tono('espacio', 0x000000, 200, 400, .6, .75); ver(X.macro, X.gas); const f = ease(local / .5); X.niquel.position.set(mezcla1(5, .1, f), 2.35 + .06 * Math.sin(t * 3), -5.6); X.niquel.rotation.y = mezcla1(-.5, 1.42, ease((local - .75) / .7)) + .04 * Math.sin(t * 1.7); X.gas.children.forEach((m, i) => { const q = (t * 1.4 + i / 46) % 1, a = i * 2.4; m.position.set(-.1 + Math.cos(a) * 2.2 * (1 - q), 5.5 + Math.sin(a) * 2.2 * (1 - q), -7.3 + 1.2 * (1 - q)); m.scale.setScalar(.09 * (1 - q) + .02); m.material.opacity = .9 * q; }); my = 3.9; mz = -8; cy = 3.4; cz = 6.4 - .3 * local; }
      else if (que === 'fuga') { interior(); tiembla = .008; }
      else if (que === 'cinta') { interior(); X.cinta.forEach((m, k) => { const g = local - .25 - k * .33; m.visible = g > 0; m.scale.setScalar(1 + 1.6 * Math.exp(-Math.max(0, g) * 14)); }); X.hilos.visible = local < .58; tiembla = local > .25 && local < 1 ? .03 : .006; cx = 1.0 * ease(local); mx = 1.2 * ease(local); }
      else if (que === 'fuego') { interior(); X.hilos.visible = false; X.cinta.forEach((m) => { m.visible = true; m.scale.setScalar(1); }); X.brilloF.visible = X.fuegoV.visible = true; tono('espacio', 0x000000, 200, 400, .42, .7, 0xffa860); X.hemi.color.set(0xffd8c0); X.tv.visible = false; X.brilloF.scale.setScalar(8.5 + 1.2 * Math.sin(t * 19)); X.fuegoV.children.forEach((m, i) => { const q = (t * (1.7 + rnd(i)) + rnd(i * 3)) % 1; m.position.set((rnd(i * 5) - .5) * 3.2, 3.6 + 2.9 * q, -11.6 + .01 * i); m.scale.setScalar((1.7 - 1.2 * q) * Math.sqrt(Math.max(.05, 1 - ((m.position.x) / 2) ** 2)) + .05); }); tiembla = .11; rz = .02 * Math.sin(t * 17); }
      else if (que === 'estacion') { orbita(2, -13.5, -30, 16.5, .8); ver(X.est); X.est.position.set(.4 - .15 * local, 4.1, -8.4); X.est.rotation.set(.18, -.32 + .10 * local, .10); X.est.scale.setScalar(.70 + .05 * local); X.aro.scale.setScalar(1 + .22 * Math.sin(t * 8) + 2 * Math.exp(-local * 5)); my = 3.4; }
      else if (que === 'reentrada') { orbita(3, -15.5, -24, 17.5, 1.6); const [n, u] = resetNave(); u.s.visible = false; n.position.set(.1 + .1 * Math.sin(t * 31), 3.35 + .12 * Math.sin(t * 27), -3.6); n.rotation.set(.1, .2 * Math.sin(t), -.45 + .05 * Math.sin(t * 5)); n.scale.setScalar(1.15); ver(X.llama, X.arco); X.arco.position.set(-.55, 2.5, -4); X.arco.scale.setScalar(8 + .8 * Math.sin(t * 23)); X.llama.children.forEach((m, i) => { const q = (t * (1.6 + rnd(i)) + rnd(i * 3)) % 1, l = rnd(i * 5) * 2 - 1, y = -.35 + 5.6 * q, r = 1.95 * Math.sqrt(Math.min(1, q * 4 + .3)) + .5 * q, X0 = l * r, Z = Math.sqrt(1 - l * l) * (i % 2 ? .5 : -1.2); const c = Math.cos(-.45), s = Math.sin(-.45); m.position.set(.1 + X0 * c - y * s, 2.9 + X0 * s + y * c, -3.7 + Z * (q < .12 ? 1.6 : -.7)); m.scale.setScalar((.46 * (1 - q) + .07) * (.6 + .7 * rnd(i * 7))); m.rotation.set(t * 5 + i, i, 0); }); tiembla = .1; my = 3.5; rz = .04 * Math.sin(t * 7); }
      else if (que === 'rompe') { orbita(-2, -12.5, -26, 15, .4); const [n, u] = resetNave(), g = local - 1.55, f = Math.max(0, g); n.position.set(0, 3.8, -4.8); n.rotation.set(.1, .25 + .1 * local, .3 + .06 * local); u.r.visible = true; u.r.scale.setScalar(1 + .5 * ease(local)); if (g > 0) { u.s.position.set(-2.4 * f, -1.7 * f, .6 * f); u.s.rotation.set(1.2 * f, 0, 1.5 * f); u.ca.position.set(2.0 * f, 2.0 * f, 0); u.ca.rotation.set(-f, f, -1.7 * f); ver(X.arco); X.arco.position.set(0, 3.7, -3.5); X.arco.scale.setScalar(Math.max(.01, 14 * Math.exp(-f * 3.2))); } ver(X.trozos); X.trozos.children.forEach((m, i) => { m.visible = g > 0; const a = i * 2.4, r = (1.5 + 5 * rnd(i)) * ease(f / 1.6); m.position.set(Math.cos(a) * r, 3.7 + Math.sin(a) * r * 1.1, -4.4 + 3 * (rnd(i * 3) - .3) * ease(f)); m.rotation.set(t * 2 + i, t * 3 * rnd(i), i); m.scale.setScalar(.75); }); tiembla = g > 0 ? .25 * Math.exp(-g * 3.4) : .015; my = 3.4; }
      else if (que === 'abierta' || que === 'rescate') { orbita(que === 'rescate' ? 3 : -3, -9.5, -27, 14, que === 'rescate' ? 2.2 : 1.2); ver(X.trozos); X.trozos.children.forEach((m, i) => { m.visible = i < (que === 'rescate' ? 12 : 26); const a = i * 2.4 + t * .08, r = 2.6 + 3.4 * rnd(i); m.position.set(Math.cos(a) * r, 4 + Math.sin(a) * r * 1.2, -6 - 7 * rnd(i * 3)); m.rotation.set(t + i, t * .8 * rnd(i), i); m.scale.setScalar(.7); });
        if (que === 'rescate') { ver(X.resc, X.cuerda); const f = ease(local / 1.2), x = mezcla1(-5, -1.1, f), y = 6.2 + .1 * Math.sin(t * 2); X.resc.position.set(x, y, -6.5); X.resc.rotation.set(.12, .4 - .15 * f, .08 * Math.sin(t)); const l = ease((local - .45) / .6); X.cuerda.children.forEach((m, i) => { const q = i / 25 * l; m.position.set(mezcla1(x, .35, q) + .25 * Math.sin(q * 9 + t * 4) * (1 - l * .7), mezcla1(y, 2.6, q) - .5 * Math.sin(q * Math.PI), mezcla1(-6.2, -.6, q)); }); } my = 3.9; }
    }
    if (zona !== 'fosa' || que !== 'pesas') X.fosa.position.y = 0;
    const s = Math.sin(t * 51) * tiembla; X.camara.position.set(cx + s + .22 * Math.sin(t * .8), cy + s * .7, cz - local * .16); X.camara.lookAt(mx, my, mz); if (rz) X.camara.rotateZ(rz); return X;
  }

  // ---------------------------------------------------------------- tamaño: Orion de 60 pies y Lyra como una hormiga (video 23)
  // Los personajes van DENTRO de la escena 3D (láminas con PERS3D), para que casas, gotas, olas y hierba los tapen; motor.js no los repite.
  // tam_gigante, _crac (se le doblan las piernas), _mil (mil Oriones apilados), _hueso, _lluvia, _tropieza, _golpe, _mar, _flota (ballena), _manana;
  // tam_hormiga, _guisante, _lanza, _gota, _atrapada, _salto, _aterriza, _pluma, _noche, _frio; tam_dedo (los dos juntos).
  const Z = {};
  function crearTamano() {
    if (!P.escena) crearPlaneta();
    Z.escena = new T.Scene(); Z.camara = new T.PerspectiveCamera(46, 9 / 16, .1, 300); Z.escena.fog = new T.Fog(0xcfe9ff, 20, 90);
    Z.cielos = { dia: cielo('#2f8fe8', '#dff3ff'), polvo: cielo('#5a8fc4', '#ffd9a8'), lluvia: cielo('#3a4c66', '#93a9bd'), hierba: cielo('#bfe86a', '#2f7d3a'), nocheH: cielo('#0a1640', '#123a3a'), atardecer: cielo('#2a2a6e', '#ff9a5a'), nocheM: cielo('#050a24', '#1f4a86'), alba: cielo('#4f9be8', '#ffd08a') };
    const gr = (p = Z.escena) => { const o = new T.Group(); p.add(o); return o; }, pz = (p, geo, col, x, y, z, b = 1.05, ex = {}) => { const m = b ? conContorno(new T.Mesh(geo, toon(col, ex)), b) : new T.Mesh(geo, toon(col, ex)); m.position.set(x, y, z); p.add(m); return m; };
    const luz = (col, ex = {}) => new T.MeshBasicMaterial(Object.assign({ color: col, fog: false }, ex));
    // Lámina con un personaje: los pies quedan en el origen.
    const fig = (id) => { const c = document.createElement('canvas'); c.width = 1200; c.height = 1800; const tx = new T.CanvasTexture(c); tx.generateMipmaps = false; tx.minFilter = T.LinearFilter; const ge = new T.PlaneGeometry(3.7333, 5.6); ge.translate(0, 2.5, 0); const m = new T.Mesh(ge, new T.MeshBasicMaterial({ map: tx, transparent: true, alphaTest: .04, fog: false })); m.userData = { c, tx, id, g: c.getContext('2d') }; Z.escena.add(m); return m; };
    Z.orion = fig(1); Z.lyra = fig(2);
    // --- ciudad con calle
    Z.ciudad = gr(); { const s = new T.Mesh(new T.PlaneGeometry(120, 140), toon(0x9fb08a)); s.rotation.x = -Math.PI / 2; s.position.z = -40; Z.ciudad.add(s); const c = new T.Mesh(new T.PlaneGeometry(6.4, 140), toon(0x59606e)); c.rotation.x = -Math.PI / 2; c.position.set(0, .01, -40); Z.ciudad.add(c);
      for (const x of [-3.9, 3.9]) pz(Z.ciudad, new T.BoxGeometry(1.4, .16, 140), 0xcfd3da, x, .06, -40, 0); for (let i = 0; i < 22; i++) { const l = new T.Mesh(new T.PlaneGeometry(.18, 1.4), luz(0xffe9a0)); l.rotation.x = -Math.PI / 2; l.position.set(0, .03, 4 - i * 3); Z.ciudad.add(l); }
      Z.casas = []; for (let i = 0; i < 12; i++) { const h = casa(i), l = i % 2 ? 1 : -1; h.position.set(l * (5.9 + .5 * rnd(i)), 0, 1.5 - Math.floor(i / 2) * 3.1); h.rotation.y = -l * .75; h.scale.setScalar(1.15); h.userData.p = h.position.clone(); Z.ciudad.add(h); Z.casas.push(h); }
      for (let i = 0; i < 16; i++) { const e = edificio(i), l = i % 2 ? 1 : -1; e.scale.set(1.5, 1.35, 1.5); e.position.x = l * (8.5 + 3 * rnd(i * 5)); e.position.y *= 1.35; e.position.z = -16 - Math.floor(i / 2) * 4; Z.ciudad.add(e); } for (let i = 0; i < 7; i++) { const e = edificio(i + 30); e.scale.set(2, 1.6, 1.5); e.position.set(-14 + i * 4.6, e.position.y * 1.6, -52); Z.ciudad.add(e); }
      for (let i = 0; i < 10; i++) { const a = arbol(i), l = i % 2 ? 1 : -1; a.position.set(l * 4.7, 0, 3 - Math.floor(i / 2) * 4.4); a.scale.setScalar(1.2); Z.ciudad.add(a); } Z.autos = []; for (let i = 0; i < 6; i++) { const a = auto(i); a.scale.setScalar(.95); Z.ciudad.add(a); Z.autos.push(a); } Z.farol = farola(); Z.ciudad.add(Z.farol); }
    const raja = (n, esc) => { const s = new T.Shape(), a = [], b = []; for (let i = 0; i <= n; i++) { const x = (i / n - .5) * 2, y = (rnd(i * 3 + n) - .5) * .4, w = .07 * (1 - Math.abs(x)) + .012; a.push([x, y + w]); b.push([x, y - w]); } a.concat(b.reverse()).forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x * esc, y * esc)); return new T.ShapeGeometry(s); };
    Z.grietas = gr(); for (let i = 0; i < 9; i++) { const m = new T.Mesh(raja(9, 1.6 + rnd(i)), luz(0x15121c)), a = i / 9 * 6.283; m.rotation.set(-Math.PI / 2, 0, a); m.position.set(Math.cos(a) * 1.7, .05 + i * .002, -Math.sin(a) * 1.7); Z.grietas.add(m); }
    Z.trozos = gr(); for (let i = 0; i < 60; i++) pz(Z.trozos, i % 3 ? new T.BoxGeometry(.3 + .3 * rnd(i), .22 + .2 * rnd(i * 3), .3) : new T.TetrahedronGeometry(.32), [0xb0563c, 0x7f8794, 0xd8c7a8, 0x59606e][i % 4], 0, 0, 0, 1.1);
    Z.polvo = gr(); for (let i = 0; i < 34; i++) Z.polvo.add(new T.Mesh(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial({ color: [0xe9d9bf, 0xd8c3a2, 0xf6ebd6][i % 3], transparent: true, opacity: .8, depthWrite: false, fog: false })));
    Z.chispa = gr(); { const est = (r, col) => { const s = new T.Shape(); for (let i = 0; i < 22; i++) { const q = i % 2 ? r * .52 : r * (1 + .25 * rnd(i)), a = i / 22 * 6.283; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } return new T.Mesh(new T.ShapeGeometry(s), luz(col, { depthTest: false })); }; [[1.12, 0x0a0712], [1, 0xffd23f], [.62, 0xffffff]].forEach(([r, c], k) => { const m = est(r, c); m.position.z = k * .01; m.renderOrder = 20 + k; Z.chispa.add(m); }); }
    // --- mil Oriones: 10 x 10 x 10
    Z.mil = new T.InstancedMesh((() => { const q = new T.PlaneGeometry(3.7333, 5.6); q.translate(0, 2.5, 0); return q; })(), new T.MeshBasicMaterial({ map: Z.orion.userData.tx, alphaTest: .5, side: T.DoubleSide, fog: false }), 1000); Z.mil.frustumCulled = false; Z.escena.add(Z.mil); Z.milC = fig(1); Z.mil.material.map = Z.milC.userData.tx;
    // --- hueso y losa
    Z.hueso = gr(); { const col = 0xe2d6b6, ex = {}; Z.hA = gr(Z.hueso); Z.hB = gr(Z.hueso); for (const [g, s] of [[Z.hA, -1], [Z.hB, 1]]) { const c = pz(g, new T.CylinderGeometry(.62, .62, 2.5, 26), col, 0, s * 1.2, 0, 1.05, ex); c.scale.x = 1; for (const x of [-.55, .55]) pz(g, new T.SphereGeometry(.78, 24, 18), col, x, s * 2.7, 0, 1.05, ex); }
      Z.hR = gr(Z.hueso); for (const [a, e, y] of [[.3, .8, .1], [-.9, .55, .35], [1.1, .5, -.4]]) { const m = new T.Mesh(raja(9, e), luz(0x15121c)); m.rotation.z = a; m.position.set(0, y, .68); Z.hR.add(m); }
      const rot = (txt, w, h, fondo, tinta) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = fondo; g.fillRect(0, 0, w, h); g.fillStyle = tinta; g.font = `900 ${h * .72}px Montserrat, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h * .54); return new T.CanvasTexture(c); };
      Z.losa = conContorno(new T.Mesh(new T.BoxGeometry(5, 1.7, 2.4), [0, 0, 0, 0, 1, 0].map((k) => k ? toon(0xffffff, { map: rot('1,000×', 640, 218, '#8f97a8', '#1a1420') }) : toon(0x8f97a8))), 1.03); Z.hueso.add(Z.losa); }
    // --- hierba gigante (el mundo a tamaño de hormiga)
    Z.hierba = gr(); { const g = new T.PlaneGeometry(60, 50, 40, 34); g.rotateX(-Math.PI / 2); const v = g.attributes.position; for (let i = 0; i < v.count; i++) { v.setZ(i, v.getZ(i) - 14); v.setY(i, .28 * rnd(i) * Math.min(1, Math.hypot(v.getX(i), v.getZ(i)) / 4)); } g.computeVertexNormals(); Z.hierba.add(new T.Mesh(g, toon(0x8a6238, { flatShading: true })));
      Z.hojas = []; for (let i = 0; i < 74; i++) { const f = i < 14 ? 0 : 1, z = f ? -5 - 17 * rnd(i) : -1.5 - 2.5 * rnd(i), l = i % 2 ? 1 : -1, x = f ? (rnd(i * 3) - .5) * 30 : l * (3.1 + 2.6 * rnd(i * 5)), H = 7 + 9 * rnd(i * 7), c = new T.ConeGeometry(.36 + .3 * rnd(i * 9), H, 6, 9); c.translate(0, H / 2, 0); const q = c.attributes.position, b = (rnd(i * 11) - .5) * 5; for (let k = 0; k < q.count; k++) { const y = q.getY(k) / H; q.setXYZ(k, q.getX(k) + b * y * y, q.getY(k), q.getZ(k) * .35); } c.computeVertexNormals(); const m = pz(Z.hierba, c, [0x4fb548, 0x3a9a40, 0x6fce56, 0x2f8a44][i % 4], x, -.1, z, 0); m.userData.b = b; Z.hojas.push(m); const t2 = new T.Mesh(c, tintaMat); t2.scale.set(1.16, 1.01, 1.5); m.add(t2); }
      for (let i = 0; i < 16; i++) { const r = roca(.35 + .7 * rnd(i), i, [0xa79c90, 0x8a8078, 0xc4b8a4][i % 3], 1.05); r.position.set((i % 2 ? 1 : -1) * (2.2 + 6 * rnd(i * 3)), .1, 1 - 9 * rnd(i * 5)); Z.hierba.add(r); }
      Z.margarita = gr(Z.hierba); Z.margarita.position.set(-2.6, 0, -9); const ta = pz(Z.margarita, new T.CylinderGeometry(.22, .3, 11, 10), 0x4fa548, 0, 5.5, 0, 1.2); for (let i = 0; i < 12; i++) { const p = pz(Z.margarita, new T.SphereGeometry(1, 14, 10), 0xffffff, 0, 11, 0, 1.05); p.scale.set(.5, 1.5, .18); const a = i / 12 * 6.283; p.position.set(Math.sin(a) * 1.7, 11 + Math.cos(a) * 1.7, 0); p.rotation.z = -a; } const ce = pz(Z.margarita, new T.SphereGeometry(.95, 20, 14), 0xffc21f, 0, 11, .15, 1.05); ce.scale.z = .5;
      Z.bokeh = gr(Z.hierba); for (let i = 0; i < 22; i++) { const s = halo(2.5 + 3 * rnd(i), 0xf6ffb0, .28); s.position.set((rnd(i * 3) - .5) * 26, 3 + 13 * rnd(i * 5), -22); Z.bokeh.add(s); } }
    // Hormiga
    const hormiga = () => { const o = new T.Group(), c = 0x9a3a22; const ab = pz(o, new T.SphereGeometry(.72, 20, 14), 0x7a2a1a, -1.45, 1.0, 0, 1.05); ab.scale.set(1.3, 1, 1); pz(o, new T.SphereGeometry(.42, 16, 12), c, -.3, .95, 0, 1.06); const ca = new T.Group(); ca.position.set(.65, 1.25, 0); o.add(ca); pz(ca, new T.SphereGeometry(.56, 20, 14), c, 0, 0, 0, 1.05); for (const z of [-.34, .34]) { const e = new T.Mesh(new T.SphereGeometry(.2, 12, 10), luz(0xffffff)); e.position.set(.32, .16, z); ca.add(e); const p = new T.Mesh(new T.SphereGeometry(.11, 10, 8), luz(0x0a0712)); p.position.set(.45, .16, z + Math.sign(z) * .06); ca.add(p); const an = pz(ca, new T.CylinderGeometry(.045, .045, 1, 6), c, .45, .75, z, 1.3); an.rotation.z = -.6; pz(ca, new T.SphereGeometry(.1, 8, 6), c, .74, 1.17, z, 1.15); const m = pz(ca, new T.ConeGeometry(.12, .4, 5), 0x4a1a12, .55, -.25, z * .5, 1.15); m.rotation.z = -1.7; }
      const pt = []; for (let k = 0; k < 6; k++) { const s = k % 2 ? 1 : -1, p = new T.Group(); p.position.set(-.75 + Math.floor(k / 2) * .45, .9, s * .3); o.add(p); const a = pz(p, new T.CylinderGeometry(.075, .06, 1.25, 6), 0x7a2a1a, 0, -.42, s * .42, 1.25); a.rotation.x = -s * .8; pt.push(p); } o.userData = { ca, pt }; return o; };
    Z.hormigas = gr(); for (let i = 0; i < 4; i++) Z.hormigas.add(hormiga());
    Z.guisante = gr(); { pz(Z.guisante, new T.SphereGeometry(1.35, 36, 26), 0x6fd03c, 0, 0, 0, 1.035, { emissive: 0x1f5a10, emissiveIntensity: .5 }); const b = new T.Mesh(new T.CircleGeometry(.3, 20), luz(0xe6ffc4, { transparent: true, opacity: .9 })); b.position.set(-.5, .6, 1.13); b.rotation.set(-.4, -.4, 0); Z.guisante.add(b); pz(Z.guisante, new T.SphereGeometry(.17, 10, 8), 0x3a7a1c, .55, .95, .8, 1.1); }
    // Gota: lámina con borde brillante, siempre de cara.
    { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), q = g.createRadialGradient(220, 200, 40, 256, 256, 250); q.addColorStop(0, 'rgba(190,238,255,.10)'); q.addColorStop(.62, 'rgba(90,190,250,.26)'); q.addColorStop(.88, 'rgba(40,130,230,.62)'); q.addColorStop(1, 'rgba(190,240,255,.95)'); g.beginPath(); g.arc(256, 256, 244, 0, 7); g.fillStyle = q; g.fill(); g.lineWidth = 9; g.strokeStyle = '#0a1a3a'; g.stroke(); g.lineCap = 'round'; g.lineWidth = 22; g.strokeStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.arc(256, 256, 196, 3.5, 4.35); g.stroke(); g.beginPath(); g.arc(256, 256, 196, 4.55, 4.68); g.stroke(); g.lineWidth = 12; g.strokeStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(256, 256, 205, .4, 1.2); g.stroke();
      Z.texGota = new T.CanvasTexture(c); Z.gota = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ map: Z.texGota, transparent: true, depthWrite: false, fog: false })); Z.gota.renderOrder = 6; Z.escena.add(Z.gota); }
    Z.lluvia = gr(); for (let i = 0; i < 130; i++) { const m = new T.Mesh(new T.PlaneGeometry(.045, 1.1), luz(0xd8f0ff, { transparent: true, opacity: .75 })); Z.lluvia.add(m); }
    Z.gotas = gr(); for (let i = 0; i < 9; i++) { const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ map: Z.texGota, transparent: true, depthWrite: false, fog: false })); Z.gotas.add(m); }
    // --- cañón de rascacielos y acera
    Z.torres = gr(); for (let i = 0; i < 14; i++) { const l = i % 2 ? 1 : -1, H = 60, tx = ventanas(5, 9, ['#c9d6e8', '#e8d7c3', '#b9c7d9', '#d8c9e6'][i % 4]); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(1, 3); const m = conContorno(new T.Mesh(new T.BoxGeometry(6, H, 5), toon(0xffffff, { map: tx })), 1.01); m.position.set(l * (7.4 + 1.2 * rnd(i)), -H / 2 - 3 + 7 * rnd(i * 3), 2 - Math.floor(i / 2) * 6.2); Z.torres.add(m); }
    { const c = new T.Mesh(new T.PlaneGeometry(9, 90), toon(0x59606e)); c.rotation.x = -Math.PI / 2; c.position.set(0, -58, -20); Z.torres.add(c); for (let i = 0; i < 22; i++) { const l = new T.Mesh(new T.PlaneGeometry(.4, 2.4), luz(0xffe9a0)); l.rotation.x = -Math.PI / 2; l.position.set(0, -57.9, 14 - i * 4); Z.torres.add(l); const a = auto(i); a.scale.setScalar(1.7); a.position.set(i % 2 ? 2.2 : -2.2, -58, 12 - i * 4.4); Z.torres.add(a); } Z.cornisa = pz(Z.torres, new T.BoxGeometry(5, .6, 3), 0xe0d2bb, -3.4, -.4, -1.5, 1.03); }
    Z.acera = gr(); { const s = new T.Mesh(new T.PlaneGeometry(80, 80), toon(0xc4c8cf)); s.rotation.x = -Math.PI / 2; s.position.z = -20; Z.acera.add(s); for (let i = 0; i < 6; i++) { const l = new T.Mesh(new T.PlaneGeometry(80, .28), luz(0x7f8794)); l.rotation.x = -Math.PI / 2; l.position.set(0, .02, -3 - i * 9); Z.acera.add(l); } for (let i = 0; i < 9; i++) { const e = edificio(i + 11); e.scale.set(4, 5 + 2 * rnd(i), 3); e.position.set(-24 + i * 6, 0, -48); e.position.y = (3 + rnd((i + 11) * 7) * 6) / 2 * e.scale.y; Z.acera.add(e); }
      const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#d98a4a'; g.fillRect(0, 0, 256, 256); g.lineWidth = 12; g.strokeStyle = '#8a4a1c'; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke(); g.fillStyle = '#8a4a1c'; g.font = '900 130px Montserrat, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1¢', 128, 136); const tx = new T.CanvasTexture(c); Z.moneda = conContorno(new T.Mesh(new T.CylinderGeometry(2.5, 2.5, .4, 48), [toon(0xc4743a), toon(0xffffff, { map: tx }), toon(0xffffff, { map: tx })]), 1.03); Z.moneda.position.set(3.1, 1.9, -5); Z.moneda.rotation.set(1.25, 1.57, 0, 'XYZ'); Z.acera.add(Z.moneda); const t2 = gr(Z.acera); t2.position.set(-4.2, 0, -7); const cl = pz(t2, new T.CylinderGeometry(2.2, 2.2, .9, 36), 0xe2453c, 0, .5, 0, 1.03); for (let k = 0; k < 20; k++) { const a = k / 20 * 6.283; pz(t2, new T.BoxGeometry(.4, .9, .3), 0xc4342c, Math.cos(a) * 2.25, .45, Math.sin(a) * 2.25, 1.05).rotation.y = -a; } for (let i = 0; i < 14; i++) { const r = roca(.14 + .22 * rnd(i), i, 0x9a9690, 1.08); r.position.set((rnd(i * 3) - .5) * 12, .1, 2 - 8 * rnd(i * 5)); Z.acera.add(r); } }
    // Semillas de diente de león
    Z.semillas = gr(); for (let i = 0; i < 7; i++) { const s = gr(Z.semillas); pz(s, new T.CylinderGeometry(.035, .035, 2, 6), 0xf4f0e0, 0, -1, 0, 1.5); const q = pz(s, new T.SphereGeometry(.13, 8, 8), 0x8a5a2a, 0, -2.1, 0, 1.15); q.scale.y = 2; for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283, m = new T.Mesh(new T.CylinderGeometry(.02, .02, 1.3, 4), luz(0xffffff)); m.position.set(Math.cos(a) * .52, .32, Math.sin(a) * .52); m.rotation.set(Math.sin(a) * 1.0, 0, -Math.cos(a) * 1.0); s.add(m); const b = halo(.5, 0xffffff, .8); b.position.set(Math.cos(a) * 1.05, .66, Math.sin(a) * 1.05); s.add(b); } }
    // --- termómetro y hielo
    Z.termo = gr(); { pz(Z.termo, new T.CapsuleGeometry(.42, 4.6, 8, 18), 0xf4f8ff, 0, 3, 0, 1.06); pz(Z.termo, new T.SphereGeometry(.72, 22, 16), 0xf4f8ff, 0, .4, 0, 1.05); const b = new T.Mesh(new T.SphereGeometry(.5, 18, 14), luz(0xe2453c)); b.position.set(0, .4, .4); Z.termo.add(b); const g = new T.PlaneGeometry(.34, 1); g.translate(0, .5, 0); Z.merc = new T.Mesh(g, luz(0xe2453c)); Z.merc.position.set(0, .6, .5); Z.termo.add(Z.merc); Z.bulbo = b; for (let k = 0; k < 7; k++) { const l = new T.Mesh(new T.PlaneGeometry(k % 2 ? .16 : .28, .05), luz(0x1a1420)); l.position.set(.3, 1.5 + k * .6, .46); Z.termo.add(l); } }
    Z.hielo = gr(); for (let i = 0; i < 26; i++) { const h = .7 + 1.6 * rnd(i), m = pz(Z.hielo, new T.ConeGeometry(.2 + .18 * rnd(i * 3), h, 5), i % 2 ? 0xbfe8ff : 0xffffff, 0, 0, 0, 1.08, { flatShading: true, emissive: 0x3f8fd0, emissiveIntensity: .35 }), a = i * 2.4, r = 1.5 + 2.3 * rnd(i * 7); m.position.set(Math.cos(a) * r, h * .4, -.6 + Math.sin(a) * r * .7); m.rotation.set((rnd(i) - .5) * .5, 0, -Math.cos(a) * .4); }
    Z.luna = lunaBola(2.2); Z.escena.add(Z.luna); Z.lunaH = halo(13, 0xcfe4ff, .5); Z.escena.add(Z.lunaH); Z.solZ = halo(26, 0xfff0a8, .95); Z.escena.add(Z.solZ);
    // --- mar: olas, barco, montañas, ballena y corte de agua
    Z.mar = gr(); { Z.olas = new T.Mesh(new T.PlaneGeometry(120, 90, 70, 52), toon(0x2f8fd0, { flatShading: true })); Z.olas.geometry.rotateX(-Math.PI / 2); Z.olas.position.z = -34; Z.olasB = Z.olas.geometry.attributes.position.array.slice(); Z.mar.add(Z.olas); for (let i = 0; i < 9; i++) pz(Z.mar, new T.ConeGeometry(5 + 3 * rnd(i), 5 + 6 * rnd(i * 3), 7), i % 2 ? 0x4a5a86 : 0x3c4a74, -32 + i * 8, 1.4, -62, 1.02, { flatShading: true }); }
    Z.espuma = gr(); for (let i = 0; i < 18; i++) Z.espuma.add(new T.Mesh(new T.SphereGeometry(1, 12, 8), luz(i % 3 ? 0xffffff : 0xd4f0ff)));
    Z.barco = gr(); { const cs = new T.Shape(); cs.moveTo(-1.1, .45); cs.lineTo(1.2, .55); cs.lineTo(.8, -.25); cs.lineTo(-.85, -.25); cs.closePath(); pz(Z.barco, new T.ExtrudeGeometry(cs, { depth: .6, bevelEnabled: false }), 0xe2453c, 0, 0, -.3, 1.06); pz(Z.barco, new T.CylinderGeometry(.045, .045, 2.2, 6), 0x7a5230, 0, 1.4, 0, 1.3); const v = new T.Shape(); v.moveTo(.1, .75); v.lineTo(.1, 2.45); v.lineTo(1.15, .8); v.closePath(); Z.barco.add(new T.Mesh(new T.ShapeGeometry(v), luz(0xffffff, { side: T.DoubleSide }))); const v2 = new T.Shape(); v2.moveTo(-.1, .75); v2.lineTo(-.1, 2.1); v2.lineTo(-.95, .8); v2.closePath(); Z.barco.add(new T.Mesh(new T.ShapeGeometry(v2), luz(0xffd98a, { side: T.DoubleSide }))); }
    Z.ballena = gr(); { const az = 0x3f6fa8, c = pz(Z.ballena, new T.SphereGeometry(1, 32, 22), az, 0, 0, 0, 1.03); c.scale.set(3.4, 1.35, 1.3); const p = pz(Z.ballena, new T.SphereGeometry(1, 28, 18), 0xdfeaf6, -.55, -.42, .08, 1.0); p.scale.set(2.75, 1.05, 1.27); for (let k = 0; k < 6; k++) { const l = new T.Mesh(new T.PlaneGeometry(2.6 - k * .15, .035), luz(0x8fa9c8)); l.position.set(-1.1, -.42 - k * .16, 1.36 - k * .07); Z.ballena.add(l); } Z.cola = gr(Z.ballena); Z.cola.position.set(3.0, .15, 0); const co = pz(Z.cola, new T.ConeGeometry(.72, 2.2, 14), az, .7, .1, 0, 1.05); co.rotation.z = -Math.PI / 2 + .1; for (const s of [-1, 1]) { const f = pz(Z.cola, new T.SphereGeometry(1, 14, 10), az, 1.85, .2 + s * .42, s * .3, 1.06); f.scale.set(.42, .85, .16); f.rotation.z = -s * .6; } const al = pz(Z.ballena, new T.SphereGeometry(1, 14, 10), 0x35608f, -.9, -.95, 1.15, 1.06); al.scale.set(.45, 1.1, .16); al.rotation.z = -.7; const o = new T.Mesh(new T.CircleGeometry(.17, 16), luz(0xffffff)); o.position.set(-2.35, .02, 1.02); Z.ballena.add(o); const o2 = new T.Mesh(new T.CircleGeometry(.1, 14), luz(0x0a0712)); o2.position.set(-2.38, .02, 1.04); Z.ballena.add(o2); }
    { const g = new T.PlaneGeometry(40, 16, 80, 1); g.translate(0, -8, 0); Z.corte = new T.Mesh(g, luz(0x1f7fd0, { transparent: true, opacity: .5, depthWrite: false })); Z.corte.renderOrder = 5; Z.escena.add(Z.corte); Z.corteB = g.attributes.position.array.slice(); Z.borde = new T.Mesh(new T.PlaneGeometry(40, .14, 80, 1), luz(0xf4fcff)); Z.borde.renderOrder = 6; Z.escena.add(Z.borde); Z.bordeB = Z.borde.geometry.attributes.position.array.slice(); Z.hondo = new T.Mesh(new T.PlaneGeometry(60, 26), luz(0x0c3f86)); Z.escena.add(Z.hondo); Z.lecho = gr(); for (let i = 0; i < 14; i++) { const r = roca(1.2 + 1.4 * rnd(i), i, [0x1f5a86, 0x2a6a94, 0x17507a][i % 3], 1.04); r.position.set(-11 + i * 1.7, 0, -3 - 2 * rnd(i)); Z.lecho.add(r); } Z.peces = gr(); for (let i = 0; i < 16; i++) { const p = gr(Z.peces), b = pz(p, new T.SphereGeometry(.2, 10, 8), [0xffb02e, 0xff6a4d, 0x8fe6ff][i % 3], 0, 0, 0, 1.12); b.scale.x = 1.6; const q = pz(p, new T.ConeGeometry(.17, .3, 4), [0xffb02e, 0xff6a4d, 0x8fe6ff][i % 3], .4, 0, 0, 1.15); q.rotation.z = Math.PI / 2; } }
    Z.vapor = gr(); for (let i = 0; i < 22; i++) { const s = halo(1, 0xffffff, .5); Z.vapor.add(s); }
    // --- palma de la mano
    Z.mano = gr(); { const pi = 0xd69a72, p = pz(Z.mano, new T.SphereGeometry(1, 30, 20), pi, 0, -.62, 0, 1.03); p.scale.set(2.5, .75, 1.9); for (let k = 0; k < 4; k++) { const d = pz(Z.mano, new T.CapsuleGeometry(.42, 1.5, 8, 16), pi, -1.55 + k * 1.02, -.12, 1.55, 1.05); d.rotation.set(1.15, 0, 0); } const pu = pz(Z.mano, new T.CapsuleGeometry(.46, 1.4, 8, 16), pi, 2.75, .1, -.1, 1.05); pu.rotation.z = -.75; const mg = pz(Z.mano, new T.CylinderGeometry(1.25, 1.5, 3, 24), 0xf08a3a, -2.3, -2.6, -1, 1.03); mg.rotation.z = -.55; }
    Z.hemi = new T.HemisphereLight(0xffffff, 0x80a070, .6); Z.dir = new T.DirectionalLight(0xffffff, .75); Z.dir.position.set(-4, 8, 7); Z.escena.add(Z.hemi, Z.dir);
    Z.grupos = [Z.orion, Z.lyra, Z.ciudad, Z.grietas, Z.trozos, Z.polvo, Z.chispa, Z.mil, Z.milC, Z.hueso, Z.hierba, Z.hormigas, Z.guisante, Z.gota, Z.lluvia, Z.gotas, Z.torres, Z.acera, Z.semillas, Z.termo, Z.hielo, Z.luna, Z.lunaH, Z.solZ, Z.mar, Z.espuma, Z.barco, Z.ballena, Z.corte, Z.borde, Z.hondo, Z.lecho, Z.peces, Z.vapor, Z.mano];
  }
  function tamano(lugar, local, t) {
    if (!Z.escena) crearTamano();
    const que = lugar.slice(4), ver = (...o) => o.forEach((x) => { x.visible = true; }), lim = (x) => Math.min(Math.max(x, 0), 1), sua = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); }; Z.grupos.forEach((o) => { o.visible = false; });
    let cx = 0, cy = 2, cz = 8, mx = 0, my = 3, mz = -6, rz = 0, fov = 46, tiembla = .012; const cara = [];
    const tono = (c, niebla, a, b, hi, di, ch = 0xffffff, dc = 0xffffff) => { Z.escena.background = Z.cielos[c]; Z.escena.fog.color.set(niebla); Z.escena.fog.near = a; Z.escena.fog.far = b; Z.hemi.intensity = hi; Z.dir.intensity = di; Z.hemi.color.set(ch); Z.dir.color.set(dc); };
    // o: x, y, z, h (altura), rot, pose, mood, yaw, camina, quiebra, tinte, cara (de frente a la cámara), medio (gira por el centro)
    const pinta = (m, o) => { const u = m.userData, q = 1.5; u.g.setTransform(1, 0, 0, 1, 0, 0); u.g.clearRect(0, 0, 1200, 1800); PERS3D.dibujar(u.g, CAST[u.id], 600, (1200 - .3 * 214.286) * q, 2.14286 * q, { pose: o.pose, mood: o.mood || 'neutral', t, yaw: o.yaw, camina: o.camina, quiebra: o.quiebra, sombra: false, hd: 1.5 }); u.tx.needsUpdate = true; m.visible = true; const e = o.h / 4.1; m.scale.set(e, e, 1); const r = o.rot || 0, d = o.medio ? o.h * .5 : 0; m.position.set(o.x + Math.sin(r) * d, o.y + d - Math.cos(r) * d, o.z); m.rotation.set(0, 0, r); m.material.color.set(o.tinte == null ? 0xffffff : o.tinte); m.material.depthTest = true; if (o.cara) cara.push([m, r]); };
    const vuelan = (n, e, x, y, z, v, ab = 1) => { if (e < 0) return; ver(Z.trozos); Z.trozos.children.forEach((m, i) => { m.visible = i < n; const a = i * 2.4, r = (.6 + 2.6 * rnd(i * 3)) * v * ab; m.position.set(x + Math.cos(a) * r * e, Math.max(.1, y + (2 + 5 * rnd(i * 5)) * v * e - 7 * e * e), z + Math.sin(a) * r * e * .8 + e * v); m.rotation.set(e * 5 + i, e * 4, i); }); };
    const humo = (e, x, y, z, tam) => { if (e < 0) return; ver(Z.polvo); Z.polvo.children.forEach((m, i) => { const a = i * 2.4, q = ease(e / 1.1), r = (.5 + 2.8 * rnd(i * 3)) * q * tam; m.position.set(x + Math.cos(a) * r, y + (.3 + 1.2 * rnd(i * 5)) * q * tam, z + Math.sin(a) * r * .6); m.scale.setScalar((.25 + .55 * rnd(i * 7)) * tam * (.3 + q)); m.material.opacity = .85 * Math.max(0, 1 - e / 1.9); }); };
    const llueve = (z0, w, v) => { ver(Z.lluvia); Z.lluvia.children.forEach((m, i) => { const q = (t * v * (.8 + .4 * rnd(i)) + rnd(i * 3)) % 1; m.position.set((rnd(i * 5) - .5) * w, 12 - 13 * q, z0 - 8 * rnd(i * 7)); m.rotation.z = -.12; }); };
    const olas = (al) => { const v = Z.olas.geometry.attributes.position, b = Z.olasB; for (let i = 0; i < v.count; i++) v.setY(i, al * (.5 * Math.sin(b[i * 3] * .5 + t * 1.9) + .45 * Math.sin(b[i * 3 + 2] * .45 - t * 1.5) + .4 * rnd(i))); v.needsUpdate = true; };
    const pasto = (noche) => { ver(Z.hierba); Z.bokeh.visible = !noche; Z.hojas.forEach((m, i) => { m.rotation.z = .035 * Math.sin(t * 1.5 + i); }); if (noche) tono('nocheH', 0x0c2440, 7, 30, .42, .5, 0x8fb4ff, 0xa9c8ff); else tono('hierba', 0x9fd86a, 9, 34, .62, .75, 0xffffff, 0xfff2c4); };
    const antes = (i, x, z, giro, esc = 1) => { const h = Z.hormigas.children[i]; ver(Z.hormigas); h.visible = true; h.position.set(x, 0, z); h.rotation.y = giro; h.scale.setScalar(esc); h.userData.ca.rotation.z = .12 * Math.sin(t * 5 + i); h.userData.pt.forEach((p, k) => { p.rotation.y = .28 * Math.sin(t * 13 + k * 2.1 + i); }); }; Z.hormigas.children.forEach((h) => { h.visible = false; });
    const calle = (autos) => { ver(Z.ciudad); Z.autos.forEach((a, i) => { const p = autos[i]; a.visible = !!p; if (p) { a.position.set(p[0], p[1] || 0, p[2]); a.rotation.set(p[4] || 0, p[3] || 0, p[5] || 0); } }); Z.farol.position.set(-2.9, 0, 2.6); Z.casas.forEach((c) => { c.rotation.z = 0; c.position.copy(c.userData.p); c.visible = true; }); };
    if (que === 'gigante') { // se le doblan las piernas sobre la ciudad
      const e = local, q = .42 + .5 * ease(e / 1.9); tono('polvo', 0xffd9b0, 16, 70, .62, .8, 0xffffff, 0xffe8c0); calle([[-1.9, 0, 1.6, .4], [2.2, .35 + .5 * Math.abs(Math.sin(e * 6)), .4, -.7, 0, .5], [-2.4, 0, -13, 0], [2, 0, -19, 0]]);
      pinta(Z.orion, { x: .15 + .25 * Math.sin(e * 3.2), y: -.12, z: -4.2, h: 7.4, rot: .07 * Math.sin(e * 3.4 + .6) - .03 * e, pose: 'up', mood: 'crash', yaw: .15 * Math.sin(e * 2), quiebra: q * .62 }); ver(Z.grietas); Z.grietas.position.set(0, 0, -3.4); Z.grietas.scale.setScalar(.8 + .5 * ease(e / 1.5)); [[2, -2.5, -4.4], [3, 2.6, -4.2]].forEach(([i, x, z]) => { const c = Z.casas[i]; c.position.set(x, 0, z); c.rotation.z = (x > 0 ? -1 : 1) * (.16 + .12 * e); });
      const k = (e + .35) % 1.15; vuelan(26, k, 0, .2, -3.4, .8, 2.1); humo(e * .7 + .8, 0, .0, -5.2, 1.6); cy = 1.5; cz = 7.4 - .5 * e; my = 5.0; mz = -4; rz = .035 * Math.sin(e * 2.6); fov = 52; tiembla = .06; }
    else if (que === 'crac') { // de cerca: las piernas ceden
      const g = local - 1.18, f = g > 0 ? 1 - Math.exp(-g * 9) * Math.cos(g * 24) : .12 * sua(0, 1.1, local) + .03 * Math.sin(t * 34); tono('polvo', 0xffd9b0, 14, 60, .62, .8, 0xffffff, 0xffe8c0); calle([[-2.1, 0, 1.2, .5], [2.35, g > 0 ? Math.max(0, 3.4 * g - 7 * g * g) : 0, .6, -.5 + (g > 0 ? g * 3 : 0)], [2, 0, -14, 0]]);
      pinta(Z.orion, { x: 0, y: -.1, z: -2.6, h: 9, rot: g > 0 ? .05 * Math.sin(g * 9) * Math.exp(-g * 3) : 0, pose: 'face', mood: 'crash', yaw: 0, quiebra: f }); ver(Z.grietas); Z.grietas.position.set(0, 0, -1.6); Z.grietas.scale.setScalar(.7 + (g > 0 ? .8 * ease(g / .3) : .2 * local)); vuelan(26, g, 0, .2, -2.8, 1.0, 2.2); humo(g + .35, 0, -.6, -4.6, 1.5);
      if (g > -.02 && g < .5) { ver(Z.chispa); Z.chispa.position.set(-1.5, 1.9, -1.2); Z.chispa.scale.setScalar(1.1 * (1 - .5 * g) * lim((g + .05) / .08)); Z.chispa.rotation.z = g; } cy = 1.5; cz = 7.4 - .5 * local + (g > 0 ? 2.6 * ease(g / .3) : 0); my = 3.0 + (g > 0 ? 2.0 * ease(g / .3) : 0); mz = -2.4; fov = 48; tiembla = g > 0 ? .04 + .3 * Math.exp(-g * 5) : .03; rz = .02 * Math.sin(t * 2.4); }
    else if (que === 'mil') { // mil personas de su tamaño, apiladas a su lado
      tono('dia', 0xd6eeff, 24, 100, .66, .75); calle([[2.6, 0, 2.4, .3], [-2.6, 0, -16, 0]]); pinta(Z.orion, { x: -2.15, y: 0, z: -5.4, h: 6.9, pose: 'face', mood: 'crash', yaw: .55 }); const m = Z.milC; pinta(m, { x: 0, y: -50, z: 0, h: 1, pose: 'hold', mood: 'neutral', yaw: 0 }); m.visible = false; ver(Z.mil); const M = new T.Matrix4(), e = .68 / 4.1; let n = 0;
      for (let y = 0; y < 10; y++) for (let k = 0; k < 10; k++) for (let x = 0; x < 10; x++) { const a = .12 + y * .13 + .05 * rnd(n), f = lim((local - a) / .3), al = 9 * (1 - f * f); M.makeScale(f > 0 ? e : 0, f > 0 ? e : 0, 1); M.setPosition(.2 + x * .345, y * .68 + al, -7 + k * .3); Z.mil.setMatrixAt(n++, M); } Z.mil.instanceMatrix.needsUpdate = true; cx = -.9 + .5 * local; cy = 2.1 + .25 * local; cz = 9.4 - .35 * local; my = 5.0; mz = -6; fov = 50; tiembla = .02 + .05 * Math.exp(-Math.abs(local - 1.5) * 2); }
    else if (que === 'hueso') { // la losa de 1.000 veces cae sobre un hueso 100 veces más fuerte
      tono('dia', 0xd6eeff, 24, 100, .66, .75); calle([[2.5, 0, -14, 0]]); ver(Z.hueso); Z.hueso.position.set(.55, 2.65, -3.6); Z.hueso.scale.setScalar(.84); const c = local - 1.05, f = lim(c / .28), cae = c < 0 ? 9 : 9 * (1 - f * f), g = local - 2.3, r = g > 0 ? ease(g / .5) : 0; Z.losa.position.set(0, 4.25 + cae - 2.5 * r, 0); Z.losa.rotation.z = -.32 * r + (c > .28 ? .02 * Math.sin(t * 40) * (g < 0 ? 1 : 0) : 0); Z.hB.position.set(.5 * r, -1.0 * r, 0); Z.hB.rotation.z = -.55 * r; Z.hA.position.set(-.1 * r, 0, 0); Z.hA.rotation.z = .22 * r; Z.hR.visible = c > .28 && g < .06; Z.hR.scale.setScalar(.5 + .9 * lim((c - .28) / .9));
      pinta(Z.orion, { x: -2.1, y: 0, z: -2.4, h: 2.7, pose: g > 0 ? 'up' : 'face', mood: 'crash', yaw: .55 }); if (g > 0) { vuelan(40, g, .5, 3.2, -3, .9); humo(g, .5, 2.6, -2.6, 1.0); } if (g > -.02 && g < .35) { ver(Z.chispa); Z.chispa.position.set(.6, 3.2, -2.4); Z.chispa.scale.setScalar(1.3 * lim((g + .05) / .08)); Z.chispa.rotation.z = g * 2; } cx = .5 - .25 * local; cy = 2.3; cz = 8.4 - .3 * local; my = 4.3; mz = -3.6; fov = 50; tiembla = .012 + (c > .28 ? .16 * Math.exp(-(c - .28) * 6) : 0) + (g > 0 ? .2 * Math.exp(-g * 6) : 0); }
    else if (que === 'lluvia') { // sentado entre las casas, ni se inmuta
      tono('lluvia', 0x8fa4b8, 14, 60, .55, .5, 0xdce8f6, 0xe8f2ff); calle([[-1.7, 0, 1.4, .3], [1.9, 0, .2, .1]]); [[2, -1.75, -3.6], [3, 1.85, -3.4], [4, .05, -4.6]].forEach(([i, x, z]) => { Z.casas[i].position.set(x, 0, z); }); pinta(Z.orion, { x: .1, y: -2.7, z: -6.6, h: 9.2, pose: 'hold', mood: local > .9 ? 'win' : 'neutral', yaw: .22 * Math.sin(local * 1.6) }); llueve(3.5, 13, 1.7); cx = -.7 + .5 * local; cy = 1.6 + .12 * local; cz = 8 - .3 * local; my = 4.6; mz = -6; fov = 50; tiembla = .008; }
    else if (que === 'tropieza') { // tropieza con una casa y se va de lado
      const g = Math.max(0, local - 1.75), r = -.55 * g * g; tono('dia', 0xd6eeff, 24, 100, .66, .75); calle([[2.3, 0, 1.8, .3], [-1.8, 0, -14, 0]]); const c = Z.casas[1]; c.position.set(1.15, 0, -3.0); c.rotation.z = -.5 * lim(g * 4); pinta(Z.orion, { x: -.9 + 1.0 * sua(0, 1.7, local), y: 0, z: -5, h: 7, rot: r + .02 * Math.sin(t * 6), pose: g > 0 ? 'vuela' : 'hold', mood: g > 0 ? 'crash' : 'neutral', yaw: .7, camina: g <= 0 }); if (g > 0) { vuelan(36, g, 1.1, .6, -2.6, 1.1); humo(g, 1.1, .3, -2.4, .9); } cx = -1 + .4 * local; cy = 1.5; cz = 8 - .15 * local; my = 4.9; mz = -5; fov = 52; rz = .03 * local; tiembla = .015 + .05 * Math.abs(Math.sin(local * 4.5)) ** 8 + (g > 0 ? .06 : 0); }
    else if (que === 'golpe') { // la cabeza baja desde arriba y revienta la calle
      const T0 = 1.1, f = lim((local + .25) / (T0 + .25)), g = local - T0, r = -.62 - .92 * f * f * f + (g > 0 ? .10 * Math.exp(-g * 6) * Math.abs(Math.sin(g * 14)) : 0); tono('polvo', 0xffd9b0, 16, 70, .62, .8, 0xffffff, 0xffe8c0); calle([[1.9, g > 0 ? Math.max(0, 4.2 * g - 5 * g * g) : 0, -1.4, .5 + (g > 0 ? 2.5 * g : 0), 0, g > 0 ? g * 2 : 0], [-2, g > 0 ? Math.max(0, 3 * g - 5 * g * g) : 0, .8, -.4], [1.6, 0, -15, 0]]);
      pinta(Z.orion, { x: -7.4, y: .95, z: -3.4, h: 8.4, rot: r, pose: 'up', mood: 'crash', yaw: .1 }); if (g > 0) { ver(Z.grietas); Z.grietas.position.set(.4, 0, -2.4); Z.grietas.scale.setScalar(1.5 * ease(g / .2)); vuelan(44, g, .5, .3, -2.9, 1.5, 2); humo(g, .4, 0, -4.4, 1.7); if (g < .32) { ver(Z.chispa); Z.chispa.position.set(1.6, .7, -1.4); Z.chispa.scale.setScalar(1.6 * lim(g / .06)); } [2, 3, 4, 5].forEach((i) => { Z.casas[i].position.y = Math.max(0, 1.6 * Math.sin(Math.min(1, g / .5) * 3.14)); Z.casas[i].rotation.z = (i % 2 ? -1 : 1) * .3 * ease(g / .4); }); }
      cy = 1.5; cz = 6.6 - .2 * local; my = mezcla1(3.9, 2.5, f * f); mz = -3; fov = 52; tiembla = g > 0 ? .03 + .5 * Math.exp(-g * 4) : .02; rz = -.03 * f; }
    else if (que === 'hormiga') { pasto(); antes(0, -2.0 + .3 * local, -1.2, .1, 1.25); antes(1, 3.2 - .4 * local, -4.5, 2.6, 1.1); pinta(Z.lyra, { x: .85, y: 0, z: -.4, h: 2.15, pose: 'face', mood: 'crash', yaw: -.6 }); cx = -.1 + .15 * local; cy = 1.15; cz = 7 - .45 * local; my = 2.7; mz = -2; }
    else if (que === 'guisante') { pasto(); const s = sua(0, .75, local), y = mezcla1(2.4, 3.72, s) + .05 * Math.sin(t * 17) * s; antes(0, -3.2, -3.4, .4, .9); antes(1, 3.2, -3, 2.7, .9); pinta(Z.lyra, { x: 0, y: 0, z: 0, h: 2.35, pose: 'up', mood: 'win', yaw: 0 }); ver(Z.guisante); Z.guisante.position.set(.04 * Math.sin(t * 7), y + .36, -.15); Z.guisante.rotation.z = .08 * Math.sin(t * 4); cx = -1 + .8 * local; cy = 1.3; cz = 8.8 - .7 * local; my = 3.6; mz = -1; }
    else if (que === 'lanza') { pasto(); const p = (local * 1.05) % 1, y = 4.05 + 3.1 * 4 * p * (1 - p); [[-2.7, -1.6, .2], [2.9, -1.8, 2.9], [-3.3, -5.5, .3], [3.6, -6, 2.8]].forEach(([x, z, g], i) => { antes(i, x, z, g, 1); Z.hormigas.children[i].position.y = .5 * Math.abs(Math.sin(t * 6 + i)); }); pinta(Z.lyra, { x: 0, y: 0, z: 0, h: 2.35, pose: 'up', mood: 'win', yaw: .15 * Math.sin(t * 3) }); ver(Z.guisante); Z.guisante.position.set(0, y, -.15); Z.guisante.rotation.z = local * 5; cx = .9 - .7 * local; cy = 1.5; cz = 10.4 - .5 * local; my = 4.4; mz = -1; }
    else if (que === 'gota' || que === 'atrapada') { pasto(); const at = que === 'atrapada'; tono('hierba', 0x7fae7a, 8, 32, .56, .6, 0xe6f4ff, 0xe8f4ff);
      const f = at ? 1 : lim(local / .85), y = at ? 1.55 : mezcla1(12, 1.55, f * f), g = at ? local + 2 : local - .85, w = g > 0 ? .16 * Math.exp(-g * 3) * Math.sin(g * 17) + .03 * Math.sin(t * 5) : -.12, R = 1.72; ver(Z.gota); Z.gota.position.set(0, y + .1, .5); Z.gota.scale.set(R * (1 + w), R * (1 - w), 1); const d = g > 0;
      pinta(Z.lyra, { x: d ? .12 * Math.sin(t * 5) : 0, y: d ? .6 + .12 * Math.sin(t * 3) : 0, z: 0, h: 1.8, rot: d ? .28 * Math.sin(t * 3.4) : 0, medio: true, pose: d ? 'vuela' : 'up', mood: 'crash', yaw: d ? .4 * Math.sin(t * 2) : 0, tinte: d ? 0xcfeaff : 0xffffff }); ver(Z.gotas); Z.gotas.children.forEach((m, i) => { const q = (t * (.55 + .2 * rnd(i)) + rnd(i * 3)) % 1, l = i % 2 ? 1 : -1; m.position.set(l * (3 + 2.6 * rnd(i * 5)), 13 - 14 * q, -2.5 - 3 * rnd(i * 7)); const s = .55 + .6 * rnd(i * 9); m.scale.set(s * .92, s * 1.1, 1); }); if (!at) antes(0, -3 - 1.2 * local, -2.2, 3.3, 1); if (at) { cx = .5 * Math.sin(local * 1.3); cz = 5.5 - .55 * local; cy = 1.5; my = 2.15; mz = 0; rz = .05 * Math.sin(local * 2.4); } else { cx = .8 - .3 * local; cy = 1.3; cz = 9.4 - .45 * local; my = 3.2; mz = -1; tiembla = g > 0 ? .02 + .12 * Math.exp(-g * 5) : .01; } }
    else if (que === 'salto') { // desde la azotea hacia la calle
      tono('dia', 0xbfe0f8, 26, 95, .66, .75); ver(Z.torres); const g = Math.max(0, local - .62), y = .1 + (g > 0 ? 2.6 * g - 4.3 * g * g : 0); pinta(Z.lyra, { x: -1.9 + 1.7 * ease(g / .9), y: y - .1, z: -1.2 + .8 * g, h: 2.3, rot: -1.7 * g * g, medio: true, pose: g > 0 ? 'vuela' : 'up', mood: g > 0 ? 'win' : 'crash', yaw: .4, cara: true }); cx = .3; cy = 5.6 - .25 * local - 1.3 * g * g; cz = 5.2; my = .6 - 10.5 * g; mz = -9; fov = 58; rz = .06 * Math.sin(local * 2); }
    else if (que === 'aterriza') { tono('dia', 0xd6eeff, 8, 66, .66, .75); ver(Z.acera); const f = lim(local / .32), g = local - .32; pinta(Z.lyra, { x: g > 0 ? -.6 + 1.1 * g : -.6, y: 5 * (1 - f * f) + (g > 0 ? .25 * Math.exp(-g * 5) * Math.abs(Math.sin(g * 12)) : 0), z: g > 0 ? .4 * g : 0, h: 2.6, pose: g > 0 ? 'hold' : 'up', mood: 'win', yaw: g > 0 ? .7 : 0, camina: g > 0 }); if (g > 0) { humo(g * 1.2, -.6, 0, .1, .5); } cx = -.4 + .5 * local; cy = 1.0; cz = 6.6 - .5 * local; my = 2.9; mz = -3; }
    else if (que === 'pluma') { tono('dia', 0xd6eeff, 26, 95, .7, .75); ver(Z.torres, Z.semillas); Z.cornisa.visible = false; const s = Math.sin(t * 1.7); pinta(Z.lyra, { x: .5 * s, y: 1.1 - .28 * local, z: 0, h: 2.6, rot: .22 * s, medio: true, pose: 'up', mood: 'win', yaw: .3 * Math.sin(t) }); Z.semillas.children.forEach((m, i) => { const l = i % 2 ? 1 : -1; m.position.set(l * (1.5 + .75 * i) * .8 + .4 * Math.sin(t * 1.3 + i), 5.8 - i * 1.05 - .35 * local, -.5 - 1.1 * i); m.rotation.set(.2, t * .5 + i, .22 * Math.sin(t * 1.4 + i)); m.scale.setScalar(1.05); }); Z.torres.position.y = 30 + 2.6 * local; cx = .5 * Math.sin(local); cy = 3; cz = 8.4 - .5 * local; my = 3.3; mz = 0; rz = .03 * s; }
    else if (que === 'noche' || que === 'frio') { pasto(true); ver(Z.luna, Z.lunaH); Z.luna.position.set(2.3, 10.4, -20); Z.lunaH.position.set(2.3, 10.4, -21); const f = que === 'frio', k = f ? sua(.5, 2.6, local) : 0, c = new T.Color(1, 1, 1); if (f) c.setRGB(mezcla1(1.0, .42, k), mezcla1(.86, .68, k), mezcla1(.72, 1.0, k)); else c.setRGB(.86, .92, 1); pinta(Z.lyra, { x: (f ? -.85 : 0) + .035 * Math.sin(t * 47), y: 0, z: 0, h: f ? 2.7 : 2.4, pose: 'face', mood: 'crash', yaw: f ? .2 : .3 * Math.sin(t), tinte: c }); if (f) { ver(Z.termo, Z.hielo); Z.termo.position.set(1.05, .2, -.3); Z.termo.rotation.z = -.05; Z.merc.scale.y = mezcla1(4.6, .35, k); const co = k > .6 ? 0x3f9fff : 0xe2453c; Z.merc.material.color.set(co); Z.bulbo.material.color.set(co); Z.hielo.children.forEach((m, i) => m.scale.setScalar(Math.max(.001, ease((local - .7 - 1.7 * rnd(i * 5)) / .5)))); Z.hielo.position.x = -.5; cx = .3 - .12 * local; cz = 9.4 - .35 * local; Z.termo.scale.setScalar(.8); cy = 1.6; my = 3.0; mz = -.5; } else { cx = -.5 + .5 * local; cy = 1.2; cz = 8 - .5 * local; my = 4.1; mz = -4; } }
    else if (que === 'mar' || que === 'manana') { const al = que === 'manana'; ver(Z.mar, Z.barco); olas(1); if (al) { tono('alba', 0xffd9a0, 30, 110, .7, .8, 0xffffff, 0xffe2b0); ver(Z.solZ, Z.vapor); Z.solZ.position.set(9, 11 + 1.6 * local, -60); Z.vapor.children.forEach((m, i) => { const q = (t * (.3 + .2 * rnd(i)) + rnd(i * 3)) % 1; m.position.set((rnd(i * 5) - .5) * 6.5 + .4 * Math.sin(t + i), .6 + 5.5 * q, -5.2 + rnd(i)); m.scale.setScalar(1 + 2.4 * q); m.material.opacity = .42 * (1 - q); }); } else { tono('atardecer', 0xc4708a, 26, 100, .55, .7, 0xffd9e0, 0xffb48a); }
      const s = al ? -4.0 + .12 * Math.sin(t * 1.4) : mezcla1(-.9, -3.3, ease(local / 1.7)); pinta(Z.orion, { x: al ? 0 : -.35 + .3 * local, y: s, z: -6.4, h: 8.6, rot: al ? .05 * Math.sin(t * 1.2) : .07 * Math.sin(t * 3.2), pose: al ? 'up' : 'hold', mood: al ? 'win' : 'neutral', yaw: al ? 0 : .3 * Math.sin(t * 2), camina: !al, tinte: al ? 0xffffff : 0xffe2dc }); Z.barco.position.set(al ? -2.2 + .3 * local : 2.3 - .25 * local, .35 + .16 * Math.sin(t * 2.3), -1.2); Z.barco.rotation.z = .12 * Math.sin(t * 2); ver(Z.espuma); Z.espuma.children.forEach((m, i) => { const a = i / 18 * 6.283 + t * .3; m.position.set((al ? 0 : -.35 + .3 * local) + Math.cos(a) * 1.75, .12 + .14 * Math.sin(t * 3 + i), -6.1 + Math.sin(a) * .7); m.scale.set(.5 + .25 * rnd(i), .2 + .12 * Math.sin(t * 4 + i * 2), .4); }); cx = al ? -.6 + .4 * local : .7 - .5 * local; cy = 2.4; cz = 7.8 - .3 * local; my = 3.7; mz = -6; fov = 50; }
    else if (que === 'flota') { // corte de agua: flota boca arriba junto a una ballena
      tono('nocheM', 0x0c2a5a, 60, 160, .62, .7, 0xdce8ff, 0xffffff); ver(Z.luna, Z.lunaH, Z.corte, Z.borde, Z.hondo, Z.ballena, Z.lecho, Z.peces); Z.luna.position.set(3.4, 6.6, -12); Z.lunaH.position.set(3.4, 6.6, -13); const ond = (x) => .13 * Math.sin(x * 1.1 + t * 2) + .07 * Math.sin(x * 2.3 - t * 1.4); [[Z.corte, Z.corteB, -.1], [Z.borde, Z.bordeB, 9]].forEach(([m, b, lim2]) => { const v = m.geometry.attributes.position; for (let i = 0; i < v.count; i++) v.setY(i, b[i * 3 + 1] + (b[i * 3 + 1] > -1 ? ond(b[i * 3]) : 0)); v.needsUpdate = true; m.position.set(0, 1.7, 1.2); }); Z.hondo.position.set(0, 1.55 - 13, -7); Z.lecho.position.set(0, -6.6, 0);
      pinta(Z.orion, { x: 2.75, y: 1.75 + .13 * Math.sin(t * 1.8), z: 0, h: 5.0, rot: 1.57 + .035 * Math.sin(t * 1.5), pose: 'hold', mood: 'win', yaw: .1 }); Z.ballena.position.set(.35 - .3 * local, -1.75 + .25 * Math.sin(t * 1.3), -1); Z.ballena.rotation.z = .05 * Math.sin(t * 1.3); Z.ballena.scale.setScalar(.72); Z.cola.rotation.z = .3 * Math.sin(t * 2.6); Z.peces.children.forEach((p, i) => { const x = ((rnd(i * 3) * 14 - t * (.7 + .6 * rnd(i))) % 14 + 14) % 14 - 7; p.position.set(x, -1.2 - 4.4 * rnd(i * 5) + .1 * Math.sin(t * 3 + i), 1.4 * (i % 2) - 2.4 * (1 - i % 2)); p.scale.setScalar(.8 + .7 * rnd(i * 7)); }); cx = .35 - .25 * local; cy = .4; cz = 15.4 - .5 * local; my = 1.1; mz = 0; }
    else { // dedo: la cara enorme de él y ella en la palma
      tono('dia', 0xd6eeff, 30, 120, .7, .75); ver(Z.mano, Z.ciudad); Z.autos.forEach((a) => { a.visible = false; }); Z.casas.forEach((a) => { a.visible = false; }); const d = Math.sin(t * 1.3) * .07; pinta(Z.orion, { x: .1, y: -16.6, z: -4.6, h: 20.5, pose: 'hold', mood: local > 1.6 ? 'win' : 'neutral', yaw: .10 * Math.sin(t * 1.1) }); Z.mano.position.set(.1, 1.35 + d, 1.9); Z.mano.scale.setScalar(.62); pinta(Z.lyra, { x: .1, y: 1.32 + d, z: 1.9, h: 1.25, pose: local > 1.2 ? 'up' : 'hold', mood: local > 1.2 ? 'win' : 'neutral', yaw: .25 * Math.sin(t * 1.5) }); cx = .5 - .28 * local; cy = 2.5; cz = 8.2 - .32 * local; my = 3.0; mz = -2; }
    const n = t * 31; Z.camara.fov = fov; Z.camara.position.set(cx + tiembla * Math.sin(n), cy + tiembla * Math.cos(n * 1.3), cz); Z.camara.lookAt(mx, my, mz); Z.camara.rotateZ(rz); for (const [m, r] of cara) { m.quaternion.copy(Z.camara.quaternion); m.rotateZ(r); }
    if (que !== 'pluma') { Z.torres.position.y = 0; Z.cornisa.visible = true; }
    return { escena: Z.escena, camara: Z.camara };
  }

  // ---------------------------------------------------------------- eras: Lyra con los dinosaurios y Orion en la Edad de Hielo (video 24)
  // Como en tam_, los personajes van DENTRO de la escena 3D. Animales hechos por código: rex, tricératops, mamut, león de las cavernas, cachorro, cuello largo.
  // Selva: era_rex (fauces a la cámara), _mordida, _corre, _escapa, _nido, _idea, _tri, _anochece, _ojos. Nieve: era_hielo, _pestanas, _leon, _fuego,
  // _retrocede, _mamut, _carne, _gente, _cachorro, _gana, _invierno. Playa: era_playa, _luz. era_final es el duelo en diagonal (playa / nieve).
  const Q = {};
  function crearEras() {
    if (!P.escena) crearPlaneta();
    Q.escena = new T.Scene(); Q.camara = new T.PerspectiveCamera(48, 9 / 16, .1, 300); Q.escena.fog = new T.Fog(0xcfe9ff, 20, 90);
    Q.cielos = { selva: cielo('#3f9fd8', '#fff0b8'), roja: cielo('#b8452a', '#ffd27a'), tarde: cielo('#2a1f5e', '#ff8a4a'), nocheS: cielo('#040a1e', '#12403c'), nieve: cielo('#6f9fc8', '#eef6fc'), ventisca: cielo('#7d93ab', '#d9e4ee'), claro: cielo('#2f86d8', '#e2f4ff'), aurora: cielo('#071038', '#2a7a8a'), playa: cielo('#1f9be8', '#d8f6ff'), fulgor: cielo('#5a2a5a', '#ffb45a') };
    const gr = (p = Q.escena) => { const o = new T.Group(); p.add(o); return o; };
    const pz = (p, geo, col, x, y, z, b = 1.05, ex = {}) => { const m = b ? conContorno(new T.Mesh(geo, toon(col, ex)), b) : new T.Mesh(geo, toon(col, ex)); m.position.set(x, y, z); p.add(m); return m; };
    const luz = (col, ex = {}) => new T.MeshBasicMaterial(Object.assign({ color: col, fog: false }, ex));
    const el = (p, col, x, y, z, sx, sy, sz, rz = 0, b = 1.04) => { const m = pz(p, new T.SphereGeometry(1, 26, 18), col, x, y, z, b); m.scale.set(sx, sy, sz); m.rotation.z = rz; return m; };
    // Tubo de grosor variable (colas, cuellos, trompas, colmillos). El contorno se infla por la normal.
    const tubo = (p, col, pts, rs, b = .05) => {
      const c = new T.CatmullRomCurve3(pts.map((a) => new T.Vector3(...a))), N = 26, M = 14, f = c.computeFrenetFrames(N, false);
      const hacer = (ex) => { const pos = [], idx = []; for (let i = 0; i <= N; i++) { const q = c.getPointAt(i / N), k = i / N * (rs.length - 1), a = Math.min(Math.floor(k), rs.length - 2), r = rs[a] + (rs[a + 1] - rs[a]) * (k - a) + ex; for (let j = 0; j <= M; j++) { const an = j / M * 6.28319, n = f.normals[i], bi = f.binormals[i], co = Math.cos(an) * r, si = Math.sin(an) * r; pos.push(q.x + n.x * co + bi.x * si, q.y + n.y * co + bi.y * si, q.z + n.z * co + bi.z * si); } } for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, d = a + M + 1; idx.push(a, a + 1, d, d, a + 1, d + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
      const m = new T.Mesh(hacer(0), toon(col, { side: T.DoubleSide })); if (b) m.add(new T.Mesh(hacer(b), tintaMat)); p.add(m); return m;
    };
    // Perfil extruido en z y afilado hacia la punta (cabezas).
    const perfil = (p, col, pts, ancho, punta, b = 1.04) => { const s = new T.Shape(); s.moveTo(...pts[0]); s.splineThru(pts.slice(1).map((a) => new T.Vector2(...a))); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: ancho, bevelEnabled: true, bevelSize: .09, bevelThickness: .14, bevelSegments: 3, curveSegments: 20 }); g.translate(0, 0, -ancho / 2); const v = g.attributes.position; let mx = 0; for (let i = 0; i < v.count; i++) mx = Math.max(mx, v.getX(i)); for (let i = 0; i < v.count; i++) v.setZ(i, v.getZ(i) * (1 - (1 - punta) * Math.min(1, Math.max(0, v.getX(i) / mx)))); g.computeVertexNormals(); return pz(p, g, col, 0, 0, 0, b); };
    const ojo = (p, x, y, z, r, iris, rasgado, giro = 0) => { const o = gr(p); o.position.set(x, y, z); const s = Math.sign(z) || 1; o.rotation.y = giro; const b = pz(o, new T.SphereGeometry(r, 16, 12), 0xffffff, 0, 0, 0, 1.14); b.material = luz(iris); const q = new T.Mesh(new T.SphereGeometry(r * .62, 12, 10), luz(0x0a0712)); q.position.set(r * .22, 0, s * r * .52); if (rasgado) q.scale.set(.42, 1.25, 1); o.add(q); const l = new T.Mesh(new T.SphereGeometry(r * .2, 8, 6), luz(0xffffff)); l.position.set(r * .35, r * .4, s * r * .95); o.add(l); return o; };
    const pata = (p, col, x, y, z, r, largo, pie, garra) => { const o = gr(p); o.position.set(x, y, z); const c = pz(o, new T.CylinderGeometry(r, r * .78, largo, 14), col, 0, -largo / 2, 0, 1.06); const f = pz(o, new T.SphereGeometry(1, 16, 10), col, r * .25, -largo, 0, 1.06); f.scale.set(r * 1.25, r * .5, r * 1.1); if (garra) for (let k = -1; k < 2; k++) { const g = pz(o, new T.ConeGeometry(r * .2, r * .5, 7), garra, r * 1.35, -largo - r * .1, k * r * .55, 1.1); g.rotation.z = -1.5; } return o; };
    // --- T. rex: mira a +x, unos 6,5 de alto
    const rex = () => {
      const g = gr(), col = 0xb5532f, osc = 0x6e2a1e, cla = 0xe8c48a; g.userData.cu = gr(g); const c = g.userData.cu; c.position.y = 3.3;
      el(c, col, 0, .2, 0, 1.9, 1.25, 1.0, .18); el(c, cla, .35, -.18, 0, 1.55, 1.0, .88, .2, 0); g.userData.cola = gr(c); g.userData.cola.position.set(-1.3, .2, 0); tubo(g.userData.cola, col, [[.4, 0, 0], [-1, .05, 0], [-2.4, .35, 0], [-4.4, .9, 0]], [1.0, .74, .42, .04]);
      for (let i = 0; i < 9; i++) { const q = pz(c, new T.ConeGeometry(.16, .42, 5), osc, 1.5 - i * .42, 1.5 - Math.abs(i - 2) * .09, 0, 1.12); q.rotation.z = .1 * i - .2; }
      for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const q = new T.Mesh(new T.SphereGeometry(1, 12, 8), toon(osc)); q.scale.set(.14, .55, .12); q.position.set(1.1 - i * .48, .72, s * (.82 - Math.abs(i - 2) * .03)); q.rotation.x = s * .55; c.add(q); }
      const k = g.userData.cab = gr(c); k.position.set(1.35, .65, 0); tubo(k, col, [[-.5, -.35, 0], [.3, .5, 0], [.85, 1.2, 0], [1.3, 1.7, 0]], [.95, .82, .7, .66]);
      const h = g.userData.h = gr(k); h.position.set(1.25, 1.75, 0);
      perfil(h, col, [[-.6, -.15], [-.55, .55], [.1, .78], [.8, .62], [1.6, .55], [2.15, .3], [2.2, -.12], [1.2, -.2], [.3, -.16]], 1.15, .6); for (const s of [-1, 1]) { ojo(h, .38, .52, s * .66, .2, 0xffd23f, true); const ce = pz(h, new T.BoxGeometry(.62, .16, .26), osc, .42, .76, s * .62, 1.12); ce.rotation.z = -.28; const na = new T.Mesh(new T.SphereGeometry(.07, 8, 6), luz(0x2a0f0a)); na.position.set(2.12, .3, s * .24); h.add(na); }
      const j = g.userData.q = gr(h); j.position.set(-.2, -.15, 0); perfil(j, 0x9a4426, [[-.25, .05], [.4, .02], [1.5, -.02], [2.2, .02], [2.15, -.28], [1.2, -.42], [.2, -.42], [-.3, -.25]], .92, .6);
      const boca = new T.Mesh(new T.BoxGeometry(1.95, .06, .86), luz(0x8a1420)); boca.position.set(1.05, .16, 0); { const v = boca.geometry.attributes.position; for (let i = 0; i < v.count; i++) if (v.getX(i) > 0) v.setZ(i, v.getZ(i) * .68); } j.add(boca); const le = new T.Mesh(new T.SphereGeometry(1, 16, 10), luz(0xf0647a)); le.scale.set(.85, .13, .26); le.position.set(1.05, .24, 0); j.add(le);
      const pal = new T.Mesh(boca.geometry, luz(0x5a0c16)); pal.position.set(.95, -.27, 0); h.add(pal); const fondo = new T.Mesh(new T.SphereGeometry(.5, 16, 12), luz(0x3a060e)); fondo.position.set(-.05, -.3, 0); h.add(fondo);
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const x = .25 + i * .235, an = (.66 - .016 * i * 1.6) * (1 - .3 * x / 2.2) - .04; const a = pz(h, new T.ConeGeometry(.095, .36 + .14 * (i % 3 === 1), 7), 0xfff6dc, x, -.36, s * an, 1.1); a.rotation.z = Math.PI; const b = pz(j, new T.ConeGeometry(.08, .3, 7), 0xfff6dc, x + .1, .24, s * (an - .12), 1.1); b.rotation.z = .0; }
      for (const z of [-.24, -.08, .08, .24]) { const a = pz(h, new T.ConeGeometry(.085, .32, 7), 0xfff6dc, 2.2, -.34, z * 1.3, 1.1); a.rotation.z = Math.PI; }
      g.userData.br = [-1, 1].map((s) => { const b = gr(c); b.position.set(1.55, -.15, s * .78); const a = pz(b, new T.CapsuleGeometry(.13, .45, 5, 10), col, .12, -.25, 0, 1.1); a.rotation.z = .5; const d = pz(b, new T.CapsuleGeometry(.1, .3, 5, 10), col, .4, -.5, 0, 1.1); d.rotation.z = 1.2; for (const q of [-.07, .07]) { const u = pz(b, new T.ConeGeometry(.05, .18, 6), 0x2a1a14, .68, -.55, q, 1.1); u.rotation.z = -1.7; } return b; });
      g.userData.pa = [-1, 1].map((s) => { const p = gr(g); p.position.set(-.1, 3.2, s * .78); el(p, col, .1, -.45, 0, .82, 1.1, .5, .25); const r = gr(p); r.position.set(.35, -1.3, 0); tubo(r, col, [[0, .2, 0], [-.35, -.5, 0], [-.5, -1.05, 0], [-.15, -1.72, 0]], [.46, .34, .26, .26]); const f = pz(r, new T.SphereGeometry(1, 16, 10), col, .15, -1.78, 0, 1.06); f.scale.set(.62, .2, .42); for (let k = -1; k < 2; k++) { const u = pz(r, new T.ConeGeometry(.1, .34, 7), 0x2a1a14, .82, -1.84, k * .27, 1.1); u.rotation.z = -1.6; } p.userData.r = r; return p; });
      return g;
    };
    Q.rex = rex();
    // --- Tricératops: mira a +x, unos 3,4 de alto
    Q.tri = gr(); { const g = Q.tri, col = 0x5b8a9a, cla = 0xe2d2a0, na = 0xe8703a; const c = g.userData.cu = gr(g); el(c, col, -.4, 2.05, 0, 2.1, 1.25, 1.2); el(c, cla, -.35, 1.75, 0, 1.85, 1.05, 1.1, 0, 0); tubo(c, col, [[-1.9, 2.0, 0], [-2.9, 1.6, 0], [-4.1, 1.0, 0]], [.85, .45, .05]); g.userData.pa = [[.8, .75], [.8, -.75], [-1.5, .75], [-1.5, -.75]].map(([x, z]) => pata(g, col, x, 1.5, z, .4, 1.35, 0, 0x3a2a1e));
      const k = g.userData.cab = gr(c); k.position.set(1.6, 2.35, 0); const go = gr(k); go.position.set(.05, .5, 0); go.rotation.z = .42; const d = pz(go, new T.CylinderGeometry(1.55, 1.45, .2, 30), na, 0, .55, 0, 1.04); d.rotation.z = Math.PI / 2; const d2 = pz(go, new T.CylinderGeometry(1.15, 1.15, .1, 26), 0xffc25a, .12, .6, 0, 0); d2.rotation.z = Math.PI / 2; for (let i = 0; i < 13; i++) { const a = -.4 + i / 12 * (Math.PI + .8), q = pz(go, new T.ConeGeometry(.2, .42, 6), 0xf6ead0, 0, .55 + Math.sin(a) * 1.68, Math.cos(a) * 1.68, 1.1); q.rotation.x = Math.PI / 2 - a; }
      perfil(k, col, [[-.3, -.5], [-.2, .5], [.5, .62], [1.1, .3], [1.75, -.15], [1.85, -.75], [1.2, -.62], [.4, -.72]], 1.15, .42); const pi = pz(k, new T.ConeGeometry(.24, .6, 10), 0x4a463c, 1.9, -.5, 0, 1.06); pi.rotation.z = -2.5; for (const s of [-1, 1]) { tubo(k, 0xfff2d4, [[.35, .5, s * .42], [1.0, 1.05, s * .52], [1.75, 1.3, s * .5], [2.5, 1.35, s * .42]], [.25, .2, .12, .01]); ojo(k, .68, .22, s * .58, .17, 0xff5a2a, true); const ce = pz(k, new T.BoxGeometry(.5, .13, .2), 0x2f5664, .72, .45, s * .56, 1.1); ce.rotation.z = -.35; } tubo(k, 0xfff2d4, [[1.3, .2, 0], [1.65, .55, 0], [1.9, .95, 0]], [.22, .15, .01]); }
    // --- Mamut: mira a +x, unos 5 de alto
    Q.mamut = gr(); { const g = Q.mamut, col = 0x8a5230, osc = 0x6a3a20; const c = gr(g); g.userData.cu = c; el(c, col, -.5, 3.0, 0, 2.0, 1.55, 1.35, -.08); el(c, osc, -.1, 4.0, 0, 1.1, .85, .95); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, q = pz(c, new T.ConeGeometry(.24, 1.1 + .4 * rnd(i), 5), i % 2 ? col : osc, -.5 + Math.cos(a) * 1.75, 1.95 - .2 * rnd(i * 3), Math.sin(a) * 1.15, 1.08); q.rotation.x = Math.PI; } g.userData.pa = [[.7, .72], [.7, -.72], [-1.7, .72], [-1.7, -.72]].map(([x, z]) => pata(g, osc, x, 2.1, z, .5, 1.85, 0, 0xe8d8b8));
      const k = g.userData.cab = gr(c); k.position.set(1.5, 3.9, 0); el(k, col, .25, .1, 0, 1.0, 1.15, .95); el(k, osc, .1, 1.05, 0, .62, .55, .6); for (let i = 0; i < 9; i++) { const q = pz(k, new T.ConeGeometry(.15, .5, 5), 0x4a2614, .1 + .3 * Math.cos(i), 1.55, .4 * Math.sin(i * 1.7), 1.1); q.rotation.set(.3 * Math.sin(i), 0, -.3 * Math.cos(i)); } for (const s of [-1, 1]) { const o = el(k, osc, -.25, .05, s * 1.0, .42, .62, .14); o.rotation.y = s * .5; ojo(k, .95, .35, s * .55, .15, 0xffffff, false, -s * .5); tubo(k, 0xfff4dc, [[.85, -.6, s * .45], [1.35, -1.5, s * .8], [2.25, -1.85, s * .95], [3.0, -1.2, s * .7], [3.05, -.3, s * .3]], [.24, .23, .2, .14, .03]); }
      g.userData.tr = gr(k); g.userData.tr.position.set(1.05, -.2, 0); tubo(g.userData.tr, col, [[-.2, .2, 0], [.3, -.6, 0], [.35, -1.7, 0], [.55, -2.6, 0], [1.05, -2.75, 0]], [.46, .36, .28, .2, .16]); }
    // --- Felino o perro de cuatro patas: mira a +x
    const cuad = (o) => { const g = gr(), c = gr(g); g.userData.cu = c; el(c, o.col, 0, 1.35, 0, 1.25, .58, .52); el(c, o.cla, .05, 1.2, 0, 1.1, .48, .47, 0, 0); el(c, o.col, .85, 1.5, 0, .62, .66, .55); g.userData.cola = gr(c); g.userData.cola.position.set(-1.15, 1.5, 0); tubo(g.userData.cola, o.col, o.perro ? [[0, 0, 0], [-.35, .35, 0], [-.25, .8, 0], [.1, .9, 0]] : [[0, 0, 0], [-.6, -.15, 0], [-1.1, .1, 0], [-1.5, .55, 0]], [.15, .12, .1, .08]); if (!o.perro) el(g.userData.cola, 0x5a3a1e, -1.52, .6, 0, .2, .24, .18);
      g.userData.pa = [[.85, .32], [.85, -.32], [-.85, .32], [-.85, -.32]].map(([x, z]) => pata(g, o.col, x, 1.25, z, .2, 1.1, 0, o.perro ? 0 : 0x2a1a14)); const k = g.userData.cab = gr(c); k.position.set(1.45, 2.0, 0); k.scale.setScalar(o.cab); el(k, o.col, 0, 0, 0, .56, .54, .52); el(k, o.cla, .45, -.16, 0, .36, .25, .3); if (!o.perro) for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283, q = pz(c, new T.ConeGeometry(.2, .62, 5), i % 2 ? 0xb07a3a : 0xc48f48, 1.02, 1.85 + Math.sin(a) * .56, Math.cos(a) * .54, 1.08); q.rotation.x = Math.PI / 2 - a; } const na = pz(k, new T.SphereGeometry(o.perro ? .1 : .075, 10, 8), 0x1a0f0c, .8, -.02, 0, 1.1); na.scale.set(.8, .8, 1.3); const j = g.userData.q = gr(k); j.position.set(.2, -.28, 0); const m = el(j, o.cla, .24, -.06, 0, .34, .12, .25); const bo = new T.Mesh(new T.SphereGeometry(1, 14, 8), luz(0x8a1420)); bo.scale.set(.3, .1, .21); bo.position.set(.24, .02, 0); j.add(bo); const le = new T.Mesh(new T.SphereGeometry(1, 12, 8), luz(0xf0647a)); le.scale.set(.26, .06, .13); le.position.set(.34, .07, 0); j.add(le);
      for (const s of [-1, 1]) { ojo(k, .36, .16, s * .26, o.perro ? .13 : .1, o.perro ? 0xffffff : 0xffc21f, !o.perro, s * -.55); const e = o.perro ? el(k, o.osc, -.05, .32, s * .5, .2, .42, .12) : el(k, o.col, -.12, .46, s * .4, .13, .15, .08); if (o.perro) e.rotation.x = -s * .5; if (!o.perro) { const f = pz(k, new T.ConeGeometry(.055, .26, 7), 0xfff6dc, .66, -.36, s * .15, 1.12); f.rotation.z = Math.PI; const f2 = pz(j, new T.ConeGeometry(.045, .18, 7), 0xfff6dc, .46, .12, s * .13, 1.12); const ce = pz(k, new T.BoxGeometry(.26, .06, .12), 0x7a5228, .42, .3, s * .26, 1.1); ce.rotation.z = -.4; } } return g; };
    Q.leon = cuad({ col: 0xd8a860, cla: 0xf4dcae, cab: 1.15 }); Q.perro = cuad({ col: 0x8a93a3, cla: 0xf4f6fa, osc: 0x4a5160, cab: 1.55, perro: true });
    // --- Cuello largo (fondo) y pterosaurios
    Q.cuello = gr(); { const g = Q.cuello, col = 0x6f9a6a; el(g, col, 0, 3.4, 0, 2.5, 1.5, 1.3); tubo(g, col, [[1.8, 3.8, 0], [3.2, 5.6, 0], [3.9, 8.2, 0], [4.9, 9.8, 0]], [.95, .58, .4, .36]); tubo(g, col, [[-2, 3.5, 0], [-4, 2.9, 0], [-7, 1.8, 0]], [.9, .45, .04]); el(g, col, 5.25, 9.85, 0, .72, .42, .42, -.2); ojo(g, 5.3, 10.0, .36, .1, 0xffffff, false); for (const [x, z] of [[1.3, .8], [1.3, -.8], [-1.4, .8], [-1.4, -.8]]) pata(g, col, x, 2.6, z, .52, 2.5, 0, 0xe8d8b8); }
    Q.pteros = gr(); for (let i = 0; i < 4; i++) { const g = gr(Q.pteros), col = [0xd86a4a, 0xe0a04a, 0x8a6ab0][i % 3]; el(g, col, 0, 0, 0, .7, .22, .22); const p = pz(g, new T.ConeGeometry(.14, 1.0, 6), 0xf0c060, 1.05, .12, 0, 1.1); p.rotation.z = -1.5; const cr = pz(g, new T.ConeGeometry(.12, .7, 5), col, .25, .36, 0, 1.1); cr.rotation.z = 1.1; g.userData.al = [-1, 1].map((s) => { const a = gr(g), sh = new T.Shape(); sh.moveTo(.45, 0); sh.lineTo(.1, 2.6); sh.lineTo(-.25, 1.5); sh.lineTo(-.5, 0); sh.closePath(); const ge = new T.ShapeGeometry(sh); ge.rotateX(Math.PI / 2 * s); const m = new T.Mesh(ge, toon(col, { side: T.DoubleSide })); a.add(m); return a; }); }
    // --- Selva del Cretácico
    Q.selva = gr(); { const s = new T.PlaneGeometry(90, 90, 40, 40); s.rotateX(-Math.PI / 2); const v = s.attributes.position; for (let i = 0; i < v.count; i++) { v.setZ(i, v.getZ(i) - 34); v.setY(i, .3 * rnd(i) * Math.min(1, Math.abs(v.getX(i)) / 5)); } s.computeVertexNormals(); Q.sueloS = new T.Mesh(s, toon(0x6f8a3a, { flatShading: true })); Q.selva.add(Q.sueloS); const ca = new T.Mesh(new T.PlaneGeometry(4.6, 90), toon(0xa8834e)); ca.rotation.x = -Math.PI / 2; ca.position.set(0, .05, -34); Q.selva.add(ca);
      for (let i = 0; i < 22; i++) { const l = i % 2 ? 1 : -1, z = 1 - Math.floor(i / 2) * 3.4, x = l * (4.6 + 3.5 * rnd(i * 3)), H = 9 + 7 * rnd(i), t = gr(Q.selva); t.position.set(x, 0, z); const tr = pz(t, new T.CylinderGeometry(.24, .5, H, 9), [0x6a4428, 0x7d5533, 0x54351f][i % 3], 0, H / 2, 0, 1.08); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, hj = gr(t); hj.position.set(0, H, 0); hj.rotation.y = a; const ge = new T.ConeGeometry(.62, 4.2, 4, 7); ge.translate(0, 2.1, 0); const q = ge.attributes.position; for (let j = 0; j < q.count; j++) { const y = q.getY(j), u = y / 4.2; q.setXYZ(j, y * (1 - .12 * u), .5 * y * (1 - u) - 1.5 * u * u + q.getX(j) * .22, q.getZ(j)); } ge.computeVertexNormals(); pz(hj, ge, [0x3f9a48, 0x2f8240, 0x58b350][(k + i) % 3], 0, 0, 0, 1.04, { side: T.DoubleSide }); } }
      Q.helechos = []; for (let i = 0; i < 40; i++) { const l = i % 2 ? 1 : -1, f = gr(Q.selva), z = 3 - Math.floor(i / 2) * 1.5; f.position.set(l * (2.5 + 2.6 * rnd(i * 7)), 0, z); f.scale.setScalar(.8 + .7 * rnd(i * 5)); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283 + i, ge = new T.ConeGeometry(.2, 1.7, 4, 5); ge.translate(0, .85, 0); const q = ge.attributes.position; for (let j = 0; j < q.count; j++) { const y = q.getY(j), u = y / 1.7; q.setXYZ(j, q.getX(j) * .35 + y * .8 * u + .1 * y, y * (1 - .45 * u), q.getZ(j)); } ge.computeVertexNormals(); const m = pz(f, ge, [0x6fc24e, 0x4aa348, 0x8ad45a][(i + k) % 3], 0, 0, 0, 1.06, { side: T.DoubleSide }); m.rotation.y = a; } Q.helechos.push(f); }
      Q.volcan = gr(Q.selva); const vo = pz(Q.volcan, new T.CylinderGeometry(2.6, 15, 17, 9, 1), 0x6a5a66, 5, 7, -66, 1.02, { flatShading: true }); const la = new T.Mesh(new T.CylinderGeometry(2.3, 2.7, 1.3, 9), luz(0xff7a2a)); la.position.set(5, 15.3, -66); Q.volcan.add(la); Q.humoV = gr(Q.volcan); for (let i = 0; i < 9; i++) { const h = new T.Mesh(new T.IcosahedronGeometry(1, 1), toon(0x9a8f98, { fog: false })); Q.humoV.add(h); } }
    Q.tronco = gr(); { const a = gr(Q.tronco), b = gr(Q.tronco); for (const [g, s] of [[a, -1], [b, 1]]) { const m = pz(g, new T.CylinderGeometry(.5, .55, 2.6, 14), 0x7d5533, s * 1.35, 0, 0, 1.05); m.rotation.z = Math.PI / 2; const c = pz(g, new T.ConeGeometry(.45, .8, 7), 0xe8c48a, s * .0, 0, 0, 1.05); c.rotation.z = s * Math.PI / 2; } Q.tA = a; Q.tB = b; }
    Q.nido = gr(); { const t = new T.TorusGeometry(1.35, .38, 8, 26); const m = pz(Q.nido, t, 0x8a6238, 0, .28, 0, 1.05); m.rotation.x = Math.PI / 2; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, r = pz(Q.nido, new T.CylinderGeometry(.06, .06, 1.3, 5), i % 2 ? 0xb58a4e : 0x6a4428, Math.cos(a) * 1.4, .4, Math.sin(a) * 1.4, 1.3); r.rotation.set(1.3 * Math.sin(a * 2), a, 1.2); } for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; el(Q.nido, 0xf4e6c8, Math.cos(a) * .6, .55, Math.sin(a) * .55, .36, .5, .36); } }
    Q.huevo = gr(); { el(Q.huevo, 0xfff0d2, 0, 0, 0, .55, .74, .55); for (let i = 0; i < 9; i++) { const a = i * 2.4, y = -.5 + i * .12, r = .55 * Math.sqrt(1 - (y / .74) ** 2); const m = new T.Mesh(new T.SphereGeometry(.08, 8, 6), toon(0xd8743a)); m.scale.z = .5; m.position.set(Math.cos(a) * r, y, Math.sin(a) * r); m.lookAt(0, y, 0); Q.huevo.add(m); } }
    Q.ojos = gr(); for (let i = 0; i < 16; i++) { const g = gr(Q.ojos), c = [0xffd23f, 0x9fff5a, 0xff8a3a][i % 3]; const cu = new T.Mesh(new T.SphereGeometry(1, 14, 10), luz(0x04100f)); cu.scale.set(.55, .5, .4); cu.position.z = -.3; g.add(cu); for (const s of [-1, 1]) { const h = halo(.9, c, .5); h.position.set(s * .24, 0, .02); g.add(h); const e = new T.Mesh(new T.SphereGeometry(.16, 14, 10), luz(c)); e.position.set(s * .24, 0, .05); g.add(e); const p = new T.Mesh(new T.SphereGeometry(.1, 10, 8), luz(0x0a0712)); p.scale.set(.4, 1.3, 1); p.position.set(s * .24, 0, .15); g.add(p); } }
    // --- Estepa helada
    Q.nieve = gr(); { const s = new T.PlaneGeometry(120, 100, 50, 44); s.rotateX(-Math.PI / 2); const v = s.attributes.position; for (let i = 0; i < v.count; i++) { const x = v.getX(i), z = v.getZ(i) - 40; v.setZ(i, z); v.setY(i, (.35 * Math.sin(x * .45 + z * .3) + .3 * Math.sin(x * .2 - z * .5)) * Math.min(1, Math.max(0, (Math.hypot(x, z) - 3) / 5)) + .06 * rnd(i)); } s.computeVertexNormals(); Q.sueloN = new T.Mesh(s, toon(0xf2f8ff, { flatShading: true })); Q.nieve.add(Q.sueloN);
      for (let i = 0; i < 11; i++) { const H = 13 + 11 * rnd(i * 3), r = 7 + 4 * rnd(i), x = -42 + i * 8.4; pz(Q.nieve, new T.ConeGeometry(r, H, 7), i % 2 ? 0x6f8fb4 : 0x5c7ba2, x, H / 2 - 1, -62 - 6 * rnd(i * 7), 1.02, { flatShading: true }); pz(Q.nieve, new T.ConeGeometry(r * .46, H * .46, 7), 0xffffff, x, H * .77 - 1, -62 - 6 * rnd(i * 7) + .1, 0, { flatShading: true }); }
      for (let i = 0; i < 13; i++) { const l = i % 2 ? 1 : -1, t = gr(Q.nieve); t.position.set(l * (5.5 + 5 * rnd(i * 3)), 0, -4 - 2.6 * i); t.scale.setScalar(1 + .6 * rnd(i)); pz(t, new T.CylinderGeometry(.14, .2, 1.2, 7), 0x5a3a24, 0, .5, 0, 1.15); for (let k = 0; k < 3; k++) { pz(t, new T.ConeGeometry(1.15 - k * .28, 1.5, 7), 0x3a6f6a, 0, 1.5 + k * .9, 0, 1.05, { flatShading: true }); pz(t, new T.ConeGeometry(.85 - k * .22, .75, 7), 0xffffff, 0, 1.95 + k * .9, .05, 0, { flatShading: true }); } }
      for (let i = 0; i < 12; i++) { const l = i % 2 ? 1 : -1, r = roca(.5 + .7 * rnd(i), i, i % 3 ? 0x8fb8dc : 0x7a8698, 1.05); r.position.set(l * (2.8 + 4 * rnd(i * 5)), .15, 2 - 1.6 * i); Q.nieve.add(r); } }
    Q.copos = gr(); { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), q = g.createRadialGradient(16, 16, 2, 16, 16, 15); q.addColorStop(0, '#fff'); q.addColorStop(.6, 'rgba(255,255,255,.9)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); const tx = new T.CanvasTexture(c); for (let i = 0; i < 220; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, fog: false })); Q.copos.add(s); } }
    Q.fuego = gr(); { for (let i = 0; i < 5; i++) { const m = pz(Q.fuego, new T.CylinderGeometry(.13, .15, 1.7, 8), i % 2 ? 0x6a4428 : 0x8a5a34, 0, .18, 0, 1.12); m.rotation.set(Math.PI / 2 - .2, i * 1.26, 0, 'YXZ'); } Q.llamas = []; for (let i = 0; i < 12; i++) { const k = i % 3, m = new T.Mesh(new T.ConeGeometry([.42, .32, .19][k], [1.9, 1.4, .9][k], 9), luz([0xff5a1f, 0xffa51f, 0xfff0a0][k])); m.geometry.translate(0, [.95, .7, .45][k], 0); const a = i * 1.3; m.position.set(Math.cos(a) * .28 * (k < 2), .2, [-.3, .05, .42][k]); Q.fuego.add(m); Q.llamas.push(m); } Q.brillo = halo(8, 0xff9a3a, .6); Q.brillo.position.set(0, 1.2, -.6); Q.fuego.add(Q.brillo); Q.chis = []; for (let i = 0; i < 16; i++) { const m = new T.Mesh(new T.SphereGeometry(.05, 6, 5), luz(0xffd27a)); Q.fuego.add(m); Q.chis.push(m); } }
    Q.carne = gr(); { const f = (x, y, r, s) => { const g = gr(Q.carne); g.position.set(x, y, 0); g.rotation.z = r; g.scale.setScalar(s); const m = el(g, 0xb5402f, 0, 0, 0, .85, .55, .5); el(g, 0xe88a78, .58, 0, 0, .3, .42, .4, 0, 0); const h = pz(g, new T.CylinderGeometry(.13, .13, 1.1, 10), 0xfff4dc, 1.15, 0, 0, 1.1); h.rotation.z = Math.PI / 2; for (const q of [-.12, .12]) el(g, 0xfff4dc, 1.7, q, 0, .17, .17, .17); for (let i = 0; i < 6; i++) { const c = pz(g, new T.ConeGeometry(.08, .5, 5), 0xcfeeff, -.6 + i * .24, -.6, .2, 1.1); c.rotation.z = Math.PI; } }; f(-1.0, .6, .2, 1); f(1.0, .6, 2.9, 1); f(0, .65, .1, 1.05); f(-.55, 1.55, -.1, .95); f(.6, 1.6, 2.9, .95); f(.05, 2.45, .25, .9);
      Q.cubo = new T.Mesh(new T.BoxGeometry(5.0, 3.9, 2.4), new T.MeshToonMaterial({ color: 0x9fdcff, gradientMap: tonos, transparent: true, opacity: .36, depthWrite: false })); Q.cubo.position.set(.2, 1.6, .1); Q.carne.add(Q.cubo); const e = new T.LineSegments(new T.EdgesGeometry(Q.cubo.geometry), new T.LineBasicMaterial({ color: 0xffffff })); Q.cubo.add(e); for (const [x, y, w, h] of [[-1.6, .9, .25, 1.4], [-1.15, 1.1, .12, 1.0], [1.7, -.9, .2, 1.1]]) { const m = new T.Mesh(new T.PlaneGeometry(w, h), luz(0xffffff, { transparent: true, opacity: .75 })); m.rotation.z = -.5; m.position.set(x, y, 1.22); Q.cubo.add(m); } }
    Q.choza = gr(); { const c = pz(Q.choza, new T.SphereGeometry(2.6, 20, 12, 0, 6.2832, 0, 1.5708), 0xa8784a, 0, 0, 0, 1.03, { flatShading: true }); c.scale.y = 1.1; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, m = pz(Q.choza, new T.BoxGeometry(.9, 1.1, .1), [0xc49260, 0x8a5c36, 0xd8b088][i % 3], Math.cos(a) * 2.45, .8 + .8 * (i % 2), Math.sin(a) * 2.45, 1.05); m.lookAt(0, 1.2, 0); } for (const s of [-1, 1]) for (const k of [0, 1]) tubo(Q.choza, 0xfff4dc, [[s * (1.0 + k * 1.3), 0, 2.5 - k * .9], [s * (1.3 + k * 1.3), 1.5, 2.7 - k * .9], [s * (.8 + k * 1.1), 2.7, 2.5 - k * .9], [s * (.05 + k * .8), 3.3, 2.1 - k * .8]], [.2, .2, .15, .05]); const p = new T.Mesh(new T.CircleGeometry(.95, 20), luz(0xffb04a)); p.scale.y = 1.35; p.position.set(0, .95, 2.5); Q.choza.add(p); const h = halo(5.5, 0xffa040, .55); h.position.set(0, 1.1, 2.9); Q.choza.add(h); const sn = pz(Q.choza, new T.SphereGeometry(1.7, 16, 8, 0, 6.2832, 0, .9), 0xffffff, 0, 1.3, 0, 0); sn.scale.setScalar(1.05); }
    Q.gente = gr(); for (let i = 0; i < 4; i++) { const g = gr(Q.gente), pi = [0xe0a878, 0xc48a5a, 0xeab68a, 0xd09a6c][i], ab = [0xb0683c, 0x8f8a98, 0xd8a870, 0x7a5840][i], pe = [0x2a1a12, 0x5a3018, 0x1a1414, 0xc8c8c8][i], f = i === 2 ? .72 : 1; g.scale.setScalar(f); const m = pz(g, new T.CylinderGeometry(.38, .78, 1.9, 12), ab, 0, 1.25, 0, 1.05); for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; const q = pz(g, new T.ConeGeometry(.16, .4, 5), 0xf0e4d0, Math.cos(a) * .48, 2.2, Math.sin(a) * .46, 1.1); q.rotation.x = Math.PI; } for (const s of [-1, 1]) pz(g, new T.CapsuleGeometry(.16, .3, 5, 10), 0x4a3020, s * .3, .22, 0, 1.08); el(g, pi, 0, 2.75, 0, .42, .46, .42); el(g, pe, 0, 2.98, -.1, .5, .42, .46); if (i === 0 || i === 3) el(g, pe, 0, 2.48, .2, .32, .26, .26); for (const s of [-1, 1]) { const o = new T.Mesh(new T.SphereGeometry(.085, 10, 8), luz(0xffffff)); o.position.set(s * .16, 2.8, .37); g.add(o); const q = new T.Mesh(new T.SphereGeometry(.05, 8, 6), luz(0x0a0712)); q.position.set(s * .16, 2.8, .44); g.add(q); } const so = new T.Mesh(new T.CircleGeometry(.14, 16, Math.PI, Math.PI), luz(0xffffff)); so.position.set(0, 2.62, .47); g.add(so); g.userData.b = [-1, 1].map((s) => { const b = gr(g); b.position.set(s * .42, 2.05, .05); const c = pz(b, new T.CapsuleGeometry(.15, .7, 5, 10), ab, 0, -.45, 0, 1.08); el(b, pi, 0, -.98, 0, .16, .16, .16); return b; }); }
    Q.capa = pz(Q.escena, new T.PlaneGeometry(70, 40, 40, 20), 0xf6fbff, 0, 0, 0, 0, { flatShading: true }); Q.capa.geometry.rotateX(-Math.PI / 2); { const v = Q.capa.geometry.attributes.position; for (let i = 0; i < v.count; i++) v.setY(i, .28 * rnd(i) + .2 * Math.sin(v.getX(i) * .6)); Q.capa.geometry.computeVertexNormals(); }
    Q.auroras = gr(); for (let i = 0; i < 3; i++) { const g = new T.PlaneGeometry(70, 15, 60, 1), m = new T.Mesh(g, luz([0x5affb0, 0x4ad8ff, 0xb07aff][i], { transparent: true, opacity: .34, side: T.DoubleSide, depthWrite: false })); m.userData.b = g.attributes.position.array.slice(); m.position.set(0, 24 + i * 4, -75 - i * 2); Q.auroras.add(m); }
    // --- Playa del Cretácico
    Q.playa = gr(); { const s = new T.Mesh(new T.PlaneGeometry(90, 26), toon(0xf4dca0)); s.rotation.x = -Math.PI / 2; s.position.z = 4; Q.playa.add(s); Q.mar = new T.Mesh(new T.PlaneGeometry(130, 80, 60, 40), toon(0x25b4d8, { flatShading: true })); Q.mar.geometry.rotateX(-Math.PI / 2); Q.mar.position.set(0, .05, -46); Q.marB = Q.mar.geometry.attributes.position.array.slice(); Q.playa.add(Q.mar); Q.orilla = new T.Mesh(new T.PlaneGeometry(90, 1.4, 60, 1), luz(0xffffff)); Q.orilla.rotation.x = -Math.PI / 2; Q.orilla.position.set(0, .2, -6.6); Q.playa.add(Q.orilla); for (let i = 0; i < 6; i++) pz(Q.playa, new T.ConeGeometry(6 + 3 * rnd(i), 7 + 7 * rnd(i * 3), 7), i % 2 ? 0x4a9a68 : 0x3a8258, -34 + i * 13, 2, -74, 1.02, { flatShading: true });
      for (const [x, z, H, inc] of [[-4.6, -1.5, 8.5, -.16], [5.0, -3, 9.5, .15], [-7, -5, 8, -.1]]) { const t = gr(Q.playa); t.position.set(x, 0, z); t.rotation.z = inc; for (let k = 0; k < 9; k++) pz(t, new T.CylinderGeometry(.26, .33, H / 9, 9), k % 2 ? 0x9a6f42 : 0x84592f, 0, H / 18 + k * H / 9, 0, 1.08); for (let k = 0; k < 9; k++) { const hj = gr(t); hj.position.y = H; hj.rotation.y = k / 9 * 6.283; const ge = new T.ConeGeometry(.55, 3.6, 4, 7); ge.translate(0, 1.8, 0); const q = ge.attributes.position; for (let j = 0; j < q.count; j++) { const y = q.getY(j), u = y / 3.6; q.setXYZ(j, y * (1 - .15 * u), .5 * y * (1 - u) - 1.7 * u * u + q.getX(j) * .2, q.getZ(j)); } ge.computeVertexNormals(); pz(hj, ge, k % 2 ? 0x4fb548 : 0x3a9a40, 0, 0, 0, 1.04, { side: T.DoubleSide }); } } for (let i = 0; i < 9; i++) { const r = roca(.3 + .5 * rnd(i), i, i % 2 ? 0xc8a070 : 0xa88560, 1.05); r.position.set((i % 2 ? 1 : -1) * (2.6 + 3 * rnd(i * 3)), .1, 2 - 6 * rnd(i * 5)); Q.playa.add(r); } }
    Q.solP = halo(20, 0xfff4b0, .95); Q.escena.add(Q.solP); Q.meteo = bolaDeFuego(1, 5); Q.escena.add(Q.meteo); Q.meteoH = halo(1, 0xffe0a0, .9); Q.escena.add(Q.meteoH); Q.luna = lunaBola(2.4); Q.escena.add(Q.luna);
    Q.trozos = gr(); for (let i = 0; i < 46; i++) pz(Q.trozos, i % 3 ? new T.BoxGeometry(.5 + .4 * rnd(i), .12, .16) : new T.TetrahedronGeometry(.26), [0x7d5533, 0xe8c48a, 0x54351f][i % 3], 0, 0, 0, 1.12);
    Q.polvo = gr(); for (let i = 0; i < 26; i++) Q.polvo.add(new T.Mesh(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8, depthWrite: false, fog: false })));
    const fig = (id) => { const c = document.createElement('canvas'); c.width = 1200; c.height = 1800; const tx = new T.CanvasTexture(c); tx.generateMipmaps = false; tx.minFilter = T.LinearFilter; const ge = new T.PlaneGeometry(3.7333, 5.6); ge.translate(0, 2.5, 0); const m = new T.Mesh(ge, new T.MeshBasicMaterial({ map: tx, transparent: true, alphaTest: .04, fog: false })); m.userData = { c, tx, id, g: c.getContext('2d') }; Q.escena.add(m); return m; };
    Q.orion = fig(1); Q.lyra = fig(2);
    // Carámbanos de las pestañas, delante de la cara de Orion.
    Q.carambano = gr(); for (const l of [-1, 1]) { const g = gr(Q.carambano), c = new T.CircleGeometry(.25, 30); c.translate(0, -.24, 0); const pa = new T.Mesh(c, luz(0xa9d4ea)); g.add(pa); const bo = new T.Mesh(new T.RingGeometry(.235, .275, 30, 1, Math.PI, Math.PI), luz(0x0a0712)); bo.position.set(0, -.24, .004); g.add(bo); const es = gr(g); for (let i = 0; i < 6; i++) { const a = Math.PI * (1.14 + i * .144), h = .26 + .2 * rnd(i + l), m = new T.Mesh(new T.PlaneGeometry(1, 1), luz(i % 2 ? 0xdff6ff : 0xffffff)), sh = new T.Shape(); sh.moveTo(-.042, .03); sh.lineTo(.042, .03); sh.lineTo(0, -h); sh.closePath(); m.geometry = new T.ShapeGeometry(sh); const t2 = new T.Mesh(m.geometry, luz(0x12324a)); t2.scale.set(1.6, 1.16, 1); t2.position.set(0, .012, -.002); m.add(t2); m.position.set(Math.cos(a) * .245, -.24 + Math.sin(a) * .245, .01 + i * .004); es.add(m); } g.userData = { pa, bo, es }; }
    Q.hemi = new T.HemisphereLight(0xffffff, 0x80a070, .6); Q.dir = new T.DirectionalLight(0xffffff, .75); Q.dir.position.set(-4, 8, 7); Q.escena.add(Q.hemi, Q.dir);
    Q.grupos = [Q.rex, Q.tri, Q.mamut, Q.leon, Q.perro, Q.cuello, Q.pteros, Q.selva, Q.tronco, Q.nido, Q.huevo, Q.ojos, Q.nieve, Q.copos, Q.fuego, Q.carne, Q.choza, Q.gente, Q.capa, Q.auroras, Q.playa, Q.solP, Q.meteo, Q.meteoH, Q.luna, Q.trozos, Q.polvo, Q.orion, Q.lyra, Q.carambano];
  }
  function eras(lugar, local, t) {
    if (!Q.escena) crearEras();
    const que = lugar.slice(4), ver = (...o) => o.forEach((x) => { x.visible = true; }), lim = (x) => Math.min(Math.max(x, 0), 1), sua = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mz_ = (a, b, k) => a + (b - a) * k; Q.grupos.forEach((o) => { o.visible = false; o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); });
    let cx = 0, cy = 2, cz = 8, mx = 0, my = 3, mz = -4, rz = 0, fov = 50, tiembla = .012;
    const tono = (c, niebla, a, b, hi, di, ch = 0xffffff, dc = 0xffffff) => { Q.escena.background = Q.cielos[c]; Q.escena.fog.color.set(niebla); Q.escena.fog.near = a; Q.escena.fog.far = b; Q.hemi.intensity = hi; Q.dir.intensity = di; Q.hemi.color.set(ch); Q.dir.color.set(dc); };
    const pinta = (m, o) => { const u = m.userData, q = 1.5; u.g.setTransform(1, 0, 0, 1, 0, 0); u.g.clearRect(0, 0, 1200, 1800); PERS3D.dibujar(u.g, CAST[u.id], 600, (1200 - .3 * 214.286) * q, 2.14286 * q, { pose: o.pose, mood: o.mood || 'neutral', t, yaw: o.yaw, camina: o.camina, sombra: false, hd: 1.5 }); u.tx.needsUpdate = true; m.visible = true; const e = o.h / 4.1; m.scale.set(e, e, 1); const r = o.rot || 0, d = o.medio ? o.h * .5 : 0; m.position.set(o.x + Math.sin(r) * d, o.y + d - Math.cos(r) * d, o.z); m.rotation.set(0, 0, r); m.material.color.set(o.tinte == null ? 0xffffff : o.tinte); };
    const selva = (n) => { ver(Q.selva); Q.helechos.forEach((h, i) => { h.rotation.z = .05 * Math.sin(t * 2 + i); }); Q.humoV.children.forEach((h, i) => { const q = (t * .12 + i / 9) % 1; h.position.set(5 + 6 * q * q, 16 + 15 * q, -66); h.scale.setScalar(1.4 + 4 * q); }); if (n === 'noche') tono('nocheS', 0x0a2630, 8, 42, .34, .42, 0x8fc4ff, 0xa9d8ff); else if (n === 'tarde') tono('tarde', 0xc4643a, 16, 70, .5, .7, 0xffd0c0, 0xffa060); else if (n === 'roja') tono('roja', 0xf0a860, 14, 70, .58, .85, 0xfff0e0, 0xffe0a8); else tono('selva', 0xcfe6a8, 16, 72, .62, .8, 0xffffff, 0xfff2c4); };
    const nieva = (n, v, lado, tam = 1) => { ver(Q.copos); Q.copos.children.forEach((s, i) => { s.visible = i < n; const q = (t * v * (.6 + .5 * rnd(i)) + rnd(i * 3)) % 1, x = (rnd(i * 5) + t * lado * (.7 + .5 * rnd(i * 9))) % 1; s.position.set(((x + 1) % 1 - .5) * 15, 11 - 12 * q, 5 - 13 * rnd(i * 7)); s.scale.setScalar((.09 + .13 * rnd(i * 11)) * tam); }); };
    const nieve = (n) => { ver(Q.nieve); if (n === 'ventisca') tono('ventisca', 0xc4d2e0, 7, 46, .62, .55, 0xe8f2ff, 0xffffff); else if (n === 'noche') { tono('aurora', 0x1c4468, 18, 90, .42, .5, 0xa8d0ff, 0xbfe8ff); ver(Q.auroras); Q.auroras.children.forEach((m, k) => { const v = m.geometry.attributes.position, b = m.userData.b; for (let i = 0; i < v.count; i++) v.setY(i, b[i * 3 + 1] + 3 * Math.sin(b[i * 3] * .12 + t * .9 + k * 2)); v.needsUpdate = true; }); } else tono('nieve', 0xdcebf8, 22, 95, .66, .75, 0xffffff, 0xfff6e8); };
    const playa = (n) => { ver(Q.playa); if (n === 'fulgor') tono('fulgor', 0xffb070, 24, 120, .5, .9, 0xffe0c0, 0xffc080); else tono('playa', 0xcff2ff, 30, 120, .7, .8, 0xffffff, 0xfff4d0); const v = Q.mar.geometry.attributes.position, b = Q.marB; for (let i = 0; i < v.count; i++) v.setY(i, .3 * Math.sin(b[i * 3] * .5 + t * 1.7) * lim((40 - b[i * 3 + 2]) / 8) + .26 * Math.sin(b[i * 3 + 2] * .5 - t * 1.4) * lim((40 - b[i * 3 + 2]) / 8) + .12 * rnd(i)); v.needsUpdate = true; Q.orilla.position.z = -6.1 + .7 * Math.sin(t * 1.3); };
    const ruge = (r, ab, f = 0) => { ver(r); r.userData.q.rotation.z = -ab; r.userData.h.rotation.z = ab * .42; r.userData.cab.rotation.set(0, 0, 0); r.userData.cu.rotation.set(0, 0, 0); r.userData.cola.rotation.set(0, .25 * Math.sin(t * 2.2), 0); r.userData.br.forEach((b, i) => { b.rotation.z = .3 * Math.sin(t * 9 + i); }); r.userData.pa.forEach((p, i) => { p.rotation.z = f ? .55 * Math.sin(f + i * Math.PI) : (i ? .12 : -.12); p.userData.r.rotation.z = f ? -.5 * Math.max(0, Math.cos(f + i * Math.PI)) : 0; }); r.userData.cu.position.y = 3.3 + (f ? .16 * Math.abs(Math.sin(f)) : .05 * Math.sin(t * 3)); };
    const anda = (a, f, am = .5) => { ver(a); a.userData.pa.forEach((p, i) => { p.rotation.z = am * Math.sin(f + [0, Math.PI, Math.PI * .9, -.1][i]); }); a.userData.cu.position.y = f ? .1 * Math.abs(Math.sin(f)) : 0; };
    const vuelan = (n, e, x, y, z, v) => { if (e < 0) return; ver(Q.trozos); Q.trozos.children.forEach((m, i) => { m.visible = i < n; const a = i * 2.4, r = (1 + 3.6 * rnd(i * 3)) * v; m.position.set(x + Math.cos(a) * r * e, y + (1 + 4.5 * rnd(i * 5)) * v * e - 6 * e * e, z + Math.sin(a) * r * e * .7 + e * v * 2); m.rotation.set(e * 6 + i, e * 4, i); }); };
    const humo = (e, x, y, z, tam, col) => { if (e < 0) return; ver(Q.polvo); Q.polvo.children.forEach((m, i) => { const a = i * 2.4, q = ease(e / 1.1), r = (.5 + 2.6 * rnd(i * 3)) * q * tam; m.position.set(x + Math.cos(a) * r, y + (.2 + 1.1 * rnd(i * 5)) * q * tam, z + Math.sin(a) * r * .6); m.scale.setScalar((.22 + .5 * rnd(i * 7)) * tam * (.3 + q)); m.material.color.set(col); m.material.opacity = .85 * Math.max(0, 1 - e / 1.6); }); };
    const arde = (k, x, y, z) => { ver(Q.fuego); Q.fuego.position.set(x, y, z); Q.llamas.forEach((m, i) => { m.scale.set(k * (.9 + .2 * Math.sin(t * 13 + i)), Math.max(.001, k * (.8 + .32 * Math.sin(t * 17 + i * 2.1))), k); m.rotation.z = .14 * Math.sin(t * 11 + i); }); Q.brillo.material.opacity = .62 * Math.min(1, k); Q.brillo.scale.setScalar(Math.max(.01, 7 * k + .5 * Math.sin(t * 12))); Q.chis.forEach((m, i) => { const q = (t * (.6 + .5 * rnd(i)) + rnd(i * 3)) % 1; m.visible = k > .3; m.position.set((rnd(i * 5) - .5) * 1.2 + .4 * Math.sin(t * 3 + i), .6 + 3.8 * q * k, .2); }); };
    const vuelo = (dx = 0) => { ver(Q.pteros); Q.pteros.children.forEach((g, i) => { g.position.set(-7 + i * 3.6 + 1.5 * local + dx, 9.5 + 1.6 * (i % 2) + .3 * Math.sin(t * 2 + i), -17 - 3 * i); g.userData.al.forEach((a, k) => { a.rotation.x = (k ? 1 : -1) * .55 * Math.sin(t * 7 + i); }); }); };
    if (que === 'rex') { // las fauces se abren sobre la cámara
      selva('roja'); const e = local, ab = .52 + .5 * ease(e / .7) + .035 * Math.sin(t * 38); ruge(Q.rex, ab); Q.rex.scale.setScalar(1.1); Q.rex.rotation.y = -1.12 + .05 * Math.sin(e * 2); Q.rex.position.set(-1.75, -1.2, -4.3 + .45 * e); Q.rex.userData.cab.rotation.z = -.98 - .05 * ease(e / 1.4); Q.rex.userData.h.rotation.z = .42 + .22 * ab;
      pinta(Q.lyra, { x: 1.2, y: -.2, z: 2.5, h: 1.55, pose: 'face', mood: 'crash', yaw: -.35 }); cx = .55; cy = 1.7; cz = 8.1 - .42 * e; mx = .15; my = 3.05; mz = -1; rz = .05 * Math.sin(e * 2.4 + .4); fov = 50; tiembla = .07; }
    else if (que === 'mordida') { // parte un tronco de un bocado
      const g = local - 1.5, c = g < 0 ? .25 + .75 * sua(0, .9, local) * (1 - Math.pow(lim((local - 1.3) / .2), 2)) : 0; selva('roja'); ruge(Q.rex, g < 0 ? c : .06 + .05 * Math.abs(Math.sin(g * 15)) * Math.exp(-g * 2)); Q.rex.scale.setScalar(1.25); Q.rex.rotation.y = -.35; Q.rex.position.set(-4.5, -1.2, -3.6); Q.rex.userData.cab.rotation.z = -.85 - .18 * sua(1.1, 1.5, local);
      ver(Q.tronco); Q.tronco.position.set(2.0, 2.85 - (g > 0 ? 3.2 * g * g : 0), -1.8); Q.tronco.rotation.z = .1; Q.tA.rotation.z = g > 0 ? .9 * ease(g / .5) : 0; Q.tB.rotation.z = g > 0 ? -.9 * ease(g / .5) : 0; Q.tA.position.x = g > 0 ? -.9 * ease(g / .5) : .1; Q.tB.position.x = g > 0 ? .9 * ease(g / .5) : -.1; vuelan(46, g, 1.9, 2.9, -1.4, 1.3); pinta(Q.lyra, { x: 1.3, y: -.15, z: 2.4, h: 1.6, pose: 'face', mood: 'crash', yaw: -.4 });
      cx = -.3 + .25 * local; cy = 1.9; cz = 8.3 - .3 * local; mx = .3; my = 3.3; mz = -2; fov = 50; tiembla = g > 0 ? .03 + .3 * Math.exp(-g * 5) : .03; rz = -.03; }
    else if (que === 'hielo') { // ventisca con un mamut enorme que pasa por detrás
      nieve('ventisca'); nieva(220, .5, .9, 1.25); anda(Q.mamut, t * 3, .28); Q.mamut.position.set(-3.8 + 1.0 * local, -.1, -9.5); Q.mamut.rotation.y = -.25; Q.mamut.scale.setScalar(1.2); Q.mamut.userData.tr.rotation.z = .15 * Math.sin(t * 2); pinta(Q.orion, { x: .5, y: -.05, z: 1.2 + .25 * local, h: 2.9, rot: .07 + .03 * Math.sin(t * 7), pose: 'face', mood: 'crash', yaw: -.25, camina: true, tinte: 0xdcecff }); cx = .9 - .4 * local; cy = 1.5; cz = 7.8 - .3 * local; my = 3.0; mz = -2; tiembla = .03; }
    else if (que === 'pestanas') { // primer plano: los párpados se le cierran con hielo
      nieve('ventisca'); nieva(200, .5, .9, .7); const k = sua(.5, 1.7, local), h = 9.5, e = h / 4.1, tr = .02 * Math.sin(t * 46); pinta(Q.orion, { x: tr, y: -5.6, z: 0, h, pose: 'face', mood: 'crash', yaw: 0, tinte: new T.Color(mz_(1, .66, k), mz_(1, .84, k), 1) }); ver(Q.carambano); const ci = Math.max(.02, ease((local - .95) / .4)); Q.carambano.children.forEach((m, i) => { m.position.set(tr - .1 + (i ? 1 : -1) * .112 * e - Math.sin(t * 22) * .015 * 4.04 * e, -5.6 + 4.075 * e + .25 + .03 * e * Math.sin(t * 2.6 + 1.1), .06); m.userData.pa.scale.y = ci; m.userData.pa.position.y = 0; m.userData.bo.visible = ci > .8; m.userData.es.position.y = .42 * (1 - ci); m.userData.es.children.forEach((q, j) => { q.scale.setScalar(Math.max(.001, ease((local - .2 - .09 * j) / .4))); }); }); cx = .5 - .4 * local; cy = 3.6; cz = 6.5 - .55 * local; mx = 0; my = 4.0; mz = 0; fov = 46; rz = .03 * Math.sin(local * 2); tiembla = .02; }
    else if (que === 'corre') { // ella corre hacia la cámara y el rex pesa detrás
      selva(); const f = t * 6.2; ruge(Q.rex, .55 + .25 * Math.sin(t * 5), f); Q.rex.scale.setScalar(1.15); Q.rex.rotation.y = -1.42 + .05 * Math.sin(f); Q.rex.position.set(-1.5, 0, -9.2 - .6 * local); Q.rex.userData.cab.rotation.z = -.72; Q.sueloS.position.z = (t * 7) % 2; pinta(Q.lyra, { x: 1.0 + .1 * Math.sin(t * 9), y: -.05 + .18 * Math.abs(Math.sin(t * 10)), z: .6 + .5 * local, h: 2.6, pose: 'up', mood: 'crash', yaw: -.15, camina: true }); humo((t * 1.1) % .9, -.6, 0, -5.4, .9, 0xd8b88a); cx = .6 - .3 * local; cy = 1.2; cz = 7.6; mx = .1; my = 3.4; mz = -4; fov = 52; tiembla = .03 + .1 * Math.abs(Math.cos(f)) ** 6; rz = .025 * Math.sin(t * 6.2); }
    else if (que === 'escapa') { // el rex se queda atrás, sin aire
      selva(); ruge(Q.rex, .32 + .2 * Math.sin(t * 9)); Q.rex.scale.setScalar(.95); Q.rex.rotation.y = -1.0; Q.rex.position.set(-1.9, 0, -11 - 1.4 * local); Q.rex.userData.cab.rotation.z = -1.05 + .08 * Math.sin(t * 9); pinta(Q.lyra, { x: .35 + .3 * local, y: .22 * Math.abs(Math.sin(t * 9)), z: 2.0 + .6 * local, h: 2.5, pose: 'up', mood: 'win', yaw: .1, camina: true }); humo((t * 1.4) % .8, .3, 0, 1.2, .45, 0xd8b88a); cx = -.3 + .3 * local; cy = 1.3; cz = 7.8; my = 3.0; mz = -3; tiembla = .03; }
    else if (que === 'leon') { // el león salta detrás de Orion
      nieve(); nieva(90, .22, .25); const s = lim((local - .9) / 1.5), f = t * 13; anda(Q.leon, local < .9 ? f : 0, .75); if (local >= .9) { Q.leon.userData.pa.forEach((p, i) => { p.rotation.z = i < 2 ? 1.1 : -1.0; }); } Q.leon.scale.setScalar(1.55); Q.leon.rotation.y = -1.2; Q.leon.userData.q.rotation.z = -.55 - .1 * Math.sin(t * 30); Q.leon.userData.cab.rotation.z = -.1; Q.leon.position.set(-2.5 + .55 * local, .05 + .75 * Math.sin(s * 2.4), -7.6 + 1.7 * local); pinta(Q.orion, { x: 1.05 + .08 * Math.sin(t * 9), y: .16 * Math.abs(Math.sin(t * 10)), z: 1.4 + .35 * local, h: 2.7, pose: 'face', mood: 'crash', yaw: -.15, camina: true }); humo((t * 1.3) % .8, .8, 0, .6, .5, 0xffffff); cx = .5 - .2 * local; cy = 1.3; cz = 7.8; my = 3.1; mz = -3; fov = 50; tiembla = .05; rz = .03 * Math.sin(t * 5); }
    else if (que === 'fuego' || que === 'retrocede') { // chispa, llama, y el león recula
      const r = que === 'retrocede', k = r ? 1.25 : .05 + 1.15 * ease((local - .55) / .35); nieve(r ? 'noche' : 'noche'); nieva(70, .2, .2); arde(k * .85, .15, 0, .9); ver(Q.leon); anda(Q.leon, r ? -t * 8 : 0, r ? .35 : .1); Q.leon.scale.setScalar(1.55); Q.leon.rotation.y = r ? -.75 : -.9; Q.leon.position.set(r ? -2.7 - .5 * local : -2.5, 0, r ? -4.2 - 2.6 * local : -3.8); Q.leon.userData.q.rotation.z = r ? -.35 - .1 * Math.sin(t * 20) : -.5; Q.leon.userData.cab.rotation.z = r ? -.28 : .05; pinta(Q.orion, { x: 1.5, y: 0, z: -.9, h: 2.9, pose: r ? 'up' : 'hold', mood: r ? 'win' : 'crash', yaw: -.45, tinte: k > .5 ? 0xffe4c4 : 0xa8c4f0 }); Q.hemi.intensity = .42 + .2 * lim(k); cx = r ? -.5 + .4 * local : .3; cy = 1.6; cz = 7.8 - .5 * local; my = 2.9; mz = -2; tiembla = r ? .012 : .012 + .1 * Math.exp(-Math.abs(local - .6) * 7); }
    else if (que === 'nido') { // levanta el huevo
      selva(); ver(Q.nido, Q.huevo); Q.nido.position.set(-.2, 0, .6); Q.nido.scale.setScalar(.95); const s = sua(.9, 1.9, local); pinta(Q.lyra, { x: .9 - .1 * s, y: 0, z: -.6, h: 2.9, pose: local < 1.0 ? 'hold' : 'up', mood: local < 1.0 ? 'neutral' : 'win', yaw: -.25 * (1 - s) }); Q.huevo.position.set(mz_(-.2, .8, s), mz_(.95, 3.95, s) + .05 * Math.sin(t * 8) * s, mz_(.9, -.35, s)); Q.huevo.rotation.z = .15 * Math.sin(t * 5); Q.huevo.scale.setScalar(.7); vuelo(); cx = -.9 + .5 * local; cy = 1.7; cz = 7.4 - .35 * local; my = 3.3; mz = -2; }
    else if (que === 'idea') { // la cabeza con tres cuernos sube por detrás
      selva('roja'); ver(Q.tri, Q.huevo); anda(Q.tri, 0, 0); Q.tri.scale.setScalar(1.5); Q.tri.rotation.y = -1.3; Q.tri.position.set(-1.9, -2.2 + 2.2 * ease(local / .6), -8.2); Q.tri.userData.cab.rotation.z = -.05 + .05 * Math.sin(t * 9); pinta(Q.lyra, { x: 1.0, y: -.1, z: 1.9, h: 2.2, pose: 'up', mood: local > .55 ? 'crash' : 'win', yaw: 0 }); Q.huevo.position.set(1.0, 2.72 + .04 * Math.sin(t * 22), 1.8); Q.huevo.scale.setScalar(.58); cx = .4 - .3 * local; cy = 1.5; cz = 7.8 - .3 * local; my = 3.3; mz = -3; tiembla = .03; }
    else if (que === 'tri') { // embiste hacia la cámara
      selva('roja'); ver(Q.huevo); anda(Q.tri, t * 12, .6); Q.tri.scale.setScalar(1.4); Q.tri.rotation.y = -1.12; Q.tri.position.set(-2.3 + .3 * local, .05, -9.2 + 2.3 * local); Q.tri.userData.cab.rotation.z = -.22 + .1 * Math.sin(t * 12); pinta(Q.lyra, { x: 1.15 + .1 * Math.sin(t * 9), y: .2 * Math.abs(Math.sin(t * 10)), z: 1.9 + .2 * local, h: 2.3, pose: 'up', mood: 'crash', yaw: -.1, camina: true }); Q.huevo.position.set(Q.lyra.position.x, Q.lyra.position.y + 2.86, 1.8); Q.huevo.scale.setScalar(.58); humo((t * 1.5) % .8, -1.2, 0, -3.4 + 2 * local, 1.0, 0xe0c090); cx = .6; cy = 1.3; cz = 7.9; my = 3.1; mz = -3; tiembla = .07; rz = .03 * Math.sin(t * 7); }
    else if (que === 'mamut') { // el mamut, enorme, y él con una lanza de palo
      nieve(); nieva(80, .2, .3); anda(Q.mamut, t * 2.4, .2); Q.mamut.scale.setScalar(1.45); Q.mamut.rotation.y = -1.0; Q.mamut.position.set(-1.7, 0, -7.5 + .5 * local); Q.mamut.userData.tr.rotation.z = .3 + .25 * Math.sin(t * 3); Q.mamut.userData.cab.rotation.z = .05 * Math.sin(t * 2); pinta(Q.orion, { x: 1.2, y: 0, z: 1.3, h: 2.4, pose: 'up', mood: 'win', yaw: -.4 }); cx = 1.0 - .5 * local; cy = 1.1; cz = 7.8 - .4 * local; my = 3.9; mz = -4; fov = 54; rz = -.03; }
    else if (que === 'carne') { nieve(); nieva(80, .2, .3); ver(Q.carne); Q.carne.position.set(-.85, 0, -2.4); Q.carne.scale.setScalar(.82 * (.3 + .7 * ease(local / .35))); Q.carne.rotation.y = .18 * Math.sin(local * 1.2); Q.cubo.visible = local > 1.15; const c = ease((local - 1.15) / .25); Q.cubo.scale.setScalar(1.25 - .25 * c); anda(Q.mamut, t * 2, .2); Q.mamut.position.set(5 + .4 * local, 0, -19); Q.mamut.rotation.y = .3; pinta(Q.orion, { x: 1.2, y: 0, z: 1.2, h: 2.5, pose: local > .9 ? 'up' : 'hold', mood: 'win', yaw: -.4 }); cx = -.8 + .45 * local; cy = 1.6; cz = 7.9 - .3 * local; my = 2.9; mz = -3; tiembla = .01 + .08 * Math.exp(-Math.abs(local - 1.2) * 6); }
    else if (que === 'anochece') { const k = sua(0, 1.3, local); selva(k > .55 ? 'noche' : 'tarde'); if (k > .55) { ver(Q.luna); Q.luna.position.set(-5.5, 15.5, -40); } else { ver(Q.solP); Q.solP.position.set(-6, mz_(10, 2, k / .55), -60); } ver(Q.cuello); Q.cuello.position.set(-5, 0, -24); pinta(Q.lyra, { x: .5, y: 0, z: .8, h: 2.7, pose: 'hold', mood: k > .55 ? 'crash' : 'neutral', yaw: -.3 + .5 * k, tinte: k > .55 ? 0x9fc4ff : 0xffd8c0 }); cx = -.5 + .4 * local; cy = 1.5; cz = 7.8 - .4 * local; my = 3.4; mz = -4; }
    else if (que === 'ojos') { selva('noche'); ver(Q.ojos, Q.luna); Q.luna.position.set(6, 17, -42); Q.ojos.children.forEach((g, i) => { const l = i % 2 ? 1 : -1, n = Math.floor(i / 2), x = l * (1.15 + .55 * (n % 3) + .5 * rnd(i)), y = .7 + .5 * n + .3 * rnd(i * 3), s = ease((local - .15 - .11 * i) / .25), bl = Math.sin(t * 1.3 + i * 2.1) > .96 ? .08 : 1; g.position.set(x, y, -2.6 - 1.1 * rnd(i * 7) + .25 * local); g.scale.set(Math.max(.001, s * 1.25), Math.max(.001, s * bl * 1.25), 1); }); pinta(Q.lyra, { x: .03 * Math.sin(t * 40), y: -.05, z: 1.6, h: 2.3, pose: 'face', mood: 'crash', yaw: .5 * Math.sin(local * 2.6), tinte: 0xb0d0ff }); cx = .25 * Math.sin(local * 1.4); cy = 1.6; cz = 8.2 - .55 * local; my = 3.0; mz = -2; tiembla = .01; }
    else if (que === 'gente') { nieve('noche'); nieva(60, .18, .15); ver(Q.choza, Q.gente); Q.choza.position.set(-1.6, -.05, -6.6); Q.choza.scale.setScalar(1.15); Q.choza.rotation.y = .25; arde(.75, 1.0, 0, -2.0); Q.gente.children.forEach((g, i) => { const [x, z] = [[-1.75, -2.2], [-.35, -3.4], [-.95, -.9], [2.9, -4.4]][i]; g.position.set(x, .1 * Math.abs(Math.sin(t * 5 + i)), z); g.rotation.y = -.1 * x; g.userData.b.forEach((b, k) => { b.rotation.z = (k ? 1 : -1) * ((k + i) % 2 ? .35 : 2.5 + .35 * Math.sin(t * 9 + i)); }); }); pinta(Q.orion, { x: 1.35, y: 0, z: .9, h: 2.8, pose: 'up', mood: 'win', yaw: -.35, tinte: 0xffe8d0 }); cx = .8 - .4 * local; cy = 1.6; cz = 8.0 - .4 * local; my = 3.1; mz = -4; Q.hemi.intensity = .55; }
    else if (que === 'cachorro' || que === 'cachorrod') { nieve('noche'); nieva(60, .18, .15); ver(Q.choza); Q.choza.position.set(2.6, -.05, -8); arde(.7, -2.7, 0, -3); anda(Q.perro, t * 9, .3); const du = que === 'cachorrod'; Q.perro.scale.setScalar(du ? .4 : .74); Q.perro.rotation.y = (du ? -1.7 : -1.15) + .12 * Math.sin(t * 6); Q.perro.position.set(du ? .42 : -.95, .32 * Math.abs(Math.sin(t * 6.5)), du ? 2.0 : .6); Q.perro.userData.cola.rotation.x = .7 * Math.sin(t * 22); Q.perro.userData.q.rotation.z = -.35; Q.perro.userData.cab.rotation.x = .2 * Math.sin(t * 4); pinta(Q.orion, { x: du ? 0 : 1.4, y: 0, z: -.2, h: du ? 2.7 : 3.0, pose: 'up', mood: 'win', yaw: -.45, tinte: 0xffe8d0 }); Q.hemi.intensity = .6; cx = -.4 + .3 * local; cy = 1.5; if (du) { Q.choza.position.x = -1; } cz = (du ? 8 : 7.3) - .4 * local; my = du ? 2.9 : 2.75; mz = -2; }
    else if (que === 'gana') { // triunfo sobre el mamut... y de golpe llega la ventisca
      const k = sua(1.55, 2.0, local); nieve(k > .5 ? 'ventisca' : ''); nieva(k > .5 ? 220 : 60, k > .5 ? .6 : .2, k > .5 ? 1.1 : .2, 1 + .4 * k); anda(Q.mamut, t * 3, .25); Q.mamut.scale.setScalar(.84); Q.mamut.rotation.y = -.7; Q.mamut.position.set(-.3, 0, -4.6); Q.mamut.userData.tr.rotation.z = .7 + .3 * Math.sin(t * 5); pinta(Q.orion, { x: -.6, y: 3.72 + .06 * Math.sin(t * 6), z: -4.5, h: 2.3, pose: k > .5 ? 'face' : 'up', mood: k > .5 ? 'crash' : 'win', yaw: .1 }); cx = .9 - .35 * local; cy = 1.5; cz = 8.0 - .35 * local; my = 4.35; mz = -4; fov = 54; tiembla = .01 + .05 * k; }
    else if (que === 'invierno') { // la nieve sube hasta el cuello
      nieve('ventisca'); nieva(220, .6, .8, 1.3); ver(Q.choza, Q.capa); Q.choza.position.set(-1.9, -.1, -6); const y = mz_(.0, 2.05, ease(local / 2.3)); Q.capa.position.set(0, y - .3, 4.6 - 12); pinta(Q.orion, { x: .75 + .03 * Math.sin(t * 44), y: 0, z: 1.2, h: 3.0, pose: 'face', mood: 'crash', yaw: -.2, tinte: 0xcfe4ff }); Q.capa.position.z = -4; cx = .5 - .3 * local; cy = 2.8; cz = 7.8 - .35 * local; my = 3.1; mz = -3; tiembla = .03; }
    else if (que === 'playa') { playa(); vuelo(1); ver(Q.cuello, Q.solP); Q.solP.position.set(-9, 20, -72); Q.cuello.scale.setScalar(.92); Q.cuello.position.set(-3.9 + .25 * local, -.9, -15); Q.cuello.rotation.y = .2; Q.cuello.rotation.z = .02 * Math.sin(t * 1.5); const k = local > .9; pinta(Q.lyra, { x: 1.0, y: .12 * (k ? Math.abs(Math.sin(t * 6)) : 0), z: .6, h: 2.6, pose: k ? 'up' : 'hold', mood: 'win', yaw: .25 * Math.sin(t * 1.5) }); cx = -.7 + .28 * local; cy = 1.5; cz = 8.0 - .3 * local; my = 3.5; mz = -4; fov = 52; }
    else { // luz: un segundo sol baja y crece
      const k = lim(local / 2.3), c = k * k; playa(c > .3 ? 'fulgor' : ''); ver(Q.meteo, Q.meteoH, Q.cuello); Q.cuello.scale.setScalar(.8); Q.cuello.position.set(-4.6, -.9, -16); Q.cuello.rotation.z = .08; const x = mz_(4.5, 2.6, k), y = mz_(17, 13.6, k), s = .25 + 1.9 * c; Q.meteo.position.set(x, y, -26); apuntar(Q.meteo, -.55, -.8, .25); Q.meteo.scale.setScalar(s); Q.meteo.userData.roca.rotation.x = t * 2; Q.meteoH.position.set(x, y, -25); Q.meteoH.scale.setScalar(4 + 16 * c); Q.meteoH.material.opacity = .55 + .2 * Math.sin(t * 16); pinta(Q.lyra, { x: -.7, y: 0, z: 1.2, h: 2.4, pose: c > .3 ? 'face' : 'hold', mood: c > .12 ? 'crash' : 'neutral', yaw: .35, tinte: c > .3 ? 0xffdcb8 : 0xffffff }); cx = .4 - .3 * local; cy = 1.1; cz = 8.0 - .3 * local; my = 4.3; mz = -5; fov = 54; tiembla = .01 + .07 * c; }
    if (que !== 'corre') Q.sueloS.position.z = 0;
    const n = t * 31; Q.camara.fov = fov; Q.camara.position.set(cx + tiembla * Math.sin(n), cy + tiembla * Math.cos(n * 1.3), cz); Q.camara.lookAt(mx, my, mz); Q.camara.rotateZ(rz);
    return { escena: Q.escena, camara: Q.camara };
  }
  // ---------------------------------------------------------------- poder: supervelocidad contra invisibilidad (video 27)
  // Ciudad hecha por código; los personajes van DENTRO de la escena 3D. Lyra invisible se ve como silueta de cristal (solo para el público).
  // Orion: pod_bala (arde delante de una bala), _horno (la pizza se tuesta en el aire), _gana, _lluvia, _burgers, _escudo, _imparable, _parpado,
  // _cancha, _muro. Lyra: pod_borra, _ciega, _luz (ojo gigante), _pasea, _camion, _una, _baja, _ojos, _ve, _susto. duelo_poder parte la pantalla.
  const PW = {};
  function crearPoder() {
    if (!P.escena) crearPlaneta();
    PW.escena = new T.Scene(); PW.camara = new T.PerspectiveCamera(48, 9 / 16, .1, 400); PW.escena.fog = new T.Fog(0xcfe9ff, 30, 120);
    PW.cielos = { dia: cielo('#2f8fe0', '#dff3ff'), fuego: cielo('#3a1a4a', '#ff9a4a'), lluvia: cielo('#39485e', '#9fb0c0'), tarde: cielo('#4a3fa0', '#ffb07a'), oscuro: cielo('#020308', '#0a1020'), dentro: cielo('#5a1a3a', '#ff8a7a') };
    const gr = (p = PW.escena) => { const o = new T.Group(); p.add(o); return o; };
    const pz = (p, geo, col, x, y, z, b = 1.05, ex = {}) => { const m = b ? conContorno(new T.Mesh(geo, toon(col, ex)), b) : new T.Mesh(geo, toon(col, ex)); m.position.set(x, y, z); p.add(m); return m; };
    const luz = (col, ex = {}) => new T.MeshBasicMaterial(Object.assign({ color: col, fog: false }, ex));
    const el = (p, col, x, y, z, sx, sy, sz, b = 1.05) => { const m = pz(p, new T.SphereGeometry(1, 24, 16), col, x, y, z, b); m.scale.set(sx, sy, sz); return m; };
    // --- Calle: 12 filas de edificios que se pueden desplazar en z
    PW.calle = gr(); pz(PW.calle, new T.PlaneGeometry(8, 200), 0x4a4f5e, 0, 0, -80, 0).rotation.x = -Math.PI / 2; for (const s of [-1, 1]) pz(PW.calle, new T.BoxGeometry(5, .3, 200), 0xb9bcc6, s * 6.5, .05, -80, 0);
    PW.rayas = gr(PW.calle); for (let i = 0; i < 24; i++) { const r = new T.Mesh(new T.PlaneGeometry(.28, 2.2), luz(0xffe27a, { fog: true })); r.rotation.x = -Math.PI / 2; r.position.set(0, .02, 6 - i * 5); PW.rayas.add(r); }
    PW.filas = gr(PW.calle); const cols = ['#e2855a', '#f0c46a', '#7fb0d8', '#d86a6a', '#8fc49a', '#c9a0d8'];
    const fachada = (col, k) => { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const q = c.getContext('2d'); q.fillStyle = col; q.fillRect(0, 0, 128, 256); for (let a = 0; a < 4; a++) for (let b = 0; b < 8; b++) { q.fillStyle = '#2a2438'; q.fillRect(9 + a * 30, 10 + b * 31, 22, 23); q.fillStyle = rnd(a * 7 + b * 3 + k) > .6 ? '#ffe49a' : '#9fdcf6'; q.fillRect(12 + a * 30, 13 + b * 31, 16, 17); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
    const tx = cols.map(fachada); for (let i = 0; i < 24; i++) { const s = i % 2 ? 1 : -1, H = 9 + 15 * rnd(i * 3), f = gr(PW.filas); f.userData.z = -Math.floor(i / 2) * 9; const m = pz(f, new T.BoxGeometry(6.4, H, 8), 0xffffff, s * 11.6, H / 2, 0, 1.015, { map: tx[i % 6] }); pz(f, new T.BoxGeometry(6.9, .5, 8.4), 0x3a3448, s * 11.6, H + .2, 0, 0); if (i % 4 < 2) { const t = gr(f); t.position.set(s * 5.1, 0, 2.5); pz(t, new T.CylinderGeometry(.13, .18, 2.4, 8), 0x7a5030, 0, 1.3, 0, 1.15); el(t, 0x58b04e, 0, 3.3, 0, 1.15, 1.3, 1.15); el(t, 0x74c95f, .4, 3.9, .3, .7, .75, .7); } else { pz(f, new T.CylinderGeometry(.08, .11, 5, 8), 0x3a4050, s * 4.7, 2.6, 2.5, 1.2); pz(f, new T.BoxGeometry(1.1, .14, .3), 0x3a4050, s * 4.2, 5.05, 2.5, 1.1); el(f, 0xfff2b0, s * 3.8, 4.95, 2.5, .2, .14, .2, 0); } }
    PW.fondo = gr(); for (let i = 0; i < 15; i++) { const H = 22 + 26 * rnd(i * 5); pz(PW.fondo, new T.BoxGeometry(7, H, 5), [0x7f9fc8, 0x90afd4, 0x6f8fba][i % 3], -50 + i * 7.2, H / 2, -112, 0); }
    // --- Líneas de velocidad, llamas, choque
    PW.lineas = gr(); for (let i = 0; i < 70; i++) { const m = new T.Mesh(new T.BoxGeometry(.035, .035, 1), luz(0xffffff, { transparent: true, opacity: .7 })); PW.lineas.add(m); }
    PW.llamas = gr(); for (let i = 0; i < 46; i++) { const k = i % 3, g = new T.ConeGeometry([.34, .24, .14][k], [1.9, 1.4, .9][k], 8); g.translate(0, [.95, .7, .45][k], 0); PW.llamas.add(new T.Mesh(g, luz([0xff4a1a, 0xff9a1f, 0xffe98a][k], { transparent: true, opacity: .92 }))); }
    PW.choque = new T.Mesh(new T.SphereGeometry(1, 40, 24, 0, 6.2832, 0, 1.5), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: { value: 0 }, c: { value: new T.Color(0xffa040) }, a: { value: 1 } }, vertexShader: 'varying vec3 o,n,v;void main(){o=position;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform float t,a;uniform vec3 c;varying vec3 o,n,v;void main(){float f=pow(1.-abs(dot(n,v)),1.6);float b=.5+.5*sin(o.y*26.-t*40.+sin(atan(o.x,o.z)*9.)*1.5);gl_FragColor=vec4(mix(c,vec3(1.,.96,.8),f),a*(f*.95+.18*b*smoothstep(.0,.6,o.y)));}' })); PW.escena.add(PW.choque);
    PW.aros = gr(); for (let i = 0; i < 4; i++) PW.aros.add(new T.Mesh(new T.TorusGeometry(1, .035, 8, 60), luz(0xffffff, { transparent: true })));
    PW.brillo = halo(8, 0xff8a3a, .7); PW.escena.add(PW.brillo);
    // --- Bala, pizza, hamburguesas
    PW.bala = gr(); { const a = pz(PW.bala, new T.CylinderGeometry(.55, .55, 1.7, 28), 0xd9a032, 0, 0, -.9, 1.05); a.rotation.x = Math.PI / 2; const pu = [[0, 1.7], [.16, 1.55], [.34, 1.15], [.47, .65], [.53, .1], [.53, 0]].reverse().map(([r, y]) => new T.Vector2(r, y)); const b = pz(PW.bala, new T.LatheGeometry(pu, 28), 0xdfe6f0, 0, 0, 0, 1.05); b.rotation.x = Math.PI / 2; const c = pz(PW.bala, new T.TorusGeometry(.55, .06, 8, 30), 0x9a6a1a, 0, 0, -.1, 0); for (const s of [-.2, .2]) { const l = new T.Mesh(new T.BoxGeometry(.07, .07, 1.5), luz(0xfff4c8)); l.position.set(-.33 + s * .3, .42, -.9); PW.bala.add(l); } }
    PW.pizza = gr(); { const m = pz(PW.pizza, new T.CylinderGeometry(1, 1, .12, 30), 0xe8b060, 0, 0, 0, 1.05); PW.masa = m.material; const q = pz(PW.pizza, new T.CylinderGeometry(.86, .86, .14, 30), 0xffd45a, 0, .01, 0, 0); PW.queso = q.material; for (let i = 0; i < 8; i++) { const a = i * 2.4, r = .22 + .5 * rnd(i); pz(PW.pizza, new T.CylinderGeometry(.14, .14, .06, 14), 0xc8352a, Math.cos(a) * r, .09, Math.sin(a) * r, 1.1); } }
    const burger = () => { const g = gr(); el(g, 0xd98a3a, 0, 0, 0, 1, .28, 1); pz(g, new T.CylinderGeometry(1.02, 1.02, .26, 26), 0x6a3a22, 0, .3, 0, 1.05); const q = pz(g, new T.BoxGeometry(1.62, .09, 1.62), 0xffc42a, 0, .48, 0, 1.05); q.rotation.y = .5; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; el(g, 0x6cc24a, Math.cos(a) * .92, .56 + .05 * (i % 2), Math.sin(a) * .92, .26, .09, .2, 1.08); } pz(g, new T.CylinderGeometry(.94, .94, .1, 22), 0xe2453c, 0, .62, 0, 0); const p = pz(g, new T.SphereGeometry(1, 24, 12, 0, 6.2832, 0, 1.5708), 0xe89a44, 0, .68, 0, 1.05); p.scale.y = .72; for (let i = 0; i < 12; i++) { const a = i * 2.4, r = .18 + .55 * Math.sqrt(i / 12); const s = el(g, 0xfff0c8, Math.cos(a) * r, .68 + .72 * Math.sqrt(1 - r * r) + .01, Math.sin(a) * r, .06, .035, .06, 0); } return g; };
    PW.burger = burger(); PW.mordidas = [0, 1, 2].map(() => gr(PW.burger)); PW.monte = gr(); { let n = 0; for (let f = 0; f < 6; f++) for (let i = 0; i < 6 - f; i++) for (const z of f < 2 ? [0, 1] : [0]) { const b = burger(); PW.monte.add(b); b.scale.setScalar(.56); b.userData = { x: (i - (5 - f) / 2) * 1.2 + .1 * (rnd(n) - .5), y: f * .8 + .16, z: -z * 1.15, n: n++ }; } PW.monteN = n; }
    PW.bolo = gr(); for (let i = 0; i < 16; i++) { const a = i * 2.4; el(PW.bolo, [0xe8a04a, 0x7a4426, 0x6cc24a, 0xffc42a, 0xe2453c][i % 5], .2 * Math.cos(a) * rnd(i), .16 * Math.sin(a * 1.3) * rnd(i + 4), .12 * Math.sin(a), .11, .09, .1, 1.1); }
    // --- Gente, camión, farola, muro, escudo
    PW.gente = gr(); for (let i = 0; i < 6; i++) { const g = gr(PW.gente), pi = [0xe0a878, 0x8a5a3a, 0xf0c8a0, 0xc48a5a, 0xa8704a, 0xeab68a][i], ro = [0xe2453c, 0x2f8fd8, 0xffc42a, 0x4fae5a, 0x9a5ad0, 0xff8a3d][i], pe = [0x2a1a12, 0x14100e, 0xc88a3a, 0x6a2a18, 0x1a1414, 0xb8b8c0][i]; pz(g, new T.CylinderGeometry(.34, .42, 1.15, 14), ro, 0, 1.75, 0, 1.06); for (const s of [-1, 1]) pz(g, new T.CapsuleGeometry(.15, .8, 5, 10), 0x2c3a5a, s * .19, .65, 0, 1.08); el(g, pi, 0, 2.75, 0, .4, .45, .4); el(g, pe, 0, 2.98, -.08, .45, .32, .43); if (i % 2) el(g, pe, 0, 2.6, -.28, .4, .5, .2); g.userData.ojos = gr(g); for (const s of [-1, 1]) { const o = new T.Mesh(new T.SphereGeometry(.095, 12, 10), luz(0xffffff)); o.position.set(s * .15, 2.82, .35); g.userData.ojos.add(o); const q = new T.Mesh(new T.SphereGeometry(.048, 8, 6), luz(0x0a0712)); q.position.set(s * .15, 2.82, .435); g.userData.ojos.add(q); } g.userData.boca = new T.Mesh(new T.CircleGeometry(.11, 18), luz(0x4a1418)); g.userData.boca.position.set(0, 2.55, .385); g.add(g.userData.boca); g.userData.b = [-1, 1].map((s) => { const b = gr(g); b.position.set(s * .42, 2.2, 0); pz(b, new T.CapsuleGeometry(.12, .7, 5, 10), ro, 0, -.42, 0, 1.08); el(b, pi, 0, -.95, 0, .14, .14, .14); return b; }); }
    PW.camion = gr(); { const g = PW.camion; pz(g, new T.BoxGeometry(4.2, 3.9, 9), 0xf4f6fa, 0, 3.5, -6.2, 1.02); pz(g, new T.BoxGeometry(3.9, 3.3, 2.4), 0xe2352c, 0, 2.7, 0, 1.03); pz(g, new T.BoxGeometry(3.5, 1.25, .12), 0x9fe0ff, 0, 3.45, 1.22, 1.03); pz(g, new T.BoxGeometry(2.3, 1.1, .2), 0x2a2f3a, 0, 1.75, 1.24, 1.04); for (let i = 0; i < 5; i++) pz(g, new T.BoxGeometry(2.15, .1, .12), 0xd8dfe8, 0, 1.33 + i * .2, 1.34, 0); pz(g, new T.BoxGeometry(4.2, .5, .5), 0xc8d0da, 0, .85, 1.3, 1.04); for (const s of [-1, 1]) { const f = new T.Mesh(new T.SphereGeometry(.36, 20, 14), luz(0xfff6c0)); f.position.set(s * 1.5, 1.7, 1.22); g.add(f); const h = halo(3.2, 0xfff0a0, .85); h.position.set(s * 1.5, 1.7, 1.75); g.add(h); const r = pz(g, new T.CylinderGeometry(.72, .72, .6, 22), 0x16161e, s * 1.7, .7, .2, 1.05); r.rotation.z = Math.PI / 2; pz(g, new T.BoxGeometry(.3, .8, .2), 0x2a2f3a, s * 2.25, 3.3, .9, 1.08); } for (const s of [-1, 1]) el(g, 0xffb020, s * .9, 4.45, .9, .18, .13, .18); PW.chofer = gr(g); el(PW.chofer, 0xe0a878, .8, 3.45, 1.0, .4, .45, .3); }
    PW.farola = gr(); pz(PW.farola, new T.CylinderGeometry(.16, .2, 7, 12), 0x3a4050, 0, 3.5, 0, 1.15); pz(PW.farola, new T.CylinderGeometry(.34, .4, .5, 14), 0x2a2f3a, 0, .25, 0, 1.08); PW.estrellas = gr(); for (let i = 0; i < 5; i++) { const s = new T.Shape(); for (let k = 0; k < 10; k++) { const r = k % 2 ? .12 : .28, a = k / 10 * 6.283; s[k ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } s.closePath(); const m = new T.Mesh(new T.ShapeGeometry(s), luz(0xffe23f, { side: T.DoubleSide })); const b = new T.Mesh(m.geometry, luz(0x0a0712, { side: T.DoubleSide })); b.scale.setScalar(1.3); b.position.z = -.02; m.add(b); PW.estrellas.add(m); }
    PW.muro = gr(); PW.ladrillos = []; for (let f = 0; f < 17; f++) for (let i = 0; i < 11; i++) { const m = pz(PW.muro, new T.BoxGeometry(1.14, .54, .6), [0xc2553a, 0xa8452f, 0xd06a48, 0xb54c34][Math.floor(rnd(f * 13 + i) * 4)], (i - 5) * 1.2 + (f % 2) * .6, .3 + f * .6, 0, 1.05); m.userData = { x: m.position.x, y: m.position.y }; PW.ladrillos.push(m); }
    PW.escudo = new T.Mesh(new T.SphereGeometry(1.5, 36, 18, 0, 6.2832, 0, 1.0), toon(0x3f4a66, { side: T.DoubleSide })); PW.escudo.add(new T.Mesh(new T.SphereGeometry(1.54, 36, 18, 0, 6.2832, 0, 1.03), tintaMat)); { const a = new T.Mesh(new T.TorusGeometry(1.27, .09, 8, 40), toon(0xff8a3d)); a.rotation.x = Math.PI / 2; a.position.y = .8; PW.escudo.add(a); } PW.escena.add(PW.escudo);
    // --- Cancha de fútbol americano con gradas
    PW.cancha = gr(); { const c = document.createElement('canvas'); c.width = 1200; c.height = 540; const q = c.getContext('2d'); for (let i = 0; i < 12; i++) { q.fillStyle = i === 0 ? '#2f6fd8' : i === 11 ? '#d8392f' : i % 2 ? '#3f9a48' : '#4fb058'; q.fillRect(i * 100, 0, 100, 540); } q.strokeStyle = '#fff'; q.lineWidth = 8; for (let i = 1; i < 12; i++) { q.beginPath(); q.moveTo(i * 100, 0); q.lineTo(i * 100, 540); q.stroke(); } q.strokeRect(5, 5, 1190, 530); q.fillStyle = '#fff'; q.font = '900 54px Mont, Arial'; q.textAlign = 'center'; for (let i = 2; i < 11; i++) { const n = String((i - 1 <= 5 ? i - 1 : 11 - i) * 10); q.fillText(n, i * 100, 500); q.save(); q.translate(i * 100, 62); q.rotate(Math.PI); q.fillText(n, 0, 0); q.restore(); } for (let i = 100; i < 1100; i += 10) { q.fillRect(i, 180, 3, 14); q.fillRect(i, 346, 3, 14); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const m = new T.Mesh(new T.PlaneGeometry(40, 18), new T.MeshBasicMaterial({ map: t })); m.rotation.set(-Math.PI / 2, 0, Math.PI / 2); PW.cancha.add(m); pz(PW.cancha, new T.PlaneGeometry(200, 200), 0x3a7a44, 0, -.05, -40, 0).rotation.x = -Math.PI / 2;
      for (const s of [-1, 1]) for (let f = 0; f < 6; f++) { pz(PW.cancha, new T.BoxGeometry(1.4, .9, 44), f % 2 ? 0x8f9ab0 : 0x7a859c, s * (11.5 + f * 1.4), .45 + f * .9, 0, 1.01); for (let i = 0; i < 26; i++) el(PW.cancha, [0xe2453c, 0xffd23f, 0x3f8fe0, 0xffffff, 0xff8a3d][Math.floor(rnd(i * 7 + f * 3 + s) * 5)], s * (11.4 + f * 1.4), 1.25 + f * .9, -20.5 + i * 1.64, .34, .42, .34, 0); } for (const z of [-20.5]) { pz(PW.cancha, new T.CylinderGeometry(.14, .14, 2.4, 8), 0xffd23f, 0, 1.2, z, 1.2); const b = pz(PW.cancha, new T.CylinderGeometry(.12, .12, 5, 8), 0xffd23f, 0, 2.4, z, 1.2); b.rotation.z = Math.PI / 2; for (const s of [-2.5, 2.5]) pz(PW.cancha, new T.CylinderGeometry(.12, .12, 4, 8), 0xffd23f, s, 4.4, z, 1.2); } }
    PW.estela = new T.Mesh(new T.PlaneGeometry(1, 1), luz(0xff8a2a, { transparent: true, opacity: .9 })); PW.estela.rotation.x = -Math.PI / 2; PW.estela2 = new T.Mesh(new T.PlaneGeometry(1, 1), luz(0xfff0a0, { transparent: true, opacity: .95 })); PW.estela2.rotation.x = -Math.PI / 2; PW.escena.add(PW.estela, PW.estela2);
    // --- Ojo gigante de cristal con los rayos que lo atraviesan
    PW.ojo = gr(); { const c = new T.Mesh(new T.SphereGeometry(2.6, 48, 32), new T.MeshBasicMaterial({ color: 0xbff0ff, transparent: true, opacity: .20, depthWrite: false })); PW.ojo.add(c); const b = new T.Mesh(new T.SphereGeometry(2.66, 48, 32), new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 n,v;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec3 n,v;void main(){float f=1.-abs(dot(n,v));gl_FragColor=vec4(.75,.96,1.,smoothstep(.45,1.,f)*.95);}' })); PW.ojo.add(b); const ir = new T.Mesh(new T.RingGeometry(.5, 1.3, 48), luz(0x5a48f0, { transparent: true, opacity: .9, side: T.DoubleSide })); ir.position.x = -2.42; ir.rotation.y = -Math.PI / 2; PW.ojo.add(ir); const cr = new T.Mesh(new T.SphereGeometry(.75, 28, 18), luz(0xdff8ff, { transparent: true, opacity: .4, depthWrite: false })); cr.scale.x = .45; cr.position.x = -1.85; PW.ojo.add(cr); const re = new T.Mesh(new T.SphereGeometry(2.52, 40, 24, Math.PI - 1.0, 2.0, .9, 1.35), luz(0xff6a8a, { transparent: true, opacity: .32, side: T.DoubleSide, depthWrite: false })); PW.ojo.add(re); for (let i = 0; i < 9; i++) { const a = -.9 + i * .22; const v = new T.Mesh(new T.TorusGeometry(2.5, .02, 5, 20, .5), luz(0xff4a6a, { transparent: true, opacity: .5 })); v.rotation.set(a, 0, -.25); PW.ojo.add(v); } }
    PW.rayos = gr(); for (let i = 0; i < 7; i++) { const g = gr(PW.rayos); g.position.y = (i - 3) * .36; const m = new T.Mesh(new T.BoxGeometry(18, .085, .085), luz([0xff5a5a, 0xffa03a, 0xffe23f, 0x6ae86a, 0x4ad8ff, 0x6a8aff, 0xc07aff][i], { transparent: true, opacity: .95 })); g.add(m); g.userData.p = [0, 1, 2, 3].map(() => { const s = halo(.85, 0xffffff, .95); g.add(s); return s; }); }
    // Los dos ojos de Lyra flotando solos.
    PW.ojos = gr(); for (const s of [-1, 1]) { const g = gr(PW.ojos); g.position.x = s * .27; el(g, 0xffffff, 0, 0, 0, .25, .25, .25, 1.09); const i = gr(g); g.userData.i = i; const a = new T.Mesh(new T.CircleGeometry(.145, 28), luz(0x6a58e8)); a.position.z = .252; i.add(a); const a2 = new T.Mesh(new T.RingGeometry(.12, .15, 28), luz(0x2a2070)); a2.position.z = .255; i.add(a2); const p = new T.Mesh(new T.CircleGeometry(.075, 20), luz(0x0a0712)); p.position.z = .258; i.add(p); const l = new T.Mesh(new T.CircleGeometry(.04, 12), luz(0xffffff)); l.position.set(.05, .06, .262); i.add(l); for (let k = 0; k < 4; k++) { const v = new T.Mesh(new T.ConeGeometry(.018, .13, 5), luz(0x0a0712)); const an = 1.57 + s * -(.1 + k * .28); v.position.set(Math.cos(an) * .28, Math.sin(an) * .28, .06); v.rotation.z = an - 1.57; g.add(v); } }
    PW.gotas = gr(); for (let i = 0; i < 130; i++) { const g = new T.SphereGeometry(.07, 8, 6); g.scale(1, 2.2, 1); PW.gotas.add(new T.Mesh(g, luz(0x9fdcff, { transparent: true, opacity: .9 }))); } PW.salpica = gr(); for (let i = 0; i < 26; i++) PW.salpica.add(new T.Mesh(new T.SphereGeometry(.07, 8, 6), luz(0xeafaff)));
    PW.nubes = gr(); for (let i = 0; i < 16; i++) { const m = new T.Mesh(new T.IcosahedronGeometry(1, 2), toon(0x5a6a80, { fog: false })); m.position.set(-22 + 44 * rnd(i), 17 + 5 * rnd(i * 3), -30 - 20 * rnd(i * 7)); m.scale.set(8 + 4 * rnd(i), 3, 4); PW.nubes.add(m); }
    PW.polvo = gr(); for (let i = 0; i < 40; i++) PW.polvo.add(new T.Mesh(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial({ color: 0xe8d8c8, transparent: true, depthWrite: false, fog: false })));
    const fig = (id) => { const c = document.createElement('canvas'); c.width = 1200; c.height = 1800; const tx2 = new T.CanvasTexture(c); tx2.generateMipmaps = false; tx2.minFilter = T.LinearFilter; const ge = new T.PlaneGeometry(3.7333, 5.6); ge.translate(0, 2.5, 0); const m = new T.Mesh(ge, new T.MeshBasicMaterial({ map: tx2, transparent: true, alphaTest: .03, fog: false })); m.userData = { c, tx: tx2, id, g: c.getContext('2d') }; PW.escena.add(m); return m; }; PW.orion = fig(1); PW.lyra = fig(2); PW.aux = document.createElement('canvas'); PW.aux.width = 1200; PW.aux.height = 1800;
    PW.hemi = new T.HemisphereLight(0xffffff, 0x8a8070, .62); PW.dir = new T.DirectionalLight(0xffffff, .78); PW.dir.position.set(-5, 9, 8); PW.escena.add(PW.hemi, PW.dir);
    PW.grupos = [PW.calle, PW.fondo, PW.lineas, PW.llamas, PW.choque, PW.aros, PW.brillo, PW.bala, PW.pizza, PW.burger, PW.monte, PW.bolo, PW.gente, PW.camion, PW.farola, PW.estrellas, PW.muro, PW.escudo, PW.cancha, PW.estela, PW.estela2, PW.ojo, PW.rayos, PW.ojos, PW.gotas, PW.salpica, PW.nubes, PW.polvo, PW.orion, PW.lyra];
  }
  function poder(lugar, local, t) {
    if (!PW.escena) crearPoder();
    const que = lugar.slice(4), ver = (...o) => o.forEach((x) => { x.visible = true; }), lim = (x) => Math.min(Math.max(x, 0), 1), sua = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mz_ = (a, b, k) => a + (b - a) * k; PW.grupos.forEach((o) => { o.visible = false; o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); });
    let cx = 0, cy = 2, cz = 8, mx = 0, my = 3, mz = -4, rz = 0, fov = 50, tiembla = .012;
    const tono = (c, niebla, a, b, hi, di, hc = 0xffffff, dc = 0xffffff) => { PW.escena.background = PW.cielos[c]; PW.escena.fog.color.set(niebla); PW.escena.fog.near = a; PW.escena.fog.far = b; PW.hemi.intensity = hi; PW.dir.intensity = di; PW.hemi.color.set(hc); PW.dir.color.set(dc); };
    // vel = metros que ya corrió la calle bajo la cámara
    const calle = (n, vel = 0) => { ver(PW.calle, PW.fondo); PW.filas.children.forEach((f) => { f.position.z = ((f.userData.z - vel + 12) % 108 - 108) % 108 + 8; }); PW.rayas.position.z = -((vel % 5) + 5) % 5; if (n === 'fuego') tono('fuego', 0xe88a5a, 22, 110, .55, .85, 0xffd8c0, 0xffb070); else if (n === 'lluvia') tono('lluvia', 0x8fa0b2, 14, 80, .5, .45, 0xc8d8ea, 0xdfe8f4); else if (n === 'tarde') tono('tarde', 0xf0b090, 24, 120, .6, .8, 0xffe8e0, 0xffd0a0); else tono('dia', 0xd4ecff, 30, 125, .66, .82, 0xffffff, 0xfff4d8); };
    const rafaga = (n, v, op = .7, col = 0xffffff) => { ver(PW.lineas); PW.lineas.children.forEach((m, i) => { m.visible = i < n; const a = rnd(i) * 6.283, r = 2.3 + 4 * rnd(i * 3), q = ((t * v * (.7 + .6 * rnd(i * 5)) + rnd(i * 7)) % 1 + 1) % 1; m.position.set(Math.cos(a) * r, Math.max(.15, 2.6 + Math.sin(a) * r), 8 - 46 * q); m.scale.set(1, 1, 5 + 7 * rnd(i * 9)); m.material.opacity = op * Math.sin(q * 3.1416); m.material.color.set(col); }); };
    const pinta = (m, o) => { const u = m.userData, q = 1.5, G = o.fantasma; const c = G != null ? PW.aux.getContext('2d') : u.g; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 1200, 1800); PERS3D.dibujar(c, CAST[u.id], 600, (1200 - .3 * 214.286) * q, 2.14286 * q, { pose: o.pose, mood: o.mood || 'neutral', t, yaw: o.yaw, camina: o.camina, sombra: false, hd: 1.5, cierra: o.cierra });
      if (G != null) { // silueta de cristal: contorno claro + cuerpo casi transparente (G = cuánto se borró)
        const g = u.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1200, 1800); g.save(); g.globalAlpha = 1; g.filter = 'brightness(0) invert(1)'; if (G > .02) { g.globalAlpha = .95 * G; for (let k = 0; k < 10; k++) g.drawImage(PW.aux, 9 * Math.cos(k * .628), 9 * Math.sin(k * .628)); g.filter = 'none'; g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; g.drawImage(PW.aux, 0, 0); g.globalCompositeOperation = 'source-over'; } g.filter = 'none'; g.globalAlpha = 1 - .70 * G; g.drawImage(PW.aux, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .62 * G; g.fillStyle = '#29b6ff'; g.fillRect(0, 0, 1200, 1800); g.globalAlpha = .5 * G; for (let k = 0; k < 3; k++) { const y = ((t * 620 + k * 640) % 1900) - 50; const b = g.createLinearGradient(0, y - 60, 0, y + 60); b.addColorStop(0, 'rgba(255,255,255,0)'); b.addColorStop(.5, 'rgba(255,255,255,.9)'); b.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = b; g.fillRect(0, y - 60, 1200, 120); } g.restore(); }
      u.tx.needsUpdate = true; m.visible = true; const e = o.h / 4.1; m.scale.set(e * (o.ancho || 1), e, 1); const r = o.rot || 0, d = o.medio ? o.h * .5 : 0; m.position.set(o.x + Math.sin(r) * d, o.y + d - Math.cos(r) * d, o.z); m.rotation.set(0, 0, r); m.material.color.set(o.tinte == null ? 0xffffff : o.tinte); m.renderOrder = o.orden || 0; };
    const arde = (x, y, z, h, k, w = 1) => { ver(PW.llamas, PW.brillo); PW.llamas.children.forEach((m, i) => { const s = i % 2 ? 1 : -1, q = rnd(i * 3), p = .5 + .5 * Math.sin(t * (17 + 9 * rnd(i)) + i * 2); m.position.set(x + s * (.16 + .30 * rnd(i * 5)) * h * .42 * w, y + q * h * .92, z - .6 - .25 * rnd(i * 7) ); m.rotation.z = -s * (.35 + .5 * rnd(i * 11)) + .18 * Math.sin(t * 13 + i); m.scale.setScalar(Math.max(.001, k * h * .30 * (.55 + .6 * p))); }); PW.brillo.position.set(x, y + h * .5, z - .6); PW.brillo.scale.setScalar(h * 2.7 * k * (1 + .06 * Math.sin(t * 23))); PW.brillo.material.opacity = .75 * lim(k); };
    const gente = (lista, susto = 0) => { ver(PW.gente); PW.gente.children.forEach((g, i) => { const o = lista[i]; g.visible = !!o; if (!o) return; const [x, z, ry, an] = o, s = o[4] == null ? susto : o[4]; g.position.set(x, s ? .25 * Math.abs(Math.sin(t * 11 + i)) : 0, z); g.rotation.set(0, ry, 0); g.userData.ojos.scale.set(1, 1, 1); g.userData.boca.scale.set(s ? 1.1 : .9, s ? 1.5 + .3 * Math.sin(t * 20 + i) : .28, 1); g.userData.b.forEach((b, k) => { const l = k ? 1 : -1; b.rotation.set(s ? 0 : (an ? .7 * Math.sin(t * 8 + i + k * 3.14) : 0), 0, s ? l * (2.6 + .3 * Math.sin(t * 16 + i + k)) : l * .12); }); }); };
    const ojos = (x, y, z, e, mirax = 0, miray = 0, gr_ = 1) => { ver(PW.ojos); PW.ojos.position.set(x, y, z); PW.ojos.scale.setScalar(Math.max(.001, e)); const bl = (t % 2.3) < .1 ? .12 : 1; PW.ojos.children.forEach((g) => { g.scale.set(gr_, gr_ * bl, gr_); g.userData.i.rotation.set(-miray, mirax, 0); }); };
    const polvareda = (e, x, y, z, tam, col) => { if (e < 0) return; ver(PW.polvo); PW.polvo.children.forEach((m, i) => { const a = i * 2.4, q = ease(e / .9), r = (.6 + 2.8 * rnd(i * 3)) * q * tam; m.position.set(x + Math.cos(a) * r, y + Math.sin(a) * r * .8 + .3 * q, z + rnd(i * 5) * 1.5 * q); m.scale.setScalar(tam * (.25 + .55 * rnd(i * 7)) * (.3 + q)); m.material.color.set(col); m.material.opacity = .85 * Math.max(0, 1 - e / 1.6); }); };
    const F = .88 + .08 * Math.sin(t * 2.3);
    if (que === 'bala') { // Orion en llamas corre hacia la cámara; la bala se queda atrás
      calle('fuego', -t * 34); rafaga(70, 2.6, .8, 0xffe0b0); const e = local; arde(.5, -.2, 1.4, 3.7, .95 + .15 * ease(e), 1.15); pinta(PW.orion, { x: .5 + .05 * Math.sin(t * 40), y: -.25 + .14 * Math.abs(Math.sin(t * 15)), z: 1.5 + .25 * e, h: 3.3, pose: 'face', mood: 'crash', yaw: -.1, camina: true, tinte: 0xffe2c4, rot: .05 * Math.sin(t * 9) }); ver(PW.choque); PW.choque.material.uniforms.t.value = t; PW.choque.material.uniforms.c.value.set(0xff8a2a); PW.choque.material.uniforms.a.value = .75; PW.choque.position.set(.5, 1.6, 1.2); PW.choque.rotation.x = Math.PI / 2; PW.choque.scale.set(2.1, 2.3, 2.5); ver(PW.bala); PW.bala.scale.setScalar(.52); PW.bala.position.set(-.72 - .12 * e, 2.25, 1.9 - .5 * e); PW.bala.rotation.set(-.3, .95, t * 9); cx = .9 - .5 * e; cy = 1.3; cz = 8.0 - .3 * e; my = 3.2; mz = -2; fov = 51; tiembla = .07; rz = .05 * Math.sin(e * 2.6 + .5); }
    else if (que === 'horno') { // la pizza se tuesta sola delante de él
      calle('fuego', -t * 34); rafaga(60, 2.4, .7, 0xffd0a0); const k = sua(.35, 1.7, local), n = sua(1.9, 2.6, local); arde(.55, -.2, -.9, 3.9, .8 + .3 * k, 1.1); pinta(PW.orion, { x: .6, y: -.25 + .12 * Math.abs(Math.sin(t * 15)), z: -.7, h: 3.8, pose: 'up', mood: 'crash', yaw: -.45, camina: true, tinte: 0xffdcb8 }); ver(PW.pizza); PW.masa.color.set(new T.Color(0xf4deb0).lerp(new T.Color(0xc8782a), k).lerp(new T.Color(0x1a1210), n)); PW.queso.color.set(new T.Color(0xfff0c0).lerp(new T.Color(0xffb42a), k).lerp(new T.Color(0x241814), n)); PW.pizza.position.set(-.62, 1.75 + .1 * Math.sin(t * 9), 2.6); PW.pizza.rotation.set(1.05 + .08 * Math.sin(t * 11), 0, .15 * Math.sin(t * 7)); PW.pizza.scale.setScalar(.68); ver(PW.choque); PW.choque.material.uniforms.t.value = t; PW.choque.material.uniforms.c.value.set(0xff6a1a); PW.choque.material.uniforms.a.value = .55 + .35 * k; PW.choque.position.set(.2, 1.9, -.6); PW.choque.rotation.x = Math.PI / 2; PW.choque.scale.set(2.3, 2.4, 2.5); if (n > 0) { polvareda(local - 1.95, -.75, 2.6, 2.7, .35, 0x3a3034); } cx = -.6 + .35 * local; cy = 1.9; cz = 7.9 - .3 * local; mx = 0; my = 3.1; mz = -2; tiembla = .05; rz = -.04 + .03 * local; }
    else if (que === 'gana') { // cruza la ciudad; rompe vidrios con el estampido
      calle('tarde', -t * 30); rafaga(70, 2.8, .8); const e = local; pinta(PW.orion, { x: .1, y: -.1 + .15 * Math.abs(Math.sin(t * 15)), z: .8 + .9 * e, h: 3.1, pose: 'up', mood: 'win', yaw: .15, camina: true }); arde(.1, -.1, .2 + .9 * e, 3.0, .55, 1); ver(PW.aros); PW.aros.children.forEach((m, i) => { const q = (e * 1.1 + i / 4) % 1; m.position.set(.1, 1.9, .2 - 9 * q); m.scale.setScalar(.8 + 5.5 * q); m.material.opacity = .85 * (1 - q); }); cx = -.8 + .5 * e; cy = 1.2; cz = 8.2; my = 3.45; mz = -3; tiembla = .04; rz = .04; }
    else if (que === 'lluvia' || que === 'truena') { // gotas quietas en el aire: es él quien se estrella contra ellas
      const hit = que === 'lluvia'; calle('lluvia', hit ? -t * 32 : -t * 8); ver(PW.nubes, PW.gotas); if (hit) rafaga(40, 2.4, .5, 0xcfe8ff); PW.gotas.children.forEach((m, i) => { const v = hit ? 2.0 : .55, q = ((t * v * (.8 + .4 * rnd(i)) + rnd(i * 3)) % 1 + 1) % 1; if (hit) { m.position.set((rnd(i * 5) - .5) * 9, .3 + 6 * rnd(i * 7), 8 - 34 * (1 - q) * 1); m.rotation.x = Math.PI / 2; m.scale.setScalar(1.5); } else { m.position.set((rnd(i * 5) - .5) * 10, 9 - 10 * q, 5 - 12 * rnd(i * 7)); m.scale.setScalar(1.2); } });
      if (hit) { ver(PW.salpica); PW.salpica.children.forEach((m, i) => { const q = (t * 3.2 + rnd(i * 3)) % 1, a = rnd(i) * 6.283, r = .25 + 1.5 * q; m.position.set(.3 + (rnd(Math.floor(i / 4) + Math.floor(t * 3.2)) - .5) * .9 + Math.cos(a) * r, 1.3 + 1.7 * rnd(Math.floor(i / 4) * 7 + Math.floor(t * 3.2)) + Math.sin(a) * r, 2.0); m.scale.setScalar(1.7 * (1 - q)); }); ver(PW.estrellas); PW.estrellas.children.forEach((m, i) => { const q = (t * 2.6 + i * .21) % 1, n = Math.floor(t * 2.6 + i * .21); m.position.set(.3 + 1.3 * (rnd(n * 3 + i) - .5), 1.1 + 2.0 * rnd(n * 7 + i), 2.3); m.scale.setScalar(.25 + .7 * ease(q * 1.6)); m.rotation.z = n; m.visible = q < .6; }); }
      const s = hit ? .07 * Math.sin(t * 47) : 0; pinta(PW.orion, { x: .3 + s, y: -.1 + (hit ? .1 * Math.abs(Math.sin(t * 15)) : 0), z: 1.3 + .2 * local, h: 3.2, pose: 'face', mood: 'crash', yaw: hit ? -.1 + .25 * Math.sin(t * 8) : 0, camina: hit, tinte: 0xdce8f6, rot: hit ? .10 * Math.sin(t * 10) : 0 }); cx = .8 - .4 * local; cy = 1.5; cz = 7.9 - .3 * local; my = 3.25; mz = -2; tiembla = hit ? .07 : .02; rz = .03 * Math.sin(t * 3); }
    else if (que === 'borra') { // se borra de los pies a la cabeza
      calle('dia', 3); const k = sua(.25, 1.35, local); gente([[-3.0, -4, .6, 1], [3.1, -6, -.5, 1], [-1.9, -9, .3, 1]]); pinta(PW.lyra, { x: .1, y: 0, z: 1.3, h: 3.3, pose: 'up', mood: 'win', yaw: .1, fantasma: k }); ver(PW.aros); PW.aros.children.forEach((m, i) => { m.visible = i < 2; m.position.set(.1, .2 + 3.5 * sua(.15 + i * .2, 1.2 + i * .2, local), 1.3); m.rotation.x = Math.PI / 2; m.scale.setScalar(1.2); m.material.opacity = Math.sin(k * 3.14); }); cx = -.7 + .6 * local; cy = 1.6; cz = 7.8 - .5 * local; my = 3.35; mz = -2; rz = -.02; }
    else if (que === 'ciega') { // camina a tientas y se da contra la farola
      calle('dia', 3); const c = local - .72, d = c < 0 ? mz_(-1.0, .1, lim(local / .72)) : .1 - .2 * ease(c / .3); ver(PW.farola); PW.farola.position.set(1.25, 0, 1.0); PW.farola.rotation.z = c > 0 ? -.07 * Math.sin(c * 26) * Math.exp(-c * 4) : 0; pinta(PW.lyra, { x: d, y: 0, z: 1.1, h: 3.3, pose: c < 0 ? 'face' : 'up', mood: 'crash', yaw: .8, camina: c < 0, rot: c > 0 ? .22 * ease(c / .25) : -.04, fantasma: 1 }); if (c > 0) { ver(PW.estrellas); PW.estrellas.children.forEach((m, i) => { const a = t * 5 + i * 1.257; m.position.set(d - .55 + .95 * Math.cos(a), 3.55 + .25 * Math.sin(a), 1.4 + .3 * Math.sin(a)); m.scale.setScalar(.95); }); } gente([[3.0, -5, -.8, 1], [-3.4, -8, .5, 1]]); cx = .3 - .3 * local; cy = 1.7; cz = 7.6 - .3 * local; my = 3.15; mz = -1; tiembla = .012 + (c > 0 ? .2 * Math.exp(-c * 7) : 0); }
    else if (que === 'luz') { // ojo gigante: los rayos lo cruzan sin dejar nada en la retina
      calle('tarde', 3); ver(PW.ojo, PW.rayos); PW.ojo.position.set(.15, 3.0, -1); PW.ojo.rotation.y = .8 + .12 * Math.sin(local * 1.4); PW.rayos.position.set(0, 3.0, -1); PW.rayos.rotation.y = .8; PW.ojo.scale.setScalar(.74); PW.rayos.scale.set(1, .74, 1); const k = ease(local / .5); PW.rayos.children.forEach((g, i) => { g.children[0].scale.x = Math.max(.01, k); g.children[0].position.x = -9 * (1 - k); g.userData.p.forEach((s, j) => { const q = ((t * .9 + j / 4 + i * .07) % 1 + 1) % 1; s.position.set(-9 + 18 * q * k, 0, .1); }); }); gente([[-2.7, -7, .4, 1], [2.9, -8, -.4, 1]]); cx = -1.3 + .8 * local; cy = 2.5; cz = 8.4 - .45 * local; my = 3.15; mz = -1; fov = 52; rz = .04 - .03 * local; }
    else if (que === 'pasea') { // todos miran a otro lado; nadie la ve
      calle('dia', 3 + local * 1.2); gente([[-1.75, -1.2, 1.2, 1], [2.1, -2.6, -1.0, 1], [-2.9, -5.2, .4, 1], [1.2, -7, -.2, 1], [3.4, -8, -.4, 1], [-.6, -10, 0, 1]]); pinta(PW.lyra, { x: -.75 + .55 * local, y: .05 * Math.abs(Math.sin(t * 9)), z: 1.5, h: 3.0, pose: local > 1.5 ? 'up' : 'hold', mood: 'win', yaw: .45, camina: true, fantasma: 1 }); cx = -.9 + .5 * local; cy = 1.6; cz = 7.8 - .25 * local; mx = .1; my = 3.25; mz = -3; }
    else if (que === 'camion') { // el camión se le viene encima
      calle('dia', 3); const e = local; ver(PW.camion); PW.camion.position.set(-.4, 0, -17 + 14.2 * Math.pow(lim(e / 1.45), 1.7)); PW.camion.rotation.y = .06; gente([[-4.3, -3, .8, 0], [4.2, -4, -.8, 0]]); pinta(PW.lyra, { x: .85 + .05 * Math.sin(t * 40), y: 0, z: 2.4, h: 2.35, pose: 'face', mood: 'crash', yaw: -.35, fantasma: 1 }); cx = .8 - .2 * e; cy = 1.2; cz = 8.0; mx = .1; my = 3.0; mz = -3; tiembla = .02 + .10 * lim(e / 1.3); rz = .05 * Math.sin(e * 3); }
    else if (que === 'burgers' || que === 'hambre') { // caen cincuenta hamburguesas
      calle('tarde', 4); ver(PW.monte); const c = que === 'hambre'; PW.monte.position.set(-.35, .1, -2.4); PW.monte.scale.setScalar(.98); PW.monte.children.forEach((b) => { const u = b.userData, q = c ? 2 : (local + .1 - u.n * .052) / .34, y = q < 1 ? 11 * (1 - Math.max(0, q) ** 2) : .22 * Math.exp(-(q - 1) * 2.2) * Math.abs(Math.sin((q - 1) * 7)); b.visible = (c ? false : q > 0); b.position.set(u.x, u.y + y, u.z); b.rotation.y = u.n * 1.7; }); if (c) { PW.monte.visible = false; ver(PW.burger); PW.burger.position.set(-.55, 3.0 + .1 * Math.sin(t * 4), -1); PW.burger.scale.setScalar(.85 * ease(local / .3)); PW.burger.rotation.set(.3, t * 1.4, .1); } const a = local > 1.3 || c; pinta(PW.orion, { x: 1.15, y: 0, z: 1.1, h: 2.9, pose: c ? 'hold' : 'up', mood: c ? 'crash' : a ? 'win' : 'crash', yaw: -.4, rot: c ? .05 * Math.sin(t * 5) : 0 }); cx = .8 - .35 * local; cy = 1.4; cz = 8.0 - .3 * local; my = 3.05; mz = -3; fov = 52; tiembla = c ? .01 : .02 + .05 * Math.exp(-((local * 6) % 1) * 3); }
    else if (que === 'una') { // una hamburguesa que flota y desaparece a mordiscos
      calle('dia', 4); gente([[-2.4, -3.2, .75, 0], [2.3, -4.0, -.6, 0], [-.4, -7, .1, 0]]); pinta(PW.lyra, { x: .35, y: -.1, z: .9, h: 3.4, pose: 'up', mood: 'win', yaw: -.15, fantasma: 1 }); const b = Math.floor(lim((local - .35) / 1.0) * 3); ver(PW.burger); PW.burger.position.set(-.15, 2.35 + .07 * Math.sin(t * 7), 1.9); PW.burger.scale.set(.78 * (1 - .18 * b), .78 * (1 - .06 * b), .78 * (1 - .18 * b)); PW.burger.rotation.set(.28, t * 1.1, .12 * Math.sin(t * 14)); const r = ((local - .35) * 3) % 1; if (local > .35) { ver(PW.salpica); PW.salpica.children.forEach((m, i) => { const a = i * 2.4; m.visible = i < 14 && r < .8; m.position.set(-.15 + Math.cos(a) * (.5 + 1.2 * r), 2.6 + Math.sin(a) * (.3 + .9 * r) - r * r, 2.2); m.scale.setScalar(.9 * (1 - r)); }); } cx = -.6 + .5 * local; cy = 1.9; cz = 7.2 - .5 * local; my = 3.2; mz = -2; }
    else if (que === 'baja') { // el bocado baja por la garganta hasta el estómago, a la vista de todos
      calle('dia', 4); const k = sua(.25, 1.75, local), h = 4.7, e = h / 4.1, x = .15; gente([[-.955, -2.6, .55, 0, local > .9 ? 1 : 0], [2.55, -3.2, -.5, 0, local > 1.1 ? 1 : 0], [-3.2, -6.5, .4, 0, 1], [3.5, -7, -.4, 0, 1]]); pinta(PW.lyra, { x, y: -.95, z: 1.0, h, pose: 'hold', mood: local > 1.6 ? 'win' : 'neutral', yaw: 0, fantasma: 1, orden: 1 }); ver(PW.bolo); PW.bolo.position.set(x + .05 * Math.sin(k * 14), -.95 + e * mz_(3.3, 2.5, k), 1.35); PW.bolo.scale.setScalar(1.3 + .5 * Math.sin(k * 3.14) + .1 * Math.sin(t * 15)); PW.bolo.rotation.set(t * 2, t * 1.3, 0); PW.bolo.renderOrder = 2; cx = .6 - .4 * local; cy = 2.9 - .25 * k; cz = 7.3 - .3 * local; mx = .05; my = 2.9 - .2 * k; mz = 0; fov = 47; }
    else if (que === 'ojos') { // aparecen los dos ojos, pop, pop
      calle('tarde', 5); const k = ease((local - 1.9) / .25), a = .5 + .5 * k; gente([[-3.1, -6, .5, 1], [3.0, -7, -.5, 1]]); const y = .05 * Math.sin(t * 2); pinta(PW.lyra, { x: .05, y: -.1, z: .9, h: 3.1, pose: 'hold', mood: 'neutral', yaw: 0, fantasma: local < 1.9 ? 1 : 1 - 0 }); PW.lyra.material.opacity = 1 - .55 * k; if (local > 1.9) { ojos(.05, 2.62 + y, 1.5, 1.05 * k * (1 + .5 * Math.exp(-(local - 1.9) * 7)), .4 * Math.sin(local * 4), 0); } cx = -.5 + .25 * local; cy = 2.2; cz = 7.4 - .6 * local; my = 3.1; mz = -1; rz = .03 * Math.sin(local); }
    else if (que === 've') { // los ojos, enormes, mirando a todos lados
      calle('dia', 5); gente([[-2.4, -5, .5, 1], [2.3, -6, -.5, 1], [-.5, -9, 0, 1]]); ojos(.0, 2.35 + .08 * Math.sin(t * 5), 2.6, 1.65, .75 * Math.sin(local * 5.2), .35 * Math.sin(local * 7.1), 1); ver(PW.estrellas); PW.estrellas.children.forEach((m, i) => { const q = (t * .9 + i * .2) % 1; m.position.set((i - 2) * .95, 4.4 + .8 * q, 1.2); m.scale.setScalar(1.1 * Math.sin(q * 3.14)); }); cx = .25 * Math.sin(local * 1.8); cy = 2.3; cz = 7.8 - .5 * local; my = 2.95; mz = 0; }
    else if (que === 'susto') { // la gente ve dos ojos flotando
      calle('tarde', 5); const s = local > .95; gente([[-1.35, -1.0, .25, 0], [1.3, -1.4, -.25, 0], [0, -3.2, 0, 0], [-2.6, -4.2, .3, 0], [2.7, -4.6, -.3, 0], [.9, -6.5, 0, 0]], s ? 1 : 0); ojos(0 + .2 * Math.sin(local * 1.5), 1.55 + .12 * Math.sin(t * 5), 4.1, .95, .5 * Math.sin(local * 3), .1); PW.ojos.rotation.y = .35 * Math.sin(local * 1.5); cx = .3 - .3 * local; cy = 2.0; cz = 7.9 - .25 * local; my = 2.35; mz = -1; fov = 50; tiembla = s ? .05 : .01; }
    else if (que === 'escudo') { // el escudo térmico aparta las llamas
      calle('fuego', -t * 34); rafaga(60, 2.6, .8, 0xffd8a8); const k = ease((local - .25) / .3); pinta(PW.orion, { x: .55, y: -.15 + .12 * Math.abs(Math.sin(t * 15)), z: .5, h: 3.4, pose: 'up', mood: 'win', yaw: -.35, camina: true }); ver(PW.escudo); PW.escudo.position.set(mz_(-5, -.2, k), .95, 2.1); PW.escudo.rotation.set(1.25, 0, .25 + .04 * Math.sin(t * 30)); PW.escudo.scale.setScalar(.6); arde(-.5, .1, 2.0, 2.6, .9 * k, 2.0); PW.brillo.position.set(-.5, 1.3, 1.5); cx = -.8 + .4 * local; cy = 1.6; cz = 7.9 - .3 * local; my = 3.1; mz = -2; tiembla = .04; }
    else if (que === 'imparable') { // estampido: anillos de choque y la ciudad volando
      calle('tarde', -t * 44); rafaga(70, 3.6, .9); const e = local; ver(PW.aros); PW.aros.children.forEach((m, i) => { const q = (e * 1.3 + i / 4) % 1; m.position.set(0, 2.1, 1 - 13 * q); m.scale.setScalar(.7 + 7 * q); m.material.opacity = .9 * (1 - q); }); pinta(PW.orion, { x: .05, y: .0 + .1 * Math.abs(Math.sin(t * 17)), z: 1.6 + .55 * e, h: 2.9, pose: 'up', mood: 'win', yaw: 0, camina: true }); ver(PW.escudo); PW.escudo.position.set(-.9, .45, 2.9 + .5 * e); PW.escudo.rotation.set(1.3, 0, .15); PW.escudo.scale.setScalar(.48); arde(0, 0, .9 + .5 * e, 2.9, .6, 1.1); cx = .9 * Math.sin(e * 1.3 - .7); cy = 1.1; cz = 8.1 - .2 * e; my = 3.5; mz = -3; fov = 54; tiembla = .05; rz = .07 * Math.sin(e * 2); }
    else if (que === 'parpado') { // primer plano: los párpados bajan
      calle('tarde', -t * 40); rafaga(60, 3.2, .8); const h = 9.0, c = sua(.5, .85, local); pinta(PW.orion, { x: .0, y: -5.55, z: 0, h, pose: 'hold', mood: 'neutral', yaw: 0, cierra: c }); arde(0, -4.6, -.8, 8.6, .55, 1.2); cx = .3 - .25 * local; cy = 3.2; cz = 6.6 - .55 * local; mx = 0; my = 3.35; mz = 0; fov = 47; rz = .03 * Math.sin(local * 2); tiembla = .03; }
    else if (que === 'cancha') { // cruza la cancha entera antes de abrir los ojos
      tono('dia', 0xd4ecff, 60, 240, .72, .8); ver(PW.cancha, PW.fondo); const k = ease((local - .45) / .55), z = mz_(-20, 24, lim((local - .45) / .5)); ver(PW.estela, PW.estela2); const L = Math.max(.01, z + 20); for (const [m, w, y] of [[PW.estela, 1.7, .12], [PW.estela2, .7, .16]]) { m.rotation.x = -Math.PI / 2; m.scale.set(w * 1.5 * (.85 + .15 * Math.sin(t * 30)), L, 1); m.position.set(0, y, -20 + L / 2); m.material.opacity = local < .45 ? 0 : .95 - .25 * lim((local - 1.2) / 1.4); } pinta(PW.orion, { x: 0, y: .05, z: Math.min(z, 13), h: 5, pose: 'hold', mood: 'neutral', yaw: .1, camina: true, cierra: 1 }); if (local > .45 && local < 1.05) { ver(PW.aros); PW.aros.children.forEach((m, i) => { m.position.set(0, 1.2, z - 2 - i * 3); m.scale.setScalar(1.2 + i * .9); m.material.opacity = .8 - .18 * i; }); } cx = 4.2 - 1.2 * local; cy = 12.5 - .5 * local; cz = 29 - .7 * local; mx = 0; my = 0.2; mz = 1; fov = 50; tiembla = .02 + .25 * Math.exp(-Math.abs(local - .75) * 6); rz = -.03 + .02 * local; }
    else if (que === 'muro') { // se estampa: queda su silueta en el muro
      calle('tarde', 2); const c = local - .42; ver(PW.muro); PW.muro.position.set(0, 0, -3.2); PW.ladrillos.forEach((m, i) => { const u = m.userData, dx = u.x, dy = u.y - 2.1, d = Math.hypot(dx * 1.25, dy), q = c > 0 ? Math.max(0, 1.7 - d) : 0; m.visible = !(c > 0 && d < 1.45 && c > 1.4); const v = Math.max(0, c); if (c > 0 && d < 1.7) { m.position.set(u.x + dx * 1.6 * v * 2, u.y + dy * v * 2 + 3 * v - 7 * v * v, 5.5 * v * (1 + rnd(i))); m.rotation.set(v * 7 * rnd(i), v * 6, v * 4); } else { m.position.set(u.x, u.y, c > 0 ? .25 * Math.exp(-c * 5) * Math.sin(c * 30 + i) : 0); m.rotation.set(0, 0, 0); } }); if (c < 0) { pinta(PW.orion, { x: .0, y: 0, z: mz_(5.5, -2.4, lim(local / .42)), h: 3.3, pose: 'face', mood: 'crash', yaw: 3.14, camina: true }); rafaga(50, 3.5, .9); } else { polvareda(c, 0, 2.2, -2.2, 1.5, 0xe0c8b0); pinta(PW.orion, { x: .05, y: -.1, z: -.6 + .6 * ease(c / .4), h: 2.9, pose: 'vuela', mood: 'crash', yaw: 0, rot: .12 * Math.sin(c * 9) * Math.exp(-c), ancho: 1.25 - .2 * lim(c), tinte: 0xe8d8cc }); ver(PW.estrellas); PW.estrellas.children.forEach((m, i) => { const a = t * 5 + i * 1.257; m.position.set(.05 + 1.1 * Math.cos(a), 3.15 + .28 * Math.sin(a), .5 + .3 * Math.sin(a)); m.scale.setScalar(.95); }); } cx = .7 - .35 * local; cy = 1.9; cz = 8.0 - .2 * local; my = 2.9; mz = -2; tiembla = .02 + (c > 0 ? .45 * Math.exp(-c * 5) : .03); }
    else if (que === 'final1') { calle('fuego', -t * 30); rafaga(50, 2.4, .7, 0xffe0b0); arde(0, -.1, .2, 3.4, .8, 1); pinta(PW.orion, { x: 0, y: -.1 + .12 * Math.abs(Math.sin(t * 15)), z: .7, h: 3.1, pose: 'up', mood: 'win', yaw: .1, camina: true }); cz = 8.1; my = 2.9; cy = 1.6; tiembla = .03; }
    else { calle('dia', 4); gente([[-1.9, -4, .3, 0], [1.9, -4.6, -.3, 0]], 1); pinta(PW.lyra, { x: 0, y: -.1, z: .7, h: 3.1, pose: 'up', mood: 'win', yaw: -.1, fantasma: 1 }); ojos(0, 3.02 + .05 * Math.sin(t * 5), 1.3, 1.1, .5 * Math.sin(t * 2.2), 0); cz = 8.1; my = 2.9; cy = 1.6; }
    if (que !== 'ojos') PW.lyra.material.opacity = 1;
    const n = t * 31; PW.camara.fov = fov; PW.camara.position.set(cx + tiembla * Math.sin(n), cy + tiembla * Math.cos(n * 1.3), cz); PW.camara.lookAt(mx, my, mz); PW.camara.rotateZ(rz);
    return { escena: PW.escena, camara: PW.camara };
  }
  function helicoptero(g, x, y, k, t) {
    g.save(); g.translate(x, y); g.scale(k, k); g.rotate(.06 * Math.sin(t * 2)); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#0b0a12'; g.lineWidth = 10;
    g.lineWidth = 7; for (const l of [-16, 16]) { g.beginPath(); g.moveTo(l, 60); g.quadraticCurveTo(l + 14 * Math.sin(t * 3), 170, l + 26 * Math.sin(t * 3), 285); g.stroke(); } for (let i = 1; i < 7; i++) { const d = 26 * Math.sin(t * 3) * (i / 7) ** 1.5; g.beginPath(); g.moveTo(-16 + d, 60 + i * 34); g.lineTo(16 + d, 60 + i * 34); g.stroke(); }
    g.lineWidth = 10; g.fillStyle = '#e2453c'; g.beginPath(); g.moveTo(60, -30); g.lineTo(265, -50); g.lineTo(282, -108); g.lineTo(312, -108); g.lineTo(300, -14); g.lineTo(70, 34); g.closePath(); g.fill(); g.stroke(); g.save(); g.translate(296, -78); g.rotate(t * 30); g.fillStyle = '#eef4fa'; g.fillRect(-44, -6, 88, 12); g.restore();
    g.fillStyle = '#f2f4f7'; g.beginPath(); g.ellipse(0, 0, 140, 82, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#e2453c'; g.beginPath(); g.ellipse(0, 0, 135, 77, 0, .25, Math.PI - .25); g.fill(); g.fillStyle = '#8fdcff'; g.beginPath(); g.moveTo(-128, -10); g.quadraticCurveTo(-100, -70, -30, -68); g.lineTo(-30, 2); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.roundRect(0, -52, 62, 50, 10); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-95, 106); g.lineTo(95, 106); g.moveTo(-50, 74); g.lineTo(-58, 106); g.moveTo(50, 74); g.lineTo(58, 106); g.stroke(); g.beginPath(); g.moveTo(0, -80); g.lineTo(0, -112); g.stroke(); const a = Math.cos(t * 34); g.globalAlpha = .35; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, -114, 235, 16, 0, 0, 7); g.fill(); g.globalAlpha = 1; g.lineWidth = 12; g.beginPath(); g.moveTo(-230 * a, -114); g.lineTo(230 * a, -114); g.stroke(); g.restore();
  }

  // ---------------------------------------------------------------- API
  window.MUNDO3D = {
    escenarios: ['planeta_para', 'planeta_oceanos', 'planeta_dia', 'planeta_gira', 'planeta_luna', 'planeta_tambalea', 'planeta_frena',
      'superficie', 'superficie_vuela', 'superficie_vacia', 'superficie_calor', 'superficie_hielo', 'superficie_noche', 'playa', 'playa_quieta',
      'planeta_deshielo', 'planeta_nucleo', 'planeta_expande', 'planeta_aire', 'planeta_ecuador', 'planeta_florida',
      'superficie_flota', 'superficie_cae', 'superficie_tiembla', 'superficie_torre', 'superficie_inundada', 'playa_sube',
      'planeta_anillos', 'planeta_anillos_sombra', 'planeta_asteroide', 'planeta_impacto', 'planeta_crater', 'planeta_ceniza', 'planeta_rompe',
      'superficie_meteoro', 'superficie_fuego', 'superficie_bolidos', 'superficie_ceniza', 'superficie_anillos', 'superficie_anillos_noche',
      'superficie_linea', 'superficie_everest', 'superficie_dino', 'playa_tsunami',
      'planeta_doble', 'planeta_grande', 'planeta_cohete', 'planeta_sol', 'planeta_colapso', 'planeta_luz', 'planeta_luna_oscura', 'planeta_succion', 'planeta_balanza', 'planeta_orbita', 'planeta_congela', 'superficie_cohete', 'superficie_montana', 'superficie_montana_alta', 'superficie_montana_baja', 'superficie_pesada', 'superficie_apagon', 'superficie_congelada', 'superficie_hoyo', 'playa_congela', 'fondo_marino',
      'planeta_tunel', 'planeta_tunel_centro', 'planeta_tunel_sale', 'planeta_tunel_vaiven', 'planeta_tunel_total', 'planeta_rasguno', 'superficie_pozo', 'tunel_roca', 'tunel_rapido', 'tunel_lava', 'tunel_centro', 'tunel_cero', 'tunel_veloz', 'tunel_frena', 'tunel_salida', 'planeta_dos_lunas', 'planeta_marea', 'planeta_estira', 'planeta_lunas_alejan', 'planeta_lunas_choque', 'planeta_hermana', 'planeta_hermana_choque', 'planeta_cicatriz', 'superficie_dos_lunas', 'superficie_lunas_brillo', 'superficie_eclipse',
      'venus', 'venus_aplasta', 'venus_horno', 'venus_presion', 'venus_acido', 'venus_sonda', 'venus_sube', 'venus_nubes', 'venus_ciudad', 'marte3d', 'marte3d_polvo', 'marte3d_frio', 'marte3d_ojos', 'marte3d_rover', 'marte3d_cueva',
      'sahara', 'sahara_sol', 'sahara_termo', 'sahara_huevo', 'sahara_espejismo', 'sahara_huesos', 'sahara_noche', 'sahara_luna', 'sahara_agua', 'antartida', 'antartida_viento', 'antartida_hielo', 'antartida_cueva', 'antartida_dentro', 'antartida_noche', 'antartida_desierto', 'duelo_polos', 'duelo_rescate',
      'planeta_volcan', 'planeta_fulgor', 'planeta_roza', 'planeta_ruleta', 'yellow_nube', 'yellow_piedras', 'yellow_techo', 'yellow_ayuda', 'yellow_bruma', 'yellow_cosecha', 'yellow_geiser', 'florida_aurora', 'florida_apagon', 'florida_grifo', 'florida_bano', 'florida_luces', 'duelo_fuego', 'duelo_fuego_final',
      'fosa_grieta', 'fosa_chorro', 'fosa_pesas', 'fosa_sube', 'fosa_elefante', 'fosa_implosion', 'orb_grieta', 'orb_moneda', 'orb_fuga', 'orb_cinta', 'orb_estacion', 'orb_reentrada', 'orb_fuego', 'orb_rompe', 'orb_abierta', 'orb_rescate', 'duelo_fuga', 'duelo_asiento',
      'tam_gigante', 'tam_hormiga', 'tam_crac', 'tam_guisante', 'tam_lanza', 'tam_mil', 'tam_hueso', 'tam_lluvia', 'tam_gota', 'tam_atrapada', 'tam_tropieza', 'tam_golpe', 'tam_salto', 'tam_aterriza', 'tam_pluma', 'tam_noche', 'tam_frio', 'tam_mar', 'tam_flota', 'tam_manana', 'tam_dedo',
      'era_rex', 'era_mordida', 'era_hielo', 'era_pestanas', 'era_corre', 'era_escapa', 'era_leon', 'era_fuego', 'era_retrocede', 'era_nido', 'era_idea', 'era_tri', 'era_mamut', 'era_carne', 'era_anochece', 'era_ojos', 'era_gente', 'era_cachorro', 'era_gana', 'era_invierno', 'era_playa', 'era_luz', 'duelo_eras', 'pod_bala', 'pod_horno', 'pod_gana', 'pod_truena', 'pod_lluvia', 'pod_burgers', 'pod_hambre', 'pod_escudo', 'pod_imparable', 'pod_parpado', 'pod_cancha', 'pod_muro', 'pod_borra', 'pod_ciega', 'pod_luz', 'pod_pasea', 'pod_camion', 'pod_una', 'pod_baja', 'pod_ojos', 'pod_ve', 'pod_susto', 'duelo_poder'],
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
      if (lugar.startsWith('duelo_fuego')) {
        // Volcán a la izquierda y playa con aurora a la derecha.
        ['yellow_piedras', 'florida_duelo'].forEach((l, k) => { const m = fuego(l, local, t); m.camara.aspect = W / H; m.camara.updateProjectionMatrix(); renderer.render(m.escena, m.camara);
          ctx.save(); ctx.beginPath(); ctx.moveTo(k ? W * 1.1 : -W * .1, -60); ctx.lineTo(W * .47, -60); ctx.lineTo(W * .53, H + 60); ctx.lineTo(k ? W * 1.1 : -W * .1, H + 60); ctx.closePath(); ctx.clip(); ctx.drawImage(renderer.domElement, k ? W * .25 : -W * .25, 0, W, H); ctx.restore(); });
        ctx.save(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 14; ctx.shadowColor = '#FF8A3D'; ctx.shadowBlur = 30; ctx.beginPath(); ctx.moveTo(W * .47, -60); ctx.lineTo(W * .53, H + 60); ctx.stroke(); ctx.restore();
        this.ancla = this.pozo = null; return null;
      }
      if (lugar === 'duelo_eras') {
        // Playa del Cretácico a la izquierda y estepa helada a la derecha.
        ['era_playa', 'era_cachorrod'].forEach((l, k) => { const m = eras(l, local + 1, t); m.camara.aspect = W / H; m.camara.updateProjectionMatrix(); renderer.render(m.escena, m.camara);
          ctx.save(); ctx.beginPath(); ctx.moveTo(k ? W * 1.1 : -W * .1, -60); ctx.lineTo(W * .47, -60); ctx.lineTo(W * .53, H + 60); ctx.lineTo(k ? W * 1.1 : -W * .1, H + 60); ctx.closePath(); ctx.clip(); ctx.drawImage(renderer.domElement, k ? W * .25 : -W * .36, 0, W, H); ctx.restore(); });
        ctx.save(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 14; ctx.shadowColor = '#38E1FF'; ctx.shadowBlur = 30; ctx.beginPath(); ctx.moveTo(W * .47, -60); ctx.lineTo(W * .53, H + 60); ctx.stroke(); ctx.restore();
        this.ancla = this.pozo = null; return null;
      }
      if (lugar === 'duelo_poder') {
        // Orion en llamas a la izquierda y los ojos de Lyra a la derecha.
        ['pod_final1', 'pod_final2'].forEach((l, k) => { const m = poder(l, local, t); m.camara.aspect = W / H; m.camara.updateProjectionMatrix(); renderer.render(m.escena, m.camara);
          ctx.save(); ctx.beginPath(); ctx.moveTo(k ? W * 1.1 : -W * .1, -60); ctx.lineTo(W * .47, -60); ctx.lineTo(W * .53, H + 60); ctx.lineTo(k ? W * 1.1 : -W * .1, H + 60); ctx.closePath(); ctx.clip(); ctx.drawImage(renderer.domElement, k ? W * .25 : -W * .25, 0, W, H); ctx.restore(); });
        ctx.save(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 14; ctx.shadowColor = '#38E1FF'; ctx.shadowBlur = 30; ctx.beginPath(); ctx.moveTo(W * .47, -60); ctx.lineTo(W * .53, H + 60); ctx.stroke(); ctx.restore();
        this.ancla = this.pozo = null; return null;
      }
      if (lugar === 'duelo_fuga' || lugar === 'duelo_asiento') {
        // Mar a la izquierda y espacio a la derecha.
        (lugar === 'duelo_fuga' ? ['fosa_chorro', 'orb_fuga'] : ['fosa_grieta', 'orb_grieta']).forEach((l, k) => { const m = fuga(l, local, t); m.camara.aspect = W / H; m.camara.updateProjectionMatrix(); renderer.render(m.escena, m.camara);
          ctx.save(); ctx.beginPath(); ctx.moveTo(k ? W * 1.1 : -W * .1, -60); ctx.lineTo(W * .53, -60); ctx.lineTo(W * .47, H + 60); ctx.lineTo(k ? W * 1.1 : -W * .1, H + 60); ctx.closePath(); ctx.clip(); ctx.drawImage(renderer.domElement, k ? W * .25 : -W * .25, 0, W, H); ctx.restore(); });
        ctx.save(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 14; ctx.shadowColor = '#38E1FF'; ctx.shadowBlur = 30; ctx.beginPath(); ctx.moveTo(W * .53, -60); ctx.lineTo(W * .47, H + 60); ctx.stroke(); ctx.restore();
        this.ancla = this.pozo = null; return null;
      }
      if (lugar.startsWith('duelo_')) {
        // Dos mundos a la vez: cada uno se dibuja entero, corrido un cuarto de pantalla, y se recorta en diagonal.
        ['sahara', 'antartida'].forEach((l, k) => {
          const m = polos(l, local, t); m.camara.aspect = W / H; m.camara.updateProjectionMatrix(); renderer.render(m.escena, m.camara);
          ctx.save(); ctx.beginPath(); ctx.moveTo(k ? W * 1.1 : -W * .1, -60); ctx.lineTo(W * .53, -60); ctx.lineTo(W * .47, H + 60); ctx.lineTo(k ? W * 1.1 : -W * .1, H + 60); ctx.closePath(); ctx.clip(); ctx.drawImage(renderer.domElement, k ? W * .25 : -W * .25, 0, W, H); ctx.restore();
        });
        ctx.save(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 14; ctx.shadowColor = '#38E1FF'; ctx.shadowBlur = 30; ctx.beginPath(); ctx.moveTo(W * .53, -60); ctx.lineTo(W * .47, H + 60); ctx.stroke(); ctx.restore();
        if (lugar === 'duelo_rescate') helicoptero(ctx, W / 2 + 60 * Math.sin(t * 1.3) + (1 - ease(local / .8)) * W, H * .315 + 16 * Math.sin(t * 2.1), 1.05, t);
        this.ancla = this.pozo = null; return null;
      }
      const m = lugar.startsWith('pod_') ? poder(lugar, local, t) : lugar.startsWith('era_') ? eras(lugar, local, t) : lugar.startsWith('tam_') ? tamano(lugar, local, t) : /^(fosa|orb)_/.test(lugar) ? fuga(lugar, local, t) : /^(yellow|florida)_/.test(lugar) ? fuego(lugar, local, t) : /^(sahara|antartida)/.test(lugar) ? polos(lugar, local, t) : lugar.startsWith('venus') || lugar.startsWith('marte3d') ? vecinos(lugar, local, t) : lugar.startsWith('planeta') ? planeta(lugar, local, t) : lugar.startsWith('playa') ? playa(lugar, local, t) : lugar === 'fondo_marino' ? fondoMarino(lugar, local, t) : lugar.startsWith('tunel') ? tunel(lugar, local, t) : superficie(lugar, local, t);
      m.camara.aspect = W / H; m.camara.updateProjectionMatrix();
      renderer.render(m.escena, m.camara);
      ctx.drawImage(renderer.domElement, 0, 0, W, H);
      // Dónde queda la cima del planeta en pantalla: ahí se para el personaje.
      if (lugar.startsWith('planeta')) {
        // Cima vista desde la cámara (no la del eje inclinado): centro + "arriba" de la cámara.
        const c3 = new T.Vector3().setFromMatrixPosition(P.tierra.matrixWorld), radio = P.corte.visible ? P.corte.scale.x : P.tierra.scale.y;
        const arriba = new T.Vector3(0, 1, 0).applyQuaternion(P.camara.quaternion).multiplyScalar(1.06 * radio);
        const tope = c3.clone().add(arriba).project(P.camara);
        const centro = c3.clone().project(P.camara);
        this.ancla = { x: (tope.x + 1) / 2 * W, y: (1 - tope.y) / 2 * H, cx: (centro.x + 1) / 2 * W, cy: (1 - centro.y) / 2 * H, s: lugar === 'planeta_orbita' ? .42 : .6 };
        if (P.media.visible && P.viajero != null) {
          // Dentro del túnel: el ancla sigue al personaje (son sus pies).
          const v = new T.Vector3(0, P.viajero - .27, .05).applyMatrix4(P.media.matrixWorld).project(P.camara); this.ancla.x = (v.x + 1) / 2 * W; this.ancla.y = (1 - v.y) / 2 * H; this.ancla.s = .6;
        }
      } else if (lugar === 'sahara_agua') {
        const v = new T.Vector3(-.6, .12, 3).project(A.camara); this.ancla = { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, s: .62 };
      } else this.ancla = null;
      this.pozo = null;
      if (S.pozo && S.pozo.visible && lugar === 'superficie_pozo') { const v = new T.Vector3(0, 0, S.pozo.position.z + 1.28).project(S.camara); this.pozo = { y: (1 - v.y) / 2 * H }; }
      return this.ancla;
    },
  };
})();
true;
