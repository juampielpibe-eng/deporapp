import { ETIQUETA_TIEMPO, JUEGAN } from '@/lib/estados'
import { esRolDt } from '@/lib/roles'
import Volver from '@/components/Volver'
import { createClient } from '@/lib/supabase/server'
import Pizarra, { type JugadorPizarra } from '@/components/Pizarra'

type PerfilEmbebido = { nombre: string; apodo: string | null; posicion: string | null; numero_camiseta: number | null }

export default async function PizarraPage() {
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

  const { data: convocados } = partido
    ? await supabase
        .from('convocatorias')
        .select('jugador_id, estado, es_titular, pos_x, pos_y, profiles(nombre, apodo, posicion, numero_camiseta)')
        .eq('partido_id', partido.id)
        .in('estado', JUEGAN)
    : { data: null }

  const jugadores: JugadorPizarra[] = (convocados ?? []).map((c) => {
    const p = c.profiles as unknown as PerfilEmbebido
    return {
      id: c.jugador_id,
      nombre: p.apodo || p.nombre,
      numero: p.numero_camiseta,
      posicion: p.posicion,
      es_titular: c.es_titular,
      pos_x: c.pos_x,
      pos_y: c.pos_y,
      tiempo: ETIQUETA_TIEMPO[c.estado] ?? null,
    }
  })

  return (
    <main className="mx-auto max-w-md p-4 space-y-4">
      <Volver />
      <h1 className="text-4xl font-semibold tracking-tight">Pizarra{partido ? ` · vs ${partido.rival}` : ''}</h1>
      {!partido ? (
        <p className="rounded-3xl bg-depor-panel p-6 text-center text-depor-suave">No hay un próximo partido.</p>
      ) : jugadores.length === 0 ? (
        <p className="rounded-3xl bg-depor-panel p-6 text-center text-depor-suave">
          Todavía no hay jugadores confirmados para armar la formación.
        </p>
      ) : (
        <>
          <Pizarra partidoId={partido.id} jugadores={jugadores} editable={esRolDt(perfil?.rol)} />
          {partido.indicaciones_previas && (
            <section className="rounded-3xl bg-depor-panel p-4 whitespace-pre-line">{partido.indicaciones_previas}</section>
          )}
        </>
      )}
    </main>
  )
}
