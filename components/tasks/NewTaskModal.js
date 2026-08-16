"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  Modal,
  Button,
  Field,
  Input,
  Textarea,
  Select,
  useToast,
} from "@/components/ui";
import { PRIORITIES, normalizeUrl } from "@/lib/tasks";
import { MemberPicker } from "./bits";
import { Plus, X } from "lucide-react";

const EMPTY = {
  title: "",
  description: "",
  status: "pendente",
  priority: "media",
  start_date: "",
  due_date: "",
  client_id: "",
  line_id: "",
  tags: "",
};

export default function NewTaskModal({
  open,
  onClose,
  statuses,
  members,
  clients,
  defaultStatus,
  userEmail,
  onCreated,
}) {
  const supabase = createClient();
  const toast = useToast();

  const [form, setForm] = useState(EMPTY);
  const [assignees, setAssignees] = useState([]);
  const [links, setLinks] = useState([]);
  const [lines, setLines] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setForm({ ...EMPTY, status: defaultStatus || "pendente" });
      setAssignees([]);
      setLinks([]);
      setLines([]);
    }
  }, [open, defaultStatus]);

  async function pickClient(clientId) {
    setForm((f) => ({ ...f, client_id: clientId, line_id: "" }));
    if (!clientId) return setLines([]);
    const { data } = await supabase
      .from("editorial_lines")
      .select("id,title")
      .eq("client_id", clientId)
      .order("created_at", { ascending: false });
    setLines(data || []);
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);

    const payload = {
      title: form.title.trim(),
      description: form.description || null,
      status: form.status,
      priority: form.priority,
      start_date: form.start_date || null,
      due_date: form.due_date || null,
      client_id: form.client_id || null,
      line_id: form.line_id || null,
      source: "manual",
      created_by: userEmail || null,
      tags: form.tags
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    };

    const { data, error } = await supabase
      .from("tasks")
      .insert(payload)
      .select("id")
      .single();

    if (error || !data) {
      toast("Erro ao criar tarefa.", "error");
      setSaving(false);
      return;
    }

    if (assignees.length > 0) {
      await supabase
        .from("task_assignees")
        .insert(assignees.map((m) => ({ task_id: data.id, member_id: m })));
    }

    const cleanLinks = links
      .map((l, i) => ({
        task_id: data.id,
        label: (l.label || "").trim() || "Link",
        url: normalizeUrl(l.url),
        position: i,
      }))
      .filter((l) => l.url);
    if (cleanLinks.length > 0) {
      await supabase.from("task_links").insert(cleanLinks);
    }

    toast("Tarefa criada.");
    setSaving(false);
    onClose();
    onCreated?.(data.id);
  }

  return (
    <Modal open={open} onClose={onClose} title="Nova tarefa" maxWidth="max-w-2xl">
      <form onSubmit={save} className="space-y-4">
        <Field label="Título">
          <Input
            required
            autoFocus
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Ex.: Gravar depoimento no estúdio"
          />
        </Field>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Status">
            <Select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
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
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
            >
              {PRIORITIES.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Início (opcional)">
            <Input
              type="date"
              value={form.start_date}
              onChange={(e) => setForm({ ...form, start_date: e.target.value })}
            />
          </Field>
          <Field label="Prazo (opcional)">
            <Input
              type="date"
              value={form.due_date}
              onChange={(e) => setForm({ ...form, due_date: e.target.value })}
            />
          </Field>
          <Field label="Cliente (opcional)">
            <Select
              value={form.client_id}
              onChange={(e) => pickClient(e.target.value)}
            >
              <option value="">— sem cliente —</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.company ? ` · ${c.company}` : ""}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Linha editorial (opcional)">
            <Select
              value={form.line_id}
              onChange={(e) => setForm({ ...form, line_id: e.target.value })}
              disabled={!form.client_id}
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

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink/50">
            Responsáveis
          </p>
          <MemberPicker
            members={members}
            selected={assignees}
            onToggle={(id) =>
              setAssignees((a) =>
                a.includes(id) ? a.filter((x) => x !== id) : [...a, id]
              )
            }
          />
        </div>

        <Field label="Descrição">
          <Textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Briefing, roteiro, observações..."
          />
        </Field>

        <Field label="Tags" hint="Separe por vírgula.">
          <Input
            value={form.tags}
            onChange={(e) => setForm({ ...form, tags: e.target.value })}
            placeholder="gravação, interno"
          />
        </Field>

        <div className="rounded-xl bg-paper-dim p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink/50">
            Links (opcional)
          </p>
          <div className="space-y-2">
            {links.map((l, i) => (
              <div key={i} className="flex flex-col items-center gap-2 sm:flex-row">
                <Input
                  value={l.label}
                  onChange={(e) =>
                    setLinks((arr) =>
                      arr.map((x, k) =>
                        k === i ? { ...x, label: e.target.value } : x
                      )
                    )
                  }
                  placeholder="Nome"
                  className="sm:max-w-[40%]"
                />
                <Input
                  value={l.url}
                  onChange={(e) =>
                    setLinks((arr) =>
                      arr.map((x, k) => (k === i ? { ...x, url: e.target.value } : x))
                    )
                  }
                  placeholder="https://..."
                />
                <button
                  type="button"
                  onClick={() => setLinks((arr) => arr.filter((_, k) => k !== i))}
                  className="shrink-0 rounded-lg p-2 text-ink/40 transition hover:bg-white hover:text-blood"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
            {links.length === 0 && (
              <p className="text-xs text-ink/40">
                Nenhum link ainda — dá pra adicionar depois também.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setLinks((a) => [...a, { label: "", url: "" }])}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-dashed border-black/15 px-3 py-2 text-sm font-medium text-ink/60 transition hover:border-blood hover:text-blood"
          >
            <Plus className="h-4 w-4" />
            Adicionar link
          </button>
        </div>

        <div className="flex justify-end gap-3 pt-1">
          <Button variant="ghost" type="button" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" loading={saving}>
            Criar tarefa
          </Button>
        </div>
      </form>
    </Modal>
  );
}
