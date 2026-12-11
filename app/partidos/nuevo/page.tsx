import { esRolDt } from '@/lib/roles'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import NuevoPartidoForm from '@/components/NuevoPartidoForm'

export default async function NuevoPartidoPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: perfil } = await supabase.from('profiles').select('rol').eq('id', user?.id ?? '').single()
  if (!esRolDt(perfil?.rol)) redirect('/')

  const { data: rivales } = await supabase.from('rivales').select('id, nombre').order('nombre', { ascending: true })
  const { data: canchas } = await supabase.from('canchas').select('id, nombre').order('nombre', { ascending: true })

  return (
    <main className="mx-auto max-w-md p-4 space-y-6">
      <h1 className="text-4xl font-semibold tracking-tight">Nuevo partido</h1>
      <NuevoPartidoForm rivales={rivales ?? []} canchas={canchas ?? []} />
    </main>
  )
}
