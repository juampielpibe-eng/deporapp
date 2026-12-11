import { ZONA_HORARIA } from '@/lib/mensajes'

// Temporada = año calendario del partido (en la zona horaria del equipo)
export const temporadaDe = (fechaHora: string) =>
  Number(new Date(fechaHora).toLocaleString('en-US', { year: 'numeric', timeZone: ZONA_HORARIA }))

export const temporadasDe = (fechas: string[]) =>
  Array.from(new Set(fechas.map(temporadaDe))).sort((a, b) => b - a)

// Lee ?t=2026 de la URL; cualquier otro valor significa "todas"
export const temporadaElegida = (t: string | undefined, disponibles: number[]) => {
  const n = Number(t)
  return disponibles.includes(n) ? n : null
}

export const enTemporada = (fechaHora: string, temporada: number | null) =>
  temporada === null || temporadaDe(fechaHora) === temporada
