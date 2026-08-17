"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  Modal,
  Button,
  Field,
  Input,
  Textarea,
  ConfirmDialog,
  useToast,
} from "@/components/ui";
import { motion } from "framer-motion";
import {
  Plus,
  Users,
  ChevronRight,
  Pencil,
  Trash2,
  Search,
  Building2,
  Power,
  PowerOff,
} from "lucide-react";

export default function AdminDashboard() {
  const supabase = createClient();
  const toast = useToast();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showInactive, setShowInactive] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", company: "", notes: "" });
  const [saving, setSaving] = useState(false);

  const [confirm, setConfirm] = useState(null);
  const [deleting, setDeleting] = useState(false);

  async function load() {
    setLoading(true);
    const { data } = await supabase
      .from("clients")
      .select("*, editorial_lines(count)")
      .order("created_at", { ascending: false });
    setClients(data || []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  function openNew() {
    setEditing(null);
    setForm({ name: "", company: "", notes: "" });
    setModalOpen(true);
  }

  function openEdit(c) {
    setEditing(c);
    setForm({ name: c.name, company: c.company || "", notes: c.notes || "" });
    setModalOpen(true);
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    if (editing) {
      const { error } = await supabase
        .from("clients")
        .update(form)
        .eq("id", editing.id);
      if (error) toast("Erro ao salvar.", "error");
      else toast("Cliente atualizado.");
    } else {
      const { error } = await supabase.from("clients").insert(form);
      if (error) toast("Erro ao criar.", "error");
      else toast("Cliente criado.");
    }
    setSaving(false);
    setModalOpen(false);
    load();
  }

  async function toggleActive(c) {
    const next = c.active === false;
    const { error } = await supabase
      .from("clients")
      .update({ active: next })
      .eq("id", c.id);
    if (error)
      toast(
        "Rode a migração supabase/migration-clientes-ativos.sql primeiro.",
        "error"
      );
    else toast(next ? "Cliente reativado." : "Cliente desativado.");
    load();
  }

  async function doDelete() {
    setDeleting(true);
    const { error } = await supabase
      .from("clients")
      .delete()
      .eq("id", confirm.id);
    if (error) toast("Erro ao excluir.", "error");
    else toast("Cliente excluído.");
    setDeleting(false);
    setConfirm(null);
    load();
  }

  const inactiveCount = clients.filter((c) => c.active === false).length;

  const filtered = clients.filter((c) => {
    if (!showInactive && c.active === false) return false;
    const term = search.toLowerCase();
    return (
      c.name.toLowerCase().includes(term) ||
      (c.company || "").toLowerCase().includes(term)
    );
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-10">
      <header className="mb-8 flex items-end justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blood">
            Clientes
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-ink">
            Seus clientes
          </h1>
        </div>
        <Button onClick={openNew}>
          <Plus className="h-4 w-4" />
          Novo cliente
        </Button>
      </header>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/30" />
          <Input
            placeholder="Buscar cliente..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <button
          onClick={() => setShowInactive((v) => !v)}
          className={`shrink-0 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
            showInactive
              ? "bg-ink text-white"
              : "bg-paper-dim text-ink/55 hover:text-ink"
          }`}
        >
          {showInactive ? "Ocultar desativados" : "Ver desativados"}
          {inactiveCount > 0 && ` (${inactiveCount})`}
        </button>
      </div>

      {loading ? (
        <div className="grid gap-3">
          {[...Array(3)].map((_, i) => (
            <div
              key={i}
              className="h-20 animate-pulse rounded-2xl bg-paper-dim"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-black/10 py-20 text-center">
          <Users className="mx-auto mb-3 h-10 w-10 text-ink/20" />
          <p className="text-sm text-ink/50">
            {search ? "Nenhum cliente encontrado." : "Nenhum cliente ainda."}
          </p>
          {!search && (
            <Button variant="outline" onClick={openNew} className="mt-4">
              <Plus className="h-4 w-4" />
              Adicionar o primeiro
            </Button>
          )}
        </div>
      ) : (
        <div className="grid gap-3">
          {filtered.map((c, i) => (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className={`group flex items-center gap-4 rounded-2xl border border-black/5 bg-white p-4 transition hover:border-blood/30 hover:shadow-sm ${
                c.active === false ? "opacity-60" : ""
              }`}
            >
              <Link
                href={`/admin/clients/${c.id}`}
                className="flex flex-1 items-center gap-4"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blood/10 text-blood">
                  <Building2 className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink">
                    {c.name}
                    {c.active === false && (
                      <span className="ml-2 rounded bg-ink/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-ink/50">
                        desativado
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-ink/50">
                    {c.company || "—"} ·{" "}
                    {c.editorial_lines?.[0]?.count || 0} linha(s)
                  </p>
                </div>
              </Link>
              <div className="flex items-center gap-1 opacity-0 transition group-hover:opacity-100">
                <button
                  onClick={() => toggleActive(c)}
                  title={
                    c.active === false ? "Reativar cliente" : "Desativar cliente"
                  }
                  className="rounded-lg p-2 text-ink/40 hover:bg-paper-dim hover:text-ink"
                >
                  {c.active === false ? (
                    <Power className="h-4 w-4" />
                  ) : (
                    <PowerOff className="h-4 w-4" />
                  )}
                </button>
                <button
                  onClick={() => openEdit(c)}
                  className="rounded-lg p-2 text-ink/40 hover:bg-paper-dim hover:text-ink"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setConfirm(c)}
                  className="rounded-lg p-2 text-ink/40 hover:bg-paper-dim hover:text-blood"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <Link href={`/admin/clients/${c.id}`}>
                <ChevronRight className="h-5 w-5 text-ink/20 transition group-hover:translate-x-1 group-hover:text-blood" />
              </Link>
            </motion.div>
          ))}
        </div>
      )}

      {/* Modal criar/editar */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Editar cliente" : "Novo cliente"}
      >
        <form onSubmit={save} className="space-y-4">
          <Field label="Nome do cliente">
            <Input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ex.: João Silva"
            />
          </Field>
          <Field label="Empresa / Marca">
            <Input
              value={form.company}
              onChange={(e) => setForm({ ...form, company: e.target.value })}
              placeholder="Ex.: Café do João"
            />
          </Field>
          <Field label="Observações">
            <Textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Notas internas..."
            />
          </Field>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" type="button" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? "Salvar" : "Criar cliente"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={doDelete}
        loading={deleting}
        title="Excluir cliente"
        message={`Excluir "${confirm?.name}"? Todas as linhas editoriais deste cliente também serão removidas.`}
      />
    </div>
  );
}
