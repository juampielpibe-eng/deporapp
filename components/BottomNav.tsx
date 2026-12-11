'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BarChart3, History, Home, LayoutGrid, MessageSquare } from 'lucide-react'

const items = [
  { href: '/', label: 'Inicio', Icon: Home },
  { href: '/pizarra', label: 'Pizarra', Icon: LayoutGrid },
  { href: '/partidos', label: 'Partidos', Icon: History },
  { href: '/estadisticas', label: 'Stats', Icon: BarChart3 },
  { href: '/feedback', label: 'Feedback', Icon: MessageSquare },
]

export default function BottomNav({ noLeidos }: { noLeidos: number }) {
  const pathname = usePathname()
  const activa = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href))

  return (
    <nav aria-label="Navegación" className="shrink-0 border-t border-depor-celeste bg-depor-superficie pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto flex max-w-md items-center justify-between px-2 py-1.5">
        {items.map(({ href, label, Icon }) => (
          <li key={href} className="flex-1">
            <Link
              href={href}
              aria-current={activa(href) ? 'page' : undefined}
              className="relative flex flex-col items-center gap-0.5"
            >
              <span className={`flex h-8 w-14 items-center justify-center rounded-full ${activa(href) ? 'bg-depor-naranja text-slate-950' : ''}`}>
                <Icon size={22} />
              </span>
              <span className={`text-[11px] leading-none ${activa(href) ? 'font-bold' : 'font-medium text-depor-suave'}`}>{label}</span>
              {href === '/feedback' && noLeidos > 0 && (
                <span aria-label={`${noLeidos} sin leer`} className="absolute right-2 top-0 min-w-5 rounded-full bg-depor-tinta px-1 text-center text-xs font-bold text-depor-marino">
                  {noLeidos}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
