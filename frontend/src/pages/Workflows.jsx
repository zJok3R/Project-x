import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Play, Zap, GitCommit, Diamond, ShieldCheck, FileOutput, Cpu, History, RotateCw,
} from "lucide-react";
import { api } from "@/lib/api";
import { Panel, Overline, StateBadge, PageHeader, stagger } from "@/components/primitives";
import { toast } from "sonner";

const STEP_ICON = { trigger: Zap, agent: Cpu, condition: Diamond, approval: ShieldCheck, output: FileOutput };

export default function Workflows() {
  const qc = useQueryClient();
  const { data: workflows, isLoading } = useQuery({ queryKey: ["workflows"], queryFn: api.workflows });
  const [selected, setSelected] = useState(null);

  const sel = selected || (workflows && workflows[0]);
  const { data: detail } = useQuery({
    queryKey: ["workflow", sel?.id], queryFn: () => api.workflow(sel.id), enabled: !!sel?.id,
  });

  const run = useMutation({
    mutationFn: (id) => api.runWorkflow(id),
    onSuccess: () => { toast.success("Workflow gestartet", { description: "Ausführung läuft." }); qc.invalidateQueries({ queryKey: ["workflows"] }); },
  });

  if (isLoading || !workflows) return <div className="h-96 shimmer rounded-sm" />;

  return (
    <div>
      <PageHeader overline="Automatisierung"
        title="Workflows"
        description="Visuelle Ausführungsgraphen mit Triggern, Bedingungen, Agenten-Übergaben, Retries und Freigaben. Versioniert und auditierbar." />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="space-y-3">
          {workflows.map((w, i) => (
            <motion.div key={w.id} {...stagger(i)}>
              <button data-testid={`workflow-item-${w.id}`} onClick={() => setSelected(w)}
                className="w-full text-left panel panel-hover p-4"
                style={{ borderColor: sel?.id === w.id ? "var(--border-active)" : "var(--border-subtle)" }}>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-head text-sm font-medium" style={{ color: "var(--text-primary)" }}>{w.name}</span>
                  <StateBadge status={w.status} />
                </div>
                <div className="flex items-center justify-between text-[10px]" style={{ color: "var(--text-muted)" }}>
                  <span className="font-mono">{w.trigger}</span>
                  <span className="font-mono">{w.version} · {w.success_rate}% Erfolg</span>
                </div>
              </button>
            </motion.div>
          ))}
        </div>

        <div className="xl:col-span-2">
          {detail && (
            <motion.div key={detail.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
              <Panel className="p-6 mb-6">
                <div className="flex items-start justify-between mb-6 flex-wrap gap-3">
                  <div>
                    <h2 className="font-head text-xl font-light tracking-tight" style={{ color: "var(--text-primary)" }}>{detail.name}</h2>
                    <div className="flex items-center gap-3 mt-2 text-xs" style={{ color: "var(--text-muted)" }}>
                      <span className="font-mono">{detail.version}</span><span>·</span>
                      <span>{detail.runs_total} Läufe</span><span>·</span>
                      <span>Ø {detail.avg_duration_min} min</span>
                    </div>
                  </div>
                  <button data-testid="run-workflow-button" disabled={run.isPending} onClick={() => run.mutate(detail.id)}
                    className="inline-flex items-center gap-2 h-10 px-4 rounded-sm text-sm font-medium transition-transform hover:-translate-y-0.5"
                    style={{ background: "var(--text-primary)", color: "var(--bg-app)" }}>
                    <Play className="w-4 h-4" /> Ausführen
                  </button>
                </div>

                {/* node graph */}
                <Overline className="mb-4">Ausführungsgraph</Overline>
                <div className="flex items-center gap-2 overflow-x-auto pb-3">
                  {detail.steps.map((s, idx) => {
                    const Icon = STEP_ICON[s.type] || GitCommit;
                    const color = { trigger: "#3B82F6", approval: "#F59E0B", output: "#22C55E", condition: "#A1A1AA", agent: "#FFFFFF" }[s.type];
                    return (
                      <React.Fragment key={s.id}>
                        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: idx * 0.08 }}
                          className="shrink-0 w-28 panel p-3 text-center" data-testid={`wf-step-${idx}`}>
                          <div className="w-9 h-9 mx-auto rounded-sm flex items-center justify-center mb-2"
                            style={{ background: "var(--bg-panel-hover)", border: `1px solid ${color}40` }}>
                            <Icon className="w-4 h-4" style={{ color: color === "#FFFFFF" ? "var(--text-primary)" : color }} strokeWidth={1.6} />
                          </div>
                          <div className="text-[10px] uppercase tracking-wider mb-1" style={{ color: "var(--text-muted)" }}>{s.type}</div>
                          <div className="text-xs font-medium truncate" style={{ color: "var(--text-primary)" }}>{s.label}</div>
                        </motion.div>
                        {idx < detail.steps.length - 1 && (
                          <div className="shrink-0 w-6 h-px relative" style={{ background: "var(--border-active)" }}>
                            <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full" style={{ background: "var(--border-active)" }} />
                          </div>
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              </Panel>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Panel className="p-6">
                  <Overline className="mb-4 flex items-center gap-2"><History className="w-3 h-3" /> Versionsverlauf</Overline>
                  <div className="space-y-3">
                    {detail.versions.map((v) => (
                      <div key={`${v.version}-${v.at}`} className="flex items-center gap-3 text-xs">
                        <GitCommit className="w-3.5 h-3.5" style={{ color: "var(--text-muted)" }} />
                        <span className="font-mono" style={{ color: "var(--text-primary)" }}>{v.version}</span>
                        <span style={{ color: "var(--text-secondary)" }}>{v.note}</span>
                      </div>
                    ))}
                  </div>
                </Panel>
                <Panel className="p-6">
                  <Overline className="mb-4 flex items-center gap-2"><RotateCw className="w-3 h-3" /> Letzte Läufe</Overline>
                  <div className="space-y-2">
                    {detail.recent_runs?.map((r) => (
                      <div key={r.id} className="flex items-center justify-between text-xs">
                        <span className="font-mono" style={{ color: "var(--text-muted)" }}>{new Date(r.started_at).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span>
                        <span style={{ color: "var(--text-secondary)" }}>{r.duration_min} min</span>
                        <StateBadge status={r.status} />
                      </div>
                    ))}
                  </div>
                </Panel>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
