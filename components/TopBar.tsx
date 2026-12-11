import Link from 'next/link'
import Image from 'next/image'
import { Plus, ShieldCheck } from 'lucide-react'
import LogoutButton from '@/components/LogoutButton'
import TemaToggle from '@/components/TemaToggle'
import { esRolAdmin, esRolDt } from '@/lib/roles'

type Props = { nombre: string; rol: string | null }

const accion = 'flex size-11 flex-col items-center justify-center rounded-full'

export default function TopBar({ nombre, rol }: Props) {
  return (
    <header className="shrink-0 border-b border-depor-celeste bg-depor-superficie">
      <div className="mx-auto flex max-w-md items-center justify-between px-4 py-2">
        <Link href="/" aria-label="Inicio" className="flex min-w-0 items-center gap-3">
          <Image src="/escudo.png" alt="Escudo de El Depor" width={40} height={40} className="rounded-xl" />
          <span className="truncate text-lg font-semibold">{nombre}</span>
        </Link>
        <div className="flex items-center gap-2">
          {esRolAdmin(rol) && (
            <Link href="/admin" aria-label="Administrar DTs" className={`${accion} bg-depor-panel`}>
              <ShieldCheck size={20} />
            </Link>
          )}
          {esRolDt(rol) && (
            <Link href="/partidos/nuevo" aria-label="Nuevo partido" className={`${accion} bg-depor-naranja text-slate-950`}>
              <Plus size={22} />
            </Link>
          )}
          <TemaToggle />
          <LogoutButton />
        </div>
      </div>
    </header>
  )
}
