import { redirect } from 'next/navigation'
import { Crown } from 'lucide-react'
import Volver from '@/components/Volver'
import RolToggle from '@/components/RolToggle'
import { createClient } from '@/lib/supabase/server'
import { esRolAdmin } from '@/lib/roles'

export default async function AdminPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: perfil } = await supabase.from('profiles').select('rol').eq('id', user?.id ?? '').single()
  if (!esRolAdmin(perfil?.rol)) redirect('/')

  const { data: perfiles, error } = await supabase
    .from('profiles')
    .select('id, nombre, apodo, rol')
    .order('nombre', { ascending: true })

  return (
    <main className="mx-auto max-w-md space-y-4 p-4">
      <Volver />
      <div>
        <h1 className="text-5xl font-semibold tracking-tight">DTs</h1>
        <p className="mt-1 text-sm font-semibold">Tocá el escudo para dar o quitar el rol</p>
      </div>

      {error ? (
        <p role="alert" className="rounded-3xl border border-red-400 bg-depor-aviso p-5">No pudimos cargar los usuarios. Probá de nuevo.</p>
      ) : (
        <ul className="space-y-2">
          {(perfiles ?? []).map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 rounded-3xl bg-depor-panel py-3 pl-5 pr-3">
              <span className="truncate font-semibold">{p.apodo || p.nombre}</span>
              {p.rol === 'admin' ? (
                <span aria-label="Administrador" className="flex size-12 items-center justify-center rounded-full bg-depor-tinta text-depor-marino">
                  <Crown size={20} />
                </span>
              ) : (
                <RolToggle id={p.id} nombre={p.apodo || p.nombre} esDt={p.rol === 'dt'} />
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
