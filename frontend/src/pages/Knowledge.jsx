import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  FileText, BookOpen, Database, Shield, Trash2, Plus, Clock, Users, X, Power,
} from "lucide-react";
import { api } from "@/lib/api";
import { Panel, Overline, PageHeader, stagger } from "@/components/primitives";
import { toast } from "sonner";

const TYPE_ICON = {
  Playbook: BookOpen, Prompt: FileText, Dokument: FileText, Richtlinie: Shield,
  Runbook: BookOpen, "Kontext-Bundle": Database,
};

export default function Knowledge() {
  const qc = useQueryClient();
  const { data: items, isLoading } = useQuery({ queryKey: ["knowledge"], queryFn: api.knowledge });
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ title: "", type: "Dokument", body: "" });

  const create = useMutation({
    mutationFn: () => api.createKnowledge({ ...form, tags: [] }),
    onSuccess: () => { toast.success("Wissenselement erstellt"); setShowNew(false); setForm({ title: "", type: "Dokument", body: "" }); qc.invalidateQueries({ queryKey: ["knowledge"] }); },
  });
  const toggle = useMutation({
    mutationFn: ({ id, active }) => api.updateKnowledge(id, { active }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["knowledge"] }),
  });
  const del = useMutation({
    mutationFn: (id) => api.deleteKnowledge(id),
    onSuccess: () => { toast.success("Gelöscht (GDPR-konform)"); qc.invalidateQueries({ queryKey: ["knowledge"] }); },
  });

  if (isLoading || !items) return <div className="h-96 shimmer rounded-sm" />;

  return (
    <div>
      <PageHeader overline="Kontext-Ebene"
        title="Wissen & Kontext"
        description="Zentrale Wissensschicht für Dokumente, Notizen, Projektgedächtnis und wiederverwendbare Playbooks. Mit Sichtbarkeits- und Aufbewahrungskontrollen."
        action={
          <button data-testid="open-new-knowledge" onClick={() => setShowNew((v) => !v)}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-sm text-sm font-medium transition-transform hover:-translate-y-0.5"
            style={{ background: "var(--text-primary)", color: "var(--bg-app)" }}>
            <Plus className="w-4 h-4" /> Hinzufügen
          </button>
        } />

      {showNew && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="overflow-hidden mb-6">
          <Panel className="p-6">
            <div className="flex items-center justify-between mb-4">
              <Overline>Neues Wissenselement</Overline>
              <button onClick={() => setShowNew(false)}><X className="w-4 h-4" style={{ color: "var(--text-muted)" }} /></button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
              <input data-testid="knowledge-title-input" placeholder="Titel" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="md:col-span-2 h-11 px-4 rounded-sm text-sm bg-transparent border outline-none focus:border-[var(--border-active)]"
                style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)", background: "var(--bg-app)" }} />
              <select data-testid="knowledge-type-select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="h-11 px-3 rounded-sm text-sm border outline-none" style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)", background: "var(--bg-app)" }}>
                {["Dokument", "Playbook", "Prompt", "Richtlinie", "Runbook", "Kontext-Bundle"].map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <textarea data-testid="knowledge-body-input" placeholder="Inhalt / Kontext…" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })}
              className="w-full h-24 p-4 rounded-sm text-sm bg-transparent border outline-none focus:border-[var(--border-active)] mb-3"
              style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)", background: "var(--bg-app)" }} />
            <button data-testid="submit-knowledge" disabled={!form.title.trim() || create.isPending} onClick={() => create.mutate()}
              className="h-10 px-5 rounded-sm text-sm font-medium disabled:opacity-40" style={{ background: "var(--text-primary)", color: "var(--bg-app)" }}>
              Speichern
            </button>
          </Panel>
        </motion.div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {items.map((k, i) => {
          const Icon = TYPE_ICON[k.type] || FileText;
          return (
            <motion.div key={k.id} {...stagger(i)}>
              <Panel hover className="p-5 h-full flex flex-col" data-testid={`knowledge-${k.id}`}>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-sm flex items-center justify-center" style={{ background: "var(--bg-panel-hover)" }}>
                      <Icon className="w-4 h-4" style={{ color: "var(--text-secondary)" }} strokeWidth={1.6} />
                    </div>
                    <div>
                      <div className="text-[10px] uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>{k.type}</div>
                      <div className="font-medium text-sm leading-snug" style={{ color: "var(--text-primary)" }}>{k.title}</div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 mb-4">
                  {k.tags.map((t) => (
                    <span key={t} className="text-[10px] px-2 py-0.5 rounded-sm font-mono" style={{ background: "var(--bg-panel-hover)", color: "var(--text-secondary)" }}>#{t}</span>
                  ))}
                </div>

                <div className="mt-auto space-y-2 text-[10px]" style={{ color: "var(--text-muted)" }}>
                  <div className="flex items-center gap-1.5"><Clock className="w-3 h-3" /> Aufbewahrung: {k.retention_days} Tage · {k.size_kb} KB</div>
                  {k.used_by?.length > 0 && <div className="flex items-center gap-1.5"><Users className="w-3 h-3" /> Genutzt von: {k.used_by.join(", ")}</div>}
                </div>

                <div className="flex items-center justify-between mt-4 pt-4 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                  <button data-testid={`toggle-knowledge-${k.id}`} onClick={() => toggle.mutate({ id: k.id, active: !k.active })}
                    className="inline-flex items-center gap-1.5 text-xs px-2 py-1 rounded-sm"
                    style={{ background: k.active ? "#22C55E1A" : "var(--bg-panel-hover)", color: k.active ? "#22C55E" : "var(--text-muted)" }}>
                    <Power className="w-3 h-3" /> {k.active ? "Aktiv" : "Inaktiv"}
                  </button>
                  <button data-testid={`delete-knowledge-${k.id}`} onClick={() => del.mutate(k.id)}
                    className="w-7 h-7 rounded-sm flex items-center justify-center transition-colors hover:bg-[#EF444422]">
                    <Trash2 className="w-3.5 h-3.5" style={{ color: "#EF4444" }} />
                  </button>
                </div>
              </Panel>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
