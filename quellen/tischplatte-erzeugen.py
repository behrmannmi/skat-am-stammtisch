"""Erzeugt bilder/tisch.webp aus einer echten Holzaufnahme: "Brown Planks 08" von Poly Haven (CC0).
Vorlage: brown_planks_08_diff_2k.jpg, https://polyhaven.com/a/brown_planks_08
Aufruf: python3 quellen/tischplatte-erzeugen.py brown_planks_08_diff_2k.jpg bilder/tisch.webp   (braucht numpy, scipy, Pillow)"""
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

bild = np.asarray(Image.open(sys.argv[1]).convert('RGB').transpose(Image.Transpose.ROTATE_270), np.float32) / 255
hell = bild @ np.array([.3, .59, .11], np.float32)
# große helle und dunkle Flecken ausgleichen, Maserung und Risse betonen; bleibt nahtlos kachelbar
grob = gaussian_filter(hell, 90, mode='wrap')
hell = hell - .72 * (grob - grob.mean())
hell = hell + .75 * (hell - gaussian_filter(hell, 14, mode='wrap'))
lo, hi = np.percentile(hell, [1.2, 98.8])
t = np.clip((hell - lo) / (hi - lo), 0, 1.08)
# vergrautes Holz auf geölten, honigbraunen Ton umfärben, Farbunterschiede der Aufnahme behalten
stufen = np.array([0, .18, .42, .68, 1, 1.1])
toene = np.array([[26, 12, 5], [74, 38, 15], [130, 74, 30], [172, 107, 48], [214, 150, 80], [226, 168, 98]]) / 255
holz = np.stack([np.interp(t, stufen, toene[:, i]) for i in range(3)], 2)
ton = bild / np.maximum(bild.mean(2, keepdims=True), .02)
holz = np.clip(holz * (1 + .8 * (ton / ton.mean((0, 1)) - 1)), 0, 1)
# Stöße der acht Bohlen: der Verfärbung in der Aufnahme folgen und als offene, abgerundete Fuge abdunkeln
rot = gaussian_filter(bild[..., 0] / (bild[..., 2] + .05), (25, 3), mode='wrap')
B = rot.shape[1]
rng = np.random.default_rng(4)
for x in (85, 357, 601, 868, 1194, 1449, 1697, 1899):
    lauf = x - 12 + rot[:, x - 12:x + 13].argmax(1).astype(np.float32)
    lauf = gaussian_filter(lauf, 40, mode='wrap')
    rauh = gaussian_filter(rng.standard_normal(B), 9, mode='wrap'); rauh /= rauh.std()
    weit = gaussian_filter(rng.standard_normal(B), 130, mode='wrap'); weit /= weit.std()
    halb = np.clip(3.0 + 1.0 * weit + .5 * rauh, 1.2, 6)[:, None]
    d = np.abs(np.arange(B)[None, :] - (lauf + .5 * rauh)[:, None])
    fuge = 1 / (1 + np.exp(np.clip((d - halb) / .8, -50, 50)))
    kante = np.exp(-np.clip(d - halb, 0, None) / 9)
    holz = holz * (1 - .42 * kante)[..., None] * (1 - .88 * fuge)[..., None]
Image.fromarray((holz * 255).astype(np.uint8)).resize((1400, 1400), Image.LANCZOS).save(sys.argv[2], quality=74, method=6)
