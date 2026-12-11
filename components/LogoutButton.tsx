'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, LogOut } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export default function LogoutButton() {
  const router = useRouter()
  const [saliendo, setSaliendo] = useState(false)

  const salir = async () => {
    setSaliendo(true)
    await createClient().auth.signOut()
    router.replace('/login')
    router.refresh()
  }

  return (
    <button
      onClick={salir}
      disabled={saliendo}
      aria-label="Salir"
      className="flex size-12 items-center justify-center rounded-full bg-depor-panel disabled:opacity-60"
    >
      {saliendo ? <Loader2 className="animate-spin" size={20} /> : <LogOut size={20} />}
    </button>
  )
}
