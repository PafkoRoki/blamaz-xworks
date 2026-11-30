# Favicon: litera X w stylu napisu bLMz - pochylenie jak w logo (dx/dy ~0,29), grube belki z poziomo scietymi
# koncami, lekko zaokraglone narozniki, waska biala szczelina tam, gdzie jedna belka przechodzi przez druga
# (jak przeciecia w "z" i "b"). Uzycie: python favicon_x.py <katalog docs>
import sys
from shapely.geometry import Polygon
from shapely import affinity

out = sys.argv[1]
H, W, w = 28.0, 26.0, 9.2                       # wysokosc jak litery logo, szerokosc, szerokosc belki (poziomo)
A = Polygon([(0, 0), (w, 0), (W, H), (W - w, H)])            # belka "\"
B = Polygon([(W - w, 0), (W, 0), (w, H), (0, H)])            # belka "/"
X = A.union(B.difference(A.buffer(0.9, join_style=2)))       # szczelina 0,9 jak biale wciecia w logo
X = affinity.skew(X, xs=-16.2, origin=(0, H))                # pochylenie w prawo (gora wysunieta), jak bLMz
X = X.buffer(-1.1).buffer(1.1)                               # zaokraglone narozniki wypukle
minx, miny, maxx, maxy = X.bounds
cx, cy = (minx + maxx) / 2, (miny + maxy) / 2; S = max(maxx - minx, maxy - miny) + 3.0

def path_of(geom):
    parts = []
    for g in getattr(geom, "geoms", [geom]):
        for ring in [g.exterior] + list(g.interiors):
            parts.append("M" + " ".join("%.2f %.2f" % p for p in list(ring.coords)[:-1]) + "Z")
    return "".join(parts)

open(out + "/favicon.svg", "w", encoding="utf-8").write(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="%.2f %.2f %.2f %.2f"><style>path{fill:#111}@media (prefers-color-scheme:dark){path{fill:#eee}}</style>'
    '<path fill-rule="evenodd" d="%s"/></svg>' % (cx - S / 2, cy - S / 2, S, S, path_of(X)))
print("favicon.svg: X, czesci", len(getattr(X, "geoms", [X])))
