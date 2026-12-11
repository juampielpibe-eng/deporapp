import Link from 'next/link'
import { notFound } from 'next/navigation'
import Volver from '@/components/Volver'
import SelectorTemporada from '@/components/SelectorTemporada'
import { enTemporada, temporadaElegida, temporadasDe } from '@/lib/temporadas'
import { createClient } from '@/lib/supabase/server'
import { esRolDt } from '@/lib/roles'
import { balance, resultadoDe } from '@/lib/resultados'
import { ZONA_HORARIA } from '@/lib/mensajes'

export default async function RivalDetallePage({ params, searchParams }: { params: { id: string }; searchParams: { t?: string } }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: perfil } = await supabase.from('profiles').select('rol').eq('id', user?.id ?? '').single()
  const esDt = esRolDt(perfil?.rol)

  const { data: rival } = await supabase.from('rivales').select('id, nombre').eq('id', params.id).maybeSingle()
  if (!rival) notFound()

  const { data: todos } = await supabase
    .from('partidos')
    .select('id, fecha_hora, cancha, resultado_favor, resultado_contra, indicaciones_previas')
    .eq('rival_id', rival.id)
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
    const pf = s.profiles as unknown as { nombre: string; apodo: string | null }
    const j = porJugador.get(s.jugador_id) ?? { nombre: pf.apodo || pf.nombre, pj: 0, g: 0, a: 0 }
    if (s.minutos > 0) j.pj += 1
    j.g += s.goles
    j.a += s.asistencias
    porJugador.set(s.jugador_id, j)
  }
  const tabla = Array.from(porJugador.entries()).sort(([, x], [, y]) => y.g - x.g || y.a - x.a || y.pj - x.pj)
  const { data: deEquipo } = ids.length
    ? await supabase.from('feedback_equipo').select('partido_id, mensaje').in('partido_id', ids)
    : { data: [] }
  // Las notas del DT son privadas: solo se piden si sos DT (RLS igual lo garantiza)
  const { data: notas } = esDt && ids.length
    ? await supabase.from('notas_dt').select('partido_id, notas').in('partido_id', ids)
    : { data: [] }

  const b = balance(partidos ?? [])
  const resumen = [['PJ', b.pj], ['G', b.g], ['E', b.e], ['P', b.p]]

  return (
    <main className="mx-auto max-w-md space-y-4 p-4">
      <Volver href={temporada ? `/rivales?t=${temporada}` : '/rivales'} />
      <div>
        <h1 className="truncate text-5xl font-semibold tracking-tight">{rival.nombre}</h1>
        <p className="mt-1 text-sm font-semibold">Goles: {b.gf} a favor · {b.gc} en contra</p>
      </div>

      <SelectorTemporada base={`/rivales/${rival.id}`} temporadas={temporadas} actual={temporada} />

      <section className="grid grid-cols-4 rounded-3xl bg-depor-panel p-4 text-center">
        {resumen.map(([l, v]) => (
          <div key={l}><div className="text-2xl font-bold">{v}</div><div className="text-sm text-depor-suave">{l}</div></div>
        ))}
      </section>

      {(partidos ?? []).length === 0 ? (
        <p className="rounded-3xl bg-depor-panel p-6 text-center text-depor-suave">Todavía no jugaron contra este rival.</p>
      ) : (
        <>
        {tabla.length > 0 && (
          <section className="overflow-x-auto rounded-3xl bg-depor-panel">
            <table className="w-full text-center">
              <thead className="text-sm text-depor-suave">
                <tr><th className="p-3 text-left">Jugador</th><th>PJ</th><th>⚽</th><th>🅰️</th></tr>
              </thead>
              <tbody>
                {tabla.map(([id, j]) => (
                  <tr key={id} className={`border-t border-depor-celeste ${id === user?.id ? 'bg-depor-naranja/30 font-bold' : ''}`}>
                    <td className="p-3 text-left">{j.nombre}{id === user?.id && ' (vos)'}</td>
                    <td>{j.pj}</td><td>{j.g}</td><td>{j.a}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
        <ul className="space-y-3">
          {(partidos ?? []).map((p) => {
            const r = resultadoDe(p.resultado_favor ?? 0, p.resultado_contra ?? 0)
            const equipo = deEquipo?.find((e) => e.partido_id === p.id)?.mensaje
            const nota = notas?.find((n) => n.partido_id === p.id)?.notas
            return (
              <li key={p.id} className="space-y-3 rounded-3xl bg-depor-panel p-5">
                <Link href={`/partidos/${p.id}`} className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm text-depor-suave">
                      {new Date(p.fecha_hora).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: ZONA_HORARIA })}
                      {p.cancha && ` · Cancha: ${p.cancha}`}
                    </div>
                  </div>
                  <span className="text-3xl font-bold">{p.resultado_favor ?? 0}-{p.resultado_contra ?? 0}</span>
                  <span className={`flex size-9 shrink-0 items-center justify-center rounded-full font-bold ${r.clase}`}>{r.letra}</span>
                </Link>
                {p.indicaciones_previas && (
                  <p className="whitespace-pre-line border-t border-depor-celeste pt-3 text-sm"><strong>Indicaciones:</strong> {p.indicaciones_previas}</p>
                )}
                {equipo && <p className="whitespace-pre-line border-t border-depor-celeste pt-3 text-sm"><strong>Al equipo:</strong> {equipo}</p>}
                {nota && <p className="whitespace-pre-line border-t border-depor-celeste pt-3 text-sm"><strong>Notas del DT:</strong> {nota}</p>}
              </li>
            )
          })}
        </ul>
        </>
      )}
    </main>
  )
}
