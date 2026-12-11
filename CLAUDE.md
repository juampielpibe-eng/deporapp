# App de gestión para equipo de fútbol amateur

PWA mobile-first para que el DT organice convocatorias, pizarra táctica, estadísticas y feedback, y para que los jugadores confirmen asistencia y vean su info.

## Stack
Next.js 14 (App Router) · React · TypeScript · Tailwind · lucide-react · Supabase (Postgres + Auth).

## Roles
- `admin`: todo lo del DT, más designar quiénes son DT desde `/admin` (único que puede cambiar roles; un trigger lo garantiza). Siempre queda al menos uno.
- `dt` (puede haber varios): crea/edita partidos, escribe `indicaciones_previas` y sus notas post-partido (tabla `notas_dt`, solo visible para el DT), arma la formación (titulares/suplentes + `pos_x`/`pos_y`), carga resultados y estadísticas, envía `feedback` privado.
- `jugador`: confirma asistencia (`confirmado`/`primer_tiempo`/`segundo_tiempo`/`baja` + motivo; los dos "tiempo" son para quien llega solo a uno), ve convocados, pizarra e indicaciones (solo lectura), sus estadísticas y las del equipo, y su propio feedback.

## Base de datos
Ver [supabase/schema.sql](supabase/schema.sql): `profiles`, `partidos`, `convocatorias`, `estadisticas_partido`, `feedback`, `feedback_equipo`, `notas_dt`, `rivales`, `canchas`, con RLS por rol. Rival y cancha de cada partido salen de los catálogos `rivales`/`canchas` (ABM del DT/admin), para tener estadísticas por rival y por cancha. Las notas del DT van en tabla aparte porque RLS no oculta columnas.

## Reglas de desarrollo
- Server Components por defecto; `'use client'` solo con interactividad (formularios, asistencia, pizarra).
- Componentes reutilizables en `/components`.
- Siempre estados de carga (`loading.tsx`) y errores amigables en español rioplatense neutro.
- No sobre-ingenierizar: formularios rápidos, pocos clics, pensados para celular.
- UI: alto contraste, botones grandes y táctiles, legible bajo el sol.
