'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

// Marca como leídos los feedbacks nuevos apenas el jugador abre la pantalla
export default function MarcarLeido({ ids }: { ids: string[] }) {
  const router = useRouter()

  useEffect(() => {
    if (ids.length === 0) return
    const marcar = async () => {
      const supabase = createClient()
      await Promise.all(ids.map((id) => supabase.rpc('marcar_feedback_leido', { p_id: id })))
      router.refresh()
    }
    marcar()
  }, [ids, router])

  return null
}
