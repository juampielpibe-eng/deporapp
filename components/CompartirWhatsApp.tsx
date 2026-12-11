'use client'

import { useEffect, useState } from 'react'
import { Copy, Check, MessageCircle } from 'lucide-react'
import { armarMensajeConvocatoria, type Respuesta } from '@/lib/mensajes'

type Props = { rival: string; cancha: string | null; fecha_hora: string; respuestas?: Respuesta[] }

export default function CompartirWhatsApp(partido: Props) {
  const [copiado, setCopiado] = useState(false)
  const [error, setError] = useState(false)
  const [origen, setOrigen] = useState('')

  useEffect(() => setOrigen(window.location.origin), [])

  const mensaje = armarMensajeConvocatoria(partido, origen)

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(mensaje)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } catch {
      setError(true)
    }
  }

  return (
    <div className="space-y-3">
      <pre className="whitespace-pre-wrap rounded-xl bg-depor-panel p-4 font-sans">{mensaje}</pre>
      <a
        href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-2 h-16 rounded-full bg-green-400 text-slate-950 font-bold text-lg"
      >
        <MessageCircle aria-hidden /> WhatsApp
      </a>
      <button onClick={copiar} aria-label="Copiar mensaje" className="w-full flex items-center justify-center gap-2 h-16 rounded-full bg-depor-panel font-bold">
        {copiado ? <Check /> : <Copy />} {copiado && '¡Copiado!'}
      </button>
      {error && <p role="alert" className="text-depor-error">No pudimos copiar. Mantené apretado el texto para copiarlo a mano.</p>}
    </div>
  )
}
