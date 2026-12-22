"""Detalle de cada bici, carrera y natación: tramos, bloques de trabajo, kilómetros, pulso por zonas y desacople.

Son cálculos puros sobre lo que da intervals.icu (tramos + datos segundo a segundo). Nunca se pide ni se guarda el GPS.
Unidades: s segundos · m metros · w vatios · fc pulso · v m/s · cad cadencia (carrera: pasos/min; bici: rpm; nado: brazadas/min).
"""
VERSION = 1
CANALES = "time,heartrate,velocity_smooth,watts,distance"
MAX_TRAMOS = 60


def media(xs):
    xs = [x for x in xs if x is not None]
    return sum(xs) / len(xs) if xs else None


def red(x, n=0):
    return None if x is None else (round(x, n) if n else round(x))


def limpio(d):
    return {k: v for k, v in d.items() if v is not None}


def _zonas(tiempo, fc, limites):
    """Segundos en cada zona de pulso (límites = techo de Z1, Z2, Z3 y Z4). Las pausas largas no cuentan."""
    z = [0] * (len(limites) + 1)
    for i in range(1, min(len(tiempo), len(fc))):
        paso = tiempo[i] - tiempo[i - 1]
        if fc[i] and 0 < paso <= 10:
            z[sum(fc[i] > x for x in limites)] += paso
    return z if sum(z) else None


def _desacople(tiempo, fc, y):
    """% que empeora la relación (vatios o ritmo)/pulso de la 1.ª a la 2.ª mitad, sin los 10 primeros minutos."""
    p = [(a, b) for t, a, b in zip(tiempo, y, fc) if t >= 600 and a and b]
    if len(p) < 1200:
        return None
    mitad = len(p) // 2
    ef = [media([a for a, _ in q]) / media([b for _, b in q]) for q in (p[:mitad], p[mitad:])]
    return round((ef[0] - ef[1]) / ef[0] * 100, 1)


def _kms(tiempo, dist, fc):
    out, ini, meta = [], 0, 1000
    for i, d in enumerate(dist):
        if d is not None and d >= meta:
            out.append(limpio({"s": red(tiempo[i] - tiempo[ini]), "fc": red(media(fc[ini:i + 1]))}))
            ini, meta = i, meta + 1000
    return out


def _bloques(tramos):
    """Junta las repeticiones cortas (p. ej. 10 × 1') en un bloque; las largas quedan de una en una."""
    out, descanso = [], 0
    for t in tramos:
        if not t.get("trabajo"):
            descanso += t["s"]
            continue
        b = out[-1] if out else None
        uno = b and b["s"] / b["reps"]
        if b and t["s"] <= 90 and uno <= 90 and abs(t["s"] / uno - 1) <= .25 and descanso <= 1.5 * uno + 15:
            n = b["reps"]
            for k in ("w", "fc", "v"):
                if b.get(k) and t.get(k):
                    b[k] = (b[k] * n + t[k]) / (n + 1)
            b.update(reps=n + 1, s=b["s"] + t["s"], m=(b.get("m") or 0) + (t.get("m") or 0))
            if t.get("fc_fin"):
                b["fc_fin"] = t["fc_fin"]
        else:
            out.append({k: t[k] for k in ("s", "m", "w", "v", "fc", "fc_ini", "fc_fin") if k in t} | {"reps": 1})
        descanso = 0
    for b in out:
        for k, n in (("w", 0), ("fc", 0), ("m", 0), ("v", 2)):
            if k in b:
                b[k] = red(b[k], n)
    return out


def calcular(a, dep, tramos_icu, canales, ftp=None, zonas=None):
    """a = actividad; dep = Ride, Run o Swim; tramos_icu = icu_intervals; canales = {nombre: lista}."""
    tiempo, fc = canales.get("time") or [], canales.get("heartrate") or []
    vel, w, dist = (canales.get(k) or [] for k in ("velocity_smooth", "watts", "distance"))
    n = len(tiempo)
    v_media = (a.get("distance") or 0) / a["moving_time"] if a.get("moving_time") else 0
    # El potenciómetro de la calle marca ~18 W más que el rodillo, que es donde está medido el FTP
    corte_w = .88 * ftp + (0 if a.get("type") == "VirtualRide" else 18) if ftp else None
    tramos = []
    for x in tramos_icu or []:
        s = x.get("moving_time") or x.get("elapsed_time") or 0
        if s < 5:
            continue
        i, j = x.get("start_index") or 0, x.get("end_index") or 0
        cad = x.get("average_cadence")
        v = x.get("average_speed")
        t = {"s": red(s), "m": red(x.get("distance")), "w": red(x.get("average_watts")) if dep == "Ride" else None,
             "v": red(v, 2) if v else None, "fc": red(x.get("average_heartrate")), "fcmax": red(x.get("max_heartrate")),
             "cad": red(cad * 2 if dep == "Run" else cad) if cad else None}
        if dep == "Ride":
            trabajo = bool(corte_w and s >= 20 and (x.get("average_watts") or 0) >= corte_w)
        elif dep == "Run":
            trabajo = bool(v and s >= 15 and v >= 1.06 * v_media)
        else:
            trabajo = bool(v) and x.get("type") != "RECOVERY"
        if trabajo:
            t["trabajo"] = 1
            if fc and j - i >= 15:
                t["fc_ini"], t["fc_fin"] = red(media(fc[i:i + 10])), red(media(fc[max(i, j - 10):j]))
        tramos.append(limpio(t))
    bloques = [] if dep == "Swim" else _bloques(tramos)
    d = {"v": VERSION, "dur": a.get("moving_time"), "con_pulso": any(fc) or bool(a.get("average_heartrate")),
         "tramos": tramos[:MAX_TRAMOS], "bloques": bloques}
    if zonas and n:
        d["zonas_fc"] = _zonas(tiempo, fc, zonas)
    if dep == "Run" and dist and n == len(dist):
        d["km"] = _kms(tiempo, dist, fc)
    # Una salida larga con un par de repechos sigue siendo continua: solo son «series» si pesan en la sesión
    if dep != "Swim" and fc and sum(b["s"] for b in bloques) < .15 * (a.get("moving_time") or 0):
        y = w if dep == "Ride" else vel
        if len(y) == n == len(fc):
            d["desacople"] = _desacople(tiempo, fc, y)
    return limpio(d)
