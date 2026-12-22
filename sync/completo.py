"""El entreno entero: todo lo que da el .fit original y los datos segundo a segundo, en la tabla «entrenos_detalle».

La web lo pide solo al abrir un entreno y el análisis de Claude lo recibe completo. La posición GPS no se pide ni se guarda.
Unidades: t y s en segundos · m metros · v m/s · w vatios · fc pulso · cad pasos/min, rpm o brazadas/min · contacto ms ·
zancada m · rebote mm · ratio % · izq % del pie izquierdo · resp respiraciones/min · temp °C · alt m
"""
import datetime as dt
import os
import time
from concurrent.futures import ThreadPoolExecutor

import avanzado
import fit
from detalle import limpio, media, red
from garmin import ACT, deporte, tecnica

VERSION = 2
MAX = 60       # entrenos por ejecución (intervals.icu limita las peticiones); el resto entra en las siguientes
DIAS = 400
PUNTOS = 240   # puntos de cada gráfica
CANALES = {"time": "t", "heartrate": "fc", "velocity_smooth": "v", "watts": "w", "distance": "m", "cadence": "cad",
           "altitude": "alt", "respiration": "resp", "stance_time": "contacto", "step_length": "zancada",
           "vertical_oscillation": "rebote", "vertical_ratio": "ratio", "stance_time_balance": "izq", "temp": "temp"}
DEC = {"v": 2, "zancada": 2, "ratio": 1, "izq": 1, "resp": 1}
EJER = ("Press de banca|Gemelos|Cardio|Paseo con peso|Leñador|Core|Abdominales|Curl de bíceps|Peso muerto|Aperturas|Puente de glúteos|"
        "Estabilidad de cadera|Balanceo de cadera|Hiperextensiones|Elevación lateral|Curl femoral|Elevación de piernas|Zancadas|Olímpico|"
        "Plancha|Saltos|Dominadas o jalón|Flexiones|Remo|Press de hombro|Estabilidad de hombro|Encogimientos|Abdominales|Sentadilla|"
        "Cuerpo entero|Tríceps|Calentamiento|Carrera").split("|")   # categorías de ejercicio del formato .fit
CURVA_W = (5, 15, 30, 60, 180, 300, 600, 1200, 2400, 3600)
CURVA_M = (400, 1000, 1609, 3000, 5000, 10000, 15000, 21097)


def canales(brutos, dep):
    c = {CANALES[x["type"]]: x["data"] for x in brutos if x["type"] in CANALES and x.get("data")}
    n = len(c.get("t") or [])
    c = {k: v for k, v in c.items() if len(v) == n and not (k == "zancada" and dep != "Run")}
    if dep == "Run" and "cad" in c:
        c["cad"] = [None if x is None else 2 * x for x in c["cad"]]
    if "zancada" in c:
        c["zancada"] = [None if not x else x / 1000 for x in c["zancada"]]
    for k in ("contacto", "rebote", "ratio", "izq", "resp", "fc"):   # aquí un 0 es «sin dato»
        if k in c:
            c[k] = [x or None for x in c[k]]
    return c


def tramo_medio(c, i, j, dep):
    """Media de cada canal entre dos posiciones. La cadencia no cuenta los ratos sin pedalear o parado."""
    r = {}
    for k, xs in c.items():
        if k in ("t", "m", "alt"):
            continue
        ys = xs[i:j]
        if k == "cad":
            ys = [y for y in ys if y]
        r[k] = red(media(ys), DEC.get(k, 0))
    if "m" in c and j - i > 1:
        a, b = (next((x for x in ys if x is not None), None) for ys in (c["m"][i:j], c["m"][i:j][::-1]))
        s = c["t"][j - 1] - c["t"][i]
        if a is not None and b is not None and s > 0 and dep != "Ride":
            r["v"] = red((b - a) / s, 2)
    return limpio(r)


def partes(c, dep, n=4):
    """El entreno en 4 partes iguales de tiempo: así se ve si el pulso, el ritmo o la técnica cambian con el cansancio."""
    t = c.get("t") or []
    if len(t) < 600:
        return None
    out, ini = [], 0
    for k in range(1, n + 1):
        tope = t[0] + (t[-1] - t[0]) * k / n
        fin = next((i for i in range(ini, len(t)) if t[i] > tope), len(t))
        if fin - ini > 30:
            x = tramo_medio(c, ini, fin, dep)
            y = x.get("w") if dep == "Ride" else x.get("v")
            if y and x.get("fc"):   # eficiencia: cuánto rindes por cada latido
                x["efi"] = round(y / x["fc"] * (1 if dep == "Ride" else 100), 2)
            out.append({"min": [round((t[ini] - t[0]) / 60), round((t[fin - 1] - t[0]) / 60)], **x})
        ini = fin
    return out


def serie(c):
    """Las gráficas: cada canal resumido en un máximo de PUNTOS trozos iguales de tiempo."""
    t = c.get("t") or []
    if len(t) < 60:
        return None
    paso = max(5, -(-(t[-1] - t[0] + 1) // PUNTOS))
    cubos = {}
    for i, x in enumerate(t):
        cubos.setdefault((x - t[0]) // paso, []).append(i)
    n = max(cubos) + 1
    return {"paso": paso, **{k: [red(media([xs[i] for i in cubos.get(b, ())]), DEC.get(k, 0)) for b in range(n)]
                             for k, xs in c.items() if k not in ("t", "m") and any(x for x in xs)}}


def curva_w(c):
    w, t = c.get("w"), c.get("t")
    if not w or not any(w):
        return None
    seg = {}
    for a, b in zip(t, w):
        seg[a] = b or 0
    ini, fin = min(seg), max(seg)
    ac = [0]
    for s in range(ini, fin + 1):
        ac.append(ac[-1] + seg.get(s, 0))
    return {str(d): round(max(ac[i + d] - ac[i] for i in range(len(ac) - d)) / d) for d in CURVA_W if len(ac) > d}


def curva_m(c):
    """Mejor tiempo (s) en cada distancia dentro del entreno."""
    p = [(a, b) for a, b in zip(c.get("t") or [], c.get("m") or []) if b is not None]
    out = {}
    for meta in CURVA_M:
        j, mejor = 0, None
        for i in range(len(p)):
            while p[i][1] - p[j][1] >= meta:
                s = p[i][0] - p[j][0]
                s = s * meta / (p[i][1] - p[j][1])
                mejor = s if mejor is None else min(mejor, s)
                j += 1
        if mejor:
            out[str(meta)] = round(mejor)
    return out or None


def reparto(c, k, cortes):
    """Segundos entre cada par de cortes."""
    z, t, xs = [0] * (len(cortes) + 1), c.get("t") or [], c.get(k)
    if not xs:
        return None
    for i in range(1, len(t)):
        p = t[i] - t[i - 1]
        if xs[i] is not None and 0 < p <= 10:
            z[sum(xs[i] >= x for x in cortes)] += p
    return z if sum(z) else None


def tramos(icu, c, dep, a, ftp=None):
    """Todos los intervalos, también las recuperaciones, con todo lo que se midió en cada uno."""
    out, fc, t = [], c.get("fc") or [], c.get("t") or []
    v_media = (a.get("distance") or 0) / a["moving_time"] if a.get("moving_time") else 0
    corte = .88 * ftp + (0 if a.get("type") == "VirtualRide" else 18) if ftp else None   # la calle marca ~18 W más que el rodillo

    def fuerte(x, s):
        if dep == "Ride":
            return bool(corte and s >= 20 and (x.get("average_watts") or 0) >= corte)
        if dep == "Run":
            return s >= 15 and (x.get("average_speed") or 0) >= 1.06 * v_media
        return x.get("type") == "WORK"
    for x in (icu or [])[:80]:
        s = x.get("moving_time") or x.get("elapsed_time") or 0
        i, j = x.get("start_index") or 0, x.get("end_index") or 0
        if s < 5:
            continue
        r = {"tipo": "trabajo" if fuerte(x, s) else "suave", "ini": t[i] - t[0] if i < len(t) else None, "s": red(s), "m": red(x.get("distance")) or None,
             **tramo_medio(c, i, j, dep)}
        if x.get("average_speed"):
            r["v"] = red(x["average_speed"], 2)
        for nombre, clave, dec in (("w", "average_watts", 0), ("np", "weighted_average_watts", 0), ("wmax", "max_watts", 0),
                                   ("fcmax", "max_heartrate", 0), ("fcmin", "min_heartrate", 0), ("subida", "total_elevation_gain", 0),
                                   ("desacople", "decoupling", 1), ("intensidad", "intensity", 0), ("llano_v", "gap", 2)):
            if x.get(clave):
                r[nombre] = red(x[clave], dec)
        if x.get("average_gradient") and abs(x["average_gradient"]) >= .005:
            r["pendiente"] = red(100 * x["average_gradient"], 1)
        if x.get("wbal_end") and x.get("wbal_start"):
            r["reserva_kj"] = red(x["wbal_end"] / 1000, 1)
        if j - i >= 15 and fc:
            r["fc_ini"], r["fc_fin"] = red(media(fc[i:i + 10])), red(media(fc[max(i, j - 10):j]))
            # cuánto baja el pulso en el minuto siguiente
            k = next((k for k in range(j, len(t)) if t[k] - t[j - 1] >= 60), None)
            if r["tipo"] == "trabajo" and k and fc[k] and fc[k] < r["fc_fin"] and fc[k] and r.get("fc_fin") and t[k] - t[j - 1] < 75:
                r["baja_1min"] = r["fc_fin"] - fc[k]
        out.append(limpio(r))
    return out


def _kms(c, dep):
    t, m, cada = c.get("t") or [], c.get("m") or [], 5000 if dep == "Ride" else 1000
    out, ini, meta = [], 0, cada
    for i, x in enumerate(m):
        if x is not None and x >= meta:
            alt = [y for y in (c.get("alt") or [])[ini:i + 1] if y is not None]
            out.append(limpio({"km": meta // 1000, "s": t[i] - t[ini], **tramo_medio(c, ini, i + 1, dep),
                               "desnivel": red(alt[-1] - alt[0]) if alt else None}))
            ini, meta = i, meta + cada
    return out or None


def del_fit(m, c):
    """Lo que solo está en el archivo original: efecto de entrenamiento, carga de Garmin, piscina y series de gimnasio."""
    s, r = (m.get(fit.SESION) or [{}])[0], {}
    g = lambda k, por=1, dec=0: red(s[k] / por, dec) if s.get(k) else None
    r["garmin"] = limpio({"efecto_aerobico": g(24, 10, 1), "efecto_anaerobico": g(137, 10, 1), "carga": g(168, 65536),
                          "kcal": g(11), "sudor_ml": g(178), "resp_media": g(169, 100, 1), "resp_max": g(170, 100, 1),
                          "estres_medio": g(195), "ftp_usado": g(45)})
    if m.get(fit.LARGO):
        L = [x for x in m[fit.LARGO] if x.get(12) == 1 and x.get(4)]
        nom = {0: "crol", 1: "espalda", 2: "braza", 3: "mariposa", 4: "técnica", 5: "mixto", 6: "estilos"}
        r["largos"] = [limpio({"s": red(x[4] / 1000, 1), "braz": x.get(5), "estilo": nom.get(x.get(7)),
                               "swolf": red(x[4] / 1000 + x[5]) if x.get(5) else None}) for x in L][:200]
        r["piscina_m"] = g(44, 100)
        r["descanso_s"] = red(sum(x.get(4, 0) for x in m[fit.LARGO] if x.get(12) == 0) / 1000)
    activas = [x for x in m.get(fit.SERIE) or [] if x.get(0)]
    if sum(x.get(5) == 1 for x in activas) > 1:
        t, fc, base, out = c.get("t") or [], c.get("fc") or [], s.get(2) or 0, []
        for k, x in enumerate(activas):
            if x.get(5) != 1:
                continue
            ini = (x.get(6) or 0) - base
            pulso = [f for a, f in zip(t, fc) if ini <= a <= ini + x[0] / 1000 + 15 and f]
            sig = activas[k + 1] if k + 1 < len(activas) and activas[k + 1].get(5) == 0 else {}
            out.append(limpio({"ejercicio": EJER[x[7]] if x.get(7, 999) < len(EJER) else None, "s": red(x[0] / 1000), "reps": x.get(3), "kg": red(x[4] / 16, 1) if x.get(4) else None,
                               "descanso_s": red(sig[0] / 1000) if sig else None, "fcmax": max(pulso, default=None)}))
        r["series"] = out
    return {k: v for k, v in r.items() if v}


def calcular(a, icu, brutos, archivo, perf):
    dep = deporte(a)
    c = canales(brutos, dep)
    n = lambda k, dec=0: red(a[k], dec) if a.get(k) else None
    res = {"s": n("moving_time"), "total_s": n("elapsed_time"), "m": n("distance"), "subida": n("total_elevation_gain"),
           "bajada": n("total_elevation_loss"), "fc": n("average_heartrate"), "fcmax": n("max_heartrate"), "kcal": n("calories"),
           "carga": n("icu_training_load"), "intensidad": n("icu_intensity"), "w": n("icu_average_watts"),
           "np": n("icu_weighted_avg_watts"), "variabilidad": n("icu_variability_index", 2), "eficiencia": n("icu_efficiency_factor", 2),
           "kj": n("icu_joules", 0) and round(a["icu_joules"] / 1000), "hidratos_g": n("carbs_used"),
           "ftp_del_entreno": n("icu_pm_ftp"), "desacople": n("decoupling", 1), "vmax": n("max_speed", 2),
           "temp_min": n("min_temp"), "temp_max": n("max_temp"), "wmax": max((x for x in c.get("w") or [] if x), default=None),
           "tecnica": tecnica(a) or None}
    d = {"resumen": limpio(res), "tramos": tramos(icu, c, dep, a, perf.get("ftp")), "serie": serie(c)}
    if dep in ("Ride", "Run", "Swim"):
        if a.get("type") != "Swim":   # en piscina los cuartos mezclan nado y descansos: para eso están los largos
            d["partes"] = partes(c, dep)
        d["kms"] = _kms(c, dep) if dep != "Swim" else None
        d["zonas_fc"] = reparto(c, "fc", [x + 1 for x in perf["zonasFC"]]) if perf.get("zonasFC") else None
        fc = c.get("fc") or []
        if any(fc) and len(fc) >= 1200:
            v = [x or 0 for x in fc]
            s = mx = sum(v[:1200])
            for i in range(1200, len(v)):
                s += v[i] - v[i - 1200]
                mx = max(mx, s)
            d["fc_mejor_20min"] = round(mx / 1200)
    if dep == "Ride":
        d["curva_w"] = curva_w(c)
        if perf.get("ftp") and c.get("w"):
            d["zonas_w"] = reparto(c, "w", [perf["ftp"] * x for x in (.56, .76, .88, .95, 1.06, 1.21)])
        d["cadencias"] = reparto(c, "cad", [1, 60, 70, 80, 90, 100])
    if dep == "Run":
        d["mejores"] = curva_m(c)
        d["cadencias"] = reparto(c, "cad", [120, 160, 165, 170, 175, 180])
    try:
        d["avanzado"] = avanzado.calcular(a, dep, c, d["tramos"], perf)
    except Exception as e:
        print(f"  cálculos avanzados: {type(e).__name__}")
    if archivo:
        try:
            d |= del_fit(fit.leer(archivo), c)
        except Exception as e:   # un .fit raro no debe perder lo demás
            print(f"  un .fit no se pudo leer ({type(e).__name__})")
    return {k: v for k, v in d.items() if v not in (None, [], {})}


def main():
    from comun import ahora, comprobar_entorno, guardar, leer, perfil, peticion, usuario_por_email
    comprobar_entorno("INTERVALS_API_KEY", "COACH_EMAIL")
    u = usuario_por_email(os.environ["COACH_EMAIL"])
    uid, auth = u["id"], ("API_KEY", os.environ["INTERVALS_API_KEY"])
    desde = (dt.date.today() - dt.timedelta(days=DIAS)).isoformat()
    hay = {x["act_id"] for x in leer("entrenos_detalle", f"user_id=eq.{uid}&v=eq.{VERSION}&select=act_id")}
    faltan = [x["id"] for x in leer("actividades", f"user_id=eq.{uid}&fuente=eq.garmin&fecha=gte.{desde}&select=id&order=fecha.desc")
              if x["id"] not in hay]
    perf = perfil(uid)

    parar = []   # si intervals.icu dice basta, se deja para la próxima sincronización

    def pedir(ident, que=""):
        time.sleep(.25)
        r = peticion("GET", f"{ACT}/i{ident}{que}", auth=auth)
        if r.status_code == 404:
            return None
        r.raise_for_status()
        return r

    def uno(ident):
        if parar:
            return 0
        try:
            a = pedir(ident)
            if a is None:
                return 0
            icu, st, f = pedir(ident, "/intervals"), pedir(ident, "/streams.json?types=" + ",".join(CANALES)), pedir(ident, "/file")
            d = calcular(a.json(), icu.json().get("icu_intervals") if icu else [], st.json() if st else [], f.content if f else None, perf)
            guardar("entrenos_detalle", [{"user_id": uid, "act_id": ident, "v": VERSION, "datos": d, "actualizado": ahora()}], "user_id,act_id")
            return 1
        except Exception as e:   # sin nombres ni datos: los registros de GitHub son públicos
            print(f"  un entreno no se pudo completar ({type(e).__name__})")
            if "429" in str(e)[:4]:
                parar.append(1)
            return 0
    with ThreadPoolExecutor(2) as ex:
        n = sum(ex.map(uno, faltan[:MAX]))
    print(f"Entrenos completos ✓ {n} nuevos, quedan {len(faltan) - n}")


if __name__ == "__main__":
    main()
