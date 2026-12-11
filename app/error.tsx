'use client'

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-sm p-6 pt-32 text-center space-y-4">
      <p className="text-lg">Uy, algo salió mal. Probá de nuevo en un rato.</p>
      <button onClick={reset} className="rounded-xl bg-depor-naranja text-slate-950 font-bold px-6 py-4">
        Reintentar
      </button>
    </main>
  )
}
