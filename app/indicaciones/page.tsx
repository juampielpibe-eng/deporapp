import { esRolDt } from '@/lib/roles'
import Volver from '@/components/Volver'
import IndicacionesForm from '@/components/IndicacionesForm'
import { createClient } from '@/lib/supabase/server'

export default async function IndicacionesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: perfil } = await supabase.from('profiles').select('rol').eq('id', user?.id ?? '').single()

  const { data: partido } = await supabase
    .from('partidos')
    .select('id, rival, indicaciones_previas')
    .eq('estado', 'proximo')
    .order('fecha_hora', { ascending: true })
    .limit(1)
    .maybeSingle()

  return (
    <main className="mx-auto max-w-md space-y-4 p-4">
      <Volver />
      <h1 className="text-5xl font-semibold tracking-tight">Indicaciones</h1>
      {!partido ? (
        <p className="rounded-3xl bg-depor-panel p-6 text-center text-depor-suave">No hay un próximo partido.</p>
      ) : esRolDt(perfil?.rol) ? (
        <IndicacionesForm partidoId={partido.id} inicial={partido.indicaciones_previas} />
      ) : (
        <p className="whitespace-pre-line rounded-3xl bg-depor-panel p-5">
          {partido.indicaciones_previas || 'El DT todavía no cargó indicaciones.'}
        </p>
      )}
    </main>
  )
}
