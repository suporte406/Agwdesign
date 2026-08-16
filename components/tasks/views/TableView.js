"use client";

import { useState } from "react";
import { ArrowUpDown } from "lucide-react";
import { taskMembers, fmtShort, PRIORITY_MAP } from "@/lib/tasks";
import { AvatarStack, StatusPill, PriorityTag } from "../bits";

const COLS = [
  { key: "title", label: "Tarefa", w: "w-[34%]" },
  { key: "status", label: "Status" },
  { key: "priority", label: "Prioridade" },
  { key: "client", label: "Cliente" },
  { key: "due_date", label: "Prazo" },
  { key: "assignees", label: "Responsáveis" },
];

export default function TableView({ tasks, statusMap, onOpen }) {
  const [sort, setSort] = useState({ key: "due_date", dir: 1 });

  function value(t, key) {
    switch (key) {
      case "title":
        return t.title?.toLowerCase() || "";
      case "status":
        return statusMap[t.status]?.position ?? 99;
      case "priority":
        return PRIORITY_MAP[t.priority]?.rank ?? 9;
      case "client":
        return t.client?.name?.toLowerCase() || "zzz";
      case "due_date":
        return t.due_date || "9999-99-99";
      case "assignees":
        return taskMembers(t)[0]?.name?.toLowerCase() || "zzz";
      default:
        return "";
    }
  }

  const rows = [...tasks].sort((a, b) => {
    const va = value(a, sort.key);
    const vb = value(b, sort.key);
    if (va < vb) return -1 * sort.dir;
    if (va > vb) return 1 * sort.dir;
    return 0;
  });

  function toggle(key) {
    setSort((s) => ({ key, dir: s.key === key ? -s.dir : 1 }));
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-black/5 bg-white">
      <table className="w-full min-w-[820px] text-left text-sm">
        <thead>
          <tr className="border-b border-black/5 bg-paper-dim/60">
            {COLS.map((c) => (
              <th
                key={c.key}
                onClick={() => toggle(c.key)}
                className={`cursor-pointer select-none px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-ink/45 transition hover:text-blood ${
                  c.w || ""
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  {c.label}
                  <ArrowUpDown className="h-3 w-3 opacity-40" />
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => (
            <tr
              key={t.id}
              onClick={() => onOpen(t)}
              className="cursor-pointer border-b border-black/5 transition last:border-0 hover:bg-paper-dim/50"
            >
              <td className="px-4 py-3">
                <p
                  className={`font-semibold text-ink ${
                    statusMap[t.status]?.is_done ? "line-through opacity-50" : ""
                  }`}
                >
                  {t.title}
                </p>
                {t.line && (
                  <p className="text-[11px] text-ink/40">{t.line.title}</p>
                )}
              </td>
              <td className="px-4 py-3">
                <StatusPill status={statusMap[t.status]} />
              </td>
              <td className="px-4 py-3">
                <PriorityTag value={t.priority} />
              </td>
              <td className="px-4 py-3 text-ink/60">{t.client?.name || "—"}</td>
              <td className="px-4 py-3 text-ink/60">
                {t.due_date ? fmtShort(t.due_date) : "—"}
              </td>
              <td className="px-4 py-3">
                <AvatarStack members={taskMembers(t)} size={24} />
              </td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={COLS.length} className="px-4 py-10 text-center text-ink/35">
                Nenhuma tarefa com esses filtros.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
