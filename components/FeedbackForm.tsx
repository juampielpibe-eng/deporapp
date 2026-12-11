'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Send, Users } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export type JugadorFeedback = { id: string; nombre: string; yaEnviado: boolean }

type Props = { partidoId: string; dtId: string; jugadores: JugadorFeedback[]; equipoInicial: string | null }

export default function FeedbackForm({ partidoId, dtId, jugadores, equipoInicial }: Props) {
  const router = useRouter()
  const [mensajes, setMensajes] = useState<Record<string, string>>({})
  const [enviados, setEnviados] = useState<Set<string>>(new Set(jugadores.filter((j) => j.yaEnviado).map((j) => j.id)))
  const [equipo, setEquipo] = useState(equipoInicial ?? '')
  const [equipoGuardado, setEquipoGuardado] = useState(equipoInicial ?? '')
  const [enviando, setEnviando] = useState(false)
  const [resultado, setResultado] = useState<{ ok: boolean; texto: string } | null>(null)

  const pendientes = jugadores.filter((j) => (mensajes[j.id] ?? '').trim())
  const equipoCambiado = equipo.trim() !== equipoGuardado.trim() && equipo.trim() !== ''
  const hayAlgo = pendientes.length > 0 || equipoCambiado

  const enviar = async () => {
    setEnviando(true)
    setResultado(null)
    const supabase = createClient()
    if (equipoCambiado) {
      const { error: errEquipo } = await supabase
        .from('feedback_equipo')
        .upsert({ partido_id: partidoId, dt_id: dtId, mensaje: equipo.trim(), updated_at: new Date().toISOString() })
      if (errEquipo) {
        setEnviando(false)
        setResultado({ ok: false, texto: 'No pudimos enviar el mensaje al equipo. Probá de nuevo.' })
        return
      }
      setEquipoGuardado(equipo.trim())
    }
    if (pendientes.length > 0) {
      const { error } = await supabase
        .from('feedback')
        .insert(pendientes.map((j) => ({ partido_id: partidoId, jugador_id: j.id, dt_id: dtId, mensaje: mensajes[j.id].trim() })))
      if (error) {
        setEnviando(false)
        setResultado({ ok: false, texto: 'No pudimos enviar el feedback individual. Probá de nuevo.' })
        return
      }
    }
    setEnviando(false)
    setEnviados((prev) => new Set([...Array.from(prev), ...pendientes.map((j) => j.id)]))
    setMensajes({})
    setResultado({ ok: true, texto: '¡Listo! Feedback enviado.' })
    router.refresh()
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2 rounded-3xl bg-depor-naranja/40 p-3">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 font-bold"><Users size={18} /> Todo el equipo</span>
          <span className="text-sm text-depor-suave">Lo ve todo el plantel</span>
        </div>
        <textarea
          rows={3}
          value={equipo}
          onChange={(e) => setEquipo(e.target.value)}
          placeholder="Mensaje para todos…"
          className="w-full rounded-xl bg-depor-superficie border border-depor-celeste px-3 py-2"
        />
      </div>
      <p className="text-depor-suave">Individual: es privado, cada jugador ve solo el suyo. Dejá en blanco a quien no quieras escribirle.</p>
      {jugadores.length === 0 && <p className="rounded-3xl bg-depor-panel p-5 text-center text-depor-suave">No hay otros jugadores confirmados en ese partido.</p>}
      {jugadores.map((j) => (
        <div key={j.id} className="rounded-3xl bg-depor-panel p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold">{j.nombre}</span>
            {enviados.has(j.id) && <span className="text-sm text-depor-ok">Ya enviado</span>}
          </div>
          <textarea
            rows={2}
            value={mensajes[j.id] ?? ''}
            onChange={(e) => setMensajes((m) => ({ ...m, [j.id]: e.target.value }))}
            placeholder={`Mensaje para ${j.nombre}…`}
            className="w-full rounded-xl bg-depor-superficie border border-depor-celeste px-3 py-2"
          />
        </div>
      ))}
      {resultado && <p role="alert" className={resultado.ok ? 'text-depor-ok' : 'text-depor-error'}>{resultado.texto}</p>}
      <button
        onClick={enviar}
        aria-label="Enviar feedback"
        disabled={enviando || !hayAlgo}
        className="w-full flex items-center justify-center gap-2 h-16 rounded-full bg-depor-naranja text-slate-950 font-bold text-lg disabled:opacity-60"
      >
        {enviando ? <Loader2 className="animate-spin" /> : <Send />}{pendientes.length > 0 && pendientes.length}
      </button>
    </div>
  )
}
