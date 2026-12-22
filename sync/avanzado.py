"""Cálculos avanzados de carrera y bici a partir de los datos segundo a segundo.

1. Se valida el pulso (sin señal, saltos, plano) y solo cuentan los datos buenos.
2. Se separa calentamiento, trabajo, recuperaciones y vuelta a la calma; la técnica y la deriva se miran solo en el trabajo.
3. Entreno continuo: desacople entre mitades del tramo estable. Con series no se interpreta: ahí se mira la deriva entre repeticiones.
4. «bandas»: pulso y técnica a cada ritmo (o vatios) con el esfuerzo ya estable. Es la base para comparar sesiones a ritmo fijo.
Unidades: las de completo.py. Eficiencia (ef) = m/min por latido en carrera, vatios por latido en bici.
"""
from detalle import limpio, media, red

VENTANA = 30          # segundos de cada muestra de las bandas
FACTOR_CALLE = 1.09   # el potenciómetro de la bici marca ~9 % más que el Kickr, que es donde está medido el FTP


def limpiar_pulso(t, fc):
    """Quita ceros, valores imposibles, saltos bruscos y ratos planos. Devuelve el pulso bueno y qué ha pasado."""
    bien = [x if x and 45 <= x <= 215 else None for x in fc]
    n0 = sum(x is not None for x in bien)
    for i in range(1, len(bien)):   # salto de más de 25 latidos en 3 s o menos: se descarta el punto
        a, b = bien[i - 1], bien[i]
        if a and b and abs(a - b) > 25 and t[i] - t[i - 1] <= 3:
            bien[i] = None
    i = 0
    while i < len(bien):            # más de 3 minutos clavado en el mismo número: sensor parado
        j = i
        while j + 1 < len(bien) and bien[j + 1] == bien[i]:
            j += 1
        if bien[i] is not None and t[j] - t[i] >= 180:
            for k in range(i, j + 1):
                bien[k] = None
        i = j + 1
    n = sum(x is not None for x in bien)
    pct = round(100 * n / max(1, len(fc)))
    primero = next((k for k, x in enumerate(bien) if x is not None), None)
    return bien, limpio({"pulso_valido_pct": pct, "pulso_desde_min": round((t[primero] - t[0]) / 60) if primero and t[primero] - t[0] >= 120 else None,
                         "pulso_medio_valido": red(media(bien)) if n else None, "puntos_raros": n0 - n or None})


def _corte(c, i, j, dep):
    """Medias de un trozo. El ritmo sale de la distancia recorrida, que es más fiable que el instantáneo."""
    g = lambda k, dec=0: red(media([x for x in (c.get(k) or [])[i:j] if x]), dec)
    t = c["t"]
    r = {"s": sum(b - a for a, b in zip(t[i:j], t[i + 1:j + 1]) if b - a <= 10), "fc": g("fc", 1), "cad": g("cad", 1), "resp": g("resp", 1)}
    if dep == "Run":
        r |= {"contacto": g("contacto", 1), "rebote": g("rebote", 1), "ratio": g("ratio", 2), "zancada": g("zancada", 3), "izq": g("izq", 1)}
    m = [x for x in (c.get("m") or [])[i:j] if x is not None]
    if len(m) > 1 and r["s"] > 0:
        r["v"] = red((m[-1] - m[0]) / max(1, r["s"] - (1 if j < len(t) else 0)), 3)   # sin las pausas
    if dep == "Ride" and c.get("w"):
        w = [x or 0 for x in c["w"][i:j]]
        r["w"], r["np"] = red(media(w)), np30(w)
    y = r.get("np") if dep == "Ride" else (r.get("v") or 0) * 60
    if y and r.get("fc"):
        r["ef"] = red(y / r["fc"], 3)
    alt = [x for x in (c.get("alt") or [])[i:j] if x is not None]
    if alt:
        r["desnivel"] = red(alt[-1] - alt[0])
    return limpio(r)


def np30(w):
    if len(w) < 60:
        return None
    s, q = sum(w[:30]), []
    q.append((s / 30) ** 4)
    for i in range(30, len(w)):
        s += w[i] - w[i - 30]
        q.append((max(0, s) / 30) ** 4)
    return round((sum(q) / len(q)) ** .25)


def _pct(a, b):
    return round((b - a) / a * 100, 1) if a and b else None


def _pos(t, s):
    return next((i for i, x in enumerate(t) if x - t[0] >= s), len(t) - 1)


def desacople(c, i, j, dep):
    t = c["t"]
    if t[j - 1] - t[i] < 1200:
        return None
    mitad = _pos(t, (t[i] + t[j - 1]) / 2 - t[0])
    a, b = _corte(c, i, mitad, dep), _corte(c, mitad, j, dep)
    if not a.get("ef") or not b.get("ef") or (dep == "Run" and min(a["v"], b["v"]) < 1.8):
        return None
    return {"pct": round((a["ef"] - b["ef"]) / a["ef"] * 100, 1), "mitad_1": a, "mitad_2": b}


def bandas(c, dep):
    """Pulso y técnica a cada ritmo (de 10 en 10 s/km) o potencia (de 20 en 20 W), solo con el esfuerzo estable:
    el pulso tarda 30-60 s en responder, así que cada muestra exige llevar un minuto antes al mismo esfuerzo."""
    t, w, m, v = c["t"], c.get("w"), c.get("m"), []
    i = _pos(t, 480)
    while i < len(t) - 5:
        j = i
        while j < len(t) - 1 and t[j] - t[i] < VENTANA:
            j += 1
        if t[j] - t[i] > VENTANA + 10:       # pausa
            v.append(None)
        elif dep == "Ride":
            v.append((media([x or 0 for x in w[i:j]]), i, j) if w else None)
        else:
            v.append(((m[j] - m[i]) / (t[j] - t[i]), i, j) if m and m[i] is not None and m[j] is not None else None)
        i = max(j, i + 1)
    g = {}
    for k in range(2, len(v)):
        if not (v[k] and v[k - 1] and v[k - 2]) or v[k][0] < (80 if dep == "Ride" else 1.8):
            continue
        y, tope = v[k][0], .08 if dep == "Ride" else .06
        if abs(v[k - 1][0] / y - 1) > tope or abs(v[k - 2][0] / y - 1) > tope:
            continue
        x = _corte(c, v[k][1], v[k][2], dep)
        if x.get("fc"):
            clave = round(y / 20) * 20 if dep == "Ride" else round(1000 / y / 10) * 10
            g.setdefault(clave, []).append(x)
    out = []
    for clave, xs in sorted(g.items()):
        if len(xs) >= 2:
            dec = {"zancada": 2, "resp": 1}
            out.append(limpio({"w" if dep == "Ride" else "ritmo_s": clave, "s": len(xs) * VENTANA,
                               **{q: red(media([x[q] for x in xs if x.get(q)]), dec.get(q, 0)) for q in ("fc", "cad", "contacto", "rebote", "zancada", "resp")}}))
    return out or None


def repeticiones(tr, c, dep):
    """Las series principales: el grupo de duración parecida que más tiempo suma."""
    t = c["t"]
    tr = [x for x in tr if x["tipo"] == "trabajo" and x.get("ini") is not None and x["s"] >= 20]
    grupos = [[y for y in tr if abs(y["s"] / x["s"] - 1) <= .25] for x in tr]
    if not grupos:
        return None
    reps, out = max(grupos, key=lambda g: sum(y["s"] for y in g)), []
    for x in reps:
        i = _pos(t, x["ini"])
        j = _pos(t, x["ini"] + x["s"])
        if j - i < 10:
            continue
        r = _corte(c, i, j, dep)
        fin = _corte(c, _pos(t, max(x["ini"], x["ini"] + x["s"] - 30)), j, dep)
        r["min"] = round(x["ini"] / 60, 1)
        r["fc_ini"], r["fc_final"] = red(media(c["fc"][i:i + 10])), fin.get("fc") and round(fin["fc"])
        r["fcmax"] = max((y for y in c["fc"][i:j] if y), default=None)
        r["baja_1min"] = x.get("baja_1min")
        if dep == "Ride":
            r["w_final_30s"] = fin.get("w")
        if x["s"] >= 300:      # dentro de cada bloque largo: ¿sube el pulso a igual esfuerzo?
            mitad = _pos(t, x["ini"] + x["s"] / 2)
            a, b = _corte(c, _pos(t, x["ini"] + min(90, x["s"] * .2)), mitad, dep), _corte(c, mitad, j, dep)
            if a.get("fc") and b.get("fc"):
                r["sube_dentro"] = round(b["fc"] - a["fc"])
        out.append(limpio(r))
    if len(out) < 2:
        return {"n": len(out), "reps": out} if out else None
    a, b, k = out[0], out[-1], "w" if dep == "Ride" else "v"
    corta = media([x["s"] for x in out]) < 180   # en series cortas el pulso no llega a estabilizarse: vale el del final
    f = "fc_final" if corta else "fc"
    ys = [x[k] for x in out if x.get(k)]
    return limpio({"n": len(out), "s_media": red(media([x["s"] for x in out])), "reps": out,
                   "pulso_usado": "últimos 30 s" if corta else "media de la serie",
                   "deriva_fc": red(b[f] - a[f]) if a.get(f) and b.get(f) else None,
                   "cambio_esfuerzo_pct": _pct(a.get(k), b.get(k)),   # + = la última más rápida o con más vatios
                   "dispersion_pct": round((max(ys) - min(ys)) / media(ys) * 100, 1) if ys else None,
                   "cambio_cad": red(b["cad"] - a["cad"], 1) if a.get("cad") and b.get("cad") else None,
                   "cambio_contacto_pct": _pct(a.get("contacto"), b.get("contacto")), "cambio_rebote_pct": _pct(a.get("rebote"), b.get("rebote")),
                   "cambio_zancada_pct": _pct(a.get("zancada"), b.get("zancada")), "cambio_ef_pct": _pct(a.get("ef"), b.get("ef")),
                   "cambio_resp": red(b["resp"] - a["resp"], 1) if a.get("resp") and b.get("resp") else None})


def rebufo(c):
    """Minutos en llano con mucha más velocidad de la que dan los vatios: rebufo, viento a favor o ambos."""
    t, w, m, alt = c["t"], c.get("w"), c.get("m"), c.get("alt")
    if not (w and m and alt and any(w)):
        return None
    total, i = 0, 0
    while i < len(t) - 61:
        j = i + 60
        if t[j] - t[i] <= 65 and None not in (m[i], m[j], alt[i], alt[j]) and m[j] > m[i]:
            v, p = (m[j] - m[i]) / (t[j] - t[i]), media([x or 0 for x in w[i:j]])
            if v > 9 and p > 60 and abs(alt[j] - alt[i]) / (m[j] - m[i]) < .004:
                total += 60 if .5 * 1.2 * .32 * v ** 3 + 79 * 9.81 * .005 * v > 1.35 * p else 0
        i = j
    return round(total / 60) or None


def calcular(a, dep, c, tr, perf):
    t = c.get("t") or []
    if dep not in ("Run", "Ride") or len(t) < 300 or t[-1] - t[0] < 600:
        return None
    c = dict(c)
    d = {}
    if any(c.get("fc") or []):
        c["fc"], d["calidad"] = limpiar_pulso(t, c["fc"])
    else:
        c["fc"], d["calidad"] = [None] * len(t), {"pulso_valido_pct": 0}
    dur = t[-1] - t[0]
    fuertes = [x for x in tr if x["tipo"] == "trabajo" and x.get("ini") is not None]
    series = sum(x["s"] for x in fuertes) >= .15 * (a.get("moving_time") or dur)
    calle = dep == "Ride" and a.get("type") != "VirtualRide"
    # En la calle, los tirones sueltos de un grupo no son series: hace falta un grupo de bloques parecidos y seguidos
    if series and calle:
        g = max(([y for y in fuertes if abs(y["s"] / x["s"] - 1) <= .25] for x in fuertes), key=lambda g: sum(y["s"] for y in g))
        huecos = [y["ini"] - x["ini"] - x["s"] for x, y in zip(g, g[1:])]
        series = len(g) == 1 and g[0]["s"] >= 600 or len(g) >= 3 and max(huecos) <= 900 and g[0]["s"] >= 60
        d["irregular"] = not series or None
    d["tipo"] = "irregular" if d.pop("irregular", None) else "series" if series and len(fuertes) > 1 else "bloque" if series else "continuo"
    ini, fin = (fuertes[0]["ini"], fuertes[-1]["ini"] + fuertes[-1]["s"]) if series else (600 if dur > 2400 else 300, dur)
    if calle and not series and c.get("m") and (c["m"][-1] or 0) > 30000:   # fuera los primeros y últimos 5 km de ciudad
        ini = next((t[i] - t[0] for i, x in enumerate(c["m"]) if x and x >= 5000), ini)
        fin = next((t[i] - t[0] for i, x in enumerate(c["m"]) if x and x >= c["m"][-1] - 5000), fin)
        d["sin_ciudad"] = True
    i, j = _pos(t, ini), _pos(t, fin)
    seg = {"calentamiento": _corte(c, 0, i, dep) if i > 60 else None, "principal": _corte(c, i, j, dep) if j - i > 60 else None,
           "vuelta_calma": _corte(c, j, len(t), dep) if len(t) - j > 120 else None}
    d["segmentos"] = {k: v for k, v in seg.items() if v}
    if not series:
        d["desacople"] = desacople(c, i, j, dep)
    elif d["tipo"] == "bloque":
        d["desacople"] = desacople(c, _pos(t, ini + 120), j, dep)
    if series:
        d["series"] = repeticiones(tr, c, dep)
    d["bandas"] = bandas(c, dep)
    techo = (perf.get("zonasFC") or [0, 0, 0, 178])[3]
    seguidos, sobre = 0, 0
    for k in range(1, len(t)):
        p = t[k] - t[k - 1]
        if p <= 10 and c["fc"][k]:
            alto = c["fc"][k] > techo
            sobre += p if alto else 0
            seguidos = seguidos + p if alto else 0
            if seguidos >= 30 and "pasa_del_techo_min" not in d:
                d["pasa_del_techo_min"] = round((t[k] - t[0] - 30) / 60, 1)
    d["techo_fc"], d["s_sobre_techo"] = techo, sobre or None
    if dep == "Run":
        total = c["m"][-1] if c.get("m") and c["m"][-1] else 0
        if total >= 3000:
            corte = next(k for k, x in enumerate(c["m"]) if x is not None and x >= total / 2)
            x, y = _corte(c, 0, corte, dep), _corte(c, corte, len(t), dep)
            if x.get("v") and y.get("v"):
                d["mitades_distancia"] = {"ritmo_1_s": round(1000 / x["v"]), "ritmo_2_s": round(1000 / y["v"]), "fc_1": x.get("fc"), "fc_2": y.get("fc")}
            u = next(k for k, x in enumerate(c["m"]) if x is not None and x >= total - 1000)
            z = _corte(c, u, len(t), dep)
            d["ultimo_km"] = limpio({"ritmo_s": round(1000 / z["v"]) if z.get("v") else None, "fc": z.get("fc"), "cad": z.get("cad"), "contacto": z.get("contacto")})
    else:
        ftp = perf.get("ftp")
        w = [x or 0 for x in c.get("w") or []]
        n = np30(w)
        if ftp and n and any(w):
            usado = round(ftp * (FACTOR_CALLE if calle else 1))
            horas = (a.get("moving_time") or dur) / 3600
            d["potencia"] = {"fuente": "potenciómetro (calle)" if calle else "rodillo", "np": n, "ftp_usado": usado, "if": round(n / usado, 2),
                             "tss": round(horas * (n / usado) ** 2 * 100), "variabilidad": round(n / max(1, media(w)), 2),
                             "ef": round(n / media(c["fc"]), 2) if any(c["fc"]) else None}
        if calle:
            d["posible_rebufo_min"] = rebufo(c)
        sub = [{"min": round(x["ini"] / 60), "s": x["s"], "subida": x["subida"], "pendiente": x["pendiente"], "w": x.get("w"), "fc": x.get("fc"),
                "vam": round(x["subida"] / x["s"] * 3600)} for x in tr if x.get("pendiente", 0) >= 3 and x.get("subida", 0) >= 30 and x["s"] >= 120 and x.get("ini") is not None]
        d["subidas"] = sub[:8]
    return {k: v for k, v in d.items() if v not in (None, [], {})}
