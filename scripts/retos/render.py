"""Renderiza un reto por niveles: python scripts/retos/render.py luna SALIDA.mp4 --palabras p.json --voz v.mp3
Con --fotos 0,3,8 solo saca imágenes fijas para revisar."""
import argparse, base64, functools, http.server, json, multiprocessing as mp, os, subprocess, threading
from pathlib import Path

AQUI = Path(__file__).resolve().parent
FPS = 30


def bloques(palabras: list[dict]) -> list[dict]:
    """Grupos de 2 a 4 palabras, cortando en la puntuación."""
    out, act = [], []
    for p in palabras:
        act.append(p)
        if len(act) == 4 or p["text"][-1] in ".?!:," or p["text"].endswith("..."):
            out.append(act); act = []
    if act:
        out.append(act)
    return [{"a": b[0]["start"], "b": min(b[-1]["end"] + .35, out[i + 1][0]["start"] if i + 1 < len(out) else 1e9),
             "p": [{"w": p["text"].strip(".:,").upper(), "a": p["start"], "f": (b[k + 1]["start"] if k + 1 < len(b) else p["end"])}
                   for k, p in enumerate(b)]} for i, b in enumerate(out)]


def abrir(p, nombre, subs):
    manejador = functools.partial(type("H", (http.server.SimpleHTTPRequestHandler,), {"log_message": lambda *a: None}),
                                  directory=str(AQUI.parent))
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), manejador)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    nav = p.chromium.launch(executable_path=os.environ.get("CHROME_PATH") or None,
                            args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    pag = nav.new_page()
    pag.on("console", lambda m: print("  [js]", m.text[:600]) if m.type == "error" else None)
    pag.on("pageerror", lambda e: print("  [js]", e))
    pag.goto(f"http://127.0.0.1:{srv.server_port}/retos/{nombre}.html")
    pag.evaluate("window.__listo")
    pag.evaluate("s => { window.__SUBS = s; }", subs)
    return nav, pag


def foto(pag, t):
    d = pag.evaluate("t => { __cuadro(t); return document.getElementById('stage').toDataURL('image/jpeg', .93); }", t)
    return base64.b64decode(d.split(",", 1)[1])


def trozo(a):
    from playwright.sync_api import sync_playwright
    nombre, subs, ini, fin, destino = a
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg", "-i", "-",
                           "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-maxrate", "20M", "-bufsize", "20M", "-pix_fmt", "yuv420p", str(destino)], stdin=subprocess.PIPE)
    with sync_playwright() as p:
        nav, pag = abrir(p, nombre, subs)
        for c in range(ini, fin):
            ff.stdin.write(foto(pag, c / FPS))
        nav.close()
    ff.stdin.close()
    if ff.wait():
        raise RuntimeError("ffmpeg falló")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("nombre"); ap.add_argument("salida", type=Path); ap.add_argument("--palabras", type=Path, required=True)
    ap.add_argument("--voz", type=Path); ap.add_argument("--sfx", type=Path); ap.add_argument("--fotos"); ap.add_argument("--fin", type=float, default=29.0)
    o = ap.parse_args()
    subs = bloques(json.loads(o.palabras.read_text(encoding="utf-8")))
    if o.fotos:
        from playwright.sync_api import sync_playwright
        o.salida.mkdir(parents=True, exist_ok=True)
        with sync_playwright() as p:
            nav, pag = abrir(p, o.nombre, subs)
            for t in o.fotos.split(","):
                (o.salida / f"{float(t):05.2f}.jpg").write_bytes(foto(pag, float(t)))
            nav.close()
        raise SystemExit
    total, n = round(o.fin * FPS), min(os.cpu_count() or 1, 4)
    # Trozos pequeños repartidos en cola: unas escenas pesan mucho más que otras.
    cortes = list(range(0, total, 30)) + [total]
    partes = [o.salida.with_name(f".{o.salida.stem}-{i:03}.mp4") for i in range(len(cortes) - 1)]
    with mp.get_context("spawn").Pool(n) as pool:
        pool.map(trozo, [(o.nombre, subs, cortes[i], cortes[i + 1], partes[i]) for i in range(len(partes))], chunksize=1)
    lista = o.salida.with_suffix(".txt"); lista.write_text("".join(f"file '{p.resolve()}'\n" for p in partes))
    mezcla = "[2:a]volume=0.55[s];[1:a]volume=1.0[v];[v][s]amix=inputs=2:normalize=0,alimiter=limit=0.9,loudnorm=I=-14:TP=-1:LRA=11,aresample=48000[a]"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(lista), "-i", str(o.voz), "-i", str(o.sfx),
                    "-filter_complex", mezcla, "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", str(o.fin),
                    "-movflags", "+faststart", str(o.salida)], check=True)
    for p in partes + [lista]:
        p.unlink()
