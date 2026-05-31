-- =====================================================================
--  PLATAFORMA AGÊNCIA — SCHEMA SUPABASE
--  Cole TODO este arquivo no SQL Editor do Supabase e clique em "Run".
-- =====================================================================

-- Extensão para gerar tokens
create extension if not exists "pgcrypto";

-- =====================================================================
--  TABELAS
-- =====================================================================

-- Clientes
create table if not exists public.clients (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  company     text,
  notes       text,
  created_at  timestamptz not null default now()
);

-- Linhas editoriais (ex: "Maio/2025")
create table if not exists public.editorial_lines (
  id           uuid primary key default gen_random_uuid(),
  client_id    uuid not null references public.clients(id) on delete cascade,
  title        text not null,
  subtitle     text,
  status       text not null default 'draft' check (status in ('draft','published')),
  share_token  text not null unique default encode(gen_random_bytes(9), 'hex'),
  accent_color text default '#C30D23',
  end_cta_enabled boolean not null default false,
  end_cta_label   text,
  end_cta_link    text,
  position     int not null default 0,
  created_at   timestamptz not null default now()
);

-- Itens da linha editorial (reels, carrossel, post, filmagem, outros)
create table if not exists public.editorial_items (
  id           uuid primary key default gen_random_uuid(),
  line_id      uuid not null references public.editorial_lines(id) on delete cascade,
  title        text not null,
  description  text,
  type         text not null default 'post'
               check (type in ('reels','carrossel','post','filmagem','outros')),
  scheduled_at date,
  cta_label    text,
  cta_link     text,
  ctas         jsonb not null default '[]'::jsonb,
  position     int not null default 0,
  created_at   timestamptz not null default now()
);

-- Caixinhas de curiosidade / destaques (título + texto)
create table if not exists public.curiosity_boxes (
  id          uuid primary key default gen_random_uuid(),
  line_id     uuid not null references public.editorial_lines(id) on delete cascade,
  title       text not null,
  content     text,
  position    int not null default 0,
  created_at  timestamptz not null default now()
);

-- Pacotes promocionais (aparecem no topo da página pública)
create table if not exists public.promo_packages (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  description text,
  cta_label   text,
  cta_link    text,
  enabled     boolean not null default true,
  position    int not null default 0,
  created_at  timestamptz not null default now()
);

-- Popups (aparecem ao cliente entrar na página)
create table if not exists public.popups (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  content     text,
  cta_label   text,
  cta_link    text,
  enabled     boolean not null default false,
  created_at  timestamptz not null default now()
);

-- =====================================================================
--  ÍNDICES
-- =====================================================================
create index if not exists idx_lines_client on public.editorial_lines(client_id);
create index if not exists idx_items_line   on public.editorial_items(line_id);
create index if not exists idx_curio_line   on public.curiosity_boxes(line_id);

-- =====================================================================
--  ROW LEVEL SECURITY
--  Admin (usuário autenticado) faz tudo.
--  Público (anônimo) só lê linhas PUBLICADAS e conteúdos habilitados.
-- =====================================================================

alter table public.clients          enable row level security;
alter table public.editorial_lines  enable row level security;
alter table public.editorial_items  enable row level security;
alter table public.curiosity_boxes  enable row level security;
alter table public.promo_packages   enable row level security;
alter table public.popups           enable row level security;

-- ---- ADMIN: acesso total a tudo quando autenticado ----
do $$
declare t text;
begin
  foreach t in array array[
    'clients','editorial_lines','editorial_items',
    'curiosity_boxes','promo_packages','popups'
  ]
  loop
    execute format($f$
      drop policy if exists "admin_all_%1$s" on public.%1$s;
      create policy "admin_all_%1$s" on public.%1$s
        for all to authenticated
        using (true) with check (true);
    $f$, t);
  end loop;
end $$;

-- ---- PÚBLICO: leitura de linhas publicadas ----
drop policy if exists "public_read_published_lines" on public.editorial_lines;
create policy "public_read_published_lines" on public.editorial_lines
  for select to anon
  using (status = 'published');

-- ---- PÚBLICO: itens de linhas publicadas ----
drop policy if exists "public_read_items" on public.editorial_items;
create policy "public_read_items" on public.editorial_items
  for select to anon
  using (exists (
    select 1 from public.editorial_lines l
    where l.id = editorial_items.line_id and l.status = 'published'
  ));

-- ---- PÚBLICO: curiosidades de linhas publicadas ----
drop policy if exists "public_read_curio" on public.curiosity_boxes;
create policy "public_read_curio" on public.curiosity_boxes
  for select to anon
  using (exists (
    select 1 from public.editorial_lines l
    where l.id = curiosity_boxes.line_id and l.status = 'published'
  ));

-- ---- PÚBLICO: pacotes promocionais habilitados ----
drop policy if exists "public_read_promos" on public.promo_packages;
create policy "public_read_promos" on public.promo_packages
  for select to anon
  using (enabled = true);

-- ---- PÚBLICO: popups habilitados ----
drop policy if exists "public_read_popups" on public.popups;
create policy "public_read_popups" on public.popups
  for select to anon
  using (enabled = true);

-- =====================================================================
--  PRONTO! Depois disso, crie seu usuário admin em:
--  Authentication > Users > Add user (com email + senha).
-- =====================================================================
