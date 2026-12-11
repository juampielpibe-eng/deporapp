import { esRolDt } from '@/lib/roles'
import Link from 'next/link'
import { Check, ChevronRight, ClipboardList, Clock, Flag, MapPin, Megaphone, Swords, Users, X } from 'lucide-react'
import LogoutButton from '@/components/LogoutButton'
import { createClient } from '@/lib/supabase/server'
import AsistenciaButtons from '@/components/AsistenciaButtons'
import { ZONA_HORARIA } from '@/lib/mensajes'
import { ESTADO } from '@/lib/estados'
import { balance, textoBalance } from '@/lib/resultados'

const boton = 'flex flex-col items-center gap-1 text-xs font-medium'
const circulo = 'flex size-14 items-center justify-center rounded-full bg-depor-superficie border border-depor-celeste'

export default async function Home() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: perfil, error: errPerfil } = await supabase.from('profiles').select('*').eq('id', user.id).single()
  if (errPerfil || !perfil) {
    console.error('No se pudo cargar el perfil:', errPerfil)
    return (
      <main className="mx-auto max-w-md p-4 space-y-4">
        <div className="flex justify-end"><LogoutButton /></div>
        <p role="alert" className="rounded-3xl bg-depor-aviso border border-red-400 p-5 space-y-2">
          <strong className="block">No pudimos cargar tu perfil.</strong>
          <span className="text-depor-error">
            {errPerfil?.code === '42501'
              ? 'Faltan permisos en la base de datos (ejecutá los grants del esquema).'
              : 'Revisá que el esquema esté creado en Supabase y probá de nuevo.'}
          </span>
        </p>
      </main>
    )
  }

  const esDt = esRolDt(perfil.rol)

  const { data: partido } = await supabase
    .from('partidos')
    .select('*')
    .eq('estado', 'proximo')
    .order('fecha_hora', { ascending: true })
    .limit(1)
    .maybeSingle()

  const { data: convocados } = partido
    ? await supabase.from('convocatorias').select('estado, motivo, jugador_id').eq('partido_id', partido.id)
    : { data: null }

  const { data: previos } = partido?.rival_id
    ? await supabase
        .from('partidos')
        .select('resultado_favor, resultado_contra')
        .eq('rival_id', partido.rival_id)
        .eq('estado', 'jugado')
    : { data: null }
  const mia = convocados?.find((c) => c.jugador_id === user.id)
  const cuenta = (estado: string) => (convocados ?? []).filter((c) => c.estado === estado).length
  const conteos = [
    { estado: 'confirmado', etiqueta: 'Voy', icono: <Check size={16} />, clase: ESTADO.voy },
    { estado: 'primer_tiempo', etiqueta: 'Solo el primer tiempo', icono: <span className="text-sm">1T</span>, clase: ESTADO.parcial },
    { estado: 'segundo_tiempo', etiqueta: 'Solo el segundo tiempo', icono: <span className="text-sm">2T</span>, clase: ESTADO.parcial },
    { estado: 'baja', etiqueta: 'Baja', icono: <X size={16} />, clase: ESTADO.baja },
    { estado: 'pendiente', etiqueta: 'Sin responder', icono: <Clock size={16} />, clase: ESTADO.pendiente },
  ]

  const fecha = partido ? new Date(partido.fecha_hora) : null
  const dia = fecha?.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'short', timeZone: ZONA_HORARIA })
  const hora = fecha?.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: ZONA_HORARIA })

  return (
    <main className="mx-auto max-w-md space-y-4 p-4">
      {!partido ? (
        <p className="rounded-3xl bg-depor-panel p-6 text-center text-depor-suave">
          Todavía no hay un próximo partido cargado.
        </p>
      ) : (
        <>
          <section>
            <h1 className="truncate text-5xl font-semibold tracking-tight">vs {partido.rival}</h1>
            <p className="mt-1 text-sm font-semibold">{cuenta('confirmado') + cuenta('primer_tiempo') + cuenta('segundo_tiempo')} van a jugar</p>
          </section>

          <Link href="/convocados" aria-label="Ver convocados" className="grid grid-cols-5 gap-1.5">
            {conteos.map(({ estado, etiqueta, icono, clase }) => (
              <span key={estado} title={etiqueta} className={`flex h-14 items-center justify-center gap-1 rounded-full text-lg font-bold ${clase}`}>
                {icono} {cuenta(estado)}
              </span>
            ))}
          </Link>

          <section className="space-y-2 rounded-3xl bg-depor-panel p-5">
            <p className="text-3xl font-semibold capitalize">{dia}</p>
            <div className="flex items-end justify-between gap-3">
              <p className="flex min-w-0 items-center gap-2 text-depor-suave">
                <MapPin size={18} className="shrink-0" />
                <span className="truncate">Cancha: {partido.cancha || '—'}</span>
              </p>
              <p className="text-3xl font-bold">{hora}</p>
            </div>
          </section>

          {partido.rival_id && (
            <Link href={`/rivales/${partido.rival_id}`} className="flex items-center gap-3 rounded-3xl bg-depor-panel px-5 py-3">
              <Swords className="shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">Historial vs {partido.rival}</span>
                <span className="block truncate text-sm text-depor-suave">{previos && previos.length > 0 ? textoBalance(balance(previos)) : 'Primer cruce'}</span>
              </span>
              <ChevronRight className="shrink-0 text-depor-suave" />
            </Link>
          )}

          {partido.indicaciones_previas && (
            <Link href="/indicaciones" className="block rounded-3xl bg-depor-panel p-5">
              <p className="line-clamp-2 whitespace-pre-line">{partido.indicaciones_previas}</p>
            </Link>
          )}

          {mia && (
            <AsistenciaButtons
              partidoId={partido.id}
              jugadorId={user.id}
              estadoInicial={mia?.estado && mia.estado !== 'pendiente' ? (mia.estado as 'confirmado' | 'primer_tiempo' | 'segundo_tiempo' | 'baja') : null}
              motivoInicial={mia?.motivo ?? null}
            />
          )}

          <nav aria-label="Acciones" className="flex items-center justify-around">
            <Link href="/convocados" className={boton}><span className={circulo}><Users /></span>Convocados</Link>
            <Link href="/indicaciones" className={boton}><span className={circulo}><ClipboardList /></span>Indicaciones</Link>
            <Link href="/avisar" className={boton}><span className={circulo}><Megaphone /></span>Avisar</Link>
            {esDt && <Link href="/cierre" className={boton}><span className={circulo}><Flag /></span>Cerrar</Link>}
          </nav>
        </>
      )}
    </main>
  )
}
