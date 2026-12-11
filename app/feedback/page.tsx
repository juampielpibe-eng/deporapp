import { esRolDt } from '@/lib/roles'
import Volver from '@/components/Volver'
import Link from 'next/link'
import { PenLine, Users } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import MarcarLeido from '@/components/MarcarLeido'
import { ZONA_HORARIA } from '@/lib/mensajes'

type PartidoEmbebido = { rival: string; fecha_hora: string }

export default async function FeedbackPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: perfil } = await supabase.from('profiles').select('rol').eq('id', user?.id ?? '').single()

  const { data: feedbacks } = await supabase
    .from('feedback')
    .select('id, mensaje, leido, created_at, partidos(rival, fecha_hora)')
    .eq('jugador_id', user?.id ?? '')
    .order('created_at', { ascending: false })

  const { data: deEquipo } = await supabase
    .from('feedback_equipo')
    .select('partido_id, mensaje, updated_at, partidos(rival, fecha_hora)')
    .order('updated_at', { ascending: false })

  const nuevos = (feedbacks ?? []).filter((f) => !f.leido).map((f) => f.id)

  return (
    <main className="mx-auto max-w-md p-4 space-y-4">
      <Volver />
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-4xl font-semibold tracking-tight">Mi feedback</h1>
        {esRolDt(perfil?.rol) && (
          <Link href="/feedback/nuevo" className="flex flex-col items-center gap-1 text-xs font-medium">
            <span className="flex size-14 items-center justify-center rounded-full bg-depor-naranja text-slate-950"><PenLine /></span>
            Escribir
          </Link>
        )}
      </div>
      <MarcarLeido ids={nuevos} />

      {(deEquipo ?? []).length > 0 && (
        <ul className="space-y-3">
          {(deEquipo ?? []).map((e) => {
            const p = e.partidos as unknown as PartidoEmbebido
            return (
              <li key={e.partido_id} className="space-y-2 rounded-3xl bg-depor-naranja/40 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Users size={16} />
                  Equipo · vs {p.rival} · {new Date(p.fecha_hora).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', timeZone: ZONA_HORARIA })}
                </div>
                <p className="whitespace-pre-line text-lg">{e.mensaje}</p>
              </li>
            )
          })}
        </ul>
      )}

      {(feedbacks ?? []).length === 0 ? (
        <p className="rounded-3xl bg-depor-panel p-6 text-center text-depor-suave">Todavía no recibiste feedback individual del DT.</p>
      ) : (
        <ul className="space-y-3">
          {(feedbacks ?? []).map((f) => {
            const p = f.partidos as unknown as PartidoEmbebido
            return (
              <li key={f.id} className="rounded-3xl bg-depor-panel p-4 space-y-2">
                <div className="flex items-center justify-between text-sm text-depor-suave">
                  <span>
                    vs {p.rival} · {new Date(p.fecha_hora).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', timeZone: ZONA_HORARIA })}
                  </span>
                  {!f.leido && <span className="rounded-full bg-depor-naranja text-slate-950 font-bold px-2 py-0.5">Nuevo</span>}
                </div>
                <p className="whitespace-pre-line text-lg">{f.mensaje}</p>
              </li>
            )
          })}
        </ul>
      )}
    </main>
  )
}
