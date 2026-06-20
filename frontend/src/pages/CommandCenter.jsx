import React from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import {
  Users, Target, Workflow, ShieldAlert, Zap, Gauge, ArrowUpRight, Plus, Send, Activity,
} from "lucide-react";
import { api } from "@/lib/api";
import {
  Panel, Overline, MetricTile, StateBadge, ProgressBar, PageHeader, Counter, stagger,
} from "@/components/primitives";
import AgentCore from "@/components/AgentCore";
import { toast } from "sonner";

const PRIORITY = ["kritisch", "hoch", "mittel", "niedrig"];

export default function CommandCenter({ refetchRight }) {
  const { data, isLoading, refetch } = useQuery({ queryKey: ["command-center"], queryFn: api.commandCenter });
  const [objective, setObjective] = React.useState("");
  const [priority, setPriority] = React.useState("hoch");

  const decompose = useMutation({
    mutationFn: () => api.decompose(objective, priority),
    onSuccess: (m) => {
      toast.success("Mission delegiert", { description: `Planner hat ${m.tasks.length} Subtasks erzeugt.` });
      setObjective("");
      refetch();
      refetchRight?.();
    },
  });

  if (isLoading || !data) return <Skeleton />;
  const m = data.metrics;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
      <PageHeader
        overline="Kommandozentrale"
        title="Operativer Überblick"
        description="Zentrale Steuerung für Prioritäten, aktive Missionen, Freigaben und Agentengesundheit."
        action={
          <Link to="/missions" data-testid="header-new-mission"
            className="inline-flex items-center gap-2 h-10 px-4 rounded-sm text-sm font-medium transition-transform hover:-translate-y-0.5"
            style={{ background: "var(--text-primary)", color: "var(--bg-app)" }}>
            <Plus className="w-4 h-4" /> Neue Mission
          </Link>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: "Aktive Agenten", value: m.active_agents, suffix: `/${m.total_agents}`, icon: Users, accent: "#22C55E" },
          { label: "Aktive Missionen", value: m.active_missions, icon: Target, accent: "#3B82F6" },
          { label: "Offene Freigaben", value: m.pending_approvals, icon: ShieldAlert, accent: "#F59E0B" },
          { label: "Ø Vertrauen", value: m.avg_trust, suffix: "%", icon: Gauge, accent: "#A1A1AA" },
        ].map((t, i) => (
          <motion.div key={t.label} {...stagger(i)}>
            <MetricTile {...t} testId={`metric-${i}`} />
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Agent Core + delegate */}
        <motion.div {...stagger(0)} className="xl:col-span-2">
          <Panel className="p-6 overflow-hidden relative">
            <div className="flex items-center justify-between mb-2">
              <div>
                <Overline>Agent Core</Overline>
                <div className="font-head text-lg font-light mt-1" style={{ color: "var(--text-primary)" }}>
                  Orchestrierungs-Cluster
                </div>
              </div>
              <div className="text-right">
                <div className="font-head text-2xl font-light" style={{ color: "var(--text-primary)" }}>
                  <Counter value={m.delegated_ratio} suffix="%" />
                </div>
                <Overline>delegierte Arbeit</Overline>
              </div>
            </div>
            <AgentCore agents={data.agents} height={300} />
            <div className="grid grid-cols-3 gap-3 mt-2">
              <div className="text-center"><div className="font-head text-xl" style={{ color: "var(--text-primary)" }}><Counter value={m.automation_rate} suffix="%" /></div><Overline>Automatisierung</Overline></div>
              <div className="text-center"><div className="font-head text-xl" style={{ color: "var(--text-primary)" }}><Counter value={m.running_workflows} /></div><Overline>laufende Flows</Overline></div>
              <div className="text-center"><div className="font-head text-xl" style={{ color: "var(--text-primary)" }}><Counter value={data.agents.length} /></div><Overline>Agenten</Overline></div>
            </div>
          </Panel>

          <Panel className="p-6 mt-6">
            <Overline className="mb-4">Schnell delegieren</Overline>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                data-testid="delegate-objective-input"
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                placeholder="Ziel beschreiben — Planner zerlegt es in Missionen…"
                className="flex-1 h-11 px-4 rounded-sm text-sm bg-transparent border outline-none focus:border-[var(--border-active)]"
                style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)", background: "var(--bg-app)" }}
              />
              <select data-testid="delegate-priority-select" value={priority} onChange={(e) => setPriority(e.target.value)}
                className="h-11 px-3 rounded-sm text-sm border outline-none"
                style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)", background: "var(--bg-app)" }}>
                {PRIORITY.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
              <button
                data-testid="delegate-submit-button"
                disabled={!objective.trim() || decompose.isPending}
                onClick={() => decompose.mutate()}
                className="h-11 px-5 rounded-sm text-sm font-medium inline-flex items-center justify-center gap-2 disabled:opacity-40 transition-transform hover:-translate-y-0.5"
                style={{ background: "var(--text-primary)", color: "var(--bg-app)" }}>
                <Send className="w-4 h-4" /> {decompose.isPending ? "Zerlege…" : "Delegieren"}
              </button>
            </div>
          </Panel>
        </motion.div>

        {/* Priority queue */}
        <motion.div {...stagger(1)} className="space-y-6">
          <Panel className="p-6">
            <div className="flex items-center justify-between mb-4">
              <Overline>Prioritäten-Queue</Overline>
              <Zap className="w-4 h-4" style={{ color: "var(--text-muted)" }} />
            </div>
            <div className="space-y-3">
              {data.priority_queue.map((mi) => (
                <Link to="/missions" key={mi.id} className="block panel panel-hover p-3" data-testid={`pq-${mi.id}`}>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="text-xs font-medium leading-snug" style={{ color: "var(--text-primary)" }}>{mi.objective}</span>
                    <StateBadge status={mi.priority} />
                  </div>
                  <ProgressBar value={mi.progress} />
                  <div className="flex items-center justify-between mt-2 text-[10px]" style={{ color: "var(--text-muted)" }}>
                    <span>{mi.owner_role}</span><span>{mi.progress}%</span>
                  </div>
                </Link>
              ))}
            </div>
          </Panel>

          <Panel className="p-6">
            <Overline className="mb-4">Live-Agentenstatus</Overline>
            <div className="space-y-3">
              {data.agents.slice(0, 5).map((a) => (
                <div key={a.id} className="flex items-center gap-3">
                  <span className="w-2 h-2 rounded-full" style={{ background: a.color }} />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium truncate" style={{ color: "var(--text-primary)" }}>{a.name} · <span style={{ color: "var(--text-muted)" }}>{a.role}</span></div>
                  </div>
                  <StateBadge status={a.status} />
                </div>
              ))}
            </div>
          </Panel>
        </motion.div>
      </div>
    </motion.div>
  );
}

function Skeleton() {
  return (
    <div className="space-y-4">
      <div className="h-12 w-64 shimmer rounded-sm" />
      <div className="grid grid-cols-4 gap-4">{[0, 1, 2, 3].map((i) => <div key={i} className="h-28 shimmer rounded-sm" />)}</div>
      <div className="h-96 shimmer rounded-sm" />
    </div>
  );
}
