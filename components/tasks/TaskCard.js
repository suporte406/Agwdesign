"use client";

import { motion } from "framer-motion";
import { taskMembers } from "@/lib/tasks";
import {
  AvatarStack,
  DueChip,
  MetaCounters,
  PriorityTag,
  SourceChip,
} from "./bits";

export default function TaskCard({ task, statusMap, onOpen, onDragStart, onDragEnd }) {
  const members = taskMembers(task);
  const done = statusMap?.[task.status]?.is_done;

  return (
    <motion.div
      layout
      draggable
      onDragStart={(e) => onDragStart?.(e, task)}
      onDragEnd={onDragEnd}
      onClick={() => onOpen(task)}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="group cursor-pointer rounded-xl border border-black/5 bg-white p-3 shadow-sm transition hover:border-blood/30 hover:shadow-md active:cursor-grabbing"
    >
      <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
        <PriorityTag value={task.priority} />
        <SourceChip task={task} />
        {task.archived && (
          <span className="rounded-md bg-ink/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-ink/50">
            Arquivada
          </span>
        )}
      </div>

      <p
        className={`text-sm font-semibold leading-snug text-ink ${
          done ? "line-through opacity-50" : ""
        }`}
      >
        {task.title}
      </p>

      {(task.client || task.line) && (
        <p className="mt-1 truncate text-[11px] text-ink/40">
          {task.client?.name || "Sem cliente"}
          {task.line ? ` · ${task.line.title}` : ""}
        </p>
      )}

      {(task.tags || []).length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {task.tags.map((t) => (
            <span
              key={t}
              className="rounded bg-paper-dim px-1.5 py-0.5 text-[10px] font-medium text-ink/50"
            >
              #{t}
            </span>
          ))}
        </div>
      )}

      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <DueChip task={task} statusMap={statusMap} />
          <MetaCounters task={task} />
        </div>
        <AvatarStack members={members} size={24} />
      </div>
    </motion.div>
  );
}
