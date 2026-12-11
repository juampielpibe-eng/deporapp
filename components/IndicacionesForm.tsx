'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Save } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export default function IndicacionesForm({ partidoId, inicial }: { partidoId: string; inicial: string | null }) {
  const router = useRouter()
  const [texto, setTexto] = useState(inicial ?? '')
  const [guardando, setGuardando] = useState(false)
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null)

  const guardar = async () => {
    setGuardando(true)
    setMensaje(null)
    const { error } = await createClient()
      .from('partidos')
      .update({ indicaciones_previas: texto.trim() || null })
      .eq('id', partidoId)
    setGuardando(false)
    setMensaje(error ? { ok: false, texto: 'No pudimos guardar. Probá de nuevo.' } : { ok: true, texto: '¡Indicaciones guardadas!' })
    if (!error) router.refresh()
  }

  return (
    <div className="space-y-3">
      <textarea
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        rows={5}
        placeholder="Conceptos tácticos, hora de llegada, qué llevar…"
        className="w-full rounded-xl bg-depor-panel border border-depor-celeste px-4 py-3 text-lg"
      />
      {mensaje && <p role="alert" className={mensaje.ok ? 'text-depor-ok' : 'text-depor-error'}>{mensaje.texto}</p>}
      <button onClick={guardar} disabled={guardando} aria-label="Guardar indicaciones" className="w-full flex items-center justify-center gap-2 h-16 rounded-full bg-depor-naranja text-slate-950 font-bold text-lg disabled:opacity-60">
        {guardando ? <Loader2 className="animate-spin" /> : <Save />}
      </button>
    </div>
  )
}
