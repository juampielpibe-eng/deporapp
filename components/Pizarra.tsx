'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Save, ArrowDownToLine } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export type JugadorPizarra = {
  id: string
  nombre: string
  numero: number | null
  posicion: string | null
  es_titular: boolean
  pos_x: number | null
  pos_y: number | null
  tiempo?: string | null // "1T" / "2T" si solo juega un tiempo
}

type Props = { partidoId: string; jugadores: JugadorPizarra[]; editable: boolean }

const yPorPuesto: Record<string, number> = { Arquero: 90, Defensor: 70, Mediocampista: 45, Delantero: 20 }
const limitar = (n: number) => Math.min(96, Math.max(4, n))

export default function Pizarra({ partidoId, jugadores, editable }: Props) {
  const router = useRouter()
  const [lista, setLista] = useState(jugadores)
  const [seleccionado, setSeleccionado] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null)
  const cancha = useRef<HTMLDivElement>(null)

  const titulares = lista.filter((j) => j.es_titular)
  const suplentes = lista.filter((j) => !j.es_titular)

  const actualizar = (id: string, cambios: Partial<JugadorPizarra>) =>
    setLista((l) => l.map((j) => (j.id === id ? { ...j, ...cambios } : j)))

  const sumarTitular = (j: JugadorPizarra) => {
    const mismos = titulares.filter((t) => t.posicion === j.posicion).length
    actualizar(j.id, {
      es_titular: true,
      pos_x: limitar(20 + mismos * 20),
      pos_y: yPorPuesto[j.posicion ?? ''] ?? 50,
    })
  }

  const mover = (e: React.PointerEvent, id: string) => {
    if (!editable || e.buttons === 0 || !cancha.current) return
    const r = cancha.current.getBoundingClientRect()
    actualizar(id, {
      pos_x: limitar(((e.clientX - r.left) / r.width) * 100),
      pos_y: limitar(((e.clientY - r.top) / r.height) * 100),
    })
  }

  const guardar = async () => {
    setGuardando(true)
    setMensaje(null)
    const supabase = createClient()
    const { error } = await supabase.from('convocatorias').upsert(
      lista.map((j) => ({
        partido_id: partidoId,
        jugador_id: j.id,
        es_titular: j.es_titular,
        pos_x: j.es_titular ? j.pos_x : null,
        pos_y: j.es_titular ? j.pos_y : null,
      })),
      { onConflict: 'partido_id,jugador_id' }
    )
    setGuardando(false)
    setMensaje(
      error
        ? { ok: false, texto: 'No pudimos guardar la formación. Probá de nuevo.' }
        : { ok: true, texto: '¡Formación guardada!' }
    )
    if (!error) router.refresh()
  }

  return (
    <div className="space-y-4">
      <div
        ref={cancha}
        className="relative w-full aspect-[2/3] rounded-2xl bg-green-700 border-4 border-white/80 overflow-hidden select-none"
      >
        <div className="absolute inset-x-0 top-1/2 border-t-2 border-white/70" />
        <div className="absolute left-1/2 top-1/2 size-24 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/70" />
        <div className="absolute left-1/4 right-1/4 top-0 h-[14%] border-2 border-t-0 border-white/70" />
        <div className="absolute left-1/4 right-1/4 bottom-0 h-[14%] border-2 border-b-0 border-white/70" />

        {titulares.map((j) => (
          <div
            key={j.id}
            onPointerDown={(e) => {
              if (!editable) return
              e.currentTarget.setPointerCapture(e.pointerId)
              setSeleccionado(j.id)
            }}
            onPointerMove={(e) => mover(e, j.id)}
            style={{ left: `${j.pos_x}%`, top: `${j.pos_y}%`, touchAction: 'none' }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center ${editable ? 'cursor-grab' : ''}`}
          >
            <span
              className={`size-11 rounded-full bg-slate-950 text-white font-bold flex items-center justify-center border-2 ${seleccionado === j.id ? 'border-amber-400' : 'border-white'}`}
            >
              {j.numero ?? '·'}
            </span>
            <span className="mt-0.5 rounded bg-slate-950/80 text-white px-1.5 text-xs font-semibold">{j.nombre}{j.tiempo && ` · ${j.tiempo}`}</span>
          </div>
        ))}
      </div>

      {editable && seleccionado && titulares.some((j) => j.id === seleccionado) && (
        <button
          onClick={() => {
            actualizar(seleccionado, { es_titular: false, pos_x: null, pos_y: null })
            setSeleccionado(null)
          }}
          aria-label="Mandar al banco" className="w-full flex items-center justify-center gap-2 h-16 rounded-full bg-depor-panel font-bold"
        >
          <ArrowDownToLine />
        </button>
      )}

      <section>
        <h2 className="font-bold text-lg mb-2">
          Titulares ({titulares.length}) · Suplentes ({suplentes.length})
        </h2>
        {suplentes.length === 0 ? (
          <p className="text-depor-suave">No hay más jugadores confirmados en el banco.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-2">
            {suplentes.map((j) => (
              <li key={j.id}>
                <button
                  disabled={!editable}
                  onClick={() => sumarTitular(j)}
                  className="w-full rounded-xl bg-depor-panel border border-depor-celeste px-3 py-3 text-left disabled:opacity-100"
                >
                  <span className="font-bold">{j.numero ?? '–'}</span> {j.nombre}
                  <span className="block text-xs text-depor-suave">{[j.posicion, j.tiempo && `solo ${j.tiempo}`].filter(Boolean).join(' · ')}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {editable && suplentes.length > 0 && (
          <p className="text-sm text-depor-suave mt-2">Tocá un suplente para ponerlo en la cancha y arrastralo a su lugar.</p>
        )}
      </section>

      {editable && (
        <>
          {mensaje && (
            <p role="alert" className={mensaje.ok ? 'text-depor-ok' : 'text-depor-error'}>
              {mensaje.texto}
            </p>
          )}
          <button
            onClick={guardar}
            aria-label="Guardar formación"
            disabled={guardando}
            className="w-full flex items-center justify-center gap-2 h-16 rounded-full bg-depor-naranja text-slate-950 font-bold text-lg disabled:opacity-60"
          >
            {guardando ? <Loader2 className="animate-spin" /> : <Save />}
          </button>
        </>
      )}
    </div>
  )
}
