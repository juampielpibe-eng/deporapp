'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Check, ChevronRight, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export type ItemCatalogo = { id: string; nombre: string; resumen: string }

type Props = {
  tabla: 'rivales' | 'canchas'
  items: ItemCatalogo[]
  editable: boolean
  placeholder: string
  query?: string // se agrega a los links de detalle, por ejemplo "?t=2026" para conservar la temporada
}

const circulo = 'flex size-11 shrink-0 items-center justify-center rounded-full disabled:opacity-60'

export default function CatalogoLista({ tabla, items, editable, placeholder, query = '' }: Props) {
  const router = useRouter()
  const [nuevo, setNuevo] = useState('')
  const [editando, setEditando] = useState<string | null>(null)
  const [texto, setTexto] = useState('')
  const [borrando, setBorrando] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const terminar = (err: { code?: string } | null, mensajeDuplicado = 'Ya existe uno con ese nombre.') => {
    setCargando(false)
    if (err) {
      setError(err.code === '23505' ? mensajeDuplicado : err.code === '23503' ? 'Tiene partidos cargados: no se puede borrar.' : 'No pudimos guardar. Probá de nuevo.')
      return false
    }
    setError(null)
    router.refresh()
    return true
  }

  const agregar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nuevo.trim()) return
    setCargando(true)
    const { error } = await createClient().from(tabla).insert({ nombre: nuevo.trim() })
    if (terminar(error)) setNuevo('')
  }

  const guardar = async (id: string) => {
    if (!texto.trim()) return
    setCargando(true)
    const { error } = await createClient().from(tabla).update({ nombre: texto.trim() }).eq('id', id)
    if (terminar(error)) setEditando(null)
  }

  const borrar = async (id: string) => {
    if (borrando !== id) {
      setBorrando(id) // primer toque: pide confirmar
      return
    }
    setCargando(true)
    const { error } = await createClient().from(tabla).delete().eq('id', id)
    terminar(error)
    setBorrando(null)
  }

  return (
    <div className="space-y-3">
      {editable && (
        <form onSubmit={agregar} className="flex items-center gap-2">
          <input
            value={nuevo}
            onChange={(e) => setNuevo(e.target.value)}
            placeholder={placeholder}
            className="h-14 w-full rounded-full border border-depor-celeste bg-depor-panel px-6 text-lg"
          />
          <button disabled={cargando || !nuevo.trim()} aria-label="Agregar" className="flex size-14 shrink-0 items-center justify-center rounded-full bg-depor-naranja text-slate-950 disabled:opacity-60">
            {cargando ? <Loader2 className="animate-spin" /> : <Plus />}
          </button>
        </form>
      )}
      {error && <p role="alert" className="text-depor-error">{error}</p>}

      {items.length === 0 ? (
        <p className="rounded-3xl bg-depor-panel p-6 text-center text-depor-suave">Todavía no hay nada cargado.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((it) => (
            <li key={it.id} className="flex items-center gap-2 rounded-3xl bg-depor-panel py-2 pl-5 pr-2">
              {editando === it.id ? (
                <>
                  <input
                    autoFocus
                    value={texto}
                    onChange={(e) => setTexto(e.target.value)}
                    aria-label="Nombre"
                    className="h-11 min-w-0 flex-1 rounded-full border border-depor-celeste bg-depor-superficie px-4"
                  />
                  <button onClick={() => guardar(it.id)} disabled={cargando} aria-label="Guardar" className={`${circulo} bg-depor-naranja text-slate-950`}><Check size={20} /></button>
                  <button onClick={() => setEditando(null)} aria-label="Cancelar" className={`${circulo} bg-depor-superficie`}><X size={20} /></button>
                </>
              ) : (
                <>
                  <Link href={`/${tabla}/${it.id}${query}`} className="min-w-0 flex-1 py-1">
                    <span className="block truncate text-lg font-semibold">{it.nombre}</span>
                    <span className="block truncate text-sm text-depor-suave">{it.resumen}</span>
                  </Link>
                  {editable ? (
                    <>
                      <button onClick={() => { setEditando(it.id); setTexto(it.nombre); setError(null) }} aria-label={`Editar ${it.nombre}`} className={`${circulo} bg-depor-superficie`}><Pencil size={18} /></button>
                      <button
                        onClick={() => borrar(it.id)}
                        disabled={cargando}
                        aria-label={borrando === it.id ? `Confirmar borrar ${it.nombre}` : `Borrar ${it.nombre}`}
                        className={`${circulo} ${borrando === it.id ? 'bg-estado-baja text-white' : 'bg-depor-superficie'}`}
                      >
                        <Trash2 size={18} />
                      </button>
                    </>
                  ) : (
                    <ChevronRight className="mr-2 text-depor-suave" />
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
