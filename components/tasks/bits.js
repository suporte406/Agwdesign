"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, CalendarDays, Link2, MessageSquare, CheckSquare } from "lucide-react";
import {
  initials,
  PRIORITY_MAP,
  dueState,
  dueLabel,
  progress,
} from "@/lib/tasks";

/* ---------------------------- Avatar ---------------------------- */
export function Avatar({ member, size = 26, ring = false }) {
  if (!member) return null;
  return (
    <span
      title={member.name + (member.role ? ` — ${member.role}` : "")}
      style={{
        width: size,
        height: size,
        background: member.color || "#0A0A0A",
        fontSize: Math.max(9, Math.round(size * 0.38)),
      }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold uppercase leading-none text-white ${
        ring ? "ring-2 ring-white" : ""
      }`}
    >
      {initials(member.name)}
    </span>
  );
}

export function AvatarStack({ members = [], size = 26, max = 4 }) {
  if (members.length === 0) return null;
  const shown = members.slice(0, max);
  const rest = members.length - shown.length;
  return (
    <div className="flex items-center -space-x-1.5">
      {shown.map((m) => (
        <Avatar key={m.id} member={m} size={size} ring />
      ))}
      {rest > 0 && (
        <span
          style={{ width: size, height: size, fontSize: size * 0.36 }}
          className="inline-flex items-center justify-center rounded-full bg-ink/10 font-bold text-ink/60 ring-2 ring-white"
        >
          +{rest}
        </span>
      )}
    </div>
  );
}

/* ---------------------------- Pills ---------------------------- */
export function StatusPill({ status, className = "" }) {
  if (!status) return null;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${className}`}
      style={{ background: `${status.color}18`, color: status.color }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ background: status.color }}
      />
      {status.label}
    </span>
  );
}

export function PriorityTag({ value, compact = false }) {
  const p = PRIORITY_MAP[value];
  if (!p) return null;
  if (compact)
    return (
      <span
        title={`Prioridade: ${p.label}`}
        className="h-2 w-2 shrink-0 rounded-full"
        style={{ background: p.color }}
      />
    );
  return (
    <span
      className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold"
      style={{ background: `${p.color}15`, color: p.color }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: p.color }} />
      {p.label}
    </span>
  );
}

export function DueChip({ task, statusMap }) {
  if (!task.due_date) return null;
  const state = dueState(task, statusMap);
  const tone =
    state === -1
      ? "bg-blood/10 text-blood"
      : state === 0
      ? "bg-amber-500/15 text-amber-700"
      : "bg-ink/5 text-ink/50";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${tone}`}
    >
      <CalendarDays className="h-3 w-3" />
      {dueLabel(task, statusMap)}
    </span>
  );
}

export function SourceChip({ task }) {
  if (task.source !== "editorial") return null;
  return (
    <span className="inline-flex items-center rounded-md bg-blood/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-blood">
      Linha editorial
    </span>
  );
}

/* Contadores (links, comentários, checklist) */
export function MetaCounters({ task }) {
  const p = progress(task);
  const links = (task.links || []).length;
  const comments = (task.comments || []).length;
  if (!p && !links && !comments) return null;
  return (
    <div className="flex items-center gap-2.5 text-[11px] font-medium text-ink/40">
      {p && (
        <span className="inline-flex items-center gap-1">
          <CheckSquare className="h-3 w-3" />
          {p.done}/{p.total}
        </span>
      )}
      {links > 0 && (
        <span className="inline-flex items-center gap-1">
          <Link2 className="h-3 w-3" />
          {links}
        </span>
      )}
      {comments > 0 && (
        <span className="inline-flex items-center gap-1">
          <MessageSquare className="h-3 w-3" />
          {comments}
        </span>
      )}
    </div>
  );
}

/* ---------------------------- Drawer lateral ---------------------------- */
export function Drawer({ open, onClose, children, width = "max-w-2xl" }) {
  // trava a rolagem do fundo e fecha no ESC
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && onClose?.();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-ink/50 backdrop-blur-sm"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            className={`relative z-10 flex h-full w-full ${width} flex-col overflow-y-auto border-l border-black/5 bg-white shadow-2xl`}
          >
            {children}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

export function DrawerClose({ onClose }) {
  return (
    <button
      onClick={onClose}
      className="rounded-lg p-1.5 text-ink/40 transition hover:bg-paper-dim hover:text-blood"
      aria-label="Fechar"
    >
      <X className="h-5 w-5" />
    </button>
  );
}

/* Seletor de pessoas em formato de chips */
export function MemberPicker({ members, selected, onToggle }) {
  const actives = members.filter((m) => m.active !== false);
  if (actives.length === 0)
    return (
      <p className="text-xs text-ink/40">
        Nenhuma pessoa cadastrada ainda — cadastre em <b>Equipe</b>.
      </p>
    );
  return (
    <div className="flex flex-wrap gap-1.5">
      {actives.map((m) => {
        const on = selected.includes(m.id);
        return (
          <button
            key={m.id}
            type="button"
            onClick={() => onToggle(m.id)}
            className={`inline-flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-2.5 text-xs font-medium transition ${
              on
                ? "border-transparent bg-ink text-white"
                : "border-black/10 text-ink/60 hover:border-ink/30"
            }`}
          >
            <Avatar member={m} size={20} />
            {m.name}
          </button>
        );
      })}
    </div>
  );
}
