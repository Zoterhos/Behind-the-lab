"""Efectos del reto de la Luna, sincronizados con los tiempos de luna.js. Uso: sonido_luna.py SALIDA.wav"""
import sys, wave
import numpy as np

SR, DUR = 48000, 29.0
N = int(SR * DUR); rng = np.random.default_rng(4)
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


# base: zumbido grave con latido
t = np.arange(N) / SR
base = (tono(np.full(N, 55.)) * .5 + tono(np.full(N, 82.6)) * .25 + tono(np.full(N, 110.4)) * .15) * (.65 + .35 * np.sin(2 * np.pi * .23 * t))
base *= np.interp(t, [0, 2.4, 2.8, 11, 18, 21.5, 21.7, 24, 27.6, 29], [1, 1, .5, .7, 1, 1.3, .15, .6, .6, 1])
poner(base, 0, .16)
for i, b in enumerate(np.arange(3.2, 21.4, .62)):  # latido que se acerca
    tt = np.arange(int(.3 * SR)) / SR
    poner(tono(48 + 60 * np.exp(-tt * 40)) * np.exp(-tt * 13), b, .14 + .012 * i)
poner(impacto(1.4), 0, .5); poner(subida(2.35, 60, 240), .05, .55); poner(soplo(.6), 2.35, .6)
for c, v, f in [(2.75, .55, 150), (6.72, .7, 135), (11.36, .8, 120), (18.12, .95, 105)]:
    poner(impacto(1.7, f), c, v); poner(soplo(.45), c - .3, .4)
poner(tramo(ruido(2.4, 80, 1100), .5, .5), 4.1, .5); poner(tramo(ruido(5.0, 80, 900), 1.6, .8), 6.9, .55); poner(soplo(1.4, 1800), 8.7, .6, -.3); poner(soplo(1.6, 1500), 9.6, .6, .3)   # mar
for k, b in enumerate((12.9, 13.7, 14.4)):  # satélites
    tt = np.arange(int(.5 * SR)) / SR; poner(tono(np.full(len(tt), 1320. + 220 * (k % 2))) * np.exp(-tt * 9) * np.minimum(tt / .004, 1), b, .10, .4 - .4 * k)
poner(tramo(ruido(3.4, 25, 160), .1, .5), 14.85, 1.0); poner(impacto(1.6, 90, 32, .9), 14.9, .8)  # terremoto y lava
for b in (15.6, 16.1, 16.5, 17.0, 17.5):
    poner(impacto(1.1, 100, 40, 1.0), b, .42, rng.uniform(-.5, .5))
for b in np.sort(rng.uniform(19, 21.6, 34)):  # crujidos
    d = .05; poner(ruido(d, 400, 4000) * np.hanning(int(d * SR)), b, .12 + .25 * (b - 19) / 2.6, rng.uniform(-.6, .6))
poner(subida(2.9, 55, 330), 18.72, .75)
poner(impacto(3.4, 160, 28, 1.1), 21.65, 1.25); poner(tramo(ruido(3.0, 25, 420), .01, 2.6), 21.65, 1.0)
for i, f in enumerate((220, 277.2, 329.6, 415.3, 554.4)):  # anillos: acorde abierto
    tt = np.arange(int(3.9 * SR)) / SR; poner(tramo(tono(f * (1 + .0015 * np.sin(2 * np.pi * 4 * tt))), .7, .5), 23.95 + i * .06, .075, (i - 2) * .25)
poner(soplo(1.1), 23.4, .4); poner(subida(1.2, 70, 480, 4500), 27.72, .7)
pico = np.abs(mezcla).max(); mezcla = np.tanh(mezcla / pico * 1.6) * .8
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mezcla * 32767).astype("<i2").tobytes())
