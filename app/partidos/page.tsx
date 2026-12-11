import Link from 'next/link'
import Volver from '@/components/Volver'
import SelectorTemporada from '@/components/SelectorTemporada'
import { enTemporada, temporadaElegida, temporadasDe } from '@/lib/temporadas'
import { ESTADO } from '@/lib/estados'
import { createClient } from '@/lib/supabase/server'
import { ZONA_HORARIA } from '@/lib/mensajes'

const resultadoDe = (favor: number, contra: number) =>
  favor > contra
    ? { letra: 'G', clase: ESTADO.voy }
    : favor < contra
      ? { letra: 'P', clase: ESTADO.baja }
      : { letra: 'E', clase: ESTADO.empate }

const filtros = [
  { letra: '', texto: 'Todos', label: 'Todos' },
  { letra: 'G', texto: 'G', label: 'Ganados' },
  { letra: 'E', texto: 'E', label: 'Empates' },
  { letra: 'P', texto: 'P', label: 'Perdidos' },
]

export default async function HistorialPage({ searchParams }: { searchParams: { r?: string; t?: string } }) {
  const supabase = await createClient()
  const { data: partidos, error } = await supabase
    .from('partidos')
    .select('id, rival, fecha_hora, cancha, resultado_favor, resultado_contra')
    .eq('estado', 'jugado')
    .order('fecha_hora', { ascending: false })

  const filtro = searchParams.r ?? ''
  const temporadas = temporadasDe((partidos ?? []).map((p) => p.fecha_hora))
  const temporada = temporadaElegida(searchParams.t, temporadas)
  const todos = (partidos ?? [])
    .filter((p) => enTemporada(p.fecha_hora, temporada))
    .map((p) => ({ ...p, r: resultadoDe(p.resultado_favor ?? 0, p.resultado_contra ?? 0) }))
  const visibles = filtro ? todos.filter((p) => p.r.letra === filtro) : todos

  return (
    <main className="mx-auto max-w-md space-y-4 p-4">
      <Volver />
      <div>
        <h1 className="text-5xl font-semibold tracking-tight">Partidos</h1>
        <p className="mt-1 text-sm font-semibold">{todos.length} jugados</p>
      </div>

      <SelectorTemporada base="/partidos" temporadas={temporadas} actual={temporada} params={{ r: filtro }} />

      <nav aria-label="Filtrar" className="grid grid-cols-4 gap-2">
        {filtros.map(({ letra, texto, label }) => (
          <Link
            key={label}
            href={`/partidos${letra || temporada ? '?' : ''}${[letra && `r=${letra}`, temporada && `t=${temporada}`].filter(Boolean).join('&')}`}
            aria-label={label}
            aria-current={filtro === letra ? 'page' : undefined}
            className={`flex h-14 items-center justify-center rounded-full text-sm font-semibold ${filtro === letra ? 'bg-depor-tinta text-depor-marino' : 'bg-depor-panel'}`}
          >
            {texto}
          </Link>
        ))}
      </nav>

      {error ? (
        <p role="alert" className="rounded-3xl border border-red-400 bg-depor-aviso p-5">No pudimos cargar el historial. Probá de nuevo.</p>
      ) : visibles.length === 0 ? (
        <p className="rounded-3xl bg-depor-panel p-6 text-center text-depor-suave">No hay partidos para mostrar.</p>
      ) : (
        <ul className="space-y-3">
          {visibles.map((p) => (
            <li key={p.id}>
              <Link href={`/partidos/${p.id}`} className="flex items-center gap-3 rounded-3xl bg-depor-panel p-5">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm text-depor-suave">
                    {new Date(p.fecha_hora).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: ZONA_HORARIA })}
                    {p.cancha && ` · Cancha: ${p.cancha}`}
                  </div>
                  <div className="truncate text-xl font-bold">vs {p.rival}</div>
                </div>
                <span className="text-3xl font-bold">{p.resultado_favor ?? 0}-{p.resultado_contra ?? 0}</span>
                <span className={`flex size-9 shrink-0 items-center justify-center rounded-full font-bold ${p.r.clase}`}>{p.r.letra}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
