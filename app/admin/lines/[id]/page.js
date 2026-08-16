"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  Modal,
  Button,
  Field,
  Input,
  Textarea,
  Select,
  ConfirmDialog,
  useToast,
} from "@/components/ui";
import { ITEM_TYPES, TYPE_LABEL, formatDatePt } from "@/lib/constants";
import { TASK_SELECT, taskMembers } from "@/lib/tasks";
import TaskDrawer from "@/components/tasks/TaskDrawer";
import { StatusPill, AvatarStack } from "@/components/tasks/bits";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  ChevronUp,
  ChevronDown,
  Calendar,
  ExternalLink,
  Lightbulb,
  Eye,
  MousePointerClick,
  GripVertical,
  X,
  KanbanSquare,
} from "lucide-react";

export default function LineEditor() {
  const { id } = useParams();
  const supabase = createClient();
  const toast = useToast();

  const [line, setLine] = useState(null);
  const [items, setItems] = useState([]);
  const [curios, setCurios] = useState([]);
  const [loading, setLoading] = useState(true);

  // módulo de tarefas
  const [tasks, setTasks] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [members, setMembers] = useState([]);
  const [clients, setClients] = useState([]);
  const [openTaskId, setOpenTaskId] = useState(null);

  // modais
  const [itemModal, setItemModal] = useState(false);
  const [curioModal, setCurioModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [editingCurio, setEditingCurio] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(null); // {kind, row}
  const [deleting, setDeleting] = useState(false);

  const emptyItem = {
    title: "",
    description: "",
    type: "post",
    scheduled_at: "",
    ctas: [],
  };
  const [itemForm, setItemForm] = useState(emptyItem);
  const [curioForm, setCurioForm] = useState({ title: "", content: "" });

  async function load() {
    setLoading(true);
    const [{ data: l }, { data: it }, { data: cu }] = await Promise.all([
      supabase.from("editorial_lines").select("*").eq("id", id).single(),
      supabase
        .from("editorial_items")
        .select("*")
        .eq("line_id", id)
        .order("position")
        .order("created_at"),
      supabase
        .from("curiosity_boxes")
        .select("*")
        .eq("line_id", id)
        .order("position")
        .order("created_at"),
    ]);
    setLine(l);
    setItems(it || []);
    setCurios(cu || []);
    setLoading(false);
    loadTasks();
  }

  // Tarefas ligadas a esta linha (criadas automaticamente pelo banco)
  async function loadTasks() {
    const [{ data: tk }, { data: st }, { data: me }, { data: cl }] =
      await Promise.all([
        supabase.from("tasks").select(TASK_SELECT).eq("line_id", id),
        supabase.from("task_statuses").select("*").order("position"),
        supabase.from("members").select("*").order("name"),
        supabase.from("clients").select("id,name,company").order("name"),
      ]);
    setTasks(tk || []);
    setStatuses(st || []);
    setMembers(me || []);
    setClients(cl || []);
  }

  async function createTaskForItem(it) {
    const { error } = await supabase.from("tasks").insert({
      title: it.title,
      description: it.description,
      status: statuses[0]?.key || "pendente",
      due_date: it.scheduled_at,
      client_id: line?.client_id,
      line_id: id,
      item_id: it.id,
      source: "editorial",
      position: it.position || 0,
    });
    if (error) toast("Erro ao criar a tarefa.", "error");
    else toast("Tarefa criada.");
    loadTasks();
  }

  const taskByItem = Object.fromEntries(
    (tasks || []).filter((t) => t.item_id).map((t) => [t.item_id, t])
  );
  const statusMap = Object.fromEntries(statuses.map((s) => [s.key, s]));

  useEffect(() => {
    load();
  }, [id]);

  /* ---------------- line settings ---------------- */
  async function updateLine(patch) {
    setLine((prev) => ({ ...prev, ...patch }));
    await supabase.from("editorial_lines").update(patch).eq("id", id);
  }

  /* ---------------- items ---------------- */
  function openNewItem() {
    setEditingItem(null);
    setItemForm(emptyItem);
    setItemModal(true);
  }
  function openEditItem(it) {
    setEditingItem(it);
    const ctas =
      Array.isArray(it.ctas) && it.ctas.length > 0
        ? it.ctas.map((c) => ({ label: c.label || "", link: c.link || "" }))
        : it.cta_label || it.cta_link
        ? [{ label: it.cta_label || "", link: it.cta_link || "" }]
        : [];
    setItemForm({
      title: it.title,
      description: it.description || "",
      type: it.type,
      scheduled_at: it.scheduled_at || "",
      ctas,
    });
    setItemModal(true);
  }
  async function saveItem(e) {
    e.preventDefault();
    setSaving(true);
    const cleanCtas = (itemForm.ctas || [])
      .map((c) => ({ label: (c.label || "").trim(), link: (c.link || "").trim() }))
      .filter((c) => c.label && c.link);
    const payload = {
      title: itemForm.title,
      description: itemForm.description,
      type: itemForm.type,
      scheduled_at: itemForm.scheduled_at || null,
      ctas: cleanCtas,
      // mantém compatibilidade: primeiro botão também nos campos antigos
      cta_label: cleanCtas[0]?.label || null,
      cta_link: cleanCtas[0]?.link || null,
    };
    if (editingItem) {
      await supabase.from("editorial_items").update(payload).eq("id", editingItem.id);
      toast("Item atualizado.");
    } else {
      await supabase
        .from("editorial_items")
        .insert({ ...payload, line_id: id, position: items.length });
      toast("Item adicionado.");
    }
    setSaving(false);
    setItemModal(false);
    load();
  }

  /* ---------------- ctas do item ---------------- */
  function addCta() {
    setItemForm((f) => ({ ...f, ctas: [...(f.ctas || []), { label: "", link: "" }] }));
  }
  function updateCta(idx, key, value) {
    setItemForm((f) => {
      const ctas = [...(f.ctas || [])];
      ctas[idx] = { ...ctas[idx], [key]: value };
      return { ...f, ctas };
    });
  }
  function removeCta(idx) {
    setItemForm((f) => ({
      ...f,
      ctas: (f.ctas || []).filter((_, i) => i !== idx),
    }));
  }

  /* ---------------- curiosities ---------------- */
  function openNewCurio() {
    setEditingCurio(null);
    setCurioForm({ title: "", content: "" });
    setCurioModal(true);
  }
  function openEditCurio(c) {
    setEditingCurio(c);
    setCurioForm({ title: c.title, content: c.content || "" });
    setCurioModal(true);
  }
  async function saveCurio(e) {
    e.preventDefault();
    setSaving(true);
    if (editingCurio) {
      await supabase
        .from("curiosity_boxes")
        .update(curioForm)
        .eq("id", editingCurio.id);
      toast("Caixinha atualizada.");
    } else {
      await supabase
        .from("curiosity_boxes")
        .insert({ ...curioForm, line_id: id, position: curios.length });
      toast("Caixinha adicionada.");
    }
    setSaving(false);
    setCurioModal(false);
    load();
  }

  /* ---------------- reorder ---------------- */
  async function move(list, setList, table, index, dir) {
    const swap = index + dir;
    if (swap < 0 || swap >= list.length) return;
    const next = [...list];
    [next[index], next[swap]] = [next[swap], next[index]];
    setList(next);
    await Promise.all(
      next.map((row, i) =>
        supabase.from(table).update({ position: i }).eq("id", row.id)
      )
    );
  }

  /* ---------------- delete ---------------- */
  async function doDelete() {
    setDeleting(true);
    const table =
      confirm.kind === "item" ? "editorial_items" : "curiosity_boxes";
    await supabase.from(table).delete().eq("id", confirm.row.id);
    toast("Removido.");
    setDeleting(false);
    setConfirm(null);
    load();
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8 sm:py-10">
        <div className="h-40 animate-pulse rounded-2xl bg-paper-dim" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8 sm:py-10">
      <Link
        href={`/admin/clients/${line.client_id}`}
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-ink/50 transition hover:text-blood"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar ao cliente
      </Link>

      <header className="mb-8 flex items-end justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blood">
            Montando conteúdo
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-ink">
            {line.title}
          </h1>
        </div>
        {line.status === "published" && (
          <a href={`/view/${line.share_token}`} target="_blank" rel="noreferrer">
            <Button variant="outline">
              <Eye className="h-4 w-4" />
              Pré-visualizar
            </Button>
          </a>
        )}
      </header>

      {/* CTA final da linha */}
      <section className="mb-8">
        <div className="rounded-2xl border border-black/5 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink">
              <MousePointerClick className="h-4 w-4 text-blood" />
              CTA no final da linha
            </div>
            <Toggle
              checked={line.end_cta_enabled}
              onChange={(v) => updateLine({ end_cta_enabled: v })}
            />
          </div>
          {line.end_cta_enabled && (
            <div className="grid gap-2 sm:grid-cols-2">
              <Input
                placeholder="Texto do botão (ex.: Fale com a gente)"
                defaultValue={line.end_cta_label || ""}
                onBlur={(e) => updateLine({ end_cta_label: e.target.value })}
              />
              <Input
                placeholder="https://wa.me/55..."
                defaultValue={line.end_cta_link || ""}
                onBlur={(e) => updateLine({ end_cta_link: e.target.value })}
              />
            </div>
          )}
        </div>
      </section>

      {/* ITENS */}
      <section className="mb-10">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-ink">Itens do planejamento</h2>
            <p className="text-xs text-ink/40">
              Cada item vira automaticamente uma tarefa pendente no quadro.
            </p>
          </div>
          <Button onClick={openNewItem}>
            <Plus className="h-4 w-4" />
            Adicionar item
          </Button>
        </div>

        {items.length === 0 ? (
          <EmptyState text="Nenhum item ainda. Adicione reels, posts, carrosséis..." />
        ) : (
          <div className="space-y-3">
            <AnimatePresence>
              {items.map((it, i) => (
                <motion.div
                  key={it.id}
                  layout
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="group flex gap-3 rounded-2xl border border-black/5 bg-white p-4"
                >
                  <div className="flex flex-col items-center gap-1 pt-1">
                    <button
                      onClick={() => move(items, setItems, "editorial_items", i, -1)}
                      disabled={i === 0}
                      className="text-ink/30 hover:text-blood disabled:opacity-20"
                    >
                      <ChevronUp className="h-4 w-4" />
                    </button>
                    <GripVertical className="h-4 w-4 text-ink/20" />
                    <button
                      onClick={() => move(items, setItems, "editorial_items", i, 1)}
                      disabled={i === items.length - 1}
                      className="text-ink/30 hover:text-blood disabled:opacity-20"
                    >
                      <ChevronDown className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-blood/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-blood">
                        {TYPE_LABEL[it.type]}
                      </span>
                      {it.scheduled_at && (
                        <span className="inline-flex items-center gap-1 text-xs text-ink/40">
                          <Calendar className="h-3 w-3" />
                          {formatDatePt(it.scheduled_at)}
                        </span>
                      )}
                    </div>
                    <h4 className="mt-1.5 font-semibold text-ink">{it.title}</h4>
                    {it.description && (
                      <p className="mt-0.5 line-clamp-2 text-sm text-ink/50">
                        {it.description}
                      </p>
                    )}
                    {(() => {
                      const list =
                        Array.isArray(it.ctas) && it.ctas.length > 0
                          ? it.ctas.filter((c) => c && c.label && c.link)
                          : it.cta_label && it.cta_link
                          ? [{ label: it.cta_label, link: it.cta_link }]
                          : [];
                      if (list.length === 0) return null;
                      return (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {list.map((c, k) => (
                            <span
                              key={k}
                              className="inline-flex items-center gap-1 rounded-md bg-blood/10 px-2 py-0.5 text-xs font-medium text-blood"
                            >
                              <ExternalLink className="h-3 w-3" />
                              {c.label}
                            </span>
                          ))}
                        </div>
                      );
                    })()}

                    {/* Tarefa gerada automaticamente para este item */}
                    {(() => {
                      const task = taskByItem[it.id];
                      if (!task)
                        return (
                          <button
                            onClick={() => createTaskForItem(it)}
                            className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-dashed border-black/15 px-2.5 py-1.5 text-[11px] font-semibold text-ink/50 transition hover:border-blood hover:text-blood"
                          >
                            <KanbanSquare className="h-3.5 w-3.5" />
                            Criar tarefa deste item
                          </button>
                        );
                      const mems = taskMembers(task);
                      return (
                        <button
                          onClick={() => setOpenTaskId(task.id)}
                          className="mt-2.5 flex w-full items-center gap-2 rounded-lg border border-black/5 bg-paper-dim/60 px-2.5 py-1.5 text-left transition hover:border-blood/30"
                        >
                          <KanbanSquare className="h-3.5 w-3.5 shrink-0 text-ink/35" />
                          <StatusPill status={statusMap[task.status]} />
                          {mems.length > 0 ? (
                            <AvatarStack members={mems} size={20} max={3} />
                          ) : (
                            <span className="text-[11px] font-medium text-ink/35">
                              sem responsável
                            </span>
                          )}
                          <span className="ml-auto text-[11px] font-semibold text-blood">
                            abrir tarefa
                          </span>
                        </button>
                      );
                    })()}
                  </div>

                  <div className="flex items-start gap-1 opacity-0 transition group-hover:opacity-100">
                    <button
                      onClick={() => openEditItem(it)}
                      className="rounded-lg p-2 text-ink/40 hover:bg-paper-dim hover:text-ink"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setConfirm({ kind: "item", row: it })}
                      className="rounded-lg p-2 text-ink/40 hover:bg-paper-dim hover:text-blood"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </section>

      {/* CURIOSIDADES */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
            <Lightbulb className="h-5 w-5 text-blood" />
            Caixinhas de destaque
          </h2>
          <Button variant="outline" onClick={openNewCurio}>
            <Plus className="h-4 w-4" />
            Adicionar caixinha
          </Button>
        </div>

        {curios.length === 0 ? (
          <EmptyState text="Caixinhas com título + texto para destacar curiosidades, dicas ou avisos." />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {curios.map((c, i) => (
              <div
                key={c.id}
                className="group relative rounded-2xl border border-black/5 bg-white p-4"
              >
                <h4 className="pr-12 font-semibold text-ink">{c.title}</h4>
                {c.content && (
                  <p className="mt-1 text-sm text-ink/50">{c.content}</p>
                )}
                <div className="absolute right-3 top-3 flex gap-1 opacity-0 transition group-hover:opacity-100">
                  <button
                    onClick={() => openEditCurio(c)}
                    className="rounded-lg p-1.5 text-ink/40 hover:bg-paper-dim hover:text-ink"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setConfirm({ kind: "curio", row: c })}
                    className="rounded-lg p-1.5 text-ink/40 hover:bg-paper-dim hover:text-blood"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="mt-3 flex gap-1">
                  <button
                    onClick={() => move(curios, setCurios, "curiosity_boxes", i, -1)}
                    disabled={i === 0}
                    className="text-ink/30 hover:text-blood disabled:opacity-20"
                  >
                    <ChevronUp className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => move(curios, setCurios, "curiosity_boxes", i, 1)}
                    disabled={i === curios.length - 1}
                    className="text-ink/30 hover:text-blood disabled:opacity-20"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Modal Item */}
      <Modal
        open={itemModal}
        onClose={() => setItemModal(false)}
        title={editingItem ? "Editar item" : "Novo item"}
      >
        <form onSubmit={saveItem} className="space-y-4">
          <Field label="Título">
            <Input
              required
              value={itemForm.title}
              onChange={(e) => setItemForm({ ...itemForm, title: e.target.value })}
              placeholder="Ex.: Reels — bastidores do lançamento"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tipo">
              <Select
                value={itemForm.type}
                onChange={(e) => setItemForm({ ...itemForm, type: e.target.value })}
              >
                {ITEM_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Data (opcional)">
              <Input
                type="date"
                value={itemForm.scheduled_at}
                onChange={(e) =>
                  setItemForm({ ...itemForm, scheduled_at: e.target.value })
                }
              />
            </Field>
          </div>
          <Field label="Descrição">
            <Textarea
              rows={4}
              value={itemForm.description}
              onChange={(e) =>
                setItemForm({ ...itemForm, description: e.target.value })
              }
              placeholder="Conceito, roteiro, legenda, referências..."
            />
          </Field>
          <div className="rounded-xl bg-paper-dim p-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink/50">
                Botões CTA (opcional)
              </p>
              <span className="text-[11px] text-ink/40">
                {(itemForm.ctas || []).length} botão(ões)
              </span>
            </div>

            <div className="space-y-2">
              {(itemForm.ctas || []).map((c, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="w-5 shrink-0 text-center text-xs font-bold text-ink/30">
                    {idx + 1}
                  </span>
                  <Input
                    value={c.label}
                    onChange={(e) => updateCta(idx, "label", e.target.value)}
                    placeholder="Texto (ex.: Ver referência)"
                  />
                  <Input
                    value={c.link}
                    onChange={(e) => updateCta(idx, "link", e.target.value)}
                    placeholder="https://..."
                  />
                  <button
                    type="button"
                    onClick={() => removeCta(idx)}
                    className="shrink-0 rounded-lg p-2 text-ink/40 transition hover:bg-white hover:text-blood"
                    aria-label="Remover botão"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}

              {(itemForm.ctas || []).length === 0 && (
                <p className="py-1 text-xs text-ink/40">
                  Nenhum botão. Adicione quantos precisar — eles aparecem no
                  card do post.
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={addCta}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-dashed border-black/15 px-3 py-2 text-sm font-medium text-ink/60 transition hover:border-blood hover:text-blood"
            >
              <Plus className="h-4 w-4" />
              Adicionar botão
            </button>
          </div>
          <div className="flex justify-end gap-3 pt-1">
            <Button variant="ghost" type="button" onClick={() => setItemModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              {editingItem ? "Salvar" : "Adicionar"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Curiosidade */}
      <Modal
        open={curioModal}
        onClose={() => setCurioModal(false)}
        title={editingCurio ? "Editar caixinha" : "Nova caixinha"}
      >
        <form onSubmit={saveCurio} className="space-y-4">
          <Field label="Título">
            <Input
              required
              value={curioForm.title}
              onChange={(e) =>
                setCurioForm({ ...curioForm, title: e.target.value })
              }
              placeholder="Ex.: Você sabia?"
            />
          </Field>
          <Field label="Texto">
            <Textarea
              rows={4}
              value={curioForm.content}
              onChange={(e) =>
                setCurioForm({ ...curioForm, content: e.target.value })
              }
              placeholder="Conteúdo da caixinha..."
            />
          </Field>
          <div className="flex justify-end gap-3 pt-1">
            <Button variant="ghost" type="button" onClick={() => setCurioModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              {editingCurio ? "Salvar" : "Adicionar"}
            </Button>
          </div>
        </form>
      </Modal>

      {openTaskId && (
        <TaskDrawer
          taskId={openTaskId}
          statuses={statuses}
          members={members}
          clients={clients}
          onClose={() => setOpenTaskId(null)}
          onChanged={loadTasks}
        />
      )}

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={doDelete}
        loading={deleting}
        title="Remover"
        message="Tem certeza que deseja remover este item?"
      />
    </div>
  );
}

function EmptyState({ text }) {
  return (
    <div className="rounded-2xl border border-dashed border-black/10 py-12 text-center">
      <p className="px-6 text-sm text-ink/40">{text}</p>
    </div>
  );
}

function Toggle({ checked, onChange }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 rounded-full transition ${
        checked ? "bg-blood" : "bg-ink/15"
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
          checked ? "left-[22px]" : "left-0.5"
        }`}
      />
    </button>
  );
}
