#!/usr/bin/env python3
"""Descarga los precios del Ministerio para la provincia de Pontevedra (36) y los guarda en
data/combustible-36.json con el formato que lee la pestaña Combustible. Reintenta si el servicio falla (503...)."""
import csv, datetime, hashlib, http.client, io, json, os, re, subprocess, sys, time, unicodedata
import urllib.request, urllib.error

PROVINCIA = "36"  # Pontevedra
GEOPORTAL_XLS = "https://geoportalgasolineras.es/resources/files/preciosEESS_es.xls"
# API del Ministerio: dominio nuevo y antiguo. Si el filtro por provincia viene vacío o falla,
# se prueba el listado nacional y se filtra aquí. Si la API no da nada, se usa el Excel del Geoportal.
FUENTES = []
for dominio, ruta in (("energia.serviciosmin.gob.es", "ServiciosRestCarburantes"),
                      ("sedeaplicaciones.minetur.gob.es", "ServiciosRESTCarburantes")):
    base = f"https://{dominio}/{ruta}/PreciosCarburantes/EstacionesTerrestres/"
    FUENTES.append((f"{base}FiltroProvincia/{PROVINCIA}", False))
    FUENTES.append((base, True))
SALIDA = os.path.join(os.path.dirname(__file__), "..", "data", "combustible-36.json")
INTENTOS, ESPERA = 3, 10  # 3 intentos, esperando 10 s, 20 s...
CONEXION, LIMITE = 20, 60  # segundos: espera de conexión y tiempo máximo por descarga


def num(txt):
    try:
        return float(str(txt).replace(",", "."))
    except (TypeError, ValueError):
        return None


def convertir(datos):
    estaciones = []
    for e in datos.get("ListaEESSPrecio", []):
        lat, lon = num(e.get("Latitud")), num(e.get("Longitud (WGS84)"))
        if lat is None or lon is None:
            continue
        est = {
            "id": str(e.get("IDEESS", "")),
            "rotulo": (e.get("Rótulo") or "").strip().title(),
            "direccion": (e.get("Dirección") or "").strip().title(),
            "localidad": (e.get("Localidad") or "").strip().title(),
            "municipio": (e.get("Municipio") or "").strip().title(),
            "cp": str(e.get("C.P.") or "").strip(),
            "lat": lat, "lon": lon,
            "horario": (e.get("Horario") or "").strip(),
            "restringida": (e.get("Tipo Venta") or "").strip().upper() == "R",
        }
        for clave, campo in (("g95", "Precio Gasolina 95 E5"), ("diesel", "Precio Gasoleo A"),
                             ("g98", "Precio Gasolina 98 E5"), ("dieselp", "Precio Gasoleo Premium")):
            p = num(e.get(campo))
            if p:
                est[clave] = p
        if any(k in est for k in ("g95", "diesel", "g98", "dieselp")):
            estaciones.append(est)
    return {"actualizado": datos.get("Fecha", ""), "estaciones": estaciones}


def leer(url, cabeceras):
    """Descarga y devuelve el JSON; corta si tarda más de LIMITE segundos en total."""
    t0 = time.time()
    trozos, total = [], 0
    with urllib.request.urlopen(urllib.request.Request(url, headers=cabeceras), timeout=CONEXION) as r:
        while True:
            b = r.read(65536)
            if not b:
                break
            trozos.append(b)
            total += len(b)
            if time.time() - t0 > LIMITE:
                raise TimeoutError(f"descarga demasiado lenta ({total} bytes en {LIMITE} s)")
    return json.loads(b"".join(trozos).decode("utf-8-sig"))


def log(msg):
    print(msg, flush=True)  # flush: que el log de GitHub Actions salga en directo


def descargar():
    cabeceras = {"Accept": "application/json", "Accept-Language": "es-ES,es;q=0.9",
                 "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"}
    for n in range(1, INTENTOS + 1):
        for url, nacional in FUENTES:
            dominio = url.split("/")[2] + (" (listado nacional)" if nacional else "")
            t0 = time.time()
            try:
                datos = leer(url, cabeceras)
                lista = datos.get("ListaEESSPrecio") or []
                if nacional:
                    lista = [e for e in lista if str(e.get("IDProvincia", "")).strip().lstrip("0") == PROVINCIA]
                if not lista:
                    log(f"Intento {n}/{INTENTOS}: {dominio} responde ({time.time()-t0:.0f} s) pero sin gasolineras de la provincia")
                    continue
                datos["ListaEESSPrecio"] = lista
                log(f"Descarga correcta desde {dominio}: {len(lista)} estaciones ({time.time()-t0:.0f} s)")
                return datos
            except (urllib.error.URLError, TimeoutError, ValueError, ConnectionError, http.client.HTTPException) as ex:
                log(f"Intento {n}/{INTENTOS} fallido ({dominio}) tras {time.time()-t0:.0f} s: {type(ex).__name__}: {ex}")
        if n < INTENTOS:
            time.sleep(ESPERA * n)
    return None


def norm(t):
    t = unicodedata.normalize("NFD", str(t if t is not None else "")).encode("ascii", "ignore").decode()
    return " ".join(t.lower().split())


def instalar(paquete):
    try:
        __import__(paquete)
    except ImportError:
        subprocess.check_call([sys.executable, "-m", "pip", "install", "-q", "--break-system-packages", paquete])


def filas_excel(contenido):
    """Lee el fichero del Geoportal sea XLS, XLSX o CSV y devuelve una lista de filas."""
    if contenido[:4] == b"\xd0\xcf\x11\xe0":  # XLS clásico
        instalar("xlrd")
        import xlrd
        hoja = xlrd.open_workbook(file_contents=contenido).sheet_by_index(0)
        return [hoja.row_values(i) for i in range(hoja.nrows)]
    if contenido[:2] == b"PK":  # XLSX
        instalar("openpyxl")
        import openpyxl
        hoja = openpyxl.load_workbook(io.BytesIO(contenido), read_only=True, data_only=True).worksheets[0]
        return [list(f) for f in hoja.iter_rows(values_only=True)]
    try:
        texto = contenido.decode("utf-8-sig")
    except UnicodeDecodeError:
        texto = contenido.decode("latin-1")
    return list(csv.reader(io.StringIO(texto), delimiter=";"))


def desde_geoportal():
    log("Probando el Excel de precios del Geoportal...")
    try:
        req = urllib.request.Request(GEOPORTAL_XLS, headers={"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) Chrome/124.0 Safari/537.36"})
        with urllib.request.urlopen(req, timeout=LIMITE) as r:
            contenido = r.read()
        log(f"Geoportal: {len(contenido) // 1024} KB descargados")
        filas = filas_excel(contenido)
    except Exception as ex:
        log(f"Geoportal fallido: {type(ex).__name__}: {ex}")
        return None

    cab = None
    for i, f in enumerate(filas[:15]):
        celdas = [norm(c) for c in f]
        if "provincia" in celdas and any("rotulo" in c for c in celdas):
            cab = i
            break
    if cab is None:
        log("Geoportal: no encuentro la cabecera. Primeras filas: " + repr(filas[:4])[:700])
        return None
    cols = [norm(c) for c in filas[cab]]

    def col(*quiero, sin=()):
        for i, c in enumerate(cols):
            if all(q in c for q in quiero) and not any(x in c for x in sin):
                return i
        return None

    ix = {"prov": col("provincia"), "mun": col("municipio"), "loc": col("localidad"),
          "cp": col("postal") if col("postal") is not None else col("cp"),
          "dir": col("direccion"), "lon": col("longitud"), "lat": col("latitud"),
          "rot": col("rotulo"), "hor": col("horario"), "venta": col("tipo venta"),
          "g95": col("gasolina 95", "e5", sin=("premium",)), "g98": col("gasolina 98", "e5"),
          "diesel": col("gasoleo a", sin=("premium",)), "dieselp": col("gasoleo premium")}
    if None in (ix["prov"], ix["rot"], ix["lat"], ix["lon"]) or all(ix[k] is None for k in ("g95", "diesel", "g98", "dieselp")):
        log("Geoportal: faltan columnas. Cabecera encontrada: " + repr(filas[cab])[:700])
        return None

    def celda(f, k):
        i = ix[k]
        return f[i] if i is not None and i < len(f) else None

    estaciones = []
    for f in filas[cab + 1:]:
        if "pontevedra" not in norm(celda(f, "prov")):
            continue
        lat, lon = num(celda(f, "lat")), num(celda(f, "lon"))
        if lat is None or lon is None or abs(lat) > 90 or abs(lon) > 180:
            continue
        cp = celda(f, "cp")
        cp = str(int(cp)).zfill(5) if isinstance(cp, float) else re.sub(r"\.0$", "", str(cp or "").strip())
        txt = lambda k: str(celda(f, k) or "").strip()
        rot, dire, mun = txt("rot").title(), txt("dir").title(), txt("mun").title()
        est = {"id": hashlib.md5(f"{rot}|{dire}|{mun}|{cp}".encode()).hexdigest()[:8],
               "rotulo": rot, "direccion": dire, "localidad": txt("loc").title(), "municipio": mun, "cp": cp,
               "lat": lat, "lon": lon, "horario": txt("hor"), "restringida": txt("venta").upper() == "R"}
        for clave in ("g95", "diesel", "g98", "dieselp"):
            p = num(celda(f, clave))
            if p and 0.3 < p < 5:
                est[clave] = p
        if any(k in est for k in ("g95", "diesel", "g98", "dieselp")):
            estaciones.append(est)

    if len(estaciones) < 50:
        log(f"Geoportal: solo {len(estaciones)} gasolineras de Pontevedra con precio; no me fío. Cabecera: " + repr(filas[cab])[:500])
        return None

    fecha = None
    for f in filas[:cab]:
        for c in f:
            m = re.search(r"\d{1,2}/\d{1,2}/\d{4}[ T]+\d{1,2}:\d{2}(:\d{2})?", str(c))
            if m:
                fecha = m.group(0).replace("T", " ")
    if not fecha:
        try:
            import zoneinfo
            ahora = datetime.datetime.now(zoneinfo.ZoneInfo("Europe/Madrid"))
        except Exception:
            ahora = datetime.datetime.utcnow() + datetime.timedelta(hours=1)
        fecha = ahora.strftime("%d/%m/%Y %H:%M:%S")
        log("Geoportal: el fichero no trae fecha; se usa la de la descarga")
    log(f"Geoportal: {len(estaciones)} gasolineras de Pontevedra")
    return {"actualizado": fecha, "estaciones": estaciones}


def main():
    datos = descargar()
    salida = convertir(datos) if datos is not None else None
    if salida is None or not salida["estaciones"]:
        salida = desde_geoportal()
    if salida is None:
        sys.exit("Ni el Ministerio ni el Geoportal dan precios. Se mantienen los anteriores; se reintentará en la próxima ejecución.")
    os.makedirs(os.path.dirname(SALIDA), exist_ok=True)
    with open(SALIDA, "w", encoding="utf-8") as f:
        json.dump(salida, f, ensure_ascii=False, separators=(",", ":"))
    log(f"OK: {len(salida['estaciones'])} gasolineras, actualizado {salida['actualizado']}")


if __name__ == "__main__":
    main()
