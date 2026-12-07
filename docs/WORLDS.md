# Mundos compartidos

Desde la v2.65, el inicio tiene dos modos: **Solo** (las tres ranuras de siempre) y **Mundo compartido**. Un mundo compartido es como un servidor entre amigos:

- Cada cuenta puede estar en **hasta 3 mundos**, y cada mundo tiene **hasta 8 jugadores**.
- Cada uno tiene **su personaje y su progreso** en cada mundo, guardados en la nube de su cuenta. Se empieza siempre con un personaje nuevo: no se trae nada de Solo.
- Los del mismo mundo **se ven solo en las zonas seguras** (la aldea, la guardería, el Santuario y la Feria de las Almas). Ahí se saludan con gestos, pescan juntos y se regalan guita, objetos y materiales. En las zonas peligrosas cada uno pelea con sus propios enemigos.
- El **chat** es de todo el mundo y se lee desde cualquier zona.
- Cada mundo tiene **su propio ranking**. Los personajes de los mundos no aparecen en el ranking de amigos.
- Quien crea el mundo puede **cambiarle el nombre**, **sacar a alguien** y **borrarlo para todos**. El que sale pierde su personaje de ese mundo y no puede volver a entrar con el código.

Hace falta una cuenta (ver [CLOUD.md](CLOUD.md)) y usa el mismo proyecto de Supabase. Hay que prepararlo una sola vez.

## 1. Tablas y funciones

En Supabase abrí **SQL Editor**, pegá todo esto y tocá **Run**. Se puede volver a correr sin problema.

```sql
-- Mundos, sus miembros, el progreso de cada uno y los regalos pendientes.
create table if not exists public.worlds (
  id         uuid primary key default gen_random_uuid(),
  code       text not null unique check (code ~ '^[A-Z0-9]{6}$'),
  name       text not null check (char_length(name) between 1 and 24),
  owner      uuid references auth.users (id) on delete set null,
  banned     uuid[] not null default '{}',
  created_at timestamptz not null default now()
);
create table if not exists public.world_members (
  world_id  uuid not null references public.worlds (id) on delete cascade,
  user_id   uuid not null references auth.users (id) on delete cascade,
  nick      text not null check (char_length(nick) between 1 and 16),
  joined_at timestamptz not null default now(),
  primary key (world_id, user_id)
);
create table if not exists public.world_saves (
  world_id   uuid not null,
  user_id    uuid not null,
  saved_at   text not null check (char_length(saved_at) between 1 and 40),
  data       jsonb not null check (pg_column_size(data) < 2000000),
  summary    jsonb not null default '{}' check (pg_column_size(summary) < 4000),
  updated_at timestamptz not null default now(),
  primary key (world_id, user_id),
  foreign key (world_id, user_id) references public.world_members (world_id, user_id) on delete cascade
);
create table if not exists public.world_gifts (
  id         bigint generated always as identity primary key,
  world_id   uuid not null,
  to_user    uuid not null,
  from_user  uuid not null,
  from_nick  text not null,
  gift       jsonb not null check (pg_column_size(gift) < 4000),
  created_at timestamptz not null default now(),
  foreign key (world_id, to_user) references public.world_members (world_id, user_id) on delete cascade
);

-- Nadie toca las tablas directamente: todo pasa por las funciones de abajo, que revisan quién llama.
alter table public.worlds enable row level security;
alter table public.world_members enable row level security;
alter table public.world_saves enable row level security;
alter table public.world_gifts enable row level security;
revoke all on public.worlds, public.world_members, public.world_saves, public.world_gifts from anon, authenticated;

create or replace function public.is_world_member(w text) returns boolean
language sql security definer stable set search_path = '' as $$
  select exists (select 1 from public.world_members m where m.world_id::text = w and m.user_id = auth.uid());
$$;

create or replace function public.world_json(w uuid) returns jsonb
language sql security definer stable set search_path = '' as $$
  select jsonb_build_object('id', x.id, 'code', x.code, 'name', x.name, 'owner', x.owner,
    'members', coalesce((select jsonb_agg(jsonb_build_object('user_id', m.user_id, 'nick', m.nick, 'summary', s.summary) order by m.joined_at)
      from public.world_members m left join public.world_saves s on s.world_id = m.world_id and s.user_id = m.user_id
      where m.world_id = x.id), '[]'::jsonb))
  from public.worlds x where x.id = w;
$$;

create or replace function public.my_worlds() returns jsonb
language sql security definer stable set search_path = '' as $$
  select coalesce(jsonb_agg(public.world_json(m.world_id) order by m.joined_at), '[]'::jsonb)
  from public.world_members m where m.user_id = auth.uid();
$$;

create or replace function public.create_world(p_name text, p_nick text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); w uuid; c text;
begin
  if me is null then raise exception 'no_session'; end if;
  if (select count(*) from public.world_members where user_id = me) >= 3 then raise exception 'too_many_worlds'; end if;
  loop
    c := (select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '') from generate_series(1, 6));
    exit when not exists (select 1 from public.worlds where code = c);
  end loop;
  insert into public.worlds (code, name, owner) values (c, btrim(p_name), me) returning id into w;
  insert into public.world_members (world_id, user_id, nick) values (w, me, btrim(p_nick));
  return public.world_json(w);
end $$;

create or replace function public.join_world(p_code text, p_nick text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); x public.worlds;
begin
  if me is null then raise exception 'no_session'; end if;
  select * into x from public.worlds where code = upper(btrim(p_code)) for update;
  if not found then raise exception 'not_found'; end if;
  if me = any (x.banned) then raise exception 'banned'; end if;
  if exists (select 1 from public.world_members where world_id = x.id and user_id = me) then return public.world_json(x.id); end if;
  if (select count(*) from public.world_members where user_id = me) >= 3 then raise exception 'too_many_worlds'; end if;
  if (select count(*) from public.world_members where world_id = x.id) >= 8 then raise exception 'world_full'; end if;
  insert into public.world_members (world_id, user_id, nick) values (x.id, me, btrim(p_nick));
  return public.world_json(x.id);
end $$;

create or replace function public.rename_world(p_world uuid, p_name text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.worlds set name = btrim(p_name) where id = p_world and owner = auth.uid();
  if not found then raise exception 'not_owner'; end if;
end $$;

create or replace function public.set_world_nick(p_world uuid, p_nick text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.world_members set nick = btrim(p_nick) where world_id = p_world and user_id = auth.uid();
  if not found then raise exception 'not_member'; end if;
end $$;

-- Al salir se borra tu personaje de ese mundo. Si eras el creador, queda a cargo el que entró primero; si no queda nadie, el mundo se borra.
create or replace function public.leave_world(p_world uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  delete from public.world_members where world_id = p_world and user_id = me;
  if not found then raise exception 'not_member'; end if;
  if not exists (select 1 from public.world_members where world_id = p_world) then delete from public.worlds where id = p_world;
  else update public.worlds set owner = (select user_id from public.world_members where world_id = p_world order by joined_at limit 1) where id = p_world and owner = me;
  end if;
end $$;

create or replace function public.kick_member(p_world uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_user = auth.uid() or not exists (select 1 from public.worlds where id = p_world and owner = auth.uid()) then raise exception 'not_owner'; end if;
  delete from public.world_members where world_id = p_world and user_id = p_user;
  update public.worlds set banned = array_append(banned, p_user) where id = p_world and not (p_user = any (banned));
end $$;

-- Desde la v2.67: el creador borra el mundo para todos.
create or replace function public.delete_world(p_world uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- Solo el creador. Al borrar el mundo se borran en cascada sus miembros, sus partidas y sus regalos.
  delete from public.worlds where id = p_world and owner = auth.uid();
  if not found then raise exception 'not_owner'; end if;
end $$;

create or replace function public.load_world_save(p_world uuid) returns jsonb
language plpgsql security definer stable set search_path = '' as $$
begin
  if not public.is_world_member(p_world::text) then raise exception 'not_member'; end if;
  return (select jsonb_build_object('data', data, 'saved_at', saved_at) from public.world_saves where world_id = p_world and user_id = auth.uid());
end $$;

create or replace function public.save_world_progress(p_world uuid, p_saved_at text, p_data jsonb, p_summary jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_world_member(p_world::text) then raise exception 'not_member'; end if;
  insert into public.world_saves (world_id, user_id, saved_at, data, summary) values (p_world, auth.uid(), p_saved_at, p_data, coalesce(p_summary, '{}'))
  on conflict (world_id, user_id) do update set saved_at = excluded.saved_at, data = excluded.data, summary = excluded.summary, updated_at = now();
end $$;

-- Un regalo guarda tu partida (ya sin lo que regalaste) y deja el regalo esperando, todo junto: si algo falla, no pasa nada.
create or replace function public.send_gift(p_world uuid, p_to uuid, p_gift jsonb, p_saved_at text, p_data jsonb, p_summary jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if not public.is_world_member(p_world::text) then raise exception 'not_member'; end if;
  if p_to = me or not exists (select 1 from public.world_members where world_id = p_world and user_id = p_to) then raise exception 'bad_gift'; end if;
  if jsonb_typeof(p_gift) <> 'object' or coalesce((p_gift->>'coins')::numeric, 0) not between 0 and 100000 then raise exception 'bad_gift'; end if;
  perform public.save_world_progress(p_world, p_saved_at, p_data, p_summary);
  insert into public.world_gifts (world_id, to_user, from_user, from_nick, gift)
  values (p_world, p_to, me, (select nick from public.world_members where world_id = p_world and user_id = me), p_gift);
end $$;

create or replace function public.claim_gifts(p_world uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare result jsonb;
begin
  with taken as (delete from public.world_gifts where world_id = p_world and to_user = auth.uid() returning from_nick, gift, created_at)
  select coalesce(jsonb_agg(jsonb_build_object('from', from_nick, 'gift', gift) order by created_at), '[]'::jsonb) into result from taken;
  return result;
end $$;

revoke execute on function public.world_json(uuid) from public, anon, authenticated;
revoke execute on function public.is_world_member(text), public.my_worlds(), public.create_world(text, text), public.join_world(text, text),
  public.rename_world(uuid, text), public.set_world_nick(uuid, text), public.leave_world(uuid), public.kick_member(uuid, uuid), public.delete_world(uuid),
  public.load_world_save(uuid), public.save_world_progress(uuid, text, jsonb, jsonb), public.send_gift(uuid, uuid, jsonb, text, jsonb, jsonb),
  public.claim_gifts(uuid) from public, anon;
grant execute on function public.is_world_member(text), public.my_worlds(), public.create_world(text, text), public.join_world(text, text),
  public.rename_world(uuid, text), public.set_world_nick(uuid, text), public.leave_world(uuid), public.kick_member(uuid, uuid), public.delete_world(uuid),
  public.load_world_save(uuid), public.save_world_progress(uuid, text, jsonb, jsonb), public.send_gift(uuid, uuid, jsonb, text, jsonb, jsonb),
  public.claim_gifts(uuid) to authenticated;
```

## 2. Tiempo real: quién escucha cada mundo

Los jugadores se ven y chatean por **Realtime**, con canales privados que se llaman `world:<id del mundo>`. Esta regla hace que **solo los miembros de un mundo** puedan escuchar y mandar mensajes en sus canales. Corré esto también en **SQL Editor**:

```sql
drop policy if exists "mundos: escuchar" on realtime.messages;
drop policy if exists "mundos: hablar" on realtime.messages;
create policy "mundos: escuchar" on realtime.messages for select to authenticated
  using (split_part(realtime.topic(), ':', 1) = 'world' and public.is_world_member(split_part(realtime.topic(), ':', 2)));
create policy "mundos: hablar" on realtime.messages for insert to authenticated
  with check (split_part(realtime.topic(), ':', 1) = 'world' and public.is_world_member(split_part(realtime.topic(), ':', 2)));
```

No hace falta tocar nada más de Realtime: viene prendido en todos los proyectos.

## 3. Borrar cuentas: sumar los mundos

La función `delete_account` de [CLOUD.md](CLOUD.md) tiene que borrar también lo de los mundos. Corré esta versión (reemplaza a la anterior):

```sql
create or replace function public.delete_account() returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'sin sesión' using errcode = '28000'; end if;
  -- Las partidas de la cuenta salen del ranking…
  delete from public.scores where run_id in (select data->'player'->>'runId' from public.cloud_saves where user_id = me);
  -- …sale de sus mundos (con sus personajes): los que creó quedan a cargo de otro, y los que quedan vacíos se borran…
  delete from public.world_members where user_id = me;
  update public.worlds x set owner = (select m.user_id from public.world_members m where m.world_id = x.id order by m.joined_at limit 1) where x.owner = me;
  delete from public.worlds x where not exists (select 1 from public.world_members m where m.world_id = x.id);
  -- …y al borrar el usuario se borran solas sus partidas en la nube (on delete cascade).
  delete from auth.users where id = me;
end $$;

revoke execute on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
```

## 4. Borrar mundos (v2.67)

Si preparaste los mundos antes de la v2.67, corré esto una vez en **SQL Editor** para que el creador pueda borrar su mundo. Si recién corrés el paso 1, ya está incluido.

```sql
create or replace function public.delete_world(p_world uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- Solo el creador. Al borrar el mundo se borran en cascada sus miembros, sus partidas y sus regalos.
  delete from public.worlds where id = p_world and owner = auth.uid();
  if not found then raise exception 'not_owner'; end if;
end $$;

revoke execute on function public.delete_world(uuid) from public, anon;
grant execute on function public.delete_world(uuid) to authenticated;
```

Mientras no lo corras, **Borrar el mundo** avisa que falta prepararlo; lo demás de los mundos sigue andando.

## 5. Publicar

Subí el juego como siempre. No hay claves nuevas.

Mientras no hagas el paso 1, **Mundo compartido** avisa que falta prepararlo y el resto del juego sigue igual.

## Cómo funciona

- **Guardado:** el progreso de cada mundo se guarda solo cada minuto, al pausar con **Guardar ahora**, al volver al inicio y al minimizar el juego en el celular. Primero queda en el dispositivo y después sube a la nube; si no hay conexión, sube la próxima vez que entres a ese mundo.
- **Verse:** mientras caminás por una zona segura, el juego manda tu posición unas 3 veces por segundo (nada si estás quieto). En las zonas peligrosas no manda nada.
- **Regalos:** se mandan desde **Pausa → Jugadores**, estando en una zona segura. Llegan aunque el otro esté peleando o desconectado: los recibe al entrar al mundo o, si está conectado, al momento.
- **Pescar juntos:** si alguien del mundo está pescando cerca tuyo, a los dos les pica más rápido.

## Límites del plan gratis de Supabase

Realtime gratis permite **200 conexiones a la vez**, **100 mensajes por segundo** y **2 millones de mensajes por mes** (cada mensaje cuenta una vez por cada jugador que lo recibe). Con los mundos de hasta 8 y la posición solo en zonas seguras, un grupo de amigos queda muy por debajo. Si algún día se pasa, Supabase avisa por mail; lo que se corta es el tiempo real (verse y chatear) y el resto del juego sigue andando. El consumo se ve en **Reports → Realtime**.
