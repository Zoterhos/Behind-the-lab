"""Efectos del reto de la canica, sincronizados con los tiempos de canica.js. Uso: sonido_canica.py SALIDA.wav"""
import sys, wave
import numpy as np

SR, DUR = 48000, 28.63
N = int(SR * DUR); rng = np.random.default_rng(22)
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
PO, ME, N1, N2, N3, CA, N4, HU, RE, N5, P2, LU, TA, FI = 1.92, 2.88, 6.5, 9.88, 12.94, 15.0, 16.7, 17.6, 18.55, 20.72, 21.9, 23.98, 27.95, 28.63
curva = lambda ts, vs: np.interp(t, ts, vs)
# Fondo grave de la Tierra que se comprime: principio y final iguales para que el bucle no salte.
nivel = curva([0, 1.8, 2.0, 2.9, 3.0, 6.4, 9.8, 12.9, 16.6, 18.4, 18.7, 20.6, 21.8, 22, 23.9, 24.1, 27.6, 28.63], [.9, 1.5, .8, .7, .22, .3, .45, .6, .8, .9, .35, .4, 1.5, .9, .8, .06, .1, .9])
poner(ruido(DUR, 28, 170) * nivel * (.75 + .25 * np.sin(t * 5.1)), 0, 1.0); poner(ruido(DUR, 250, 1500) * nivel * (.55 + .45 * np.abs(np.sin(t * 2.3))), 0, .28, -.2)
for f, v in ((41., .5), (61.5, .3)):
    poner(tono(np.full(N, f)) * nivel, 0, .4 * v)


def crujido(b, v):
    d = np.arange(int(.14 * SR)) / SR; poner(ruido(.14, 250, 5200) * np.exp(-d * 42), b, v, rng.uniform(-.6, .6))


poner(impacto(1.4, 120, 32, 1.3), 0, .85); poner(subida(1.9, 70, 560, 5200), PO - 1.9, .8)
for b in np.sort(rng.uniform(.05, 1.8, 34)):
    crujido(b, rng.uniform(.3, .9))
poner(impacto(2.0, 150, 24, 1.7), PO, 1.35); poner(impacto(.8, 170, 60, .4), ME, .7); poner(soplo(.5), ME - .3, .4)
for k in range(7):                                                                                    # la luz entra y no sale
    poner(subida(.5, 900 + 90 * k, 240, 6000), 4.42 + .12 * k, .20, -.6 + .2 * k)
poner(subida(1.1, 700, 60, 3000), 5.35, .5)
for c, v, f in [(N1, .75, 145), (N2, .8, 135), (N3, .9, 122), (N4, 1.0, 110), (N5, 1.15, 96)]:
    poner(impacto(1.8, f), c, v); poner(soplo(.5), c - .32, .4)
for k, b in enumerate((N1 + .77, N1 + 1.37, N1 + 1.97)):                                              # cada Orion que cae encima
    poner(impacto(.5, 210 - 25 * k, 70, .3), b, .75)
for b in np.arange(N2 + .3, N3 - .2, .52):                                                            # latidos que se apagan
    q = 1 - .6 * (b - N2) / 3; poner(impacto(.35, 90, 42, .05), b, .8 * q); poner(impacto(.3, 80, 40, .05), b + .16, .5 * q)
poner(impacto(.9, 110, 40, .9), N2 + 1.72, .9)
for i in range(11):                                                                                   # pisos que se aplastan
    crujido(N3 + .95 + .11 * i, .7); poner(impacto(.7, 105, 34, 1.1), N3 + 1.2 + .13 * i, .5, -.5 + .1 * i)
poner(impacto(2.0, 130, 26, 1.5), CA, 1.1); poner(tramo(ruido(1.5, 60, 1800), .05, 1.2), CA, .7)
poner(tramo(ruido(1.5, 34, 700), .3, .3), N4 + .2, 1.0); poner(subida(1.0, 420, 70, 3000), N4 + .1, .6); poner(impacto(1.4, 135, 26, 1.6), HU + .3, 1.2)
d = np.arange(int(.5 * SR)) / SR; poner(tono(np.full(len(d), 1318.5)) * np.exp(-d * 9) * np.minimum(d / .003, 1), RE, .4); poner(impacto(.3, 260, 120, .3), RE, .5)
poner(subida(1.15, 60, 700, 5600), N5 + .02, 1.0)
for b in np.sort(rng.uniform(N5 + .1, P2 - .05, 26)):
    crujido(b, rng.uniform(.4, .9))
poner(impacto(2.4, 160, 22, 1.9), P2, 1.5); poner(tramo(ruido(1.6, 60, 2400), .02, 1.3), P2, .7)
for k, f in enumerate((523.25, 783.99, 1046.5)):                                                     # la Luna: calma
    d = np.arange(int(2.6 * SR)) / SR; poner(tono(np.full(len(d), f)) * np.exp(-d * 1.5) * np.minimum(d / .02, 1), LU + .14 * k, .16)
poner(soplo(1.3, 1400), 25.7, .4); poner(soplo(.95, 2200), TA - .3, 1.0, .2)
mezcla = np.tanh(mezcla * .62)
mezcla /= np.abs(mezcla).max() / .92
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mezcla * 32767).astype("<i2").tobytes())
