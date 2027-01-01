"""Efectos del reto del relevo de la Luna, sincronizados con los tiempos de relevo.js. Uso: sonido_relevo.py SALIDA.wav"""
import sys, wave
import numpy as np

SR, DUR = 48000, 28.65
N = int(SR * DUR); rng = np.random.default_rng(25)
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
HU, N1, N2, N3, LE, N4, OR, N5, DE, CA, VU, FI = 2.72, 6.66, 10.66, 13.94, 15.06, 17.7, 18.66, 21.54, 23.36, 24.84, 27.3, 28.65
curva = lambda ts, vs: np.interp(t, ts, vs)
# Mar: principio y final iguales para que el bucle no salte; en el espacio casi calla.
mar = curva([0, 2.6, 2.8, 6.6, 6.8, 9, 10.6, 12.4, 13.9, 15, 15.2, 17.6, 17.8, 18.6, 18.8, 24.8, 25.2, 27.2, 28.65], [1, 1.25, .1, .1, .25, .6, .35, 1, .9, .9, .08, .08, 1.3, 1.3, .08, .05, .22, .3, 1])
poner(ruido(DUR, 30, 260) * mar * (.8 + .2 * np.sin(t * 2.1)), 0, 1.0); poner(ruido(DUR, 350, 2600) * mar * (.6 + .4 * np.abs(np.sin(t * 1.3))), 0, .34, .15)
grave = curva([0, 2.7, 4, 6.4, 6.7, 10.7, 14, 17.7, 21.4, 21.6, 23.4, 24.7, 24.9, 27.3, 28.65], [.9, .9, 1.2, 1.2, .15, .3, .55, .9, .8, .5, 1.3, 1.3, .06, .1, .9])
for f, v in ((43., .5), (64.5, .3)):
    poner(tono(np.full(N, f)) * grave, 0, .45 * v)


def crujido(b, v):
    d = np.arange(int(.14 * SR)) / SR; poner(ruido(.14, 250, 5200) * np.exp(-d * 42), b, v, rng.uniform(-.6, .6))


def ola(b, d, v, pan=0.0):
    x = ruido(d, 60, 1900); k = np.linspace(0, 1, len(x)); poner(x * np.minimum(k / .45, 1) ** 2 * (1 - k).clip(0) ** .6 * 1.5, b, v, pan)


poner(impacto(1.6, 120, 30, 1.2), 0, .9); ola(0, 2.6, .9, .2); poner(subida(.9, 90, 480, 4500), HU - .9, .6)
poner(impacto(1.6, 140, 30, 1.0), HU, .9); poner(subida(1.4, 60, 420, 4000), 3.0, .7)                     # la Tierra se estira
for b in np.sort(rng.uniform(3.7, 6.3, 30)):
    crujido(b, rng.uniform(.35, .9))
poner(impacto(2.0, 150, 24, 1.7), 4.4, 1.1)
for c, v, f in [(N1, .75, 145), (N2, .85, 130), (N3, .95, 118), (N4, 1.25, 104), (N5, .9, 125)]:
    poner(impacto(1.8, f), c, v); poner(soplo(.5), c - .32, .4)
ola(8.0, 2.4, .5, -.2); ola(11.5, 2.3, 1.1, .2); poner(impacto(1.4, 120, 30, 1.2), 12.9, .9); ola(N3 + .1, 1.1, .7)
poner(soplo(.8, 3000), LE - .3, .7)
for i in range(20):                                                                                       # lunas en fila
    d = np.arange(int(.12 * SR)) / SR; poner(tono(np.full(len(d), 620 * 2 ** (i / 14))) * np.exp(-d * 38), LE + .35 + .068 * i, .16, -.7 + .07 * i)
ola(N4, 1.1, 1.2); poner(soplo(.7, 3000), OR - .3, .8); poner(soplo(1.5, 1200), 19.2, .5, .5)
poner(impacto(.6, 220, 70, .9), 20.66, 1.0)                                                               # sello JUST A MOON
poner(subida(1.25, 60, 620, 5600), DE - 1.3, 1.0); poner(impacto(2.4, 160, 22, 1.9), DE, 1.45); poner(tramo(ruido(1.5, 60, 2600), .02, .5), DE, .8)
for k, f in enumerate((523.25, 783.99, 1046.5)):                                                          # vuelve la Luna: calma
    d = np.arange(int(2.6 * SR)) / SR; poner(tono(np.full(len(d), f)) * np.exp(-d * 1.5) * np.minimum(d / .02, 1), CA + .14 * k, .16)
poner(subida(1.35, 70, 520, 4200), VU, .9)
mezcla = np.tanh(mezcla * .62)
mezcla /= np.abs(mezcla).max() / .92
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mezcla * 32767).astype("<i2").tobytes())
