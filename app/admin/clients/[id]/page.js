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
  ConfirmDialog,
  useToast,
} from "@/components/ui";
import { motion } from "framer-motion";
import {
  Plus,
  ArrowLeft,
  Pencil,
  Trash2,
  Link2,
  Eye,
  FileText,
  Copy,
  Check,
  Settings2,
  KanbanSquare,
} from "lucide-react";

export default function ClientDetail() {
  const { id } = useParams();
  const supabase = createClient();
  const toast = useToast();

  const [client, setClient] = useState(null);
  const [lines, setLines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [origin, setOrigin] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ title: "", subtitle: "" });
  const [saving, setSaving] = useState(false);

  const [confirm, setConfirm] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  async function load() {
    setLoading(true);
    const [{ data: c }, { data: l }] = await Promise.all([
      supabase.from("clients").select("*").eq("id", id).single(),
      supabase
        .from("editorial_lines")
        .select("*")
        .eq("client_id", id)
        .order("created_at", { ascending: false }),
    ]);
    setClient(c);
    setLines(l || []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, [id]);

  function openNew() {
    setEditing(null);
    setForm({ title: "", subtitle: "" });
    setModalOpen(true);
  }
  function openEdit(line) {
    setEditing(line);
    setForm({ title: line.title, subtitle: line.subtitle || "" });
    setModalOpen(true);
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    if (editing) {
      const { error } = await supabase
        .from("editorial_lines")
        .update(form)
        .eq("id", editing.id);
      error ? toast("Erro ao salvar.", "error") : toast("Linha atualizada.");
    } else {
      const { error } = await supabase
        .from("editorial_lines")
        .insert({ ...form, client_id: id });
      error ? toast("Erro ao criar.", "error") : toast("Linha criada.");
    }
    setSaving(false);
    setModalOpen(false);
    load();
  }

  async function toggleStatus(line) {
    const next = line.status === "published" ? "draft" : "published";
    await supabase
      .from("editorial_lines")
      .update({ status: next })
      .eq("id", line.id);
    toast(next === "published" ? "Publicado!" : "Voltou a rascunho.");
    load();
  }

  async function doDelete() {
    setDeleting(true);
    await supabase.from("editorial_lines").delete().eq("id", confirm.id);
    toast("Linha excluída.");
    setDeleting(false);
    setConfirm(null);
    load();
  }

  function copyLink(line) {
    const url = `${origin}/view/${line.share_token}`;
    navigator.clipboard.writeText(url);
    setCopiedId(line.id);
    toast("Link copiado!");
    setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-10">
      <Link
        href="/admin"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-ink/50 transition hover:text-blood"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar aos clientes
      </Link>

      {loading ? (
        <div className="h-32 animate-pulse rounded-2xl bg-paper-dim" />
      ) : (
        <>
          <header className="mb-8 flex items-end justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blood">
                {client?.company || "Cliente"}
              </p>
              <h1 className="mt-1 flex flex-wrap items-center gap-2 text-3xl font-extrabold tracking-tight text-ink">
                {client?.name}
                {client?.active === false && (
                  <span className="rounded-md bg-ink/10 px-2 py-1 text-[11px] font-bold uppercase tracking-wide text-ink/50">
                    desativado
                  </span>
                )}
              </h1>
              {client?.active === false && (
                <button
                  onClick={async () => {
                    await supabase
                      .from("clients")
                      .update({ active: true })
                      .eq("id", id);
                    toast("Cliente reativado.");
                    load();
                  }}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-blood hover:underline"
                >
                  Reativar cliente
                </button>
              )}
              {client?.notes && (
                <p className="mt-2 max-w-xl text-sm text-ink/50">{client.notes}</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Link href={`/admin/tasks?client=${id}`}>
                <Button variant="outline">
                  <KanbanSquare className="h-4 w-4" />
                  Tarefas do cliente
                </Button>
              </Link>
              <Button onClick={openNew}>
                <Plus className="h-4 w-4" />
                Nova linha editorial
              </Button>
            </div>
          </header>

          {lines.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-black/10 py-20 text-center">
              <FileText className="mx-auto mb-3 h-10 w-10 text-ink/20" />
              <p className="text-sm text-ink/50">
                Nenhuma linha editorial ainda.
              </p>
              <Button variant="outline" onClick={openNew} className="mt-4">
                <Plus className="h-4 w-4" />
                Criar primeira linha
              </Button>
            </div>
          ) : (
            <div className="grid gap-3">
              {lines.map((line, i) => (
                <motion.div
                  key={line.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="rounded-2xl border border-black/5 bg-white p-5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-bold text-ink">
                          {line.title}
                        </h3>
                        <StatusBadge status={line.status} />
                      </div>
                      {line.subtitle && (
                        <p className="mt-0.5 text-sm text-ink/50">
                          {line.subtitle}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-black/5 pt-4">
                    <Link href={`/admin/lines/${line.id}`}>
                      <Button variant="ghost" className="!py-2">
                        <Settings2 className="h-4 w-4" />
                        Montar conteúdo
                      </Button>
                    </Link>
                    <button
                      onClick={() => toggleStatus(line)}
                      className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                        line.status === "published"
                          ? "bg-ink text-white hover:bg-ink-soft"
                          : "bg-blood text-white hover:bg-blood-600"
                      }`}
                    >
                      {line.status === "published" ? "Despublicar" : "Publicar"}
                    </button>

                    {line.status === "published" && (
                      <>
                        <button
                          onClick={() => copyLink(line)}
                          className="inline-flex items-center gap-2 rounded-xl border border-black/10 px-4 py-2 text-sm font-medium text-ink transition hover:border-blood hover:text-blood"
                        >
                          {copiedId === line.id ? (
                            <Check className="h-4 w-4 text-blood" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                          Copiar link
                        </button>
                        <a
                          href={`/view/${line.share_token}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-2 rounded-xl border border-black/10 px-4 py-2 text-sm font-medium text-ink transition hover:border-blood hover:text-blood"
                        >
                          <Eye className="h-4 w-4" />
                          Ver
                        </a>
                      </>
                    )}

                    <div className="ml-auto flex items-center gap-1">
                      <button
                        onClick={() => openEdit(line)}
                        className="rounded-lg p-2 text-ink/40 hover:bg-paper-dim hover:text-ink"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setConfirm(line)}
                        className="rounded-lg p-2 text-ink/40 hover:bg-paper-dim hover:text-blood"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {line.status === "published" && (
                    <div className="mt-3 flex items-center gap-2 rounded-lg bg-paper-dim px-3 py-2 text-xs text-ink/50">
                      <Link2 className="h-3.5 w-3.5 flex-shrink-0" />
                      <span className="truncate">
                        {origin}/view/{line.share_token}
                      </span>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Editar linha editorial" : "Nova linha editorial"}
      >
        <form onSubmit={save} className="space-y-4">
          <Field label="Título" hint='Ex.: "Maio / 2025"'>
            <Input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Maio / 2025"
            />
          </Field>
          <Field label="Subtítulo (opcional)">
            <Input
              value={form.subtitle}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
              placeholder="Planejamento de conteúdo"
            />
          </Field>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" type="button" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? "Salvar" : "Criar"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={doDelete}
        loading={deleting}
        title="Excluir linha editorial"
        message={`Excluir "${confirm?.title}"? Todo o conteúdo dentro dela será removido.`}
      />
    </div>
  );
}

function StatusBadge({ status }) {
  const published = status === "published";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
        published ? "bg-blood/10 text-blood" : "bg-ink/10 text-ink/60"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          published ? "bg-blood" : "bg-ink/40"
        }`}
      />
      {published ? "Publicado" : "Rascunho"}
    </span>
  );
}
