'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Minus, Plus, Save } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export type JugadorCierre = { id: string; nombre: string; es_titular: boolean; soloUnTiempo: boolean }

type Fila = { minutos: number; goles: number; asistencias: number; amarillas: number; rojas: number }
type Campo = Exclude<keyof Fila, 'minutos'>

const campos: { campo: Campo; label: string }[] = [
  { campo: 'goles', label: 'Goles' },
  { campo: 'asistencias', label: 'Asist.' },
  { campo: 'amarillas', label: '🟨' },
  { campo: 'rojas', label: '🟥' },
]

const input = 'w-full rounded-xl bg-depor-panel border border-depor-celeste px-4 py-3 text-lg'

const Contador = ({ valor, onChange }: { valor: number; onChange: (n: number) => void }) => (
  <div className="flex items-center justify-between rounded-xl bg-depor-superficie px-1">
    <button type="button" aria-label="Restar" onClick={() => onChange(valor - 1)} className="p-3"><Minus size={18} /></button>
    <span className="font-bold w-6 text-center">{valor}</span>
    <button type="button" aria-label="Sumar" onClick={() => onChange(valor + 1)} className="p-3"><Plus size={18} /></button>
  </div>
)

// Marcador grande con + y − (más rápido que tipear en el celular)
const Marcador = ({ etiqueta, valor, onChange }: { etiqueta: string; valor: number; onChange: (n: number) => void }) => (
  <div className="flex-1 space-y-1 text-center">
    <div className="flex items-center justify-between rounded-3xl bg-depor-panel p-2">
      <button type="button" aria-label={`Restar goles ${etiqueta}`} onClick={() => onChange(Math.max(0, valor - 1))} className="flex size-12 items-center justify-center rounded-full bg-depor-superficie"><Minus /></button>
      <span className="text-4xl font-bold">{valor}</span>
      <button type="button" aria-label={`Sumar goles ${etiqueta}`} onClick={() => onChange(valor + 1)} className="flex size-12 items-center justify-center rounded-full bg-depor-naranja text-slate-950"><Plus /></button>
    </div>
    <p className="text-sm text-depor-suave">{etiqueta}</p>
  </div>
)

export default function CierrePartidoForm({ partidoId, jugadores }: { partidoId: string; jugadores: JugadorCierre[] }) {
  const router = useRouter()
  const [favor, setFavor] = useState(0)
  const [contra, setContra] = useState(0)
  const [notas, setNotas] = useState('')
  const [filas, setFilas] = useState<Record<string, Fila>>(
    Object.fromEntries(
      jugadores.map((j) => [j.id, { minutos: j.soloUnTiempo ? 45 : j.es_titular ? 90 : 0, goles: 0, asistencias: 0, amarillas: 0, rojas: 0 }])
    )
  )
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [intento, setIntento] = useState(false)

  const golesJugadores = jugadores.reduce((s, j) => s + filas[j.id].goles, 0)
  const desajuste = golesJugadores !== favor

  const cambiar = (id: string, campo: keyof Fila, valor: number) =>
    setFilas((f) => ({ ...f, [id]: { ...f[id], [campo]: Math.max(0, valor) } }))

  // Si los goles de los jugadores no coinciden con el resultado, se avisa antes de guardar (puede ser a propósito)
  const guardar = async (forzar = false) => {
    if (desajuste && !forzar) {
      setIntento(true)
      return
    }
    setGuardando(true)
    setError(null)
    const supabase = createClient()

    const { error: errStats } = await supabase.from('estadisticas_partido').upsert(
      jugadores.map((j) => ({ partido_id: partidoId, jugador_id: j.id, ...filas[j.id] })),
      { onConflict: 'partido_id,jugador_id' }
    )
    if (errStats) {
      setGuardando(false)
      setError('No pudimos guardar las estadísticas. Probá de nuevo.')
      return
    }

    if (notas.trim()) {
      const { error: errNotas } = await supabase
        .from('notas_dt')
        .upsert({ partido_id: partidoId, notas: notas.trim(), updated_at: new Date().toISOString() })
      if (errNotas) {
        setGuardando(false)
        setError('No pudimos guardar tus notas. Probá de nuevo.')
        return
      }
    }

    // El partido se marca como jugado recién cuando estadísticas y notas ya están guardadas
    const { error: errPartido } = await supabase
      .from('partidos')
      .update({ resultado_favor: favor, resultado_contra: contra, estado: 'jugado' })
      .eq('id', partidoId)
    setGuardando(false)
    if (errPartido) {
      setError('No pudimos guardar el resultado. Probá de nuevo.')
      return
    }
    router.replace('/estadisticas')
    router.refresh()
  }

  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h2 className="font-bold text-lg">Resultado</h2>
        <div className="flex items-start gap-3">
          <Marcador etiqueta="A favor" valor={favor} onChange={setFavor} />
          <span className="pt-6 text-2xl">–</span>
          <Marcador etiqueta="En contra" valor={contra} onChange={setContra} />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-bold text-lg">Estadísticas</h2>
        {jugadores.map((j) => (
          <div key={j.id} className="rounded-3xl bg-depor-panel p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold">{j.nombre}</span>
              <label className="flex items-center gap-2 text-sm text-depor-suave">
                Min
                <input type="number" inputMode="numeric" min={0} max={120} value={filas[j.id].minutos} onChange={(e) => cambiar(j.id, 'minutos', Number(e.target.value))} className="w-16 rounded-lg bg-depor-superficie border border-depor-celeste px-2 py-2 text-center" />
              </label>
            </div>
            <div className="grid grid-cols-4 gap-2 text-center text-sm">
              {campos.map(({ campo, label }) => (
                <div key={campo}>
                  <div className="text-depor-suave">{label}</div>
                  <Contador valor={filas[j.id][campo]} onChange={(n) => cambiar(j.id, campo, n)} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="space-y-2">
        <h2 className="font-bold text-lg">Notas para el próximo partido</h2>
        <textarea value={notas} onChange={(e) => setNotas(e.target.value)} rows={4} placeholder="Qué funcionó, qué corregir…" className={input} />
      </section>

      {error && <p role="alert" className="text-depor-error">{error}</p>}
      {intento && desajuste && (
        <div role="alert" className="space-y-3 rounded-3xl border border-estado-parcial bg-depor-aviso p-4">
          <p className="font-semibold">Los goles no coinciden</p>
          <p>
            El resultado dice <strong>{favor}</strong> a favor y los jugadores suman <strong>{golesJugadores}</strong>.
            Puede ser normal (gol en contra, o ganado por no presentación). ¿Guardar igual?
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => setIntento(false)} className="h-12 rounded-full bg-depor-superficie font-semibold border border-depor-celeste">Revisar</button>
            <button type="button" onClick={() => guardar(true)} disabled={guardando} className="h-12 rounded-full bg-depor-tinta font-semibold text-depor-marino disabled:opacity-60">Guardar igual</button>
          </div>
        </div>
      )}
      <button onClick={() => guardar()} disabled={guardando} aria-label="Cerrar partido" className="w-full flex items-center justify-center gap-2 h-16 rounded-full bg-depor-naranja text-slate-950 font-bold text-lg disabled:opacity-60">
        {guardando ? <Loader2 className="animate-spin" /> : <Save />}
      </button>
    </div>
  )
}
