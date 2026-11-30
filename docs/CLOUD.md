# Partidas en la nube

Con una cuenta (mail y contraseña), las tres ranuras se sincronizan solas entre todos tus dispositivos. Usa el mismo proyecto de Supabase del ranking ([docs/RANKING.md](RANKING.md)). Hay que prepararlo una sola vez.

Mientras no lo prepares, el juego sigue funcionando igual: guarda en el dispositivo, y la pantalla **Cuenta y nube** avisa que falta este paso.

## 1. Crear la tabla

En Supabase abrí **SQL Editor**, pegá esto y tocá **Run**:

```sql
create table if not exists public.cloud_saves (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  slot       smallint not null check (slot between 1 and 3),
  saved_at   text not null check (char_length(saved_at) between 1 and 40),
  data       jsonb not null check (pg_column_size(data) < 2000000),
  updated_at timestamptz not null default now(),
  primary key (user_id, slot)
);

alter table public.cloud_saves enable row level security;

drop policy if exists "nube: leer las propias" on public.cloud_saves;
drop policy if exists "nube: crear las propias" on public.cloud_saves;
drop policy if exists "nube: actualizar las propias" on public.cloud_saves;
drop policy if exists "nube: borrar las propias" on public.cloud_saves;
create policy "nube: leer las propias" on public.cloud_saves for select to authenticated using (auth.uid() = user_id);
create policy "nube: crear las propias" on public.cloud_saves for insert to authenticated with check (auth.uid() = user_id);
create policy "nube: actualizar las propias" on public.cloud_saves for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "nube: borrar las propias" on public.cloud_saves for delete to authenticated using (auth.uid() = user_id);

revoke all on public.cloud_saves from anon;
grant select, insert, update, delete on public.cloud_saves to authenticated;
```

Las políticas son lo que hace que cada persona solo pueda leer, cambiar o borrar **sus** partidas. Quien no tiene sesión no accede a nada.

## 2. Configurar las cuentas

En **Authentication → Sign In / Providers → Email**:

- Dejá **Email** activado.
- **Confirm email:** recomiendo desactivarlo. Con la configuración de correo gratuita de Supabase se envían muy pocos mails por hora, así que varios amigos creando cuenta a la vez se quedarían esperando. El juego funciona de las dos formas. A cambio, sin confirmación se puede crear una cuenta con un mail ajeno.

En **Authentication → URL Configuration**:

- **Site URL:** la dirección del juego (por ejemplo, `https://danteromero.github.io/Zak-s-Throne/`).
- **Redirect URLs:** la misma dirección. Si no está, el link de "Olvidé mi contraseña" no vuelve al juego.

Si más adelante cambiás la dirección del juego (por ejemplo, a Cloudflare), actualizá estos dos valores.

## 3. Borrar cuentas (v2.45)

Google Play exige que cada persona pueda borrar su cuenta desde el juego. El botón **Borrar mi cuenta** de **Cuenta y nube** llama a esta función. Corré esto una vez en **SQL Editor**:

```sql
create or replace function public.delete_account() returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'sin sesión' using errcode = '28000'; end if;
  -- Las partidas de la cuenta salen del ranking…
  delete from public.scores where run_id in (select data->'player'->>'runId' from public.cloud_saves where user_id = me);
  -- …y al borrar el usuario se borran solas sus partidas en la nube (on delete cascade).
  delete from auth.users where id = me;
end $$;

revoke execute on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
```

`security definer` hace que la función corra con permisos de administrador, pero solo puede borrar a quien la llama: usa `auth.uid()`, que sale del token de la sesión.

Mientras no la crees, el botón avisa que falta este paso y no borra nada.

**Pedidos por mail.** Play también pide una forma de pedir el borrado sin instalar el juego: está explicada en `privacidad.html`. Completá `contactEmail` en `src/config.js` para que la página muestre tu mail. Para borrar a mano una cuenta que te lo pidió: **Authentication → Users**, buscá el mail y borrá el usuario (sus partidas en la nube se van con él). Sus partidas del ranking se borran en **Table Editor → scores** por `run_id`.

## 4. Mails de la cuenta con un servidor propio (SMTP)

El servidor de mails que trae Supabase manda muy pocos por hora y está pensado solo para probar. Con el juego publicado, los mails de «Olvidé mi contraseña» o de confirmación se trabarían. Se arregla gratis conectando un servicio de mails, por ejemplo **Brevo** (300 mails por día gratis):

1. Creá una cuenta en <https://www.brevo.com>.
2. En **Senders, domains & dedicated IPs → Senders**, agregá el mail del juego como remitente y confirmalo desde el mail que te llega.
3. En **SMTP & API → SMTP**, generá una **SMTP key**. Anotá también el **Login** que muestra esa página.
4. En Supabase, abrí **Authentication → Emails → SMTP Settings** (en algunos paneles está en **Project Settings → Authentication**) y activá **Enable custom SMTP**:
   - **Sender email:** el mail que confirmaste en Brevo. **Sender name:** `Zak's Throne`.
   - **Host:** `smtp-relay.brevo.com`. **Port:** `587`.
   - **Username:** el Login de Brevo. **Password:** la SMTP key.
5. En **Authentication → Rate Limits**, subí **Rate limit for sending emails** a algo como 100 por hora.
6. Probalo: en el juego, **Cuenta y nube → Olvidé mi contraseña** con tu propio mail.

Con esto ya podés activar **Confirm email** (paso 2), que evita que alguien cree una cuenta con un mail ajeno.

Si el remitente es un Gmail, algunos mails pueden ir a spam. Para que lleguen mejor hace falta un dominio propio verificado en Brevo (ahí sí hay que pagar el dominio).

### Mails en castellano

Supabase manda los mails en inglés. Para cambiarlos, abrí **Authentication → Emails → Templates** y reemplazá el asunto y el cuerpo de estas dos plantillas (el juego no usa las otras). `{{ .ConfirmationURL }}` tiene que quedar igual: Supabase lo cambia por el enlace de cada persona.

**Confirm signup.** Asunto: `Confirmá tu cuenta de Zak's Throne`

```html
<div style="font-family:Georgia,serif;max-width:520px;margin:auto;padding:24px;background:#11251f;color:#efe6cf">
  <p style="font:12px 'Courier New',monospace;letter-spacing:2px;color:#eac779;margin:0">ZAK'S THRONE</p>
  <h2 style="margin:8px 0 16px">¡Bienvenido a la aventura!</h2>
  <p>Para terminar de crear tu cuenta y que tus partidas se sincronicen en todos tus dispositivos, confirmá tu mail:</p>
  <p style="margin:24px 0"><a href="{{ .ConfirmationURL }}" style="background:#eac779;color:#11251f;padding:12px 20px;text-decoration:none;font-weight:bold">Confirmar mi cuenta</a></p>
  <p style="color:#b9b09a;font-size:14px">Si no creaste una cuenta en Zak's Throne, ignorá este mail.</p>
</div>
```

**Reset Password.** Asunto: `Cambiá tu contraseña de Zak's Throne`

```html
<div style="font-family:Georgia,serif;max-width:520px;margin:auto;padding:24px;background:#11251f;color:#efe6cf">
  <p style="font:12px 'Courier New',monospace;letter-spacing:2px;color:#eac779;margin:0">ZAK'S THRONE</p>
  <h2 style="margin:8px 0 16px">¿Te olvidaste la contraseña?</h2>
  <p>Tocá el botón para elegir una nueva. El juego se abre y te la pide ahí mismo.</p>
  <p style="margin:24px 0"><a href="{{ .ConfirmationURL }}" style="background:#eac779;color:#11251f;padding:12px 20px;text-decoration:none;font-weight:bold">Elegir una contraseña nueva</a></p>
  <p style="color:#b9b09a;font-size:14px">Si no lo pediste, ignorá este mail: tu contraseña sigue igual.</p>
</div>
```

## 5. Publicar

Subí el juego a GitHub como siempre. No hay claves nuevas: usa las de `src/config.js`.

## Cómo funciona

- **Primero el dispositivo:** cada guardado queda en el navegador y después se sube. Sin conexión el juego sigue normal y sincroniza cuando vuelve.
- **Cuándo sincroniza:** al abrir el juego o volver a él, al abrir **Cargar juego**, al guardar y al borrar. No durante la partida: guardar sigue siendo manual, igual que siempre.
- **Dos versiones distintas:** si una ranura cambió en dos dispositivos, el juego pregunta cuál dejar y no pisa nada solo. Podés elegir **Decidir después**.
- **Borrar:** una ranura borrada se borra en todos tus dispositivos.
- **Cerrar sesión:** las partidas quedan en ese dispositivo. En una computadora ajena, exportá lo que necesites y borrá las ranuras antes de irte.
- **Exportar e importar** siguen disponibles como respaldo.

## Límites

- Cada cuenta guarda hasta 3 ranuras, de menos de 2 MB cada una. El plan gratuito de Supabase alcanza de sobra para un grupo de amigos.
- Si un proyecto gratuito pasa una semana sin actividad, Supabase puede pausarlo. Para evitarlo, el repo trae una tarea de GitHub que lee el ranking dos veces por semana (ver «Que Supabase no se pause» en [RANKING.md](RANKING.md)). Si igual se pausa, se reactiva desde su panel; mientras tanto el juego sigue guardando en el dispositivo.
- La contraseña nunca se guarda en el juego: la maneja Supabase. El navegador conserva solo un token de sesión.
