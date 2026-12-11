'use client'

import { useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'

// Alterna claro/oscuro y recuerda la elección en este dispositivo (localStorage).
// Sin elección guardada, la app sigue el tema del celular (ver script en app/layout.tsx).
export default function TemaToggle() {
  const [oscuro, setOscuro] = useState(false)

  useEffect(() => {
    setOscuro(document.documentElement.classList.contains('dark'))
  }, [])

  const alternar = () => {
    const sig = !oscuro
    document.documentElement.classList.toggle('dark', sig)
    try { localStorage.setItem('tema', sig ? 'oscuro' : 'claro') } catch {}
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', sig ? '#0B0B0A' : '#FFFFFF')
    setOscuro(sig)
  }

  return (
    <button
      type="button"
      onClick={alternar}
      aria-label={oscuro ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
      className="flex size-11 items-center justify-center rounded-full bg-depor-panel"
    >
      {oscuro ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  )
}
