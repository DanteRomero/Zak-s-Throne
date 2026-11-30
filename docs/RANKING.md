# Ranking online con Supabase

Mientras `src/config.js` esté vacío, el ranking muestra solo las partidas jugadas en cada dispositivo. Para que tus amigos compartan un mismo ranking, conectá un proyecto gratuito de Supabase.

## 1. Crear el proyecto

1. Entrá a <https://supabase.com/dashboard> y tocá **New project**.
2. Nombre: `zaks-throne`. Elegí una contraseña de base de datos (guardala; el juego no la usa) y la región más cercana, por ejemplo **South America (São Paulo)**.
3. Esperá uno o dos minutos a que termine de crearse.

## 2. Crear la tabla

En el menú izquierdo abrí **SQL Editor**, pegá esto y tocá **Run**:

```sql
create table if not exists public.scores (
  run_id     text primary key check (char_length(run_id) between 6 and 64),
  player_id  text not null check (char_length(player_id) between 6 and 64),
  name       text not null check (char_length(name) between 1 and 16),
  character  text not null check (character in ('gero','paco','fede','pepe','tena','dante','mer')),
  level      int  not null check (level between 1 and 500),
  kills      int  not null check (kills between 0 and 100000),
  bosses     int  not null check (bosses between 0 and 10000),
  play_time  int  not null default 0 check (play_time between 0 and 10000000),
  zak_time   int  check (zak_time between 1 and 10000000),
  updated_at timestamptz not null default now()
);

alter table public.scores enable row level security;

drop policy if exists "ranking: leer" on public.scores;
drop policy if exists "ranking: crear" on public.scores;
drop policy if exists "ranking: actualizar" on public.scores;
drop policy if exists "ranking: borrar" on public.scores;
create policy "ranking: leer" on public.scores for select to anon using (true);
create policy "ranking: crear" on public.scores for insert to anon with check (true);
create policy "ranking: actualizar" on public.scores for update to anon using (true) with check (true);
create policy "ranking: borrar" on public.scores for delete to anon using (true);

grant select, insert, update, delete on public.scores to anon;
```

El permiso de borrar se usa cuando alguien borra una partida guardada: el juego quita esa partida del ranking. También podés limpiar filas a mano en **Table Editor → scores**.

### Si ya habías creado la tabla antes

Corré solo esto en **SQL Editor** para habilitar el borrado:

```sql
drop policy if exists "ranking: borrar" on public.scores;
create policy "ranking: borrar" on public.scores for delete to anon using (true);
grant delete on public.scores to anon;
```

### Récord contra Zak (v2.7)

La pestaña **Récord Zak** usa una columna nueva. Corré esto una vez en **SQL Editor**:

```sql
alter table public.scores add column if not exists zak_time int check (zak_time between 1 and 10000000);
```

Mientras no la agregues, el resto del ranking sigue andando (el juego reintenta sin esa columna), pero la pestaña Récord Zak muestra un aviso y solo las partidas de este dispositivo.

### Desafío semanal (v2.24)

La pestaña **Desafío** y el premio x1,5 para el primero usan dos columnas nuevas. Corré esto una vez en **SQL Editor**:

```sql
alter table public.scores add column if not exists weekly text check (weekly ~ '^[0-9]{4}-W[0-9]{2}$');
alter table public.scores add column if not exists weekly_at bigint check (weekly_at > 0);
```

Mientras no las agregues, el resto del ranking sigue andando (el juego reintenta sin esas columnas), pero nadie cobra el x1,5 del primero: todos cobran el premio normal.

### Revancha Zak y Medallas (v2.21)

Las pestañas **Revancha Zak** y **Medallas** usan dos columnas nuevas. Corré esto una vez en **SQL Editor**:

```sql
alter table public.scores add column if not exists zak_fury_time int check (zak_fury_time between 1 and 10000000);
alter table public.scores add column if not exists medals int check (medals between 0 and 1000);
```

Mientras no las agregues, el resto del ranking sigue andando (el juego reintenta sin esas columnas), pero esas dos pestañas muestran un aviso y solo las partidas de este dispositivo.

### Mer (v2.18)

La tabla solo acepta los personajes de la lista. Para que las partidas de Mer entren al ranking, corré esto una vez en **SQL Editor**:

```sql
alter table public.scores drop constraint if exists scores_character_check;
alter table public.scores add constraint scores_character_check
  check (character in ('gero','paco','fede','pepe','tena','dante','mer'));
```

Mientras no lo corras, el resto del ranking sigue andando, pero las partidas de Mer no se publican.

### Filtro de apodos (v2.45)

El juego no deja usar apodos ofensivos, pero alguien con conocimientos técnicos podría mandarlos salteándose el juego. Esta regla hace que la base también los rechace. Corré esto una vez en **SQL Editor**:

```sql
create or replace function public.zak_simple_name(name text) returns text
language sql immutable as $$
  select regexp_replace(translate(lower(name),
    'áàäâãéèëêíìïîóòöôõúùüûñç0123456789@$!|',
    'aaaaaeeeeiiiiooooouuuuncoizeasgtbgasii'), '[^a-z]', '', 'g')
$$;

alter table public.scores drop constraint if exists scores_name_filter;
alter table public.scores add constraint scores_name_filter
  check (public.zak_simple_name(name) !~ 'p+u+t+o+|p+u+t+a+|t+r+o+l+o+|p+e+l+o+t+u+d+|b+o+l+u+d+o+|f+o+r+r+o+|f+o+r+r+a+|c+o+n+c+h+u+d+|c+o+n+c+h+a+|c+u+l+i+a+d+|c+u+l+i+a+o+|c+u+l+e+a+r+|p+a+j+e+r+o+|p+a+j+e+r+a+|s+o+r+e+t+e+|m+i+e+r+d+a+|g+a+r+c+a+|m+o+g+o+l+i+c+|r+e+t+r+a+s+a+d+|p+e+t+e+r+o+|p+e+t+e+r+a+|m+a+r+i+c+o+n+|p+e+d+o+f+i+l+|v+i+o+l+a+d+|n+a+z+i+|h+i+t+l+e+r+|n+i+g+g+e+r+|n+i+g+g+a+|f+a+g+g+o+t+|f+u+c+k+|b+i+t+c+h+|w+h+o+r+e+') not valid;
```

`not valid` deja tranquilas las filas que ya existen; las nuevas y las que se actualicen tienen que cumplirla. Igual, el juego muestra como «Jugador» cualquier apodo ofensivo que ya esté en la tabla, y lo publica así la próxima vez que esa partida se actualice.

La expresión es la misma que usa el juego (`NAME_p+u+t+o+|p+u+t+a+|t+r+o+l+o+|p+e+l+o+t+u+d+|b+o+l+u+d+o+|f+o+r+r+o+|f+o+r+r+a+|c+o+n+c+h+u+d+|c+o+n+c+h+a+|c+u+l+i+a+d+|c+u+l+i+a+o+|c+u+l+e+a+r+|p+a+j+e+r+o+|p+a+j+e+r+a+|s+o+r+e+t+e+|m+i+e+r+d+a+|g+a+r+c+a+|m+o+g+o+l+i+c+|r+e+t+r+a+s+a+d+|p+e+t+e+r+o+|p+e+t+e+r+a+|m+a+r+i+c+o+n+|p+e+d+o+f+i+l+|v+i+o+l+a+d+|n+a+z+i+|h+i+t+l+e+r+|n+i+g+g+e+r+|n+i+g+g+a+|f+a+g+g+o+t+|f+u+c+k+|b+i+t+c+h+|w+h+o+r+e+` en `src/ranking.js`). Si cambiás la lista de palabras, generá la expresión nueva con `node tests/rules.test.js` (la imprime si no coincide) y volvé a correr las dos últimas líneas.

Para sacar un apodo que se coló: **Table Editor → scores**, buscalo y cambiale el nombre o borrá la fila.

## 3. Copiar la URL y la clave pública

En **Project Settings → API** (o **Connect**) copiá:

- **Project URL**: algo como `https://abcdxyz.supabase.co`
- **Publishable key** (`sb_publishable_…`) o, en proyectos antiguos, la **anon public** key (`eyJ…`).

**Nunca** uses la `secret` ni la `service_role`.

## 4. Pegarlas en el juego

Editá `src/config.js`:

```js
window.ZAK_CONFIG = {
  supabaseUrl: 'https://abcdxyz.supabase.co',
  supabaseKey: 'sb_publishable_...',
  table: 'scores'
};
```

Subí el cambio a GitHub. Con GitHub Pages activo, en uno o dos minutos todos tus amigos comparten el ranking.

## Cómo funciona

- Cada partida nueva tiene su propia fila. Se actualiza al subir de nivel, al derrotar un jefe, cada 5 enemigos y al guardar.
- El apodo es obligatorio: se escribe en la pantalla de personajes y queda recordado en ese dispositivo.
- Al borrar una ranura guardada, esa partida también sale del ranking (salvo que siga guardada en otra ranura). Si no hay conexión, el borrado se reintenta más tarde.
- Si no hay conexión, el juego sigue normalmente y muestra las partidas locales.

## Que Supabase no se pause

Un proyecto gratuito de Supabase se pausa si pasa una semana sin uso, y ahí se caen el ranking y la nube. La tarea `.github/workflows/supabase-keepalive.yml` lo evita: los lunes y jueves, GitHub lee una fila del ranking con la clave pública de `src/config.js`. Solo lee: no crea ni cambia nada.

- Para ver si anda: en GitHub, pestaña **Actions → Supabase despierto**. También se puede correr a mano con **Run workflow**.
- GitHub apaga las tareas programadas de un repo público si pasan 60 días sin commits. Si eso pasa, te avisa por mail y se vuelve a prender desde la misma pestaña.
- Si cambiás de proyecto de Supabase, no hay que tocar nada: la tarea lee la URL y la clave de `src/config.js`.

## Límites

La clave pública está pensada para ir en páginas web, y la tabla solo acepta valores dentro de rangos razonables. Aun así, alguien con conocimientos técnicos podría enviar un puntaje inventado, pisar o borrar una fila ajena. Para un ranking entre amigos alcanza. Si se vuelve competitivo en serio, haría falta validar los puntajes en un servidor.
