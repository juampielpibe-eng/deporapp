'use client'

import { useState } from 'react'
import { Check, Wallet } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export type JugadorPago = { id: string; nombre: string; pagado: boolean }

export default function PagosPartido({ partidoId, jugadores }: { partidoId: string; jugadores: JugadorPago[] }) {
  const [pagados, setPagados] = useState<Set<string>>(new Set(jugadores.filter((j) => j.pagado).map((j) => j.id)))
  const [error, setError] = useState('')

  const alternar = async (id: string) => {
    const supabase = createClient()
    const estabaPago = pagados.has(id)
    setError('')
    setPagados((prev) => {
      const sig = new Set(prev)
      if (estabaPago) sig.delete(id)
      else sig.add(id)
      return sig
    })
    const { error: err } = estabaPago
      ? await supabase.from('pagos').delete().eq('partido_id', partidoId).eq('jugador_id', id)
      : await supabase.from('pagos').insert({ partido_id: partidoId, jugador_id: id })
    if (err) {
      setError('No se pudo guardar el pago. Probá de nuevo.')
      setPagados((prev) => {
        const sig = new Set(prev)
        if (estabaPago) sig.add(id)
        else sig.delete(id)
        return sig
      })
    }
  }

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-bold text-lg"><Wallet size={20} />Pagos</h2>
        <span className="rounded-full bg-depor-panel px-3 py-1 text-sm font-bold">{pagados.size}/{jugadores.length} pagaron</span>
      </div>
      <ul className="rounded-3xl bg-depor-panel divide-y divide-depor-celeste overflow-hidden">
        {jugadores.map((j) => {
          const pago = pagados.has(j.id)
          return (
            <li key={j.id}>
              <button
                type="button"
                onClick={() => alternar(j.id)}
                aria-pressed={pago}
                className="flex w-full min-h-14 items-center justify-between px-4 text-left"
              >
                <span className={pago ? 'font-bold' : ''}>{j.nombre}</span>
                <span className={`flex h-9 w-9 items-center justify-center rounded-full ${pago ? 'bg-estado-voy text-white' : 'border-2 border-depor-celeste bg-depor-superficie text-transparent'}`}>
                  <Check size={20} />
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      {error && <p role="alert" className="text-estado-baja font-bold">{error}</p>}
    </section>
  )
}
