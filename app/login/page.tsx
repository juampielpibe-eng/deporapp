'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { usuarioAEmail } from '@/lib/usuario'

export default function LoginPage() {
  const router = useRouter()
  const [modo, setModo] = useState<'entrar' | 'registro'>('entrar')
  const [nombre, setNombre] = useState('')
  const [usuario, setUsuario] = useState('')
  const [password, setPassword] = useState('')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault()
    setCargando(true)
    setError(null)
    const supabase = createClient()
    const email = usuarioAEmail(usuario)
    const { error } =
      modo === 'entrar'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password, options: { data: { nombre } } })
    setCargando(false)
    if (error) {
      setError(
        error.message.includes('Invalid login')
          ? 'Usuario o contraseña incorrectos.'
          : error.message.includes('already registered')
            ? 'Ese usuario ya existe. Probá con otro.'
          : 'No pudimos completar la operación. Probá de nuevo.'
      )
      return
    }
    router.replace('/')
    router.refresh()
  }

  const input = 'w-full rounded-full bg-depor-panel border border-depor-celeste px-6 py-4 text-lg'

  return (
    <main className="mx-auto max-w-sm p-6 pt-20">
      <div className="flex flex-col items-center mb-8 gap-3">
        <Image src="/escudo.png" alt="Escudo de El Depor" width={160} height={160} priority className="rounded-3xl" />
        <h1 className="text-3xl font-bold">El Depor</h1>
      </div>
      <form onSubmit={enviar} className="space-y-4">
        {modo === 'registro' && (
          <input className={input} placeholder="Tu nombre (como te dicen)" value={nombre} onChange={(e) => setNombre(e.target.value)} required />
        )}
        <input className={input} type="text" autoCapitalize="none" autoCorrect="off" autoComplete="username" placeholder="Usuario" value={usuario} onChange={(e) => setUsuario(e.target.value)} required />
        <input className={input} type="password" placeholder="Contraseña" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <p role="alert" className="text-depor-error">{error}</p>}
        <button disabled={cargando} className="w-full h-16 rounded-full bg-depor-naranja text-slate-950 font-bold text-lg flex items-center justify-center disabled:opacity-60">
          {cargando ? <Loader2 className="animate-spin" /> : modo === 'entrar' ? 'Entrar' : 'Crear cuenta'}
        </button>
      </form>
      <button onClick={() => setModo(modo === 'entrar' ? 'registro' : 'entrar')} className="mt-6 w-full text-depor-suave underline py-2">
        {modo === 'entrar' ? '¿No tenés cuenta? Registrate' : 'Ya tengo cuenta'}
      </button>
    </main>
  )
}
