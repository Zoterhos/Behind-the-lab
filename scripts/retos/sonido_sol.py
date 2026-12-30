"""Efectos del reto del Sol, sincronizados con los tiempos de sol.js. Uso: sonido_sol.py SALIDA.wav"""
import sys, wave
import numpy as np

SR, DUR = 48000, 28.6
N = int(SR * DUR); rng = np.random.default_rng(20)
mezcla = np.zeros((N, 2))


def filtrar(x, bajo, alto):
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(np.fft.rfft(x) / (1 + (f / alto) ** 4) * (1 - 1 / (1 + (f / max(bajo, 1)) ** 4)), len(x))


def ruido(d, bajo, alto):
    x = filtrar(rng.standard_normal(int(d * SR)), bajo, alto)
    return x / (np.abs(x).max() + 1e-9)


def poner(x, t, vol=1.0, pan=0.0):
    a = int(t * SR); x = x[:max(0, N - a)]
    mezcla[a:a + len(x), 0] += x * vol * (1 - max(pan, 0)); mezcla[a:a + len(x), 1] += x * vol * (1 + min(pan, 0))


def tono(f):
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def impacto(d=1.6, f0=130, f1=38, crudo=.5):
    t = np.arange(int(d * SR)) / SR
    x = np.tanh(2.2 * tono(f1 + (f0 - f1) * np.exp(-t * 16))) * np.exp(-t * 2.6) + crudo * ruido(d, 60, 2600) * np.exp(-t * 9)
    return x * np.minimum(t / .002, 1)


def subida(d, f0, f1, alto=3000):
    t = np.arange(int(d * SR)) / SR; k = t / d
    return (ruido(d, 200, alto) * k ** 2.5 * .7 + tono(f0 * (f1 / f0) ** k) * k ** 2 * .35) * np.minimum((d - t) / .03, 1)


def soplo(d, alto=2500):
    return ruido(d, 150, alto) * np.hanning(int(d * SR)) ** 1.4


def tramo(x, sube=.4, baja=.4):
    t = np.arange(len(x)) / SR
    return x * np.minimum(t / sube, 1) * np.minimum((len(x) / SR - t) / baja, 1).clip(0)


t = np.arange(N) / SR
CE, TU, N1, N2, N3, N4, TR, N5, TO, RE, CR = 2.92, 5.34, 6.36, 9.88, 13.0, 16.52, 18.0, 19.72, 22.68, 24.04, 26.3
curva = lambda ts, vs: np.interp(t, ts, vs)
# Rugido del Sol: grave y crepitante, crece con cada nivel, se apaga en "TODAY" y vuelve. Principio y final iguales.
nivel = curva([0, 5.3, 5.5, 6.3, 6.45, 9.8, 13, 16.4, 16.6, 19.6, 22.6, 23.9, 24.1, 26.2, 28.5], [.85, .95, 1.4, 1.1, .28, .4, .55, .75, 1, 1.05, 1.4, 1.5, .05, .1, .85])
poner(ruido(DUR, 28, 170) * nivel * (.75 + .25 * np.sin(t * 5.1)), 0, 1.0)
poner(ruido(DUR, 250, 1500) * nivel * (.55 + .45 * np.abs(np.sin(t * 2.3))), 0, .34, -.2); poner(ruido(DUR, 400, 2600) * nivel * (.5 + .5 * np.abs(np.sin(t * 3.1 + 1))), 0, .24, .25)
for f, v in ((41., .5), (61.5, .3), (82., .16)):
    poner(tono(f * curva([0, 6.3, 6.4, 22.6, 24.0, 24.1, 28.5], [1, 1.1, .8, 1.3, 1.35, 1, 1])) * nivel, 0, .4 * v)
poner(impacto(1.6, 120, 32, 1.0), 0, .8); poner(subida(2.3, 70, 420, 4200), TU - 2.3, .7); poner(impacto(1.4, 120, 36), CE, .7)
poner(impacto(2.4, 150, 26, 1.6), TU, 1.3); poner(tramo(ruido(1.0, 90, 3400), .02, .8), TU, .8)
for c, v, f in [(N1, .75, 145), (N2, .8, 135), (N3, .9, 122), (N4, 1.0, 110), (N5, 1.15, 96)]:
    poner(impacto(1.8, f), c, v); poner(soplo(.5), c - .32, .4)
for b in np.sort(rng.uniform(N1 + .4, N2 - .15, 90)):                                                # burbujas del mar que hierve
    d = np.arange(int(.09 * SR)) / SR; f0 = rng.uniform(260, 900); poner(tono(f0 * (1 + 7 * d)) * np.exp(-d * 42) * np.minimum(d / .004, 1), b, rng.uniform(.10, .32), rng.uniform(-.6, .6))
poner(tramo(ruido(3.2, 900, 7000), 1.2, .6), N1 + .3, .35)
poner(tramo(ruido(2.6, 300, 3200), .5, .4), N2 + .5, .32)                                              # siseo del plomo
for b in (10.9, 11.5, 11.9, 12.3, 12.7):
    d = np.arange(int(.3 * SR)) / SR; poner(tono(190 - 330 * d) * np.exp(-d * 14) * np.minimum(d / .01, 1), b, .5, rng.uniform(-.4, .4))
poner(tramo(ruido(3.0, 34, 420), .5, .5), N3 + .4, 1.0)
for b in np.sort(rng.uniform(N3 + .5, N4 - .1, 36)):                                                 # la roca que cruje
    d = np.arange(int(.12 * SR)) / SR; poner(ruido(.12, 300, 5200) * np.exp(-d * 48), b, rng.uniform(.25, .7), rng.uniform(-.6, .6))
poner(subida(1.4, 420, 70, 3500), N4 + .1, .8); poner(impacto(2.4, 135, 26, 1.6), TR, 1.25); poner(tramo(ruido(1.5, 90, 2600), .02, 1.3), TR, .6)
poner(subida(2.8, 60, 520, 5200), N5 + .15, .95); poner(impacto(1.4, 150, 26, 1.8), TO + .5, 1.4); poner(tramo(ruido(1.2, 90, 3200), .02, .3), TO + .1, .8)
for k, f in enumerate((523.25, 783.99, 1046.5)):                                                     # hoy: calma
    d = np.arange(int(1.9 * SR)) / SR; poner(tono(np.full(len(d), f)) * np.exp(-d * 2.4) * np.minimum(d / .02, 1), RE + .12 * k, .16)
poner(subida(2.15, 50, 380, 4200), CR, .85)
mezcla = np.tanh(mezcla * .62)
mezcla /= np.abs(mezcla).max() / .92
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mezcla * 32767).astype("<i2").tobytes())
