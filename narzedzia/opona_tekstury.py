# Tekstury bokow opon: Maxxis DTH 26x2.15 (tanwall i czarna), CST Jack Rabbit 26x2.1 (czarna, bialy napis)
# w ukladzie tekstur Billy Bonkers z konfiguratora:
#   8192 x 256 px, u = kat wokol osi kola (napis lustrzany w obrazie, na kole czyta sie poprawnie),
#   v: gorny wiersz = zewnetrzny promien 313,1 mm, dolny = 285,3 mm (ramy/giant-terrago/tekstury/opona_bok.json).
# Rozdzielczosc NIEkwadratowa: poziomo ok. 0,230 mm/px (obwod przy r~300), pionowo 0,108 mm/px -> napisy skalowane osobno.
# Napisy i kolory odczytane ze zdjec uzytkownika [ZDJECIE]; wymiary liter zalozone [ZAL.].
# Uruchomienie: python opona_tekstury.py  -> docs/tekstury/opona_dth_tan.webp, opona_dth_czarna.webp, opona_jackrabbit.webp
import os, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "docs", "tekstury")
W, H = 8192, 256
MM_X, MM_Y = 0.230, 0.1083          # mm na piksel poziomo / pionowo
FONTS = r"C:\Windows\Fonts"
F_MAXXIS = os.path.join(FONTS, "ariblk.ttf")      # gruby bezszeryfowy, pochylony recznie jak logo MAXXIS [ZAL.]
F_DTH = os.path.join(FONTS, "OLDENGL.TTF")        # gotyk jak logo "dth" [ZDJECIE]
F_TXT = os.path.join(FONTS, "arialbd.ttf")

# pasy (wiersze) [ZDJECIE z boku, przeliczone: stopka 279,5 mm <-> wewn. krawedz, zewn. 333 mm <-> obrys opony]:
# karmelowy bok od ok. 294,5 mm do bieznika (~316 mm, tekstura konczy sie na 313,1 -> wyzej czarny korpus),
# ponizej czarny pas stopki (widoczny nad obrecza ok. 8 mm)
PAS_OD, PAS_DO = 0, 172

def stempel(tekst, font, wys_mm, kolor, pochyl=0.0, obrys=None, obrys_px=0, odstep=0.0, szer_mm=None):
    # napis renderowany w kwadratowych pikselach, potem przeskalowany do anizotropowej siatki tekstury i odbity;
    # odstep = dodatkowy rozstaw liter (czesc wysokosci fontu), szer_mm = wymuszona dlugosc napisu wzdluz obwodu
    f = ImageFont.truetype(font, 200)
    x0, y0, x1, y1 = f.getbbox(tekst, stroke_width=obrys_px)
    pad = 40; dod = int(odstep * 200) * (len(tekst) - 1)
    im = Image.new("RGBA", (x1 - x0 + dod + 2 * pad + int(abs(pochyl) * (y1 - y0)), y1 - y0 + 2 * pad), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    x = pad - x0
    for ch in (tekst if odstep else [tekst]):
        d.text((x, pad - y0), ch, font=f, fill=kolor, stroke_width=obrys_px, stroke_fill=obrys)
        x += f.getlength(ch) + int(odstep * 200)
    if pochyl:
        im = im.transform(im.size, Image.AFFINE, (1, pochyl, -pochyl * im.size[1], 0, 1, 0), Image.BICUBIC)
    im = im.crop(im.getbbox())
    h_px = wys_mm / MM_Y
    w_px = (szer_mm if szer_mm else im.size[0] / im.size[1] * wys_mm) / MM_X
    return ImageOps.mirror(im.resize((max(1, round(w_px)), max(1, round(h_px))), Image.LANCZOS))

def odznaka_exo(wys_mm):
    # znaczek EXO PROTECTION: bialy prostokat z czerwona ramka [ZDJECIE]
    s = 8; w, h = 34 * s, 22 * s
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, w - 1, h - 1), fill=(245, 245, 240, 255), outline=(200, 30, 35, 255), width=2 * s)
    d.text((w / 2, h * 0.38), "EXO", font=ImageFont.truetype(F_MAXXIS, 9 * s), fill=(20, 20, 22, 255), anchor="mm")
    d.text((w / 2, h * 0.78), "PROTECTION", font=ImageFont.truetype(F_TXT, 4 * s), fill=(200, 30, 35, 255), anchor="mm")
    return ImageOps.mirror(im.resize((round(34 / 22 * wys_mm / MM_X), round(wys_mm / MM_Y)), Image.LANCZOS))

def tekstura(bok, napis, logo, logo_obrys, nazwa):
    random.seed(7)
    im = Image.new("RGB", (W, H), (20, 20, 21))
    d = ImageDraw.Draw(im)
    d.rectangle((0, PAS_OD, W, PAS_DO), fill=bok)
    # lekka faktura gumy
    szum = Image.effect_noise((W, H), 9).convert("L")
    im = Image.composite(im, Image.blend(im, Image.merge("RGB", (szum,) * 3), 0.06), Image.new("L", (W, H), 200))
    im = im.filter(ImageFilter.GaussianBlur(0.6))
    sr = 76                                  # srodek pasa widocznego na kole (~305 mm)

    def wklej(st, u, v=sr):
        x = round(u * W - st.size[0] / 2) % W; y = round(v - st.size[1] / 2)
        for dx in (0, -W):
            im.paste(st, (x + dx, y), st)

    # jeden szeroki napis MAXXIS (wys. ok. 11 mm, dl. ok. 135 mm po obwodzie) [ZDJECIE z boku]
    m = stempel("MAXXIS", F_MAXXIS, 11.0, napis, pochyl=0.18, odstep=0.16, szer_mm=135)
    G, D = 0.25, 0.75                        # u=0,25: gora kola (th=90 st.) po obu stronach; naprzeciwko dol
    wklej(m, G)
    # naprzeciwko mala grupa: dth | 26X2.15 / 80 PSI | EXO (ok. 100 mm po obwodzie) [ZDJECIE]
    dth = stempel("dth", F_DTH, 13.0, logo, obrys=logo_obrys, obrys_px=7)
    roz = stempel("26X2.15", F_TXT, 3.2, napis); psi = stempel("80 PSI", F_TXT, 3.2, napis)
    exo = odznaka_exo(10.0)
    du = lambda px: px / W                   # obraz jest lustrem -> kolejnosc czytania odwrocona w u
    wklej(dth, D + du(150)); wklej(roz, D, sr - 20); wklej(psi, D, sr + 20); wklej(exo, D - du(140))
    p = os.path.join(OUT, nazwa)
    im.save(p, quality=88, method=6); print(p, im.size)

tekstura((176, 122, 78), (16, 16, 17, 255), (92, 108, 128, 255), (236, 236, 232, 255), "opona_dth_tan.webp")
tekstura((22, 22, 23), (168, 170, 174, 255), (120, 124, 130, 255), (210, 210, 206, 255), "opona_dth_czarna.webp")

def jackrabbit(nazwa):
    # CST Jack Rabbit: caly bok czarny, duzy bialy napis CST JACK RABBIT (grube, szerokie litery) [ZDJECIE];
    # jeden napis u gory kola; wys. liter ok. 14 mm, dl. napisu ok. 240 mm po obwodzie [ZAL. ze zdjecia]
    im = Image.new("RGB", (W, H), (21, 21, 22))
    szum = Image.effect_noise((W, H), 9).convert("L")
    im = Image.blend(im, Image.merge("RGB", (szum,) * 3), 0.03).filter(ImageFilter.GaussianBlur(0.6))
    st = stempel("CST JACK RABBIT", F_MAXXIS, 14.0, (236, 236, 233, 255), pochyl=0.08, odstep=0.04, szer_mm=240)
    sr = 112                                 # srodek widocznego boku (~301 mm: od obreczy 286 do bieznika ~316)
    x = round(0.25 * W - st.size[0] / 2); y = round(sr - st.size[1] / 2)   # u=0,25: gora kola
    im.paste(st, (x, y), st)
    p = os.path.join(OUT, nazwa)
    im.save(p, quality=88, method=6); print(p, im.size)

jackrabbit("opona_jackrabbit.webp")
