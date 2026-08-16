"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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
import { MEMBER_COLORS, initials } from "@/lib/tasks";
import { Avatar } from "@/components/tasks/bits";
import { Plus, Pencil, Trash2, Users, Mail, ArrowRight } from "lucide-react";

const EMPTY = { name: "", email: "", role: "", color: MEMBER_COLORS[0], active: true };

export default function TeamPage() {
  const supabase = createClient();
  const toast = useToast();

  const [members, setMembers] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [deleting, setDeleting] = useState(false);

  async function load() {
    setLoading(true);
    const [{ data: ms }, { data: as }] = await Promise.all([
      supabase.from("members").select("*").order("name"),
      supabase.from("task_assignees").select("member_id, task:tasks(status)"),
    ]);
    setMembers(ms || []);
    const map = {};
    (as || []).forEach((a) => {
      map[a.member_id] = (map[a.member_id] || 0) + 1;
    });
    setCounts(map);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openNew() {
    setEditing(null);
    setForm({
      ...EMPTY,
      color: MEMBER_COLORS[members.length % MEMBER_COLORS.length],
    });
    setModal(true);
  }

  function openEdit(m) {
    setEditing(m);
    setForm({
      name: m.name,
      email: m.email || "",
      role: m.role || "",
      color: m.color || MEMBER_COLORS[0],
      active: m.active,
    });
    setModal(true);
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      email: form.email.trim() || null,
      role: form.role.trim() || null,
      color: form.color,
      active: form.active,
    };
    const { error } = editing
      ? await supabase.from("members").update(payload).eq("id", editing.id)
      : await supabase.from("members").insert(payload);
    if (error) toast("Erro ao salvar.", "error");
    else toast(editing ? "Pessoa atualizada." : "Pessoa adicionada.");
    setSaving(false);
    setModal(false);
    load();
  }

  async function doDelete() {
    setDeleting(true);
    const { error } = await supabase.from("members").delete().eq("id", confirm.id);
    if (error) toast("Erro ao excluir.", "error");
    else toast("Pessoa removida.");
    setDeleting(false);
    setConfirm(null);
    load();
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8 sm:py-10">
      <header className="mb-8 flex items-end justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blood">
            Operação
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-ink">
            Equipe
          </h1>
          <p className="mt-1 text-sm text-ink/50">
            Quem pode receber tarefas. Não é login — é só o time da agência.
          </p>
        </div>
        <Button onClick={openNew}>
          <Plus className="h-4 w-4" />
          Nova pessoa
        </Button>
      </header>

      {loading ? (
        <div className="grid gap-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl bg-paper-dim" />
          ))}
        </div>
      ) : members.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-black/10 py-20 text-center">
          <Users className="mx-auto mb-3 h-10 w-10 text-ink/20" />
          <p className="text-sm text-ink/50">
            Nenhuma pessoa cadastrada. Adicione o time para começar a atribuir
            tarefas.
          </p>
          <Button variant="outline" onClick={openNew} className="mt-4">
            <Plus className="h-4 w-4" />
            Adicionar a primeira
          </Button>
        </div>
      ) : (
        <div className="grid gap-3">
          {members.map((m, i) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              className={`group flex items-center gap-4 rounded-2xl border border-black/5 bg-white p-4 transition hover:border-blood/30 ${
                m.active ? "" : "opacity-60"
              }`}
            >
              <Avatar member={m} size={44} />
              <div className="flex-1">
                <p className="font-semibold text-ink">
                  {m.name}
                  {!m.active && (
                    <span className="ml-2 rounded bg-ink/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-ink/50">
                      inativo
                    </span>
                  )}
                </p>
                <p className="flex items-center gap-2 text-xs text-ink/50">
                  {m.role || "—"}
                  {m.email && (
                    <span className="inline-flex items-center gap-1">
                      <Mail className="h-3 w-3" />
                      {m.email}
                    </span>
                  )}
                </p>
              </div>
              <Link
                href={`/admin/tasks`}
                className="hidden items-center gap-1 rounded-lg bg-paper-dim px-2.5 py-1.5 text-xs font-semibold text-ink/60 transition hover:text-blood sm:inline-flex"
              >
                {counts[m.id] || 0} tarefa(s)
                <ArrowRight className="h-3 w-3" />
              </Link>
              <div className="flex items-center gap-1 opacity-0 transition group-hover:opacity-100">
                <button
                  onClick={() => openEdit(m)}
                  className="rounded-lg p-2 text-ink/40 hover:bg-paper-dim hover:text-ink"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setConfirm(m)}
                  className="rounded-lg p-2 text-ink/40 hover:bg-paper-dim hover:text-blood"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title={editing ? "Editar pessoa" : "Nova pessoa"}
      >
        <form onSubmit={save} className="space-y-4">
          <div className="flex items-center gap-4">
            <span
              style={{ background: form.color }}
              className="flex h-14 w-14 items-center justify-center rounded-full text-lg font-bold text-white"
            >
              {initials(form.name || "?")}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {MEMBER_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForm({ ...form, color: c })}
                  style={{ background: c }}
                  className={`h-6 w-6 rounded-full transition ${
                    form.color === c ? "ring-2 ring-ink ring-offset-2" : ""
                  }`}
                />
              ))}
            </div>
          </div>

          <Field label="Nome">
            <Input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ex.: Ana Souza"
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Função">
              <Input
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                placeholder="Ex.: Social Media"
              />
            </Field>
            <Field label="E-mail">
              <Input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="ana@agencia.com"
              />
            </Field>
          </div>

          <label className="flex items-center gap-2 text-sm text-ink/70">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
              className="h-4 w-4 accent-[#C30D23]"
            />
            Ativa (aparece na lista para atribuir tarefas)
          </label>

          <div className="flex justify-end gap-3 pt-1">
            <Button variant="ghost" type="button" onClick={() => setModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? "Salvar" : "Adicionar"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={doDelete}
        loading={deleting}
        title="Remover pessoa"
        message={`Remover "${confirm?.name}"? As tarefas continuam existindo, só ficam sem esse responsável.`}
      />
    </div>
  );
}
