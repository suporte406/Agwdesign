-- =====================================================================
--  MIGRAÇÃO — MÓDULO DE TAREFAS (Kanban / atribuição / múltiplas visões)
--
--  ► 100% ADITIVA: nenhuma tabela, coluna ou linha existente é apagada
--    ou modificada. Só cria coisas novas (create table IF NOT EXISTS).
--  ► Pode rodar em um banco que JÁ está em produção, com dados.
--  ► Pode ser rodada mais de uma vez sem duplicar nada (idempotente).
--
--  Como usar: Supabase → SQL Editor → New query → cole tudo → Run.
-- =====================================================================

create extension if not exists "pgcrypto";

-- =====================================================================
--  1) PESSOAS (quem recebe as tarefas)
--     Não são usuários de login — é o "time" da agência.
-- =====================================================================
create table if not exists public.members (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  email       text,
  role        text,                       -- ex.: Social Media, Designer
  color       text not null default '#C30D23',
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

-- =====================================================================
--  2) STATUS (as colunas do quadro — configuráveis)
-- =====================================================================
create table if not exists public.task_statuses (
  key         text primary key,           -- ex.: 'pendente'
  label       text not null,              -- ex.: 'Pendente'
  color       text not null default '#71717A',
  is_done     boolean not null default false,
  position    int not null default 0
);

insert into public.task_statuses (key, label, color, is_done, position) values
  ('pendente',     'Pendente',     '#CA8A04', false, 0),
  ('em_andamento', 'Em andamento', '#2563EB', false, 1),
  ('revisao',      'Em revisão',   '#7C3AED', false, 2),
  ('concluido',    'Concluído',    '#16A34A', true,  3)
on conflict (key) do nothing;

-- =====================================================================
--  3) TAREFAS
--     item_id preenchido = tarefa nasceu de um item da linha editorial.
--     item_id nulo       = tarefa avulsa (criada manualmente).
-- =====================================================================
create table if not exists public.tasks (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  description  text,
  status       text not null default 'pendente'
               references public.task_statuses(key) on update cascade,
  priority     text not null default 'media'
               check (priority in ('baixa','media','alta','urgente')),
  start_date   date,
  due_date     date,
  client_id    uuid references public.clients(id)         on delete set null,
  line_id      uuid references public.editorial_lines(id) on delete cascade,
  item_id      uuid unique
               references public.editorial_items(id)      on delete cascade,
  source       text not null default 'manual'
               check (source in ('manual','editorial')),
  tags         text[] not null default '{}',
  position     int not null default 0,
  archived     boolean not null default false,
  completed_at timestamptz,
  created_by   text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- =====================================================================
--  4) RESPONSÁVEIS (várias pessoas por tarefa)
-- =====================================================================
create table if not exists public.task_assignees (
  task_id    uuid not null references public.tasks(id)   on delete cascade,
  member_id  uuid not null references public.members(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (task_id, member_id)
);

-- =====================================================================
--  5) LINKS DA TAREFA
-- =====================================================================
create table if not exists public.task_links (
  id         uuid primary key default gen_random_uuid(),
  task_id    uuid not null references public.tasks(id) on delete cascade,
  label      text not null default 'Link',
  url        text not null,
  position   int not null default 0,
  created_at timestamptz not null default now()
);

-- =====================================================================
--  6) CHECKLIST (subtarefas)
-- =====================================================================
create table if not exists public.task_checklist_items (
  id         uuid primary key default gen_random_uuid(),
  task_id    uuid not null references public.tasks(id) on delete cascade,
  title      text not null,
  done       boolean not null default false,
  position   int not null default 0,
  created_at timestamptz not null default now()
);

-- =====================================================================
--  7) COMENTÁRIOS
-- =====================================================================
create table if not exists public.task_comments (
  id          uuid primary key default gen_random_uuid(),
  task_id     uuid not null references public.tasks(id) on delete cascade,
  author      text,
  content     text not null,
  created_at  timestamptz not null default now()
);

-- =====================================================================
--  ÍNDICES
-- =====================================================================
create index if not exists idx_tasks_status     on public.tasks(status);
create index if not exists idx_tasks_client     on public.tasks(client_id);
create index if not exists idx_tasks_line       on public.tasks(line_id);
create index if not exists idx_tasks_due        on public.tasks(due_date);
create index if not exists idx_tasks_archived   on public.tasks(archived);
create index if not exists idx_assignees_member on public.task_assignees(member_id);
create index if not exists idx_links_task       on public.task_links(task_id);
create index if not exists idx_check_task       on public.task_checklist_items(task_id);
create index if not exists idx_comments_task    on public.task_comments(task_id);

-- =====================================================================
--  updated_at automático + carimbo de conclusão
-- =====================================================================
create or replace function public.tasks_touch()
returns trigger language plpgsql as $$
declare done_now boolean;
begin
  new.updated_at := now();

  select s.is_done into done_now
  from public.task_statuses s where s.key = new.status;

  if coalesce(done_now, false) and new.completed_at is null then
    new.completed_at := now();
  elsif not coalesce(done_now, false) then
    new.completed_at := null;
  end if;

  return new;
end $$;

drop trigger if exists trg_tasks_touch on public.tasks;
create trigger trg_tasks_touch
  before insert or update on public.tasks
  for each row execute function public.tasks_touch();

-- =====================================================================
--  AUTOMAÇÃO: item da linha editorial  ->  tarefa "Pendente"
--  Vale para itens criados por qualquer tela (a de hoje inclusive).
-- =====================================================================
create or replace function public.editorial_item_to_task()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_client uuid;
begin
  select l.client_id into v_client
  from public.editorial_lines l where l.id = new.line_id;

  insert into public.tasks
    (title, description, status, priority, due_date,
     client_id, line_id, item_id, source, position)
  values
    (new.title, new.description, 'pendente', 'media', new.scheduled_at,
     v_client, new.line_id, new.id, 'editorial', coalesce(new.position, 0))
  on conflict (item_id) do nothing;

  return new;
end $$;

drop trigger if exists trg_item_creates_task on public.editorial_items;
create trigger trg_item_creates_task
  after insert on public.editorial_items
  for each row execute function public.editorial_item_to_task();

-- Sincroniza edições do item com a tarefa — SEM sobrescrever o que
-- foi editado à mão na tarefa (só atualiza se ainda estava igual).
create or replace function public.editorial_item_sync_task()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.tasks t set
    title = case when t.title = old.title
                 then new.title else t.title end,
    description = case when coalesce(t.description,'') = coalesce(old.description,'')
                 then new.description else t.description end,
    due_date = case when t.due_date is not distinct from old.scheduled_at
                 then new.scheduled_at else t.due_date end
  where t.item_id = new.id;
  return new;
end $$;

drop trigger if exists trg_item_syncs_task on public.editorial_items;
create trigger trg_item_syncs_task
  after update on public.editorial_items
  for each row execute function public.editorial_item_sync_task();

-- =====================================================================
--  BACKFILL — cria as tarefas dos itens que JÁ existiam no banco.
--  Nada é sobrescrito: só entra item que ainda não tem tarefa.
-- =====================================================================
insert into public.tasks
  (title, description, status, priority, due_date,
   client_id, line_id, item_id, source, position, created_at)
select
  i.title, i.description, 'pendente', 'media', i.scheduled_at,
  l.client_id, l.id, i.id, 'editorial', coalesce(i.position, 0), i.created_at
from public.editorial_items i
join public.editorial_lines l on l.id = i.line_id
where not exists (select 1 from public.tasks t where t.item_id = i.id);

-- Copia os CTAs dos itens como links das tarefas (só na primeira vez)
insert into public.task_links (task_id, label, url, position)
select t.id,
       coalesce(nullif(c->>'label',''), 'Link'),
       c->>'link',
       (ord - 1)::int
from public.tasks t
join public.editorial_items i on i.id = t.item_id
cross join lateral jsonb_array_elements(
       case when jsonb_typeof(i.ctas) = 'array' then i.ctas else '[]'::jsonb end
     ) with ordinality as x(c, ord)
where c->>'link' is not null
  and c->>'link' <> ''
  and not exists (
    select 1 from public.task_links tl
    where tl.task_id = t.id and tl.url = c->>'link'
  );

-- =====================================================================
--  ROW LEVEL SECURITY
--  Tudo do módulo de tarefas é INTERNO: só usuário autenticado.
--  O público (anon) não recebe nenhuma policy => não enxerga nada.
-- =====================================================================
alter table public.members              enable row level security;
alter table public.task_statuses        enable row level security;
alter table public.tasks                enable row level security;
alter table public.task_assignees       enable row level security;
alter table public.task_links           enable row level security;
alter table public.task_checklist_items enable row level security;
alter table public.task_comments        enable row level security;

do $$
declare t text;
begin
  foreach t in array array[
    'members','task_statuses','tasks','task_assignees',
    'task_links','task_checklist_items','task_comments'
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

-- =====================================================================
--  PRONTO.
--  Próximo passo: cadastre seu time em /admin/team e use /admin/tasks.
-- =====================================================================
