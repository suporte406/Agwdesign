"use client";

import { useEffect, useState } from "react";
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
  Pencil,
  Trash2,
  Tag,
  BellRing,
  ExternalLink,
  Eye,
  EyeOff,
} from "lucide-react";

export default function SettingsPage() {
  const supabase = createClient();
  const toast = useToast();

  const [promos, setPromos] = useState([]);
  const [popups, setPopups] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modal, setModal] = useState(null); // {kind, row}
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [deleting, setDeleting] = useState(false);

  async function load() {
    setLoading(true);
    const [{ data: pr }, { data: pp }] = await Promise.all([
      supabase.from("promo_packages").select("*").order("position").order("created_at"),
      supabase.from("popups").select("*").order("created_at"),
    ]);
    setPromos(pr || []);
    setPopups(pp || []);
    setLoading(false);
  }
  useEffect(() => {
    load();
  }, []);

  const table = (kind) => (kind === "promo" ? "promo_packages" : "popups");

  function openNew(kind) {
    setModal({ kind, row: null });
    setForm({
      title: "",
      description: kind === "promo" ? "" : undefined,
      content: kind === "popup" ? "" : undefined,
      cta_label: "",
      cta_link: "",
      enabled: kind === "promo",
    });
  }
  function openEdit(kind, row) {
    setModal({ kind, row });
    setForm({ ...row });
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    const kind = modal.kind;
    const payload =
      kind === "promo"
        ? {
            title: form.title,
            description: form.description || null,
            cta_label: form.cta_label || null,
            cta_link: form.cta_link || null,
            enabled: !!form.enabled,
          }
        : {
            title: form.title,
            content: form.content || null,
            cta_label: form.cta_label || null,
            cta_link: form.cta_link || null,
            enabled: !!form.enabled,
          };
    if (modal.row) {
      await supabase.from(table(kind)).update(payload).eq("id", modal.row.id);
      toast("Atualizado.");
    } else {
      await supabase.from(table(kind)).insert(payload);
      toast("Criado.");
    }
    setSaving(false);
    setModal(null);
    load();
  }

  async function toggleEnabled(kind, row) {
    await supabase
      .from(table(kind))
      .update({ enabled: !row.enabled })
      .eq("id", row.id);
    load();
  }

  async function doDelete() {
    setDeleting(true);
    await supabase.from(table(confirm.kind)).delete().eq("id", confirm.row.id);
    toast("Removido.");
    setDeleting(false);
    setConfirm(null);
    load();
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8 sm:py-10">
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-blood">
          Ações gerais
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-ink">
          Ações & Campanhas
        </h1>
        <p className="mt-2 max-w-xl text-sm text-ink/50">
          Pacotes promocionais aparecem no topo de toda página de cliente. Popups
          aparecem quando o cliente abre o link.
        </p>
      </header>

      {/* PACOTES PROMOCIONAIS */}
      <section className="mb-12">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
            <Tag className="h-5 w-5 text-blood" />
            Pacotes promocionais
          </h2>
          <Button onClick={() => openNew("promo")}>
            <Plus className="h-4 w-4" />
            Novo pacote
          </Button>
        </div>

        {loading ? (
          <div className="h-24 animate-pulse rounded-2xl bg-paper-dim" />
        ) : promos.length === 0 ? (
          <Empty text="Nenhum pacote. Ex.: faixa no topo com uma oferta + botão." />
        ) : (
          <div className="space-y-3">
            {promos.map((p, i) => (
              <Row
                key={p.id}
                i={i}
                title={p.title}
                sub={p.description}
                cta={p.cta_label}
                enabled={p.enabled}
                onToggle={() => toggleEnabled("promo", p)}
                onEdit={() => openEdit("promo", p)}
                onDelete={() => setConfirm({ kind: "promo", row: p })}
              />
            ))}
          </div>
        )}
      </section>

      {/* POPUPS */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
            <BellRing className="h-5 w-5 text-blood" />
            Popups de entrada
          </h2>
          <Button variant="outline" onClick={() => openNew("popup")}>
            <Plus className="h-4 w-4" />
            Novo popup
          </Button>
        </div>

        {loading ? (
          <div className="h-24 animate-pulse rounded-2xl bg-paper-dim" />
        ) : popups.length === 0 ? (
          <Empty text="Nenhum popup. Apenas popups ativos aparecem ao cliente." />
        ) : (
          <div className="space-y-3">
            {popups.map((p, i) => (
              <Row
                key={p.id}
                i={i}
                title={p.title}
                sub={p.content}
                cta={p.cta_label}
                enabled={p.enabled}
                onToggle={() => toggleEnabled("popup", p)}
                onEdit={() => openEdit("popup", p)}
                onDelete={() => setConfirm({ kind: "popup", row: p })}
              />
            ))}
          </div>
        )}
      </section>

      {/* Modal */}
      <Modal
        open={!!modal}
        onClose={() => setModal(null)}
        title={
          modal?.kind === "promo"
            ? modal?.row
              ? "Editar pacote"
              : "Novo pacote promocional"
            : modal?.row
            ? "Editar popup"
            : "Novo popup"
        }
      >
        {modal && (
          <form onSubmit={save} className="space-y-4">
            <Field label="Título">
              <Input
                required
                value={form.title || ""}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder={
                  modal.kind === "promo"
                    ? "Ex.: Combo Reels + Edição"
                    : "Ex.: Novidade de junho!"
                }
              />
            </Field>
            <Field label={modal.kind === "promo" ? "Descrição" : "Texto"}>
              <Textarea
                rows={3}
                value={
                  (modal.kind === "promo" ? form.description : form.content) || ""
                }
                onChange={(e) =>
                  setForm({
                    ...form,
                    [modal.kind === "promo" ? "description" : "content"]:
                      e.target.value,
                  })
                }
              />
            </Field>
            <div className="rounded-xl bg-paper-dim p-4">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink/50">
                Botão CTA (opcional)
              </p>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  value={form.cta_label || ""}
                  onChange={(e) =>
                    setForm({ ...form, cta_label: e.target.value })
                  }
                  placeholder="Texto do botão"
                />
                <Input
                  value={form.cta_link || ""}
                  onChange={(e) =>
                    setForm({ ...form, cta_link: e.target.value })
                  }
                  placeholder="https://..."
                />
              </div>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-ink/70">
              <input
                type="checkbox"
                checked={!!form.enabled}
                onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
                className="h-4 w-4 accent-blood"
              />
              Ativo (visível para os clientes)
            </label>
            <div className="flex justify-end gap-3 pt-1">
              <Button variant="ghost" type="button" onClick={() => setModal(null)}>
                Cancelar
              </Button>
              <Button type="submit" loading={saving}>
                {modal.row ? "Salvar" : "Criar"}
              </Button>
            </div>
          </form>
        )}
      </Modal>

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

function Row({ i, title, sub, cta, enabled, onToggle, onEdit, onDelete }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: i * 0.04 }}
      className={`group flex items-center gap-4 rounded-2xl border bg-white p-4 transition ${
        enabled ? "border-blood/20" : "border-black/5 opacity-70"
      }`}
    >
      <div className="flex-1">
        <p className="font-semibold text-ink">{title}</p>
        {sub && <p className="mt-0.5 line-clamp-1 text-sm text-ink/50">{sub}</p>}
        {cta && (
          <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-blood">
            <ExternalLink className="h-3 w-3" />
            {cta}
          </span>
        )}
      </div>
      <button
        onClick={onToggle}
        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
          enabled
            ? "bg-blood/10 text-blood"
            : "bg-ink/5 text-ink/40 hover:bg-ink/10"
        }`}
      >
        {enabled ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
        {enabled ? "Ativo" : "Inativo"}
      </button>
      <div className="flex items-center gap-1 opacity-0 transition group-hover:opacity-100">
        <button
          onClick={onEdit}
          className="rounded-lg p-2 text-ink/40 hover:bg-paper-dim hover:text-ink"
        >
          <Pencil className="h-4 w-4" />
        </button>
        <button
          onClick={onDelete}
          className="rounded-lg p-2 text-ink/40 hover:bg-paper-dim hover:text-blood"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </motion.div>
  );
}

function Empty({ text }) {
  return (
    <div className="rounded-2xl border border-dashed border-black/10 py-12 text-center">
      <p className="px-6 text-sm text-ink/40">{text}</p>
    </div>
  );
}
