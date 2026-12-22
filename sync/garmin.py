"""Trae de Garmin (vía intervals.icu) el descanso y las actividades a Supabase.

Variables: SUPABASE_URL, SUPABASE_SERVICE_KEY, INTERVALS_API_KEY, COACH_EMAIL
Quita duplicados (p. ej. la misma salida grabada con el Edge y con el reloj) y apunta de dónde salen los
vatios: "kickr" (rodillo) o "sram" (potenciómetro). No son comparables entre sí.
"""
import datetime as dt
import os

import detalle

API = "https://intervals.icu/api/v1/athlete/0"
DIAS = 45
ACT = "https://intervals.icu/api/v1/activity"
MAX_DETALLES = 250  # por ejecución; lo que falte entra en la siguiente
DIAS_PRIMERA = 400  # la primera vez, un año largo: así funcionan las vistas de 6 y 12 meses


def _ini(a):
    return dt.datetime.fromisoformat(a["start_date"].replace("Z", "+00:00"))


def _dur(a):
    return a.get("elapsed_time") or a.get("moving_time") or 0


def deporte(a):
    t = a.get("type") or ""
    return next((d for d in ("Ride", "Run", "Swim") if d in t), t)


def vatios_de(a):
    if deporte(a) != "Ride" or not a.get("icu_average_watts"):
        return None
    garmin = "garmin" in (a.get("device_name") or a.get("source") or "").lower()
    return "kickr" if a.get("type") == "VirtualRide" and not garmin else "sram"


def _prioridad(a):
    """Entre dos copias de la misma sesión: rodillo (Zwift/Rouvy) > Edge > reloj; después, la que tiene pulso."""
    ap = (a.get("device_name") or "").lower()
    return (vatios_de(a) == "kickr", deporte(a) == "Ride" and "edge" in ap, bool(a.get("average_heartrate")), _dur(a))


def misma_sesion(a, b):
    """Mismo deporte y se solapan en más de la mitad de la más corta."""
    i, f = _ini(a), _ini(a) + dt.timedelta(seconds=_dur(a))
    j, g = _ini(b), _ini(b) + dt.timedelta(seconds=_dur(b))
    return deporte(a) == deporte(b) and (min(f, g) - max(i, j)).total_seconds() > 0.5 * max(1, min(_dur(a), _dur(b)))


def sin_duplicados(acts):
    quedan = []
    for a in sorted(acts, key=_prioridad, reverse=True):
        if not any(misma_sesion(a, b) for b in quedan):
            quedan.append(a)
    return sorted(quedan, key=_ini)


def copias(todas, filas):
    """Ids de las grabaciones repetidas que no se han elegido."""
    return sorted({int(str(a["id"]).lstrip("i")) for a in todas} - {f["id"] for f in filas})


def fila_actividad(a):
    return {"id": int(str(a["id"]).lstrip("i")), "fuente": "garmin", "fecha": a["start_date"], "tipo": a.get("type"),
            "nombre": a.get("name"), "duracion_s": a.get("moving_time"), "distancia_m": a.get("distance"),
            "desnivel_m": a.get("total_elevation_gain"), "potencia_media": a.get("icu_average_watts"),
            "potencia_norm": a.get("icu_weighted_avg_watts"), "fc_media": a.get("average_heartrate"),
            "fc_max": a.get("max_heartrate"), "carga": a.get("icu_training_load"),
            "raw": {"start_date_local": a.get("start_date_local"), "vatios": vatios_de(a), "aparato": a.get("device_name")}}


def fila_descanso(d):
    if not (d.get("hrv") or d.get("restingHR") or d.get("sleepSecs")):
        return None
    return {"fecha": d["id"], "sueno_score": round(d["sleepScore"]) if d.get("sleepScore") else None,
            "sueno_horas": round(d["sleepSecs"] / 3600, 2) if d.get("sleepSecs") else None,
            "vfc": d.get("hrv"), "fc_reposo": d.get("restingHR")}  # sin raw: ahí está el estrés del historial


def poner_detalle(actividades, filas, hechos, perf, pedir_act):
    """Añade raw.detalle a cada bici, carrera y natación. Si una falla, se reintenta en la próxima sincronización."""
    nuevos = 0
    for a, f in sorted(zip(actividades, filas), key=lambda x: x[1]["fecha"], reverse=True):
        d = hechos.get(f["id"])
        if deporte(a) not in ("Ride", "Run", "Swim"):
            continue
        if not (d and d.get("v") == detalle.VERSION and d.get("dur") == a.get("moving_time")) and nuevos < MAX_DETALLES:
            try:
                tramos = pedir_act(a["id"], "intervals").get("icu_intervals")
                canales = {c["type"]: c["data"] for c in pedir_act(a["id"], f"streams.json?types={detalle.CANALES}")}
                d = detalle.calcular(a, deporte(a), tramos, canales, perf.get("ftp"), perf.get("zonasFC"))
                nuevos += 1
            except Exception as e:  # sin nombres ni datos: los registros de GitHub son públicos
                print(f"  un detalle no se pudo calcular ({type(e).__name__})")
        if d:
            f["raw"]["detalle"] = d
    return nuevos


def main():
    from comun import URL, _cab, ahora, comprobar_entorno, guardar, leer, perfil, peticion, usuario_por_email
    comprobar_entorno("INTERVALS_API_KEY", "COACH_EMAIL")
    u = usuario_por_email(os.environ["COACH_EMAIL"])
    if not u:
        raise SystemExit("No encuentro el usuario de COACH_EMAIL en Supabase")
    hoy = dt.date.today()
    corte = (hoy - dt.timedelta(days=DIAS + 15)).isoformat()
    antiguas = leer("actividades", f"user_id=eq.{u['id']}&fecha=lt.{corte}&select=id&limit=1")
    # Si queda algún entreno antiguo sin detalle, se vuelve a mirar el año entero hasta completarlos
    inicio = (hoy - dt.timedelta(days=DIAS_PRIMERA - 1)).isoformat()
    sin_detalle = leer("actividades", f"user_id=eq.{u['id']}&fecha=gte.{inicio}&raw->detalle=is.null"
                       "&fuente=eq.garmin&or=(tipo.like.*Ride*,tipo.like.*Run*,tipo.like.*Swim*)&select=id&limit=1")
    dias = DIAS if antiguas and not sin_detalle else DIAS_PRIMERA

    def pedir(que):
        r = peticion("GET", f"{API}/{que}", auth=("API_KEY", os.environ["INTERVALS_API_KEY"]),
                     params={"oldest": (hoy - dt.timedelta(days=dias)).isoformat(), "newest": hoy.isoformat()})
        r.raise_for_status()
        return r.json()

    def pedir_act(ident, que):
        r = peticion("GET", f"{ACT}/{ident}/{que}", auth=("API_KEY", os.environ["INTERVALS_API_KEY"]))
        if r.status_code == 404:  # no tiene ese dato: se guarda lo que haya y no se vuelve a pedir
            return {} if que == "intervals" else []
        r.raise_for_status()
        return r.json()

    noches = [f for f in map(fila_descanso, pedir("wellness")) if f]
    todas = pedir("activities")
    unicas = sin_duplicados(todas)
    acts = [fila_actividad(a) for a in unicas]
    # El detalle se calcula una vez por entreno y se conserva (guardar reemplaza todo raw)
    desde = (hoy - dt.timedelta(days=DIAS_PRIMERA + 5)).isoformat()
    hechos = {f["id"]: f["d"] for f in leer(
        "actividades", f"user_id=eq.{u['id']}&fecha=gte.{desde}&select=id,d:raw->detalle&raw->detalle=not.is.null")}
    nuevos = poner_detalle(unicas, acts, hechos, perfil(u["id"]), pedir_act)
    guardar("oura_diario", [{**f, "user_id": u["id"], "actualizado": ahora()} for f in noches], "user_id,fecha")
    guardar("actividades", [{**f, "user_id": u["id"]} for f in acts], "user_id,id")
    # Una copia que ya se guardó otro día puede perder ahora (p. ej. llega después la de Zwift): se retira
    for i in copias(todas, acts):
        peticion("DELETE", f"{URL}/rest/v1/actividades?user_id=eq.{u['id']}&id=eq.{i}", headers=_cab()).raise_for_status()
    # Si un entreno cargado del archivo histórico llega ahora de verdad (p. ej. al conectar Zwift), manda el nuevo
    desde = (hoy - dt.timedelta(days=dias)).isoformat()
    for v in leer("actividades", f"user_id=eq.{u['id']}&fuente=eq.historial&fecha=gte.{desde}&select=id,fecha,tipo,duracion_s"):
        h = {"start_date": v["fecha"], "type": v["tipo"], "elapsed_time": v["duracion_s"]}
        if any(misma_sesion(h, a) for a in unicas):
            peticion("DELETE", f"{URL}/rest/v1/actividades?user_id=eq.{u['id']}&id=eq.{v['id']}", headers=_cab()).raise_for_status()
    print(f"Garmin ✓ {len(noches)} noches, {len(acts)} actividades, {nuevos} detalles nuevos")


if __name__ == "__main__":
    main()
