-- Chat global: todo mundo le, quem esta logado (inclusive
-- visitante anonimo) escreve, e ninguem apaga mensagem dos outros.

create table if not exists public.mensagens (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references auth.users (id) on delete cascade,
  nome text not null default 'visitante',
  texto text not null check (char_length(texto) between 1 and 500),
  criado_em timestamptz not null default now()
);

create index if not exists mensagens_criado_em_idx
  on public.mensagens (criado_em desc);

alter table public.mensagens enable row level security;

drop policy if exists "chat leitura publica" on public.mensagens;
create policy "chat leitura publica" on public.mensagens
  for select using (true);

drop policy if exists "chat escreve o proprio" on public.mensagens;
create policy "chat escreve o proprio" on public.mensagens
  for insert with check (auth.uid() = usuario_id);

drop policy if exists "chat apaga o proprio" on public.mensagens;
create policy "chat apaga o proprio" on public.mensagens
  for delete using (auth.uid() = usuario_id);

-- Realtime: publica insercoes para os navegadores ouvindo.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'mensagens'
  ) then
    alter publication supabase_realtime add table public.mensagens;
  end if;
end $$;
