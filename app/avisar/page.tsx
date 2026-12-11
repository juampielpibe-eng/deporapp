import Volver from '@/components/Volver'
import CompartirWhatsApp from '@/components/CompartirWhatsApp'
import ActualizarSolo from '@/components/ActualizarSolo'
import type { Respuesta } from '@/lib/mensajes'
import { createClient } from '@/lib/supabase/server'

export default async function AvisarPage() {
  const supabase = await createClient()

  const { data: partido } = await supabase
    .from('partidos')
    .select('id, rival, cancha, fecha_hora')
    .eq('estado', 'proximo')
    .order('fecha_hora', { ascending: true })
    .limit(1)
    .maybeSingle()

  const { data: convocados } = partido
    ? await supabase.from('convocatorias').select('estado, motivo, profiles(nombre, apodo)').eq('partido_id', partido.id)
    : { data: null }
  const respuestas: Respuesta[] = (convocados ?? []).map((c) => {
    const p = c.profiles as unknown as { nombre: string; apodo: string | null }
    return { nombre: p.apodo || p.nombre, estado: c.estado, motivo: c.motivo }
  })

  return (
    <main className="mx-auto max-w-md space-y-4 p-4">
      <Volver />
      <h1 className="text-5xl font-semibold tracking-tight">Avisar</h1>
      {partido ? (
        <>
          <ActualizarSolo />
          <CompartirWhatsApp rival={partido.rival} cancha={partido.cancha} fecha_hora={partido.fecha_hora} respuestas={respuestas} />
        </>
      ) : (
        <p className="rounded-3xl bg-depor-panel p-6 text-center text-depor-suave">No hay un próximo partido.</p>
      )}
    </main>
  )
}
