import Link from 'next/link'
import { notFound } from 'next/navigation'
import Volver from '@/components/Volver'
import SelectorTemporada from '@/components/SelectorTemporada'
import { enTemporada, temporadaElegida, temporadasDe } from '@/lib/temporadas'
import { createClient } from '@/lib/supabase/server'
import { balance, resultadoDe } from '@/lib/resultados'
import { ZONA_HORARIA } from '@/lib/mensajes'

type PerfilEmbebido = { nombre: string; apodo: string | null }

export default async function CanchaDetallePage({ params, searchParams }: { params: { id: string }; searchParams: { t?: string } }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: cancha } = await supabase.from('canchas').select('id, nombre').eq('id', params.id).maybeSingle()
  if (!cancha) notFound()

  const { data: todos } = await supabase
    .from('partidos')
    .select('id, rival, fecha_hora, resultado_favor, resultado_contra')
    .eq('cancha_id', cancha.id)
    .eq('estado', 'jugado')
    .order('fecha_hora', { ascending: false })

  const temporadas = temporadasDe((todos ?? []).map((p) => p.fecha_hora))
  const temporada = temporadaElegida(searchParams.t, temporadas)
  const partidos = (todos ?? []).filter((p) => enTemporada(p.fecha_hora, temporada))

  const ids = partidos.map((p) => p.id)
  const { data: stats } = ids.length
    ? await supabase
        .from('estadisticas_partido')
        .select('jugador_id, minutos, goles, asistencias, profiles(nombre, apodo)')
        .in('partido_id', ids)
    : { data: [] }

  const porJugador = new Map<string, { nombre: string; pj: number; g: number; a: number }>()
  for (const s of stats ?? []) {
    const p = s.profiles as unknown as PerfilEmbebido
    const t = porJugador.get(s.jugador_id) ?? { nombre: p.apodo || p.nombre, pj: 0, g: 0, a: 0 }
    if (s.minutos > 0) t.pj += 1
    t.g += s.goles
    t.a += s.asistencias
    porJugador.set(s.jugador_id, t)
  }
  const tabla = Array.from(porJugador.entries()).sort(([, x], [, y]) => y.g - x.g || y.a - x.a || y.pj - x.pj)

  const b = balance(partidos ?? [])
  const resumen = [['PJ', b.pj], ['G', b.g], ['E', b.e], ['P', b.p]]

  return (
    <main className="mx-auto max-w-md space-y-4 p-4">
      <Volver href={temporada ? `/canchas?t=${temporada}` : '/canchas'} />
      <div>
        <h1 className="truncate text-5xl font-semibold tracking-tight">{cancha.nombre}</h1>
        <p className="mt-1 text-sm font-semibold">Goles: {b.gf} a favor · {b.gc} en contra</p>
      </div>

      <SelectorTemporada base={`/canchas/${cancha.id}`} temporadas={temporadas} actual={temporada} />

      <section className="grid grid-cols-4 rounded-3xl bg-depor-panel p-4 text-center">
        {resumen.map(([l, v]) => (
          <div key={l}><div className="text-2xl font-bold">{v}</div><div className="text-sm text-depor-suave">{l}</div></div>
        ))}
      </section>

      {(partidos ?? []).length === 0 ? (
        <p className="rounded-3xl bg-depor-panel p-6 text-center text-depor-suave">Todavía no jugaron en esta cancha.</p>
      ) : (
        <>
          {tabla.length > 0 && (
            <section className="overflow-x-auto rounded-3xl bg-depor-panel">
              <table className="w-full text-center">
                <thead className="text-sm text-depor-suave">
                  <tr><th className="p-3 text-left">Jugador</th><th>PJ</th><th>⚽</th><th>🅰️</th></tr>
                </thead>
                <tbody>
                  {tabla.map(([id, t]) => (
                    <tr key={id} className={`border-t border-depor-celeste ${id === user?.id ? 'bg-depor-naranja/30 font-bold' : ''}`}>
                      <td className="p-3 text-left">{t.nombre}{id === user?.id && ' (vos)'}</td>
                      <td>{t.pj}</td><td>{t.g}</td><td>{t.a}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          <ul className="space-y-2">
            {(partidos ?? []).map((p) => {
              const r = resultadoDe(p.resultado_favor ?? 0, p.resultado_contra ?? 0)
              return (
                <li key={p.id}>
                  <Link href={`/partidos/${p.id}`} className="flex items-center gap-3 rounded-3xl bg-depor-panel p-5">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm text-depor-suave">
                        {new Date(p.fecha_hora).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: ZONA_HORARIA })}
                      </div>
                      <div className="truncate text-xl font-bold">vs {p.rival}</div>
                    </div>
                    <span className="text-3xl font-bold">{p.resultado_favor ?? 0}-{p.resultado_contra ?? 0}</span>
                    <span className={`flex size-9 shrink-0 items-center justify-center rounded-full font-bold ${r.clase}`}>{r.letra}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </main>
  )
}
