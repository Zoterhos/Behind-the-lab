#!/usr/bin/env python3
"""Genera un video para redes a partir de un guion (videos/*.md), la locución
y los personajes de personajes/elenco-*.html.

Cortes cada 2-3 segundos siguiendo la voz, movimientos de cámara, transiciones,
texto grande palabra por palabra, sellos, efectos de sonido y música opcional.

Uso:
    python scripts/generar_video.py videos/video-01.md [--salida salida/]
        [--desde S --hasta S]   # renderizar solo un tramo (pruebas)
        [--palabras tiempos.json]  # tiempos de cada palabra ya calculados
"""
from __future__ import annotations

import argparse
import base64
import json
import os
import re
import subprocess
import sys
import unicodedata
import wave
from dataclasses import dataclass, field
from pathlib import Path

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parent))
import subtitulos as st  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent
FPS = 30
FORMATOS = {"vertical": (1080, 1920), "horizontal": (1920, 1080)}

# Nombres que se pueden escribir en el guion -> id del personaje en el HTML.
PERSONAJES = {
    "nova": "0", "dra nova": "0", "doctora": "0",
    "orion": "1", "capitan orion": "1", "astronauta": "1",
    "lyra": "2", "piloto": "2",
    "kai": "3", "dr kai": "3", "fisico": "3",
    "zara": "4", "alien": "4",
    "marina": "5", "buzo": "5",
    "lumen": "6", "ia": "6",
}
TODOS = ["0", "1", "2", "3", "4", "5", "6"]
LUGARES = ["laboratorio", "estacion", "marte", "agujero", "sistema", "oceano", "celula",
           "volcan", "luna", "observatorio"]
# Escenarios 3D hechos por código (scripts/mundo3d.js), con los personajes 2D encima.
LUGARES_3D = ["planeta_para", "planeta_oceanos", "planeta_dia", "planeta_gira", "planeta_luna", "planeta_tambalea",
              "planeta_frena", "superficie", "superficie_vuela", "superficie_vacia", "superficie_calor",
              "superficie_hielo", "superficie_noche", "playa", "playa_quieta",
              "planeta_deshielo", "planeta_nucleo", "planeta_expande", "planeta_aire", "planeta_ecuador",
              "planeta_florida", "superficie_flota",
              "superficie_cae", "superficie_tiembla", "superficie_torre", "superficie_inundada", "playa_sube",
              "planeta_anillos", "planeta_anillos_sombra", "planeta_asteroide", "planeta_impacto", "planeta_crater",
              "planeta_ceniza", "planeta_rompe", "superficie_meteoro", "superficie_fuego", "superficie_bolidos",
              "superficie_ceniza", "superficie_anillos", "superficie_anillos_noche", "superficie_linea",
              "superficie_everest", "superficie_dino", "playa_tsunami",
              "planeta_doble", "planeta_grande", "planeta_cohete", "planeta_sol", "planeta_colapso",
              "planeta_luz", "planeta_luna_oscura", "planeta_succion", "planeta_balanza", "planeta_orbita",
              "planeta_congela", "superficie_cohete", "superficie_montana", "superficie_montana_alta", "superficie_montana_baja", "superficie_pesada", "superficie_apagon",
              "superficie_congelada", "superficie_hoyo", "playa_congela", "fondo_marino",
              "planeta_tunel", "planeta_tunel_centro", "planeta_tunel_sale", "planeta_tunel_vaiven", "planeta_tunel_total", "planeta_rasguno", "superficie_pozo", "tunel_roca", "tunel_rapido", "tunel_lava", "tunel_centro", "tunel_cero", "tunel_veloz", "tunel_frena", "tunel_salida", "planeta_dos_lunas", "planeta_marea", "planeta_estira", "planeta_lunas_alejan", "planeta_lunas_choque", "planeta_hermana", "planeta_hermana_choque", "planeta_cicatriz", "superficie_dos_lunas", "superficie_lunas_brillo", "superficie_eclipse",
              "venus", "venus_aplasta", "venus_horno", "venus_presion", "venus_acido", "venus_sonda", "venus_sube", "venus_nubes", "venus_ciudad", "marte3d", "marte3d_polvo", "marte3d_frio", "marte3d_ojos", "marte3d_rover", "marte3d_cueva",
              "sahara", "sahara_sol", "sahara_termo", "sahara_huevo", "sahara_espejismo", "sahara_huesos", "sahara_noche", "sahara_luna", "sahara_agua", "antartida", "antartida_viento", "antartida_hielo", "antartida_cueva", "antartida_dentro", "antartida_noche", "antartida_desierto", "duelo_polos", "duelo_rescate",
              "planeta_volcan", "planeta_fulgor", "planeta_roza", "planeta_ruleta", "yellow_nube", "yellow_piedras", "yellow_techo", "yellow_ayuda", "yellow_bruma", "yellow_cosecha", "yellow_geiser", "florida_aurora", "florida_apagon", "florida_grifo", "florida_bano", "florida_luces", "duelo_fuego", "duelo_fuego_final",
              "fosa_grieta", "fosa_chorro", "fosa_pesas", "fosa_sube", "fosa_elefante", "fosa_implosion", "orb_grieta", "orb_moneda", "orb_fuga", "orb_cinta", "orb_estacion", "orb_reentrada", "orb_fuego", "orb_rompe", "orb_abierta", "orb_rescate", "duelo_fuga", "duelo_asiento",
              "tam_gigante", "tam_hormiga", "tam_crac", "tam_guisante", "tam_lanza", "tam_mil", "tam_hueso", "tam_lluvia", "tam_gota", "tam_atrapada", "tam_tropieza", "tam_golpe", "tam_salto", "tam_aterriza", "tam_pluma", "tam_noche", "tam_frio", "tam_mar", "tam_flota", "tam_manana", "tam_dedo",
              "era_rex", "era_mordida", "era_hielo", "era_pestanas", "era_corre", "era_escapa", "era_leon", "era_fuego", "era_retrocede", "era_nido", "era_idea", "era_tri", "era_mamut", "era_carne", "era_anochece", "era_ojos", "era_gente", "era_cachorro", "era_gana", "era_invierno", "era_playa", "era_luz", "duelo_eras",
              "pod_bala", "pod_horno", "pod_gana", "pod_truena", "pod_lluvia", "pod_burgers", "pod_hambre", "pod_escudo", "pod_imparable", "pod_parpado", "pod_cancha", "pod_muro", "pod_borra", "pod_ciega", "pod_luz", "pod_pasea", "pod_camion", "pod_una", "pod_baja", "pod_ojos", "pod_ve", "pod_susto", "duelo_poder"]
LUGARES += LUGARES_3D
SONIDO_LUGAR = {"pod_bala": ("estruendo", .02), "pod_horno": ("zas", .1), "pod_borra": ("zas", .3), "pod_ciega": ("golpe", .72), "pod_luz": ("zas", .05), "pod_gana": ("estruendo", .1), "pod_truena": ("ola", .05), "pod_lluvia": ("crujido", .1),
                "pod_camion": ("frenazo", .25), "pod_burgers": ("golpe", .4), "pod_una": ("pop", .4), "pod_baja": ("presion", .3), "pod_ojos": ("pop", 1.9), "pod_susto": ("golpe", .95), "pod_escudo": ("golpe", .4), "pod_imparable": ("estruendo", .05),
                "pod_cancha": ("zas", .4), "pod_muro": ("estruendo", .42), "era_rex": ("estruendo", .02), "era_mordida": ("crujido", 1.5), "era_hielo": ("zas", .1), "era_pestanas": ("crujido", .6),
                "era_corre": ("golpe", .2), "era_leon": ("zas", .9), "era_fuego": ("zas", .55), "era_nido": ("pop", 1.0), "era_idea": ("golpe", .5),
                "era_tri": ("estruendo", .1), "era_mamut": ("golpe", .3), "era_carne": ("crujido", 1.15), "era_cachorro": ("pop", .1), "era_gana": ("zas", 1.6),
                "era_invierno": ("zas", .1), "era_playa": ("ola", .1), "era_luz": ("estruendo", .9),
                "tam_gigante": ("estruendo", .02), "tam_crac": ("crujido", 1.18), "tam_guisante": ("pop", .3),
                "tam_mil": ("golpe", .3), "tam_hueso": ("golpe", 1.3), "tam_lluvia": ("ola", .1), "tam_gota": ("pop", .85),
                "tam_tropieza": ("crujido", 1.75), "tam_golpe": ("estruendo", 1.1), "tam_salto": ("zas", .6),
                "tam_aterriza": ("pop", .3), "tam_frio": ("crujido", .8), "tam_mar": ("ola", .1), "tam_flota": ("ola", .1),
                "planeta_para": ("frenazo", .9), "superficie_vuela": ("estruendo", .25),
                "planeta_oceanos": ("ola", .3), "planeta_luna": ("pop", .45), "playa": ("ola", .2),
                "playa_quieta": ("ola", .2), "playa_sube": ("ola", .2), "superficie_inundada": ("ola", .2),
                "superficie_cae": ("estruendo", .65), "superficie_tiembla": ("estruendo", .1),
                "planeta_expande": ("estruendo", .2), "planeta_nucleo": ("presion", .2),
                "planeta_impacto": ("estruendo", .3), "playa_tsunami": ("ola", .1), "superficie_fuego": ("estruendo", .4),
                "planeta_rompe": ("crujido", .5), "planeta_asteroide": ("zas", .2),
                "planeta_doble": ("presion", .5), "planeta_colapso": ("estruendo", 1.2), "superficie_cohete": ("estruendo", .2),
                "superficie_montana": ("crujido", .5), "playa_congela": ("crujido", .5), "planeta_cohete": ("zas", .1),
                "planeta_dos_lunas": ("pop", .9), "planeta_lunas_choque": ("estruendo", 2.0), "planeta_hermana_choque": ("estruendo", .5),
                "tunel_rapido": ("zas", .9), "tunel_veloz": ("zas", .1), "planeta_tunel": ("zas", .8), "planeta_marea": ("ola", .2), "superficie_inundada": ("ola", .1),
                "planeta_estira": ("crujido", .3),
                "venus": ("estruendo", .05), "venus_aplasta": ("presion", .1), "venus_horno": ("crujido", 1.4), "venus_presion": ("crujido", 1.35),
                "venus_acido": ("ola", .1), "venus_sonda": ("frenazo", 1.6), "venus_sube": ("zas", .1), "marte3d_polvo": ("estruendo", .2), "marte3d_frio": ("crujido", .3),
                "antartida_viento": ("estruendo", .1), "antartida_hielo": ("estruendo", .1), "antartida_cueva": ("crujido", .2),
                "sahara_espejismo": ("pop", 1.1), "sahara_agua": ("ola", 1.2), "sahara_termo": ("pop", 1.3), "duelo_rescate": ("zas", .1),
                "planeta_volcan": ("estruendo", .02), "yellow_nube": ("estruendo", .1), "yellow_piedras": ("estruendo", .2), "yellow_techo": ("crujido", .7), "yellow_ayuda": ("frenazo", 1.9),
                "planeta_fulgor": ("estruendo", .9), "planeta_roza": ("zas", .8), "planeta_ruleta": ("estruendo", .9), "florida_apagon": ("estruendo", .3), "florida_grifo": ("pop", 1.1), "florida_bano": ("pop", .3),
                "fosa_grieta": ("crujido", .02), "orb_grieta": ("zas", .1), "orb_moneda": ("pop", .4), "fosa_chorro": ("ola", .02), "orb_fuga": ("zas", .1), "orb_cinta": ("golpe", .3), "orb_estacion": ("pop", .2),
                "fosa_pesas": ("golpe", 1.0), "fosa_sube": ("ola", .02), "orb_reentrada": ("estruendo", .05), "orb_fuego": ("estruendo", .1), "orb_rompe": ("estruendo", 1.55), "orb_rescate": ("zas", .4),
                "fosa_elefante": ("golpe", .55), "fosa_implosion": ("estruendo", .45)}
# Escenario propio de cada personaje, para sus primeros planos.
CASA = {"0": "laboratorio", "1": "estacion", "2": "marte", "3": "observatorio",
        "4": "agujero", "5": "oceano", "6": "celula"}
# Lo que hace un personaje en la escena. Sin indicarlo, se elige según la emoción.
ACCIONES = {"camina": "camina", "salta": "salta", "celebra": "salta", "tira": "tira",
            "llora": "llora", "suda": "suda", "abatido": "abatido", "tiembla": "tiembla",
            "vuela": "vuela", "agarra": "agarra", "flota": "flota", "cae": "cae",
            "nada": "nada", "patina": "patina", "carga": "carga", "desmaya": "desmaya",
            "late": "late", "aplasta": "aplasta", "hierve": "hierve", "asoma": "asoma", "brota": "brota", "hunde": "hunde", "congela": "congela"}
AUTO = {"win": ["salta", "tira", "camina"], "crash": ["tiembla", "llora", "suda", "abatido"],
        "neutral": ["camina", None]}
OBJETOS = ["movil", "tarjeta", "billetes"]
# Behind The Lab: visuales que ilustran lo que dice la voz. Ocupan la parte de arriba del
# plano desde la palabra en que aparecen hasta el final de la escena (o el siguiente visual).
VISUALES = ["sol", "apagon", "tierra", "deriva", "luz", "reloj", "estrella", "supernova",
            "agujero", "atomo", "celula", "luna", "galaxia", "cerebro"]
# Viaje continuo (como la referencia de MIKE): "> profundidad: 200 m" marca una parada
# de un descenso al fondo del mar; la cámara baja sin cortes de una a otra.
VISUALES += ["presion", "vaso"]
OBJETOS += VISUALES + ["profundidad", "globo"]
# Una sola toma por escena con un movimiento de cámara lento, y fundidos entre escenas.
CAMARA_CONTINUA = True
TRANSICIONES_ALIAS = {"persiana": "persiana", "whip": "whip", "barrido": "whip", "iris": "iris", "foco": "iris",
                      "parallax": "parallax", "empuje": "parallax", "sombra": "sombra", "flash": "flash",
                      "destello": "flash", "fundido": "fundido", "zoom": "zoom", "corte": "corte"}
UNIDADES = {"years", "year", "months", "month", "days", "times", "percent", "x", "años", "meses",
            "dias", "veces", "por", "million", "millones", "billion", "trillion", "light-years", "light",
            "kilometers", "km", "miles", "meters", "feet", "degrees", "seconds", "minutes", "hours",
            "planets", "stars", "species", "cells", "atoms", "kilometros", "metros", "grados", "segundos"}
ESTADOS = {
    "normal": "neutral", "pose": "neutral",
    "euforia": "win", "ganancia": "win",
    "panico": "crash", "pánico": "crash", "quiebra": "crash",
}
# Palabras que se resaltan en el texto en pantalla.
CLAVE = set("""universo estrella estrellas planeta planetas luz tiempo agujero gravedad atomo atomos
celula celulas cerebro adn vida oceano volcan luna sol marte galaxia energia infinito misterio""".split())
CLAVE_EN = set("""universe star stars planet planets light time hole gravity atom atoms cell cells brain
dna life ocean volcano moon sun mars galaxy galaxies energy infinite mystery billion billions million
millions trillion years speed space alien aliens quantum black dark matter""".split())
# Palabras que, dichas en un plano, ponen la cámara sobre ese personaje.
ALUDE_EN = {"nova": "0", "doctor": "0", "orion": "1", "astronaut": "1", "lyra": "2", "pilot": "2",
            "kai": "3", "physicist": "3", "zara": "4", "alien": "4", "marina": "5", "diver": "5",
            "lumen": "6", "machine": "6"}
ALUDE = {"nova": "0", "doctora": "0", "orion": "1", "astronaut": "1", "lyra": "2", "pilot": "2",
         "kai": "3", "fisic": "3", "zara": "4", "alien": "4", "marina": "5", "buz": "5", "lumen": "6"}
# Textos fijos del dibujo según el idioma del video.
TEXTOS = {"es": {"banco": "ALERTA", "saldo": "DATO", "rechazada": "ERROR", "embargo": "PELIGRO"},
          "en": {"banco": "ALERT", "saldo": "DATA", "rechazada": "ERROR", "embargo": "DANGER"}}
COLOR_CLAVE = {"win": "#38E1FF", "crash": "#ff6b6b", "neutral": "#7fdcff"}


@dataclass
class Escena:
    personajes: list[tuple]  # (id en el HTML, estado, saldo: (desde | None, hasta) | None)
    texto: str
    inicio: float | None = None  # segundos, si el guion lo fija con "@ mm:ss"
    sello: str | None = None     # texto grande al empezar la escena ("! QUIEBRA")
    lugar: str | None = None     # escenario de la escena ("[mansion]")
    objetos: list[dict] = field(default_factory=list)  # "> movil: ..." dentro del texto
    transicion: str | None = None  # "~ persiana" en la cabecera: transición de entrada
    destacados: list[dict] = field(default_factory=list)  # "* TEXTO" dentro del texto
    camara: str | None = None  # "% rapida" / "% lenta" en la cabecera; sin ella, según el ánimo de la escena
    fin: float = 0.0
    palabras: list[dict] = field(default_factory=list)

    @property
    def mood(self) -> str:
        moods = [m for _, m, *_ in self.personajes]
        return max(set(moods), key=moods.count) if "crash" not in moods else "crash"


# ---------------------------------------------------------------- guion

def _sin_tildes(s: str) -> str:
    s = unicodedata.normalize("NFD", s.lower())
    return "".join(c for c in s if unicodedata.category(c) != "Mn")


def _normaliza(s: str) -> str:
    return re.sub(r"^(el|la|los)\s+", "", s.strip().lower())


def _estado(texto: str) -> tuple[str | None, str | None]:
    """'panico llora' -> ('crash', 'llora'). Cualquiera de los dos puede faltar."""
    mood = accion = None
    for palabra in _normaliza(texto).split():
        if palabra in ESTADOS:
            mood = ESTADOS[palabra]
        elif palabra in ACCIONES:
            accion = ACCIONES[palabra]
        elif palabra != "billetes":
            sys.exit(f"No entiendo '{palabra}' en el guion. Estados: {', '.join(sorted(ESTADOS))}. "
                     f"Acciones: {', '.join(sorted(ACCIONES))}")
    return mood, accion


def _cifra(m: re.Match) -> float:
    numero = re.sub(r"[.,](?=\d{3}\b)", "", m.group(2)).replace(",", ".")
    valor = float(numero) * {"m": 1e6, "k": 1e3}.get((m.group(3) or "").lower(), 1)
    return -valor if m.group(1) else valor


def _saldo(texto: str) -> tuple[str, tuple[float | None, float] | None]:
    """Saca '$5.000.000', '-$250,000', '$5M' o '$5M > $3.8M' (de una cifra a otra)."""
    cifra = r"(-?)\$\s*(\d[\d.,]*\d|\d)\s*([mk](?![a-z]))?"
    m = re.search(cifra + r"(?:\s*>\s*" + cifra + ")?", texto, re.I)
    if not m:
        return texto, None
    if m.group(5):
        hasta = _cifra(re.match(cifra, texto[m.start(4):], re.I))
        par = (_cifra(m), hasta)
    else:
        par = (None, _cifra(m))
    return texto[:m.start()] + texto[m.end():], par


def _leer_personajes(cabecera: str) -> list[tuple]:
    """'heredero + nuevo rico · euforia $5.000.000' o
    'heredero: euforia $400.000 + estratega: normal'."""
    partes = re.split(r"[·|]", cabecera, maxsplit=1)
    resto, saldo_comun = _saldo(partes[1]) if len(partes) > 1 else ("", None)
    comun, accion_comun = _estado(resto)
    comun = comun or "neutral"
    resultado = []
    for item in re.split(r"\+|\by\b", partes[0]):
        if not item.strip():
            continue
        item, saldo = _saldo(item)
        saldo = saldo if saldo is not None else saldo_comun
        nombre, _, estado = item.partition(":")
        nombre = _normaliza(nombre)
        mood, accion = _estado(estado)
        mood, accion = mood or comun, accion or accion_comun
        if nombre in ("todos", "elenco"):
            resultado += [(i, mood, saldo, accion) for i in TODOS]
            continue
        if nombre not in PERSONAJES:
            sys.exit(f"Personaje desconocido en el guion: '{nombre}'. "
                     f"Opciones: todos, {', '.join(sorted(PERSONAJES))}")
        resultado.append((PERSONAJES[nombre], mood, saldo, accion))
    return resultado or [(i, comun, saldo_comun, accion_comun) for i in TODOS]


def _a_segundos(marca: str) -> float:
    total = 0.0
    for p in marca.strip().split(":"):
        total = total * 60 + float(p)
    return total


def leer_guion(ruta: Path) -> tuple[dict, list[Escena]]:
    contenido = ruta.read_text(encoding="utf-8")
    meta: dict = {}
    m = re.match(r"^---\s*\n(.*?)\n---\s*\n", contenido, re.S)
    if m:
        meta = yaml.safe_load(m.group(1)) or {}
        contenido = contenido[m.end():]
    contenido = re.sub(r"<!--.*?-->", "", contenido, flags=re.S)  # las notas no son escenas

    escenas: list[Escena] = []
    for bloque in re.split(r"^##\s+", contenido, flags=re.M)[1:]:
        cabecera, _, cuerpo = bloque.partition("\n")
        lugar = None
        m_lugar = re.search(r"\[([^\]]+)\]", cabecera)
        if m_lugar:
            lugar = _sin_tildes(m_lugar.group(1).strip())
            cabecera = cabecera[:m_lugar.start()] + cabecera[m_lugar.end():]
            if lugar not in LUGARES:
                sys.exit(f"Escenario desconocido: '{lugar}'. Opciones: {', '.join(LUGARES)}")
        transicion = None
        m_tr = re.search(r"~\s*([a-zñ]+)", _sin_tildes(cabecera))
        if m_tr:
            transicion = TRANSICIONES_ALIAS.get(m_tr.group(1))
            if not transicion:
                sys.exit(f"Transición desconocida: '{m_tr.group(1)}'. Opciones: {', '.join(TRANSICIONES_ALIAS)}")
            cabecera = re.sub(r"~\s*\S+", "", cabecera)
        camara = None
        m_cam = re.search(r"%\s*(lenta|rapida)\b", _sin_tildes(cabecera))
        if m_cam:
            camara = m_cam.group(1)
            cabecera = re.sub(r"%\s*(lenta|r[aá]pida)\b", "", cabecera, flags=re.I)
        sello = None
        if "!" in cabecera:
            cabecera, sello = cabecera.split("!", 1)
            sello = sello.strip().upper() or None
        inicio = None
        if "@" in cabecera:
            cabecera, marca = cabecera.rsplit("@", 1)
            inicio = _a_segundos(marca)
        # Líneas "> movil: TEXTO $cifra" dentro del texto: objetos que aparecen en ese punto.
        texto, objetos, palabras_antes = [], [], 0
        destacados = []
        for linea in cuerpo.splitlines():
            m_dest = re.match(r"\s*\*\s*(.+)$", linea)
            if m_dest:
                destacados.append({"texto": m_dest.group(1).strip().upper(), "pos": palabras_antes})
                continue
            m_obj = re.match(r"\s*>\s*([^:\s]+)\s*:?\s*(.*)$", linea)
            if not m_obj:
                texto.append(linea)
                palabras_antes += len(_tokens(linea))
                continue
            tipo = _sin_tildes(m_obj.group(1))
            if tipo not in OBJETOS:
                sys.exit(f"Objeto desconocido: '{tipo}'. Opciones: {', '.join(OBJETOS)}")
            titulo, cifras = _saldo(m_obj.group(2))
            objetos.append({"tipo": tipo, "titulo": titulo.strip().upper() or None,
                            "desde": cifras[0] if cifras else None,
                            "valor": cifras[1] if cifras else None, "pos": palabras_antes})
        escenas.append(Escena(_leer_personajes(cabecera), "\n".join(texto).strip(), inicio, sello, lugar,
                              objetos, transicion, destacados, camara))
    if not escenas:
        escenas.append(Escena([(i, "neutral", None, None) for i in TODOS], "", 0.0))
    return meta, escenas


# ---------------------------------------------------------------- voz y tiempos

def duracion_audio(audio: Path) -> float:
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                          "-of", "default=nw=1:nk=1", str(audio)],
                         check=True, capture_output=True, text=True).stdout
    return float(out.strip())


def transcribir(audio: Path, idioma: str = "es") -> list[dict] | None:
    """Palabras de la locución con su inicio y fin, transcritas con Whisper."""
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        print("faster-whisper no está instalado: los tiempos serán aproximados.")
        return None
    print("Transcribiendo el audio…")
    modelo = WhisperModel("small", device="cpu", compute_type="int8")
    segmentos, _ = modelo.transcribe(str(audio), language=idioma, vad_filter=True, word_timestamps=True)
    return [{"w": w.word.strip(), "inicio": w.start, "fin": w.end}
            for seg in segmentos for w in (seg.words or []) if w.word.strip()]


def palabras_aproximadas(escenas: list[Escena], duracion: float) -> list[dict]:
    """Sin transcripción: reparte las palabras del guion a lo largo del audio."""
    texto = " ".join(e.texto for e in escenas).split()
    paso = duracion / max(len(texto), 1)
    return [{"w": w, "inicio": i * paso, "fin": (i + 1) * paso - .05} for i, w in enumerate(texto)]


def _tokens(texto: str) -> list[str]:
    return re.findall(r"[a-z0-9ñ]+", _sin_tildes(texto))


def calcular_tiempos(escenas: list[Escena], duracion: float) -> None:
    """Escenas sin inicio fijado se reparten el hueco entre marcas según sus palabras."""
    escenas[0].inicio = escenas[0].inicio or 0.0
    pesos = [max(len(e.texto.split()), 5) for e in escenas]
    anclas = [i for i, e in enumerate(escenas) if e.inicio is not None] + [len(escenas)]
    for a, b in zip(anclas, anclas[1:]):
        t0 = escenas[a].inicio
        t1 = escenas[b].inicio if b < len(escenas) else duracion
        if t1 <= t0:
            sys.exit(f"Las marcas de tiempo del guion no van en orden (escena {b + 1}).")
        t = t0
        for i in range(a, b):
            escenas[i].inicio = t
            t += (t1 - t0) * pesos[i] / sum(pesos[a:b])
    for e, sig in zip(escenas, escenas[1:] + [None]):
        e.fin = sig.inicio if sig else duracion


# ---------------------------------------------------------------- montaje

def _momento(e: Escena, pos_tokens: int) -> float:
    """Segundo en que la voz llega a la palabra número pos_tokens (en piezas) de la escena."""
    cuenta = 0
    for p in e.palabras:
        if cuenta >= pos_tokens:
            return p["inicio"]
        cuenta += len(_tokens(p["w"])) or 1
    return e.palabras[-1]["inicio"] if e.palabras else e.inicio


def _destacados(e: Escena) -> list[dict]:
    """Cifras, cantidades con unidad y conceptos en MAYÚSCULAS del guion, más los
    marcados con '* TEXTO', para mostrarlos como gráfico editorial."""
    out = [{"texto": d["texto"], "inicio": _momento(e, d["pos"])} for d in e.destacados]
    ws = e.palabras
    k = 0
    while k < len(ws):
        w = re.sub(r"[.,;:!?…]+$", "", ws[k]["w"])
        sig = re.sub(r"[.,;:!?…]+$", "", ws[k + 1]["w"]).lower() if k + 1 < len(ws) else ""
        if re.match(r"^-?\$\d", w):
            texto = w + (" " + sig.upper() if sig in ("million", "billion", "trillion", "millones") else "")
            out.append({"texto": texto, "inicio": ws[k]["inicio"]})
        elif re.match(r"^\d[\d,.]*%?$", w) and sig in UNIDADES:
            out.append({"texto": f"{w} {sig.upper()}", "inicio": ws[k]["inicio"]})
        elif len(w) > 1 and w.isupper() and re.search("[A-Z]", w):
            grupo = [w]
            while k + 1 < len(ws) and re.sub(r"[.,;:!?…]+$", "", ws[k + 1]["w"]).isupper():
                k += 1
                grupo.append(re.sub(r"[.,;:!?…]+$", "", ws[k]["w"]))
            out.append({"texto": " ".join(grupo), "inicio": ws[k - len(grupo) + 1]["inicio"]})
        k += 1
    for d in out:
        d["fin"] = min(d["inicio"] + 1.9, e.fin)
        d["color"] = "#F87171" if e.mood == "crash" or d["texto"].startswith("-") else None
    return out


SONIDO_TRANSICIONES = False
ORDEN_RESERVA = ["sombra", "parallax", "persiana", "whip", "iris", "flash"]


def dirigir_transiciones(planos: list[dict], escenas: list[Escena], objetos: list[dict], sonidos: list) -> None:
    """Elige la transición de cada corte según lo que pasa en la historia, sin repetir
    nunca la misma dos veces seguidas."""
    anterior = None
    intra = ["sombra", "parallax", "whip", "persiana"]
    for n, pl in enumerate(planos[1:], 1):
        prev = planos[n - 1]
        e, ep = escenas[pl["escena"]], escenas[prev["escena"]]
        if CAMARA_CONTINUA:
            # Behind The Lab: fundido suave; "zoom a través" en los giros fuertes.
            # MIKE 22-dic: transiciones más enganchadoras y rápidas: zoom a través y barrido (whip),
            # alternando, sin repetir; el fundido queda para cuando se pide.
            tipo = e.transicion or ("zoom" if e.sello else ("whip" if anterior == "zoom" else "zoom"))
            if tipo == anterior and tipo != "corte":
                tipo = "whip" if tipo == "zoom" else "zoom"
            if tipo == "corte":  # corte seco, como los de la referencia
                pl["transicion"] = None
                anterior = tipo
                continue
            pl["transicion"] = {"tipo": tipo, "dur": min(.45 if tipo != "fundido" else .7, (pl["fin"] - pl["inicio"]) * .35),
                                "dir": 1 if n % 2 else -1, "foco": [.5, .45]}
            anterior = tipo
            continue
        if pl["primero"]:
            ids, ids_prev = {f["id"] for f in pl["personajes"]}, {f["id"] for f in prev["personajes"]}
            if e.transicion:
                tipo = e.transicion
            elif e.sello or (e.mood == "crash" and ep.mood == "crash"):
                tipo = "flash"            # giro dramático
            elif e.mood != ep.mood and "crash" in (e.mood, ep.mood):
                tipo = "whip"             # causa -> consecuencia
            elif ids != ids_prev:
                tipo = "persiana"         # cambio de perspectiva / revelación
            else:
                tipo = "parallax"         # misma historia, nuevo lugar
            dur = .7
        else:
            # Un objeto que se acaba de ver: la luz se cierra sobre él.
            if any(prev["inicio"] <= o["inicio"] < prev["fin"] for o in objetos):
                tipo = "iris"
            else:
                tipo = intra[n % len(intra)]
            dur = .45
        if tipo == anterior:
            tipo = next(t for t in ORDEN_RESERVA[n % 6:] + ORDEN_RESERVA if t != anterior)
        if tipo == "iris":
            dur = .8
        pl["transicion"] = {"tipo": tipo, "dur": min(dur, (pl["fin"] - pl["inicio"]) * .5),
                            "dir": 1 if n % 2 else -1, "foco": [.5, .36]}
        # Behind The Lab: sin efectos de sonido en las transiciones (MIKE, 21-dic: sonaban mal).
        if SONIDO_TRANSICIONES:
            sonidos.append({"whip": ("whoosh", pl["inicio"]), "sombra": ("whoosh", pl["inicio"]),
                            "persiana": ("whoosh", pl["inicio"]), "parallax": ("whoosh", pl["inicio"]),
                            "iris": ("brillo", pl["inicio"] + .3),
                            "flash": ("golpe" if e.mood == "crash" else "brillo", pl["inicio"] + .1)}[tipo])
        anterior = tipo


MOVIMIENTOS = ["acercar", "izquierda", "alejar", "derecha", "subir"]


def construir_montaje(escenas: list[Escena], palabras: list[dict], bloques: list, ancho: int, alto: int) -> dict:
    for p in palabras:
        for e in escenas:
            if e.inicio <= p["inicio"] < e.fin:
                e.palabras.append(p)
                break

    planos, sellos, subtitulos, sonidos, objetos, editoriales = [], [], [], [], [], []
    visuales: list[dict] = []
    globos: list[dict] = []
    paradas: list[dict] = []
    viaje = any(ob["tipo"] == "profundidad" for e in escenas for ob in e.objetos)
    saldos: dict[str, float] = {}  # último saldo mostrado de cada personaje
    n_plano = 0
    mood_anterior = None
    for e in escenas:
        # Cortes: en pausas de la frase a partir de 1.6 s, o a la fuerza a los 3 s.
        cortes = [e.inicio]
        for p, sig in zip(e.palabras, e.palabras[1:] if not CAMARA_CONTINUA else []):
            dur = sig["inicio"] - cortes[-1]
            if (dur >= 1.6 and re.search(r"[.,;:?!…]$", p["w"])) or dur >= 3.0:
                cortes.append(sig["inicio"] - 0.05)
        if e.fin - cortes[-1] < 0.9 and len(cortes) > 1:
            cortes.pop()
        cortes.append(e.fin)

        varios = len(e.personajes) > 1
        figuras = []
        for i, m, saldo, accion_fija in e.personajes:
            antes = saldos.get(i, 0.0)
            if saldo is not None:
                antes = saldo[0] if saldo[0] is not None else antes
                saldo = saldo[1]
                saldos[i] = saldo
            figuras.append({"id": i, "mood": m, "saldo": saldos.get(i), "fija": accion_fija,
                            "antes": antes if saldo is not None else saldos.get(i)})
            if saldo is not None and saldo != antes:
                sonidos.append(("caja" if saldo > antes else "golpe", e.inicio + .2))
        ids_anteriores = planos[-1]["_ids"] if planos else None
        tipos = (["grupo", "primer", "primer", "grupo", "medio", "medio"] if varios
                 else ["medio", "primer", "medio", "primer"])
        if CAMARA_CONTINUA:
            tipos = ["grupo" if varios else "medio"]
        ultimo_aludido = None
        for j, (ini, fin) in enumerate(zip(cortes, cortes[1:])):
            tipo = tipos[j % len(tipos)]
            foco = sum(1 for k in range(j) if tipos[k % len(tipos)] != "grupo") if varios else 0
            # Si la frase nombra a un personaje del grupo, el primer plano es suyo.
            dichas = [tok for p in e.palabras if ini <= p["inicio"] < fin for tok in _tokens(p["w"])]
            ids = [i for i, *_ in e.personajes]
            for tok in dichas:
                aludido = next((v for k, v in ALUDE.items() if tok.startswith(k)), None)
                if aludido in ids:
                    ultimo_aludido = aludido
                    break
            # Sin nombre en la frase, seguimos con el último personaje mencionado.
            if varios and tipo != "grupo" and ultimo_aludido in ids:
                foco = ids.index(ultimo_aludido)
            if not varios:  # alterna el escenario de la escena con el del personaje
                casa = CASA[e.personajes[0][0]]
                lugar = (e.lugar or casa) if j % 3 != 2 else casa
            elif tipo == "grupo":
                lugar = e.lugar or CASA[e.personajes[0][0]]
            else:  # primer plano de uno del grupo: en su propio escenario
                lugar = CASA[e.personajes[foco % len(e.personajes)][0]]
            planos.append({
                "lugar": lugar, "camara": e.camara, "escena_inicio": e.inicio,
                "inicio": ini, "fin": fin, "mood": e.mood,
                "personajes": [dict(f, accion=f["fija"] or AUTO[f["mood"]][(n_plano + k) % len(AUTO[f["mood"]])])
                               for k, f in enumerate(figuras)],
                "tipo": tipo, "foco": foco,
                "mov": MOVIMIENTOS[n_plano % len(MOVIMIENTOS)], "escena": escenas.index(e), "primero": j == 0,
                "entra": j == 0 and [f["id"] for f in figuras] != ids_anteriores,
                "arranque": .45 if e.sello else None,
                "dir": 1 if n_plano % 2 else -1, "semilla": n_plano * 17 + 3,
            })
            planos[-1]["_ids"] = [f["id"] for f in figuras]
            n_plano += 1
        for ob in e.objetos:
            if ob["tipo"] == "profundidad":
                cifra = re.sub(r"[^\d]", "", ob["titulo"] or "") or "0"
                t0 = _momento(e, ob["pos"])
                paradas.append({"inicio": t0, "valor": int(cifra)})
                sonidos.append(("sonar", t0 + .5))
        if e.lugar in SONIDO_LUGAR:
            nombre_s, dt = SONIDO_LUGAR[e.lugar]
            sonidos.append((nombre_s, e.inicio + dt))
        for _, _, _, acc in e.personajes:
            if acc == "vuela":
                sonidos.append(("zas", e.inicio + .3))
        for ob in e.objetos:
            if ob["tipo"] == "globo":
                ini = _momento(e, ob["pos"])
                globos.append({"inicio": ini, "fin": e.fin, "titulo": ob["titulo"], "escena": escenas.index(e)})
                sonidos.append(("pop", ini))
        vis = [ob for ob in e.objetos if ob["tipo"] in VISUALES]
        for k, ob in enumerate(vis):
            ini = max(_momento(e, ob["pos"]) - .25, e.inicio)
            fin = _momento(e, vis[k + 1]["pos"]) - .25 if k + 1 < len(vis) else e.fin
            visuales.append(dict(ob, inicio=ini, fin=fin, escena_fin=e.fin, escena=escenas.index(e)))
            sonidos.append({"apagon": ("golpe", ini + 1.6), "supernova": ("golpe", ini + .9),
                            "presion": ("presion", ini + .3), "vaso": ("crujido", ini + 1.0)}
                           .get(ob["tipo"], ("brillo", ini + .15)))
        for ob in e.objetos:
            if ob["tipo"] in VISUALES or ob["tipo"] in ("profundidad", "globo"):
                continue
            ini = _momento(e, ob["pos"])
            dur = 2.6 if ob["tipo"] == "billetes" else 2.0
            objetos.append(dict(ob, inicio=ini, fin=min(ini + dur, e.fin),
                                saldo=saldos.get(e.personajes[0][0]),
                                desde=ob["desde"] if ob["desde"] is not None else 0))
            sonidos.append({"movil": ("brillo", ini + .3), "tarjeta": ("golpe", ini + .5),
                            "billetes": ("caja", ini + .2)}[ob["tipo"]])
        if e.sello:
            sellos.append({"inicio": e.inicio + .1, "fin": min(e.inicio + 1.6, e.fin), "texto": e.sello,
                           "color": "#ef4444" if e.mood == "crash" else "#facc15"})
            sonidos.append(("golpe" if e.mood == "crash" else "caja", e.inicio + .1))
        mood_anterior = e.mood
        editoriales += _destacados(e)

    if viaje:
        # Una sola toma continua: sin transiciones entre escenas, la cámara sigue bajando.
        sonidos.insert(0, ("chapuzon", .25))
        for ed in editoriales[:]:
            if re.search(r"METERS|METRES|METROS", ed["texto"]):
                editoriales.remove(ed)  # la profundidad ya va en el indicador de abajo
    else:
        dirigir_transiciones(planos, escenas, objetos, sonidos)
    # Gráficos editoriales: no encima de un objeto o un sello, y con aire entre ellos.
    ocupado = [(o["inicio"], o["fin"]) for o in objetos] + [(x["inicio"], x["fin"]) for x in sellos]
    elegidos = []
    for ed in sorted(editoriales, key=lambda x: x["inicio"]):
        if any(a - .2 < ed["inicio"] < b + .2 for a, b in ocupado):
            continue
        if elegidos and ed["inicio"] - elegidos[-1]["inicio"] < 2.4:
            continue
        elegidos.append(ed)
        sonidos.append(("brillo", ed["inicio"]))
    editoriales = elegidos

    # Texto en pantalla: los mismos bloques del SRT, con la palabra que suena resaltada.
    for b in bloques:
        mood = next((e.mood for e in escenas if e.inicio <= b.palabras[0].inicio < e.fin), "neutral")
        lineas = []
        for ln in b.lineas:
            fila = []
            for i in ln:
                w = b.palabras[i]
                clave = COLOR_CLAVE[mood] if (_tokens(w.texto) and _tokens(w.texto)[0] in CLAVE) \
                    or re.search(r"\d", w.texto) else None
                fila.append({"w": w.texto, "inicio": w.inicio, "fin": w.fin, "clave": clave})
            lineas.append(fila)
        subtitulos.append({"inicio": b.inicio, "fin": b.fin, "lineas": lineas})

    return {"ancho": ancho, "alto": alto, "planos": planos, "sellos": sellos,
            "subtitulos": subtitulos, "sonidos": sonidos, "objetos": objetos,
            "editoriales": editoriales, "visuales": visuales, "globos": globos,
            "sub_y": .2 if any(pl["lugar"] in LUGARES_3D for pl in planos) else None,
            "viaje": {"tipo": "oceano", "paradas": paradas} if viaje else None}


# ---------------------------------------------------------------- imagen

def renderizar_imagen(html: Path, montaje: dict, desde: float, hasta: float, destino: Path,
                      cuadros: int | None = None, etiqueta: str = "") -> None:
    from playwright.sync_api import sync_playwright

    total = cuadros if cuadros is not None else int((hasta - desde) * FPS)
    ffmpeg = subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", str(FPS),
         "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", "veryfast",
         "-crf", "19", "-pix_fmt", "yuv420p", str(destino)],
        stdin=subprocess.PIPE)
    with sync_playwright() as p:
        navegador = p.chromium.launch(executable_path=os.environ.get("CHROME_PATH") or None)
        pagina = navegador.new_page(viewport={"width": 1280, "height": 900})
        pagina.add_init_script("window.requestAnimationFrame = () => 0;")
        pagina.goto(html.resolve().as_uri())
        pagina.evaluate("document.fonts.ready")
        for js in ("vendor/three.min.js", "mapa_tierra.js", "mundo3d.js", "personaje3d.js", "transiciones.js", "motor.js"):  # escenarios 2D en el HTML
            pagina.evaluate((Path(__file__).parent / js).read_text(encoding="utf-8"))
        pagina.evaluate("tl => __configurar(tl)", montaje)
        for cuadro in range(total):
            t = desde + cuadro / FPS  # cada cuadro depende solo de t: se puede renderizar por trozos
            datos = pagina.evaluate(
                "t => { __cuadro(t); return document.getElementById('stage').toDataURL('image/jpeg', 0.9); }", t)
            ffmpeg.stdin.write(base64.b64decode(datos.split(",", 1)[1]))
            if cuadro % (FPS * 10) == 0:
                print(f"  {etiqueta}cuadro {cuadro}/{total}", flush=True)
        navegador.close()
    ffmpeg.stdin.close()
    if ffmpeg.wait() != 0:
        sys.exit("ffmpeg falló al codificar la imagen.")


# ---------------------------------------------------------------- sonido

def efectos_de_sonido(sonidos: list, duracion: float, destino: Path, tasa: int = 44100) -> None:
    """Sintetiza whoosh, golpes y brillos y los coloca en una pista aparte."""
    import numpy as np

    rng = np.random.default_rng(7)

    def env(n, ataque, caida):
        t = np.arange(n) / tasa
        return np.minimum(t / ataque, 1) * np.exp(-np.maximum(t - ataque, 0) / caida)

    def soplo(semilla: int, tono: float):
        """Transición suave: aire filtrado que sube y baja, con un acorde tenue
        debajo. Sin ataques bruscos ni agudos que cansen el oído."""
        r = np.random.default_rng(semilla)
        n = int(.75 * tasa)
        ruido = r.standard_normal(n)
        corte = .006 + .05 * np.sin(np.linspace(0, np.pi, n))  # el filtro se abre y se cierra
        out, y1, y2 = np.zeros(n), 0.0, 0.0
        for i in range(n):  # paso bajo de 2 polos: sin siseo agudo
            y1 += corte[i] * (ruido[i] - y1)
            y2 += corte[i] * (y1 - y2)
            out[i] = y2
        out /= np.abs(out).max() + 1e-9
        t = np.arange(n) / tasa
        acorde = sum(np.sin(2 * np.pi * f * tono * t) for f in (220, 277.2, 329.6)) / 3
        v = np.hanning(n) ** 1.5
        return (out * .32 + acorde * .07) * v

    def golpe():
        n = int(.8 * tasa)
        t = np.arange(n) / tasa
        frec = 72 * np.exp(-t * 3) + 44
        return np.sin(2 * np.pi * np.cumsum(frec) / tasa) * env(n, .018, .32) * .5

    def brillo():
        n = int(1.0 * tasa)
        t = np.arange(n) / tasa
        return sum(np.sin(2 * np.pi * f * t) for f in (880, 1108.7, 1318.5)) / 3 * env(n, .012, .35) * .3

    def caja():
        n = int(.7 * tasa)
        t = np.arange(n) / tasa
        cling = (np.sin(2 * np.pi * 1760 * t) + np.sin(2 * np.pi * 2217 * t)) / 2 * env(n, .006, .14)
        cling[int(.12 * tasa):] += cling[:n - int(.12 * tasa)] * .6
        return cling * .3

    def ruido_filtrado(n, corte, semilla):
        r = np.random.default_rng(semilla).standard_normal(n)
        out, y = np.zeros(n), 0.0
        for i in range(n):
            y += corte * (r[i] - y)
            out[i] = y
        return out / (np.abs(out).max() + 1e-9)

    def chapuzon():
        # Zambullida: golpe de agua y burbujas que suben.
        n = int(1.4 * tasa)
        t = np.arange(n) / tasa
        agua = ruido_filtrado(n, .08, 11) * env(n, .01, .25) * .6
        burb = np.zeros(n)
        for k in range(14):
            a = int((.15 + k * .07) * tasa)
            m = int(.06 * tasa)
            tt = np.arange(m) / tasa
            f = 500 + k * 37 + 900 * tt / .06
            burb[a:a + m] += np.sin(2 * np.pi * np.cumsum(f) / tasa) * np.hanning(m) * .12
        return agua + burb

    def sonar():
        n = int(1.6 * tasa)
        t = np.arange(n) / tasa
        ping = np.sin(2 * np.pi * 1180 * t) * env(n, .005, .5)
        eco = np.zeros(n); d = int(.32 * tasa)
        eco[d:] = ping[:n - d] * .35
        return (ping + eco) * .22

    def presion():
        # Crujido grave del agua apretando.
        n = int(1.6 * tasa)
        t = np.arange(n) / tasa
        f = 55 + 8 * np.sin(2 * np.pi * 3 * t)
        return (np.sin(2 * np.pi * np.cumsum(f) / tasa) * .5 + ruido_filtrado(n, .02, 5) * .3) * env(n, .2, .6) * .7

    def crujido():
        n = int(.7 * tasa)
        out = np.zeros(n)
        r = np.random.default_rng(9)
        for k in range(22):
            a = int(r.uniform(0, .5) * tasa)
            m = int(.012 * tasa)
            out[a:a + m] += r.standard_normal(m) * np.hanning(m) * r.uniform(.2, .5)
        return out * .8

    def frenazo():
        # Chirrido de frenos que baja de tono.
        n = int(1.2 * tasa)
        t = np.arange(n) / tasa
        f = 1900 - 700 * t
        chir = np.sin(2 * np.pi * np.cumsum(f) / tasa) * (1 + .5 * np.sin(2 * np.pi * 37 * t))
        return (chir * .18 + ruido_filtrado(n, .3, 3) * .1) * env(n, .03, .5)

    def zas():
        # Silbato de dibujos animados que sube: alguien sale volando.
        n = int(.7 * tasa)
        t = np.arange(n) / tasa
        f = 500 + 1600 * (t / .7) ** 1.5
        return np.sin(2 * np.pi * np.cumsum(f) / tasa) * np.hanning(n) * .3

    def pop():
        n = int(.18 * tasa)
        t = np.arange(n) / tasa
        f = 300 + 900 * np.exp(-t * 40)
        return np.sin(2 * np.pi * np.cumsum(f) / tasa) * env(n, .002, .04) * .5

    def estruendo():
        n = int(1.8 * tasa)
        g = np.zeros(n); b = golpe(); g[:len(b)] = b[:n]
        return ruido_filtrado(n, .03, 8) * .5 * env(n, .05, .7) + g * .8

    def ola():
        n = int(2.4 * tasa)
        t = np.arange(n) / tasa
        return ruido_filtrado(n, .05, 4) * np.sin(np.pi * t / 2.4) ** 2 * .45

    soplos = [soplo(k, f) for k, f in enumerate((1.0, 1.122, .891))]
    banco = {"frenazo": frenazo(), "zas": zas(), "pop": pop(), "estruendo": estruendo(), "ola": ola(),"golpe": golpe(), "brillo": brillo(), "caja": caja(), "chapuzon": chapuzon(),
             "sonar": sonar(), "presion": presion(), "crujido": crujido()}
    pista = np.zeros(int((duracion + 2) * tasa))
    ultimo, n_soplo = -1.0, 0
    for nombre, t in sorted(sonidos, key=lambda x: x[1]):
        if t - ultimo < .3:  # dos efectos casi a la vez se pisan: suena solo el primero
            continue
        ultimo = t
        if nombre == "whoosh":
            s = soplos[n_soplo % len(soplos)]  # tres variantes para que no suene repetitivo
            n_soplo += 1
        else:
            s = banco[nombre]
        i = int(max(t - (.35 if nombre == "whoosh" else 0), 0) * tasa)
        pista[i:i + len(s)] += s[:len(pista) - i]
    pista = np.clip(pista, -1, 1)
    with wave.open(str(destino), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(tasa)
        w.writeframes((pista * 32767).astype("<i2").tobytes())


def musica_viva(duracion: float, destino: Path, tasa: int = 44100) -> None:
    """Fondo con pulso, curioso y alegre (como el de la referencia): bajo, punteos de
    sintetizador en escala pentatónica y un golpe suave, a 112 bpm. Va bajo la voz."""
    import numpy as np

    n = int((duracion + 1) * tasa)
    pista = np.zeros(n)
    negra = 60 / 112
    rng = np.random.default_rng(21)
    escala = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33]
    bajos = [65.41, 65.41, 87.31, 98.0]

    def nota(f, largo, vol, brillo=3.0):
        m = int(largo * tasa)
        tt = np.arange(m) / tasa
        onda = np.sin(2 * np.pi * f * tt) + .35 * np.sin(4 * np.pi * f * tt) + .12 * np.sin(6 * np.pi * f * tt)
        return onda * np.exp(-tt * brillo) * np.minimum(tt / .005, 1) * vol

    k = 0
    t = 0.0
    while t < duracion + 1:
        i = int(t * tasa)
        compas = int(t / (negra * 4))
        if k % 2 == 0:  # bajo en cada tiempo
            s = nota(bajos[compas % 4], negra * 1.8, .5, 2.2)
            pista[i:i + len(s)] += s[:n - i]
        if k % 4 == 0:  # golpe suave
            m = int(.25 * tasa); tt = np.arange(m) / tasa
            s = np.sin(2 * np.pi * (50 + 90 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 14) * .6
            pista[i:i + m] += s[:n - i]
        if rng.random() < .7:  # punteo en corcheas
            s = nota(escala[rng.integers(len(escala))] * (2 if rng.random() < .2 else 1), negra, .22, 6.0)
            pista[i:i + len(s)] += s[:n - i]
        t += negra / 2
        k += 1
    pista /= np.abs(pista).max() + 1e-9
    pista *= .55
    with wave.open(str(destino), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(tasa)
        w.writeframes((pista * 32767).astype("<i2").tobytes())


def ambiente(duracion: float, destino: Path, tasa: int = 44100) -> None:
    """Música ambiental de fondo, sintetizada: un colchón de acordes suaves que respira,
    con destellos lejanos. Inmersiva y sin ritmo marcado, para no tapar la voz."""
    import numpy as np

    n = int((duracion + 1) * tasa)
    t = np.arange(n) / tasa
    acordes = [(110.0, 164.81, 220.0, 277.18), (98.0, 146.83, 196.0, 246.94),
               (87.31, 130.81, 174.61, 220.0), (98.0, 146.83, 196.0, 293.66)]
    pista = np.zeros(n)
    largo = 8.0  # segundos por acorde, con fundido largo entre uno y otro
    for k in range(int(duracion // largo) + 2):
        ac = acordes[k % len(acordes)]
        a, b = int(max(k * largo - 2, 0) * tasa), min(int((k * largo + largo + 2) * tasa), n)
        if a >= n:
            break
        tt = t[a:b] - t[a]
        env = np.sin(np.pi * np.clip(tt / (b - a) * tasa, 0, 1)) ** 2
        for j, f in enumerate(ac):
            vib = 1 + .002 * np.sin(2 * np.pi * (.13 + j * .05) * tt)
            pista[a:b] += env * (np.sin(2 * np.pi * f * vib * tt) + .3 * np.sin(4 * np.pi * f * vib * tt)) / len(ac)
    # Brillos lejanos: notas agudas sueltas que se apagan despacio.
    rng = np.random.default_rng(3)
    for inicio in np.arange(1.5, duracion, 2.7):
        f = rng.choice([880.0, 987.77, 1174.66, 1318.51])
        a = int(inicio * tasa)
        m = min(int(2.5 * tasa), n - a)
        tt = np.arange(m) / tasa
        pista[a:a + m] += .12 * np.sin(2 * np.pi * f * tt) * np.exp(-tt * 1.6)
    pista *= .5 * (1 + .15 * np.sin(2 * np.pi * .07 * t))
    pista /= np.abs(pista).max() + 1e-9
    pista *= .6
    with wave.open(str(destino), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(tasa)
        w.writeframes((pista * 32767).astype("<i2").tobytes())


def mezclar(imagen: Path, audio: Path, sfx: Path, musica: Path | None, desde: float, hasta: float,
            final: Path) -> None:
    """Une la imagen con la voz, los efectos (y la música, si hay) en el MP4 final."""
    cmd = ["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", str(imagen),
           "-ss", str(desde), "-t", str(hasta - desde), "-i", str(audio),
           "-ss", str(desde), "-t", str(hasta - desde), "-i", str(sfx)]
    mezcla = "[1:a]volume=1.0[v];[2:a]volume=0.4,lowpass=f=6500[s];"
    if musica:
        cmd += ["-stream_loop", "-1", "-ss", str(desde), "-t", str(hasta - desde), "-i", str(musica)]
        # La música baja sola cuando hablas (sidechain).
        mezcla += ("[3:a]volume=0.35[m0];[v]asplit[v1][vk];[m0][vk]sidechaincompress=threshold=0.03:"
                   "ratio=8:attack=20:release=400[m];[v1][s][m]amix=inputs=3:normalize=0[a0]")
    else:
        mezcla += "[v][s]amix=inputs=2:normalize=0[a0]"
    # YouTube reproduce a unos -14 LUFS y no sube lo que llega bajo: se entrega ya a ese nivel.
    mezcla += ";[a0]loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]"
    cmd += ["-filter_complex", mezcla, "-map", "0:v", "-map", "[a]", "-c:v", "copy",
            "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", str(final)]
    subprocess.run(cmd, check=True)


def _trozo(args: tuple) -> None:
    renderizar_imagen(*args)


def renderizar_paralelo(html: Path, montaje: dict, desde: float, hasta: float, destino: Path,
                        trozos: int = 0) -> None:
    """Reparte los cuadros en varios navegadores a la vez (uno por núcleo) y une los
    trozos sin recodificar. Cada cuadro depende solo de su tiempo, así que el
    resultado es idéntico al de un solo navegador."""
    import multiprocessing as mp
    trozos = trozos or max(1, min(os.cpu_count() or 1, 4))
    total = int(round((hasta - desde) * FPS))
    if trozos == 1 or total < FPS * 20:
        renderizar_imagen(html, montaje, desde, hasta, destino, total)
        return
    limites = [round(total * k / trozos) for k in range(trozos + 1)]
    partes = [destino.with_name(f"{destino.stem}.{k}.mp4") for k in range(trozos)]
    tareas = [(html, montaje, desde + limites[k] / FPS, desde + limites[k + 1] / FPS, partes[k],
               limites[k + 1] - limites[k], f"[{k + 1}/{trozos}] ") for k in range(trozos)]
    with mp.get_context("spawn").Pool(trozos) as pool:
        pool.map(_trozo, tareas)
    lista = destino.with_name(f"{destino.stem}.txt")
    lista.write_text("".join(f"file '{p.name}'\n" for p in partes), encoding="utf-8")
    subprocess.run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0",
                    "-i", str(lista), "-c", "copy", str(destino)], check=True)
    for p in partes + [lista]:
        p.unlink()


# ---------------------------------------------------------------- principal

def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("guion", type=Path)
    parser.add_argument("--salida", type=Path, default=RAIZ / "salida")
    parser.add_argument("--desde", type=float, default=0.0)
    parser.add_argument("--hasta", type=float)
    parser.add_argument("--forzar", action="store_true", help="renderizar aunque el validador encuentre errores")
    parser.add_argument("--palabras", type=Path, help="JSON con [{w, inicio, fin}] en vez de transcribir")
    parser.add_argument("--trozos", type=int, default=0, help="navegadores en paralelo (0 = uno por núcleo, máx. 4)")
    args = parser.parse_args()

    meta, escenas = leer_guion(args.guion)
    if "audio" not in meta:
        sys.exit("El guion necesita 'audio: ruta/al/audio.mp3' en la cabecera.")
    audio = (RAIZ / meta["audio"]).resolve()
    if not audio.exists():
        if os.environ.get("OMITIR_SIN_AUDIO"):
            print(f"Aún no está el audio {meta['audio']}: me salto {args.guion}.")
            return
        sys.exit(f"No encuentro el audio: {meta['audio']}")
    musica = (RAIZ / meta["musica"]).resolve() if meta.get("musica") else None
    if musica and not musica.exists():
        sys.exit(f"No encuentro la música: {meta['musica']}")
    idioma = str(meta.get("idioma", "es")).lower()
    if idioma not in TEXTOS:
        sys.exit(f"Idioma no soportado: {idioma}. Opciones: {', '.join(TEXTOS)}")
    if idioma == "en":
        CLAVE.update(CLAVE_EN)
        ALUDE.clear(); ALUDE.update(ALUDE_EN)
    formato = str(meta.get("formato", "vertical")).lower()
    if formato not in FORMATOS:
        sys.exit(f"Formato desconocido: {formato}. Opciones: {', '.join(FORMATOS)}")
    html = RAIZ / meta.get("personajes", "personajes/elenco-behind-the-lab.html")

    duracion = duracion_audio(audio)
    nombre = args.guion.stem
    args.salida.mkdir(parents=True, exist_ok=True)

    if args.palabras:
        palabras = json.loads(args.palabras.read_text(encoding="utf-8"))
    else:
        palabras = transcribir(audio, idioma) or palabras_aproximadas(escenas, duracion)
        (args.salida / f"{nombre}.palabras.json").write_text(
            json.dumps(palabras, ensure_ascii=False), encoding="utf-8")
        if os.environ.get("MOSTRAR_PALABRAS"):
            print("PALABRAS " + json.dumps(palabras, ensure_ascii=False))
    # El texto manda el guion; la voz solo da los tiempos.
    informe = st.Informe()
    del_guion = st.alinear([e.texto for e in escenas], palabras, duracion, informe)
    for n, e in enumerate(escenas):
        primera = next((p for p in del_guion if p.escena == n), None)
        if n and e.inicio is None and primera and primera.cuadrada:
            e.inicio = max(primera.inicio - 0.12, 0.0)
    calcular_tiempos(escenas, duracion)
    bloques = st.agrupar(del_guion, idioma)
    st.validar(bloques, del_guion, duracion, idioma, informe)
    (args.salida / f"{nombre}.informe.md").write_text(informe.markdown(), encoding="utf-8")
    (args.salida / f"{nombre}.srt").write_text(st.srt(bloques), encoding="utf-8")
    print(f"Subtítulos: {len(bloques)} bloques, {len(informe.errores)} errores, {len(informe.avisos)} avisos "
          f"(ver {nombre}.informe.md)")
    for err in informe.errores:
        print("  ERROR:", err)
    if informe.errores and not args.forzar:
        sys.exit("Los subtítulos no pasan la validación. Corrige el guion o usa --forzar.")
    palabras_guion = [{"w": p.texto, "inicio": p.inicio, "fin": p.fin} for p in del_guion]
    montaje = construir_montaje(escenas, palabras_guion, bloques, *FORMATOS[formato])
    montaje["textos"] = TEXTOS[idioma]

    desde, hasta = args.desde, min(args.hasta or duracion, duracion)
    print(f"Audio: {audio.name} ({duracion:.1f} s), {len(escenas)} escenas, "
          f"{len(montaje['planos'])} planos, formato {formato}:")
    for e in escenas:
        print(f"  {e.inicio:6.1f}–{e.fin:6.1f} s  " + ", ".join(f"{p}={m}" + (f" ${s[1]:,.0f}" if s is not None else "") for p, m, s, _ in e.personajes))

    trabajo = args.salida / f".{nombre}"
    trabajo.mkdir(exist_ok=True)
    imagen, sfx = trabajo / "imagen.mp4", trabajo / "efectos.wav"
    renderizar_paralelo(html, montaje, desde, hasta, imagen, args.trozos)
    efectos_de_sonido(montaje["sonidos"], duracion, sfx)

    final = args.salida / f"{nombre}.mp4"
    mezclar(imagen, audio, sfx, musica, desde, hasta, final)
    for f in trabajo.iterdir():
        f.unlink()
    trabajo.rmdir()
    print(f"Listo: {final}")


if __name__ == "__main__":
    main()
