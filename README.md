# bwdesign. — Plataforma de Linhas Editoriais

Plataforma da bwdesign. para gerenciar clientes e linhas
editoriais e compartilhá-las com os clientes por meio de um **link único**
(o cliente não faz login, só abre o link).

- **Admin** (com login): cadastra clientes, monta linhas editoriais, publica.
- **Cliente** (sem login): abre o link e vê a linha editorial com efeitos.

Stack: **Next.js 14** + **Supabase** (Postgres + Auth) + **Tailwind** +
**Framer Motion** + **Lucide icons**. Pensado para rodar 100% nos planos
**gratuitos** do Vercel e do Supabase.

---

## O que a plataforma faz

**Área administrativa (`/admin`, protegida por login):**
- Lista de clientes — criar, editar, excluir (CRUD completo).
- Dentro de cada cliente: várias linhas editoriais (ex.: "Maio / 2025").
- Cada linha pode ficar como **Rascunho** ou ser **Publicada**.
- Link único de compartilhamento gerado por linha.
- Editor de conteúdo da linha:
  - **Itens**: título, descrição, tipo (Reels, Carrossel, Post, Filmagem,
    Outros), data (opcional) e botão **CTA** opcional com link (some se vazio).
  - **Caixinhas de destaque**: título + texto.
  - Reordenação dos itens e caixinhas (subir/descer).
  - **Cor de destaque** da linha.
  - **CTA no final da linha** (ativar/desativar).
- **Ações & Campanhas** (`/admin/settings`):
  - **Pacotes promocionais** — faixa no topo de toda página de cliente.
  - **Popups** — aparecem quando o cliente abre o link.

**Página pública (`/view/[token]`, sem login):**
- Capa animada (efeito de entrada do texto, blobs de cor, paralaxe na rolagem).
- Itens revelados conforme a rolagem.
- Caixinhas de destaque, faixa de promoção e popup de entrada.
- Botões CTA. Usa a cor de destaque escolhida na linha.

Design minimalista, sem emojis, apenas ícones na cor da marca.
Cores: vermelho sangue (`#C30D23`), preto (`#0A0A0A`), branco (`#FAFAFA`).
Fonte: Poppins.

---

## Passo a passo de instalação

### 1. Criar o projeto no Supabase
1. Acesse <https://supabase.com> e crie um projeto (plano free).
2. No menu lateral, vá em **SQL Editor** → **New query**.
3. Cole **todo** o conteúdo de `supabase/schema.sql` e clique em **Run**.
   Isso cria as tabelas e as regras de segurança (RLS).
4. Vá em **Project Settings → API** e copie:
   - **Project URL** (ex.: `https://xxxx.supabase.co`)
   - **anon public key**

### 2. Criar o usuário administrador
1. No Supabase, vá em **Authentication → Users → Add user**.
2. Informe **e-mail** e **senha** (esse será o login do painel).
   > Não existe cadastro público — só esse usuário entra no admin.

### 3. Testar localmente (passo a passo)

> Pré-requisito: ter o **Node.js 18+** instalado (`node -v` para conferir).

1. **Abra a pasta do projeto** no terminal:
   ```bash
   cd bwdesign-platform
   ```
2. **Instale as dependências** (só na primeira vez):
   ```bash
   npm install
   ```
3. **Crie o arquivo de ambiente.** Copie o exemplo e cole seus dados:
   ```bash
   cp .env.local.example .env.local
   ```
   Depois abra o `.env.local` e preencha com a URL e a anon key do Supabase
   (passo 1). O arquivo deve ficar assim:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://seuprojeto.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
   ```
4. **Rode o servidor de desenvolvimento:**
   ```bash
   npm run dev
   ```
5. Abra <http://localhost:3000> no navegador. Você cai na tela de login.
   Entre com o e-mail e a senha que você criou no passo 2 (Authentication).
6. **Para testar o link do cliente:** crie um cliente, uma linha editorial,
   adicione conteúdo, clique em **Publicar** e depois em **Copiar link**.
   Cole no navegador (ex.: `http://localhost:3000/view/abc123...`).
7. Para **parar** o servidor: `Ctrl + C` no terminal.

### 4. Subir para o GitHub
```bash
git init
git add .
git commit -m "primeiro commit"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/SEU-REPO.git
git push -u origin main
```

### 5. Deploy no Vercel
1. Acesse <https://vercel.com> e clique em **Add New → Project**.
2. Importe o repositório do GitHub.
3. Em **Environment Variables**, adicione:
   | Nome | Valor |
   |------|-------|
   | `NEXT_PUBLIC_SUPABASE_URL` | sua Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | sua anon key |
4. Clique em **Deploy**. Pronto.

> Depois do deploy, os links de compartilhamento ficam assim:
> `https://seu-site.vercel.app/view/TOKEN`

---

## Como usar no dia a dia
1. Faça login em `/admin`.
2. **Novo cliente** → preencha nome/empresa.
3. Entre no cliente → **Nova linha editorial** (ex.: "Maio / 2025").
4. **Montar conteúdo** → adicione itens (tipo, descrição, data, CTA) e
   caixinhas de destaque. Ajuste a cor e o CTA final.
5. Volte e clique em **Publicar** → **Copiar link** e envie ao cliente.
6. Em **Ações & Campanhas**, crie pacotes promocionais e popups que valem
   para todas as páginas de clientes.

---

## Estrutura do projeto
```
app/
  login/                 -> tela de login do admin
  admin/                 -> painel (protegido pelo middleware)
    page.js              -> lista de clientes
    clients/[id]/        -> linhas editoriais do cliente
    lines/[id]/          -> editor de conteúdo da linha
    settings/            -> pacotes promocionais e popups
  view/[token]/          -> página pública do cliente
components/
  admin/                 -> sidebar
  public/PublicView.js   -> experiência animada do cliente
  ui/                    -> modal, botões, inputs, toast
lib/supabase/            -> clientes Supabase (browser/server/middleware)
supabase/schema.sql      -> banco + segurança (RLS)
```

## Segurança (RLS)
- Admin (autenticado) tem acesso total a tudo.
- O público (anônimo) só consegue ler linhas **publicadas** e seus conteúdos,
  além de promoções e popups **ativos**. Rascunhos nunca vazam.

---

# Módulo de Tarefas (novo)

Gestão e atribuição de tarefas no estilo Trello/ClickUp, integrada às linhas
editoriais. **Nada do que já existia foi alterado** — as telas e tabelas
antigas continuam iguais.

## Instalação da atualização (1 passo)

No Supabase → **SQL Editor** → **New query** → cole todo o conteúdo de
`supabase/migration-tasks.sql` → **Run**.

Esse arquivo é **aditivo e idempotente**:
- só usa `create table if not exists` / `insert ... where not exists`;
- não apaga nem altera nenhuma tabela, coluna ou linha existente;
- pode ser rodado mais de uma vez sem duplicar nada;
- no final ele faz o **backfill**: cria automaticamente uma tarefa "Pendente"
  para **cada item de linha editorial que já existia** no banco, e copia os
  CTAs desses itens como links da tarefa.

Depois disso: cadastre o time em **/admin/team** e use **/admin/tasks**.

## O que entrou

**Tabelas novas:** `members`, `task_statuses`, `tasks`, `task_assignees`,
`task_links`, `task_checklist_items`, `task_comments`.

**Automação (trigger no banco):** ao criar um item numa linha editorial, o
Postgres já cria a tarefa correspondente com status **Pendente**. Vale para
qualquer tela — inclusive a de montagem de conteúdo que já existia. Se você
editar o título/descrição/data do item, a tarefa acompanha — a não ser que
aquele campo já tenha sido editado à mão na tarefa (aí a sua edição vence).

**5 formas de visualização** em `/admin/tasks`:
- **Quadro** — kanban com arrastar e soltar entre os status.
- **Lista** — agrupada por status ou por cliente, com check rápido.
- **Tabela** — densa, ordenável por qualquer coluna.
- **Calendário** — mês por prazo; arraste um card para outro dia para
  reagendar; coluna lateral com as tarefas sem prazo.
- **Por pessoa** — carga de trabalho por responsável; arraste uma tarefa para
  a coluna de alguém para atribuir.

**Na tarefa (painel lateral):** status, prioridade, datas de início e prazo,
cliente, linha editorial, **vários responsáveis**, descrição, tags,
**links** (referências, drive, artes...), checklist de subtarefas e
comentários.

**Filtros:** cliente, pessoa, prioridade, origem (linha editorial × avulsa),
só atrasadas, arquivadas, busca livre e ordenação.

**Status configuráveis:** botão *Status* na tela de tarefas — renomeie, mude
a cor, reordene, crie novos (ex.: "Aguardando cliente") e marque qual status
conta como concluído. Um status só pode ser excluído se não houver tarefa
nele.

**Tarefas avulsas:** botão *Nova tarefa* cria tarefas que não vêm de linha
editorial (com ou sem cliente vinculado).

## Detalhes que valem saber
- Tarefas são **internas**: o link público do cliente (`/view/[token]`)
  continua exatamente como era e não mostra nada de tarefas.
- Excluir um item da linha editorial exclui a tarefa dele. Excluir a tarefa
  **não** apaga o item — e o botão *Criar tarefa deste item* reconstrói ela.
- **Equipe** (`/admin/team`) é só a lista de pessoas da agência para
  atribuição; não cria login. O login do admin continua sendo o do Supabase.

---

# Atualização — filtros de data e clientes desativados

## Passo único no banco
Supabase → SQL Editor → cole `supabase/migration-clientes-ativos.sql` → Run.
Ele só adiciona a coluna `active` na tabela `clients`, com `true` para todo
mundo que já existe. Nada é apagado.

> Os filtros de data são só front-end: funcionam sem rodar SQL nenhum.

## Filtros de data (`/admin/tasks`)
- **Atalhos de um clique:** Hoje, Atrasadas, Amanhã, Próximos 7 dias, Esta
  semana, Sem prazo. Clicar de novo no mesmo atalho desliga o filtro.
- **Painel de filtros** tem duas opções que valem para tudo:
  - **Campo de data** — o filtro pode olhar para *Prazo*, *Início*,
    *Criação* ou *Conclusão*. Ex.: "o que foi concluído este mês" =
    campo *Conclusão* + período *Este mês*.
  - **Período** — os atalhos acima mais Próxima semana, Este mês, Mês
    passado e **Período personalizado** (data de/até).
- Os cartões do topo viraram botões: clicar em *Para hoje* ou *Atrasadas*
  aplica o filtro; clicar em *Abertas* esconde as concluídas.
- Semana conta de segunda a domingo.

## Desativar clientes
Na lista de clientes (`/admin`), passe o mouse no cliente e clique no ícone
de desligar. O que acontece:
- ele some da lista, dos seletores de cliente e dos filtros;
- as **tarefas dele somem do quadro** e de todas as visões;
- ele sai das contas do **dashboard**;
- para ver os desativados, use o botão **Ver desativados** na lista; para
  reativar, o mesmo ícone (ou o link dentro da página do cliente).

Importante: desativar **não apaga nada**. Linhas editoriais, itens, tarefas,
comentários e links continuam salvos, e **os links públicos já enviados ao
cliente continuam abrindo normalmente** — quem quiser tirar do ar deve voltar
a linha para Rascunho, como sempre foi.

Se precisar enxergar as tarefas de clientes desativados sem reativar,
marque *Incluir clientes desativados* no painel de filtros.
