-- =====================================================================
--  MIGRAÇÃO — DESATIVAR CLIENTES
--
--  ► ADITIVA: só acrescenta uma coluna. Nenhum dado é alterado.
--  ► Todos os clientes que já existem entram como ATIVOS (default true).
--  ► Pode rodar mais de uma vez sem problema.
--
--  Supabase → SQL Editor → New query → cole → Run.
-- =====================================================================

alter table public.clients
  add column if not exists active boolean not null default true;

create index if not exists idx_clients_active on public.clients(active);

-- Pronto. Desativar/reativar é feito pela tela /admin (lista de clientes).
-- Um cliente desativado some das listas e dos filtros do painel, mas
-- NADA é apagado: linhas editoriais, itens, tarefas e os links públicos
-- já enviados continuam existindo e funcionando.
