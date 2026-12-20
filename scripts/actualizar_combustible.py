#!/usr/bin/env python3
"""Descarga los precios del Ministerio para la provincia de Pontevedra (36) y los guarda en
data/combustible-36.json con el formato que lee la pestaña Combustible. Reintenta si el servicio falla (503...)."""
import http.client, json, os, sys, time, urllib.request, urllib.error

BASE = "ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/"
PROVINCIA = "36"  # Pontevedra
# El Ministerio ha movido el servicio a energia.serviciosmin.gob.es; el dominio antiguo se deja de respaldo.
# Si el filtro por provincia viene vacío o falla, se descarga el listado nacional y se filtra aquí.
FUENTES = []
for dominio in ("energia.serviciosmin.gob.es", "sedeaplicaciones.minetur.gob.es"):
    FUENTES.append((f"https://{dominio}/{BASE}FiltroProvincia/{PROVINCIA}", False))
    FUENTES.append((f"https://{dominio}/{BASE}", True))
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


def main():
    datos = descargar()
    if datos is None:
        sys.exit("El Ministerio no responde. Se mantienen los precios anteriores; se reintentará en la próxima ejecución.")
    salida = convertir(datos)
    if not salida["estaciones"]:
        sys.exit("La respuesta no trae gasolineras con precio: no se guarda nada.")
    os.makedirs(os.path.dirname(SALIDA), exist_ok=True)
    with open(SALIDA, "w", encoding="utf-8") as f:
        json.dump(salida, f, ensure_ascii=False, separators=(",", ":"))
    print(f"OK: {len(salida['estaciones'])} gasolineras, actualizado {salida['actualizado']}")


if __name__ == "__main__":
    main()
