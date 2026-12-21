# Claude Coach

Sistema de entrenamiento conjunto de **fuerza + bici** que se adapta a cómo llegas cada día.

- **Dashboard web** (móvil/iPad): semana, sesión del día con pesos, series de aproximación,
  feedback (peso real, RPE) y un semáforo que reajusta la sesión.
- **Aprende**: el peso de la próxima sesión sale de lo que hiciste y del RPE que apuntaste.
- **Garmin automático** (a través de intervals.icu): GitHub Actions los sincroniza varias veces al día.
- **Coste cero**: GitHub Pages + GitHub Actions + Supabase (plan gratis).
- **Multi-atleta**: cada persona tiene su login y solo ve sus datos.

## Piezas

| Carpeta | Qué es |
|---|---|
| `docs/` | La web (GitHub Pages). `config.js` lleva la URL y la clave pública de Supabase. |
| `supabase/schema.sql` | Tablas y reglas de seguridad. |
| `sync/` | Sincronización con Garmin y herramientas del coach. |
| `.github/workflows/sync.yml` | Sincronización automática. |

## Secretos de GitHub (Settings → Secrets and variables → Actions)

`SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `INTERVALS_API_KEY`,
`COACH_EMAIL`.

## Añadir un atleta

1. Supabase → Authentication → Users → *Add user* (email + contraseña).
2. Crear su fila en `atletas` con su perfil (FTP, RMs, reto…).
3. Conecta Garmin en intervals.icu (Settings).
