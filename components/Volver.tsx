import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export default function Volver({ href = '/' }: { href?: string }) {
  return (
    <Link href={href} aria-label="Volver" className="flex size-12 items-center justify-center rounded-full bg-depor-panel">
      <ArrowLeft />
    </Link>
  )
}
