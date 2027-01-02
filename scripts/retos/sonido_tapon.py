"""Efectos del reto del tapón del mar, sincronizados con los tiempos de tapon.js. Uso: sonido_tapon.py SALIDA.wav"""
import sys, wave
import numpy as np

SR, DUR = 48000, 28.43
N = int(SR * DUR); rng = np.random.default_rng(26)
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
ES, CH, N1, AN, N2, SE, N3, N4, SC, N5, BA, FI = 2.45, 4.84, 6.18, 8.05, 10.5, 11.9, 14.1, 18.1, 20.05, 22.1, 25.3, 28.43
curva = lambda ts, vs: np.interp(t, ts, vs)
# Rugido del remolino: principio y final iguales para que el bucle no salte.
rem = curva([0, 2.3, 2.5, 6.1, 6.3, 22, 25.3, 27.6, FI], [1, 1.15, .45, .55, 0, 0, .12, .85, 1])
poner(ruido(DUR, 30, 220) * rem * (.8 + .2 * np.sin(t * 4.2)), 0, 1.0); poner(ruido(DUR, 300, 2600) * rem * (.6 + .4 * np.sin(t * 2.6)), 0, .42, -.2); poner(ruido(DUR, 300, 2600) * rem * (.6 - .4 * np.sin(t * 2.6)), 0, .42, .2)
# Fondo suave de viento y olas en los niveles.
niv = curva([0, 6.1, 6.4, 10.4, 10.6, 14, 14.4, 18, 18.4, 21.9, 22.4, 25.3, 26.5, FI], [0, 0, .5, .35, .18, .18, .6, .45, .5, .28, .3, .25, 0, 0])
poner(ruido(DUR, 120, 900) * niv * (.7 + .3 * np.sin(t * 1.7)), 0, .8)


def desague(d, v0=1.0):                                                                               # agua que se va: barrido con gorgoteo
    q = np.arange(int(d * SR)) / SR; k = q / d
    x = ruido(d, 180, 3200) * (1 - k) ** .7 + .55 * tono(260 - 150 * k + 70 * np.sin(2 * np.pi * np.cumsum(7 + 9 * k) / SR)) * np.abs(np.sin(2 * np.pi * (4 + 5 * k) * q)) * k
    return tramo(x, .08, .25) * v0


def sirena(f, d):
    q = np.arange(int(d * SR)) / SR; return tramo(np.tanh(1.6 * (tono(np.full(len(q), f)) + .6 * tono(np.full(len(q), f * 1.5)) + .4 * tono(np.full(len(q), f * 2.01)))), .12, .4)


def gota(b, f, v, pan=0.0):
    q = np.arange(int(.13 * SR)) / SR; poner(tono(f * (1 + 1.6 * q / .13)) * np.exp(-q * 26) * np.minimum(q / .003, 1), b, v, pan)


poner(impacto(1.3, 110, 30, 1.2), 0, .8); poner(sirena(98, 1.5), .35, .34, .2); poner(subida(.7, 120, 700, 5000), ES - .7, .55)
q = np.arange(int(.22 * SR)) / SR; poner(tono(180 + 900 * (q / .22) ** 2) * np.exp(-q * 7), ES, 1.1); poner(impacto(1.6, 140, 30, 1.2), ES + .05, 1.0); poner(desague(3.4), ES + .2, .8)
for k in range(14):
    gota(2.6 + .085 * k, 700 + 40 * k, .20)
poner(impacto(1.5, 120, 32, 1.1), CH, .85)
for c, v, f, d in [(N1, .8, 145, 1.7), (N2, .8, 135, 1.2), (N3, .95, 122, 3.0), (N4, 1.0, 110, 2.3), (N5, 1.15, 96, 1.5)]:
    poner(impacto(1.8, f), c, v); poner(soplo(.5), c - .32, .4); poner(desague(d), c + .05, .55)
for k in range(6):                                                                                    # pasos en el barro y peces que saltan
    poner(impacto(.22, 170, 80, .9), AN + .34 * k, .42, -.2 + .08 * k)
for k in range(9):
    gota(AN - .6 + .29 * k, rng.uniform(420, 760), .22, rng.uniform(-.5, .5))
poner(impacto(1.4, 190, 46, 1.4), SE, 1.15); poner(impacto(.5, 320, 140, .2), SE + .02, .6)
q = np.arange(int(1.1 * SR)) / SR
for f in (392.0, 523.25, 659.25):
    poner(tono(np.full(len(q), f)) * np.exp(-q * 3) * np.minimum(q / .01, 1), 13.15, .13)
for b in np.sort(rng.uniform(N3 + .3, N3 + 3.2, 12)):                                                 # rocas que asoman
    poner(impacto(.8, 90, 34, 1.3), b, rng.uniform(.25, .55), rng.uniform(-.6, .6))
poner(sirena(73.4, 1.8), SC - .1, .5); poner(impacto(1.6, 100, 30, 1.0), SC, .9)
for k in range(5):                                                                                    # crujidos del casco
    d = .5 + .3 * rng.random(); q = np.arange(int(d * SR)) / SR; poner(tramo(np.tanh(3 * tono(150 + 60 * np.sin(q * (9 + 3 * k)) + 90 * q)) * ruido(d, 200, 1800), .05, .2), N4 + .5 + .62 * k, .5, -.4 + .2 * k)
for k in range(10):                                                                                   # gotas con eco en la fosa
    b = N5 + .7 + .27 * k; f = rng.uniform(600, 1250); pa = rng.uniform(-.6, .6); gota(b, f, .30, pa); gota(b + .16, f, .12, -pa); gota(b + .32, f, .05, pa)
poner(desague(2.2), BA - .1, .7); poner(subida(FI - BA - .05, 50, 300, 3600), BA, .85); poner(sirena(98, .9), FI - .95, .22, -.2)
mezcla = np.tanh(mezcla * .62)
mezcla /= np.abs(mezcla).max() / .92
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mezcla * 32767).astype("<i2").tobytes())
