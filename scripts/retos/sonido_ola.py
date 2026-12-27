"""Efectos del reto de la ola, sincronizados con los tiempos de ola.js. Uso: sonido_ola.py SALIDA.wav"""
import sys, wave
import numpy as np

SR, DUR = 48000, 29.1
N = int(SR * DUR); rng = np.random.default_rng(14)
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
# rugido del agua: sigue a la ola y se corta al desplomarse
sube = lambda ts, vs: np.interp(t, ts, vs)
grave = ruido(DUR, 28, 190) * sube([0, 3.1, 3.4, 5, 6.5, 10.6, 16.8, 20.7, 23.8, 24.8, 25.6, 26.4, 28, 29.1], [.8, 1, .2, .7, .45, .65, .8, 1, 1.2, 1.3, .5, .03, .05, .9])
silbo = ruido(DUR, 500, 5200) * sube([0, 3.1, 3.4, 5, 6.5, 10.6, 16.8, 20.7, 23.8, 24.6, 25.6, 26.6, 28, 29.1], [.5, .6, .15, .5, .25, .4, .45, .5, .6, 1, .4, .04, .05, .55])
poner(grave[:N], 0, 1.0); poner(silbo[:N] * (.8 + .2 * np.sin(2 * np.pi * .7 * t[:len(silbo)])), 0, .5)
base = (tono(np.full(N, 49.)) * .5 + tono(np.full(N, 73.5)) * .3 + tono(np.full(N, 98.)) * .12) * sube([0, 3.2, 3.4, 23.8, 25.2, 26, 28, 29.1], [1, 1, .5, 1.2, .3, 0, 0, 1])
poner(base, 0, .2)
poner(impacto(1.6, 120, 34), 0, .7); poner(subida(3.0, 55, 260), .2, .5); poner(soplo(.6), 2.95, .6)
for c, v, f in [(3.3, .6, 150), (6.58, .75, 140), (10.66, .85, 125), (16.82, .95, 112), (20.74, 1.1, 100)]:
    poner(impacto(1.8, f), c, v); poner(soplo(.5), c - .32, .45)
# casas: el golpe y las tablas
poner(impacto(1.6, 100, 34, 1.2), 4.45, .9); poner(tramo(ruido(1.7, 120, 2600), .04, 1.2), 4.45, .8)
for b in np.sort(rng.uniform(4.4, 5.7, 30)):
    d = rng.uniform(.03, .09); x = ruido(d, 300, 3600) * np.exp(-np.arange(int(d * SR)) / SR * 40)
    poner(x, b, rng.uniform(.3, .75), rng.uniform(-.7, .7))
poner(soplo(1.6, 3200), 7.6, .5, -.4); poner(soplo(1.7, 2800), 8.9, .5, .4)          # el surfista pasa
for b in np.sort(rng.uniform(13.0, 14.2, 12)):                                            # derrumbe en Alaska
    poner(impacto(.8, 95, 40, 1.2), b, .3, rng.uniform(-.8, 0))
poner(impacto(1.9, 110, 32, 1.2), 14.1, .85); poner(tramo(ruido(2.6, 150, 4200), .1, 1.8), 14.1, .75)
for b in np.arange(17.1, 20.6, .43):                                                      # meteoros
    poner(soplo(.7, 4200), b, .32, rng.uniform(-.7, .7)); poner(impacto(1.0, 85, 34, .8), b + .5, .3, rng.uniform(-.6, .6))
poner(subida(1.7, 50, 240), 21.5, .6); poner(tramo(ruido(2.2, 30, 700), .3, .8), 22.3, .8)   # el Everest queda debajo
poner(impacto(3.0, 150, 26, 1.3), 24.05, 1.3); poner(tramo(ruido(2.5, 60, 3400), .15, 1.9), 23.95, 1.1)
eco(gota(), 26.05, .5); eco(gota(760, 1300), 27.0, .4)
for i, f in enumerate((261.6, 329.6, 392., 493.9)):
    tt = np.arange(int(2.4 * SR)) / SR; poner(tramo(tono(f * (1 + .0012 * np.sin(2 * np.pi * 4 * tt))), .5, .9), 25.95 + i * .07, .06, (i - 1.5) * .3)
poner(subida(1.05, 60, 420, 4500), 28.0, .8)
pico = np.abs(mezcla).max(); mezcla = np.tanh(mezcla / pico * 1.6) * .8
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mezcla * 32767).astype("<i2").tobytes())
