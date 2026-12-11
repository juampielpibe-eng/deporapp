import { ETIQUETA_TIEMPO, JUEGAN } from '@/lib/estados'
import { esRolDt } from '@/lib/roles'
import Volver from '@/components/Volver'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import CierrePartidoForm, { type JugadorCierre } from '@/components/CierrePartidoForm'

type PerfilEmbebido = { nombre: string; apodo: string | null }

export default async function CierrePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: perfil } = await supabase.from('profiles').select('rol').eq('id', user?.id ?? '').single()
  if (!esRolDt(perfil?.rol)) redirect('/')

  const { data: partido } = await supabase
    .from('partidos')
    .select('id, rival')
    .eq('estado', 'proximo')
    .order('fecha_hora', { ascending: true })
    .limit(1)
    .maybeSingle()

  const { data: convocados } = partido
    ? await supabase
        .from('convocatorias')
        .select('jugador_id, estado, es_titular, profiles(nombre, apodo)')
        .eq('partido_id', partido.id)
        .in('estado', JUEGAN)
    : { data: null }

  const jugadores: JugadorCierre[] = (convocados ?? []).map((c) => {
    const p = c.profiles as unknown as PerfilEmbebido
    return { id: c.jugador_id, nombre: p.apodo || p.nombre, es_titular: c.es_titular, soloUnTiempo: c.estado in ETIQUETA_TIEMPO }
  })

  return (
    <main className="mx-auto max-w-md p-4 space-y-4">
      <Volver />
      <h1 className="text-4xl font-semibold tracking-tight">Cerrar partido{partido ? ` · vs ${partido.rival}` : ''}</h1>
      {!partido ? (
        <p className="rounded-3xl bg-depor-panel p-6 text-center text-depor-suave">No hay un partido pendiente para cerrar.</p>
      ) : (
        <CierrePartidoForm partidoId={partido.id} jugadores={jugadores} />
      )}
    </main>
  )
}
