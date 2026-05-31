-- =====================================================================
--  MIGRAÇÃO — vários botões de CTA por item
--  Rode isto no SQL Editor do Supabase se você JÁ tinha criado o banco
--  com a versão anterior do schema.sql.
--  (Em bancos novos não precisa: o schema.sql já vem com a coluna.)
-- =====================================================================

-- 1) Adiciona a coluna que guarda a lista de botões (label + link)
alter table public.editorial_items
  add column if not exists ctas jsonb not null default '[]'::jsonb;

-- 2) Migra os itens que tinham um único CTA para o novo formato de lista
update public.editorial_items
set ctas = jsonb_build_array(
  jsonb_build_object('label', cta_label, 'link', cta_link)
)
where cta_label is not null
  and cta_link is not null
  and (ctas is null or ctas = '[]'::jsonb);

-- Pronto. Os campos antigos cta_label/cta_link continuam existindo
-- (guardam o primeiro botão), então nada quebra.
