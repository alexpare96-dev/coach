"""Lector mínimo de archivos .fit (el original que graba el reloj o el Edge). Devuelve {tipo de mensaje: [{campo: valor}]}."""
import gzip
import struct

_FMT = {0: ("B", 0xFF), 1: ("b", 0x7F), 2: ("B", 0xFF), 3: ("h", 0x7FFF), 4: ("H", 0xFFFF), 5: ("i", 0x7FFFFFFF),
        6: ("I", 0xFFFFFFFF), 8: ("f", None), 9: ("d", None), 10: ("B", 0), 11: ("H", 0), 12: ("I", 0), 13: ("B", 0xFF)}
SESION, VUELTA, REGISTRO, LARGO, SERIE = 18, 19, 20, 101, 225


def leer(b, quiero=(SESION, LARGO, SERIE)):
    if b[:2] == b"\x1f\x8b":
        b = gzip.decompress(b)
    if b[8:12] != b".FIT":
        raise ValueError("no es un .fit")
    p = b[0]
    fin, defs, out = p + struct.unpack("<I", b[4:8])[0], {}, {}
    while p < fin:
        c = b[p]
        p += 1
        if not c & 0x80 and c & 0x40:
            e, n = ">" if b[p + 1] else "<", b[p + 4]
            g = struct.unpack(e + "H", b[p + 2:p + 4])[0]
            p += 5
            campos = [tuple(b[p + 3 * i:p + 3 * i + 3]) for i in range(n)]
            p, extra = p + 3 * n, 0
            if c & 0x20:
                nd = b[p]
                extra = sum(b[p + 2 + 3 * i] for i in range(nd))
                p += 1 + 3 * nd
            defs[c & 15] = (e, g, campos, extra, sum(x[1] for x in campos) + extra)
            continue
        e, g, campos, extra, largo = defs[(c >> 5) & 3 if c & 0x80 else c & 15]
        if g in quiero:
            m, i = {}, p
            for num, tam, tipo in campos:
                f = _FMT.get(tipo & 31)
                if f and tam >= struct.calcsize(f[0]) and tam % struct.calcsize(f[0]) == 0:
                    v = [x for x in struct.unpack(e + f[0] * (tam // struct.calcsize(f[0])), b[i:i + tam]) if x != f[1] and x == x]
                    if v:
                        m[num] = v[0]
                i += tam
            out.setdefault(g, []).append(m)
        p += largo
    return out
