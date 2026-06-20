import React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check, X, Edit3, Split, Square, RotateCw, Cpu, Brain, Wrench, ShieldAlert, FileOutput, AlertTriangle, Hand,
} from "lucide-react";
import { api } from "@/lib/api";
import { Panel, Overline, StateBadge, ProgressBar, PageHeader } from "@/components/primitives";
import { toast } from "sonner";

const TYPE_META = {
  decision: { icon: Brain, color: "#3B82F6", label: "Entscheidung" },
  tool: { icon: Wrench, color: "#A1A1AA", label: "Werkzeug" },
  handoff: { icon: Split, color: "#8B5CF6", label: "Übergabe" },
  approval: { icon: ShieldAlert, color: "#F59E0B", label: "Freigabe" },
  exception: { icon: AlertTriangle, color: "#EF4444", label: "Ausnahme" },
  output: { icon: FileOutput, color: "#22C55E", label: "Ausgabe" },
  intervention: { icon: Hand, color: "#F59E0B", label: "Eingriff" },
};

const CONTROLS = [
  { action: "approve", label: "Freigeben", icon: Check, color: "#22C55E" },
  { action: "reject", label: "Ablehnen", icon: X, color: "#EF4444" },
  { action: "edit", label: "Kontext bearbeiten", icon: Edit3, color: "#3B82F6" },
  { action: "reroute", label: "Umleiten", icon: Split, color: "#8B5CF6" },
  { action: "stop", label: "Stoppen", icon: Square, color: "#EF4444" },
  { action: "retry", label: "Wiederholen", icon: RotateCw, color: "#F59E0B" },
];

export default function Execution() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["execution"], queryFn: api.execution, refetchInterval: 8000 });

  const intervene = useMutation({
    mutationFn: ({ action, note }) => api.intervene(action, note),
    onSuccess: (_, v) => { toast.success("Eingriff protokolliert", { description: v.action }); qc.invalidateQueries({ queryKey: ["execution"] }); },
  });

  if (isLoading || !data) return <div className="h-96 shimmer rounded-sm" />;

  return (
    <div>
      <PageHeader overline="Echtzeit-Betrieb"
        title="Ausführungsansicht"
        description="Schritt-für-Schritt Timeline der Agentenaktionen, Entscheidungen, Werkzeuge, Freigaben und Ausnahmen — mit menschlichen Eingriffsmöglichkeiten." />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          <Panel className="p-6">
            <div className="flex items-center justify-between mb-5">
              <Overline>Live-Timeline</Overline>
              <span className="inline-flex items-center gap-1.5 text-xs" style={{ color: "#22C55E" }}>
                <span className="w-1.5 h-1.5 rounded-full live-dot" style={{ background: "#22C55E" }} /> Live
              </span>
            </div>
            <div className="relative">
              <div className="absolute left-[15px] top-1 bottom-1 w-px" style={{ background: "var(--border-subtle)" }} />
              <AnimatePresence initial={false}>
                {data.timeline.map((e, i) => {
                  const meta = TYPE_META[e.type] || TYPE_META.tool;
                  const Icon = meta.icon;
                  return (
                    <motion.div key={e.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i * 0.03, 0.4) }}
                      className="relative flex gap-4 pb-5" data-testid={`timeline-${e.id}`}>
                      <div className="w-8 h-8 rounded-sm shrink-0 flex items-center justify-center z-10"
                        style={{ background: "var(--bg-panel)", border: `1px solid ${meta.color}40` }}>
                        <Icon className="w-4 h-4" style={{ color: meta.color }} strokeWidth={1.6} />
                      </div>
                      <div className="flex-1 min-w-0 pt-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded-sm" style={{ background: `${meta.color}1A`, color: meta.color }}>{meta.label}</span>
                          <span className="text-xs font-medium font-mono" style={{ color: "var(--text-primary)" }}>{e.agent}</span>
                          <span className="text-[10px] font-mono ml-auto" style={{ color: "var(--text-muted)" }}>
                            {new Date(e.at).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                          </span>
                        </div>
                        <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>{e.message}</p>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel className="p-6">
            <Overline className="mb-4">Aktive Ausführungen</Overline>
            <div className="space-y-3">
              {data.active_missions.map((m) => (
                <div key={m.id} className="panel p-3" data-testid={`exec-mission-${m.id}`}>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-medium leading-snug" style={{ color: "var(--text-primary)" }}>{m.objective}</span>
                    <StateBadge status={m.status} />
                  </div>
                  <ProgressBar value={m.progress} />
                  <div className="flex items-center gap-1.5 mt-2 text-[10px]" style={{ color: "var(--text-muted)" }}>
                    <Cpu className="w-3 h-3" /> {m.owner_role} · {m.progress}%
                  </div>
                </div>
              ))}
            </div>
          </Panel>

          <Panel className="p-6">
            <Overline className="mb-4">Menschliche Eingriffe</Overline>
            <div className="grid grid-cols-2 gap-2">
              {CONTROLS.map((c) => (
                <button key={c.action} data-testid={`intervene-${c.action}`} disabled={intervene.isPending}
                  onClick={() => intervene.mutate({ action: c.action })}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-sm text-xs font-medium panel panel-hover transition-transform hover:-translate-y-0.5">
                  <c.icon className="w-3.5 h-3.5" style={{ color: c.color }} />
                  <span style={{ color: "var(--text-secondary)" }}>{c.label}</span>
                </button>
              ))}
            </div>
            <p className="text-[10px] mt-4" style={{ color: "var(--text-muted)" }}>
              Hochriskante Aktionen erfordern explizite menschliche Freigabe. Alle Eingriffe werden auditierbar protokolliert.
            </p>
          </Panel>
        </div>
      </div>
    </div>
  );
}
