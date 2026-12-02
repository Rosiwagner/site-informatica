-- =========================================================
-- CONFIGURAÇÃO DO BANCO NO SUPABASE
-- Copie tudo e rode em: Supabase > SQL Editor > New query > Run
-- =========================================================

-- ---------- 1. TABELAS ----------

-- Fotos e vídeos (galeria e carrossel)
create table if not exists midias (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('foto', 'video')),
  url text not null,
  caminho text,                      -- nome do arquivo no Storage
  titulo text default '',
  local text not null check (local in ('galeria', 'carrossel')),
  criado_em timestamptz default now()
);

-- Agenda de aulas
create table if not exists aulas (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  professor text default '',
  data date not null,
  hora_inicio time not null,
  hora_fim time not null,
  descricao text default '',
  criado_em timestamptz default now()
);

-- Controle de mensalidades
create table if not exists mensalidades (
  id uuid primary key default gen_random_uuid(),
  aluno text not null,
  mes text not null,
  valor numeric(10, 2) not null check (valor >= 0),
  pago boolean not null default false,
  criado_em timestamptz default now()
);

-- ---------- 2. SEGURANÇA (RLS) ----------
-- Regra do site: TODO MUNDO pode ver, SÓ QUEM FEZ LOGIN (o admin) pode mudar.

alter table midias       enable row level security;
alter table aulas        enable row level security;
alter table mensalidades enable row level security;

create policy "todos veem midias"       on midias       for select using (true);
create policy "todos veem aulas"        on aulas        for select using (true);
create policy "todos veem mensalidades" on mensalidades for select using (true);

create policy "admin altera midias"       on midias       for all to authenticated using (true) with check (true);
create policy "admin altera aulas"        on aulas        for all to authenticated using (true) with check (true);
create policy "admin altera mensalidades" on mensalidades for all to authenticated using (true) with check (true);

-- ---------- 2b. PERMISSÕES DAS TABELAS ----------
-- Projetos novos do Supabase não liberam as tabelas sozinhos.
-- Sem isto aparece o erro "permission denied for table ...".
grant usage on schema public to anon, authenticated;
grant select on midias, aulas, mensalidades to anon, authenticated;
grant insert, update, delete on midias, aulas, mensalidades to authenticated;

-- ---------- 3. PASTA DE ARQUIVOS (Storage) ----------
insert into storage.buckets (id, name, public)
values ('midias', 'midias', true)
on conflict (id) do nothing;

create policy "todos veem arquivos"
  on storage.objects for select using (bucket_id = 'midias');

create policy "admin envia arquivos"
  on storage.objects for insert to authenticated with check (bucket_id = 'midias');

create policy "admin apaga arquivos"
  on storage.objects for delete to authenticated using (bucket_id = 'midias');

-- IMPORTANTE: como "quem fez login" = admin, desligue o cadastro público:
-- Authentication > Sign In / Providers > desmarque "Allow new users to sign up".
-- Depois crie o admin em Authentication > Users > Add user.
