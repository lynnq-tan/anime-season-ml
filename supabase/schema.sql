-- anime-season-ml: contas e separacao por usuario no Supabase.
-- Rodar no SQL Editor do projeto. Auth cuida de login e senha;
-- Row Level Security garante que cada usuario so ve e mexe nas
-- proprias linhas, mesmo com a anon key publica no site.

create table if not exists public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text,
  criado_em timestamptz not null default now()
);

create table if not exists public.favoritos (
  usuario_id uuid not null references auth.users (id) on delete cascade,
  anime_id bigint not null,
  criado_em timestamptz not null default now(),
  primary key (usuario_id, anime_id)
);

create table if not exists public.assistidos (
  usuario_id uuid not null references auth.users (id) on delete cascade,
  anime_id bigint not null,
  nota smallint check (nota between 0 and 100),
  criado_em timestamptz not null default now(),
  primary key (usuario_id, anime_id)
);

alter table public.perfis enable row level security;
alter table public.favoritos enable row level security;
alter table public.assistidos enable row level security;

drop policy if exists "perfil proprio" on public.perfis;
create policy "perfil proprio" on public.perfis
  for all using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "favoritos proprios" on public.favoritos;
create policy "favoritos proprios" on public.favoritos
  for all using (auth.uid() = usuario_id) with check (auth.uid() = usuario_id);

drop policy if exists "assistidos proprios" on public.assistidos;
create policy "assistidos proprios" on public.assistidos
  for all using (auth.uid() = usuario_id) with check (auth.uid() = usuario_id);

-- Cria o perfil automaticamente quando a conta nasce no Auth.
create or replace function public.criar_perfil()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.perfis (id) values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil();
