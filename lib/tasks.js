/* =====================================================================
   Helpers do módulo de tarefas
   ===================================================================== */

export const PRIORITIES = [
  { value: "urgente", label: "Urgente", color: "#C30D23", rank: 0 },
  { value: "alta", label: "Alta", color: "#EA580C", rank: 1 },
  { value: "media", label: "Média", color: "#CA8A04", rank: 2 },
  { value: "baixa", label: "Baixa", color: "#71717A", rank: 3 },
];

export const PRIORITY_MAP = Object.fromEntries(
  PRIORITIES.map((p) => [p.value, p])
);

export const MEMBER_COLORS = [
  "#C30D23",
  "#EA580C",
  "#CA8A04",
  "#16A34A",
  "#0891B2",
  "#2563EB",
  "#7C3AED",
  "#DB2777",
  "#0A0A0A",
  "#71717A",
];

export const VIEWS = [
  { key: "board", label: "Quadro" },
  { key: "list", label: "Lista" },
  { key: "table", label: "Tabela" },
  { key: "calendar", label: "Calendário" },
  { key: "people", label: "Por pessoa" },
];

/* Tudo que a tela precisa de uma tarefa, em uma consulta só. */
export const TASK_SELECT = `
  *,
  client:clients(*),
  line:editorial_lines(id,title,status,share_token),
  item:editorial_items(id,type),
  assignees:task_assignees(member_id, member:members(id,name,color,role)),
  links:task_links(id,label,url,position),
  checklist:task_checklist_items(id,title,done,position),
  comments:task_comments(id)
`;

/* ------------------------------ datas ------------------------------ */

export function todayISO() {
  const d = new Date();
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
}

export function toISO(date) {
  const off = date.getTimezoneOffset();
  return new Date(date.getTime() - off * 60000).toISOString().slice(0, 10);
}

export function parseISO(str) {
  if (!str) return null;
  return new Date(str + "T00:00:00");
}

export function fmtShort(str) {
  const d = parseISO(str);
  if (!d) return null;
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}

export function fmtLong(str) {
  const d = parseISO(str);
  if (!d) return null;
  return d.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function fmtDateTime(iso) {
  if (!iso) return null;
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** -1 = atrasada, 0 = hoje, 1 = amanhã, null = sem data/concluída */
export function dueState(task, statusMap) {
  if (!task.due_date) return null;
  if (statusMap?.[task.status]?.is_done) return null;
  const today = todayISO();
  if (task.due_date < today) return -1;
  if (task.due_date === today) return 0;
  return 1;
}

export function dueLabel(task, statusMap) {
  if (!task.due_date) return null;
  const state = dueState(task, statusMap);
  if (state === -1) return "Atrasada";
  if (state === 0) return "Hoje";
  return fmtShort(task.due_date);
}

/* --------------------------- filtros de data ------------------------ */

export const DATE_FIELDS = [
  { value: "due_date", label: "Prazo" },
  { value: "start_date", label: "Início" },
  { value: "created_at", label: "Criação" },
  { value: "completed_at", label: "Conclusão" },
];

export const DATE_PRESETS = [
  { value: "", label: "Qualquer data" },
  { value: "overdue", label: "Atrasadas" },
  { value: "today", label: "Hoje" },
  { value: "tomorrow", label: "Amanhã" },
  { value: "next7", label: "Próximos 7 dias" },
  { value: "thisweek", label: "Esta semana" },
  { value: "nextweek", label: "Próxima semana" },
  { value: "thismonth", label: "Este mês" },
  { value: "lastmonth", label: "Mês passado" },
  { value: "nodate", label: "Sem data" },
  { value: "custom", label: "Período personalizado" },
];

function shift(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toISO(d);
}

/** Semana começando na segunda-feira. */
function weekBounds(offsetWeeks = 0) {
  const d = new Date();
  const dow = (d.getDay() + 6) % 7; // 0 = segunda
  const start = new Date(d);
  start.setDate(d.getDate() - dow + offsetWeeks * 7);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return [toISO(start), toISO(end)];
}

function monthBounds(offsetMonths = 0) {
  const d = new Date();
  const start = new Date(d.getFullYear(), d.getMonth() + offsetMonths, 1);
  const end = new Date(d.getFullYear(), d.getMonth() + offsetMonths + 1, 0);
  return [toISO(start), toISO(end)];
}

/** Retorna [de, até] em ISO, ou null quando o preset não é um intervalo. */
export function presetRange(preset, from, to) {
  switch (preset) {
    case "today":
      return [todayISO(), todayISO()];
    case "tomorrow":
      return [shift(1), shift(1)];
    case "next7":
      return [todayISO(), shift(7)];
    case "thisweek":
      return weekBounds(0);
    case "nextweek":
      return weekBounds(1);
    case "thismonth":
      return monthBounds(0);
    case "lastmonth":
      return monthBounds(-1);
    case "custom":
      return [from || null, to || null];
    default:
      return null;
  }
}

/** Data da tarefa no campo escolhido, sempre como YYYY-MM-DD. */
export function taskDate(task, field = "due_date") {
  const raw = task[field];
  if (!raw) return null;
  return String(raw).slice(0, 10);
}

export function matchesDate(task, f, statusMap) {
  const preset = f.datePreset;
  if (!preset) return true;
  const field = f.dateField || "due_date";

  if (preset === "overdue") return dueState(task, statusMap) === -1;
  if (preset === "nodate") return !taskDate(task, field);

  const value = taskDate(task, field);
  if (!value) return false;

  const range = presetRange(preset, f.dateFrom, f.dateTo);
  if (!range) return true;
  const [from, to] = range;
  if (from && value < from) return false;
  if (to && value > to) return false;
  return true;
}

/* ------------------------------ pessoas ---------------------------- */

export function initials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function taskMembers(task) {
  return (task.assignees || []).map((a) => a.member).filter(Boolean);
}

/* ------------------------------ ordenação -------------------------- */

export function sortTasks(list, mode = "manual") {
  const arr = [...list];
  if (mode === "priority") {
    arr.sort(
      (a, b) =>
        (PRIORITY_MAP[a.priority]?.rank ?? 9) -
          (PRIORITY_MAP[b.priority]?.rank ?? 9) ||
        (a.due_date || "9999").localeCompare(b.due_date || "9999")
    );
  } else if (mode === "due") {
    arr.sort((a, b) =>
      (a.due_date || "9999-99-99").localeCompare(b.due_date || "9999-99-99")
    );
  } else if (mode === "recent") {
    arr.sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
  } else {
    arr.sort(
      (a, b) =>
        (a.position ?? 0) - (b.position ?? 0) ||
        (a.created_at || "").localeCompare(b.created_at || "")
    );
  }
  return arr;
}

export function progress(task) {
  const list = task.checklist || [];
  if (list.length === 0) return null;
  const done = list.filter((c) => c.done).length;
  return { done, total: list.length, pct: Math.round((done / list.length) * 100) };
}

export function normalizeUrl(url) {
  const u = (url || "").trim();
  if (!u) return "";
  if (/^https?:\/\//i.test(u) || u.startsWith("mailto:") || u.startsWith("tel:"))
    return u;
  return "https://" + u;
}

/* --------------------------- filtro genérico ------------------------ */

export function applyFilters(tasks, f, statusMap) {
  const term = (f.search || "").toLowerCase().trim();
  return tasks.filter((t) => {
    if (!f.showArchived && t.archived) return false;
    if (f.hideDone && statusMap?.[t.status]?.is_done) return false;
    if (f.client && t.client_id !== f.client) return false;
    if (f.priority && t.priority !== f.priority) return false;
    if (f.status && t.status !== f.status) return false;
    if (f.source && t.source !== f.source) return false;
    if (f.onlyLate && dueState(t, statusMap) !== -1) return false;
    if (!f.showInactiveClients && t.client && t.client.active === false)
      return false;
    if (!matchesDate(t, f, statusMap)) return false;
    if (f.member) {
      const ids = (t.assignees || []).map((a) => a.member_id);
      if (f.member === "none" ? ids.length > 0 : !ids.includes(f.member))
        return false;
    }
    if (term) {
      const hay = [
        t.title,
        t.description,
        t.client?.name,
        t.client?.company,
        t.line?.title,
        ...(t.tags || []),
        ...taskMembers(t).map((m) => m.name),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!hay.includes(term)) return false;
    }
    return true;
  });
}
