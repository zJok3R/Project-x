import React from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  TrendingUp, GitBranch, Zap, Clock, ShieldCheck, Gauge,
} from "lucide-react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  LineChart, Line, RadialBarChart, RadialBar, Legend,
} from "recharts";
import { api } from "@/lib/api";
import { Panel, Overline, MetricTile, PageHeader, stagger } from "@/components/primitives";

const tooltipStyle = {
  background: "var(--bg-panel)", border: "1px solid var(--border-active)",
  borderRadius: "4px", fontSize: "12px",
};
const axisStyle = { fontSize: 10, fill: "var(--text-muted)", fontFamily: "JetBrains Mono" };

export default function Analytics() {
  const { data, isLoading } = useQuery({ queryKey: ["analytics"], queryFn: api.analytics });
  if (isLoading || !data) return <div className="h-96 shimmer rounded-sm" />;
  const k = data.kpis;

  return (
    <div>
      <PageHeader overline="Operative Hebelwirkung"
        title="Analytics"
        description="Ausführungsqualität und Leverage: Delegationsquote, Automatisierungsrate, Freigabe-Engpässe, Durchlaufzeit und Vertrauenstrends." />

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
        <motion.div {...stagger(0)}><MetricTile label="Delegiert" value={k.delegated_ratio} suffix="%" icon={GitBranch} accent="#3B82F6" testId="kpi-delegated" /></motion.div>
        <motion.div {...stagger(1)}><MetricTile label="Automatisiert" value={k.automation_rate} suffix="%" icon={Zap} accent="#22C55E" testId="kpi-automation" /></motion.div>
        <motion.div {...stagger(2)}><MetricTile label="Missionserfolg" value={k.mission_success} suffix="%" icon={TrendingUp} accent="#F59E0B" testId="kpi-success" /></motion.div>
        <motion.div {...stagger(3)}><MetricTile label="Ø Durchlauf" value={k.avg_turnaround_min} suffix=" min" icon={Clock} accent="#A1A1AA" testId="kpi-turnaround" /></motion.div>
        <motion.div {...stagger(4)}><MetricTile label="Engpässe" value={k.approval_bottleneck} icon={ShieldCheck} accent="#EF4444" testId="kpi-bottleneck" /></motion.div>
        <motion.div {...stagger(5)}><MetricTile label="Ø Vertrauen" value={k.avg_trust} suffix="%" icon={Gauge} accent="#8B5CF6" testId="kpi-trust" /></motion.div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <motion.div {...stagger(0)} className="xl:col-span-2">
          <Panel className="p-6">
            <Overline className="mb-5">Durchsatz — delegiert vs. automatisiert vs. manuell</Overline>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={data.throughput} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                <XAxis dataKey="month" tick={axisStyle} axisLine={false} tickLine={false} />
                <YAxis tick={axisStyle} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--bg-panel-hover)" }} />
                <Bar dataKey="delegiert" fill="#3B82F6" radius={[2, 2, 0, 0]} />
                <Bar dataKey="automatisiert" fill="#22C55E" radius={[2, 2, 0, 0]} />
                <Bar dataKey="manuell" fill="#52525B" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Panel>
        </motion.div>

        <motion.div {...stagger(1)}>
          <Panel className="p-6 h-full">
            <Overline className="mb-5">Freigaben</Overline>
            <div className="space-y-4 mt-8">
              {[
                { label: "Freigegeben", value: data.approvals.freigegeben, color: "#22C55E" },
                { label: "Abgelehnt", value: data.approvals.abgelehnt, color: "#EF4444" },
                { label: "Ausstehend", value: data.approvals.ausstehend, color: "#F59E0B" },
              ].map((a) => (
                <div key={a.label}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs" style={{ color: "var(--text-secondary)" }}>{a.label}</span>
                    <span className="font-head text-sm" style={{ color: "var(--text-primary)" }}>{a.value}</span>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "var(--border-subtle)" }}>
                    <motion.div className="h-full" style={{ background: a.color }} initial={{ width: 0 }}
                      animate={{ width: `${(a.value / (data.approvals.freigegeben + data.approvals.abgelehnt + data.approvals.ausstehend)) * 100}%` }}
                      transition={{ duration: 1 }} />
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </motion.div>

        <motion.div {...stagger(2)} className="xl:col-span-2">
          <Panel className="p-6">
            <Overline className="mb-5">Vertrauens- & Erfolgstrend</Overline>
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={data.trust_trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                <XAxis dataKey="month" tick={axisStyle} axisLine={false} tickLine={false} />
                <YAxis tick={axisStyle} axisLine={false} tickLine={false} domain={[70, 100]} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line type="monotone" dataKey="trust" name="Vertrauen" stroke="#8B5CF6" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="erfolg" name="Erfolg" stroke="#22C55E" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </Panel>
        </motion.div>

        <motion.div {...stagger(3)}>
          <Panel className="p-6 h-full">
            <Overline className="mb-5">Agenten-Auslastung</Overline>
            <div className="space-y-3">
              {data.agent_utilization.map((a) => (
                <div key={a.name}>
                  <div className="flex items-center justify-between mb-1 text-xs">
                    <span style={{ color: "var(--text-primary)" }}>{a.name}</span>
                    <span className="font-mono" style={{ color: "var(--text-muted)" }}>{a.utilization}%</span>
                  </div>
                  <div className="h-1 rounded-full overflow-hidden" style={{ background: "var(--border-subtle)" }}>
                    <motion.div className="h-full" style={{ background: "var(--text-primary)" }} initial={{ width: 0 }} animate={{ width: `${a.utilization}%` }} transition={{ duration: 0.9 }} />
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </motion.div>
      </div>
    </div>
  );
}
