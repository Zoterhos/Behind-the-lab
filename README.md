# Behind The Lab

Segundo canal: Shorts en inglés de curiosidades de ciencia y espacio para audiencia de EE. UU.
Todo lo de este canal vive en esta carpeta, aparte de Behind The Dollar.

## Identidad
- Fondo azul noche `#05080F` / `#0B1220`, cian `#38E1FF` (marca), marfil `#EEF4FA`.
- Tipos: Playfair Display 900 (marca "BEHIND THE **LAB**") + Montserrat + JetBrains Mono.
- Subtítulo: SCIENCE • SPACE • THE UNKNOWN.

## personajes/elenco-behind-the-lab.html
Biblia visual animada (abrir en el navegador). Formato 16:9 o 9:16 y tres estados:
Normal, Descubrimiento (`win`) y Peligro (`crash`).

Elenco (7, estilo glam sci-fi, adultos, sin desnudos): Dra. Nova, Capitán Orion, Lyra, Dr. Kai, Zara (alienígena), Marina, LUMEN (IA holograma).

Escenarios (10), con el nombre que usaría el guion:
`[laboratorio]` `[estacion]` `[marte]` `[agujero]` `[sistema]` `[oceano]` `[celula]` `[volcan]` `[luna]` `[observatorio]`

Usa la misma interfaz que el elenco de Behind The Dollar (`CAST`, `drawCharacter`, `currentMood`,
`window.ESCENARIOS[nombre](t, mood, W, H, piso)`) para conectarlo después a `scripts/motor.js`.
Pendiente para el pipeline: que no cargue `rostros.js` con este elenco y que el director conozca
los personajes y escenarios nuevos.

## Pipeline de video

Sube a `entrada/` la voz (`video-NN.mp3`) y el guion (`video-NN.txt`) y la Action
**Pipeline de video** genera el MP4 vertical, el SRT, las miniaturas, los títulos y la
descripción, y los publica en la Release `video-NN`. Detalles en `entrada/README.md`.

## Voz del canal

ElevenLabs, voz **Jeffery S - Cool, Expressive & Excited** (`voice_id` `xsYWBkbz4Rx81JLaT6yH`),
modelo `eleven_v4`, una sola toma. Elegida por MIKE el 21-dic-2026: expresiva y entusiasta.
El `.txt` de `entrada/` va sin etiquetas de voz (los subtítulos salen literalmente de él).
