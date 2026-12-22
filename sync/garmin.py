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
RAW = 2  # al subirlo, la siguiente sincronización rehace el año entero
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


def tecnica(a):
    """Lo que mide el reloj además de ritmo y pulso. Carrera: cadencia en pasos/min, contacto en ms, oscilación en mm,
    zancada en m, equilibrio = % del pie izquierdo. Bici: cadencia en rpm. sensacion: 1 muy fuerte a 5 muy débil."""
    d, r1 = deporte(a), lambda k, n=1: round(a[k], n) if a.get(k) else None
    t = {"temp": r1("average_temp"), "sensacion": a.get("feel"), "rpe_reloj": a.get("icu_rpe")}
    if d == "Run":
        t |= {"cadencia": round(a["average_cadence"] * 2) if a.get("average_cadence") else None,
              "contacto": r1("average_stance_time", 0), "oscilacion": r1("average_vertical_oscillation", 0),
              "ratio_vertical": r1("average_vertical_ratio"), "equilibrio": r1("average_stance_time_balance"),
              "zancada": r1("average_stride", 2), "ritmo_llano_ms": r1("gap", 2)}
    elif d == "Ride":
        t["cadencia"] = r1("average_cadence", 0)
    return {k: v for k, v in t.items() if v is not None}


def extras_dia(d):
    """VO2 máx. que calcula Garmin, pasos, pisos, oxígeno y FTP estimado por intervals.icu (de bici)."""
    bici = next((s for s in d.get("sportInfo") or [] if s.get("type") == "Ride"), {})
    x = {"vo2": d.get("vo2max"), "pasos": d.get("steps"), "pisos": d.get("floorsClimbed"), "spo2": d.get("spO2"),
         "eftp": round(bici["eftp"]) if bici.get("eftp") else None}
    return {k: v for k, v in x.items() if v}


def fila_actividad(a):
    return {"id": int(str(a["id"]).lstrip("i")), "fuente": "garmin", "fecha": a["start_date"], "tipo": a.get("type"),
            "nombre": a.get("name"), "duracion_s": a.get("moving_time"), "distancia_m": a.get("distance"),
            "desnivel_m": a.get("total_elevation_gain"), "potencia_media": a.get("icu_average_watts"),
            "potencia_norm": a.get("icu_weighted_avg_watts"), "fc_media": a.get("average_heartrate"),
            "fc_max": a.get("max_heartrate"), "carga": a.get("icu_training_load"),
            "raw": {"v": RAW, "tecnica": tecnica(a), "start_date_local": a.get("start_date_local"), "vatios": vatios_de(a), "aparato": a.get("device_name")}}


def fila_descanso(d):
    if not (d.get("hrv") or d.get("restingHR") or d.get("sleepSecs")):
        return None
    return {"fecha": d["id"], "sueno_score": round(d["sleepScore"]) if d.get("sleepScore") else None,
            "sueno_horas": round(d["sleepSecs"] / 3600, 2) if d.get("sleepSecs") else None,
            "vfc": d.get("hrv"), "fc_reposo": d.get("restingHR")}  # raw va aparte (extras_dia): ahí está el estrés del historial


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
    # Si queda algún entreno antiguo sin detalle o con el formato anterior, se vuelve a mirar el año entero hasta completarlos
    inicio = (hoy - dt.timedelta(days=DIAS_PRIMERA - 1)).isoformat()
    sin_detalle = leer("actividades", f"user_id=eq.{u['id']}&fecha=gte.{inicio}&fuente=eq.garmin"
                       f"&or=(raw->>v.is.null,raw->>v.neq.{RAW},and(raw->detalle.is.null,or(tipo.like.*Ride*,tipo.like.*Run*,tipo.like.*Swim*)))"
                       "&select=id&limit=1")
    dias = DIAS if antiguas and not sin_detalle else DIAS_PRIMERA

    def pedir(que, dias=dias):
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

    salud = pedir("wellness", DIAS_PRIMERA)
    # Las noches antiguas no se reescriben: el archivo histórico de Garmin tiene más datos que intervals.icu
    limite = (hoy - dt.timedelta(days=DIAS if antiguas else DIAS_PRIMERA)).isoformat()
    noches = [f for f in map(fila_descanso, salud) if f and f["fecha"] >= limite]
    todas = pedir("activities")
    unicas = sin_duplicados(todas)
    acts = [fila_actividad(a) for a in unicas]
    # El detalle se calcula una vez por entreno y se conserva (guardar reemplaza todo raw)
    desde = (hoy - dt.timedelta(days=DIAS_PRIMERA + 5)).isoformat()
    hechos = {f["id"]: f["d"] for f in leer(
        "actividades", f"user_id=eq.{u['id']}&fecha=gte.{desde}&select=id,d:raw->detalle&raw->detalle=not.is.null")}
    nuevos = poner_detalle(unicas, acts, hechos, perfil(u["id"]), pedir_act)
    guardar("oura_diario", [{**f, "user_id": u["id"], "actualizado": ahora()} for f in noches], "user_id,fecha")
    # VO2, pasos y FTP estimado se añaden a raw sin borrar lo que ya hubiera (estrés y body battery)
    antes = {x["fecha"]: x["raw"] or {} for x in leer(
        "oura_diario", f"user_id=eq.{u['id']}&fecha=gte.{salud[0]['id'] if salud else hoy}&select=fecha,raw")}
    extra = {d["id"]: {**antes.get(d["id"], {}), **extras_dia(d)} for d in salud}
    extra = {f: r for f, r in extra.items() if r != antes.get(f, {})}
    guardar("oura_diario", [{"user_id": u["id"], "fecha": f, "raw": r} for f, r in extra.items()], "user_id,fecha")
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
    print(f"Garmin ✓ {len(noches)} noches, {len(acts)} actividades, {nuevos} detalles nuevos, {len(extra)} días con datos extra")
    try:   # el entreno entero (segundo a segundo y .fit original); si falla, lo demás ya está guardado
        import completo
        completo.main()
    except Exception as e:
        print(f"Entrenos completos: no se pudo ({type(e).__name__})")


if __name__ == "__main__":
    main()
