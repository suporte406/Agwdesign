"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { toISO, todayISO, taskMembers } from "@/lib/tasks";
import { AvatarStack, PriorityTag } from "../bits";

const WEEK = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export default function CalendarView({
  tasks,
  statusMap,
  onOpen,
  onSetDue,
  onNewTask,
}) {
  const now = new Date();
  const [cursor, setCursor] = useState(
    new Date(now.getFullYear(), now.getMonth(), 1)
  );
  const [dragOver, setDragOver] = useState(null);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const first = new Date(year, month, 1);
  const startPad = first.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startPad; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);

  const byDay = {};
  tasks.forEach((t) => {
    if (!t.due_date) return;
    (byDay[t.due_date] = byDay[t.due_date] || []).push(t);
  });
  const unscheduled = tasks.filter((t) => !t.due_date);
  const today = todayISO();

  function drop(e, iso) {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain");
    setDragOver(null);
    if (id) onSetDue(id, iso);
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr,260px]">
      <div className="rounded-2xl border border-black/5 bg-white p-4">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold capitalize text-ink">
            {cursor.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}
          </h3>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCursor(new Date(year, month - 1, 1))}
              className="rounded-lg p-2 text-ink/40 transition hover:bg-paper-dim hover:text-blood"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => setCursor(new Date(now.getFullYear(), now.getMonth(), 1))}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-ink/50 transition hover:bg-paper-dim hover:text-ink"
            >
              Hoje
            </button>
            <button
              onClick={() => setCursor(new Date(year, month + 1, 1))}
              className="rounded-lg p-2 text-ink/40 transition hover:bg-paper-dim hover:text-blood"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
        <div className="min-w-[680px]">
        <div className="mb-1 grid grid-cols-7 gap-1">
          {WEEK.map((w) => (
            <div
              key={w}
              className="py-1 text-center text-[11px] font-bold uppercase tracking-wider text-ink/35"
            >
              {w}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {cells.map((d, i) => {
            if (!d) return <div key={i} className="min-h-[104px] rounded-lg" />;
            const iso = toISO(d);
            const list = byDay[iso] || [];
            const isToday = iso === today;
            return (
              <div
                key={i}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(iso);
                }}
                onDragLeave={() => setDragOver((k) => (k === iso ? null : k))}
                onDrop={(e) => drop(e, iso)}
                className={`group min-h-[104px] rounded-lg border p-1.5 transition ${
                  dragOver === iso
                    ? "border-blood/40 bg-blood/[0.04]"
                    : isToday
                    ? "border-blood/25 bg-blood/[0.02]"
                    : "border-black/5"
                }`}
              >
                <div className="mb-1 flex items-center justify-between px-0.5">
                  <span
                    className={`text-xs font-bold ${
                      isToday ? "text-blood" : "text-ink/40"
                    }`}
                  >
                    {d.getDate()}
                  </span>
                  <button
                    onClick={() => onNewTask(null, iso)}
                    className="text-ink/20 opacity-0 transition hover:text-blood group-hover:opacity-100"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="space-y-1">
                  {list.slice(0, 3).map((t) => (
                    <div
                      key={t.id}
                      draggable
                      onDragStart={(e) =>
                        e.dataTransfer.setData("text/plain", t.id)
                      }
                      onClick={() => onOpen(t)}
                      className="cursor-pointer rounded-md border-l-2 bg-paper-dim/70 px-1.5 py-1 transition hover:bg-paper-dim"
                      style={{
                        borderColor: statusMap[t.status]?.color || "#C30D23",
                      }}
                    >
                      <p
                        className={`truncate text-[11px] font-semibold leading-tight text-ink ${
                          statusMap[t.status]?.is_done
                            ? "line-through opacity-50"
                            : ""
                        }`}
                      >
                        {t.title}
                      </p>
                      <div className="mt-0.5 flex items-center justify-between">
                        <PriorityTag value={t.priority} compact />
                        <AvatarStack members={taskMembers(t)} size={14} max={2} />
                      </div>
                    </div>
                  ))}
                  {list.length > 3 && (
                    <p className="px-1 text-[10px] font-semibold text-ink/35">
                      +{list.length - 3} tarefa(s)
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        </div>
        </div>
      </div>

      {/* sem prazo */}
      <div className="rounded-2xl border border-black/5 bg-white p-4">
        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-ink/45">
          Sem prazo ({unscheduled.length})
        </p>
        <div className="space-y-2">
          {unscheduled.map((t) => (
            <div
              key={t.id}
              draggable
              onDragStart={(e) => e.dataTransfer.setData("text/plain", t.id)}
              onClick={() => onOpen(t)}
              className="cursor-pointer rounded-lg border border-black/5 bg-paper-dim/50 p-2 transition hover:border-blood/30"
            >
              <p className="truncate text-xs font-semibold text-ink">{t.title}</p>
              <p className="truncate text-[10px] text-ink/40">
                {t.client?.name || "Sem cliente"}
              </p>
            </div>
          ))}
          {unscheduled.length === 0 && (
            <p className="text-xs text-ink/35">
              Tudo com prazo definido. Arraste um card daqui para um dia do
              calendário para agendar.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
