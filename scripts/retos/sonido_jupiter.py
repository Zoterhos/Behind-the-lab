"""Efectos del reto de Júpiter, sincronizados con los tiempos de jupiter.js. Uso: sonido_jupiter.py SALIDA.wav"""
import sys, wave
import numpy as np

SR, DUR = 48000, 29.45
N = int(SR * DUR); rng = np.random.default_rng(16)
mezcla = np.zeros((N, 2))


def filtrar(x, bajo, alto):  # banda por FFT con bordes suaves
    f = np.fft.rfftfreq(len(x), 1 / SR)
    h = 1 / (1 + (f / alto) ** 4) * (1 - 1 / (1 + (f / max(bajo, 1)) ** 4))
    return np.fft.irfft(np.fft.rfft(x) * h, len(x))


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
    x = np.tanh(2.2 * tono(f1 + (f0 - f1) * np.exp(-t * 16))) * np.exp(-t * 2.6)
    x += crudo * ruido(d, 60, 2600) * np.exp(-t * 9)
    return x * np.minimum(t / .002, 1)


def subida(d, f0, f1, alto=3000):
    t = np.arange(int(d * SR)) / SR; k = t / d
    return (ruido(d, 200, alto) * k ** 2.5 * .7 + tono(f0 * (f1 / f0) ** k) * k ** 2 * .35) * np.minimum((d - t) / .03, 1)


def soplo(d, alto=2500):
    return ruido(d, 150, alto) * np.hanning(int(d * SR)) ** 1.4


def tramo(x, sube=.4, baja=.4):
    t = np.arange(len(x)) / SR
    return x * np.minimum(t / sube, 1) * np.minimum((len(x) / SR - t) / baja, 1).clip(0)



def gota(f0=900, f1=1500, d=.28):
    t = np.arange(int(d * SR)) / SR
    return tono(f0 + (f1 - f0) * (t / d) ** .5) * np.exp(-t * 17) * np.minimum(t / .003, 1)


def eco(x, t, vol, veces=4, paso=.31, cae=.45):
    for k in range(veces):
        poner(x, t + k * paso, vol * cae ** k, (-1) ** k * .4)


t = np.arange(N) / SR
C, N1, N2, M, N3, N4, N5, CO, CA = 2.75, 6.78, 10.98, 13.0, 14.08, 17.68, 21.32, 24.9, 27.35
curva = lambda ts, vs: np.interp(t, ts, vs)
# viento de la caída: crece hasta el choque, se apaga dentro del océano y vuelve al final (enlaza con el principio)
viento = ruido(DUR, 260, 3800) * curva([0, 2.7, 2.8, 6.6, 6.9, 10.9, 13.9, 14.3, 17.6, 21.3, 24.8, 25.1, 27.4, 29.45], [.35, .8, 1.3, .9, .5, .6, .6, .06, .06, .2, .5, .05, .08, .35])
grave = ruido(DUR, 28, 170) * curva([0, 2.7, 2.8, 6.6, 6.9, 13.9, 14.3, 17.6, 21.3, 24.8, 25.1, 27.4, 29.45], [.5, .9, 1.4, 1, .6, .8, .8, .9, 1.1, 1.4, .2, .25, .5])
poner(viento * (.8 + .2 * np.sin(2 * np.pi * .8 * t)), 0, .5); poner(grave, 0, .95)
for f, v in ((41., .5), (61.5, .3), (82., .14)):
    poner(tono(np.full(N, f)) * curva([0, 2.7, 6.7, 14, 21.3, 24.8, 25.0, 27.5, 29.45], [.7, 1, .7, 1, 1.4, 1.6, .5, .5, .7]), 0, .2 * v * 2)
poner(impacto(1.4, 110, 34), 0, .6); poner(subida(2.3, 60, 420, 4200), .42, .7)
poner(impacto(2.6, 150, 26, 1.4), C, 1.4); poner(tramo(ruido(3.6, 80, 3000), .02, 2.6), C, .9)
for c, v, f in [(N1, .75, 145), (N2, .8, 132), (N3, .8, 120), (N4, .95, 110), (N5, 1.1, 98)]:
    poner(impacto(1.8, f), c, v); poner(soplo(.5), c - .32, .4)
for a, p in [(.18, -.6), (.95, .6), (1.55, 0), (2.25, -.7), (2.75, .7), (3.4, .3)]:            # rayos y truenos
    d = np.arange(int(.35 * SR)) / SR; poner(ruido(.35, 900, 7000) * np.exp(-d * 16), N1 + a, .75, p); poner(impacto(1.7, 80, 30, 1.6), N1 + a + .05, .55, p)
for b in np.arange(N2 + .3, M - .2, .42):                                                        # la sonda: pitido que se corta
    d = np.arange(int(.1 * SR)) / SR; poner(tono(np.full(len(d), 1250.)) * np.minimum(d / .004, 1) * np.minimum((.1 - d) / .01, 1).clip(0), b, .3, .4)
d = np.arange(int(.9 * SR)) / SR; poner(impacto(1.6, 120, 34, 1.5), M, 1.0, .3); poner(tono(1250 * np.exp(-d * 2.6)) * np.exp(-d * 3.5), M, .28, .4)
poner(tramo(ruido(1.6, 120, 2400), .02, 1.3), N3, .7)
for b in np.sort(rng.uniform(N3 + .4, N4 - .2, 26)):                                             # burbujas
    f = rng.uniform(300, 800); poner(gota(f, f * 1.7, .16), b, rng.uniform(.1, .28), rng.uniform(-.8, .8))
for k, f in enumerate((196., 293.7, 415.3, 622.3)):                                              # metal que resuena
    d = np.arange(int(3.4 * SR)) / SR; poner(tono(f * (1 + .004 * np.sin(2 * np.pi * (3 + k) * d))) * np.exp(-d * 1.1) * np.minimum(d / .01, 1), N4 + .02 * k, .13, (k - 1.5) * .4)
for b in np.sort(rng.uniform(N4 + .2, N5 - .2, 12)):
    d = np.arange(int(.14 * SR)) / SR; poner(ruido(.14, 1500, 8000) * np.exp(-d * 30), b, .3, rng.uniform(-.8, .8))
poner(subida(3.3, 60, 520, 5000), N5 + .25, .7); poner(impacto(2.4, 130, 28, .8), CO, .9); poner(soplo(1.0), CO - .1, .5)
poner(impacto(1.6, 120, 32), CO + 1.45, .9)
poner(subida(1.95, 60, 300, 3400), CA + .05, .6)
pico = np.abs(mezcla).max(); mezcla = np.tanh(mezcla / pico * 1.6) * .8
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mezcla * 32767).astype("<i2").tobytes())
