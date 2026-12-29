"""Efectos del reto del giro, sincronizados con los tiempos de giro.js. Uso: sonido_giro.py SALIDA.wav"""
import sys, wave
import numpy as np

SR, DUR = 48000, 29.6
N = int(SR * DUR); rng = np.random.default_rng(18)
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
CE, PA, N1, N2, N3, AB, N4, N5, VU = 2.66, 5.3, 6.62, 10.62, 14.2, 16.1, 18.14, 21.54, 24.34
curva = lambda ts, vs: np.interp(t, ts, vs)
# El zumbido de la vuelta: un soplo que pasa cada vez más rápido (vueltas por segundo). Principio y final iguales.
vuelta = curva([0, 6.6, 6.7, 10.6, 14.2, 18.1, 21.5, 24.3, 24.6, 29.5], [3.2, 4.2, .7, .9, 1.5, 2.0, 2.7, 3.6, 2.2, 3.2])
fase = 2 * np.pi * np.cumsum(vuelta) / SR
pasa = (.5 + .5 * np.sin(fase)) ** 3
vol = curva([0, 6.5, 6.7, 14, 18, 21.5, 24.3, 24.6, 29.5], [.75, 1.0, .35, .42, .5, .5, .9, .6, .75])
poner(ruido(DUR, 180, 1500) * pasa * vol, 0, .75, 0); poner(ruido(DUR, 900, 5000) * pasa ** 2 * vol, 0, .28)
grave = ruido(DUR, 28, 160) * curva([0, 5.2, 5.3, 6.6, 6.8, 14, 16, 16.2, 18, 18.3, 21.4, 21.7, 24.3, 24.6, 29.5], [.8, .9, 1.4, 1, .3, .35, .4, 1.3, 1.1, .35, .4, 1.1, 1.4, .8, .8])
poner(grave, 0, .9)
for f, v in ((43., .5), (64.5, .3), (86., .14)):
    poner(tono(f * curva([0, 6.6, 6.7, 24.3, 29.5], [1, 1.12, .8, 1.25, 1])) * curva([0, 6.6, 6.8, 21, 24.4, 29.5], [.9, 1.1, .6, 1.2, 1, .9]), 0, .4 * v)
poner(impacto(1.4, 110, 34), 0, .6); poner(subida(2.4, 70, 460, 4200), PA - 2.4, .8); poner(impacto(1.4, 120, 36), CE, .6)
poner(impacto(2.4, 150, 26, 1.5), PA, 1.3); poner(tramo(ruido(1.6, 90, 3000), .02, 1.3), PA, .8)
for c, v, f in [(N1, .75, 145), (N2, .8, 135), (N3, .85, 122), (N4, .95, 110), (N5, 1.1, 98)]:
    poner(impacto(1.8, f), c, v); poner(soplo(.5), c - .32, .4)
poner(tramo(ruido(3.6, 90, 1100) * (.7 + .3 * np.sin(np.arange(int(3.6 * SR)) / SR * 5)), .6, .7), N1 + .3, .8)      # el mar que se amontona
for i, a in enumerate([.28, 1.45, 2.4, 3.2]):                                                       # el Sol que pasa zumbando
    poner(soplo(.9, 3200), N2 + a - .3, .6, (-1) ** i * .3)
poner(tramo(ruido(1.5, 40, 420), .1, .3), N3 + .4, .9)
for b in np.sort(rng.uniform(N3 + .8, N4 - .1, 34)):                                                 # crujidos de la corteza
    d = np.arange(int(.12 * SR)) / SR; poner(ruido(.12, 300, 5200) * np.exp(-d * 48), b, rng.uniform(.25, .7), rng.uniform(-.6, .6))
poner(impacto(2.2, 120, 28, 1.7), AB, 1.2)
for b in (N4 + .05, N4 + 1.7):                                                                       # saltos de gigante
    d = np.arange(int(.42 * SR)) / SR; poner(tono(220 + 520 * (d / .42)) * np.exp(-d * 5) * np.minimum(d / .01, 1), b, .32)
poner(impacto(.6, 95, 42), N4 + 1.66, .7)
poner(subida(2.6, 60, 520, 5200), N5 + .15, .95); poner(tramo(ruido(2.7, 70, 900), .3, .1), N5, .7)
poner(impacto(2.8, 150, 26, 1.5), VU, 1.35); poner(tramo(ruido(3.0, 90, 3200), .02, 2.6), VU, .75)
mezcla = np.tanh(mezcla * .62)
mezcla /= np.abs(mezcla).max() / .92
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mezcla * 32767).astype("<i2").tobytes())
