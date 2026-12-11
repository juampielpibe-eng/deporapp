import { ESTADO } from '@/lib/estados'

type ConGoles = { resultado_favor: number | null; resultado_contra: number | null }

export const resultadoDe = (favor: number, contra: number) =>
  favor > contra
    ? { letra: 'G', clase: ESTADO.voy }
    : favor < contra
      ? { letra: 'P', clase: ESTADO.baja }
      : { letra: 'E', clase: ESTADO.empate }

// Balance de una lista de partidos jugados: PJ, ganados, empatados, perdidos y goles
export const balance = (partidos: ConGoles[]) => {
  let g = 0, e = 0, p = 0, gf = 0, gc = 0
  for (const x of partidos) {
    const f = x.resultado_favor ?? 0
    const c = x.resultado_contra ?? 0
    gf += f
    gc += c
    if (f > c) g++
    else if (f < c) p++
    else e++
  }
  return { pj: partidos.length, g, e, p, gf, gc }
}

export const textoBalance = (b: ReturnType<typeof balance>) =>
  b.pj === 0 ? 'Sin partidos jugados' : `${b.pj} PJ · ${b.g}G ${b.e}E ${b.p}P · ${b.gf}-${b.gc}`
