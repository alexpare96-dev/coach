"""Manda los entrenos de carrera y natación planificados a intervals.icu, que los pasa a Garmin.

Variables: SUPABASE_URL, SUPABASE_SERVICE_KEY, INTERVALS_API_KEY, COACH_EMAIL
La web guarda en la tabla "planificados" la carrera y la natación de hoy y los próximos 7 días (ya ajustadas
por el semáforo). La bici no se envía: se elige en Rouvy. Aquí se crean/actualizan/borran los eventos en el calendario de intervals.icu.
Cada evento lleva external_id "coach-AAAA-MM-DD" para reconocer los nuestros.
"""
import datetime as dt
import os
import re

from comun import actualizar, ahora, comprobar_entorno, leer, peticion, usuario_por_email

API = "https://intervals.icu/api/v1/athlete/0"


def auth():
    return ("API_KEY", os.environ["INTERVALS_API_KEY"])


def limpio(nombre):
    # Sin números ni símbolos que el lector de intervals.icu pueda confundir con duraciones o vatios
    n = re.sub(r"\bZ\d\b", "", nombre or "")
    n = re.sub(r"\s+", " ", re.sub(r"[\d%+×]", "", n)).strip(" ·-") or "Bloque"
    return n[0].upper() + n[1:]


def dur(m):
    """Duración en el formato de intervals.icu (30s, 8m, 1m30s). No entiende decimales como 1.5m."""
    mi, s = divmod(round(float(m) * 60), 60)
    return (f"{mi}m" if mi else "") + (f"{s}s" if s or not mi else "")


CORRER = ("r1", "brk", "lr")
NADAR = ("na", "nb")


def lthr_carrera():
    """Pulso umbral de carrera puesto en intervals.icu: los objetivos van en % de ese número."""
    r = peticion("GET", API, auth=auth())
    r.raise_for_status()
    return next((s.get("lthr") for s in r.json().get("sportSettings") or [] if "Run" in (s.get("types") or [])), None)


def metros(m):
    return f"{m / 1000:g}km" if m >= 1000 and m % 100 == 0 else f"{m}mtr"


def texto_nado(tramos, nota):
    """Natación en metros, con ritmo por 100 m y descansos (- Ritmo 100mtr 2:00/100m-2:10/100m Pace)."""
    def ritmo(s):
        return f"{s // 60}:{s % 60:02d}/100m"
    lineas = [nota, ""] if nota else []
    for i, p in enumerate(tramos):
        obj = f" {ritmo(p['lo'])}-{ritmo(p['hi'])} Pace" if p.get("lo") else ""
        tipo = "warmup" if i == 0 and len(tramos) > 1 else "cooldown" if i and i == len(tramos) - 1 else "interval" if obj else "active"
        paso = f"- {limpio(p.get('n'))} {p['m']}mtr{obj} intensity={tipo}"
        if p.get("reps", 1) > 1:
            lineas += ["", f"{p['reps']}x", paso] + ([f"- Descanso {p['des']}s intensity=rest"] if p.get("des") else []) + [""]
        else:
            lineas.append(paso)
    return "\n".join(lineas).strip() + "\n"


def texto_entreno(pasos, lthr, nota):
    """Bici en vatios absolutos (- Nombre 12m 203-210w); carrera en % del pulso umbral (- Nombre 10m 95-100% LTHR)."""
    def rango(lo, hi):
        if lthr:
            lo, hi = round(lo / lthr * 100), round(hi / lthr * 100)
        return (f"{lo}" if lo == hi else f"{lo}-{hi}") + ("% LTHR" if lthr else "w")
    lineas = [nota, ""] if nota else []
    for i, p in enumerate(pasos):
        suave = p.get("z", 0) <= 2
        tipo = "warmup" if i == 0 and len(pasos) > 1 and suave else "cooldown" if i and i == len(pasos) - 1 and suave else "interval" if p.get("z", 0) >= 3 else "active"
        paso = f"- {limpio(p.get('n'))} {metros(p['m']) if p.get('m') else dur(p['min'])} {rango(p['lo'], p['hi'])} intensity={tipo}"
        if p.get("reps", 1) > 1:
            lineas += ["", f"{p['reps']}x", paso]
            if p.get("rec"):
                lineas.append(f"- Recupera {dur(p['rec'])} " + (rango(120, 155) if lthr else rango(p["recW"], p["recW"])) + " intensity=recovery")
            lineas.append("")
        else:
            lineas.append(paso)
    return "\n".join(lineas).strip() + "\n"


def main():
    comprobar_entorno("INTERVALS_API_KEY", "COACH_EMAIL")
    u = usuario_por_email(os.environ["COACH_EMAIL"])
    if not u:
        raise SystemExit("No encuentro el usuario de COACH_EMAIL en Supabase")
    hoy = dt.date.today()
    hasta = hoy + dt.timedelta(days=9)
    filas = leer("planificados",
                 f"user_id=eq.{u['id']}&fecha=gte.{hoy.isoformat()}&enviado=is.null&select=*&order=fecha")
    if not filas:
        print("Intervals: nada pendiente")
        return

    r = peticion("GET", f"{API}/events", auth=auth(),
                 params={"oldest": hoy.isoformat(), "newest": hasta.isoformat()})
    r.raise_for_status()
    nuestros = {e.get("external_id"): e for e in r.json() if (e.get("external_id") or "").startswith("coach-")}

    lthr = lthr_carrera()

    def evento(ext, fecha, w, nota):
        """Crea, actualiza o borra (w = None) el evento de intervals.icu con ese external_id."""
        existente = nuestros.get(ext)
        if not w or not w.get("sesion"):
            if existente:
                peticion("DELETE", f"{API}/events/{existente['id']}", auth=auth()).raise_for_status()
                print(f"Intervals 🗑  {ext}: ya no toca, borrado")
            return True
        corre, nada = w["sesion"] in CORRER, w["sesion"] in NADAR
        if corre and not lthr:
            print(f"Intervals ✗ {ext}: falta el pulso umbral de carrera en intervals.icu")
            return False
        ev = {
            "category": "WORKOUT",
            "type": "Run" if corre else "Swim" if nada else "VirtualRide" if w["sesion"] in ("s1", "s2") else "Ride",
            "start_date_local": f"{fecha}T00:00:00",
            "name": w["titulo"],
            "description": texto_nado(w["pasos"], nota) if nada else texto_entreno(w["pasos"], lthr if corre else None, nota),
            "external_id": ext,
        }
        if w.get("dur_min"):
            ev["moving_time"] = int(w["dur_min"]) * 60
        if existente:
            resp = peticion("PUT", f"{API}/events/{existente['id']}", auth=auth(), json=ev)
        else:
            resp = peticion("POST", f"{API}/events", auth=auth(), json=ev)
        if resp.status_code >= 300:
            print(f"Intervals ✗ {ext}: {resp.status_code} {resp.text[:300]}")
            return False
        print(f"Intervals ✓ {fecha}: {w['titulo']}")
        return True

    for f in filas:
        principal = f if f.get("sesion") else None
        extra = f.get("extra")  # segunda sesión del día
        if extra:
            extra = {**extra, "ftp": f.get("ftp")}
        ok1 = evento(f"coach-{f['fecha']}", f["fecha"], principal, f.get("descripcion"))
        ok2 = evento(f"coach-{f['fecha']}-2", f["fecha"], extra, None)
        if ok1 and ok2:
            actualizar("planificados", f"user_id=eq.{u['id']}&fecha=eq.{f['fecha']}", {"enviado": ahora()})


if __name__ == "__main__":
    main()
