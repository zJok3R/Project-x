import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

export const STATUS_COLORS = {
  // agent
  aktiv: "#22C55E",
  bereit: "#3B82F6",
  wartet: "#F59E0B",
  pausiert: "#71717A",
  // mission / workflow
  "in Ausführung": "#3B82F6",
  "wartet auf Freigabe": "#F59E0B",
  blockiert: "#EF4444",
  abgeschlossen: "#22C55E",
  running: "#3B82F6",
  queued: "#A1A1AA",
  waiting: "#F59E0B",
  failed: "#EF4444",
  completed: "#22C55E",
  // task
  offen: "#71717A",
  // approvals
  ausstehend: "#F59E0B",
  freigegeben: "#22C55E",
  abgelehnt: "#EF4444",
  // priority
  kritisch: "#EF4444",
  hoch: "#F59E0B",
  mittel: "#3B82F6",
  niedrig: "#71717A",
};

const STATUS_LABELS = {
  running: "läuft",
  queued: "in Warteschlange",
  waiting: "wartet",
  failed: "fehlgeschlagen",
  completed: "abgeschlossen",
};

export function Overline({ children, className = "" }) {
  return <div className={`overline ${className}`}>{children}</div>;
}

export function Panel({ children, className = "", hover = false, ...props }) {
  return (
    <div className={`panel ${hover ? "panel-hover" : ""} ${className}`} {...props}>
      {children}
    </div>
  );
}

export function StateBadge({ status, testId }) {
  const color = STATUS_COLORS[status] || "#71717A";
  const label = STATUS_LABELS[status] || status;
  return (
    <span
      data-testid={testId}
      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-xs font-medium font-mono"
      style={{ color, background: `${color}1A`, border: `1px solid ${color}33` }}
    >
      <span className="w-1.5 h-1.5 rounded-full live-dot" style={{ background: color }} />
      {label}
    </span>
  );
}

export function Counter({ value, duration = 1100, suffix = "", className = "" }) {
  const [display, setDisplay] = useState(0);
  const ref = useRef();
  useEffect(() => {
    const start = performance.now();
    const from = 0;
    const animate = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(from + (value - from) * eased));
      if (p < 1) ref.current = requestAnimationFrame(animate);
    };
    ref.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(ref.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- locals (animate/eased) are recreated each run; only value/duration should retrigger
  }, [value, duration]);
  return (
    <span className={className}>
      {display}
      {suffix}
    </span>
  );
}

export function MetricTile({ label, value, suffix = "", icon: Icon, sub, testId, accent }) {
  return (
    <Panel hover className="p-5 relative overflow-hidden" data-testid={testId}>
      <div className="flex items-start justify-between">
        <Overline>{label}</Overline>
        {Icon && (
          <Icon className="w-4 h-4" style={{ color: accent || "var(--text-muted)" }} strokeWidth={1.6} />
        )}
      </div>
      <div className="mt-4 font-head text-3xl font-light tracking-tight" style={{ color: "var(--text-primary)" }}>
        {typeof value === "number" ? <Counter value={value} suffix={suffix} /> : value}
      </div>
      {sub && <div className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>{sub}</div>}
    </Panel>
  );
}

export function ProgressBar({ value, color = "var(--text-primary)", className = "" }) {
  return (
    <div className={`h-1 w-full rounded-full overflow-hidden ${className}`} style={{ background: "var(--border-subtle)" }}>
      <motion.div
        className="h-full rounded-full"
        style={{ background: color }}
        initial={{ width: 0 }}
        animate={{ width: `${value}%` }}
        transition={{ duration: 0.9, ease: "easeOut" }}
      />
    </div>
  );
}

export function PageHeader({ overline, title, description, action }) {
  return (
    <div className="flex items-end justify-between flex-wrap gap-4 mb-8">
      <div>
        <Overline className="mb-2">{overline}</Overline>
        <h1 className="font-head text-3xl sm:text-4xl font-light tracking-tight" style={{ color: "var(--text-primary)" }}>
          {title}
        </h1>
        {description && (
          <p className="mt-2 text-sm max-w-2xl" style={{ color: "var(--text-secondary)" }}>{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}

export const pageMotion = {
  initial: { opacity: 0, y: 12, filter: "blur(6px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: { opacity: 0, y: -8, filter: "blur(4px)" },
  transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
};

export function stagger(i) {
  return {
    initial: { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.5, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] },
  };
}
