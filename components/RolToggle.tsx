'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Shield } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

type Props = { id: string; nombre: string; esDt: boolean }

export default function RolToggle({ id, nombre, esDt }: Props) {
  const router = useRouter()
  const [dt, setDt] = useState(esDt)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(false)

  const cambiar = async () => {
    setGuardando(true)
    setError(false)
    const nuevo = !dt
    const { error } = await createClient().from('profiles').update({ rol: nuevo ? 'dt' : 'jugador' }).eq('id', id)
    setGuardando(false)
    if (error) {
      setError(true)
      return
    }
    setDt(nuevo)
    router.refresh()
  }

  return (
    <div className="flex items-center gap-2">
      {error && <span role="alert" className="text-sm text-depor-error">Error</span>}
      <button
        onClick={cambiar}
        disabled={guardando}
        aria-pressed={dt}
        aria-label={dt ? `Quitar a ${nombre} como DT` : `Hacer DT a ${nombre}`}
        className={`flex size-12 items-center justify-center rounded-full border-2 disabled:opacity-60 ${dt ? 'border-depor-tinta bg-depor-naranja text-slate-950' : 'border-transparent bg-depor-superficie'}`}
      >
        {guardando ? <Loader2 className="animate-spin" size={20} /> : <Shield size={20} />}
      </button>
    </div>
  )
}
