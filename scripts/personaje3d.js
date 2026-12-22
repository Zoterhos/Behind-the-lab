// Personajes de Behind The Lab en 3D (Three.js), con el mismo diseño del elenco 2D:
// sombreado por tonos y contorno negro, para que vivan en los escenarios 3D de mundo3d.js.
// Se dibujan en un lienzo aparte y se pegan donde el motor pondría al personaje 2D, así que
// todas las acciones (caminar, salir volando, agarrarse al poste…) siguen funcionando igual.
//
// Por ahora: Capitán Orion (id 1). El resto sigue en 2D hasta aprobar el estilo.
(() => {
  if (!window.THREE) return;
  const T = THREE;
  const TINTA = 0x0a0712;
  const ANCHO = 800, ALTO = 1200;          // con margen para los primeros planos           // lienzo del personaje
  const VISTA_ALTO = 5.6, PIES = .3;       // unidades de mundo que caben de alto; pies sobre el borde
  const UNIDAD = ALTO / VISTA_ALTO;        // px del lienzo por unidad (1 unidad = 100 del dibujo 2D)

  const lienzo = document.createElement('canvas');
  lienzo.width = ANCHO; lienzo.height = ALTO;
  const renderer = new T.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(ANCHO, ALTO, false);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const tonos = (() => {
    const d = new Uint8Array([105, 185, 255]);
    const tx = new T.DataTexture(d, 3, 1, T.RedFormat);
    tx.minFilter = tx.magFilter = T.NearestFilter; tx.needsUpdate = true;
    return tx;
  })();
  const toon = (color) => new T.MeshToonMaterial({ color, gradientMap: tonos });
  const plano = (color) => new T.MeshBasicMaterial({ color });

  // Contorno de grosor constante: el casco invertido se infla por la normal, no por escala.
  const tintaDe = (g) => {
    const m = new T.MeshBasicMaterial({ color: TINTA, side: T.BackSide });
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>',
        `vec3 transformed = position + normalize(normal) * ${g.toFixed(3)};`);
    };
    return m;
  };
  const tinta = tintaDe(.03), tintaFina = tintaDe(.012);
  function malla(geo, mat, borde = true) {
    const m = new T.Mesh(geo, mat);
    if (borde) m.add(new T.Mesh(geo, borde === 'fino' ? tintaFina : tinta));
    return m;
  }
  const capsula = (r, largo, mat) => {
    const m = malla(new T.CapsuleGeometry(r, largo, 6, 14), mat);
    m.position.y = -largo / 2;   // cuelga desde la articulación
    return m;
  };
  const esfera = (r, mat, borde = true, seg = 20) => malla(new T.SphereGeometry(r, seg, seg * .75 | 0), mat, borde);

  // Cara compartida: ojos, cejas y boca cambian con el ánimo.
  function cara(R, cabeza, ch, op) {
    const piel = toon(op.piel || new T.Color(ch.skin).getHex());
    // Cara: ojos, cejas y boca cambian con el ánimo.
    const ojoBlanco = plano(0xffffff), iris = plano(new T.Color(ch.iris).getHex()), negro = plano(0x0a0712);
    R.ojos = [-1, 1].map((lado) => {
      const g = new T.Group(); g.position.set(lado * .1, .03, .245); g.rotation.y = lado * .35; cabeza.add(g);
      const b = esfera(.056, ojoBlanco, 'fino', 14); b.scale.set(1, 1.15, .45); g.add(b);
      const i = new T.Mesh(new T.SphereGeometry(.034, 12, 9), iris); i.scale.z = .4; i.position.z = .024; g.add(i);
      const p = new T.Mesh(new T.SphereGeometry(.018, 8, 6), negro); p.scale.z = .4; p.position.z = .034; g.add(p);
      const l = new T.Mesh(new T.SphereGeometry(.009, 6, 4), ojoBlanco); l.position.set(.011, .013, .04); g.add(l);
      const parpado = malla(new T.SphereGeometry(.06, 14, 8, 0, Math.PI * 2, 0, Math.PI * .5), piel, false);
      parpado.scale.set(1.05, 1.2, .55); g.add(parpado);
      const ceja = new T.Mesh(new T.CapsuleGeometry(.016, .08, 3, 6), plano(op.ceja));
      ceja.position.set(lado * .1, .115, .262); ceja.rotation.y = lado * .35; cabeza.add(ceja);
      ceja.userData.z = Math.PI / 2;
      if (op.delineado) {
        // Delineado gráfico con rabillo hacia afuera.
        const d = new T.Mesh(new T.TorusGeometry(.06, .009, 4, 12, Math.PI * .85), negro);
        d.position.z = .012; d.rotation.z = Math.PI * .08; d.scale.set(1, 1.15, 1); g.add(d);
        const rab = new T.Mesh(new T.ConeGeometry(.012, .05, 4), negro);
        rab.position.set(lado * .065, .03, .01); rab.rotation.z = -lado * 1.1; g.add(rab);
      }
      return { g, b, i, p, parpado, ceja, lado };
    });
    const labio = toon(op.labio);
    R.sonrisa = new T.Mesh(new T.TorusGeometry(.075, .014, 6, 16, Math.PI), labio);
    R.sonrisa.rotation.z = Math.PI; R.sonrisa.position.set(0, -.08, .27); cabeza.add(R.sonrisa);
    // Boca abierta de alegría: media luna oscura con dientes.
    const bocaA = new T.Group(); bocaA.position.set(0, -.1, .275); cabeza.add(bocaA);
    const hueco = new T.Mesh(new T.CircleGeometry(.1, 20, Math.PI, Math.PI), plano(0x4a1418)); bocaA.add(hueco);
    const dientes = new T.Mesh(new T.PlaneGeometry(.17, .03), plano(0xffffff)); dientes.position.set(0, -.016, .002); bocaA.add(dientes);
    const lengua = new T.Mesh(new T.CircleGeometry(.05, 12, Math.PI, Math.PI), plano(0xd9576a)); lengua.position.set(0, -.065, .003); bocaA.add(lengua);
    const bordeA = new T.Mesh(new T.RingGeometry(.1, .115, 20, 1, Math.PI, Math.PI), negro); bordeA.position.z = .001; bocaA.add(bordeA);
    R.bocaAlegre = bocaA;
    // Boca de pánico: óvalo abierto.
    const bocaP = new T.Group(); bocaP.position.set(0, -.12, .27); cabeza.add(bocaP);
    const o = new T.Mesh(new T.CircleGeometry(.06, 18), plano(0x4a1418)); o.scale.y = 1.35; bocaP.add(o);
    const ob = new T.Mesh(new T.RingGeometry(.06, .074, 18), negro); ob.scale.y = 1.35; ob.position.z = .001; bocaP.add(ob);
    R.bocaPanico = bocaP;
    // Gota de sudor en pánico.
    R.gota = esfera(.04, toon(0x93c5fd), true, 10); R.gota.scale.set(.8, 1.3, .8); R.gota.position.set(.26, .18, .12); cabeza.add(R.gota);
  }

  // ------------------------------------------------------------ Orion
  function crearOrion(ch) {
    const traje = toon(0x1b2a4a), bota = toon(0x2a2f3a), piel = toon(new T.Color(ch.skin).getHex());
    const naranja = toon(0xff8a3d), blanco = toon(0xeef0f3), pelo = toon(0x1d140f), barba = toon(0xa5704f);
    const R = { raiz: new T.Group() };
    const cuerpo = new T.Group(); R.cuerpo = cuerpo; R.raiz.add(cuerpo);

    // Piernas: cadera → rodilla → bota.
    R.piernas = [-1, 1].map((lado) => {
      const cadera = new T.Group(); cadera.position.set(lado * .19, 2.08, 0); cuerpo.add(cadera);
      cadera.add(capsula(.17, .78, traje));
      const bolsillo = malla(new T.BoxGeometry(.1, .05, .05), naranja, false); bolsillo.position.set(lado * .1, -.42, .15); cadera.add(bolsillo);
      const rodilla = new T.Group(); rodilla.position.y = -1.0; cadera.add(rodilla);
      rodilla.add(capsula(.15, .62, traje));
      const pie = malla(new T.CapsuleGeometry(.15, .2, 5, 12), bota);
      pie.rotation.x = Math.PI / 2; pie.position.set(0, -.86, .08); pie.scale.set(1.08, 1, .9); rodilla.add(pie);
      const cana = malla(new T.CylinderGeometry(.165, .165, .28, 14), bota); cana.position.y = -.7; rodilla.add(cana);
      return { cadera, rodilla };
    });

    // Torso de traje de vuelo entallado: ancho de hombros, cintura marcada.
    const perfil = [[0, 1.98], [.34, 2.0], [.36, 2.3], [.36, 2.65], [.44, 3.1], [.5, 3.38], [.46, 3.56], [.3, 3.66], [.13, 3.7]]
      .map(([r, y]) => new T.Vector2(r, y));
    const torso = malla(new T.LatheGeometry(perfil, 22), traje);
    torso.scale.z = .62; cuerpo.add(torso);
    const franja = (y, r, h) => {
      const f = malla(new T.CylinderGeometry(r, r, h, 22, 1, true), naranja, false);
      f.position.y = y; f.scale.z = .62; f.material = naranja; cuerpo.add(f);
    };
    franja(3.22, .468, .06); franja(2.3, .368, .07);
    // Cuello abierto con camiseta blanca.
    const v = new T.Shape(); v.moveTo(-.12, 0); v.lineTo(.12, 0); v.lineTo(0, -.36); v.closePath();
    const cuello = new T.Mesh(new T.ShapeGeometry(v), plano(0xe8e8e8)); cuello.position.set(0, 3.68, .255); cuello.rotation.x = -.35; cuerpo.add(cuello);
    const cierre = new T.Mesh(new T.BoxGeometry(.015, .95, .01), plano(0x0f1a30)); cierre.position.set(0, 2.85, .29); cuerpo.add(cierre);
    // Parche de misión y placa con el nombre.
    const parche = malla(new T.CylinderGeometry(.075, .075, .03, 18), toon(0xc0392b)); parche.rotation.x = Math.PI / 2; parche.position.set(-.25, 3.4, .25); cuerpo.add(parche);
    const placa = malla(new T.BoxGeometry(.2, .07, .03), toon(0xd4d4d8)); placa.position.set(.26, 3.42, .25); cuerpo.add(placa);

    // Brazos: hombro → codo → mano.
    R.brazos = [-1, 1].map((lado) => {
      const hombro = new T.Group(); hombro.position.set(lado * .5, 3.45, 0); cuerpo.add(hombro);
      hombro.add(esfera(.15, traje));
      hombro.add(capsula(.125, .58, traje));
      const codo = new T.Group(); codo.position.y = -.74; hombro.add(codo);
      codo.add(capsula(.11, .5, traje));
      const puno = malla(new T.CylinderGeometry(.12, .12, .06, 14), naranja, false); puno.position.y = -.55; codo.add(puno);
      const mano = esfera(.12, piel); mano.position.y = -.7; mano.scale.set(1, 1.15, .8); codo.add(mano);
      return { hombro, codo, mano };
    });

    // Casco bajo el brazo: blanco con visor ámbar.
    const casco = new T.Group(); casco.position.set(-.72, 2.62, .12); cuerpo.add(casco);
    casco.add(esfera(.3, blanco));
    const visor = malla(new T.SphereGeometry(.24, 18, 12, -Math.PI * .5, Math.PI, Math.PI * .22, Math.PI * .52), toon(0xc2620e), false);
    visor.position.z = .085; visor.scale.z = .95; casco.add(visor);
    const brillo = new T.Mesh(new T.SphereGeometry(.04, 8, 6), plano(0xffffff)); brillo.position.set(-.07, .1, .32); casco.add(brillo);
    const aro = new T.Mesh(new T.TorusGeometry(.27, .03, 6, 22), naranja); aro.rotation.x = Math.PI / 2; aro.position.y = -.2; casco.add(aro);
    R.casco = casco;

    // Cabeza: mandíbula marcada, barba de tres días, pelo corto despeinado.
    const cuello2 = malla(new T.CylinderGeometry(.11, .12, .2, 12), piel); cuello2.position.y = 3.72; cuerpo.add(cuello2);
    const cabeza = new T.Group(); cabeza.position.y = 4.04; cabeza.scale.setScalar(1.1); cuerpo.add(cabeza); R.cabeza = cabeza;
    const craneo = esfera(.3, piel, true, 28); craneo.scale.set(.92, 1.1, .95); cabeza.add(craneo);
    const quijada = malla(new T.SphereGeometry(.27, 24, 16, 0, Math.PI * 2, Math.PI * .5, Math.PI * .5), barba, false);
    quijada.scale.set(.93, 1.08, .97); quijada.position.y = -.02; cabeza.add(quijada);
    const menton = esfera(.1, barba, false, 14); menton.scale.set(1.3, .75, .9); menton.position.set(0, -.27, .15); cabeza.add(menton);
    for (const lado of [-1, 1]) { const o = esfera(.07, piel); o.scale.set(.6, 1, .8); o.position.set(lado * .275, .0, -.01); cabeza.add(o); }
    const casquete = malla(new T.SphereGeometry(.31, 24, 14, 0, Math.PI * 2, 0, Math.PI * .42), pelo);
    casquete.scale.set(.95, 1.12, 1.0); casquete.rotation.x = -.22; casquete.position.y = .03; cabeza.add(casquete);
    for (let i = 0; i < 7; i++) {
      const p = malla(new T.ConeGeometry(.08, .22, 6), pelo);
      const a = -1.1 + i * .37;
      p.position.set(Math.sin(a) * .2, .3 + Math.cos(a) * .03, .05 + Math.cos(a) * .06);
      p.rotation.set(.5 + (i % 2) * .2, 0, -a * .9);
      cabeza.add(p);
    }
    const nariz = esfera(.045, piel, false, 10); nariz.scale.set(.9, 1.2, 1); nariz.position.set(0, -.03, .285); cabeza.add(nariz);

    cara(R, cabeza, ch, { ceja: 0x1d140f, labio: 0x8a4b3a });
    return R;
  }


  // ------------------------------------------------------------ Lyra
  // Bob platino con flequillo recto, delineado gráfico, traje negro ajustado con costuras de luz
  // violeta bajo una chaqueta bomber corta, botas altas.
  function crearLyra(ch) {
    const traje = toon(0x17111f), bota = toon(0x2a2236), piel = toon(0xe2ad8a);
    const bomber = toon(0x2f2347), violeta = plano(0xb26bff), pelo = toon(0xd9d0ec); pelo.side = T.DoubleSide;
    const R = { raiz: new T.Group() };
    const cuerpo = new T.Group(); R.cuerpo = cuerpo; R.raiz.add(cuerpo);
    const costura = (padre, x, y, z, largo, rz = 0) => {
      const c = new T.Mesh(new T.CapsuleGeometry(.012, largo, 2, 5), violeta); c.position.set(x, y, z); c.rotation.z = rz; padre.add(c);
    };
    R.piernas = [-1, 1].map((lado) => {
      const cadera = new T.Group(); cadera.position.set(lado * .17, 2.06, 0); cuerpo.add(cadera);
      cadera.add(capsula(.16, .8, traje));
      costura(cadera, lado * .09, -.45, .13, .6);
      const rodilla = new T.Group(); rodilla.position.y = -1.0; cadera.add(rodilla);
      rodilla.add(capsula(.13, .62, traje));
      const cana = malla(new T.CylinderGeometry(.155, .14, .7, 14), bota); cana.position.y = -.48; rodilla.add(cana);
      const borde = new T.Mesh(new T.TorusGeometry(.155, .02, 5, 16), violeta); borde.rotation.x = Math.PI / 2; borde.position.y = -.13; rodilla.add(borde);
      const pie = malla(new T.CapsuleGeometry(.13, .18, 5, 12), bota);
      pie.rotation.x = Math.PI / 2; pie.position.set(0, -.86, .07); rodilla.add(pie);
      return { cadera, rodilla };
    });
    // Torso: cadera, cintura fina y pecho; traje ajustado.
    const perfil = [[0, 1.96], [.37, 1.98], [.36, 2.2], [.29, 2.55], [.31, 2.85], [.36, 3.1], [.37, 3.3], [.33, 3.5], [.22, 3.62], [.1, 3.68]]
      .map(([r, y]) => new T.Vector2(r, y));
    const torso = malla(new T.LatheGeometry(perfil, 22), traje); torso.scale.z = .66; cuerpo.add(torso);
    for (const lado of [-1, 1]) {
      const b = esfera(.15, traje, true, 16); b.scale.set(1, .95, .85); b.position.set(lado * .14, 3.1, .13); cuerpo.add(b);
      costura(cuerpo, lado * .13, 2.45, .2, .5, lado * .12);
    }
    costura(cuerpo, 0, 2.25, .2, .03); // hebilla
    const cintura = new T.Mesh(new T.TorusGeometry(.3, .02, 5, 22), violeta); cintura.rotation.x = Math.PI / 2; cintura.scale.y = .66; cintura.position.y = 2.2; cuerpo.add(cintura);
    // Bomber corta, abierta por delante.
    const pb = [[.25, 2.78], [.34, 2.8], [.39, 3.1], [.41, 3.32], [.37, 3.52], [.26, 3.64], [.16, 3.7]].map(([r, y]) => new T.Vector2(r, y));
    const chaqueta = malla(new T.LatheGeometry(pb, 22, .5, Math.PI * 2 - 1.0), bomber); chaqueta.scale.z = .74; cuerpo.add(chaqueta);
    chaqueta.children[0].material = tinta;
    const puno = new T.Mesh(new T.TorusGeometry(.32, .035, 5, 22), toon(0x241a36)); puno.rotation.x = Math.PI / 2; puno.scale.y = .74; puno.position.y = 2.8; cuerpo.add(puno);
    R.brazos = [-1, 1].map((lado) => {
      const hombro = new T.Group(); hombro.position.set(lado * .43, 3.45, 0); cuerpo.add(hombro);
      hombro.add(esfera(.14, bomber));
      hombro.add(capsula(.12, .56, bomber));
      const codo = new T.Group(); codo.position.y = -.72; hombro.add(codo);
      codo.add(capsula(.095, .5, traje));
      costura(codo, 0, -.3, .09, .35);
      const mano = esfera(.1, piel); mano.position.y = -.68; mano.scale.set(1, 1.15, .8); codo.add(mano);
      return { hombro, codo, mano };
    });
    const cuello = malla(new T.CylinderGeometry(.09, .1, .22, 12), piel); cuello.position.y = 3.72; cuerpo.add(cuello);
    const cabeza = new T.Group(); cabeza.position.y = 4.02; cabeza.scale.setScalar(1.1); cuerpo.add(cabeza); R.cabeza = cabeza;
    const craneo = esfera(.29, piel, true, 28); craneo.scale.set(.9, 1.08, .94); cabeza.add(craneo);
    const menton = esfera(.08, piel, false, 12); menton.scale.set(1.2, .8, .9); menton.position.set(0, -.25, .13); cabeza.add(menton);
    // Bob: casquete con flequillo recto + melena a los lados que llega a la mandíbula.
    const flequillo = malla(new T.SphereGeometry(.32, 28, 14, 0, Math.PI * 2, 0, Math.PI * .38), pelo);
    flequillo.scale.set(.95, 1.08, 1.0); flequillo.position.y = .02; cabeza.add(flequillo);
    const melena = malla(new T.SphereGeometry(.335, 28, 14, Math.PI / 2 + .85, Math.PI * 2 - 1.7, Math.PI * .3, Math.PI * .36), pelo);
    melena.material = pelo; melena.scale.set(1.0, 1.15, 1.0); melena.position.y = .0; cabeza.add(melena);
    melena.children[0].material = tinta;
    const nariz = esfera(.035, piel, false, 10); nariz.scale.set(.9, 1.2, 1); nariz.position.set(0, -.03, .28); cabeza.add(nariz);
    cara(R, cabeza, ch, { ceja: 0x8f84a8, labio: 0xa3245a, delineado: true, piel: 0xe2ad8a });
    R.poses = { hold: { bi: [.45, 0, .15, -1.5], bd: [.14, 0, .25] } };
    return R;
  }

  // ------------------------------------------------------------ poses
  // Ángulos: brazos [abrir, adelante, codo]; piernas [adelante, abrir, rodilla].
  const POSES = {
    hold: { bi: [.32, .25, 1.6], bd: [.12, 0, .25], casco: true },
    up: { bi: [2.55, .1, .35], bd: [2.55, .1, .35] },
    face: { bi: [1.25, .2, .2, 1.7], bd: [1.25, .2, .2, 1.7] },
    vuela: { bi: [1.9, .2, .4], bd: [2.2, -.2, .7], pi: [.3, .45, .5], pd: [-.4, .5, .2] },
    agarra: { bi: [2.95, .1, .1], bd: [2.85, .2, .15], pi: [.1, .08, .1], pd: [-.1, .08, .2] },
  };
  function posar(R, pose, t, mood, camina) {
    const P = Object.assign({}, POSES[pose] || POSES.hold, R.poses && R.poses[pose]);
    const fase = t * 2.6 + 1.1;
    if (R.casco) R.casco.visible = !!P.casco;
    R.brazos.forEach((b, k) => {
      const lado = k ? 1 : -1, a = (k ? P.bd : P.bi);
      let abrir = a[0], adelante = a[1], codo = a[2];
      if (pose === 'up') abrir += Math.sin(t * 10 + k) * .18;                   // agita los brazos
      if (pose === 'agarra') abrir += Math.sin(t * 30 + k) * .05;
      if (camina && pose === 'hold' && k) adelante += Math.sin(t * 9) * .5;
      if (pose === 'hold') abrir += Math.sin(fase + k) * .03;
      b.hombro.rotation.set(-adelante, 0, lado * abrir);
      b.codo.rotation.set(-codo, 0, lado * (a[3] || 0));
    });
    R.piernas.forEach((p, k) => {
      const lado = k ? 1 : -1, a = (k ? P.pd : P.pi) || [0, .03, 0];
      let adelante = a[0], rodilla = a[2];
      if (camina) { adelante = Math.sin(t * 9 + k * Math.PI) * .45; rodilla = Math.max(0, -Math.sin(t * 9 + k * Math.PI)) * .8; }
      if (pose === 'vuela') adelante += Math.sin(t * 14 + k * 2) * .25;
      p.cadera.rotation.set(-adelante, 0, lado * a[1]);
      p.rodilla.rotation.set(rodilla, 0, 0);
    });
    // Respira y se balancea; gira un poco el cuerpo para que se note el volumen.
    R.cuerpo.position.y = Math.sin(fase) * .03 + (mood === 'win' ? Math.abs(Math.sin(t * 5 + 1)) * .14 : 0);
    R.cuerpo.rotation.y = Math.sin(t * .6 + .4) * .28 + (camina ? .35 : 0);
    R.cuerpo.rotation.z = mood === 'crash' ? Math.sin(t * 22) * .015 : Math.sin(fase * .5) * .014;
    R.cabeza.rotation.set(mood === 'win' ? -.12 : mood === 'crash' ? .06 : Math.sin(t * .8) * .05, Math.sin(t * .9 + 2) * .18, mood === 'win' ? Math.sin(t * 4) * .08 : 0);

    // Cara.
    const parpadeo = mood === 'neutral' && (t % 3.4) < .12;
    R.ojos.forEach((o) => {
      const grande = mood === 'crash' ? 1.22 : 1;
      o.g.scale.set(grande, grande * (parpadeo ? .1 : 1), 1);
      o.i.scale.setScalar(mood === 'crash' ? .62 : 1); o.i.scale.z = .4;
      o.p.visible = mood !== 'crash';
      // Párpado: medio cerrado al reír, alto en pánico.
      o.parpado.visible = mood === 'win';
      o.parpado.position.y = mood === 'win' ? -.012 : .045;
      o.parpado.rotation.x = -.05;
      const ang = mood === 'crash' ? .42 : mood === 'win' ? -.18 : -.05;
      o.ceja.rotation.z = Math.PI / 2 - o.lado * ang;
      o.ceja.position.y = mood === 'crash' ? .14 : mood === 'win' ? .145 : .115;
    });
    R.sonrisa.visible = mood === 'neutral';
    R.bocaAlegre.visible = mood === 'win';
    R.bocaPanico.visible = mood === 'crash';
    R.bocaPanico.scale.y = 1 + Math.sin(t * 9) * .12;
    R.gota.visible = mood === 'crash';
    if (mood === 'crash') { const g = (t * 1.6) % 1; R.gota.position.set(.27, .2 - g * .26, .1); }
  }

  // ------------------------------------------------------------ escena y dibujo
  const escena = new T.Scene();
  escena.add(new T.AmbientLight(0xdfe9ff, .42));
  const sol = new T.DirectionalLight(0xffffff, .72); sol.position.set(-3, 5, 6); escena.add(sol);
  const contra = new T.DirectionalLight(0x9ef3ff, .35); contra.position.set(4, 3, -5); escena.add(contra);
  const fov = 16, dist = (VISTA_ALTO / 2) / Math.tan(fov / 2 * Math.PI / 180);
  const camara = new T.PerspectiveCamera(fov, ANCHO / ALTO, .5, 100);
  const centroY = VISTA_ALTO / 2 - PIES;
  camara.position.set(0, centroY + .9, dist); camara.lookAt(0, centroY, 0);

  const MODELOS = {};
  const FABRICAS = { 1: crearOrion, 2: crearLyra };

  window.PERS3D = {
    tiene: (ch) => !!FABRICAS[ch.id],
    // Dibuja al personaje con los pies en (cx, cy) del contexto actual, a la escala del dibujo 2D.
    dibujar(c, ch, cx, cy, escala, op = {}) {
      if (!MODELOS[ch.id]) { MODELOS[ch.id] = FABRICAS[ch.id](ch); escena.add(MODELOS[ch.id].raiz); }
      for (const id in MODELOS) MODELOS[id].raiz.visible = String(id) === String(ch.id);
      const mood = op.mood || 'neutral';
      let pose = op.pose || (mood === 'win' ? 'up' : mood === 'crash' ? 'face' : 'hold');
      posar(MODELOS[ch.id], pose, op.t || 0, mood, op.camina);
      renderer.render(escena, camara);
      // Sombra en el piso.
      c.save(); c.translate(cx, cy); c.scale(escala, escala);
      if (op.sombra !== false) { c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.ellipse(0, 0, 70, 14, 0, 0, Math.PI * 2); c.fill(); }
      const k = 100 / UNIDAD;   // px del lienzo → unidades del dibujo 2D
      c.drawImage(lienzo, -ANCHO / 2 * k, -(ALTO - PIES * UNIDAD) * k, ANCHO * k, ALTO * k);
      c.restore();
    },
  };
})();
