// Colores de estado compartidos por toda la app (mismo tono en home, convocados, historial…).
export const ESTADO = {
  voy: 'bg-estado-voy text-neutral-950',
  parcial: 'bg-estado-parcial text-neutral-950', // juega solo un tiempo
  baja: 'bg-estado-baja text-white',
  pendiente: 'bg-depor-panel text-neutral-950',
  empate: 'bg-estado-parcial text-neutral-950',
} as const

export type EstadoAsistencia = 'pendiente' | 'confirmado' | 'primer_tiempo' | 'segundo_tiempo' | 'baja'

// Estados de quienes van a jugar (el partido completo o solo un tiempo)
export const JUEGAN: string[] = ['confirmado', 'primer_tiempo', 'segundo_tiempo']

export const ETIQUETA_TIEMPO: Record<string, string> = { primer_tiempo: '1T', segundo_tiempo: '2T' }