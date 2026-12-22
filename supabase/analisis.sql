-- Claude Coach · análisis de entrenos con Claude
-- La web pide un análisis (estado = pendiente) → Supabase avisa a GitHub → un repositorio PRIVADO llama a Claude
-- y guarda aquí el resultado. Se puede ejecutar más de una vez.
create extension if not exists pg_net;

create table if not exists public.analisis (
  user_id uuid not null references auth.users on delete cascade,
  act_id bigint not null,
  fecha date not null,
  estado text not null default 'pendiente' check (estado in ('pendiente','hecho','error')),
  pedido timestamptz not null default now(),
  hecho timestamptz,
  datos jsonb not null default '{}'::jsonb,        -- lo que dice el atleta {sens, rpe, com, previsto}
  preguntas jsonb not null default '[]'::jsonb,    -- [{t, q}]
  resultado jsonb,                                 -- lo escribe Claude
  respuestas jsonb not null default '{}'::jsonb,   -- {t: texto}, lo escribe Claude
  primary key (user_id, act_id)
);
alter table public.analisis enable row level security;
revoke all on public.analisis from anon, authenticated;
grant select on public.analisis to authenticated;
grant insert (user_id, act_id, fecha, estado, pedido, datos, preguntas) on public.analisis to authenticated;
grant update (user_id, act_id, fecha, estado, pedido, datos, preguntas) on public.analisis to authenticated;
grant all on public.analisis to service_role;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'analisis' and policyname = 'propio') then
    create policy "propio" on public.analisis for all to authenticated
      using (user_id = auth.uid()) with check (user_id = auth.uid());
  end if;
end $$;

-- Avisa a GitHub. La llave se guarda en Vault con el nombre github_llave_analisis (nunca aquí).
create or replace function public.pedir_analisis()
returns trigger language plpgsql security definer set search_path = '' as $$
declare llave text;
begin
  select decrypted_secret into llave from vault.decrypted_secrets where name = 'github_llave_analisis' limit 1;
  if llave is not null then
    perform net.http_post(
      url := 'https://api.github.com/repos/alexpare96-dev/coach-analisis/actions/workflows/analizar.yml/dispatches',
      headers := jsonb_build_object('Authorization', 'Bearer ' || trim(llave), 'Accept', 'application/vnd.github+json',
        'X-GitHub-Api-Version', '2022-11-28', 'User-Agent', 'claude-coach'),
      body := '{"ref":"main"}'::jsonb);
  end if;
  return null;
end $$;
revoke all on function public.pedir_analisis() from public, anon, authenticated;

create or replace trigger analisis_pedido after insert or update of estado, pedido on public.analisis
  for each row when (new.estado = 'pendiente') execute function public.pedir_analisis();
