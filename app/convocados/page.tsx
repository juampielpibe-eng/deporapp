import { esRolDt } from '@/lib/roles'
import Volver from '@/components/Volver'
import { ESTADO, JUEGAN } from '@/lib/estados'
import { createClient } from '@/lib/supabase/server'

type JugadorInfo = { nombre: string; apodo: string | null; numero_camiseta: number | null }

// Los que juegan se ven siempre; los que no respondieron o están de baja, solo el DT
const grupos = [
  { estado: 'confirmado', titulo: 'Voy', color: ESTADO.voy, soloDt: false },
  { estado: 'primer_tiempo', titulo: '1er tiempo', color: ESTADO.parcial, soloDt: false },
  { estado: 'segundo_tiempo', titulo: '2do tiempo', color: ESTADO.parcial, soloDt: false },
  { estado: 'baja', titulo: 'Baja', color: ESTADO.baja, soloDt: true },
  { estado: 'pendiente', titulo: 'Sin responder', color: ESTADO.pendiente, soloDt: true },
]

export default async function ConvocadosPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: perfil } = await supabase.from('profiles').select('rol').eq('id', user?.id ?? '').single()
  const esDt = esRolDt(perfil?.rol)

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
        .select('estado, motivo, jugador_id, profiles(nombre, apodo, numero_camiseta)')
        .eq('partido_id', partido.id)
    : { data: null }

  const info = (c: { profiles: unknown }) => c.profiles as JugadorInfo | null
  const nombre = (c: { profiles: unknown }) => info(c)?.apodo || info(c)?.nombre || ''
  const juegan = (convocados ?? []).filter((c) => JUEGAN.includes(c.estado))

  return (
    <main className="mx-auto max-w-md space-y-4 p-4">
      <Volver />
      <h1 className="text-5xl font-semibold tracking-tight">Convocados</h1>

      {!partido ? (
        <p className="rounded-3xl bg-depor-panel p-6 text-center text-depor-suave">No hay un próximo partido.</p>
      ) : (
        <>
          <p className="text-sm font-semibold">{juegan.length} van a jugar · vs {partido.rival}</p>
          {juegan.length === 0 && <p className="rounded-3xl bg-depor-panel p-5 text-depor-suave">Todavía no confirmó nadie.</p>}

          {grupos
            .filter((g) => esDt || !g.soloDt)
            .map(({ estado, titulo, color }) => {
              const lista = (convocados ?? [])
                .filter((c) => c.estado === estado)
                .sort((x, y) => nombre(x).localeCompare(nombre(y), 'es'))
              if (!lista.length) return null
              return (
                <section key={estado}>
                  <h2 className={`mb-1 inline-block rounded-full px-3 py-1 text-sm font-semibold ${color}`}>{titulo} ({lista.length})</h2>
                  <ul className="divide-y divide-depor-celeste rounded-3xl bg-depor-panel">
                    {lista.map((c) => (
                      <li key={c.jugador_id} className="flex gap-3 px-5 py-3">
                        <span className="w-8 text-depor-suave">{info(c)?.numero_camiseta ?? '–'}</span>
                        <span>
                          {nombre(c)}
                          {c.motivo && <span className="text-depor-suave"> · {c.motivo}</span>}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )
            })}
        </>
      )}
    </main>
  )
}
