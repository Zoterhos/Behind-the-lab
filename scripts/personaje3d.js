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
      // Ojo de caricatura: globo blanco, iris grande en disco, brillo doble y línea de párpado negra.
      const g = new T.Group(); g.position.set(lado * .1, .035, .248); g.rotation.y = lado * .3; cabeza.add(g);
      const b = esfera(.062, ojoBlanco, false, 18); b.scale.set(1.12, 1, .5); g.add(b);
      const i = new T.Group(); i.position.z = .031; g.add(i);
      i.add(new T.Mesh(new T.CircleGeometry(.04, 24), iris));
      const aro = new T.Mesh(new T.RingGeometry(.031, .04, 24), plano(new T.Color(ch.iris).multiplyScalar(.55).getHex())); aro.position.z = .0005; i.add(aro);
      const p = new T.Mesh(new T.CircleGeometry(.019, 18), negro); p.position.z = .001; i.add(p);
      const l1 = new T.Mesh(new T.CircleGeometry(.011, 10), ojoBlanco); l1.position.set(.014, .015, .002); i.add(l1);
      const l2 = new T.Mesh(new T.CircleGeometry(.005, 8), ojoBlanco); l2.position.set(-.012, -.013, .002); i.add(l2);
      const linea = new T.Mesh(new T.TorusGeometry(.066, op.delineado ? .013 : .009, 5, 20, Math.PI), negro);
      linea.position.z = .012; linea.scale.set(1.12, 1, 1); g.add(linea);
      const bajo = new T.Mesh(new T.TorusGeometry(.064, .004, 4, 16, Math.PI * .6), plano(0x6b4a40));
      bajo.rotation.z = Math.PI * 1.2; bajo.position.z = .012; bajo.scale.set(1.12, 1, 1); g.add(bajo);
      if (op.delineado) {
        const rab = new T.Mesh(new T.ConeGeometry(.014, .06, 4), negro);
        rab.position.set(lado * .08, .022, .012); rab.rotation.z = -lado * 1.15; g.add(rab);
        for (let k = 0; k < 3; k++) {   // pestañas
          const pe = new T.Mesh(new T.ConeGeometry(.006, .03, 3), negro);
          const a = Math.PI * (.62 - k * .12) * (lado > 0 ? 1 : 1);
          pe.position.set(Math.cos(lado > 0 ? Math.PI - a : a) * .074 * -1 * -1, Math.sin(a) * .07, .014);
          pe.position.x = lado * Math.abs(Math.cos(a)) * .075 + lado * .01; pe.rotation.z = -lado * (.6 + k * .2); g.add(pe);
        }
      }
      const parpado = malla(new T.SphereGeometry(.064, 16, 8, 0, Math.PI * 2, 0, Math.PI * .5), piel, false);
      parpado.scale.set(1.14, 1.05, .55); g.add(parpado);
      const ceja = new T.Mesh(new T.CapsuleGeometry(op.delineado ? .012 : .017, .085, 3, 6), plano(op.ceja));
      ceja.position.set(lado * .1, .125, .262); ceja.rotation.y = lado * .3; cabeza.add(ceja);
      return { g, b, i, p, parpado, ceja, lado };
    });
    const labio = toon(op.labio);
    R.sonrisa = new T.Mesh(new T.TorusGeometry(op.delineado ? .045 : .075, op.delineado ? .016 : .014, 6, 16, Math.PI), labio);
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


  // Miembro cónico con puntas redondeadas que cuelga de la articulación (muslo, pantorrilla, brazo).
  function miembro(r1, r2, largo, mat, borde = true) {
    const pts = [];
    for (let k = 0; k <= 6; k++) { const a = Math.PI / 2 * (1 - k / 6); pts.push(new T.Vector2(Math.cos(a) * r1 * 1e-3 + Math.sin(Math.PI / 2 * k / 6) * r1, Math.sin(a) * r1 * .8)); }
    pts.length = 0;
    for (let k = 0; k <= 5; k++) { const a = Math.PI / 2 * k / 5; pts.push(new T.Vector2(Math.sin(a) * r1, Math.cos(a) * r1 * .7)); }
    for (let k = 1; k < 8; k++) { const f = k / 8, r = r1 + (r2 - r1) * f; pts.push(new T.Vector2(r, -largo * f)); }
    for (let k = 0; k <= 5; k++) { const a = Math.PI / 2 * k / 5; pts.push(new T.Vector2(Math.cos(a) * r2, -largo - Math.sin(a) * r2 * .7)); }
    pts.reverse();   // de abajo arriba: normales hacia fuera
    return malla(new T.LatheGeometry(pts, 18), mat, borde);
  }

  // Tubo de sección circular cuyo centro se desplaza con la altura: [y, centroX, radio].
  // Dos tubos que se cruzan en el centro forman una cadera continua que baja a los muslos,
  // sin costura horizontal entre el torso y las piernas.
  function tubo(pts, lado, mat) {
    const N = 24, pos = [], idx = [];
    pts.forEach(([y, cx, r]) => { for (let k = 0; k <= N; k++) { const a = k / N * Math.PI * 2; pos.push(lado * cx + Math.sin(a) * r, y, Math.cos(a) * r * .9); } });
    for (let j = 0; j < pts.length - 1; j++) for (let k = 0; k < N; k++) {
      const a = j * (N + 1) + k, b2 = a + N + 1;
      idx.push(a, b2, a + 1, a + 1, b2, b2 + 1);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return malla(g, mat);
  }

  // ------------------------------------------------------------ Lyra
  // Como la hoja 2D aprobada: bob platino con flequillo recto, delineado gráfico, figura de reloj
  // de arena (cintura fina, cadera ancha, pecho marcado) en traje negro ajustado con costuras de
  // luz violeta y bomber corta abierta que acaba bajo el pecho; botas altas. Adulta y vestida.
  function crearLyra(ch) {
    const traje = toon(0x1a1326), bota = toon(0x241c30), piel = toon(0xe8b796);
    const bomber = toon(0x33264d), violeta = plano(0xc084ff), pelo = toon(0xcfc7e2), peloSombra = toon(0xb8acd6);
    pelo.side = T.DoubleSide;
    const R = { raiz: new T.Group() };
    const cuerpo = new T.Group(); R.cuerpo = cuerpo; R.raiz.add(cuerpo);
    const costura = (padre, x, y, z, largo, rz = 0, rx = 0) => {
      const c = new T.Mesh(new T.CapsuleGeometry(.013, largo, 2, 5), violeta); c.position.set(x, y, z); c.rotation.set(rx, 0, rz); padre.add(c);
    };
    // Piernas largas: muslo ancho arriba que nace de la cadera, rodilla fina, bota alta.
    R.piernas = [-1, 1].map((lado) => {
      const cadera = new T.Group(); cadera.position.set(lado * .2, 2.1, 0); cuerpo.add(cadera);
      cadera.add(miembro(.3, .13, 1.0, traje));
      costura(cadera, lado * .12, -.45, .14, .7, lado * .1);
      const rodilla = new T.Group(); rodilla.position.y = -1.06; cadera.add(rodilla);
      rodilla.add(miembro(.135, .1, .78, bota));
      const borde = new T.Mesh(new T.TorusGeometry(.135, .022, 5, 18), violeta); borde.rotation.x = Math.PI / 2; borde.position.y = -.02; rodilla.add(borde);
      const pie = malla(new T.CapsuleGeometry(.1, .2, 5, 12), bota);
      pie.rotation.x = Math.PI / 2; pie.position.set(0, -.92, .08); rodilla.add(pie);
      const tacon = malla(new T.BoxGeometry(.07, .14, .07), bota); tacon.position.set(0, -.95, -.09); rodilla.add(tacon);
      return { cadera, rodilla };
    });
    // Torso reloj de arena (perfil 2D): cadera .47, cintura .25, pecho .34, hombros .36.
    const perfil = [[0, 2.62], [.2, 2.64], [.23, 2.76], [.27, 2.92], [.32, 3.1], [.34, 3.3], [.33, 3.45], [.24, 3.58], [.1, 3.66]]
      .map(([r, y]) => new T.Vector2(r, y));
    const torso = malla(new T.LatheGeometry(perfil, 26), traje); torso.scale.z = .72; cuerpo.add(torso);
    // Cadera continua: dos tubos que nacen en la cintura, se abren en la cadera y bajan a los muslos.
    for (const lado of [-1, 1]) cuerpo.add(tubo([[2.9, .03, .2], [2.76, .06, .21], [2.6, .11, .26], [2.42, .16, .3], [2.25, .19, .31], [2.1, .2, .295], [1.98, .2, .268], [1.86, .2, .245], [1.74, .2, .222], [1.66, .2, .21]], lado, traje));
    // Pecho integrado en la silueta (como en la hoja aprobada), bajo el traje.
    for (const lado of [-1, 1]) {
      const b = esfera(.19, traje, true, 20); b.scale.set(1, .95, .92); b.position.set(lado * .145, 3.11, .13); cuerpo.add(b);
      costura(cuerpo, lado * .15, 2.94, .26, .14, Math.PI / 2, 0);              // costura bajo el pecho
      costura(cuerpo, lado * .16, 2.5, .2, .55, lado * -.15);                    // costura que baja a la cadera
    }
    // Bomber corta, abierta, acaba bajo el pecho; cuello alto.
    const pb = [[.3, 2.98], [.38, 3.0], [.41, 3.18], [.4, 3.38], [.36, 3.52], [.26, 3.63], [.16, 3.72]].map(([r, y]) => new T.Vector2(r, y));
    const chaqueta = malla(new T.LatheGeometry(pb, 24, 1.05, Math.PI * 2 - 2.1), bomber); chaqueta.scale.z = .82; chaqueta.material = bomber; cuerpo.add(chaqueta);
    bomber.side = T.DoubleSide;
    const bajo = new T.Mesh(new T.TorusGeometry(.41, .03, 5, 24, Math.PI * 2 - 2.1), toon(0x241a36)); bajo.rotation.set(Math.PI / 2, 0, -Math.PI / 2 + 1.05); bajo.scale.y = .82; bajo.position.y = 2.99; cuerpo.add(bajo);
    R.brazos = [-1, 1].map((lado) => {
      const hombro = new T.Group(); hombro.position.set(lado * .38, 3.43, 0); cuerpo.add(hombro);
      hombro.add(esfera(.115, bomber));
      hombro.add(miembro(.105, .085, .62, bomber));
      const codo = new T.Group(); codo.position.y = -.72; hombro.add(codo);
      codo.add(miembro(.09, .07, .5, bomber));
      const puno = new T.Mesh(new T.TorusGeometry(.075, .02, 5, 14), violeta); puno.rotation.x = Math.PI / 2; puno.position.y = -.52; codo.add(puno);
      const mano = esfera(.085, piel); mano.position.y = -.64; mano.scale.set(.9, 1.25, .75); codo.add(mano);
      return { hombro, codo, mano };
    });
    const cuello = malla(new T.CylinderGeometry(.075, .085, .24, 12), piel); cuello.position.y = 3.72; cuerpo.add(cuello);
    const cabeza = new T.Group(); cabeza.position.y = 4.03; cabeza.scale.setScalar(1.08); cuerpo.add(cabeza); R.cabeza = cabeza;
    // Cara ovalada con mentón fino.
    const craneo = esfera(.28, piel, true, 28); craneo.scale.set(.88, 1.08, .92); cabeza.add(craneo);
    const menton = esfera(.09, piel, false, 12); menton.scale.set(1.05, .9, .85); menton.position.set(0, -.24, .12); cabeza.add(menton);
    // Bob con volumen que sigue la forma de la cabeza: coronilla, melena por detrás y a los lados,
    // puntas que se curvan hacia dentro a la altura del mentón y flequillo recto hecho de mechones.
    const pelo2 = toon(0xbcb0d8); pelo2.side = T.DoubleSide;
    // Bob recto como en la hoja 2D: la coronilla acaba en un flequillo recto sobre las cejas
    // y los lados caen rectos hasta el mentón con corte horizontal.
    const hueco = 1.75;                                   // abertura de la cara (radianes)
    const coronilla = malla(new T.SphereGeometry(.335, 40, 16, 0, Math.PI * 2, 0, Math.PI * .5), pelo);
    coronilla.scale.set(1.0, 1.08, 1.04); coronilla.position.y = .08; cabeza.add(coronilla);
    const lados = malla(new T.CylinderGeometry(.335, .35, .38, 40, 1, true, hueco / 2, Math.PI * 2 - hueco), pelo);
    lados.scale.z = 1.04; lados.position.y = -.11; cabeza.add(lados); lados.children[0].material = tinta;
    // Mechas: líneas finas verticales que dan textura de pelo liso.
    const mecha = plano(0xb4aacb);
    for (let k = 0; k < 11; k++) {
      const a = hueco / 2 + .15 + k * (Math.PI * 2 - hueco - .3) / 10;
      const l = new T.Mesh(new T.CylinderGeometry(.004, .004, .26 + (k % 3) * .05, 4), mecha);
      l.position.set(Math.sin(a) * .352, -.16 + (k % 3) * .02, Math.cos(a) * .352 * 1.04); cabeza.add(l);
    }
    const brillo = new T.Mesh(new T.TorusGeometry(.3, .012, 4, 18, Math.PI * .45), plano(0xffffff));
    brillo.position.set(0, .08, .03); brillo.rotation.set(-.3, 0, Math.PI * .3); cabeza.add(brillo);
    const nariz = new T.Mesh(new T.CapsuleGeometry(.008, .03, 2, 4), plano(0xc98f70)); nariz.position.set(.012, -.04, .262); cabeza.add(nariz);
    cara(R, cabeza, ch, { ceja: 0xa89cc4, labio: 0xb02a64, delineado: true, piel: 0xe8b796 });
    // Piernas largas como en la hoja 2D: sube el torso y estira las piernas.
    const caderas = R.piernas.map((p) => p.cadera);
    for (const o of cuerpo.children) if (!caderas.includes(o)) o.position.y += .32;
    for (const c of caderas) { c.position.y += .32; c.scale.set(.92, 1.15, .92); }

    R.poses = { hold: { bi: [.42, .05, .2, -1.5], bd: [.2, 0, .3] } };
    return R;
  }

  // ------------------------------------------------------------ poses
  // Ángulos: brazos [abrir, adelante, codo]; piernas [adelante, abrir, rodilla].
  const POSES = {
    hold: { bi: [.32, .25, 1.6], bd: [.12, 0, .25], casco: true },
    up: { bi: [2.55, .1, .35], bd: [2.55, .1, .35] },
    face: { bi: [1.25, .2, .2, 1.7], bd: [1.25, .2, .2, 1.7] },
    vuela: { bi: [1.9, .2, .4], bd: [2.2, -.2, .7], pi: [.3, .45, .5], pd: [-.4, .5, .2] },
    patina: { bi: [1.5, .1, .1], bd: [1.5, .1, .1], pi: [0, .03, 0], pd: [.1, .12, .9] },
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
      o.i.scale.setScalar(mood === 'crash' ? .7 : 1);
      o.p.visible = true;
      // Párpado: medio cerrado al reír, alto en pánico.
      o.parpado.visible = mood === 'win';
      o.parpado.position.y = mood === 'win' ? -.012 : .045;
      o.parpado.rotation.x = -.05;
      const ang = mood === 'crash' ? .42 : mood === 'win' ? -.18 : -.05;
      o.ceja.rotation.z = Math.PI / 2 - o.lado * ang;
      o.ceja.position.y = mood === 'crash' ? .15 : mood === 'win' ? .155 : .125;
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
      if (op.giro) MODELOS[ch.id].cuerpo.rotation.y += op.giro;
      if (op.yaw != null) { MODELOS[ch.id].cuerpo.rotation.y = op.yaw; MODELOS[ch.id].cabeza.rotation.y = 0; }
      if (op.cierra) MODELOS[ch.id].ojos.forEach((o) => { const k = Math.max(.06, 1 - op.cierra); o.g.scale.set(1, k, 1); });   // párpados que bajan despacio
      if (op.quiebra) {   // las piernas ceden: las rodillas se abren y la canilla se tuerce hacia afuera
        const q = op.quiebra, R = MODELOS[ch.id];
        R.piernas.forEach((p, k) => { const l = k ? 1 : -1; p.cadera.rotation.set(0, 0, l * .5 * q); p.rodilla.rotation.set(0, 0, -l * 1.75 * q); });
        R.cuerpo.position.y -= 1.0 * (1 - Math.cos(.5 * q)) + 1.0 * (1 - Math.cos(1.25 * q));
      }
      const hd = op.hd || 1; if (lienzo.width !== ANCHO * hd) renderer.setSize(ANCHO * hd, ALTO * hd, false);
      renderer.render(escena, camara);
      // Sombra en el piso.
      c.save(); c.translate(cx, cy); c.scale(escala, escala);
      if (op.sombra !== false && !window.__sinSombra) { c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.ellipse(0, 0, 70, 14, 0, 0, Math.PI * 2); c.fill(); }
      const k = 100 / UNIDAD;   // px del lienzo → unidades del dibujo 2D
      c.drawImage(lienzo, -ANCHO / 2 * k, -(ALTO - PIES * UNIDAD) * k, ANCHO * k, ALTO * k);
      c.restore();
    },
  };
})();
