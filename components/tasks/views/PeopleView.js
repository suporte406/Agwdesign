"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { dueState } from "@/lib/tasks";
import { Avatar, DueChip, PriorityTag, StatusPill } from "../bits";

export default function PeopleView({
  tasks,
  members,
  statusMap,
  onOpen,
  onAssign,
}) {
  const [dragOver, setDragOver] = useState(null);

  const columns = [
    ...members
      .filter((m) => m.active !== false)
      .map((m) => ({
        id: m.id,
        member: m,
        list: tasks.filter((t) =>
          (t.assignees || []).some((a) => a.member_id === m.id)
        ),
      })),
    {
      id: "none",
      member: null,
      list: tasks.filter((t) => (t.assignees || []).length === 0),
    },
  ];

  function drop(e, memberId) {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain");
    setDragOver(null);
    if (id && memberId !== "none") onAssign(id, memberId);
  }

  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-4 sm:-mx-8 sm:px-8">
      <div className="flex gap-4">
        {columns.map((col) => {
          const late = col.list.filter(
            (t) => dueState(t, statusMap) === -1
          ).length;
          const open = col.list.filter((t) => !statusMap[t.status]?.is_done).length;
          return (
            <div
              key={col.id}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(col.id);
              }}
              onDragLeave={() => setDragOver((k) => (k === col.id ? null : k))}
              onDrop={(e) => drop(e, col.id)}
              className={`flex w-[300px] shrink-0 flex-col rounded-2xl border p-3 transition ${
                dragOver === col.id
                  ? "border-blood/40 bg-blood/[0.04]"
                  : "border-black/5 bg-paper-dim/50"
              }`}
            >
              <div className="mb-3 flex items-center gap-2.5 px-1">
                {col.member ? (
                  <Avatar member={col.member} size={32} />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink/10 text-ink/40">
                    <UserPlus className="h-4 w-4" />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-ink">
                    {col.member?.name || "Sem responsável"}
                  </p>
                  <p className="text-[11px] text-ink/40">
                    {open} aberta(s)
                    {late > 0 && (
                      <span className="font-semibold text-blood">
                        {" "}
                        · {late} atrasada(s)
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex-1 space-y-2">
                {col.list.map((t) => (
                  <div
                    key={t.id}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData("text/plain", t.id)}
                    onClick={() => onOpen(t)}
                    className="cursor-pointer rounded-xl border border-black/5 bg-white p-3 shadow-sm transition hover:border-blood/30"
                  >
                    <div className="mb-1 flex items-center gap-1.5">
                      <PriorityTag value={t.priority} compact />
                      <StatusPill status={statusMap[t.status]} />
                    </div>
                    <p
                      className={`text-sm font-semibold leading-snug text-ink ${
                        statusMap[t.status]?.is_done ? "line-through opacity-50" : ""
                      }`}
                    >
                      {t.title}
                    </p>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="truncate text-[11px] text-ink/40">
                        {t.client?.name || "Sem cliente"}
                      </span>
                      <DueChip task={t} statusMap={statusMap} />
                    </div>
                  </div>
                ))}
                {col.list.length === 0 && (
                  <div className="rounded-xl border border-dashed border-black/10 py-8 text-center text-xs text-ink/30">
                    {col.id === "none"
                      ? "Tudo atribuído"
                      : "Arraste uma tarefa para atribuir"}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
