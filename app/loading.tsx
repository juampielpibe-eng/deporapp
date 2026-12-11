import { Loader2 } from 'lucide-react'

export default function Loading() {
  return (
    <div className="flex justify-center pt-32">
      <Loader2 className="animate-spin" size={40} aria-label="Cargando" />
    </div>
  )
}
