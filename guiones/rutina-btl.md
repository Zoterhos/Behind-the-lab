# Rutina diaria de Behind The Lab (2 videos al día)

Pedido de MIKE (22-dic-2026): "haz dos videos diarios de behind the lab y súbelos a YouTube y Facebook".
La tarea programada sigue esta guía. Todo lo publicado va en inglés.

## Guion
- Formato "What If...?" de ciencia/espacio, gancho hipotético en la 1ª frase y revelación grande al final.
  Referencia de estilo: youtube.com/shorts/XhAmMw7DQog (lo visual ilustra la idea paso a paso).
- 110-135 palabras (≈45-55 s con la voz Jeffery). Cierre fijo: "Follow Behind The Lab for more."
- Ciencia correcta: revisar cada dato antes de grabar la voz.
- `entrada/video-NN.txt`: cabecera `titulo:`, `miniatura:` (2-3 palabras, sin repetir), `idioma: en`, línea en blanco y el texto
  limpio (sin etiquetas: los subtítulos salen de aquí).

## Voz
- ElevenLabs, voz "Jeffery S" voice_id xsYWBkbz4Rx81JLaT6yH, model eleven_v4, generations_count 1.
- Bajar el mp3 por fallback_download_url (storage.googleapis.com) a `entrada/video-NN.mp3`.
- Si ElevenLabs falla ("Query rejected by admin query settings"), no reintentar: avisar a MIKE (él genera la voz en la web).

## Escenas (`entrada/video-NN.md`, dirigidas a mano; ver video-03.md y video-04.md)
- Una frase corta por escena (2-3 s), 14-18 escenas. Cabecera: `## personaje: mood [lugar] ~ transición`.
- Personajes 3D aprobados: `orion` y `lyra` (los demás aún son 2D: no usarlos de protagonista).
- Lugares 3D: planeta_para, planeta_oceanos, planeta_dia, planeta_gira, planeta_luna, planeta_tambalea, planeta_frena,
  superficie, superficie_vuela, superficie_vacia, superficie_calor, superficie_hielo, superficie_noche, playa, playa_quieta.
  Nuevos (23-dic): planeta_deshielo, planeta_nucleo, planeta_expande, planeta_aire, planeta_ecuador, planeta_florida,
  superficie_flota, superficie_cae, superficie_tiembla, superficie_torre, superficie_inundada, playa_sube.
  Nuevos (24-dic): planeta_asteroide, planeta_impacto, planeta_crater, planeta_ceniza, planeta_rompe (se parte y forma un anillo),
  planeta_anillos, planeta_anillos_sombra, superficie_meteoro (segundo sol), superficie_everest (tamaños), superficie_fuego,
  superficie_bolidos, superficie_ceniza, superficie_anillos, superficie_anillos_noche, superficie_linea, superficie_dino, playa_tsunami.
  Nuevos (25-dic): planeta_doble (crece junto a la normal), planeta_grande, planeta_cohete (sube y cae), superficie_cohete (no despega),
  superficie_montana / _alta / _baja (Everest que se encoge), superficie_pesada (árboles aplastados), planeta_sol, planeta_colapso
  (el Sol se vuelve agujero negro), planeta_luz, planeta_luna_oscura, planeta_succion, planeta_balanza, planeta_orbita, planeta_congela,
  superficie_apagon, superficie_congelada, superficie_hoyo, playa_congela, fondo_marino (chimeneas volcánicas).
  Variar lugares; si un tema necesita otro escenario, crearlo en scripts/mundo3d.js y revisarlo en una imagen fija antes.
  Nuevos (26-dic): superficie_pozo (hoyo en la calle), planeta_tunel / _centro / _sale / _vaiven / _total (Tierra cortada con túnel, el
  personaje viaja dentro), planeta_rasguno (corte sin túnel con flecha), tunel_roca, tunel_rapido (bala), tunel_lava, tunel_centro (flechas),
  tunel_cero, tunel_veloz, tunel_frena, tunel_salida (usar con `flota`), planeta_dos_lunas, planeta_marea, planeta_estira, planeta_lunas_alejan,
  planeta_lunas_choque (choca a los 2.1 s), planeta_hermana, planeta_hermana_choque, planeta_cicatriz (cara oculta de la Luna),
  superficie_dos_lunas, superficie_lunas_brillo, superficie_eclipse.
  Nuevos (27-dic): venus (volcanes y lava), venus_aplasta, venus_horno (plomo que se derrite), venus_presion (submarino estrujado),
  venus_acido, venus_sonda (se inclina y humea), venus_sube, venus_nubes, venus_ciudad (dirigibles y domos), marte3d, marte3d_polvo,
  marte3d_frio, marte3d_ojos, marte3d_rover, marte3d_cueva.
  Nuevos (28-dic): duelo_polos (pantalla partida Sahara / Antártida, los dos personajes a la vez) y duelo_rescate (con helicóptero);
  sahara (avión estrellado), sahara_sol, _termo, _huevo, _espejismo (se borra a 1 s), _huesos (buitres), _noche (cae la noche), _luna,
  _agua (corte del suelo con agua al fondo); antartida (cola del avión), _viento, _hielo (acantilado), _cueva, _dentro, _noche (aurora), _desierto.
  Dos personajes en una escena: `## lyra: panico suda + orion: panico tiembla [duelo_polos]`.
- Moods: euforia / normal / panico, con acción explícita en el pánico (tiembla, suda, vuela, agarra, salta) para evitar la nube "abatido".
  Acciones nuevas: flota (sin gravedad), cae (se estampa, con superficie_cae), nada (agua a la cintura), patina (gira), carga (otro igual sobre los hombros), desmaya, late (corazón en el pecho),
  aplasta (achatado por la presión), hierve (burbujas en los ojos),
  congela (un bloque de hielo le sube desde los pies),
  asoma / brota / hunde (en superficie_pozo: agarrado al borde, sale disparado, se resbala y cae).
- Transiciones alternando `~ zoom`, `~ whip`, `~ corte` (gags), `~ fundido` (poco). Sin sonido de transición.
- Extras: `* DATO` (tarjeta abajo), `> globo`, `! SELLO` en la cabecera.

## Render y revisión
- Push de entrada/video-NN.mp3 + .md + .txt a main (commits separados mp3 al final) → Action → Release video-NN.
- Descargar el mp4 de la Release y revisar fotogramas cada ~1.2 s a tamaño celular: caras no tapadas por subtítulos,
  escenas legibles, nada vacío. Si falla algo, corregir el .md y volver a empujar.

## Publicación
- Facebook (Windsor facebook_organic, cuenta 1532748296586890): Reel con título + 1-2 frases + "Follow Behind The Lab for more science, space and the unknown." + 3 hashtags.
- YouTube (Windsor youtube, cuenta 241825): público, categoría 28, made_for_kids false, descripción en inglés:
  1-2 frases + "Subscribe to Behind The Lab for more science, space and the unknown." + #Science #Space #Shorts. Sin capítulos ni SRT.
  Luego miniatura thumbnail-9x16.png (falla mientras el canal no esté verificado: no es error grave).
- Windsor gratis = 1 subida a YouTube al día (se reinicia a medianoche del Pacífico). Decisión de MIKE (23-dic): el 1er video
  sale solo en YouTube; el 2º lo sube él a mano en YouTube Studio. Para el 2º (y para cualquiera que Windsor rechace por el
  límite) dejar en /mnt/project-files/behind-the-lab/youtube-manual/video-NN/ el mp4, la miniatura thumbnail-9x16.png y un
  texto con título y descripción en inglés listos para copiar, y avisar a MIKE. No hay cola: no se sube nada al día siguiente.
  Los 2 videos salen siempre en Facebook.

## Retos por niveles (26-dic, aprobado por MIKE)
Una sola situación que empeora por niveles, con marcador en pantalla. Ejemplo completo: video-13 (reto `luna`).
- `entrada/video-NN.md` lleva en la cabecera `reto: <nombre>` y `miniatura_seg: <segundo>` (la miniatura es ese fotograma).
  Las escenas del .md solo sirven para alinear la voz: la imagen la dibuja `scripts/retos/<nombre>.js`.
- Archivos de un reto: `scripts/retos/<nombre>.html` (copiar luna.html y cambiar el .js), `<nombre>.js` (define `__listo` y
  `__cuadro(t)`, 1080x1920, todo depende solo de t) y `sonido_<nombre>.py` (recibe la ruta del .wav de salida).
  Para uno nuevo, copiar luna.js: ya trae costa con ciudad y mar, Tierra y Luna con texturas de la NASA, grietas, rocas, anillos,
  marcador de nivel y subtítulos. Los tiempos van en `K`, sacados de las palabras de la voz (creative_transcribe_audio).
- Estructura: 0-2,5 s un adelanto del nivel MÁS extremo llenando la pantalla, sin marcador, y corte seco al nivel 1; 4-5 niveles de 3-6 s, cada uno con cifra grande, medidor y golpe de
  sonido; final que enlaza con el primer cuadro. En cada nivel tiene que moverse algo grande: nada de 3 s quietos.
- Revisar en local (2 min): `python3 scripts/retos/render.py <nombre> fotos --palabras p.json --fotos 0,3,8` y luego el mp4.
- No repetir la misma escalada: cambiar escenario, objeto, unidad y desenlace. No copiar videos de otros canales.
- Volumen: pipeline.py y retos/render.py ya entregan cerca de -14 LUFS (antes salía a -24,5).

## Enganche, cámara y profundidad (27-dic, pedido por MIKE; manda sobre lo anterior)
- **Duelo con pregunta fija** (el LARGO de cada día). En la cabecera del .txt y del .md: `pregunta: "Who wins: Mars or Venus?"`
  (máx. ~28 caracteres; lo de antes de ":" sale en cian). Entra sola a los 1,5 s y queda arriba el resto del video. Cambiar la fórmula cada día
  ("Who survives:", "Which is worse:", "Where would you live:"...).
  - Segundo 0: UN solo rival en peligro, a pantalla completa. El otro aparece entre los segundos 2 y 4. Nada de pantalla partida
    al abrir (`duelo_polos` y similares, solo después) ni de presentarlos.
  - 3 pruebas que suben; la ventaja cambia de lado en cada una. Se ve cómo lo resuelve cada uno, no se explica.
  - Giro final: parece que gana uno y algo lo cambia. No decir quién gana: cerrar con la pregunta para que se discuta.
  - Con ciencia correcta, personajes propios (Orion y Lyra) y sin copiar videos de otros canales.
- **La cámara nunca se queda quieta.** El motor ya mueve siempre el cuadro: lento en `normal`, medio en `euforia`, rápido en `panico`.
  Si el guion pide otra cosa, `% lenta` o `% rapida` en la cabecera de la escena (p. ej. `## lyra: normal % rapida [venus]`).
  Alternar: lenta para asombro o escala, rápida para peligro, caída o persecución.
- **Siempre algo delante, en medio y atrás.** Lo de delante lo pone el motor (`delante()` en motor.js: rocas, hojas, nubes, hielo...
  desenfocadas en los bordes, según el lugar). Al crear un escenario en mundo3d.js: algo grande atrás (montaña, planeta, ciudad),
  algo a media distancia que cuente la escena, y comprobar que `tipoDelante` le da un primer término que encaje.
- **En los retos** (`scripts/retos/*.js`, que no usan motor.js) hay que dibujarlo a mano: cámara siempre en movimiento y tres
  planos de profundidad en cada nivel. El título fijo no va en los retos: ya llevan marcador de nivel.

## Arranque (28-dic, aprobado por MIKE; manda sobre lo anterior)
Datos: en Facebook solo el 42 % llega al segundo 3; en YouTube el primer duelo retuvo al 36 % y los anillos al 68 %.
- **Segundo 0: una sola cosa enorme y rara, con el desastre ya pasando,** que se entienda sin sonido y sin leer. Un solo foco:
  sin pantalla partida, sin dos personajes, sin tarjeta de dato. Lo mejor hasta ahora: la Tierra junto a un objeto gigante.
- **Antes del segundo 5: una cifra fuerte o un giro.** La segunda frase no repite ni aclara la primera ("Every glacier. Every
  ice cap." perdió gente) y ninguna escena de los segundos 3 a 8 deja al personaje quieto en la calle.
- **Comprobar el cuadro 0, el segundo 1 y el segundo 5 del mp4** a tamaño de celular antes de publicar.
- Meta: que se quede el 60 % o más en YouTube ("Se quedaron viendo", en Studio). Se compara el 5 de enero.

## Temas usados
- What If Earth Stopped Spinning? (video-03)
- What If the Moon Disappeared Tonight? (video-04)
- What If Gravity Turned Off for 5 Seconds? (video-05)
- What If All the Ice on Earth Melted? (video-06)
- What If the Dinosaur Asteroid Hit Today? (video-07)
- What If Earth Had Rings Like Saturn? (video-08)
- What If Earth Were Twice as Big? (video-09)
- What If the Sun Became a Black Hole? (video-10)
- What If You Fell Through the Center of the Earth? (video-11)
- What If Earth Had Two Moons? (video-12)
- What If the Moon Kept Getting Closer? (video-13, reto por niveles)
- What If One Wave Never Stopped Growing? (video-14, reto por niveles `ola`)
- What If You Stepped Onto Venus With No Spacesuit? (video-15, comparación Lyra en Venus / Orion en Marte)
- What If You Fell Into Jupiter? (video-16, reto por niveles `jupiter`: caída sin suelo, en bucle)
- What If You Got Stranded: Sahara or Antarctica? (video-17, duelo Lyra / Orion con marcador)
- What If Earth Kept Spinning Faster? (video-18, reto por niveles `giro`: el día se acorta hasta 84 minutos, en bucle)
- What If Yellowstone Erupted... or the Sun Did? (video-19, duelo Lyra en Yellowstone / Orion en Florida sin luz)
- What If the Sun Never Stopped Growing? (video-20, reto por niveles `sol`: 2, 10, 50, 155 y 215 veces más ancho; medidor con Venus y la Tierra; en bucle)
- Would You Rather Spring a Leak in Space or the Deep Sea? (video-21, duelo Lyra en submarino / Orion en nave)
- What If Earth Got Crushed Into a Marble? (video-22, reto por niveles `canica`: ½, ¼, 1/10, 13 millas y 0,7 pulgadas; la Luna sigue girando; en bucle)
- Would You Rather Be 60 Feet Tall or the Size of an Ant? (video-23, duelo Orion gigante / Lyra hormiga)
- What If You Woke Up Next to a T. Rex... or in the Ice Age? (video-24, duelo Lyra con dinosaurios / Orion en la Edad de Hielo)
- What If Jupiter Replaced the Moon? (video-25, reto por niveles `relevo`: Marte, Neptuno, Saturno, Júpiter y el Sol en el lugar de la Luna; en bucle)
- What If Someone Pulled the Ocean's Plug? (video-26, reto por niveles `tapon`: −200, −1.000, −8.000, −12.500 y −36.000 pies; remolino, en bucle)
- Which Superpower Backfires Worse: Super Speed or Invisibility? (video-27, duelo Orion supervelocidad / Lyra invisible)

## Notas de las corridas
- 23-dic: la Action se colgó casi 30 min en "Instalar dependencias". Si ese paso pasa de 10 min, cancelar y relanzar la corrida.
- 23-dic: la miniatura automática saca personajes que no están en el video; se reemplazó por un fotograma del propio video
  con el título encima (salida/video-NN/thumbnail-9x16.jpg). Hacerlo así también en los siguientes.
- 24-dic: "Generar" tarda ~13 min por video (26 min los dos): es normal, no cancelar. Subir a main una sola vez con los 2 videos.
- 24-dic: antes de empujar conviene sacar una imagen fija por escena en local (Playwright de Python + /usr/bin/google-chrome,
  montaje con generar_video.construir_montaje) y corregir ahí tamaños y objetos que tapen la cara o los subtítulos.
- 25-dic: los dos videos se renderizaron en 18 min. En escenas de planeta conviene bajar el encuadre (`mira` en mundo3d.js) para
  que el subtítulo no tape al personaje; los objetos del cielo (Sol, agujero negro, Luna) van entre el 25 % y el 45 % del alto.
- 26-dic: render de los dos en 18 min. Colores de objetos 3D en escenas de planeta: usar tonos medios, los claros salen quemados a blanco.
  La tarjeta de dato va al 88 % del alto: que el personaje no termine ahí.
- 27-dic: reto `ola` (scripts/retos/ola.js): ola 3D hecha con ruido, casas que revientan, derrumbe, Everest y espuma. Lo que va
  detrás del subtítulo (47 % del alto) no se ve: poner los objetos clave entre el 25 % y el 42 % o por debajo del 55 %.
- 28-dic: ElevenLabs ya devuelve los tiempos por palabra (`words`) al consultar la generación: no hace falta pagar la transcripción.
  La última frase necesita aire: con 5 palabras en 1,1 s el validador para el video. Añadir ~0,8 s de silencio al final del mp3.
  Reto `jupiter`: fondo por shader con un modo por capa; el último cuadro coincide con el primero (función `apertura`).
- 29-dic: lugares nuevos en mundo3d.js (función `fuego`): yellow_nube, _piedras, _techo, _ayuda, _bruma, _cosecha, _geiser;
  florida_aurora, _apagon, _grifo, _bano, _luces; duelo_fuego y duelo_fuego_final; planeta_volcan, _fulgor, _ruleta y _roza.
  Reto `giro`: el primer intento pesaba 102 MB (Windsor acepta 100 MB como máximo por YouTube): scripts/retos/render.py ahora
  limita la tasa a 20 Mbps. Conviene renderizar el reto completo en local antes de empujar (4 min) y mirar también el peso.
- 30-dic: lugares nuevos en mundo3d.js (función `fuga`): fosa_grieta, _chorro, _pesas, _sube, _elefante, _implosion; orb_grieta, _moneda, _fuga,
  _cinta, _estacion, _reentrada, _fuego, _rompe, _abierta, _rescate; duelo_fuga y duelo_asiento. Primer reto con el adelanto del nivel más extremo (`sol`).
  Para las fotos fijas de una escena manual: montaje local con los `words` de ElevenLabs (15 s por 36 fotos). El reto completo se renderiza en ~2 min.
- 31-dic: lugares nuevos en mundo3d.js (función `tamano`, prefijo `tam_`): gigante, hormiga, crac, guisante, lanza, mil, hueso, lluvia, gota, atrapada,
  tropieza, golpe, salto, aterriza, pluma, noche, frio, mar, flota, manana, dedo. Los personajes van dentro de la escena 3D (personaje3d.js, `quiebra` y `hd`).
  En los largos el subtítulo va al 16-26 % del alto y la pregunta al 4-10 %: caras por debajo del 27 %. Si un objeto se mueve en una escena, hay que
  devolverlo a su sitio en cada cuadro (el render va por trozos). Reto `canica`: Tierra que se arruga (desplazamiento por celdas) y agujero negro
  por shader que dobla el fondo (estrellas o escritorio con regla y moneda). La Tierra del primer cuadro debe enseñar continentes: con mucha grieta parece un cristal.
- 1-ene: lugares nuevos en mundo3d.js (función `eras`, prefijo `era_`): rex, mordida, hielo, pestanas, corre, escapa, leon, fuego, retrocede, nido, idea,
  tri, mamut, carne, anochece, ojos, gente, cachorro, gana, invierno, playa, luz; y duelo_eras (las dos épocas juntas). Reto `relevo`: costa con faro, mar y
  cielo por shader; los planetas se dibujan con ruido porque la red no deja bajar texturas de NASA ni Wikimedia. Fuentes de mareas: masa del planeta
  entre masa de la Luna, a la misma distancia. En un nivel con subtítulo de dos líneas, el personaje flota por debajo del 80 % del alto.
- 2-ene: lugares nuevos en mundo3d.js (función `poder`, prefijo `pod_`, ciudad por código con calle que corre): bala, horno, gana, truena, lluvia, burgers,
  hambre, escudo, imparable, parpado, cancha, muro, borra, ciega, luz, pasea, camion, una, baja, ojos, ve, susto; y duelo_poder. Lyra invisible = silueta
  de cristal (`fantasma: 0..1` en `pinta`). `PERS3D.dibujar` acepta `cierra: 0..1` (párpados). Reto `tapon`: remolino, Tierra que se vacía y fondos marinos
  por código. Cuentas del duelo: 2.000 mph (Mach 2,6) da ~775 °F de aire frenado; una gota de 4 mm lleva ~13 J; un parpadeo de 0,15 s son ~440 pies.
- 2-ene: Windsor gratis bajó a 1 subida de YouTube POR SEMANA (se reinicia el lunes a medianoche del Pacífico). Los dos videos quedaron en youtube-manual/.
