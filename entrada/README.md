# Entrada del pipeline de Behind The Lab

Sube aquí **dos archivos con el mismo nombre** y GitHub hace el resto:

```
entrada/video-01.mp3   ← la voz de ElevenLabs
entrada/video-01.txt   ← el guion aprobado, en texto plano
```

En unos minutos la Action **Pipeline de video** deja:

- `salida/video-01/`: subtítulos `.srt`, `thumbnail-16x9.png` (1280x720, menos de 2 MB),
  `thumbnail-9x16.png` (1080x1920), `titulos.md`, `descripcion.md` (hashtags),
  `escenas.md` e `informe.md`.
- Una **Release** `video-01` (pestaña *Releases*) con el MP4 vertical 1080x1920 y todo lo anterior.

## El guion (.txt)

Solo el texto que dice la voz, tal cual (sin etiquetas como `[serious]`: esas van solo en
ElevenLabs). Los subtítulos salen literalmente de este archivo. Cabecera opcional:

```
titulo: Every Star You See Is a Ghost
miniatura: STAR GHOSTS
idioma: en
hashtags: #Stars #Astronomy
```

## Quién sale y dónde

`scripts/director.py` elige por el tema de cada escena:

| Personaje | Tema | Escenario propio |
|---|---|---|
| nova (Dra. Nova) | cuerpo, células, ADN, cerebro | laboratorio |
| orion (Capitán Orion) | astronautas, órbita, gravedad | estacion |
| lyra (piloto) | planetas, viajes, velocidad, Marte | marte |
| kai (Dr. Kai) | física, luz, tiempo, estrellas | observatorio |
| zara (alien) | agujeros negros, galaxias, misterio | agujero |
| marina (buzo) | océano, volcanes, criaturas | oceano |
| lumen (IA) | inteligencia artificial, máquinas | celula |

Escenarios: laboratorio, estacion, marte, agujero, sistema, oceano, celula, volcan, luna,
observatorio. Emociones: `normal`, `euforia` (descubrimiento, asombro), `panico` (peligro).

## Ajustar un video

- **Cambiar escenas, personajes o escenarios:** edita `salida/video-01/escenas.md` y súbelo.
- **Cambiar el texto:** sube de nuevo `video-01.txt` (las escenas se regeneran).
- **Si el validador para el video**, el motivo está en `salida/video-01/informe.md`.
