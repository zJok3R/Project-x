import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Cpu, ArrowUpRight, Wrench } from "lucide-react";
import { api } from "@/lib/api";
import { Panel, Overline, StateBadge, ProgressBar, PageHeader, Counter, stagger } from "@/components/primitives";

const FILTERS = ["alle", "aktiv", "bereit", "wartet", "pausiert"];

export default function Agents() {
  const { data: agents, isLoading } = useQuery({ queryKey: ["agents"], queryFn: api.agents });
  const [filter, setFilter] = useState("alle");

  if (isLoading || !agents) return <div className="h-96 shimmer rounded-sm" />;
  const list = filter === "alle" ? agents : agents.filter((a) => a.status === filter);

  return (
    <div>
      <PageHeader
        overline="Registry"
        title="Agenten"
        description="Spezialisierte Agenten mit Rolle, Vertrauen, Auslastung und Werkzeugen. Steuere Aktivierung, Scope und Eskalation."
        action={
          <div className="flex gap-1 p-1 rounded-sm" style={{ background: "var(--bg-panel)", border: "1px solid var(--border-subtle)" }}>
            {FILTERS.map((f) => (
              <button key={f} data-testid={`agent-filter-${f}`} onClick={() => setFilter(f)}
                className="px-3 py-1.5 rounded-sm text-xs font-medium capitalize transition-colors"
                style={{ background: filter === f ? "var(--text-primary)" : "transparent", color: filter === f ? "var(--bg-app)" : "var(--text-secondary)" }}>
                {f}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {list.map((a, i) => (
          <motion.div key={a.id} {...stagger(i)}>
            <Link to={`/agents/${a.id}`} data-testid={`agent-card-${a.id}`}>
              <Panel hover className="p-5 h-full">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-sm flex items-center justify-center relative"
                      style={{ background: `${a.color}1A`, border: `1px solid ${a.color}40` }}>
                      <Cpu className="w-5 h-5" style={{ color: a.color }} strokeWidth={1.6} />
                    </div>
                    <div>
                      <div className="font-head text-base font-medium" style={{ color: "var(--text-primary)" }}>{a.name}</div>
                      <div className="text-xs" style={{ color: "var(--text-muted)" }}>{a.role}</div>
                    </div>
                  </div>
                  <StateBadge status={a.status} />
                </div>

                <p className="text-xs mb-4 leading-relaxed" style={{ color: "var(--text-secondary)" }}>{a.specialization}</p>

                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <Overline className="mb-1">Vertrauen</Overline>
                    <div className="font-head text-lg" style={{ color: "var(--text-primary)" }}><Counter value={a.trust} suffix="%" /></div>
                    <ProgressBar value={a.trust} color={a.color} className="mt-1" />
                  </div>
                  <div>
                    <Overline className="mb-1">Auslastung</Overline>
                    <div className="font-head text-lg" style={{ color: "var(--text-primary)" }}><Counter value={a.utilization} suffix="%" /></div>
                    <ProgressBar value={a.utilization} className="mt-1" />
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <Wrench className="w-3 h-3" style={{ color: "var(--text-muted)" }} />
                  {a.tools.slice(0, 3).map((t) => (
                    <span key={t} className="text-[10px] px-2 py-0.5 rounded-sm font-mono"
                      style={{ background: "var(--bg-panel-hover)", color: "var(--text-secondary)" }}>{t}</span>
                  ))}
                </div>

                <div className="flex items-center justify-between mt-4 pt-4 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                  <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>{a.tasks_completed} Tasks · {a.success_rate}% Erfolg</span>
                  <ArrowUpRight className="w-4 h-4" style={{ color: "var(--text-muted)" }} />
                </div>
              </Panel>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
