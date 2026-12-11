import Link from 'next/link'

type Props = {
  base: string
  temporadas: number[]
  actual: number | null
  params?: Record<string, string | undefined>
}

// Chips de temporada: "Todas" + un año por cada temporada con partidos. Si hay una sola, no se muestra.
export default function SelectorTemporada({ base, temporadas, actual, params = {} }: Props) {
  if (temporadas.length < 2) return null

  const href = (t: number | null) => {
    const q = new URLSearchParams()
    for (const [k, v] of Object.entries(params)) if (v) q.set(k, v)
    if (t !== null) q.set('t', String(t))
    const s = q.toString()
    return s ? `${base}?${s}` : base
  }

  return (
    <nav aria-label="Temporada" className="flex gap-2 overflow-x-auto">
      {[null, ...temporadas].map((t) => (
        <Link
          key={t ?? 'todas'}
          href={href(t)}
          aria-current={actual === t ? 'page' : undefined}
          className={`flex h-11 shrink-0 items-center justify-center rounded-full px-5 text-sm font-semibold ${actual === t ? 'bg-depor-tinta text-depor-marino' : 'bg-depor-panel'}`}
        >
          {t ?? 'Todas'}
        </Link>
      ))}
    </nav>
  )
}
