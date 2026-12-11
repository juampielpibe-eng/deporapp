import Volver from '@/components/Volver'
import CatalogoLista from '@/components/CatalogoLista'
import SelectorTemporada from '@/components/SelectorTemporada'
import { createClient } from '@/lib/supabase/server'
import { esRolDt } from '@/lib/roles'
import { balance, textoBalance } from '@/lib/resultados'
import { enTemporada, temporadaElegida, temporadasDe } from '@/lib/temporadas'

export default async function CanchasPage({ searchParams }: { searchParams: { t?: string } }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: perfil } = await supabase.from('profiles').select('rol').eq('id', user?.id ?? '').single()

  const { data: canchas } = await supabase.from('canchas').select('id, nombre').order('nombre', { ascending: true })
  const { data: jugados } = await supabase
    .from('partidos')
    .select('cancha_id, fecha_hora, resultado_favor, resultado_contra')
    .eq('estado', 'jugado')

  const temporadas = temporadasDe((jugados ?? []).map((p) => p.fecha_hora))
  const temporada = temporadaElegida(searchParams.t, temporadas)

  const items = (canchas ?? []).map((c) => ({
    id: c.id,
    nombre: c.nombre,
    resumen: textoBalance(balance((jugados ?? []).filter((p) => p.cancha_id === c.id && enTemporada(p.fecha_hora, temporada)))),
  }))

  return (
    <main className="mx-auto max-w-md space-y-4 p-4">
      <Volver href={temporada ? `/estadisticas?t=${temporada}` : '/estadisticas'} />
      <h1 className="text-5xl font-semibold tracking-tight">Canchas</h1>
      <SelectorTemporada base="/canchas" temporadas={temporadas} actual={temporada} />
      <CatalogoLista tabla="canchas" items={items} editable={esRolDt(perfil?.rol)} placeholder="Nueva cancha" query={temporada ? `?t=${temporada}` : ''} />
    </main>
  )
}
