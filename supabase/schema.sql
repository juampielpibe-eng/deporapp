-- Esquema inicial. Ejecutar en el SQL Editor de Supabase.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null,
  apodo text,
  posicion text check (posicion in ('Arquero','Defensor','Mediocampista','Delantero')),
  rol text not null default 'jugador' check (rol in ('admin','dt','jugador')),
  numero_camiseta int
);

-- Catálogos de rivales y canchas (los administra el DT/admin). Permiten estadísticas por rival y por cancha.
create table public.rivales (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (btrim(nombre) <> ''),
  created_at timestamptz not null default now()
);
create unique index rivales_nombre_uq on public.rivales (lower(btrim(nombre)));
create table public.canchas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (btrim(nombre) <> ''),
  created_at timestamptz not null default now()
);
create unique index canchas_nombre_uq on public.canchas (lower(btrim(nombre)));

create table public.partidos (
  id uuid primary key default gen_random_uuid(),
  fecha_hora timestamptz not null,
  -- rival y cancha guardan el nombre (se sincroniza si se renombra en el catálogo); rival_id/cancha_id son el vínculo
  rival text not null,
  cancha text,
  rival_id uuid references public.rivales(id) on delete restrict,
  cancha_id uuid references public.canchas(id) on delete restrict,
  estado text not null default 'proximo' check (estado in ('proximo','jugado')),
  resultado_favor int,
  resultado_contra int,
  indicaciones_previas text
);

-- Notas privadas del DT (post-partido). Tabla aparte porque RLS no puede ocultar columnas:
-- así los jugadores no las pueden leer ni por la API.
create table public.notas_dt (
  partido_id uuid primary key references public.partidos(id) on delete cascade,
  notas text not null,
  updated_at timestamptz not null default now()
);

-- Control de pagos: una fila = ese jugador pagó ese partido. Escribe el DT; el jugador ve solo la suya.
create table public.pagos (
  partido_id uuid not null references public.partidos(id) on delete cascade,
  jugador_id uuid not null references public.profiles(id) on delete cascade,
  pagado_at timestamptz not null default now(),
  primary key (partido_id, jugador_id)
);
alter table public.pagos enable row level security;
create policy "pagos_select" on public.pagos for select to authenticated using (es_dt() or jugador_id = auth.uid());
create policy "pagos_dt_write" on public.pagos for all to authenticated using (es_dt()) with check (es_dt());

create table public.convocatorias (
  id uuid primary key default gen_random_uuid(),
  partido_id uuid not null references public.partidos(id) on delete cascade,
  jugador_id uuid not null references public.profiles(id) on delete cascade,
  estado text not null default 'pendiente' check (estado in ('pendiente','confirmado','primer_tiempo','segundo_tiempo','baja')),
  motivo text,
  es_titular boolean not null default false,
  pos_x float,
  pos_y float,
  unique (partido_id, jugador_id)
);

create table public.estadisticas_partido (
  id uuid primary key default gen_random_uuid(),
  partido_id uuid not null references public.partidos(id) on delete cascade,
  jugador_id uuid not null references public.profiles(id) on delete cascade,
  minutos int not null default 0,
  goles int not null default 0,
  asistencias int not null default 0,
  amarillas int not null default 0,
  rojas int not null default 0,
  unique (partido_id, jugador_id)
);

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  partido_id uuid not null references public.partidos(id) on delete cascade,
  jugador_id uuid not null references public.profiles(id) on delete cascade,
  dt_id uuid not null references public.profiles(id),
  mensaje text not null,
  leido boolean not null default false,
  created_at timestamptz not null default now()
);

-- Helpers de rol. El admin tiene todos los permisos del DT; puede haber varios DT y varios admin.
create or replace function public.es_dt() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and rol in ('dt','admin'));
$$;
create or replace function public.es_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and rol = 'admin');
$$;

-- Solo el admin cambia roles (el DT edita perfiles pero no el rol) y siempre queda al menos un admin.
-- auth.uid() nulo = SQL Editor / service role: se permite (así se designa al primer admin).
create or replace function public.proteger_rol() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.rol is distinct from old.rol and auth.uid() is not null then
    if not es_admin() then
      raise exception 'Solo el administrador puede cambiar roles';
    end if;
    if old.rol = 'admin' and not exists (select 1 from profiles where rol = 'admin' and id <> old.id) then
      raise exception 'Tiene que quedar al menos un administrador';
    end if;
  end if;
  return new;
end $$;
create trigger proteger_rol before update on profiles
  for each row execute function public.proteger_rol();

-- Perfil automático al registrarse
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, nombre) values (new.id, coalesce(new.raw_user_meta_data->>'nombre', split_part(new.email,'@',1)));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- RLS
alter table profiles enable row level security;
alter table partidos enable row level security;
alter table convocatorias enable row level security;
alter table estadisticas_partido enable row level security;
alter table feedback enable row level security;
alter table notas_dt enable row level security;

-- notas_dt: solo el DT (lectura y escritura)
create policy "notas_dt_all" on notas_dt for all to authenticated using (es_dt()) with check (es_dt());

-- profiles: todos leen; cada uno edita el suyo (sin cambiar rol); DT edita todos
create policy "profiles_select" on profiles for select to authenticated using (true);
create policy "profiles_update_own" on profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid() and rol = (select rol from profiles where id = auth.uid()));
create policy "profiles_update_dt" on profiles for update to authenticated using (es_dt());
create policy "profiles_update_admin" on profiles for update to authenticated using (es_admin()) with check (es_admin());

-- partidos: todos leen; solo DT escribe
create policy "partidos_select" on partidos for select to authenticated using (true);
create policy "partidos_dt_all" on partidos for all to authenticated using (es_dt()) with check (es_dt());

-- rivales y canchas: todos leen; solo DT/admin escribe
alter table rivales enable row level security;
alter table canchas enable row level security;
create policy "rivales_select" on rivales for select to authenticated using (true);
create policy "rivales_dt_all" on rivales for all to authenticated using (es_dt()) with check (es_dt());
create policy "canchas_select" on canchas for select to authenticated using (true);
create policy "canchas_dt_all" on canchas for all to authenticated using (es_dt()) with check (es_dt());

-- convocatorias: todos leen; jugador edita su propia fila; DT todo
create policy "conv_select" on convocatorias for select to authenticated using (true);
create policy "conv_insert_own" on convocatorias for insert to authenticated
  with check (jugador_id = auth.uid());
create policy "conv_update_own" on convocatorias for update to authenticated
  using (jugador_id = auth.uid()) with check (jugador_id = auth.uid());
create policy "conv_dt_all" on convocatorias for all to authenticated using (es_dt()) with check (es_dt());

-- estadísticas: todos leen; solo DT escribe
create policy "stats_select" on estadisticas_partido for select to authenticated using (true);
create policy "stats_dt_all" on estadisticas_partido for all to authenticated using (es_dt()) with check (es_dt());

-- feedback: jugador lee/marca leído solo el suyo; DT todo
create policy "fb_select_own" on feedback for select to authenticated using (jugador_id = auth.uid() or es_dt());
create policy "fb_dt_all" on feedback for all to authenticated using (es_dt()) with check (es_dt());

-- Feedback para todo el equipo (un mensaje por partido): lo ve todo el plantel, solo el DT escribe.
create table public.feedback_equipo (
  partido_id uuid primary key references public.partidos(id) on delete cascade,
  dt_id uuid not null references public.profiles(id),
  mensaje text not null,
  updated_at timestamptz not null default now()
);
alter table public.feedback_equipo enable row level security;
create policy "fbe_select" on public.feedback_equipo for select to authenticated using (true);
create policy "fbe_dt_all" on public.feedback_equipo for all to authenticated using (es_dt()) with check (es_dt());
grant select, insert, update, delete on public.feedback_equipo to authenticated;

-- Alta de partido + convocatoria automática a todos (jugadores, DT y admin: el DT también puede jugar) (atómico, solo DT)
create or replace function public.crear_partido(p_rival_id uuid, p_cancha_id uuid, p_fecha_hora timestamptz)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_rival text; v_cancha text;
begin
  if not es_dt() then raise exception 'Solo el DT puede crear partidos'; end if;
  select nombre into v_rival from rivales where id = p_rival_id;
  select nombre into v_cancha from canchas where id = p_cancha_id;
  if v_rival is null then raise exception 'Rival inexistente'; end if;
  if v_cancha is null then raise exception 'Cancha inexistente'; end if;
  insert into partidos (rival, cancha, rival_id, cancha_id, fecha_hora)
    values (v_rival, v_cancha, p_rival_id, p_cancha_id, p_fecha_hora) returning id into v_id;
  insert into convocatorias (partido_id, jugador_id) select v_id, id from profiles;
  return v_id;
end $$;

-- Si se renombra un rival o cancha, se actualiza el nombre guardado en sus partidos
create or replace function public.sincronizar_nombre_rival() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update partidos set rival = new.nombre where rival_id = new.id;
  return new;
end $$;
create trigger rival_renombrado after update of nombre on public.rivales
  for each row when (old.nombre is distinct from new.nombre) execute function public.sincronizar_nombre_rival();
create or replace function public.sincronizar_nombre_cancha() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update partidos set cancha = new.nombre where cancha_id = new.id;
  return new;
end $$;
create trigger cancha_renombrada after update of nombre on public.canchas
  for each row when (old.nombre is distinct from new.nombre) execute function public.sincronizar_nombre_cancha();
revoke execute on function public.sincronizar_nombre_rival(), public.sincronizar_nombre_cancha() from public, anon, authenticated;

-- Migración si ya ejecutaste el esquema anterior:
-- alter table convocatorias drop constraint convocatorias_estado_check;
-- alter table convocatorias add constraint convocatorias_estado_check check (estado in ('pendiente','confirmado','primer_tiempo','segundo_tiempo','baja'));
-- (primer_tiempo / segundo_tiempo = juega solo ese tiempo; reemplazan a 'duda')
-- alter table convocatorias alter column estado set default 'pendiente';
-- (y luego crear la función crear_partido de arriba)
-- Migración a rivales/canchas: se cargaron los catálogos desde los nombres existentes en partidos y se vincularon
-- (rival_id/cancha_id). La función vieja ya no se usa y se puede borrar:
-- drop function public.crear_partido(text, text, timestamptz);

-- Marcar feedback propio como leído (el jugador no puede editar el mensaje)
create or replace function public.marcar_feedback_leido(p_id uuid)
returns void language sql security definer set search_path = public as $$
  update feedback set leido = true where id = p_id and jugador_id = auth.uid();
$$;
-- Migración si ya ejecutaste el esquema: drop policy "fb_update_own" on feedback; y crear la función de arriba.

-- Permisos de la Data API (proyectos nuevos de Supabase no los otorgan por defecto).
-- Solo usuarios logueados; la seguridad fina la dan las políticas RLS de arriba.
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- Endurecimiento de permisos (aplicado en producción):
-- 1) Funciones: solo usuarios logueados (se quita el acceso por defecto a public/anon).
revoke execute on all functions in schema public from public, anon;
grant execute on function public.es_dt(), public.es_admin(), public.crear_partido(uuid, uuid, timestamptz), public.marcar_feedback_leido(uuid) to authenticated;
-- 2) Tablas: anon no accede a nada; authenticated sin TRUNCATE/TRIGGER/REFERENCES (RLS no controla TRUNCATE).
revoke all on all tables in schema public from anon;
revoke truncate, trigger, references on all tables in schema public from authenticated, anon;
-- 3) Tablas futuras: que no hereden esos permisos.
alter default privileges in schema public revoke truncate, trigger, references on tables from authenticated, anon;
alter default privileges in schema public revoke all on tables from anon;
-- Primer administrador (ejecutar una vez en el SQL Editor, con el id del usuario):
-- update public.profiles set rol = 'admin' where id = '<uuid-del-usuario>';
-- Nota: handle_new_user() solo la ejecuta el trigger de auth.users; no necesita grant.
