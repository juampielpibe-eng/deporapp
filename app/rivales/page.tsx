import Volver from '@/components/Volver'
import CatalogoLista from '@/components/CatalogoLista'
import SelectorTemporada from '@/components/SelectorTemporada'
import { createClient } from '@/lib/supabase/server'
import { esRolDt } from '@/lib/roles'
import { balance, textoBalance } from '@/lib/resultados'
import { enTemporada, temporadaElegida, temporadasDe } from '@/lib/temporadas'

export default async function RivalesPage({ searchParams }: { searchParams: { t?: string } }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: perfil } = await supabase.from('profiles').select('rol').eq('id', user?.id ?? '').single()

  const { data: rivales } = await supabase.from('rivales').select('id, nombre').order('nombre', { ascending: true })
  const { data: jugados } = await supabase
    .from('partidos')
    .select('rival_id, fecha_hora, resultado_favor, resultado_contra')
    .eq('estado', 'jugado')

  const temporadas = temporadasDe((jugados ?? []).map((p) => p.fecha_hora))
  const temporada = temporadaElegida(searchParams.t, temporadas)

  const items = (rivales ?? []).map((r) => ({
    id: r.id,
    nombre: r.nombre,
    resumen: textoBalance(balance((jugados ?? []).filter((p) => p.rival_id === r.id && enTemporada(p.fecha_hora, temporada)))),
  }))

  return (
    <main className="mx-auto max-w-md space-y-4 p-4">
      <Volver href={temporada ? `/estadisticas?t=${temporada}` : '/estadisticas'} />
      <h1 className="text-5xl font-semibold tracking-tight">Rivales</h1>
      <SelectorTemporada base="/rivales" temporadas={temporadas} actual={temporada} />
      <CatalogoLista tabla="rivales" items={items} editable={esRolDt(perfil?.rol)} placeholder="Nuevo rival" query={temporada ? `?t=${temporada}` : ''} />
    </main>
  )
}
