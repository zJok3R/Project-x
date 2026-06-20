import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronDown, GitBranch, CircleDot, Lock, ArrowRight, Plus, X,
} from "lucide-react";
import { api } from "@/lib/api";
import { Panel, Overline, StateBadge, ProgressBar, PageHeader, stagger } from "@/components/primitives";
import { toast } from "sonner";

const PRIORITY = ["kritisch", "hoch", "mittel", "niedrig"];

export default function Missions() {
  const qc = useQueryClient();
  const { data: missions, isLoading } = useQuery({ queryKey: ["missions"], queryFn: api.missions });
  const [open, setOpen] = useState({});
  const [showNew, setShowNew] = useState(false);
  const [objective, setObjective] = useState("");
  const [priority, setPriority] = useState("hoch");

  const create = useMutation({
    mutationFn: () => api.decompose(objective, priority),
    onSuccess: () => {
      toast.success("Mission erstellt & delegiert");
      setObjective(""); setShowNew(false);
      qc.invalidateQueries({ queryKey: ["missions"] });
    },
  });

  if (isLoading || !missions) return <div className="h-96 shimmer rounded-sm" />;

  return (
    <div>
      <PageHeader
        overline="Delegationsmodell"
        title="Missionen & Aufgaben"
        description="Ziele werden in strukturierte Missionen und Subtasks zerlegt. Delegationsketten zeigen, welcher Agent welche Arbeit besitzt."
        action={
          <button data-testid="open-new-mission" onClick={() => setShowNew(true)}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-sm text-sm font-medium transition-transform hover:-translate-y-0.5"
            style={{ background: "var(--text-primary)", color: "var(--bg-app)" }}>
            <Plus className="w-4 h-4" /> Ziel zerlegen
          </button>
        }
      />

      <AnimatePresence>
        {showNew && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden mb-6">
            <Panel className="p-6">
              <div className="flex items-center justify-between mb-4">
                <Overline>Neues Ziel — Planner zerlegt automatisch</Overline>
                <button onClick={() => setShowNew(false)} data-testid="close-new-mission"><X className="w-4 h-4" style={{ color: "var(--text-muted)" }} /></button>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <input data-testid="new-mission-input" value={objective} onChange={(e) => setObjective(e.target.value)}
                  placeholder="z. B. Onboarding-Flow für Enterprise automatisieren"
                  className="flex-1 h-11 px-4 rounded-sm text-sm bg-transparent border outline-none focus:border-[var(--border-active)]"
                  style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)", background: "var(--bg-app)" }} />
                <select data-testid="new-mission-priority" value={priority} onChange={(e) => setPriority(e.target.value)}
                  className="h-11 px-3 rounded-sm text-sm border outline-none" style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)", background: "var(--bg-app)" }}>
                  {PRIORITY.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
                <button data-testid="submit-new-mission" disabled={!objective.trim() || create.isPending} onClick={() => create.mutate()}
                  className="h-11 px-5 rounded-sm text-sm font-medium disabled:opacity-40" style={{ background: "var(--text-primary)", color: "var(--bg-app)" }}>
                  {create.isPending ? "Zerlege…" : "Erstellen"}
                </button>
              </div>
            </Panel>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-4">
        {missions.map((m, i) => (
          <motion.div key={m.id} {...stagger(i)}>
            <Panel className="overflow-hidden" data-testid={`mission-${m.id}`}>
              <button onClick={() => setOpen((o) => ({ ...o, [m.id]: !o[m.id] }))}
                data-testid={`mission-toggle-${m.id}`}
                className="w-full flex items-center gap-4 p-5 text-left panel-hover">
                <ChevronDown className="w-4 h-4 transition-transform shrink-0"
                  style={{ color: "var(--text-muted)", transform: open[m.id] ? "rotate(0deg)" : "rotate(-90deg)" }} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="font-head text-base font-medium truncate" style={{ color: "var(--text-primary)" }}>{m.objective}</span>
                    <StateBadge status={m.priority} />
                  </div>
                  <div className="flex items-center gap-3">
                    <ProgressBar value={m.progress} className="max-w-xs" />
                    <span className="text-xs font-mono" style={{ color: "var(--text-muted)" }}>{m.progress}%</span>
                  </div>
                </div>
                <div className="hidden sm:flex flex-col items-end gap-2 shrink-0">
                  <StateBadge status={m.status} />
                  <span className="text-[10px] flex items-center gap-1" style={{ color: "var(--text-muted)" }}>
                    <GitBranch className="w-3 h-3" /> {m.owner_role}
                  </span>
                </div>
              </button>

              <AnimatePresence>
                {open[m.id] && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden border-t" style={{ borderColor: "var(--border-subtle)" }}>
                    <div className="p-5 pl-12">
                      <Overline className="mb-4">Zerlegungsbaum & Delegationskette</Overline>
                      <div className="space-y-1">
                        {m.tasks.map((t, ti) => (
                          <div key={t.id} className="flex items-center gap-3 relative" data-testid={`task-${t.id}`}>
                            <div className="flex flex-col items-center">
                              <CircleDot className="w-4 h-4 shrink-0" style={{ color: statusColor(t.status) }} />
                              {ti < m.tasks.length - 1 && <div className="w-px h-6" style={{ background: "var(--border-subtle)" }} />}
                            </div>
                            <div className="flex-1 flex items-center justify-between gap-3 py-1.5">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-sm truncate" style={{ color: "var(--text-secondary)" }}>{t.title}</span>
                                {t.approval_state === "erforderlich" && (
                                  <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-sm" style={{ background: "#F59E0B22", color: "#F59E0B" }}>
                                    <Lock className="w-2.5 h-2.5" /> Freigabe
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-3 shrink-0">
                                <span className="text-[10px] font-mono flex items-center gap-1" style={{ color: "var(--text-muted)" }}>
                                  <ArrowRight className="w-3 h-3" /> {t.owner_role}
                                </span>
                                <StateBadge status={t.status} />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-2 mt-5 pt-4 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                        <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>Aktiver Kontext:</span>
                        {m.active_context.map((c) => (
                          <span key={c} className="text-[10px] px-2 py-0.5 rounded-sm font-mono" style={{ background: "var(--bg-panel-hover)", color: "var(--text-secondary)" }}>{c}</span>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </Panel>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function statusColor(s) {
  return { abgeschlossen: "#22C55E", "in Ausführung": "#3B82F6", blockiert: "#EF4444", offen: "#71717A" }[s] || "#71717A";
}
