'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, X, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { ESTADO } from '@/lib/estados'

type Estado = 'confirmado' | 'primer_tiempo' | 'segundo_tiempo' | 'baja'

// "1T" / "2T": para quien sabe que va a llegar solo a un tiempo
const opciones: { estado: Estado; label: string; contenido: React.ReactNode; activo: string }[] = [
  { estado: 'confirmado', label: 'Voy', contenido: <Check size={28} />, activo: ESTADO.voy },
  { estado: 'primer_tiempo', label: 'Solo el primer tiempo', contenido: <span className="text-xl font-bold">1T</span>, activo: ESTADO.parcial },
  { estado: 'segundo_tiempo', label: 'Solo el segundo tiempo', contenido: <span className="text-xl font-bold">2T</span>, activo: ESTADO.parcial },
  { estado: 'baja', label: 'Baja', contenido: <X size={28} />, activo: ESTADO.baja },
]

type Props = {
  partidoId: string
  jugadorId: string
  estadoInicial: Estado | null
  motivoInicial: string | null
}

export default function AsistenciaButtons({ partidoId, jugadorId, estadoInicial, motivoInicial }: Props) {
  const router = useRouter()
  const [estado, setEstado] = useState<Estado | null>(estadoInicial)
  const [motivo, setMotivo] = useState(motivoInicial ?? '')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const guardar = async (nuevo: Estado, motivoActual = motivo) => {
    setGuardando(true)
    setError(null)
    const supabase = createClient()
    const { error } = await supabase
      .from('convocatorias')
      .upsert(
        { partido_id: partidoId, jugador_id: jugadorId, estado: nuevo, motivo: nuevo === 'confirmado' ? null : motivoActual || null },
        { onConflict: 'partido_id,jugador_id' }
      )
    setGuardando(false)
    if (error) {
      setError('No pudimos guardar tu respuesta. Probá de nuevo.')
      return
    }
    setEstado(nuevo)
    router.refresh()
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 gap-3">
        {opciones.map(({ estado: e, label, contenido, activo }) => (
          <button
            key={e}
            disabled={guardando}
            onClick={() => guardar(e)}
            aria-label={label}
            aria-pressed={estado === e}
            className={`flex h-16 items-center justify-center rounded-full border-2 disabled:opacity-60 ${estado === e ? activo + ' border-depor-tinta' : 'bg-depor-panel border-transparent'}`}
          >
            {guardando && estado !== e ? <Loader2 className="animate-spin" /> : contenido}
          </button>
        ))}
      </div>
      {estado && estado !== 'confirmado' && (
        <input
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          onBlur={() => estado && guardar(estado)}
          placeholder={estado === 'baja' ? 'Motivo (opcional)' : 'Aclaración (opcional), ej: llego tarde'}
          className="w-full rounded-xl bg-depor-panel border border-depor-celeste px-4 py-3"
        />
      )}
      {error && <p role="alert" className="text-depor-error">{error}</p>}
    </div>
  )
}
