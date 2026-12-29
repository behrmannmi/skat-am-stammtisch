"""Erzeugt bilder/tisch.webp: rustikale Tischplatte aus breiten Altholzbohlen, vollständig berechnet, nahtlos kachelbar.
Aufruf: python3 quellen/tischplatte-erzeugen.py bilder/tisch.webp   (braucht numpy, scipy, Pillow)"""
import sys
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from PIL import Image

W, H = 1280, 1920
rng = np.random.default_rng(23)
Y, X = np.mgrid[0:H, 0:W].astype(np.float32)


def rauschen(w, sx, sy):
    """Periodisches Rauschen, Mittel 0, Streuung 1."""
    n = gaussian_filter(rng.standard_normal((H, w)), (sy, sx), mode='wrap')
    return ((n - n.mean()) / n.std()).astype(np.float32)


def mische(a, b, t):
    return a + (b - a) * t[..., None]


def stufe(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


kanten = [0, 236, 512, 742, 1022, 1280]
farbe = np.zeros((H, W, 3), np.float32)
hoehe = np.zeros((H, W), np.float32)
toene = [(1.0, 0), (.86, .012), (1.08, -.006), (.93, .008), (1.02, 0)]

for i, (l, r) in enumerate(zip(kanten[:-1], kanten[1:])):
    w = r - l
    x, y = X[:, :w].copy(), Y[:, :w]
    # Verlauf der Fasern: langsames Wandern plus Ausweichen um die Äste
    u = x + 15 * rauschen(w, 90, 330) + 4 * rauschen(w, 34, 110)
    aeste = []
    for k in range(rng.integers(2, 5)):
        kx, ky, kr = rng.uniform(.16, .84) * w, (k + rng.uniform(.1, .9)) * H / 4, rng.choice([5, 8, 12, 17, 23]) * rng.uniform(.85, 1.15)
        dy = (y - ky + H / 2) % H - H / 2
        dx = x - kx
        u -= np.sign(dx) * kr * 1.5 * np.exp(-np.abs(dx) / (kr * 2.6)) * np.exp(-(dy / (kr * 3.6)) ** 2) * (1 - np.exp(-(dx / 3) ** 2))
        aeste.append((dx, dy, kr))
    # Jahresringe eines längs aufgeschnittenen Stammes
    mitte = w * rng.uniform(.3, .7) + 22 * np.sin(2 * np.pi * (y / H + rng.random()))
    tiefe = 46 + 34 * np.sin(2 * np.pi * (y / H + rng.random())) + 9 * rauschen(w, 60, 160)
    ring = np.sqrt((u - mitte) ** 2 + tiefe ** 2)
    phase = ring / rng.uniform(10, 13) + .16 * rauschen(w, 14, 90)
    saege = phase % 1
    spaet = stufe(.35, .88, saege) * (1 - stufe(.93, 1, saege))
    # feine Fasern folgen dem Verlauf
    faser = rauschen(w, .7, 42)
    faser = map_coordinates(faser, [y, np.clip(u, 0, w - 1)], order=1, mode='nearest')
    poren = map_coordinates(rauschen(w, .9, 13), [y, np.clip(u, 0, w - 1)], order=1, mode='nearest')
    fleck = rauschen(w, 46, 150)
    streif = map_coordinates(rauschen(w, 3.2, 190), [y, np.clip(u, 0, w - 1)], order=1, mode='nearest')
    hell, rot = toene[i]
    t = np.clip(.42 + .30 * (spaet - .4) + .125 * faser + .13 * fleck + .10 * stufe(.7, 2.2, streif), 0, 1)
    c = mische(np.array([.75, .50, .255]), np.array([.36, .185, .07]), t)
    c = c * hell + np.array([rot, 0, -rot])
    c *= (1 - .26 * stufe(1.3, 2.6, poren))[..., None]
    h = -1.0 * spaet + .32 * faser - .8 * stufe(1.3, 2.6, poren) + .8 * rauschen(w, 40, 200)
    # Astlöcher
    for dx, dy, kr in aeste:
        d = np.sqrt(dx ** 2 + (dy / 1.35) ** 2) / kr * (1 + .07 * rauschen(w, 9, 9))
        hof = np.exp(-np.clip(d - 1, 0, None) ** 2 / .55)
        c *= (1 - .42 * hof)[..., None]
        kern = 1 - stufe(.82, 1.08, d)
        rk = .5 + .5 * np.sin(d * kr * 1.5 + .5 * rauschen(w, 5, 5))
        c = mische(c, mische(np.array([.27, .125, .045]), np.array([.15, .066, .026]), rk), kern * .93)
        c *= (1 - .55 * np.exp(-((d - 1) / .1) ** 2))[..., None]
        riss = np.exp(-((dy * .35 + dx + 1.5 * rauschen(w, 3, 3)) / 1.3) ** 2) * (1 - stufe(.5, .95, d))
        c *= (1 - .8 * riss)[..., None]
        h += -2.2 * np.exp(-((d - 1) / .13) ** 2) - 3 * riss + .8 * kern
    # Trockenrisse entlang der Faser
    for k in range(rng.integers(3, 6)):
        u0, y0, lang = rng.uniform(.08, .92) * w, rng.uniform(0, H), rng.uniform(70, 330)
        dy = (y - y0 + H / 2) % H - H / 2
        breit = rng.uniform(.7, 2.3) * np.clip(1 - (dy / lang) ** 2, 0, 1) * (1 + .35 * rauschen(w, 6, 12))
        a = np.abs(u - u0 + 1.3 * rauschen(w, 14, 26) + .5 * rauschen(w, 3, 5))
        riss = (1 - stufe(breit * .5, breit + .9, a)) * (breit > .25)
        c *= (1 - .78 * riss)[..., None]
        h -= 5 * riss
    # Kanten: ausgefranst, abgerundet, nachgedunkelt
    rand = np.minimum(x + 1.1 * rauschen(w, 6, 34), w - 1 - x + 1.1 * rauschen(w, 6, 34))
    c *= (1 - .45 * np.exp(-np.clip(rand - 4, 0, None) / 9))[..., None]
    fuge = 1 - stufe(1.2, 3.8, rand)
    c = mische(c, np.array([.045, .02, .01]), fuge)
    h = h - 9 * np.exp(-np.clip(rand - 3, 0, None) / 5)
    farbe[:, l:r], hoehe[:, l:r] = c, h

# Gebrauchsspuren über alle Bohlen: Wurmlöcher, Dellen, Kratzer, Patina
def dx_(a): return (X - a + W / 2) % W - W / 2
def dy_(a): return (Y - a + H / 2) % H - H / 2
for _ in range(9):
    gx, gy = rng.uniform(0, W), rng.uniform(0, H)
    for _ in range(rng.integers(3, 9)):
        d = np.hypot(dx_(gx + rng.normal(0, 38)), dy_(gy + rng.normal(0, 60))) / rng.uniform(1.5, 2.9)
        loch = 1 - stufe(.6, 1.35, d)
        farbe *= (1 - .82 * loch)[..., None]; hoehe -= 3 * loch
for _ in range(26):
    d2 = (dx_(rng.uniform(0, W)) / rng.uniform(6, 20)) ** 2 + (dy_(rng.uniform(0, H)) / rng.uniform(6, 24)) ** 2
    hoehe -= rng.uniform(1.5, 4.5) * np.exp(-d2); farbe *= (1 - .06 * np.exp(-d2))[..., None]
for _ in range(24):
    a, L = rng.normal(np.pi / 2, .75), rng.uniform(25, 120)
    p, q = dx_(rng.uniform(0, W)), dy_(rng.uniform(0, H))
    s, n = p * np.cos(a) + q * np.sin(a), -p * np.sin(a) + q * np.cos(a)
    k = np.exp(-(n / .9) ** 2) * np.clip(1 - (s / L) ** 2, 0, 1)
    dunkel = rng.random() < .6
    farbe *= (1 + (-.42 if dunkel else .16) * k)[..., None]; hoehe -= 1.6 * k
patina = gaussian_filter(rng.standard_normal((H, W)), (120, 90), mode='wrap'); patina /= patina.std()
farbe *= (1 + .06 * patina)[..., None]

# Streiflicht von links oben, dazu matter Wachsglanz auf den erhabenen Stellen
h = gaussian_filter(hoehe, .7, mode='wrap')
gx, gy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2
licht = np.clip(1 + .15 * (gx + .8 * gy), .55, 1.4)
farbe = farbe * licht[..., None] + (.035 * np.clip(licht - 1, 0, 1) * 2)[..., None]
grau = farbe.mean(2, keepdims=True)
farbe = np.clip((grau + (farbe - grau) * 1.12) * 1.2, 0, 1)
Image.fromarray((farbe * 255 + .5).astype(np.uint8)).save(sys.argv[1], quality=84, method=6)
