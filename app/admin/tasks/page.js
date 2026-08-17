"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  Button,
  Input,
  Select,
  Modal,
  Field,
  useToast,
} from "@/components/ui";
import {
  TASK_SELECT,
  VIEWS,
  PRIORITIES,
  DATE_PRESETS,
  DATE_FIELDS,
  applyFilters,
  sortTasks,
  dueState,
  todayISO,
} from "@/lib/tasks";
import TaskDrawer from "@/components/tasks/TaskDrawer";
import NewTaskModal from "@/components/tasks/NewTaskModal";
import BoardView from "@/components/tasks/views/BoardView";
import ListView from "@/components/tasks/views/ListView";
import TableView from "@/components/tasks/views/TableView";
import CalendarView from "@/components/tasks/views/CalendarView";
import PeopleView from "@/components/tasks/views/PeopleView";
import {
  Plus,
  Search,
  SlidersHorizontal,
  Settings2,
  X,
  Trash2,
  AlertTriangle,
  Eye,
  EyeOff,
} from "lucide-react";

const EMPTY_FILTERS = {
  search: "",
  client: "",
  member: "",
  priority: "",
  status: "",
  source: "",
  dateField: "due_date",
  datePreset: "",
  dateFrom: "",
  dateTo: "",
  hideDone: false,
  showArchived: false,
  showInactiveClients: false,
};

// atalhos de um clique
const QUICK = [
  { preset: "today", label: "Hoje" },
  { preset: "overdue", label: "Atrasadas" },
  { preset: "tomorrow", label: "Amanhã" },
  { preset: "next7", label: "Próximos 7 dias" },
  { preset: "thisweek", label: "Esta semana" },
  { preset: "nodate", label: "Sem prazo" },
];

export default function TasksPage() {
  const supabase = createClient();
  const toast = useToast();

  const [tasks, setTasks] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [members, setMembers] = useState([]);
  const [clients, setClients] = useState([]);
  const [userEmail, setUserEmail] = useState("");
  const [loading, setLoading] = useState(true);

  const [view, setView] = useState("board");
  const [groupBy, setGroupBy] = useState("status");
  const [sortMode, setSortMode] = useState("manual");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [showFilters, setShowFilters] = useState(false);

  const [openTask, setOpenTask] = useState(null);
  const [newTask, setNewTask] = useState(null); // {status, due}
  const [statusModal, setStatusModal] = useState(false);

  const statusMap = useMemo(
    () => Object.fromEntries(statuses.map((s) => [s.key, s])),
    [statuses]
  );

  /* ------------------------------ carga ------------------------------ */
  const loadTasks = useCallback(async () => {
    const { data, error } = await supabase
      .from("tasks")
      .select(TASK_SELECT)
      .order("position")
      .order("created_at", { ascending: false });
    if (error) {
      toast("Não consegui carregar as tarefas. Rodou a migração?", "error");
      return;
    }
    setTasks(data || []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    (async () => {
      const [{ data: st }, { data: me }, { data: cl }, { data: auth }] =
        await Promise.all([
          supabase.from("task_statuses").select("*").order("position"),
          supabase.from("members").select("*").order("name"),
          supabase.from("clients").select("id,name,company").order("name"),
          supabase.auth.getUser(),
        ]);
      setStatuses(st || []);
      setMembers(me || []);
      setClients(cl || []);
      setUserEmail(auth?.user?.email || "");
      await loadTasks();
      setLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // abre uma tarefa direto pela URL (?task=uuid)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const id = q.get("task");
    if (id) setOpenTask(id);
    const client = q.get("client");
    if (client) {
      setFilters((f) => ({ ...f, client }));
      setShowFilters(true);
    }
  }, []);

  /* ---------------------------- mutações ----------------------------- */
  async function moveStatus(taskId, statusKey) {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: statusKey } : t))
    );
    const { error } = await supabase
      .from("tasks")
      .update({ status: statusKey })
      .eq("id", taskId);
    if (error) {
      toast("Erro ao mover.", "error");
      loadTasks();
    } else {
      loadTasks();
    }
  }

  async function setDue(taskId, iso) {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, due_date: iso } : t))
    );
    await supabase.from("tasks").update({ due_date: iso }).eq("id", taskId);
    loadTasks();
  }

  async function assign(taskId, memberId) {
    const task = tasks.find((t) => t.id === taskId);
    if (task && (task.assignees || []).some((a) => a.member_id === memberId))
      return;
    const { error } = await supabase
      .from("task_assignees")
      .insert({ task_id: taskId, member_id: memberId });
    if (error) toast("Erro ao atribuir.", "error");
    else toast("Tarefa atribuída.");
    loadTasks();
  }

  /* ----------------------------- filtros ----------------------------- */
  const visible = useMemo(() => {
    const f = applyFilters(tasks, filters, statusMap);
    return sortTasks(f, sortMode);
  }, [tasks, filters, statusMap, sortMode]);

  const stats = useMemo(() => {
    const live = tasks.filter((t) => !t.archived);
    const today = todayISO();
    return {
      total: live.length,
      open: live.filter((t) => !statusMap[t.status]?.is_done).length,
      late: live.filter((t) => dueState(t, statusMap) === -1).length,
      today: live.filter(
        (t) => t.due_date === today && !statusMap[t.status]?.is_done
      ).length,
      done: live.filter((t) => statusMap[t.status]?.is_done).length,
    };
  }, [tasks, statusMap]);

  const activeFilterCount = [
    filters.client,
    filters.member,
    filters.priority,
    filters.status,
    filters.source,
    filters.datePreset,
    filters.hideDone,
    filters.showArchived,
    filters.showInactiveClients,
  ].filter(Boolean).length;

  // só clientes ativos aparecem para escolher
  const selectableClients = clients.filter((c) => c.active !== false);

  function setPreset(preset) {
    setFilters((f) => ({
      ...f,
      datePreset: f.datePreset === preset ? "" : preset,
      dateField: preset === "overdue" ? "due_date" : f.dateField,
    }));
  }

  const visibleStatuses = useMemo(
    () => (filters.hideDone ? statuses.filter((s) => !s.is_done) : statuses),
    [statuses, filters.hideDone]
  );

  const viewProps = {
    tasks: visible,
    statuses: visibleStatuses,
    statusMap,
    members,
    clients,
    onOpen: (t) => setOpenTask(t.id),
    onMoveStatus: moveStatus,
    onSetDue: setDue,
    onAssign: assign,
    onNewTask: (status, due) =>
      setNewTask({ status: status || statuses[0]?.key, due: due || null }),
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-8 sm:py-10">
      {/* header */}
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blood">
            Operação
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-ink">
            Tarefas
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setStatusModal(true)}>
            <Settings2 className="h-4 w-4" />
            Status
          </Button>
          <Button onClick={() => setNewTask({ status: statuses[0]?.key })}>
            <Plus className="h-4 w-4" />
            Nova tarefa
          </Button>
        </div>
      </header>

      {/* stats */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat
          label="Abertas"
          value={stats.open}
          active={filters.hideDone}
          onClick={() => setFilters((f) => ({ ...f, hideDone: !f.hideDone }))}
        />
        <Stat
          label="Para hoje"
          value={stats.today}
          tone="amber"
          active={filters.datePreset === "today"}
          onClick={() => setPreset("today")}
        />
        <Stat
          label="Atrasadas"
          value={stats.late}
          tone="blood"
          active={filters.datePreset === "overdue"}
          onClick={() => setPreset("overdue")}
        />
        <Stat label="Concluídas" value={stats.done} tone="green" />
      </div>

      {/* barra de views + busca */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex rounded-xl bg-paper-dim p-1">
          {VIEWS.map((v) => (
            <button
              key={v.key}
              onClick={() => setView(v.key)}
              className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                view === v.key
                  ? "bg-white text-ink shadow-sm"
                  : "text-ink/45 hover:text-ink"
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>

        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/30" />
          <Input
            placeholder="Buscar tarefa, cliente, pessoa, tag..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            className="pl-10"
          />
        </div>

        <button
          onClick={() => setFilters((f) => ({ ...f, hideDone: !f.hideDone }))}
          title="Mostrar ou esconder as tarefas em status final"
          className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
            filters.hideDone
              ? "bg-ink text-white"
              : "bg-paper-dim text-ink/55 hover:text-ink"
          }`}
        >
          {filters.hideDone ? (
            <EyeOff className="h-4 w-4" />
          ) : (
            <Eye className="h-4 w-4" />
          )}
          {filters.hideDone ? "Concluídas ocultas" : "Ocultar concluídas"}
        </button>

        <Button
          variant={activeFilterCount ? "primary" : "outline"}
          onClick={() => setShowFilters((s) => !s)}
        >
          <SlidersHorizontal className="h-4 w-4" />
          Filtros{activeFilterCount ? ` (${activeFilterCount})` : ""}
        </Button>
      </div>

      {/* atalhos de data */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-ink/35">
          Datas
        </span>
        {QUICK.map((q) => {
          const on = filters.datePreset === q.preset;
          return (
            <button
              key={q.preset}
              onClick={() => setPreset(q.preset)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                on
                  ? "border-transparent bg-blood text-white"
                  : "border-black/10 text-ink/55 hover:border-blood/40 hover:text-blood"
              }`}
            >
              {q.label}
            </button>
          );
        })}
        {filters.datePreset && (
          <button
            onClick={() => setFilters((f) => ({ ...f, datePreset: "" }))}
            className="inline-flex items-center gap-1 text-xs font-semibold text-ink/40 hover:text-blood"
          >
            <X className="h-3 w-3" />
            limpar
          </button>
        )}
        {filters.datePreset && filters.dateField !== "due_date" && (
          <span className="rounded-full bg-paper-dim px-2.5 py-1 text-[11px] font-semibold text-ink/50">
            por{" "}
            {DATE_FIELDS.find((d) => d.value === filters.dateField)?.label.toLowerCase()}
          </span>
        )}
      </div>

      {/* filtros */}
      {showFilters && (
        <div className="mb-5 grid gap-3 rounded-2xl border border-black/5 bg-white p-4 sm:grid-cols-3 lg:grid-cols-6">
          <Field label="Cliente">
            <Select
              value={filters.client}
              onChange={(e) => setFilters({ ...filters, client: e.target.value })}
            >
              <option value="">Todos</option>
              {selectableClients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Pessoa">
            <Select
              value={filters.member}
              onChange={(e) => setFilters({ ...filters, member: e.target.value })}
            >
              <option value="">Todas</option>
              <option value="none">Sem responsável</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Prioridade">
            <Select
              value={filters.priority}
              onChange={(e) =>
                setFilters({ ...filters, priority: e.target.value })
              }
            >
              <option value="">Todas</option>
              {PRIORITIES.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Origem">
            <Select
              value={filters.source}
              onChange={(e) => setFilters({ ...filters, source: e.target.value })}
            >
              <option value="">Todas</option>
              <option value="editorial">Linha editorial</option>
              <option value="manual">Avulsa</option>
            </Select>
          </Field>
          <Field label="Campo de data">
            <Select
              value={filters.dateField}
              onChange={(e) =>
                setFilters({ ...filters, dateField: e.target.value })
              }
            >
              {DATE_FIELDS.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Período">
            <Select
              value={filters.datePreset}
              onChange={(e) =>
                setFilters({ ...filters, datePreset: e.target.value })
              }
            >
              {DATE_PRESETS.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </Select>
          </Field>
          {filters.datePreset === "custom" && (
            <>
              <Field label="De">
                <Input
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) =>
                    setFilters({ ...filters, dateFrom: e.target.value })
                  }
                />
              </Field>
              <Field label="Até">
                <Input
                  type="date"
                  value={filters.dateTo}
                  onChange={(e) =>
                    setFilters({ ...filters, dateTo: e.target.value })
                  }
                />
              </Field>
            </>
          )}
          <Field label="Ordenar por">
            <Select value={sortMode} onChange={(e) => setSortMode(e.target.value)}>
              <option value="manual">Padrão</option>
              <option value="due">Prazo</option>
              <option value="priority">Prioridade</option>
              <option value="recent">Mais recentes</option>
            </Select>
          </Field>
          <div className="flex flex-col justify-end gap-2 pb-1">
            <label className="flex items-center gap-2 text-xs font-medium text-ink/60">
              <input
                type="checkbox"
                checked={filters.showInactiveClients}
                onChange={(e) =>
                  setFilters({ ...filters, showInactiveClients: e.target.checked })
                }
                className="h-4 w-4 accent-[#C30D23]"
              />
              Incluir clientes desativados
            </label>
            <label className="flex items-center gap-2 text-xs font-medium text-ink/60">
              <input
                type="checkbox"
                checked={filters.hideDone}
                onChange={(e) =>
                  setFilters({ ...filters, hideDone: e.target.checked })
                }
                className="h-4 w-4 accent-[#C30D23]"
              />
              Ocultar concluídas
            </label>
            <label className="flex items-center gap-2 text-xs font-medium text-ink/60">
              <input
                type="checkbox"
                checked={filters.showArchived}
                onChange={(e) =>
                  setFilters({ ...filters, showArchived: e.target.checked })
                }
                className="h-4 w-4 accent-[#C30D23]"
              />
              Mostrar arquivadas
            </label>
          </div>
          <div className="sm:col-span-3 lg:col-span-6">
            <button
              onClick={() => setFilters(EMPTY_FILTERS)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-ink/45 transition hover:text-blood"
            >
              <X className="h-3.5 w-3.5" />
              Limpar filtros
            </button>
          </div>
        </div>
      )}

      {view === "list" && (
        <div className="mb-3 flex items-center gap-2 text-xs font-medium text-ink/45">
          Agrupar por:
          <button
            onClick={() => setGroupBy("status")}
            className={groupBy === "status" ? "font-bold text-blood" : ""}
          >
            status
          </button>
          <span>·</span>
          <button
            onClick={() => setGroupBy("client")}
            className={groupBy === "client" ? "font-bold text-blood" : ""}
          >
            cliente
          </button>
        </div>
      )}

      {/* conteúdo */}
      {loading ? (
        <div className="grid gap-3 sm:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-80 animate-pulse rounded-2xl bg-paper-dim" />
          ))}
        </div>
      ) : statuses.length === 0 ? (
        <MigrationWarning />
      ) : (
        <>
          {view === "board" && <BoardView {...viewProps} />}
          {view === "list" && <ListView {...viewProps} groupBy={groupBy} />}
          {view === "table" && <TableView {...viewProps} />}
          {view === "calendar" && <CalendarView {...viewProps} />}
          {view === "people" && <PeopleView {...viewProps} />}
        </>
      )}

      {/* drawer */}
      {openTask && (
        <TaskDrawer
          taskId={openTask}
          statuses={statuses}
          members={members}
          clients={clients}
          userEmail={userEmail}
          onClose={() => setOpenTask(null)}
          onChanged={loadTasks}
        />
      )}

      {/* nova tarefa */}
      <NewTaskModal
        open={!!newTask}
        onClose={() => setNewTask(null)}
        statuses={statuses}
        members={members}
        clients={selectableClients}
        userEmail={userEmail}
        defaultStatus={newTask?.status}
        onCreated={async (id) => {
          await loadTasks();
          if (newTask?.due) await setDue(id, newTask.due);
          setOpenTask(id);
        }}
      />

      <StatusManager
        open={statusModal}
        onClose={() => setStatusModal(false)}
        statuses={statuses}
        tasks={tasks}
        onSaved={async () => {
          const { data } = await supabase
            .from("task_statuses")
            .select("*")
            .order("position");
          setStatuses(data || []);
          loadTasks();
        }}
      />
    </div>
  );
}

/* ------------------------------ pedaços ------------------------------ */

function Stat({ label, value, tone, onClick, active }) {
  const tones = {
    blood: "text-blood",
    amber: "text-amber-600",
    green: "text-green-600",
  };
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      onClick={onClick}
      className={`w-full rounded-2xl border bg-white px-4 py-3.5 text-left transition ${
        active ? "border-blood/40 ring-1 ring-blood/20" : "border-black/5"
      } ${onClick ? "hover:border-blood/30" : ""}`}>
      <p className="text-[11px] font-bold uppercase tracking-wider text-ink/40">
        {label}
      </p>
      <p className={`mt-0.5 text-2xl font-extrabold ${tones[tone] || "text-ink"}`}>
        {value}
      </p>
    </Tag>
  );
}

function MigrationWarning() {
  return (
    <div className="rounded-2xl border border-dashed border-blood/30 bg-blood/[0.03] p-8 text-center">
      <AlertTriangle className="mx-auto mb-3 h-8 w-8 text-blood" />
      <p className="text-sm font-semibold text-ink">
        As tabelas de tarefas ainda não existem no banco.
      </p>
      <p className="mx-auto mt-1 max-w-md text-sm text-ink/50">
        Abra o Supabase → SQL Editor e rode o arquivo{" "}
        <code className="rounded bg-white px-1.5 py-0.5 text-xs">
          supabase/migration-tasks.sql
        </code>
        . Nada do que já existe é apagado.
      </p>
    </div>
  );
}

/* Gerenciador de status (colunas do quadro) */
function StatusManager({ open, onClose, statuses, tasks, onSaved }) {
  const supabase = createClient();
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [saving, setSaving] = useState(false);
  const [newLabel, setNewLabel] = useState("");

  useEffect(() => {
    if (open) setRows(statuses.map((s) => ({ ...s })));
  }, [open, statuses]);

  function slug(text) {
    return text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 30);
  }

  async function addStatus(e) {
    e.preventDefault();
    const label = newLabel.trim();
    if (!label) return;
    const key = slug(label);
    if (!key || rows.some((r) => r.key === key))
      return toast("Já existe um status com esse nome.", "error");
    const { error } = await supabase.from("task_statuses").insert({
      key,
      label,
      color: "#71717A",
      position: rows.length,
      is_done: false,
    });
    if (error) toast("Erro ao criar status.", "error");
    setNewLabel("");
    onSaved();
  }

  async function save() {
    setSaving(true);
    for (const [i, r] of rows.entries()) {
      await supabase
        .from("task_statuses")
        .update({
          label: r.label,
          color: r.color,
          is_done: r.is_done,
          position: i,
        })
        .eq("key", r.key);
    }
    setSaving(false);
    toast("Status atualizados.");
    onSaved();
    onClose();
  }

  async function remove(key) {
    const used = tasks.filter((t) => t.status === key).length;
    if (used > 0)
      return toast(
        `Não dá: ${used} tarefa(s) ainda estão nesse status.`,
        "error"
      );
    if (rows.length <= 1) return toast("Precisa existir ao menos um status.", "error");
    await supabase.from("task_statuses").delete().eq("key", key);
    onSaved();
  }

  function move(i, dir) {
    const j = i + dir;
    if (j < 0 || j >= rows.length) return;
    const next = [...rows];
    [next[i], next[j]] = [next[j], next[i]];
    setRows(next);
  }

  return (
    <Modal open={open} onClose={onClose} title="Status do quadro">
      <div className="space-y-2">
        {rows.map((r, i) => (
          <div
            key={r.key}
            className="flex items-center gap-2 rounded-xl border border-black/5 bg-paper-dim/50 p-2"
          >
            <div className="flex flex-col">
              <button
                onClick={() => move(i, -1)}
                disabled={i === 0}
                className="text-xs text-ink/30 hover:text-blood disabled:opacity-20"
              >
                ▲
              </button>
              <button
                onClick={() => move(i, 1)}
                disabled={i === rows.length - 1}
                className="text-xs text-ink/30 hover:text-blood disabled:opacity-20"
              >
                ▼
              </button>
            </div>
            <input
              type="color"
              value={r.color}
              onChange={(e) =>
                setRows((a) =>
                  a.map((x, k) => (k === i ? { ...x, color: e.target.value } : x))
                )
              }
              className="h-8 w-8 shrink-0 cursor-pointer rounded-lg border border-black/10 bg-white p-0.5"
            />
            <Input
              value={r.label}
              onChange={(e) =>
                setRows((a) =>
                  a.map((x, k) => (k === i ? { ...x, label: e.target.value } : x))
                )
              }
            />
            <label
              title="Marca a tarefa como concluída"
              className="flex shrink-0 items-center gap-1 text-[11px] font-semibold text-ink/50"
            >
              <input
                type="checkbox"
                checked={r.is_done}
                onChange={(e) =>
                  setRows((a) =>
                    a.map((x, k) =>
                      k === i ? { ...x, is_done: e.target.checked } : x
                    )
                  )
                }
                className="h-4 w-4 accent-[#C30D23]"
              />
              final
            </label>
            <button
              onClick={() => remove(r.key)}
              className="shrink-0 rounded-lg p-2 text-ink/35 transition hover:text-blood"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      <form onSubmit={addStatus} className="mt-3 flex gap-2">
        <Input
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          placeholder="Novo status (ex.: Aguardando cliente)"
        />
        <Button type="submit" variant="outline" className="shrink-0">
          <Plus className="h-4 w-4" />
        </Button>
      </form>

      <div className="mt-6 flex justify-end gap-3">
        <Button variant="ghost" onClick={onClose}>
          Cancelar
        </Button>
        <Button loading={saving} onClick={save}>
          Salvar
        </Button>
      </div>
    </Modal>
  );
}
