import { JUEGAN } from '@/lib/estados'
import { esRolDt } from '@/lib/roles'
import Volver from '@/components/Volver'
import { notFound } from 'next/navigation'
import { CalendarDays, MapPin } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import PagosPartido, { type JugadorPago } from '@/components/PagosPartido'
import Pizarra,{ type JugadorPizarra } from '@/components/Pizarra'
import { ZONA_HORARIA } from '@/lib/mensajes'

type PerfilEmbebido = { nombre: string; apodo: string | null; posicion: string | null; numero_camiseta: number | null }

export default async function DetallePartidoPage({ params }: { params: { id: string } }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: perfil } = await supabase.from('profiles').select('rol').eq('id', user?.id ?? '').single()

  const { data: partido } = await supabase.from('partidos').select('*').eq('id', params.id).eq('estado', 'jugado').maybeSingle()
  if (!partido) notFound()

  const { data: convocados } = await supabase
    .from('convocatorias')
    .select('jugador_id, es_titular, pos_x, pos_y, profiles(nombre, apodo, posicion, numero_camiseta)')
    .eq('partido_id', partido.id)
    .in('estado', JUEGAN)
  const { data: stats } = await supabase
    .from('estadisticas_partido')
    .select('jugador_id, minutos, goles, asistencias, amarillas, rojas, profiles(nombre, apodo)')
    .eq('partido_id', partido.id)

  // Solo el DT puede leer esta tabla (RLS); a los jugadores ni se la pedimos
  const { data: notaDt } = esRolDt(perfil?.rol)
    ? await supabase.from('notas_dt').select('notas').eq('partido_id', partido.id).maybeSingle()
    : { data: null }

  // RLS: el DT ve todos los pagos; el jugador solo el suyo
  const { data: pagos } = await supabase.from('pagos').select('jugador_id').eq('partido_id', partido.id)
  const pagaron = new Set((pagos ?? []).map((p) => p.jugador_id))
  const soyDt = esRolDt(perfil?.rol)
  const lista: JugadorPago[] = (convocados ?? [])
    .map((c) => {
      const p = c.profiles as unknown as PerfilEmbebido
      return { id: c.jugador_id, nombre: p.apodo || p.nombre, pagado: pagaron.has(c.jugador_id) }
    })
    .sort((a, b) => a.nombre.localeCompare(b.nombre))
  const miPago = lista.find((j) => j.id === user?.id)

  const jugadores: JugadorPizarra[] = (convocados ?? []).map((c) => {
    const p = c.profiles as unknown as PerfilEmbebido
    return { id: c.jugador_id, nombre: p.apodo || p.nombre, numero: p.numero_camiseta, posicion: p.posicion, es_titular: c.es_titular, pos_x: c.pos_x, pos_y: c.pos_y }
  })
  const filas = (stats ?? [])
    .map((s) => {
      const p = s.profiles as unknown as { nombre: string; apodo: string | null }
      return { ...s, nombre: p.apodo || p.nombre }
    })
    .sort((a, b) => b.goles - a.goles || b.asistencias - a.asistencias)

  return (
    <main className="mx-auto max-w-md p-4 space-y-5">
      <Volver href="/partidos" />

      <section className="rounded-3xl bg-depor-panel p-5 space-y-2 text-center">
        <h1 className="text-xl font-bold">vs {partido.rival}</h1>
        <p className="text-5xl font-bold">{partido.resultado_favor ?? 0} - {partido.resultado_contra ?? 0}</p>
        <p className="flex items-center justify-center gap-2 text-depor-suave">
          <CalendarDays size={18} />
          {new Date(partido.fecha_hora).toLocaleString('es-AR', { dateStyle: 'long', timeStyle: 'short', timeZone: ZONA_HORARIA })}
        </p>
        {partido.cancha && <p className="flex items-center justify-center gap-2 text-depor-suave"><MapPin size={18} />Cancha: {partido.cancha}</p>}
      </section>

      {partido.indicaciones_previas && (
        <section className="rounded-3xl bg-depor-panel p-4">
          <h2 className="text-sm uppercase tracking-wide text-depor-suave mb-1">Indicaciones previas</h2>
          <p className="whitespace-pre-line">{partido.indicaciones_previas}</p>
        </section>
      )}

      {notaDt?.notas && (
        <section className="rounded-3xl bg-depor-panel p-4">
          <h2 className="text-sm uppercase tracking-wide text-depor-suave mb-1">Tus notas del partido</h2>
          <p className="whitespace-pre-line">{notaDt.notas}</p>
        </section>
      )}

      {soyDt && lista.length > 0 && <PagosPartido partidoId={partido.id} jugadores={lista} />}
      {!soyDt && miPago && (
        <section className={`rounded-3xl p-4 font-bold ${miPago.pagado ? 'bg-estado-voy text-white' : 'bg-depor-panel'}`}>
          {miPago.pagado ? 'Pagaste este partido ✓' : 'Todavía no figura tu pago de este partido'}
        </section>
      )}

      {jugadores.some((j) => j.es_titular) && (
        <section className="space-y-2">
          <h2 className="font-bold text-lg">Formación</h2>
          <Pizarra partidoId={partido.id} jugadores={jugadores} editable={false} />
        </section>
      )}

      {filas.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-bold text-lg">Estadísticas del partido</h2>
          <div className="overflow-x-auto rounded-3xl bg-depor-panel">
            <table className="w-full text-center">
              <thead className="text-sm text-depor-suave">
                <tr><th className="text-left p-3">Jugador</th><th>Min</th><th>⚽</th><th>🅰️</th><th>🟨</th><th>🟥</th></tr>
              </thead>
              <tbody>
                {filas.map((f) => (
                  <tr key={f.jugador_id} className={`border-t border-depor-celeste ${f.jugador_id === user?.id ? 'bg-depor-naranja/20 font-bold' : ''}`}>
                    <td className="text-left p-3">{f.nombre}</td>
                    <td>{f.minutos}</td><td>{f.goles}</td><td>{f.asistencias}</td><td>{f.amarillas}</td><td>{f.rojas}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  )
}
