# Arkusz "xBiking" / CZESCI -> docs/ekwipunek.json (ekwipunek na stronie: NA STANIE x N / WIZJA).
# Wejscie: zrzut zakresu CZESCI!A1:L (JSON {"values": [[naglowki], [wiersz], ...]}), np. z connectora Google Sheets.
# Do repo trafiaja TYLKO pola publiczne: model 3D, nazwa czesci, liczba sztuk. Koszt, kupujacy, inwestorzy - nigdy.
# Uruchomienie: python narzedzia/ekwipunek.py <zrzut.json>
import json, sys, os, datetime

GRUPY = {"Kierownica": "kierownica", "Mostek": "mostek"}     # kategoria w arkuszu -> grupa na stronie (na razie kokpit)
NA_STANIE = {"Na stanie"}                                    # statusy liczone jako dostepne sztuki

dane = json.load(open(sys.argv[1], encoding="utf-8"))
wiersze = dane.get("values") or dane["content"]["values"]
nag = wiersze[0]
kol = {n: nag.index(n) for n in ("ID", "Kategoria", "Część", "Status", "Model 3D")}
pole = lambda w, n: (w[kol[n]] if kol[n] < len(w) else "").strip()

wynik = {"zrodlo": "arkusz xBiking / CZĘŚCI", "data": datetime.date.today().isoformat(),
         "czesci": {g: {} for g in GRUPY.values()}, "bez_modelu": {g: [] for g in GRUPY.values()}}
for w in wiersze[1:]:
    g = GRUPY.get(pole(w, "Kategoria"))
    if not g or pole(w, "Status") not in NA_STANIE:
        continue
    m = pole(w, "Model 3D")
    if not m:
        wynik["bez_modelu"][g].append({"id": pole(w, "ID"), "nazwa": pole(w, "Część")})
        continue
    c = wynik["czesci"][g].setdefault(m, {"nazwy": [], "sztuk": 0})
    c["sztuk"] += 1
    if pole(w, "Część") not in c["nazwy"]:
        c["nazwy"].append(pole(w, "Część"))

wyj = os.path.join(os.path.dirname(__file__), "..", "docs", "ekwipunek.json")
json.dump(wynik, open(wyj, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(json.dumps(wynik, ensure_ascii=False, indent=1))
