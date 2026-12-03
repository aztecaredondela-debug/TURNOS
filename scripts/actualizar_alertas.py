#!/usr/bin/env python3
"""Busca en el sumario del BOE (API oficial) disposiciones sobre las normas que vigila la Guía Técnica.
Guarda data/alertas.json. Solo stdlib. Es informativo: cada aviso enlaza al texto oficial."""
import json, re, urllib.request, urllib.error, datetime as dt
TEMAS = {
 "Electricidad (REBT)": r"baja tensi[oó]n|reglamento electrot[eé]cnico",
 "Instalaciones térmicas (RITE)": r"instalaciones t[eé]rmicas",
 "Legionela": r"legionel",
 "Protección contra incendios": r"protecci[oó]n contra incendios|seguridad en caso de incendio|c[oó]digo t[eé]cnico de la edificaci[oó]n",
 "Equipos a presión": r"equipos a presi[oó]n",
 "Gases medicinales": r"gases medicinales",
 "Autoprotección": r"autoprotecci[oó]n|norma b[aá]sica de protecci[oó]n civil",
}
RUTA = "data/alertas.json"
def sumario(dia):
    req = urllib.request.Request("https://boe.es/datosabiertos/api/boe/sumario/" + dia.strftime("%Y%m%d"),
        headers={"Accept": "application/json", "User-Agent": "mantenimiento-povisa"})
    try:
        with urllib.request.urlopen(req, timeout=60) as r: return json.load(r)
    except urllib.error.HTTPError as e:
        if e.code == 404: return None   # domingo o sin boletín
        raise
def items(o):
    if isinstance(o, dict):
        if "identificador" in o and "titulo" in o and "url_html" in o: yield o
        for v in o.values(): yield from items(v)
    elif isinstance(o, list):
        for v in o: yield from items(v)
try: previo = json.load(open(RUTA, encoding="utf-8")).get("avisos", [])
except Exception: previo = []
vistos = {a["id"]: a for a in previo}
hoy = dt.date.today(); fallos = 0
for n in range(4):
    dia = hoy - dt.timedelta(days=n)
    try: d = sumario(dia)
    except Exception: fallos += 1; continue
    for it in items(d or {}):
        for tema, rx in TEMAS.items():
            if re.search(rx, it["titulo"], re.I):
                vistos.setdefault(it["identificador"], {"id": it["identificador"], "tema": tema, "titulo": it["titulo"],
                    "fecha": dia.isoformat(), "url": it["url_html"]}); break
if fallos == 4: raise SystemExit("No se pudo consultar el BOE")
corte = (hoy - dt.timedelta(days=30)).isoformat()
avisos = sorted((a for a in vistos.values() if a["fecha"] >= corte), key=lambda a: a["fecha"], reverse=True)[:30]
json.dump({"actualizado": dt.datetime.now().strftime("%d/%m/%Y %H:%M"), "avisos": avisos}, open(RUTA, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
