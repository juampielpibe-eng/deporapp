import Link from 'next/link'
import { MapPinned, Swords } from 'lucide-react'
import Volver from '@/components/Volver'
import SelectorTemporada from '@/components/SelectorTemporada'
import { createClient } from '@/lib/supabase/server'
import { enTemporada, temporadaElegida, temporadasDe } from '@/lib/temporadas'

type Fila = { partido_id: string; jugador_id: string; minutos: number; goles: number; asistencias: number; amarillas: number; rojas: number; profiles: unknown; partidos: unknown }
type PerfilEmbebido = { nombre: string; apodo: string | null }

export default async function EstadisticasPage({ searchParams }: { searchParams: { t?: string } }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: filas } = await supabase
    .from('estadisticas_partido')
    .select('partido_id, jugador_id, minutos, goles, asistencias, amarillas, rojas, profiles(nombre, apodo), partidos(fecha_hora)')
  const { data: jugados } = await supabase
    .from('partidos')
    .select('fecha_hora, resultado_favor, resultado_contra')
    .eq('estado', 'jugado')

  const temporadas = temporadasDe((jugados ?? []).map((p) => p.fecha_hora))
  const temporada = temporadaElegida(searchParams.t, temporadas)
  const hrefT = (base: string) => (temporada ? `${base}?t=${temporada}` : base)

  const porJugador = new Map<string, { nombre: string; pj: number; min: number; g: number; a: number; am: number; r: number }>()
  for (const f of (filas ?? []) as Fila[]) {
    const fecha = (f.partidos as { fecha_hora: string } | null)?.fecha_hora
    if (!fecha || !enTemporada(fecha, temporada)) continue
    const p = f.profiles as PerfilEmbebido
    const t = porJugador.get(f.jugador_id) ?? { nombre: p.apodo || p.nombre, pj: 0, min: 0, g: 0, a: 0, am: 0, r: 0 }
    if (f.minutos > 0) t.pj += 1
    t.min += f.minutos
    t.g += f.goles
    t.a += f.asistencias
    t.am += f.amarillas
    t.r += f.rojas
    porJugador.set(f.jugador_id, t)
  }
  const tabla = Array.from(porJugador.entries()).sort(([, x], [, y]) => y.g - x.g || y.a - x.a)

  const partidos = (jugados ?? []).filter((p) => enTemporada(p.fecha_hora, temporada))
  const g = partidos.filter((p) => (p.resultado_favor ?? 0) > (p.resultado_contra ?? 0)).length
  const e = partidos.filter((p) => p.resultado_favor === p.resultado_contra).length
  const gf = partidos.reduce((s, p) => s + (p.resultado_favor ?? 0), 0)
  const gc = partidos.reduce((s, p) => s + (p.resultado_contra ?? 0), 0)

  return (
    <main className="mx-auto max-w-md p-4 space-y-5">
      <Volver />
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-4xl font-semibold tracking-tight">Estadísticas</h1>
        <div className="flex gap-3">
          <Link href={hrefT('/rivales')} className="flex flex-col items-center gap-1 text-xs font-medium">
            <span className="flex size-14 items-center justify-center rounded-full bg-depor-panel"><Swords /></span>
            Rivales
          </Link>
          <Link href={hrefT('/canchas')} className="flex flex-col items-center gap-1 text-xs font-medium">
            <span className="flex size-14 items-center justify-center rounded-full bg-depor-panel"><MapPinned /></span>
            Canchas
          </Link>
        </div>
      </div>

      <SelectorTemporada base="/estadisticas" temporadas={temporadas} actual={temporada} />

      {partidos.length === 0 ? (
        <p className="rounded-3xl bg-depor-panel p-6 text-center text-depor-suave">Todavía no hay partidos jugados.</p>
      ) : (
        <>
          <section className="rounded-3xl bg-depor-panel p-4 grid grid-cols-4 text-center">
            {[['PJ', partidos.length], ['G', g], ['E', e], ['P', partidos.length - g - e]].map(([l, v]) => (
              <div key={l}><div className="text-2xl font-bold">{v}</div><div className="text-sm text-depor-suave">{l}</div></div>
            ))}
            <p className="col-span-4 pt-3 text-depor-suave">Goles: {gf} a favor · {gc} en contra</p>
          </section>

          <section className="overflow-x-auto rounded-3xl bg-depor-panel">
            <table className="w-full text-center">
              <thead className="text-sm text-depor-suave">
                <tr>
                  <th className="text-left p-3">Jugador</th><th>PJ</th><th>Min</th><th>⚽</th><th>🅰️</th><th>🟨</th><th>🟥</th>
                </tr>
              </thead>
              <tbody>
                {tabla.map(([id, t]) => (
                  <tr key={id} className={`border-t border-depor-celeste ${id === user?.id ? 'bg-depor-naranja/20 font-bold' : ''}`}>
                    <td className="text-left p-3">{t.nombre}{id === user?.id && ' (vos)'}</td>
                    <td>{t.pj}</td><td>{t.min}</td><td>{t.g}</td><td>{t.a}</td><td>{t.am}</td><td>{t.r}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </main>
  )
}
