import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Shield, Users, Database, Plug, Download, Trash2, Lock, FileCheck, Server, Cookie,
} from "lucide-react";
import { api } from "@/lib/api";
import { Panel, Overline, PageHeader, stagger } from "@/components/primitives";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

export default function Settings() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["settings"], queryFn: api.settings });
  const [local, setLocal] = useState(null);
  useEffect(() => {
    if (data) setLocal(data);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- setLocal is a stable setState dispatcher
  }, [data]);

  const save = useMutation({
    mutationFn: (patch) => api.updateSettings(patch),
    onSuccess: () => { toast.success("Einstellungen gespeichert"); qc.invalidateQueries({ queryKey: ["settings"] }); },
  });
  const toggleIntegration = useMutation({
    mutationFn: ({ id, enabled }) => api.toggleIntegration(id, { enabled, status: enabled ? "konfiguriert" : "inaktiv" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["settings"] }),
  });

  if (isLoading || !local) return <div className="h-96 shimmer rounded-sm" />;

  const setField = (key, val) => { setLocal({ ...local, [key]: val }); save.mutate({ [key]: val }); };

  return (
    <div>
      <PageHeader overline="Workspace & Compliance"
        title="Einstellungen"
        description="Rollen, Sicherheit, Aufbewahrung, Export/Löschung, Einwilligungsbereitschaft und Integrations-Dokumentation — GDPR / TDDDG by Default." />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Workspace */}
        <motion.div {...stagger(0)}>
          <Panel className="p-6">
            <Overline className="mb-5 flex items-center gap-2"><Server className="w-3 h-3" /> Workspace</Overline>
            <Field label="Workspace-Name" value={local.workspace_name} onChange={(v) => setLocal({ ...local, workspace_name: v })} onBlur={(v) => setField("workspace_name", v)} testId="workspace-name-input" />
            <div className="mt-4">
              <Overline className="mb-2">Standard-Modell</Overline>
              <select data-testid="default-model-select" value={local.default_model} onChange={(e) => setField("default_model", e.target.value)}
                className="w-full h-11 px-3 rounded-sm text-sm border outline-none" style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)", background: "var(--bg-app)" }}>
                {["OpenAI GPT-5.2", "GPT-4o", "Gemini 3 Flash", "Claude Sonnet 4.5"].map((m) => <option key={m}>{m}</option>)}
              </select>
              <p className="text-[10px] mt-2" style={{ color: "var(--text-muted)" }}>KI-Provider sind konfigurierbar. In dieser Demo sind alle Ausführungen simuliert (mocked).</p>
            </div>
          </Panel>
        </motion.div>

        {/* Roles */}
        <motion.div {...stagger(1)}>
          <Panel className="p-6 h-full">
            <Overline className="mb-5 flex items-center gap-2"><Users className="w-3 h-3" /> Rollen & Berechtigungen</Overline>
            <div className="space-y-2">
              {local.roles.map((r) => (
                <div key={r.name} className="panel p-3 flex items-center justify-between" data-testid={`role-${r.name}`}>
                  <div>
                    <div className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>{r.name}</div>
                    <div className="text-[10px]" style={{ color: "var(--text-muted)" }}>{r.permissions}</div>
                  </div>
                  <span className="text-xs font-mono px-2 py-0.5 rounded-sm" style={{ background: "var(--bg-panel-hover)", color: "var(--text-secondary)" }}>{r.members} Mitglied(er)</span>
                </div>
              ))}
            </div>
            <p className="text-[10px] mt-4" style={{ color: "var(--text-muted)" }}>Least-Privilege & rollenbasierte Sichtbarkeit sind standardmäßig aktiv.</p>
          </Panel>
        </motion.div>

        {/* Security & Compliance toggles */}
        <motion.div {...stagger(2)}>
          <Panel className="p-6">
            <Overline className="mb-5 flex items-center gap-2"><Shield className="w-3 h-3" /> Sicherheit & Datenschutz</Overline>
            <div className="space-y-1">
              <ToggleRow icon={Lock} label="Freigabe bei hohem Risiko erforderlich" value={local.require_approval_high_risk} onChange={(v) => setField("require_approval_high_risk", v)} testId="toggle-approval" />
              <ToggleRow icon={Users} label="Least-Privilege Zugriff" value={local.least_privilege} onChange={(v) => setField("least_privilege", v)} testId="toggle-privilege" />
              <ToggleRow icon={Cookie} label="Nur technisch notwendige Cookies" value={local.essential_cookies_only} onChange={(v) => setField("essential_cookies_only", v)} testId="toggle-cookies" />
              <ToggleRow icon={FileCheck} label="Audit-Protokollierung" value={local.audit_logging} onChange={(v) => setField("audit_logging", v)} testId="toggle-audit" />
            </div>
          </Panel>
        </motion.div>

        {/* Retention */}
        <motion.div {...stagger(3)}>
          <Panel className="p-6">
            <Overline className="mb-5 flex items-center gap-2"><Database className="w-3 h-3" /> Aufbewahrungsfenster</Overline>
            <RetentionRow label="Protokolle" value={local.retention_logs_days} onChange={(v) => setField("retention_logs_days", v)} testId="retention-logs" />
            <RetentionRow label="Wissen / Kontext" value={local.retention_knowledge_days} onChange={(v) => setField("retention_knowledge_days", v)} testId="retention-knowledge" />
            <RetentionRow label="Artefakte" value={local.retention_artifacts_days} onChange={(v) => setField("retention_artifacts_days", v)} testId="retention-artifacts" />
          </Panel>
        </motion.div>

        {/* Integrations */}
        <motion.div {...stagger(4)} className="xl:col-span-2">
          <Panel className="p-6">
            <Overline className="mb-5 flex items-center gap-2"><Plug className="w-3 h-3" /> Integrations-Register (Zweck · Daten · Rechtsgrundlage)</Overline>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left" style={{ color: "var(--text-muted)" }}>
                    {["Integration", "Kategorie", "Zweck", "Datenkategorien", "Rechtsgrundlage", "Status"].map((h) => (
                      <th key={h} className="pb-3 text-[10px] uppercase tracking-wider font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {local.integrations.map((ig) => (
                    <tr key={ig.id} className="border-t" style={{ borderColor: "var(--border-subtle)" }} data-testid={`integration-${ig.id}`}>
                      <td className="py-3 font-medium" style={{ color: "var(--text-primary)" }}>{ig.name}</td>
                      <td className="py-3 text-xs" style={{ color: "var(--text-secondary)" }}>{ig.category}</td>
                      <td className="py-3 text-xs" style={{ color: "var(--text-secondary)" }}>{ig.purpose}</td>
                      <td className="py-3 text-xs font-mono" style={{ color: "var(--text-muted)" }}>{ig.data_categories.join(", ")}</td>
                      <td className="py-3 text-xs" style={{ color: "var(--text-secondary)" }}>{ig.lawful_basis}</td>
                      <td className="py-3">
                        <Switch data-testid={`integration-toggle-${ig.id}`} checked={ig.enabled}
                          onCheckedChange={(v) => toggleIntegration.mutate({ id: ig.id, enabled: v })} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </motion.div>

        {/* Data rights */}
        <motion.div {...stagger(5)} className="xl:col-span-2">
          <Panel className="p-6">
            <Overline className="mb-5 flex items-center gap-2"><FileCheck className="w-3 h-3" /> Betroffenenrechte — Export & Löschung</Overline>
            <div className="flex flex-col sm:flex-row gap-3">
              <button data-testid="export-data-button" onClick={() => toast.success("Datenexport vorbereitet", { description: "GDPR-konformer Export (JSON) wird generiert." })}
                className="flex-1 inline-flex items-center justify-center gap-2 h-11 rounded-sm text-sm font-medium panel panel-hover" style={{ color: "var(--text-primary)" }}>
                <Download className="w-4 h-4" /> Daten exportieren
              </button>
              <button data-testid="delete-data-button" onClick={() => toast.error("Löschung angefordert", { description: "Workspace-Daten werden gemäß Aufbewahrung gelöscht." })}
                className="flex-1 inline-flex items-center justify-center gap-2 h-11 rounded-sm text-sm font-medium" style={{ background: "#EF444415", color: "#EF4444", border: "1px solid #EF444433" }}>
                <Trash2 className="w-4 h-4" /> Workspace-Daten löschen
              </button>
            </div>
            <p className="text-[10px] mt-4" style={{ color: "var(--text-muted)" }}>
              Privacy by Design & Default · Datenminimierung · Zweckbindung · Widerruf so einfach wie Einwilligung · HTTPS/TLS überall · lokale Schrift- und Asset-Hosting.
            </p>
          </Panel>
        </motion.div>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, onBlur, testId }) {
  return (
    <div>
      <Overline className="mb-2">{label}</Overline>
      <input data-testid={testId} value={value} onChange={(e) => onChange(e.target.value)} onBlur={(e) => onBlur(e.target.value)}
        className="w-full h-11 px-4 rounded-sm text-sm bg-transparent border outline-none focus:border-[var(--border-active)]"
        style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)", background: "var(--bg-app)" }} />
    </div>
  );
}

function ToggleRow({ icon: Icon, label, value, onChange, testId }) {
  return (
    <div className="flex items-center justify-between py-3 border-b last:border-0" style={{ borderColor: "var(--border-subtle)" }}>
      <div className="flex items-center gap-3">
        <Icon className="w-4 h-4" style={{ color: "var(--text-muted)" }} />
        <span className="text-sm" style={{ color: "var(--text-secondary)" }}>{label}</span>
      </div>
      <Switch data-testid={testId} checked={value} onCheckedChange={onChange} />
    </div>
  );
}

function RetentionRow({ label, value, onChange, testId }) {
  const options = [30, 90, 180, 365];
  return (
    <div className="flex items-center justify-between py-3 border-b last:border-0" style={{ borderColor: "var(--border-subtle)" }}>
      <span className="text-sm" style={{ color: "var(--text-secondary)" }}>{label}</span>
      <div className="flex gap-1">
        {options.map((o) => (
          <button key={o} data-testid={`${testId}-${o}`} onClick={() => onChange(o)}
            className="px-2.5 py-1 rounded-sm text-xs font-mono transition-colors"
            style={{ background: value === o ? "var(--text-primary)" : "var(--bg-panel-hover)", color: value === o ? "var(--bg-app)" : "var(--text-muted)" }}>
            {o}T
          </button>
        ))}
      </div>
    </div>
  );
}
