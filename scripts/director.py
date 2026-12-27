"""Director por reglas de Behind The Lab: convierte un guion en texto plano
(entrada/video-NN.txt) en el guion de escenas que entiende generar_video.py
(salida/video-NN/escenas.md).

Todo sale de palabras clave del propio texto, sin APIs ni claves:
- reparte las frases en escenas de 10 a 28 palabras;
- elige del elenco (Nova, Orion, Lyra, Kai, Zara, Marina, LUMEN) a quien presenta
  cada escena según el tema (biología, espacio, física, misterio, océano, IA...);
- emoción (asombro = euforia / peligro = pánico / normal) y escenario según el vocabulario;
- sellos y gráficos editoriales con moderación.

El texto de las frases se copia tal cual: los subtítulos salen literalmente de él.
El escenas.md resultante se puede editar a mano y volver a renderizar.

Cabecera opcional al principio del .txt (una por línea, antes del texto):
    titulo: Why The Sky Is Dark At Night
    miniatura: DARK SKY
    idioma: en
"""
from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass, field

CLAVES_CABECERA = {"titulo": "titulo", "título": "titulo", "title": "titulo",
                   "miniatura": "miniatura", "thumbnail": "miniatura",
                   "pregunta": "pregunta", "question": "pregunta",
                   "idioma": "idioma", "language": "idioma", "hashtags": "hashtags"}

# Tema de cada personaje. "x*" = empieza por x; si no, palabra exacta o frase.
ARQUETIPOS = {
    "nova": "biolog* cell cells dna gene* genetic* bacteria* virus* body bodies blood brain* neuron* "
            "medicine* doctor* lab laboratory experiment* scientist* evolution* species organism* "
            "protein* human humans heart bone* sleep* celula* cuerpo* cerebro* sangre* gen* laboratorio",
    "orion": "astronaut* spacewalk* station* iss orbit* rocket* launch* nasa gravity weightless* "
             "spacecraft* mission* earth apollo shuttle spacesuit* astronauta* cohete* orbita* gravedad",
    "lyra": "pilot* fly* flight* travel* speed* mars martian* planet* jupiter saturn venus "
            "mercury neptune uranus warp light-speed journey* voyage* piloto* viaj* velocidad* planeta*",
    "kai": "physic* quantum atom* particle* electron* proton* energy einstein relativity time "
           "light sunlight star stars starlight sky night constellation* astronom* "
           "telescope* equation* theory theories universe big-bang matter antimatter photon* "
           "fisic* cuantic* atomo* particula* energia universo tiempo",
    "zara": "alien* extraterrestrial* black-hole* blackhole* hole holes mystery mysteri* unknown "
            "galaxy* galaxies signal* wormhole* dark-matter dark-energy nebula* supernova* "
            "civilization* life-out ufo* extraterrest* misterio* galaxia* agujero*",
    "marina": "ocean* sea seas deep abyss* underwater whale* shark* octopus* squid* jellyfish* fish "
              "coral* trench* volcano* volcanic lava earthquake* tsunami* planet-earth wave* "
              "oceano* mar abism* volcan* ballena* tiburon* pulpo*",
    "lumen": "ai artificial-intelligence robot* computer* algorithm* machine* data code digital "
             "network* chip* future simulation* virtual consciousness conscious* mind* "
             "inteligencia-artificial computador* maquina* algoritmo* futuro",
}
# Escenario propio de cada personaje (igual que CASA en generar_video.py).
CASA = {"nova": "laboratorio", "orion": "estacion", "lyra": "marte", "kai": "observatorio",
        "zara": "agujero", "marina": "oceano", "lumen": "celula"}
LUGARES = {
    "laboratorio": "lab laboratory experiment* scientist* test* chemical* chemistry laboratorio* experiment*",
    "estacion": "station* iss astronaut* orbit* weightless* zero-gravity spacewalk* estacion* astronauta*",
    "marte": "mars martian* red-planet rover* marte marcian*",
    "agujero": "black-hole* blackhole* event-horizon singularit* wormhole* hole holes agujero*",
    "sistema": "solar-system sun planet* jupiter saturn venus mercury neptune uranus pluto asteroid* "
               "comet* orbit sistema-solar sol planeta* asteroide* cometa*",
    "oceano": "ocean* sea seas deep abyss* underwater whale* shark* octopus* squid* jellyfish* fish coral* "
              "trench* oceano* mar abism* ballena* tiburon* pulpo* medusa*",
    "celula": "cell cells dna gene* bacteria* virus* microscop* microb* molecul* protein* atom* "
              "celula* adn bacteria* virus* microscop* molecul*",
    "volcan": "volcano* volcanic lava magma erupt* earthquake* tectonic* core heat hot fire "
              "volcan* lava magma erupc* terremoto*",
    "luna": "moon moons lunar crater* apollo tide* tides luna lunar crater*",
    "observatorio": "telescope* star stars galaxy* galaxies sky night aurora* light-year* universe "
                    "nebula* constellation* telescopio* estrella* galaxia* cielo universo",
}
PANICO = ("die dies died dying death dead deadly kill* destroy* explod* explosion* collaps* crush* "
          "danger* threat* extinct* extinction* catastroph* disaster* toxic poison* burn* freez* "
          "radiation darkness crash* impact* swallow* vanish* lethal survive* doom* apocalyp* "
          "muer* mata* destru* explot* colaps* peligr* extinc* catastrof* desastre* toxic* "
          "venen* radiacion")
EUFORIA = ("discover* discovery breakthrough* amazing incredible beautiful wonder* miracle* "
           "create* glow* shine* bright* power* infinite* explore* "
           "found solved secret* billion* trillion* largest biggest fastest enormous huge massive giant* "
           "descubr* increible* hermos* maravill* milagro* vida brill* infinit* secreto*")
SELLOS = {"en": {"extinct": "EXTINCT", "explod": "BOOM", "explosion": "BOOM", "impossible": "IMPOSSIBLE",
                 "discover": "DISCOVERY", "breakthrough": "BREAKTHROUGH", "unknown": "UNKNOWN",
                 "danger": "DANGER", "lethal": "LETHAL", "classified": "CLASSIFIED"},
          "es": {"extin": "EXTINTO", "explot": "BOOM", "imposible": "IMPOSIBLE", "descubr": "DESCUBRIMIENTO",
                 "peligr": "PELIGRO", "letal": "LETAL", "desconocid": "DESCONOCIDO"}}
# Visual que ilustra cada escena: el primero de esta lista que aparezca en el texto
# (los más concretos van antes). Se coloca justo antes de la frase que lo nombra.
VISUALES = [
    ("vaso", "cup cups crushed crush* squash* shrink*"),
    ("presion", "pressure presses press* squeez*"),
    ("deriva", "flies-off fly-off drift* straight-line hurtl* fling* flung adrift"),
    ("apagon", "vanish* disappear* switched-off turn-off blink* gone vanishes"),
    ("supernova", "supernova* explod* explosion* collaps*"),
    ("agujero", "black-hole* blackhole* event-horizon wormhole*"),
    ("luz", "sunlight light-travel* light-takes photon* reach* speed-of-light"),
    ("reloj", "minute minutes second seconds countdown timer clock* hour hours"),
    ("atomo", "atom atoms atomic particle* electron* proton* quark* nucle*"),
    ("celula", "cell cells dna bacteri* virus* microb* gene*"),
    ("cerebro", "brain* neuron* mind memor* dream*"),
    ("galaxia", "galaxy galaxies milky-way universe cosmos"),
    ("luna", "moon moons lunar"),
    ("tierra", "earth planet planets world"),
    ("estrella", "star stars starlight"),
    ("sol", "sun solar"),
]

STOP = {"en": set("the a an and or but of to in on at for with is are was were be been it this that "
                  "they you we he she his her their your our not no".split()),
        "es": set("el la los las un una y o pero de del a al en con por para es son fue era ser lo "
                  "que se su sus tu tus no".split())}


def _plano(s: str) -> str:
    s = unicodedata.normalize("NFD", s.lower())
    return "".join(c for c in s if unicodedata.category(c) != "Mn")


def _lexico(lista: str) -> tuple[set, list, list]:
    """'heir inherit* family-fortune' -> (exactas, prefijos, frases)."""
    exactas, prefijos, frases = set(), [], []
    for item in lista.split():
        item = _plano(item)
        if "-" in item and not item.endswith("*"):
            frases.append(item.replace("-", " "))
        elif "-" in item:
            frases.append(item[:-1].replace("-", " "))
        elif item.endswith("*"):
            prefijos.append(item[:-1])
        else:
            exactas.add(item)
    return exactas, prefijos, frases


_LEX = {k: _lexico(v) for k, v in ARQUETIPOS.items()}
_VIS = [(k, _lexico(v)) for k, v in VISUALES]
_LUG = {k: _lexico(v) for k, v in LUGARES.items()}
_PAN, _EUF = _lexico(PANICO), _lexico(EUFORIA)


def _toks(texto: str) -> list[str]:
    # El nombre del canal no cuenta como tema ("Lab" no es un laboratorio).
    return re.findall(r"[a-zñ0-9']+", re.sub(r"behind the lab", " ", _plano(texto)))


def puntuar(texto: str, lex: tuple[set, list, list]) -> int:
    exactas, prefijos, frases = lex
    ts = _toks(texto)
    plano = " " + " ".join(ts) + " "
    n = sum(1 for t in ts if t in exactas or any(t.startswith(p) for p in prefijos))
    return n + sum(plano.count(" " + f) for f in frases)


# ---------------------------------------------------------------- cifras

CIFRA = re.compile(r"(-?)\$\s?(\d[\d,.]*)\s*(k|m|b|bn|million|millions|billion|billions|thousand|"
                   r"millones|millón|millon|mil millones|mil)?\b", re.I)


def cifras(texto: str) -> list[float]:
    out = []
    for m in CIFRA.finditer(texto):
        num = m.group(2).rstrip(".,")
        if re.fullmatch(r"\d{1,3}([.,]\d{3})+", num):
            num = re.sub(r"[.,]", "", num)
        else:
            num = num.replace(",", ".")
        try:
            v = float(num)
        except ValueError:
            continue
        suf = (m.group(3) or "").lower()
        v *= {"k": 1e3, "thousand": 1e3, "mil": 1e3, "m": 1e6, "million": 1e6, "millions": 1e6,
              "millones": 1e6, "millón": 1e6, "millon": 1e6, "b": 1e9, "bn": 1e9, "billion": 1e9,
              "billions": 1e9, "mil millones": 1e9}.get(suf, 1)
        out.append(-v if m.group(1) else v)
    return out


def dinero(v: float) -> str:
    """Cifra en la sintaxis del guion: '$5,000,000', '-$150,000'."""
    v = round(v, -3) if abs(v) >= 10_000 else round(v)
    return ("-" if v < 0 else "") + f"${abs(v):,.0f}"


def corta(v: float) -> str:
    """'$5M', '$250K' para la miniatura."""
    a = abs(v)
    for lim, suf in ((1e9, "B"), (1e6, "M"), (1e3, "K")):
        if a >= lim:
            x = a / lim
            return ("-" if v < 0 else "") + "$" + (f"{x:.1f}".rstrip("0").rstrip(".")) + suf
    return dinero(v)


# ---------------------------------------------------------------- texto

@dataclass
class Guion:
    cabecera: dict
    frases: list[str]
    idioma: str


@dataclass
class EscenaPlan:
    frases: list[str]
    personajes: list[str] = field(default_factory=list)
    mood: str = "normal"
    lugar: str = "laboratorio"
    estados: dict = field(default_factory=dict)  # personaje -> estado
    sello: str | None = None
    editoriales: dict = field(default_factory=dict)  # índice de frase -> "* TEXTO"
    visual: tuple | None = None  # (índice de frase antes de la que aparece, tipo)

    @property
    def texto(self) -> str:
        return " ".join(self.frases)


def detectar_idioma(texto: str) -> str:
    ts = _toks(texto)
    en = sum(t in STOP["en"] for t in ts)
    es = sum(t in STOP["es"] for t in ts) + 2 * sum(bool(re.search("[ñáéíóú¿¡]", t)) for t in texto.split())
    return "es" if es > en else "en"


def leer_txt(contenido: str) -> Guion:
    contenido = contenido.replace("\r\n", "\n").lstrip("﻿")
    cabecera: dict = {}
    lineas = contenido.split("\n")
    while lineas:
        m = re.match(r"^\s*([A-Za-zíú]+)\s*:\s*(.+?)\s*$", lineas[0])
        if not lineas[0].strip() and cabecera:
            lineas.pop(0)
            continue
        if not m or _plano(m.group(1)) not in {_plano(k) for k in CLAVES_CABECERA}:
            break
        clave = next(v for k, v in CLAVES_CABECERA.items() if _plano(k) == _plano(m.group(1)))
        cabecera[clave] = m.group(2).strip().strip('"')
        lineas.pop(0)
    cuerpo = "\n".join(lineas)
    cuerpo = re.sub(r"^\s*#.*$", "", cuerpo, flags=re.M)  # títulos markdown fuera
    texto = re.sub(r"\s+", " ", cuerpo).strip()
    if not texto:
        raise SystemExit("El guion está vacío.")
    # Frases: corte tras . ! ? … (con comillas de cierre) cuando sigue mayúscula, comilla o signo de apertura.
    frases = re.split(r"(?:(?<=[.!?…])|(?<=[.!?…][\"”»)']))\s+(?=[\"“«¿¡(A-ZÁÉÍÓÚÑ0-9$])", texto)
    frases = [f.strip() for f in frases if f.strip()]
    idioma = str(cabecera.get("idioma") or detectar_idioma(texto)).lower()[:2]
    return Guion(cabecera, frases, "es" if idioma == "es" else "en")


def agrupar_frases(frases: list[str], minimo: int = 10, maximo: int = 28) -> list[list[str]]:
    """Escenas de 10 a 28 palabras; una frase larga va sola. Se corta antes cuando la
    frase siguiente cambia de emoción (de euforia a pánico o al revés)."""
    escenas, actual = [], []
    for f in frases:
        n_act = sum(len(x.split()) for x in actual)
        n = len(f.split())
        cambio = actual and _mood(" ".join(actual)) != _mood(f) and "normal" not in (_mood(" ".join(actual)), _mood(f))
        if actual and (n_act + n > maximo or (n_act >= minimo and cambio)):
            escenas.append(actual)
            actual = []
        actual.append(f)
        if sum(len(x.split()) for x in actual) >= maximo:
            escenas.append(actual)
            actual = []
    if actual:
        if escenas and sum(len(x.split()) for x in actual) < 6 and \
                sum(len(x.split()) for x in escenas[-1]) + len(" ".join(actual).split()) <= maximo + 6:
            escenas[-1] += actual
        else:
            escenas.append(actual)
    return escenas


def _mood(texto: str) -> str:
    p, e = puntuar(texto, _PAN), puntuar(texto, _EUF)
    if p > e and p >= 1:
        return "panico"
    if e > p and e >= 1:
        return "euforia"
    return "normal"


# ---------------------------------------------------------------- dirección

def dirigir(g: Guion) -> list[EscenaPlan]:
    # Escenas cortas (4 a 10 palabras, MIKE 22-dic: más cortas y dinámicas): una idea por escena.
    planes = [EscenaPlan(fs) for fs in agrupar_frases(g.frases, 4, 10)]
    # Viaje al fondo del mar: dos o más profundidades en metros y tema de océano.
    texto_todo = " ".join(g.frases)
    hondo = re.findall(r"(\d[\d,]*)\s*(?:meters|metres|metros)\b", texto_todo, re.I)
    viaje = len(hondo) >= 2 and puntuar(texto_todo, _lexico(ARQUETIPOS["marina"] + " dove dive diving deepest")) > 0
    total = {k: puntuar(" ".join(g.frases), lex) for k, lex in _LEX.items()}
    orden = sorted(total, key=lambda k: -total[k])
    protagonista = orden[0] if total[orden[0]] > 0 else "nova"
    # El secundario da contraste: si el tema no sugiere otro, entra Zara (el misterio)
    # o, si la protagonista es ella, Kai (la explicación).
    mujeres = ["nova", "lyra", "zara", "marina", "lumen"]
    secundario = next((k for k in orden[1:] if total[k] > 0 and k in mujeres), None) or \
        ("lyra" if protagonista == "zara" else "zara")

    lugares_previos: list[str] = []
    sellos_usados, ultimo_sello = 0, -9
    for n, e in enumerate(planes):
        texto = e.texto
        e.mood = _mood(texto)
        e.profundidad = None
        if viaje:
            m = re.search(r"(\d[\d,]*)\s*(?:meters|metres|metros)\b", texto, re.I)
            e.profundidad = m.group(1) if m else None
        puntos = {k: puntuar(texto, lex) for k, lex in _LEX.items()}
        # La protagonista entra con una mención; los demás necesitan dos.
        nombrados = [k for k in sorted(puntos, key=lambda k: -puntos[k])
                     if puntos[k] >= (1 if k == protagonista else 2)][:2]
        if not nombrados or nombrados == [protagonista]:
            # Ritmo de presentadoras: sola, a dúo, y le cede la escena a la secundaria.
            nombrados = [[protagonista], [protagonista, secundario], [secundario]][n % 3]
        e.personajes = ["marina"] if viaje else nombrados
        if n == 0 and protagonista not in e.personajes and not viaje:
            e.personajes = [protagonista] + e.personajes[:1]
        # Escena de cierre (suscripción): las dos presentadoras juntas.
        if n == len(planes) - 1 and len(planes) > 2 and re.search(r"behind the lab|subscri|suscr", _plano(texto)):
            e.personajes = list(dict.fromkeys([protagonista, secundario]))
            e.mood = "normal"
        for p in e.personajes:
            # LUMEN es una IA: no entra en pánico, analiza.
            e.estados[p] = "normal" if p == "lumen" and e.mood == "panico" else e.mood

        # Escenario: el que pide el texto; si no, la casa del personaje sin repetir tres veces.
        lp = {k: puntuar(texto, lex) for k, lex in _LUG.items()}
        mejor = max(lp, key=lp.get)
        if lp[mejor] > 0 and not (lugares_previos[-2:] == [mejor, mejor]):
            e.lugar = mejor
        else:
            opciones = [CASA[e.personajes[0]], "observatorio", "sistema", "laboratorio", "estacion"]
            e.lugar = next(o for o in opciones if lugares_previos[-2:].count(o) < 2 and
                           (not lugares_previos or o != lugares_previos[-1]))
        lugares_previos.append(e.lugar)

        # Sello: giros fuertes, como mucho 2 por video y separados.
        if sellos_usados < 2 and n - ultimo_sello >= 4 and n:
            for raiz, palabra in SELLOS[g.idioma].items():
                if any(t.startswith(raiz) for t in _toks(texto)):
                    e.sello = palabra
                    sellos_usados += 1
                    ultimo_sello = n
                    break

        if viaje:
            e.lugar = "oceano"
            # Reacciones exageradas como en la referencia: asombro al empezar, susto al final.
            if n == 0:
                e.estados = {"marina": "euforia"}
            e.visual = None
            for tipo in ("vaso", "presion"):
                lex = dict(_VIS)[tipo]
                i = next((i for i, f in enumerate(e.frases) if puntuar(f, lex)), None)
                if i is not None:
                    e.visual = (0, tipo)
                    e.estados = {"marina": "panico"}
                    break
            continue
        # Visual: lo más concreto que nombra la escena; si no nombra nada, el anterior sigue
        # en otra forma (la Tierra, una estrella...) para que nunca quede vacío arriba.
        for tipo, lex in _VIS:
            i = next((i for i, f in enumerate(e.frases) if puntuar(f, lex)), None)
            if i is not None:
                # Escenas cortas: el visual entra con la escena, así arriba nunca queda vacío.
                e.visual = (0, tipo)
                break
        if not e.visual:
            previo = next((x.visual[1] for x in reversed(planes[:n]) if x.visual), None)
            e.visual = (0, {"apagon": "deriva", "sol": "tierra", "luz": "tierra", "reloj": "tierra"}.get(previo, previo or "galaxia"))

        # Gráficos editoriales: frases cortas entre comillas y el nombre del canal al final.
        for i, f in enumerate(e.frases):
            m = re.search(r"[\"“«]([^\"”»]{3,40})[\"”»]", f)
            if m and len(m.group(1).split()) <= 5:
                e.editoriales[i] = f'* "{m.group(1).strip().upper()}"'
            elif re.search(r"behind the lab", f, re.I):
                e.editoriales[i] = "* BEHIND THE LAB"
    return planes


def escribir_md(g: Guion, planes: list[EscenaPlan], audio: str) -> str:
    titulo = g.cabecera.get("titulo") or ""
    out = ["---", f"titulo: {titulo!r}" if titulo else 'titulo: ""', f'audio: "{audio}"',
           f"idioma: {g.idioma}", "formato: vertical", "---", "",
           "<!--",
           "Escenas generadas por scripts/director.py a partir del .txt. Puedes editarlas y",
           "volver a subir este archivo: el video se renderiza otra vez con tus cambios.",
           "Personajes: nova, orion, lyra, kai, zara, marina, lumen.",
           "Escenarios: laboratorio, estacion, marte, agujero, sistema, oceano, celula, volcan, luna, observatorio.",
           "Visuales (línea '> tipo' antes de la frase): " + ", ".join(k for k, _ in VISUALES) + ".",
           "-->", ""]
    for e in planes:
        cab = "## " + " + ".join(f"{p}: {e.estados[p]}" for p in e.personajes) + f" [{e.lugar}]"
        if e.sello:
            cab += f" ! {e.sello}"
        out.append(cab)
        for i, f in enumerate(e.frases):
            if i == 0 and getattr(e, "profundidad", None):
                out.append(f"> profundidad: {e.profundidad} m")
            if e.visual and e.visual[0] == i:
                out.append(f"> {e.visual[1]}")
            if i in e.editoriales:
                out.append(e.editoriales[i])
            out.append(f)
        out.append("")
    return "\n".join(out)


def resumen(g: Guion, moods: list[str]) -> dict:
    """Datos para títulos, descripción y miniatura. moods: euforia / panico / normal por escena."""
    texto = " ".join(g.frases)
    total = {k: puntuar(texto, lex) for k, lex in _LEX.items()}
    orden = sorted(total, key=lambda k: -total[k])
    return {"arquetipos": ([k for k in orden if total[k] > 0][:2] or ["nova"]) + (["zara"] if total[orden[1]] == 0 and orden[0] != "zara" else []),
            "mood": "panico" if moods.count("panico") >= max(2, moods.count("euforia")) else
                    ("euforia" if moods.count("euforia") > moods.count("normal") else "normal"),
            "cifras": cifras(texto)}
