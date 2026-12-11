import { JUEGAN } from '@/lib/estados'
import { esRolDt } from '@/lib/roles'
import Link from 'next/link'
import { Inbox } from 'lucide-react'
import Volver from '@/components/Volver'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import FeedbackForm, { type JugadorFeedback } from '@/components/FeedbackForm'

type PerfilEmbebido = { nombre: string; apodo: string | null }

export default async function NuevoFeedbackPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: perfil } = await supabase.from('profiles').select('rol').eq('id', user?.id ?? '').single()
  if (!esRolDt(perfil?.rol)) redirect('/feedback')

  const { data: partido } = await supabase
    .from('partidos')
    .select('id, rival')
    .eq('estado', 'jugado')
    .order('fecha_hora', { ascending: false })
    .limit(1)
    .maybeSingle()

  let jugadores: JugadorFeedback[] = []
  let notas: string | null = null
  let equipo: string | null = null
  if (partido) {
    const { data: n } = await supabase.from('notas_dt').select('notas').eq('partido_id', partido.id).maybeSingle()
    notas = n?.notas ?? null
    const { data: eq } = await supabase.from('feedback_equipo').select('mensaje').eq('partido_id', partido.id).maybeSingle()
    equipo = eq?.mensaje ?? null
    const { data: convocados } = await supabase
      .from('convocatorias')
      .select('jugador_id, profiles(nombre, apodo)')
      .eq('partido_id', partido.id)
      .in('estado', JUEGAN)
    const { data: enviados } = await supabase.from('feedback').select('jugador_id').eq('partido_id', partido.id)
    const yaEnviado = new Set((enviados ?? []).map((f) => f.jugador_id))

    jugadores = (convocados ?? []).filter((c) => c.jugador_id !== user?.id).map((c) => {
      const p = c.profiles as unknown as PerfilEmbebido
      return { id: c.jugador_id, nombre: p.apodo || p.nombre, yaEnviado: yaEnviado.has(c.jugador_id) }
    })
  }

  return (
    <main className="mx-auto max-w-md p-4 space-y-4">
      <Volver href="/feedback" />
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-4xl font-semibold tracking-tight">Feedback{partido ? ` · vs ${partido.rival}` : ''}</h1>
        <Link href="/feedback" className="flex shrink-0 flex-col items-center gap-1 text-xs font-medium">
          <span className="flex size-14 items-center justify-center rounded-full bg-depor-panel"><Inbox /></span>
          Recibidos
        </Link>
      </div>
      {!partido ? (
        <p className="rounded-3xl bg-depor-panel p-6 text-center text-depor-suave">
          Primero cerrá un partido para poder dar feedback.
        </p>
      ) : (
        <>
          {notas && (
            <section className="rounded-3xl bg-depor-panel p-4">
              <h2 className="text-sm uppercase tracking-wide text-depor-suave mb-1">Tus notas del partido</h2>
              <p className="whitespace-pre-line">{notas}</p>
            </section>
          )}
          <FeedbackForm partidoId={partido.id} dtId={user!.id} jugadores={jugadores} equipoInicial={equipo} />
        </>
      )}
    </main>
  )
}
