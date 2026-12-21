"""Títulos, descripción con capítulos, hashtags y palabras de la miniatura, por reglas.

Sin APIs: se sacan del propio guion (frases gancho, tema de cada personaje y emoción
dominante). Si la cabecera del .txt trae "titulo:" o "miniatura:", mandan esos.
"""
from __future__ import annotations

import re

import director as d

TEMA = {
    "en": {"nova": "The Human Body", "orion": "Life in Space", "lyra": "The Planets",
           "kai": "Physics", "zara": "The Unknown Universe", "marina": "The Deep Ocean",
           "lumen": "Artificial Intelligence"},
    "es": {"nova": "el cuerpo humano", "orion": "la vida en el espacio", "lyra": "los planetas",
           "kai": "la física", "zara": "el universo desconocido", "marina": "el océano profundo",
           "lumen": "la inteligencia artificial"},
}
MINIATURA = {
    "en": {"nova": "BODY SECRET", "orion": "SPACE IS WEIRD", "lyra": "PLANET X", "kai": "TIME BENDS",
           "zara": "THE UNKNOWN", "marina": "DEEP DARK", "lumen": "AI MIND"},
    "es": {"nova": "SECRETO DEL CUERPO", "orion": "ESPACIO EXTRAÑO", "lyra": "PLANETA X",
           "kai": "EL TIEMPO SE DOBLA", "zara": "LO DESCONOCIDO", "marina": "ABISMO", "lumen": "MENTE IA"},
}
HASHTAG = {"nova": "#Biology", "orion": "#Space", "lyra": "#Planets", "kai": "#Physics",
           "zara": "#Universe", "marina": "#Ocean", "lumen": "#AI"}
HASHTAG_ES = {"nova": "#Biologia", "orion": "#Espacio", "lyra": "#Planetas", "kai": "#Fisica",
              "zara": "#Universo", "marina": "#Oceano", "lumen": "#InteligenciaArtificial"}
CAPITULOS = {
    "en": {"inicio": "The Question", "euforia": "The Discovery", "panico": "The Danger", "normal": "The Science",
           "final": "The Takeaway"},
    "es": {"inicio": "La pregunta", "euforia": "El descubrimiento", "panico": "El peligro", "normal": "La ciencia",
           "final": "La conclusión"},
}


def _recorta(frase: str, maximo: int) -> str:
    frase = frase.strip().rstrip(".…")
    if len(frase) <= maximo:
        return frase
    palabras, out = frase.split(), ""
    for w in palabras:
        if len(out) + len(w) + 1 > maximo - 1:
            break
        out = (out + " " + w).strip()
    while out.split() and d._plano(out.split()[-1]).strip(",;:") in d.STOP["en"] | d.STOP["es"]:
        out = " ".join(out.split()[:-1])
    return out.rstrip(",;:—–-") + "…"


def _titulo_caso(s: str) -> str:
    menores = {"a", "an", "the", "and", "or", "but", "of", "to", "in", "on", "at", "for", "with", "vs"}
    s = re.sub(r"([—–])", r" \1 ", s)  # "Build—or Lose—afterward": cada parte con su mayúscula
    ws = s.split()
    return " ".join(w if (w.isupper() and len(w) > 1) or w.startswith("$") else
                    (w.lower() if 0 < i < len(ws) - 1 and w.lower() in menores else w[:1].upper() + w[1:])
                    for i, w in enumerate(ws)).replace(" — ", "—").replace(" – ", "–")


def titulos(g: d.Guion, res: dict) -> list[str]:
    tema = TEMA[g.idioma][res["arquetipos"][0]]
    cifra = max(res["cifras"], key=abs, default=None)
    out = []
    if g.cabecera.get("titulo"):
        out.append(g.cabecera["titulo"])
    pregunta = next((f for f in g.frases if re.match(r"^[¿]?(why|how|what|por qué|cómo|qué)\b", f, re.I)
                     and len(f) <= 80), None)
    if pregunta:
        out.append(pregunta.rstrip("."))
    gancho = g.frases[0]
    if len(gancho) <= 75:
        out.append(gancho.rstrip("."))
    if g.idioma == "en":
        out.append(f"The Strangest Truth About {tema}" if res["mood"] != "panico"
                   else f"The Terrifying Truth About {tema}")
        out.append(f"What Nobody Tells You About {tema}")
        out.append(_recorta(gancho, 70))
    else:
        out.append(f"La verdad más extraña sobre {tema}" if res["mood"] != "panico"
                   else f"La verdad aterradora sobre {tema}")
        out.append(f"Lo que nadie te cuenta sobre {tema}")
        out.append(_recorta(gancho, 70))
    vistos, finales = set(), []
    for t in out:
        t = _titulo_caso(t) if g.idioma == "en" else t[:1].upper() + t[1:]
        if t.lower() not in vistos and len(t) <= 100:
            vistos.add(t.lower())
            finales.append(t)
    return finales[:3]


def palabras_miniatura(g: d.Guion, res: dict) -> list[str]:
    """2 o 3 palabras como máximo, partidas en dos líneas (la segunda va en cian)."""
    titulo = g.cabecera.get("titulo", "")
    if g.cabecera.get("miniatura"):
        ws = g.cabecera["miniatura"].upper().split()[:3]
    elif titulo and len(titulo.split()) <= 3:
        # Un título corto ya es el mejor gancho: "The Leverage Trap" -> THE LEVERAGE / TRAP
        ws = titulo.upper().split()
        if len(ws) == 3 and ws[0] in ("THE", "A", "EL", "LA", "LOS", "LAS"):
            ws = ws[1:]  # "THE LEVERAGE TRAP" -> LEVERAGE / TRAP: el artículo resta tamaño
    else:
        ws = MINIATURA[g.idioma][res["arquetipos"][0]].split()
    if len(ws) == 1:
        return ws
    corte = 1 if len(ws) == 2 else (2 if len(" ".join(ws[:2])) <= len(ws[2]) + 4 else 1)
    return [" ".join(ws[:corte]), " ".join(ws[corte:])]


def _marca(seg: float) -> str:
    seg = int(seg)
    return f"{seg // 60}:{seg % 60:02d}"


def capitulos(g: d.Guion, escenas: list[tuple[float, str]], duracion: float) -> list[tuple]:
    """Capítulos de YouTube: el primero en 0:00, al menos 3 y de 10 s o más cada uno.
    escenas: [(inicio, mood euforia/panico/normal)]."""
    nombres = CAPITULOS[g.idioma]
    if duracion < 30 or not escenas:
        return []
    objetivo = max(3, min(6, int(duracion // 25)))
    largo = duracion / objetivo
    caps = [(0.0, nombres["inicio"])]
    for t, mood in escenas[1:]:
        if t - caps[-1][0] >= max(10.0, largo * .8) and duracion - t >= 10.0:
            caps.append((t, nombres[mood]))
    if len(caps) >= 3:
        caps[-1] = (caps[-1][0], nombres["final"])
    else:
        return []
    # Sin dos capítulos seguidos con el mismo nombre.
    out, n = [], {}
    for t, nombre in caps:
        n[nombre] = n.get(nombre, 0) + 1
        out.append((t, nombre + (f" {'II' if n[nombre] == 2 else 'III'}" if n[nombre] > 1 else "")))
    return out


def descripcion(g: d.Guion, res: dict, caps: list[tuple]) -> str:
    gancho = " ".join(g.frases[:2])
    tags = ["#BehindTheLab"]
    for a in res["arquetipos"]:
        tags.append((HASHTAG if g.idioma == "en" else HASHTAG_ES)[a])
    tags += ["#Science", "#Space", "#ScienceFacts", "#Shorts"] if g.idioma == "en" \
        else ["#Ciencia", "#Espacio", "#DatosCuriosos", "#Shorts"]
    if g.cabecera.get("hashtags"):
        tags = g.cabecera["hashtags"].split() + tags
    tags = list(dict.fromkeys(tags))[:8]
    out = [gancho, ""]
    if caps:
        out += [("Chapters:" if g.idioma == "en" else "Capítulos:")] + [f"{_marca(t)} {n}" for t, n in caps] + [""]
    out += ["Subscribe to Behind The Lab for more science, space and the unknown."
            if g.idioma == "en" else "Suscríbete a Behind The Lab para más ciencia, espacio y misterio.", "",
            " ".join(tags)]
    return "\n".join(out) + "\n"
