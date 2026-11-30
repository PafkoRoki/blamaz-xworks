# Logo bLMz: eksport CAD (332 trojkaty) -> jeden czysty kontur bez podzialow (suma figur, shapely).
# Uzycie: python logo_kontur.py <wej.svg> <katalog docs>   -> logo.svg, favicon.svg
import re, sys, os
from shapely.geometry import Polygon, LineString
from shapely.ops import unary_union
from shapely import affinity

src, out = sys.argv[1], sys.argv[2]
svg = open(src, encoding="utf-8").read()

def polys(d):
    toks = re.findall(r"[MmLlHhVvZz]|-?\d*\.?\d+(?:e-?\d+)?", d)
    i, cmd, x, y, sx, sy, cur, res = 0, None, 0.0, 0.0, 0.0, 0.0, [], []
    num = lambda: float(toks[i])
    while i < len(toks):
        t = toks[i]
        if t.isalpha():
            cmd = t; i += 1
            if cmd in "Zz":
                if len(cur) >= 2: res.append(cur)
                cur = []; x, y = sx, sy
            continue
        if cmd in "Mm":
            nx, ny = float(toks[i]), float(toks[i + 1]); i += 2
            if cmd == "m" and cur: nx, ny = x + nx, y + ny
            elif cmd == "m": nx, ny = (x + nx, y + ny) if res else (nx, ny)
            if len(cur) >= 2: res.append(cur)
            x, y, sx, sy = nx, ny, nx, ny; cur = [(x, y)]
            cmd = "l" if cmd == "m" else "L"
        elif cmd in "Ll":
            nx, ny = float(toks[i]), float(toks[i + 1]); i += 2
            x, y = (x + nx, y + ny) if cmd == "l" else (nx, ny); cur.append((x, y))
        elif cmd in "Hh":
            v = float(toks[i]); i += 1; x = x + v if cmd == "h" else v; cur.append((x, y))
        elif cmd in "Vv":
            v = float(toks[i]); i += 1; y = y + v if cmd == "v" else v; cur.append((x, y))
        else:
            i += 1
    if len(cur) >= 2: res.append(cur)
    return res

geoms = []
for d in re.findall(r'\sd="([^"]+)"', svg):
    for p in polys(d.strip()):
        # oryginal = wypelnienie + obrys 0,2 z zaokraglonymi laczeniami -> buffer(0,1, round)
        # figury o zerowym polu (np. znak (R) rysowany samymi liniami) -> pogrubiona linia
        g = Polygon(p) if len(p) >= 3 else None
        if g is not None and not g.is_valid: g = g.buffer(0)
        g = g.buffer(0.1) if g is not None and g.area > 1e-4 else LineString(p + [p[0]] if len(p) > 2 else p).buffer(0.1)
        geoms.append(g)
# znak (R): w oryginale zywy tekst (Montserrat 700, 8 px, x 159,788, linia bazowa 5,624) -> kontur glifu
try:
    from fontTools.ttLib import TTFont
    from fontTools.varLib.instancer import instantiateVariableFont
    from fontTools.pens.recordingPen import RecordingPen
    f = instantiateVariableFont(TTFont(next(p for p in (os.path.expandvars(r'%LOCALAPPDATA%/Microsoft/Windows/Fonts/Montserrat-VariableFont_wght.ttf'), 'C:/Windows/Fonts/Montserrat-VariableFont_wght.ttf') if os.path.exists(p))), {"wght": 700})
    gs = f.getGlyphSet(); rp = RecordingPen(); gs[f.getBestCmap()[ord("®")]].draw(rp)
    k = 8.0 / f["head"].unitsPerEm; T = lambda q: (159.788 + q[0] * k, 5.624 - q[1] * k)
    kont, cur, last = [], [], None
    for op, args in rp.value:
        if op == "moveTo": cur = [T(args[0])]; last = args[0]
        elif op == "lineTo": cur.append(T(args[0])); last = args[0]
        elif op in ("qCurveTo", "curveTo"):
            pts = [last] + list(args)
            for j in range(1, 13):                      # przyblizenie krzywej lamana
                t = j / 12; a = pts
                while len(a) > 1: a = [((1 - t) * a[i][0] + t * a[i + 1][0], (1 - t) * a[i][1] + t * a[i + 1][1]) for i in range(len(a) - 1)]
                cur.append(T(a[0]))
            last = args[-1]
        elif op in ("closePath", "endPath"):
            if len(cur) >= 3: kont.append(Polygon(cur).buffer(0))
            cur = []
    reg = None
    for c in kont: reg = c if reg is None else reg.symmetric_difference(c)
    if reg is not None: geoms.append(reg); print("znak (R) dodany, pole", round(reg.area, 2))
except Exception as e:
    print("UWAGA: znak (R) pominiety:", e)
u = unary_union(geoms)
u = u.buffer(0.02).buffer(-0.02).simplify(0.004)   # zamknij mikroszczeliny
print("figur:", len(geoms), "-> czesci:", len(getattr(u, "geoms", [u])), "pole:", round(u.area, 2))

def path_of(geom):
    parts = []
    for g in getattr(geom, "geoms", [geom]):
        for ring in [g.exterior] + list(g.interiors):
            c = list(ring.coords)[:-1]
            parts.append("M" + " ".join("%.2f %.2f" % (px, py) for px, py in c) + "Z")
    return "".join(parts)

minx, miny, maxx, maxy = u.bounds
d = path_of(u)
W, H = 165.74, 28.06
open(out + "/logo.svg", "w", encoding="utf-8").write(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %.2f %.2f"><path fill="#000" fill-rule="evenodd" d="%s"/></svg>' % (W, H, d))
# favicon: caly napis bLMz wysrodkowany w kwadracie (wg zyczenia), kolor wg motywu przegladarki
S = W + 2.0; y0 = (H - S) / 2
open(out + "/favicon.svg", "w", encoding="utf-8").write(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 %.2f %.2f %.2f"><style>path{fill:#111}@media (prefers-color-scheme:dark){path{fill:#eee}}</style>'
    '<path fill-rule="evenodd" d="%s"/></svg>' % (y0, S, S, d))
print("logo.svg / favicon.svg zapisane, bbox", [round(v, 2) for v in (minx, miny, maxx, maxy)])
