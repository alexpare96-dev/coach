-- Claude Coach · el entreno completo (sync/completo.py). La web lo lee al abrir un entreno. Se puede ejecutar más de una vez.
create table if not exists public.entrenos_detalle (
  user_id uuid not null references auth.users on delete cascade,
  act_id bigint not null,
  v int not null,
  datos jsonb not null,
  actualizado timestamptz not null default now(),
  primary key (user_id, act_id)
);
alter table public.entrenos_detalle enable row level security;
revoke all on public.entrenos_detalle from anon, authenticated;
grant select on public.entrenos_detalle to authenticated;
grant all on public.entrenos_detalle to service_role;
drop policy if exists "leer propio" on public.entrenos_detalle;
create policy "leer propio" on public.entrenos_detalle for select to authenticated using (user_id = auth.uid());
