"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  TASK_SELECT,
  dueState,
  todayISO,
  fmtShort,
  taskMembers,
  toISO,
} from "@/lib/tasks";
import { Avatar, PriorityTag, StatusPill } from "@/components/tasks/bits";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Users,
  FileText,
  KanbanSquare,
  ArrowRight,
  Flame,
} from "lucide-react";

export default function DashboardPage() {
  const supabase = createClient();

  const [tasks, setTasks] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [members, setMembers] = useState([]);
  const [clients, setClients] = useState([]);
  const [lines, setLines] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasTasksModule, setHasTasksModule] = useState(true);

  useEffect(() => {
    (async () => {
      const [tk, st, me, cl, ln, it] = await Promise.all([
        supabase.from("tasks").select(TASK_SELECT),
        supabase.from("task_statuses").select("*").order("position"),
        supabase.from("members").select("*").order("name"),
        supabase.from("clients").select("*"),
        supabase.from("editorial_lines").select("id,title,status,client_id"),
        supabase.from("editorial_items").select("id,type"),
      ]);
      if (tk.error || st.error) setHasTasksModule(false);
      setTasks(tk.data || []);
      setStatuses(st.data || []);
      setMembers(me.data || []);
      setClients(cl.data || []);
      setLines(ln.data || []);
      setItems(it.data || []);
      setLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const statusMap = useMemo(
    () => Object.fromEntries(statuses.map((s) => [s.key, s])),
    [statuses]
  );

  // clientes desativados somem do dashboard (nada é apagado)
  const activeClients = useMemo(
    () => clients.filter((c) => c.active !== false),
    [clients]
  );
  const inactiveIds = useMemo(
    () => new Set(clients.filter((c) => c.active === false).map((c) => c.id)),
    [clients]
  );

  const live = useMemo(
    () => tasks.filter((t) => !t.archived && !inactiveIds.has(t.client_id)),
    [tasks, inactiveIds]
  );
  const today = todayISO();

  const kpi = useMemo(() => {
    const open = live.filter((t) => !statusMap[t.status]?.is_done);
    const d30 = new Date();
    d30.setDate(d30.getDate() - 30);
    return {
      open: open.length,
      late: open.filter((t) => dueState(t, statusMap) === -1).length,
      today: open.filter((t) => t.due_date === today).length,
      done30: live.filter(
        (t) => t.completed_at && new Date(t.completed_at) >= d30
      ).length,
      clients: activeClients.length,
      published: lines.filter(
        (l) => l.status === "published" && !inactiveIds.has(l.client_id)
      ).length,
    };
  }, [live, statusMap, activeClients, inactiveIds, lines, today]);

  /* distribuição por status */
  const byStatus = useMemo(
    () =>
      statuses.map((s) => ({
        ...s,
        count: live.filter((t) => t.status === s.key).length,
      })),
    [statuses, live]
  );
  const totalLive = live.length || 1;

  /* carga por pessoa */
  const workload = useMemo(() => {
    const rows = members
      .filter((m) => m.active !== false)
      .map((m) => {
        const mine = live.filter((t) =>
          (t.assignees || []).some((a) => a.member_id === m.id)
        );
        const open = mine.filter((t) => !statusMap[t.status]?.is_done);
        return {
          member: m,
          open: open.length,
          late: open.filter((t) => dueState(t, statusMap) === -1).length,
          done: mine.length - open.length,
        };
      });
    const none = live.filter(
      (t) =>
        (t.assignees || []).length === 0 && !statusMap[t.status]?.is_done
    ).length;
    return { rows: rows.sort((a, b) => b.open - a.open), none };
  }, [members, live, statusMap]);
  const maxOpen = Math.max(1, ...workload.rows.map((r) => r.open));

  /* atrasadas e próximos 7 dias */
  const lateList = useMemo(
    () =>
      live
        .filter((t) => dueState(t, statusMap) === -1)
        .sort((a, b) => (a.due_date || "").localeCompare(b.due_date || ""))
        .slice(0, 6),
    [live, statusMap]
  );

  const nextDays = useMemo(() => {
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const iso = toISO(d);
      days.push({
        iso,
        label:
          i === 0
            ? "Hoje"
            : i === 1
            ? "Amanhã"
            : d.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit" }),
        list: live.filter(
          (t) => t.due_date === iso && !statusMap[t.status]?.is_done
        ),
      });
    }
    return days;
  }, [live, statusMap]);

  /* por cliente */
  const byClient = useMemo(() => {
    const rows = activeClients.map((c) => {
      const mine = live.filter(
        (t) => t.client_id === c.id && !statusMap[t.status]?.is_done
      );
      return {
        client: c,
        open: mine.length,
        late: mine.filter((t) => dueState(t, statusMap) === -1).length,
      };
    });
    return rows.filter((r) => r.open > 0).sort((a, b) => b.open - a.open).slice(0, 6);
  }, [activeClients, live, statusMap]);
  const maxClient = Math.max(1, ...byClient.map((r) => r.open));

  /* conteúdo por tipo */
  const byType = useMemo(() => {
    const map = {};
    items.forEach((i) => (map[i.type] = (map[i.type] || 0) + 1));
    const labels = {
      reels: "Reels",
      carrossel: "Carrossel",
      post: "Post",
      filmagem: "Filmagem",
      outros: "Outros",
    };
    return Object.entries(map)
      .map(([k, v]) => ({ key: k, label: labels[k] || k, count: v }))
      .sort((a, b) => b.count - a.count);
  }, [items]);
  const maxType = Math.max(1, ...byType.map((t) => t.count));

  /* entregas por semana (8 semanas) */
  const weekly = useMemo(() => {
    const weeks = [];
    for (let i = 7; i >= 0; i--) {
      const end = new Date();
      end.setDate(end.getDate() - i * 7);
      const start = new Date(end);
      start.setDate(start.getDate() - 6);
      weeks.push({
        label: end.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
        count: live.filter((t) => {
          if (!t.completed_at) return false;
          const d = new Date(t.completed_at);
          return d >= start && d <= end;
        }).length,
      });
    }
    return weeks;
  }, [live]);
  const maxWeek = Math.max(1, ...weekly.map((w) => w.count));

  if (loading) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-8 sm:py-10">
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-paper-dim" />
          ))}
        </div>
        <div className="mt-4 h-72 animate-pulse rounded-2xl bg-paper-dim" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-8 sm:py-10">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blood">
            Visão geral
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-ink">
            Dashboard
          </h1>
        </div>
        <Link
          href="/admin/tasks"
          className="inline-flex items-center gap-2 rounded-xl bg-blood px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blood/20 transition hover:bg-blood-600"
        >
          <KanbanSquare className="h-4 w-4" />
          Ir para o quadro
        </Link>
      </header>

      {!hasTasksModule && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-dashed border-blood/30 bg-blood/[0.03] p-5">
          <AlertTriangle className="h-5 w-5 shrink-0 text-blood" />
          <p className="text-sm text-ink/60">
            As tabelas de tarefas ainda não existem. Rode{" "}
            <code className="rounded bg-white px-1.5 py-0.5 text-xs">
              supabase/migration-tasks.sql
            </code>{" "}
            no Supabase para os números aparecerem.
          </p>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Kpi icon={KanbanSquare} label="Tarefas abertas" value={kpi.open} />
        <Kpi icon={Flame} label="Atrasadas" value={kpi.late} tone="blood" />
        <Kpi icon={CalendarClock} label="Vencem hoje" value={kpi.today} tone="amber" />
        <Kpi
          icon={CheckCircle2}
          label="Concluídas (30d)"
          value={kpi.done30}
          tone="green"
        />
        <Kpi icon={Users} label="Clientes" value={kpi.clients} />
        <Kpi icon={FileText} label="Linhas publicadas" value={kpi.published} />
      </div>

      {/* status + carga */}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Distribuição por status">
          {byStatus.length === 0 ? (
            <Empty />
          ) : (
            <>
              <div className="flex h-3 overflow-hidden rounded-full bg-paper-dim">
                {byStatus.map((s) => (
                  <div
                    key={s.key}
                    title={`${s.label}: ${s.count}`}
                    style={{
                      width: `${(s.count / totalLive) * 100}%`,
                      background: s.color,
                    }}
                  />
                ))}
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {byStatus.map((s) => (
                  <div key={s.key} className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ background: s.color }}
                    />
                    <span className="flex-1 truncate text-sm text-ink/60">
                      {s.label}
                    </span>
                    <span className="text-sm font-bold text-ink">{s.count}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>

        <Card
          title="Carga por pessoa"
          action={
            <Link
              href="/admin/team"
              className="text-xs font-semibold text-blood hover:underline"
            >
              gerenciar
            </Link>
          }
        >
          {workload.rows.length === 0 ? (
            <Empty text="Cadastre o time em Equipe para ver a carga." />
          ) : (
            <div className="space-y-3">
              {workload.rows.map((r) => (
                <div key={r.member.id} className="flex items-center gap-3">
                  <Avatar member={r.member} size={30} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-ink">
                        {r.member.name}
                      </span>
                      <span className="shrink-0 text-xs text-ink/45">
                        {r.open} aberta(s)
                        {r.late > 0 && (
                          <b className="text-blood"> · {r.late} atrasada(s)</b>
                        )}
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-paper-dim">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${(r.open / maxOpen) * 100}%`,
                          background: r.member.color || "#C30D23",
                        }}
                      />
                    </div>
                  </div>
                </div>
              ))}
              {workload.none > 0 && (
                <p className="pt-1 text-xs text-ink/45">
                  {workload.none} tarefa(s) aberta(s) sem responsável.
                </p>
              )}
            </div>
          )}
        </Card>
      </div>

      {/* atrasadas + agenda */}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card
          title="Atrasadas"
          action={
            <Link
              href="/admin/tasks"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blood hover:underline"
            >
              ver todas <ArrowRight className="h-3 w-3" />
            </Link>
          }
        >
          {lateList.length === 0 ? (
            <Empty text="Nada atrasado. Bom trabalho." />
          ) : (
            <div className="space-y-2">
              {lateList.map((t) => (
                <Link
                  key={t.id}
                  href={`/admin/tasks?task=${t.id}`}
                  className="flex items-center gap-3 rounded-xl border border-black/5 p-2.5 transition hover:border-blood/30"
                >
                  <PriorityTag value={t.priority} compact />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">
                      {t.title}
                    </p>
                    <p className="truncate text-[11px] text-ink/40">
                      {t.client?.name || "Sem cliente"} · venceu em{" "}
                      {fmtShort(t.due_date)}
                    </p>
                  </div>
                  <div className="flex -space-x-1.5">
                    {taskMembers(t)
                      .slice(0, 3)
                      .map((m) => (
                        <Avatar key={m.id} member={m} size={22} ring />
                      ))}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card title="Próximos 7 dias">
          <div className="space-y-2">
            {nextDays.map((d) => (
              <div key={d.iso} className="flex items-start gap-3">
                <span
                  className={`w-20 shrink-0 pt-1 text-xs font-bold capitalize ${
                    d.iso === today ? "text-blood" : "text-ink/40"
                  }`}
                >
                  {d.label}
                </span>
                <div className="flex-1 space-y-1">
                  {d.list.length === 0 ? (
                    <p className="py-1 text-xs text-ink/25">—</p>
                  ) : (
                    d.list.slice(0, 3).map((t) => (
                      <Link
                        key={t.id}
                        href={`/admin/tasks?task=${t.id}`}
                        className="flex items-center gap-2 rounded-lg bg-paper-dim/60 px-2.5 py-1.5 transition hover:bg-paper-dim"
                      >
                        <span className="min-w-0 flex-1 truncate text-xs font-semibold text-ink">
                          {t.title}
                        </span>
                        <StatusPill status={statusMap[t.status]} />
                      </Link>
                    ))
                  )}
                  {d.list.length > 3 && (
                    <p className="text-[11px] font-semibold text-ink/35">
                      +{d.list.length - 3} tarefa(s)
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* cliente + tipo + semanal */}
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card title="Tarefas abertas por cliente">
          {byClient.length === 0 ? (
            <Empty />
          ) : (
            <div className="space-y-3">
              {byClient.map((r) => (
                <Link
                  key={r.client.id}
                  href={`/admin/tasks?client=${r.client.id}`}
                  className="block"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm text-ink/70">
                      {r.client.name}
                    </span>
                    <span className="shrink-0 text-sm font-bold text-ink">
                      {r.open}
                    </span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-paper-dim">
                    <div
                      className="h-full rounded-full bg-blood"
                      style={{ width: `${(r.open / maxClient) * 100}%` }}
                    />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card title="Conteúdo por tipo">
          {byType.length === 0 ? (
            <Empty />
          ) : (
            <div className="space-y-3">
              {byType.map((t) => (
                <div key={t.key}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm text-ink/70">{t.label}</span>
                    <span className="text-sm font-bold text-ink">{t.count}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-paper-dim">
                    <div
                      className="h-full rounded-full bg-ink/70"
                      style={{ width: `${(t.count / maxType) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="Concluídas por semana">
          <div className="flex h-40 items-end gap-1.5">
            {weekly.map((w, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
                <span className="text-[10px] font-bold text-ink/40">
                  {w.count || ""}
                </span>
                <div
                  title={`${w.count} concluída(s)`}
                  className="w-full rounded-t-md bg-blood/80 transition hover:bg-blood"
                  style={{
                    height: `${Math.max(3, (w.count / maxWeek) * 100)}%`,
                  }}
                />
                <span className="text-[9px] text-ink/35">{w.label}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

/* ------------------------------ pedaços ------------------------------ */

function Kpi({ icon: Icon, label, value, tone }) {
  const tones = {
    blood: "text-blood",
    amber: "text-amber-600",
    green: "text-green-600",
  };
  return (
    <div className="rounded-2xl border border-black/5 bg-white px-4 py-3.5">
      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-ink/40">
        <Icon className="h-3.5 w-3.5" />
        <span className="truncate">{label}</span>
      </div>
      <p className={`mt-1 text-2xl font-extrabold ${tones[tone] || "text-ink"}`}>
        {value}
      </p>
    </div>
  );
}

function Card({ title, action, children }) {
  return (
    <section className="rounded-2xl border border-black/5 bg-white p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-ink">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Empty({ text = "Sem dados ainda." }) {
  return <p className="py-6 text-center text-xs text-ink/35">{text}</p>;
}
