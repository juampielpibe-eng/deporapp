'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Loader2, Plus } from 'lucide-react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import CompartirWhatsApp from '@/components/CompartirWhatsApp'

type Opcion = { id: string; nombre: string }

const input = 'w-full rounded-full bg-depor-panel border border-depor-celeste px-6 py-4 text-lg'
// Horarios redondos cada 30 minutos: 00:00, 00:30 … 23:30
const HORARIOS = Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`)

const mas ='flex size-14 shrink-0 items-center justify-center rounded-full bg-depor-panel border border-depor-celeste'

export default function NuevoPartidoForm({ rivales, canchas }: { rivales: Opcion[]; canchas: Opcion[] }) {
  const router = useRouter()
  const [rivalId, setRivalId] = useState('')
  const [canchaId, setCanchaId] = useState('')
  const [dia, setDia] = useState('')
  const [hora, setHora] = useState('')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [creado, setCreado] = useState<{ rival: string; cancha: string; fecha_hora: string } | null>(null)

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault()
    setCargando(true)
    setError(null)
    const supabase = createClient()
    // día y hora vienen sin zona horaria: se interpretan en la del celular del DT
    const fechaHora = new Date(`${dia}T${hora}`).toISOString()
    const { error } = await supabase.rpc('crear_partido', {
      p_rival_id: rivalId,
      p_cancha_id: canchaId,
      p_fecha_hora: fechaHora,
    })
    setCargando(false)
    if (error) {
      setError('No pudimos crear el partido. Revisá los datos y probá de nuevo.')
      return
    }
    setCreado({
      rival: rivales.find((r) => r.id === rivalId)?.nombre ?? '',
      cancha: canchas.find((c) => c.id === canchaId)?.nombre ?? '',
      fecha_hora: fechaHora,
    })
    router.refresh()
  }

  if (creado) {
    return (
      <div className="space-y-4">
        <p className="text-depor-ok font-bold">¡Partido creado y jugadores convocados! Ahora avisales por WhatsApp:</p>
        <CompartirWhatsApp {...creado} />
        <Link href="/" className="block text-center underline text-depor-suave py-2">Ir al inicio</Link>
      </div>
    )
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <div className="flex items-center gap-2">
        <select aria-label="Rival" className={input} value={rivalId} onChange={(e) => setRivalId(e.target.value)} required>
          <option value="" disabled>Rival</option>
          {rivales.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
        </select>
        <Link href="/rivales" aria-label="Administrar rivales" className={mas}><Plus /></Link>
      </div>
      <div className="flex items-center gap-2">
        <label className="block min-w-0 flex-1">
          <span className="block font-bold mb-1">Cancha:</span>
          <select className={input} value={canchaId} onChange={(e) => setCanchaId(e.target.value)} required>
            <option value="" disabled>Elegí la cancha</option>
            {canchas.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
        </label>
        <Link href="/canchas" aria-label="Administrar canchas" className={`${mas} mt-7`}><Plus /></Link>
      </div>
      {(rivales.length === 0 || canchas.length === 0) && (
        <p className="text-depor-suave">Primero cargá al menos un rival y una cancha con los botones “+”.</p>
      )}
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <input aria-label="Fecha" className={input} type="date" value={dia} onChange={(e) => setDia(e.target.value)} required />
        <select aria-label="Hora" className={`${input} w-auto`} value={hora} onChange={(e) => setHora(e.target.value)} required>
          <option value="" disabled>Hora</option>
          {HORARIOS.map((h) => <option key={h} value={h}>{h}</option>)}
        </select>
      </div>
      {error && <p role="alert" className="text-depor-error">{error}</p>}
      <button disabled={cargando} aria-label="Crear y convocar a todos" className="w-full h-16 rounded-full bg-depor-naranja text-slate-950 font-bold text-lg flex items-center justify-center disabled:opacity-60">
        {cargando ? <Loader2 className="animate-spin" /> : <Check />}
      </button>
    </form>
  )
}
