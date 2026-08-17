"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, Plus } from "lucide-react";
import { taskMembers } from "@/lib/tasks";
import { AvatarStack, DueChip, MetaCounters, PriorityTag, SourceChip } from "../bits";

export default function ListView({
  tasks,
  statuses,
  statusMap,
  clients,
  onOpen,
  onMoveStatus,
  onNewTask,
  groupBy = "status",
}) {
  const [collapsed, setCollapsed] = useState({});
  // usa o mapa completo: as colunas visíveis podem estar filtradas
  const all = Object.values(statusMap).sort((a, b) => a.position - b.position);
  const doneKey = all.find((s) => s.is_done)?.key;
  const openKey = all.find((s) => !s.is_done)?.key || all[0]?.key;

  let groups = [];
  if (groupBy === "client") {
    const map = new Map();
    tasks.forEach((t) => {
      const k = t.client_id || "none";
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(t);
    });
    groups = [...map.entries()].map(([k, list]) => ({
      key: k,
      label:
        k === "none"
          ? "Sem cliente"
          : clients.find((c) => c.id === k)?.name || "Cliente",
      color: "#0A0A0A",
      list,
    }));
  } else {
    groups = statuses.map((s) => ({
      key: s.key,
      label: s.label,
      color: s.color,
      list: tasks.filter((t) => t.status === s.key),
      statusKey: s.key,
    }));
  }

  return (
    <div className="space-y-5">
      {groups.map((g) => {
        const open = !collapsed[g.key];
        return (
          <section key={g.key}>
            <div className="mb-2 flex items-center gap-2">
              <button
                onClick={() =>
                  setCollapsed((c) => ({ ...c, [g.key]: !c[g.key] }))
                }
                className="flex items-center gap-2 text-ink/60 transition hover:text-ink"
              >
                {open ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: g.color }}
                />
                <span className="text-sm font-bold text-ink">{g.label}</span>
                <span className="rounded-md bg-paper-dim px-1.5 py-0.5 text-[11px] font-bold text-ink/40">
                  {g.list.length}
                </span>
              </button>
              {g.statusKey && (
                <button
                  onClick={() => onNewTask(g.statusKey)}
                  className="rounded-lg p-1 text-ink/30 transition hover:bg-paper-dim hover:text-blood"
                >
                  <Plus className="h-4 w-4" />
                </button>
              )}
            </div>

            {open && (
              <div className="overflow-hidden rounded-2xl border border-black/5 bg-white">
                {g.list.length === 0 && (
                  <p className="px-4 py-6 text-center text-xs text-ink/30">
                    Nada por aqui.
                  </p>
                )}
                {g.list.map((t, i) => {
                  const done = statusMap[t.status]?.is_done;
                  return (
                    <div
                      key={t.id}
                      onClick={() => onOpen(t)}
                      className={`flex cursor-pointer items-center gap-3 px-4 py-3 transition hover:bg-paper-dim/60 ${
                        i > 0 ? "border-t border-black/5" : ""
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={!!done}
                        onClick={(e) => e.stopPropagation()}
                        onChange={() =>
                          onMoveStatus(
                            t.id,
                            done ? openKey || t.status : doneKey || t.status
                          )
                        }
                        className="h-4 w-4 shrink-0 accent-[#C30D23]"
                      />
                      <PriorityTag value={t.priority} compact />
                      <div className="min-w-0 flex-1">
                        <p
                          className={`truncate text-sm font-semibold text-ink ${
                            done ? "line-through opacity-50" : ""
                          }`}
                        >
                          {t.title}
                        </p>
                        <p className="truncate text-[11px] text-ink/40">
                          {t.client?.name || "Sem cliente"}
                          {t.line ? ` · ${t.line.title}` : ""}
                        </p>
                      </div>
                      <div className="hidden items-center gap-2 sm:flex">
                        <SourceChip task={t} />
                        <MetaCounters task={t} />
                        <DueChip task={t} statusMap={statusMap} />
                      </div>
                      <AvatarStack members={taskMembers(t)} size={24} />
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
