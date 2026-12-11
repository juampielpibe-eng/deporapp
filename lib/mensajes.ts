export const ZONA_HORARIA = 'America/Argentina/Buenos_Aires'

export type Respuesta = { nombre: string; estado: string; motivo: string | null }

type DatosPartido = { rival: string; cancha: string | null; fecha_hora: string; respuestas?: Respuesta[] }

const ESTADOS = [
  { estado: 'confirmado', emoji: '✅', titulo: 'Voy' },
  { estado: 'primer_tiempo', emoji: '1️⃣', titulo: 'Solo 1er tiempo' },
  { estado: 'segundo_tiempo', emoji: '2️⃣', titulo: 'Solo 2do tiempo' },
  { estado: 'baja', emoji: '❌', titulo: 'Baja' },
  { estado: 'pendiente', emoji: '⏳', titulo: 'Sin responder' },
] as const

const porNombre = (a: Respuesta, b: Respuesta) => a.nombre.localeCompare(b.nombre, 'es')

// Resumen con el total de cada estado y, debajo, quiénes están en cada uno
const armarResumen = (respuestas: Respuesta[]) => {
  const grupos = ESTADOS.map((e) => ({ ...e, lista: respuestas.filter((r) => r.estado === e.estado).sort(porNombre) }))
  const totales = grupos.map((g) => `${g.emoji} ${g.titulo}: ${g.lista.length}`).join('  ')
  const listas = grupos
    .filter((g) => g.lista.length > 0)
    .flatMap((g) => [
      '',
      `${g.emoji} *${g.titulo} (${g.lista.length})*`,
      ...g.lista.map((r) => `• ${r.nombre}${r.motivo && g.estado !== 'confirmado' ? ` (${r.motivo})` : ''}`),
    ])
  return [totales, ...listas]
}

export const armarMensajeConvocatoria = (p: DatosPartido, link: string) => {
  const fecha = new Date(p.fecha_hora).toLocaleString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: ZONA_HORARIA,
  })
  return [
    '⚽ *Convocatoria*',
    `Rival: ${p.rival}`,
    `📅 ${fecha} hs`,
    p.cancha ? `📍 Cancha: ${p.cancha}` : null,
    ...(p.respuestas ? ['', ...armarResumen(p.respuestas)] : []),
    '',
    'Confirmá tu asistencia (Voy / 1T / 2T / Baja) acá 👇',
    link,
  ]
    .filter((l) => l !== null)
    .join('\n')
}
