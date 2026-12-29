"""Berechnet bilder/whisky.webp: glatter Tumbler mit gläsernem Berg im Boden, Whisky darüber.
Aufruf: python3 quellen/whiskyglas-erzeugen.py bilder/whisky.webp [Proben] [Kantenlänge]   (braucht bpy, numpy, scipy, Pillow)"""
import math, os, sys, tempfile
import bpy
import numpy as np
from mathutils import Vector
from PIL import Image
from scipy.ndimage import gaussian_filter

ZIEL = sys.argv[1]
PROBEN = int(sys.argv[2]) if len(sys.argv) > 2 else 300
PX = int(sys.argv[3]) if len(sys.argv) > 3 else 720
R, WAND, HOEHE, PEGEL = 1.0, .045, 2.22, 1.16
RI = R - WAND
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
S.render.engine = 'CYCLES'
S.cycles.device = 'CPU'


def berg(x, y):
    """Höhe des gläsernen Bergs über dem Boden: Gipfel mit Graten, die zum Rand auslaufen."""
    h = np.full_like(x, .13)
    #            x     y    Höhe  Breite Grate Drehung
    gipfel = [(-.22, -.10, 1.02, 1.05, 4, .15), (.42, -.02, .80, .80, 4, .75), (-.72, .10, .46, .55, 3, .4),
              (.12, -.62, .36, .50, 3, .2), (.80, -.30, .34, .45, 3, .9)]
    for k, (gx, gy, H, B, n, d) in enumerate(gipfel):
        dx, dy = x - gx, y - gy
        r, a = np.hypot(dx, dy), np.arctan2(dy, dx)
        a = a + .28 * np.sin(r * 5 + k) * np.clip(r * 2, 0, 1)
        grat = np.abs(((a + d) * n / (2 * np.pi)) % 1 - .5) * 2          # 1 = Grat, 0 = Rinne
        fein = np.abs(((a - d) * (2 * n + 1) / (2 * np.pi)) % 1 - .5) * 2
        breite = B * (.66 + .40 * grat + .10 * fein)
        t = np.clip(1 - r / breite, 0, 1)
        h = np.maximum(h, .13 + (H - .13) * t ** 1.2)
    return h


def netz(name, v, f, mat, glatt=True):
    m = bpy.data.meshes.new(name)
    m.from_pydata([tuple(map(float, p)) for p in v], [], f)
    m.validate(); m.update()
    o = bpy.data.objects.new(name, m)
    S.collection.objects.link(o)
    for p in m.polygons:
        p.use_smooth = glatt
    m.materials.append(mat)
    return o


N = 384
W = np.linspace(0, 2 * np.pi, N, endpoint=False)


def huelle(ringe):
    """Ringe aus (x, y, z)-Feldern zu einem geschlossenen Körper verbinden; Anfang und Ende sind Punkte."""
    v, f = [ringe[0]], []
    for r in ringe[1:-1]:
        v.extend(np.stack(r, 1))
    v.append(ringe[-1])
    k = len(ringe) - 2
    q = lambda i, j: 1 + i * N + j % N
    for j in range(N):
        f.append((0, q(0, j + 1), q(0, j)))
        f.append((len(v) - 1, q(k - 1, j), q(k - 1, j + 1)))
        for i in range(k - 1):
            f.append((q(i, j), q(i, j + 1), q(i + 1, j + 1), q(i + 1, j)))
    return v, f


def ring(r, z):
    return (r * np.cos(W), r * np.sin(W), np.full(N, float(z)) if np.isscalar(z) else z)


def bergringe(rmax, tiefer):
    aus = []
    for r in np.linspace(rmax, 0, 190)[:-1]:
        x, y = r * np.cos(W), r * np.sin(W)
        aus.append((x, y, berg(x, y) - tiefer))
    return aus, (0, 0, float(berg(np.zeros(1), np.zeros(1))[0]) - tiefer)


def glas(name, ior, dichte=None, farbe=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    t = m.node_tree; t.nodes.clear()
    o = t.nodes.new('ShaderNodeOutputMaterial'); g = t.nodes.new('ShaderNodeBsdfGlass')
    g.inputs['IOR'].default_value = ior; g.inputs['Roughness'].default_value = 0
    g.inputs['Color'].default_value = (1, 1, 1, 1)
    t.links.new(g.outputs[0], o.inputs['Surface'])
    if dichte:
        a = t.nodes.new('ShaderNodeVolumeAbsorption')
        a.inputs['Color'].default_value = (*farbe, 1); a.inputs['Density'].default_value = dichte
        t.links.new(a.outputs[0], o.inputs['Volume'])
    return m


def leuchte(name, staerke, farbe):
    m = bpy.data.materials.new(name); m.use_nodes = True
    t = m.node_tree; t.nodes.clear()
    o = t.nodes.new('ShaderNodeOutputMaterial'); e = t.nodes.new('ShaderNodeEmission')
    e.inputs[0].default_value = (*farbe, 1); e.inputs[1].default_value = staerke
    t.links.new(e.outputs[0], o.inputs[0])
    return m


# Glaskörper: außen hoch, runder Rand, innen hinunter zum Berg
c = .05
aussen = [ring(r, 0) for r in np.linspace(.12, R - c, 10)]
aussen += [ring(R - c + c * math.sin(a), c - c * math.cos(a)) for a in np.linspace(.2, math.pi / 2, 7)]
aussen += [ring(R, z) for z in np.linspace(.1, HOEHE - WAND / 2, 40)]
aussen += [ring(R - WAND / 2 + WAND / 2 * math.cos(a), HOEHE - WAND / 2 + WAND / 2 * math.sin(a)) for a in np.linspace(.3, math.pi, 9)]
aussen += [ring(RI, z) for z in np.linspace(HOEHE - .08, PEGEL - .05, 30)]
wandfuss = berg(RI * np.cos(W), RI * np.sin(W))
for t in np.linspace(0, 1, 14)[1:-1]:
    aussen.append((RI * np.cos(W), RI * np.sin(W), (PEGEL - .05) * (1 - t) + wandfuss * t))
b, spitze = bergringe(RI, 0)
GLAS = netz('Glas', *huelle([(0, 0, 0)] + aussen + b + [spitze]), glas('Glas', 1.5))

# Whisky: füllt den Raum über dem Berg, greift hauchdünn ins Glas, oben mit Flüssigkeitsrand
u = .006
b, spitze = bergringe(RI + u, u)
unten = [spitze] + b[::-1]
fuss = b[0][2]
seite = [((RI + u) * np.cos(W), (RI + u) * np.sin(W), fuss * (1 - t) + (PEGEL + .035) * t) for t in np.linspace(0, 1, 26)[1:]]
oben = [ring(r, PEGEL + .035 * math.exp(-(RI - r) / .035)) for r in np.concatenate([np.linspace(RI - .004, RI - .15, 14), np.linspace(.78, .05, 20)])]
WHISKY = netz('Whisky', *huelle(unten + seite + oben + [(0, 0, PEGEL)]), glas('Whisky', 1.36, 1.5, (.92, .46, .04)))
for o in (GLAS, WHISKY):
    bm = o.data
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(False)


def tafel(name, ort, ziel, bx, by, staerke, farbe):
    v = [(-bx, -by, 0), (bx, -by, 0), (bx, by, 0), (-bx, by, 0)]
    o = netz(name, v, [(0, 1, 2, 3)], leuchte(name, staerke, farbe))
    o.location = ort
    o.rotation_euler = (Vector(ziel) - Vector(ort)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = False
    return o


# Tisch: dunkles Holz mit warmem Lichtfleck hinter dem Glas, für die Kamera selbst unsichtbar
m = bpy.data.materials.new('Tisch'); m.use_nodes = True
t = m.node_tree; t.nodes.clear()
n = t.nodes.new
aus, em = n('ShaderNodeOutputMaterial'), n('ShaderNodeEmission')
geo, verl, kurve, wellen, mul = n('ShaderNodeNewGeometry'), n('ShaderNodeVectorMath'), n('ShaderNodeValToRGB'), n('ShaderNodeTexNoise'), n('ShaderNodeMath')
verl.operation = 'DISTANCE'; verl.inputs[1].default_value = (.1, 1.5, 0)
t.links.new(geo.outputs['Position'], verl.inputs[0])
skala = n('ShaderNodeMath'); skala.operation = 'DIVIDE'; skala.inputs[1].default_value = 4.2
t.links.new(verl.outputs['Value'], skala.inputs[0]); t.links.new(skala.outputs[0], kurve.inputs[0])
k = kurve.color_ramp.elements
k[0].position, k[0].color = 0, (1.5, .62, .13, 1)
k[1].position, k[1].color = 1, (.012, .006, .003, 1)
z = kurve.color_ramp.elements.new(.42); z.color = (.55, .20, .035, 1)
z = kurve.color_ramp.elements.new(.70); z.color = (.05, .022, .009, 1)
dehn = n('ShaderNodeVectorMath'); dehn.operation = 'MULTIPLY'; dehn.inputs[1].default_value = (5, .5, 1)
t.links.new(geo.outputs['Position'], dehn.inputs[0]); t.links.new(dehn.outputs[0], wellen.inputs['Vector'])
wellen.inputs['Scale'].default_value = 1.6; wellen.inputs['Detail'].default_value = 5
mul.operation = 'MULTIPLY_ADD'; mul.inputs[1].default_value = 7; mul.inputs[2].default_value = -2.6; mul.use_clamp = False
t.links.new(wellen.outputs[0], mul.inputs[0])
t.links.new(kurve.outputs[0], em.inputs[0]); t.links.new(mul.outputs[0], em.inputs[1]); t.links.new(em.outputs[0], aus.inputs[0])
tisch = netz('Tisch', [(-14, -14, -.01), (14, -14, -.01), (14, 14, -.01), (-14, 14, -.01)], [(0, 1, 2, 3)], m)
tisch.visible_camera = False

warm, gold = (1, .74, .42), (1, .60, .22)
tafel('Laterne', (2.6, 5.2, 2.7), (0, 0, .8), .55, .9, 16, gold)
tafel('Fenster', (-3.8, 2.4, 3.0), (0, 0, 1), .30, 1.5, 15, warm)
tafel('Streif', (4.0, .2, 2.2), (0, 0, 1), .14, 1.5, 15, warm)
tafel('Vorn', (-2.4, -4.2, 4.6), (0, 0, .8), .5, .5, 9, warm)
for i, (tx, tz, tb) in enumerate([(-2.3, 2.3, .10), (-1.2, 2.1, .07), (-.2, 2.5, .08), (.8, 2.2, .10), (1.9, 2.4, .09), (3.0, 2.2, .07)]):
    tafel(f'Kerze{i}', (tx, 5.4, tz), (0, 0, .5), tb, .55, 13, (1, .52, .13))
tafel('Decke', (.3, 1.4, 6.5), (0, 0, 0), .9, .5, 7, warm)
S.world = bpy.data.worlds.new('W'); S.world.use_nodes = True
S.world.node_tree.nodes['Background'].inputs[0].default_value = (.018, .010, .006, 1)

cam = bpy.data.objects.new('K', bpy.data.cameras.new('K')); S.collection.objects.link(cam); S.camera = cam
neig, weit, mitte = math.radians(15), 11.5, Vector((0, 0, 1.03))
cam.location = mitte + weit * Vector((0, -math.cos(neig), math.sin(neig)))
cam.rotation_euler = (mitte - cam.location).to_track_quat('-Z', 'Y').to_euler()
cam.data.lens = 36 / (2 * 1.42) * weit

S.render.resolution_x = S.render.resolution_y = PX
S.render.film_transparent = True
S.view_settings.view_transform = 'Raw'
S.render.image_settings.file_format = 'OPEN_EXR'; S.render.image_settings.color_depth = '32'
S.cycles.max_bounces = 40; S.cycles.transmission_bounces = 40; S.cycles.glossy_bounces = 16
S.cycles.caustics_reflective = S.cycles.caustics_refractive = True
S.cycles.sample_clamp_indirect = 12
S.cycles.use_adaptive_sampling = True; S.cycles.adaptive_threshold = .008
ordner = tempfile.mkdtemp()


def rechne(name, proben, rauschfrei):
    S.cycles.samples, S.cycles.use_denoising = proben, rauschfrei
    S.render.filepath = os.path.join(ordner, name + '.exr')
    bpy.ops.render.render(write_still=True)
    b = bpy.data.images.load(S.render.filepath); b.colorspace_settings.name = 'Non-Color'
    p = np.empty(PX * PX * 4, np.float32); b.pixels.foreach_get(p)
    return p.reshape(PX, PX, 4)[::-1]


bild = rechne('glas', PROBEN, True)
GLAS.hide_render = True                                 # Umriss des Whiskys für die Deckkraft
WHISKY.data.materials[0] = leuchte('Maske', 1, (1, 1, 1))
voll = gaussian_filter(rechne('maske', 16, False)[..., 3], PX / 480)

rgb, deck = np.clip(bild[..., :3], 0, None), bild[..., 3]
rgb = 1 - np.exp(-1.25 * rgb)                           # weiche Lichter wie auf Film
rgb = np.where(rgb <= .0031308, 12.92 * rgb, 1.055 * rgb ** (1 / 2.4) - .055)
# Über dem Whisky ist das Glas klar: nur seine Lichter decken, der Tisch der App scheint durch
hell = rgb.max(2)
klar = np.clip(hell * 1.02, .05, 1)
fuss = 1 - np.clip((np.mgrid[0:PX, 0:PX][0] / PX - .70) / .06, 0, 1)   # unter dem Whisky bleibt der Glasboden deckend
anteil = np.maximum(voll, 1 - fuss)
a = (klar * (1 - anteil) + anteil * .97)
farbe = np.where((anteil < .999)[..., None], rgb / np.maximum(klar, 1e-3)[..., None] * (1 - anteil[..., None]) + rgb * anteil[..., None], rgb)
a = a * deck
# Schatten und goldener Lichtschein auf dem Tisch
yy, xx = np.mgrid[0:PX, 0:PX] / PX - .5
bod = (1.03 * math.cos(neig)) / 2.84
d = np.hypot(xx / (1 / 2.84), (yy - bod) / (math.sin(neig) / 2.84))
schatten = .62 * np.exp(-np.clip(d - .93, 0, None) ** 2 / .018)
sch = np.hypot((xx + .03) / .30, (yy - bod - .085) / .055)
schein = .55 * np.exp(-sch ** 2 * 1.5) * (.75 + .25 * np.sin(xx * 95 + 2 * np.sin(xx * 31)))
ua = 1 - (1 - schatten) * (1 - schein)
uf = (schein[..., None] * np.array([1, .60, .20])) / np.maximum(ua, 1e-4)[..., None]
ga = a + ua * (1 - a)
gf = (farbe * a[..., None] + uf * (ua * (1 - a))[..., None]) / np.maximum(ga, 1e-4)[..., None]
raus = np.dstack([np.clip(gf, 0, 1), np.clip(ga, 0, 1)])
Image.fromarray((raus * 255 + .5).astype(np.uint8), 'RGBA').resize((480, 480), Image.LANCZOS).save(ZIEL, quality=88, method=6)
