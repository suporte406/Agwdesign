"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Button, Field, Input, Textarea, Select, useToast } from "@/components/ui";
import {
  PRIORITIES,
  TASK_SELECT,
  fmtDateTime,
  normalizeUrl,
  progress,
} from "@/lib/tasks";
import { Drawer, DrawerClose, MemberPicker, StatusPill, Avatar } from "./bits";
import {
  Trash2,
  Plus,
  X,
  ExternalLink,
  Link2,
  MessageSquare,
  CheckSquare,
  Archive,
  ArchiveRestore,
  FileText,
  Send,
  CornerDownRight,
} from "lucide-react";

export default function TaskDrawer({
  taskId,
  statuses,
  members,
  clients,
  userEmail,
  onClose,
  onChanged,
}) {
  const supabase = createClient();
  const toast = useToast();

  const [t, setT] = useState(null);
  const [lines, setLines] = useState([]);
  const [comments, setComments] = useState([]);
  const [comment, setComment] = useState("");
  const [newLink, setNewLink] = useState({ label: "", url: "" });
  const [newCheck, setNewCheck] = useState("");
  const [loading, setLoading] = useState(true);

  const statusMap = Object.fromEntries(statuses.map((s) => [s.key, s]));

  async function load() {
    const { data } = await supabase
      .from("tasks")
      .select(TASK_SELECT)
      .eq("id", taskId)
      .single();
    if (data) {
      data.links = (data.links || []).sort((a, b) => a.position - b.position);
      data.checklist = (data.checklist || []).sort(
        (a, b) => a.position - b.position
      );
      setT(data);
      loadLines(data.client_id);
    }
    const { data: cs } = await supabase
      .from("task_comments")
      .select("*")
      .eq("task_id", taskId)
      .order("created_at");
    setComments(cs || []);
    setLoading(false);
  }

  async function loadLines(clientId) {
    if (!clientId) return setLines([]);
    const { data } = await supabase
      .from("editorial_lines")
      .select("id,title")
      .eq("client_id", clientId)
      .order("created_at", { ascending: false });
    setLines(data || []);
  }

  useEffect(() => {
    setLoading(true);
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskId]);

  /* ------------------------- update de campos ------------------------- */
  async function patch(fields) {
    setT((prev) => ({ ...prev, ...fields }));
    const { error } = await supabase.from("tasks").update(fields).eq("id", taskId);
    if (error) toast("Erro ao salvar.", "error");
    else onChanged?.();
  }

  /* --------------------------- responsáveis --------------------------- */
  const assignedIds = (t?.assignees || []).map((a) => a.member_id);

  async function toggleMember(memberId) {
    const on = assignedIds.includes(memberId);
    if (on) {
      setT((p) => ({
        ...p,
        assignees: p.assignees.filter((a) => a.member_id !== memberId),
      }));
      await supabase
        .from("task_assignees")
        .delete()
        .eq("task_id", taskId)
        .eq("member_id", memberId);
    } else {
      const member = members.find((m) => m.id === memberId);
      setT((p) => ({
        ...p,
        assignees: [...(p.assignees || []), { member_id: memberId, member }],
      }));
      await supabase
        .from("task_assignees")
        .insert({ task_id: taskId, member_id: memberId });
    }
    onChanged?.();
  }

  /* ------------------------------ links ------------------------------- */
  async function addLink(e) {
    e.preventDefault();
    const url = normalizeUrl(newLink.url);
    if (!url) return;
    const { data } = await supabase
      .from("task_links")
      .insert({
        task_id: taskId,
        label: newLink.label.trim() || "Link",
        url,
        position: (t.links || []).length,
      })
      .select()
      .single();
    if (data) setT((p) => ({ ...p, links: [...(p.links || []), data] }));
    setNewLink({ label: "", url: "" });
    onChanged?.();
  }

  async function removeLink(id) {
    setT((p) => ({ ...p, links: p.links.filter((l) => l.id !== id) }));
    await supabase.from("task_links").delete().eq("id", id);
    onChanged?.();
  }

  /* ---------------------------- checklist ----------------------------- */
  async function addCheck(e) {
    e.preventDefault();
    const title = newCheck.trim();
    if (!title) return;
    const { data } = await supabase
      .from("task_checklist_items")
      .insert({ task_id: taskId, title, position: (t.checklist || []).length })
      .select()
      .single();
    if (data) setT((p) => ({ ...p, checklist: [...(p.checklist || []), data] }));
    setNewCheck("");
    onChanged?.();
  }

  async function toggleCheck(row) {
    setT((p) => ({
      ...p,
      checklist: p.checklist.map((c) =>
        c.id === row.id ? { ...c, done: !c.done } : c
      ),
    }));
    await supabase
      .from("task_checklist_items")
      .update({ done: !row.done })
      .eq("id", row.id);
    onChanged?.();
  }

  async function removeCheck(id) {
    setT((p) => ({ ...p, checklist: p.checklist.filter((c) => c.id !== id) }));
    await supabase.from("task_checklist_items").delete().eq("id", id);
    onChanged?.();
  }

  /* ---------------------------- comentários --------------------------- */
  async function addComment(e) {
    e.preventDefault();
    const content = comment.trim();
    if (!content) return;
    const { data } = await supabase
      .from("task_comments")
      .insert({ task_id: taskId, content, author: userEmail || "Equipe" })
      .select()
      .single();
    if (data) setComments((c) => [...c, data]);
    setComment("");
    onChanged?.();
  }

  /* ------------------------- arquivar / excluir ----------------------- */
  async function toggleArchive() {
    await patch({ archived: !t.archived });
    toast(t.archived ? "Tarefa reativada." : "Tarefa arquivada.");
  }

  async function destroy() {
    if (
      !window.confirm(
        t?.item_id
          ? "Excluir esta tarefa? O item da linha editorial NÃO será apagado, mas a tarefa dele some do quadro."
          : "Excluir esta tarefa? Essa ação não pode ser desfeita."
      )
    )
      return;
    await supabase.from("tasks").delete().eq("id", taskId);
    toast("Tarefa excluída.");
    onChanged?.();
    onClose();
  }

  const p = t ? progress(t) : null;

  return (
    <Drawer open onClose={onClose}>
      {loading || !t ? (
        <div className="p-6">
          <div className="h-8 w-2/3 animate-pulse rounded-lg bg-paper-dim" />
          <div className="mt-4 h-40 animate-pulse rounded-xl bg-paper-dim" />
        </div>
      ) : (
        <>
          {/* topo */}
          <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-black/5 bg-white/95 px-6 py-4 backdrop-blur">
            <div className="flex items-center gap-2">
              <StatusPill status={statusMap[t.status]} />
              {t.source === "editorial" && (
                <span className="inline-flex items-center gap-1 rounded-md bg-blood/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-blood">
                  <FileText className="h-3 w-3" />
                  Linha editorial
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={toggleArchive}
                title={t.archived ? "Reativar" : "Arquivar"}
                className="rounded-lg p-1.5 text-ink/40 transition hover:bg-paper-dim hover:text-ink"
              >
                {t.archived ? (
                  <ArchiveRestore className="h-4.5 w-4.5" />
                ) : (
                  <Archive className="h-4.5 w-4.5" />
                )}
              </button>
              <button
                onClick={destroy}
                title="Excluir"
                className="rounded-lg p-1.5 text-ink/40 transition hover:bg-paper-dim hover:text-blood"
              >
                <Trash2 className="h-4.5 w-4.5" />
              </button>
              <DrawerClose onClose={onClose} />
            </div>
          </div>

          <div className="space-y-6 p-6">
            {/* título */}
            <textarea
              rows={1}
              defaultValue={t.title}
              ref={(el) => {
                if (el) {
                  el.style.height = "auto";
                  el.style.height = el.scrollHeight + "px";
                }
              }}
              onInput={(e) => {
                e.target.style.height = "auto";
                e.target.style.height = e.target.scrollHeight + "px";
              }}
              onBlur={(e) => {
                const v = e.target.value.trim();
                if (v && v !== t.title) patch({ title: v });
              }}
              className="w-full resize-none overflow-hidden rounded-lg border border-transparent bg-transparent text-2xl font-extrabold leading-tight tracking-tight text-ink outline-none transition focus:border-black/10 focus:bg-paper-dim/60"
            />

            {/* grade de propriedades */}
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Status">
                <Select
                  value={t.status}
                  onChange={(e) => patch({ status: e.target.value })}
                >
                  {statuses.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Prioridade">
                <Select
                  value={t.priority}
                  onChange={(e) => patch({ priority: e.target.value })}
                >
                  {PRIORITIES.map((pr) => (
                    <option key={pr.value} value={pr.value}>
                      {pr.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Início">
                <Input
                  type="date"
                  value={t.start_date || ""}
                  onChange={(e) => patch({ start_date: e.target.value || null })}
                />
              </Field>
              <Field label="Prazo">
                <Input
                  type="date"
                  value={t.due_date || ""}
                  onChange={(e) => patch({ due_date: e.target.value || null })}
                />
              </Field>
              <Field label="Cliente">
                <Select
                  value={t.client_id || ""}
                  onChange={(e) => {
                    const v = e.target.value || null;
                    patch({ client_id: v, line_id: null });
                    loadLines(v);
                  }}
                  disabled={t.source === "editorial"}
                >
                  <option value="">— sem cliente —</option>
                  {clients
                    .filter((c) => c.active !== false || c.id === t.client_id)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                        {c.company ? ` · ${c.company}` : ""}
                      </option>
                    ))}
                </Select>
              </Field>
              <Field label="Linha editorial">
                <Select
                  value={t.line_id || ""}
                  onChange={(e) => patch({ line_id: e.target.value || null })}
                  disabled={t.source === "editorial" || !t.client_id}
                >
                  <option value="">— nenhuma —</option>
                  {lines.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            {t.source === "editorial" && t.line_id && (
              <Link
                href={`/admin/lines/${t.line_id}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blood hover:underline"
              >
                <CornerDownRight className="h-3.5 w-3.5" />
                Abrir o item na linha editorial
              </Link>
            )}

            {/* responsáveis */}
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink/50">
                Responsáveis
              </p>
              <MemberPicker
                members={members}
                selected={assignedIds}
                onToggle={toggleMember}
              />
            </div>

            {/* descrição */}
            <Field label="Descrição">
              <Textarea
                rows={5}
                defaultValue={t.description || ""}
                onBlur={(e) => {
                  if ((e.target.value || "") !== (t.description || ""))
                    patch({ description: e.target.value });
                }}
                placeholder="Briefing, roteiro, observações..."
              />
            </Field>

            {/* tags */}
            <Field label="Tags" hint="Separe por vírgula. Ex.: gravação, urgente">
              <Input
                defaultValue={(t.tags || []).join(", ")}
                onBlur={(e) => {
                  const tags = e.target.value
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean);
                  patch({ tags });
                }}
              />
            </Field>

            {/* links */}
            <section className="rounded-xl border border-black/5 bg-paper-dim/60 p-4">
              <p className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink/50">
                <Link2 className="h-3.5 w-3.5" />
                Links ({(t.links || []).length})
              </p>
              <div className="space-y-1.5">
                {(t.links || []).map((l) => (
                  <div
                    key={l.id}
                    className="flex items-center gap-2 rounded-lg bg-white px-3 py-2"
                  >
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-blood" />
                    <a
                      href={l.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 truncate text-sm font-medium text-ink hover:text-blood hover:underline"
                    >
                      {l.label}
                      <span className="ml-2 text-xs font-normal text-ink/35">
                        {l.url}
                      </span>
                    </a>
                    <button
                      onClick={() => removeLink(l.id)}
                      className="shrink-0 rounded p-1 text-ink/30 hover:text-blood"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                {(t.links || []).length === 0 && (
                  <p className="text-xs text-ink/40">
                    Nenhum link. Cole aqui referências, drive, briefing, artes...
                  </p>
                )}
              </div>
              <form onSubmit={addLink} className="mt-3 flex flex-col gap-2 sm:flex-row">
                <Input
                  value={newLink.label}
                  onChange={(e) =>
                    setNewLink({ ...newLink, label: e.target.value })
                  }
                  placeholder="Nome (ex.: Referência)"
                  className="sm:max-w-[40%]"
                />
                <Input
                  value={newLink.url}
                  onChange={(e) => setNewLink({ ...newLink, url: e.target.value })}
                  placeholder="https://..."
                />
                <Button type="submit" variant="outline" className="shrink-0">
                  <Plus className="h-4 w-4" />
                </Button>
              </form>
            </section>

            {/* checklist */}
            <section className="rounded-xl border border-black/5 bg-paper-dim/60 p-4">
              <div className="mb-3 flex items-center justify-between">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink/50">
                  <CheckSquare className="h-3.5 w-3.5" />
                  Checklist
                </p>
                {p && (
                  <span className="text-xs font-semibold text-ink/40">
                    {p.done}/{p.total}
                  </span>
                )}
              </div>
              {p && (
                <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-black/5">
                  <div
                    className="h-full rounded-full bg-blood transition-all"
                    style={{ width: `${p.pct}%` }}
                  />
                </div>
              )}
              <div className="space-y-1">
                {(t.checklist || []).map((c) => (
                  <div key={c.id} className="group flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={c.done}
                      onChange={() => toggleCheck(c)}
                      className="h-4 w-4 shrink-0 accent-[#C30D23]"
                    />
                    <span
                      className={`flex-1 text-sm ${
                        c.done ? "text-ink/35 line-through" : "text-ink/80"
                      }`}
                    >
                      {c.title}
                    </span>
                    <button
                      onClick={() => removeCheck(c.id)}
                      className="rounded p-1 text-ink/25 opacity-0 transition hover:text-blood group-hover:opacity-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <form onSubmit={addCheck} className="mt-2 flex gap-2">
                <Input
                  value={newCheck}
                  onChange={(e) => setNewCheck(e.target.value)}
                  placeholder="Nova subtarefa..."
                />
                <Button type="submit" variant="outline" className="shrink-0">
                  <Plus className="h-4 w-4" />
                </Button>
              </form>
            </section>

            {/* comentários */}
            <section>
              <p className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink/50">
                <MessageSquare className="h-3.5 w-3.5" />
                Comentários ({comments.length})
              </p>
              <div className="space-y-3">
                {comments.map((c) => (
                  <div key={c.id} className="rounded-xl bg-paper-dim/60 px-4 py-3">
                    <div className="mb-1 flex items-center justify-between">
                      <span className="text-xs font-semibold text-ink/70">
                        {c.author || "Equipe"}
                      </span>
                      <span className="text-[11px] text-ink/35">
                        {fmtDateTime(c.created_at)}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap text-sm text-ink/75">
                      {c.content}
                    </p>
                  </div>
                ))}
                {comments.length === 0 && (
                  <p className="text-xs text-ink/40">Nenhum comentário ainda.</p>
                )}
              </div>
              <form onSubmit={addComment} className="mt-3 flex gap-2">
                <Input
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Escrever comentário..."
                />
                <Button type="submit" className="shrink-0">
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </section>

            <p className="border-t border-black/5 pt-4 text-[11px] text-ink/35">
              Criada em {fmtDateTime(t.created_at)}
              {t.completed_at ? ` · concluída em ${fmtDateTime(t.completed_at)}` : ""}
            </p>
          </div>
        </>
      )}
    </Drawer>
  );
}
