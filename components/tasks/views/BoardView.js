"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import TaskCard from "../TaskCard";

export default function BoardView({
  tasks,
  statuses,
  statusMap,
  onOpen,
  onMoveStatus,
  onNewTask,
}) {
  const [dragOver, setDragOver] = useState(null);
  const [dragging, setDragging] = useState(null);

  function handleDragStart(e, task) {
    setDragging(task.id);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", task.id);
  }

  function handleDrop(e, statusKey) {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain") || dragging;
    setDragOver(null);
    setDragging(null);
    if (id) onMoveStatus(id, statusKey);
  }

  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-4 sm:-mx-8 sm:px-8">
      <div className="flex min-h-[60vh] gap-4">
        {statuses.map((s) => {
          const list = tasks.filter((t) => t.status === s.key);
          const over = dragOver === s.key;
          return (
            <div
              key={s.key}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(s.key);
              }}
              onDragLeave={() => setDragOver((k) => (k === s.key ? null : k))}
              onDrop={(e) => handleDrop(e, s.key)}
              className={`flex w-[300px] shrink-0 flex-col rounded-2xl border p-3 transition ${
                over
                  ? "border-blood/40 bg-blood/[0.04]"
                  : "border-black/5 bg-paper-dim/50"
              }`}
            >
              <div className="mb-3 flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: s.color }}
                  />
                  <span className="text-sm font-bold text-ink">{s.label}</span>
                  <span className="rounded-md bg-white px-1.5 py-0.5 text-[11px] font-bold text-ink/40">
                    {list.length}
                  </span>
                </div>
                <button
                  onClick={() => onNewTask(s.key)}
                  className="rounded-lg p-1 text-ink/30 transition hover:bg-white hover:text-blood"
                  title="Nova tarefa neste status"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 space-y-2.5">
                {list.map((t) => (
                  <TaskCard
                    key={t.id}
                    task={t}
                    statusMap={statusMap}
                    onOpen={onOpen}
                    onDragStart={handleDragStart}
                    onDragEnd={() => setDragging(null)}
                  />
                ))}
                {list.length === 0 && (
                  <div className="rounded-xl border border-dashed border-black/10 py-8 text-center text-xs text-ink/30">
                    Arraste tarefas para cá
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
