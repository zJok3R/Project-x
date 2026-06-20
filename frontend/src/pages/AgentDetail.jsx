import React from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft, Cpu, Wrench, ShieldCheck, GitBranch, Clock, Target,
} from "lucide-react";
import {
  LineChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis, AreaChart, Area,
} from "recharts";
import { api } from "@/lib/api";
import { Panel, Overline, StateBadge, ProgressBar, Counter, stagger } from "@/components/primitives";

export default function AgentDetail() {
  const { id } = useParams();
  const { data, isLoading } = useQuery({ queryKey: ["agent", id], queryFn: () => api.agent(id) });

  if (isLoading || !data) return <div className="h-96 shimmer rounded-sm" />;
  const a = data.agent;
  const trend = a.perf_trend.map((v, i) => ({ i, v }));

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
      <Link to="/agents" data-testid="back-to-agents"
        className="inline-flex items-center gap-2 text-xs mb-6 transition-colors hover:opacity-70" style={{ color: "var(--text-secondary)" }}>
        <ArrowLeft className="w-4 h-4" /> Zurück zur Registry
      </Link>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <motion.div {...stagger(0)} className="xl:col-span-1 space-y-6">
          <Panel className="p-6">
            <div className="flex items-center gap-4 mb-5">
              <div className="w-16 h-16 rounded-sm flex items-center justify-center"
                style={{ background: `${a.color}1A`, border: `1px solid ${a.color}40` }}>
                <Cpu className="w-7 h-7" style={{ color: a.color }} strokeWidth={1.5} />
              </div>
              <div>
                <h1 className="font-head text-2xl font-light tracking-tight" style={{ color: "var(--text-primary)" }}>{a.name}</h1>
                <div className="text-sm" style={{ color: "var(--text-muted)" }}>{a.role}</div>
              </div>
            </div>
            <StateBadge status={a.status} testId="agent-detail-status" />
            <p className="text-sm mt-4 leading-relaxed" style={{ color: "var(--text-secondary)" }}>{a.specialization}</p>

            <div className="grid grid-cols-2 gap-4 mt-6">
              <Metric label="Vertrauen" value={a.trust} suffix="%" color={a.color} />
              <Metric label="Auslastung" value={a.utilization} suffix="%" />
              <Metric label="Erfolgsrate" value={a.success_rate} suffix="%" color="#22C55E" />
              <Metric label="Ø Durchlauf" value={a.avg_turnaround_min} suffix=" min" />
            </div>
          </Panel>

          <Panel className="p-6">
            <Overline className="mb-3 flex items-center gap-2"><Wrench className="w-3 h-3" /> Erlaubte Werkzeuge</Overline>
            <div className="flex flex-wrap gap-2">
              {a.tools.map((t) => (
                <span key={t} className="text-xs px-2.5 py-1 rounded-sm font-mono"
                  style={{ background: "var(--bg-panel-hover)", color: "var(--text-secondary)" }}>{t}</span>
              ))}
            </div>
            <div className="mt-5 space-y-3 text-xs">
              <Row icon={ShieldCheck} label="Berechtigungen" value={a.permissions.join(", ")} />
              <Row icon={GitBranch} label="Scope" value={a.scope} />
              <Row icon={Target} label="Eskalation" value={a.escalation} />
              <Row icon={Clock} label="Letzte Aktivität" value={new Date(a.last_activity).toLocaleString("de-DE")} />
            </div>
          </Panel>
        </motion.div>

        <motion.div {...stagger(1)} className="xl:col-span-2 space-y-6">
          <Panel className="p-6">
            <Overline className="mb-4">Performance-Trend</Overline>
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={trend}>
                <defs>
                  <linearGradient id="ag" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={a.color} stopOpacity={0.4} />
                    <stop offset="100%" stopColor={a.color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="i" hide />
                <YAxis hide domain={[60, 100]} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="v" stroke={a.color} strokeWidth={2} fill="url(#ag)" />
              </AreaChart>
            </ResponsiveContainer>
          </Panel>

          <Panel className="p-6">
            <Overline className="mb-4">Zugewiesene Missionen</Overline>
            <div className="space-y-3">
              {data.missions.map((m) => (
                <div key={m.id} className="panel p-3" data-testid={`agent-mission-${m.id}`}>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-medium" style={{ color: "var(--text-primary)" }}>{m.objective}</span>
                    <StateBadge status={m.status} />
                  </div>
                  <ProgressBar value={m.progress} color={a.color} />
                </div>
              ))}
              {data.missions.length === 0 && <div className="text-xs" style={{ color: "var(--text-muted)" }}>Keine aktiven Missionen.</div>}
            </div>
          </Panel>

          <Panel className="p-6">
            <Overline className="mb-4">Letzte Aktionen</Overline>
            <div className="space-y-3">
              {data.activity.length === 0 && <div className="text-xs" style={{ color: "var(--text-muted)" }}>Keine protokollierten Aktionen.</div>}
              {data.activity.map((e) => (
                <div key={e.id} className="flex gap-3 text-xs items-start">
                  <span className="font-mono shrink-0" style={{ color: "var(--text-muted)" }}>{new Date(e.at).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}</span>
                  <span style={{ color: "var(--text-secondary)" }}>{e.message}</span>
                </div>
              ))}
            </div>
          </Panel>
        </motion.div>
      </div>
    </motion.div>
  );
}

const tooltipStyle = {
  background: "var(--bg-panel)", border: "1px solid var(--border-active)",
  borderRadius: "4px", fontSize: "12px", color: "var(--text-primary)",
};

function Metric({ label, value, suffix, color }) {
  return (
    <div>
      <Overline className="mb-1">{label}</Overline>
      <div className="font-head text-2xl font-light" style={{ color: color || "var(--text-primary)" }}>
        <Counter value={value} suffix={suffix} />
      </div>
    </div>
  );
}

function Row({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-2">
      <Icon className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: "var(--text-muted)" }} />
      <div>
        <span style={{ color: "var(--text-muted)" }}>{label}: </span>
        <span style={{ color: "var(--text-secondary)" }}>{value}</span>
      </div>
    </div>
  );
}
