-- Claude Coach · despertador (Supabase → GitHub Actions)
-- El reloj de GitHub no es fiable, así que Supabase avisa a GitHub:
--   · de 7 a 11, cada hora, hasta que llega la noche de hoy (si ya está, no hace nada);
--   · a las 13, 15, 17, 19, 21 y 23, para traer los entrenos;
--   · al abrir la app (pedir_sync), como mucho una vez cada 5 minutos;
--   · al guardar un entreno nuevo para el reloj (tabla planificados).
-- La llave de GitHub se guarda aparte, en Vault, con el nombre github_llave_analisis (nunca aquí).
-- Sin llave no hace nada. Se puede ejecutar más de una vez.
create extension if not exists pg_cron;
create extension if not exists pg_net;

create table if not exists public.avisos_github (proceso text primary key, ultimo timestamptz not null);
alter table public.avisos_github enable row level security;
revoke all on public.avisos_github from anon, authenticated;

-- Lanza un proceso del repositorio coach. Devuelve false si no hay llave o se lanzó hace menos de «espera».
create or replace function public.lanzar_github(proceso_ text, espera interval)
returns boolean language plpgsql security definer set search_path = '' as $$
declare llave text; n int;
begin
  select decrypted_secret into llave from vault.decrypted_secrets where name = 'github_llave_analisis' limit 1;
  if llave is null then return false; end if;
  insert into public.avisos_github as a (proceso, ultimo) values (proceso_, now())
    on conflict (proceso) do update set ultimo = now() where a.ultimo < now() - espera;
  get diagnostics n = row_count;
  if n = 0 then return false; end if;
  perform net.http_post(
    url := 'https://api.github.com/repos/alexpare96-dev/coach/actions/workflows/' || proceso_ || '/dispatches',
    headers := jsonb_build_object('Authorization', 'Bearer ' || trim(llave), 'Accept', 'application/vnd.github+json',
      'X-GitHub-Api-Version', '2022-11-28', 'User-Agent', 'claude-coach'),
    body := '{"ref":"main"}'::jsonb);
  return true;
end $$;

-- ¿Toca actualizar a esta hora? (hora de España y Ámsterdam)
create or replace function public.toca_sync(momento timestamptz)
returns boolean language sql stable security definer set search_path = '' as $$
  select case
    when extract(hour from momento at time zone 'Europe/Madrid') between 7 and 11 then
      not exists (select 1 from public.oura_diario where fecha = (momento at time zone 'Europe/Madrid')::date and sueno_horas is not null)
    else extract(hour from momento at time zone 'Europe/Madrid') in (13, 15, 17, 19, 21, 23) end;
$$;

-- La app la llama al abrirse
create or replace function public.pedir_sync()
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.atletas where user_id = auth.uid()) then return false; end if;
  return public.lanzar_github('sync.yml', interval '5 minutes');
end $$;

-- Entreno nuevo o cambiado para el reloj
create or replace function public.planificados_cambio()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from nuevas where enviado is null) then
    perform public.lanzar_github('garmin.yml', interval '30 seconds');
  end if;
  return null;
end $$;
create or replace trigger planificados_ins after insert on public.planificados
  referencing new table as nuevas for each statement execute function public.planificados_cambio();
create or replace trigger planificados_upd after update on public.planificados
  referencing new table as nuevas for each statement execute function public.planificados_cambio();

revoke all on function public.lanzar_github(text, interval), public.toca_sync(timestamptz), public.pedir_sync(), public.planificados_cambio() from public, anon, authenticated;
grant execute on function public.pedir_sync() to authenticated;

select cron.schedule('despertar-github', '0 * * * *',
  $$select public.lanzar_github('sync.yml', interval '5 minutes') where public.toca_sync(now())$$);
