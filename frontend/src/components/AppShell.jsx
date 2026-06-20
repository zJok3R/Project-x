import React, { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutGrid, Users, Target, Workflow, Library, Activity, BarChart3, Settings,
  Search, Sun, Moon, ShieldCheck, Bell, ChevronRight, Cpu, CircleDot,
} from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { Overline, StateBadge } from "@/components/primitives";

const NAV = [
  { to: "/", label: "Kommandozentrale", icon: LayoutGrid, end: true, id: "command-center" },
  { to: "/agents", label: "Agenten", icon: Users, id: "agents" },
  { to: "/missions", label: "Missionen", icon: Target, id: "missions" },
  { to: "/workflows", label: "Workflows", icon: Workflow, id: "workflows" },
  { to: "/knowledge", label: "Wissen", icon: Library, id: "knowledge" },
  { to: "/execution", label: "Ausführung", icon: Activity, id: "execution" },
  { to: "/analytics", label: "Analytics", icon: BarChart3, id: "analytics" },
  { to: "/settings", label: "Einstellungen", icon: Settings, id: "settings" },
];

function Sidebar() {
  return (
    <aside
      className="hidden lg:flex flex-col w-60 shrink-0 border-r h-screen sticky top-0 z-30"
      style={{ background: "var(--bg-panel)", borderColor: "var(--border-subtle)" }}
      data-testid="sidebar"
    >
      <div className="h-16 flex items-center gap-3 px-6 border-b" style={{ borderColor: "var(--border-subtle)" }}>
        <div className="w-8 h-8 rounded-sm flex items-center justify-center" style={{ background: "var(--text-primary)" }}>
          <Cpu className="w-4 h-4" style={{ color: "var(--bg-app)" }} strokeWidth={2} />
        </div>
        <div>
          <div className="font-head text-sm font-semibold tracking-tight leading-none" style={{ color: "var(--text-primary)" }}>
            AgenticOS
          </div>
          <div className="text-[10px] tracking-[0.18em] uppercase mt-1" style={{ color: "var(--text-muted)" }}>
            Mission Control
          </div>
        </div>
      </div>

      <nav className="flex-1 py-5 px-3 space-y-0.5 overflow-y-auto">
        <Overline className="px-3 mb-3">Navigation</Overline>
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            data-testid={`nav-${item.id}`}
            className="group flex items-center gap-3 px-3 py-2.5 rounded-sm text-sm transition-all"
            style={({ isActive }) => ({
              color: isActive ? "var(--text-primary)" : "var(--text-secondary)",
              background: isActive ? "var(--bg-panel-hover)" : "transparent",
            })}
          >
            {({ isActive }) => (
              <>
                <item.icon className="w-[18px] h-[18px]" strokeWidth={1.6}
                  style={{ color: isActive ? "var(--text-primary)" : "var(--text-muted)" }} />
                <span className="font-medium">{item.label}</span>
                {isActive && (
                  <motion.span layoutId="nav-dot" className="ml-auto w-1.5 h-1.5 rounded-full"
                    style={{ background: "var(--text-primary)" }} />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t" style={{ borderColor: "var(--border-subtle)" }}>
        <div className="panel p-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold"
            style={{ background: "var(--bg-panel-hover)", color: "var(--text-primary)" }}>JD</div>
          <div className="min-w-0">
            <div className="text-xs font-medium truncate" style={{ color: "var(--text-primary)" }}>J. Decker</div>
            <div className="flex items-center gap-1 text-[10px]" style={{ color: "var(--text-muted)" }}>
              <ShieldCheck className="w-3 h-3" /> Owner · gesichert
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}

function TopStrip({ onToggleRight }) {
  const { theme, toggle } = useTheme();
  return (
    <header
      className="h-16 sticky top-0 z-20 glass border-b flex items-center gap-4 px-5"
      style={{ borderColor: "var(--border-subtle)" }}
      data-testid="top-strip"
    >
      <div className="flex-1 max-w-md relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--text-muted)" }} />
        <input
          data-testid="global-command-input"
          placeholder="Befehl oder Suche…  (z. B. Mission delegieren)"
          className="w-full h-10 pl-9 pr-16 rounded-sm text-sm bg-transparent border outline-none transition-colors focus:border-[var(--border-active)]"
          style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)", background: "var(--bg-panel)" }}
        />
        <kbd className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] px-1.5 py-0.5 rounded font-mono"
          style={{ color: "var(--text-muted)", background: "var(--bg-panel-hover)" }}>⌘K</kbd>
      </div>

      <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-sm" style={{ background: "var(--bg-panel)", border: "1px solid var(--border-subtle)" }}>
        <CircleDot className="w-3.5 h-3.5 live-dot" style={{ color: "#22C55E" }} />
        <span className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>Helios Operations</span>
      </div>

      <div className="hidden sm:flex items-center gap-1.5 text-xs font-mono" style={{ color: "var(--text-muted)" }}>
        <span className="w-1.5 h-1.5 rounded-full live-dot" style={{ background: "#22C55E" }} />
        System aktiv
      </div>

      <button data-testid="theme-toggle" onClick={toggle}
        className="w-10 h-10 rounded-sm flex items-center justify-center panel-hover panel"
        title="Theme wechseln">
        {theme === "dark" ? <Sun className="w-4 h-4" style={{ color: "var(--text-secondary)" }} />
          : <Moon className="w-4 h-4" style={{ color: "var(--text-secondary)" }} />}
      </button>

      <button data-testid="approvals-button" onClick={onToggleRight}
        className="relative w-10 h-10 rounded-sm flex items-center justify-center panel panel-hover">
        <Bell className="w-4 h-4" style={{ color: "var(--text-secondary)" }} />
        <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-[10px] flex items-center justify-center font-semibold"
          style={{ background: "#EF4444", color: "#fff" }}>4</span>
      </button>
    </header>
  );
}

export function RightPanel({ data, open }) {
  const approvals = data?.approvals || [];
  const activity = data?.activity || [];
  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 40, opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="hidden xl:flex flex-col w-80 shrink-0 border-l h-screen sticky top-0 overflow-y-auto"
          style={{ background: "var(--bg-panel)", borderColor: "var(--border-subtle)" }}
          data-testid="right-context-panel"
        >
          <div className="h-16 flex items-center px-5 border-b" style={{ borderColor: "var(--border-subtle)" }}>
            <Overline>Kontext & Ereignisse</Overline>
          </div>
          <div className="p-5 space-y-5">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold" style={{ color: "var(--text-primary)" }}>Freigabe-Eingang</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded font-mono" style={{ background: "#F59E0B22", color: "#F59E0B" }}>
                  {approvals.length} offen
                </span>
              </div>
              <div className="space-y-2">
                {approvals.slice(0, 3).map((a) => (
                  <div key={a.id} className="panel p-3" data-testid={`right-approval-${a.id}`}>
                    <div className="text-xs font-medium mb-1" style={{ color: "var(--text-primary)" }}>{a.title}</div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>{a.agent_role}</span>
                      <StateBadge status={a.risk} />
                    </div>
                  </div>
                ))}
                {approvals.length === 0 && <div className="text-xs" style={{ color: "var(--text-muted)" }}>Keine offenen Freigaben.</div>}
              </div>
            </div>

            <div>
              <span className="text-xs font-semibold block mb-3" style={{ color: "var(--text-primary)" }}>Systemereignisse</span>
              <div className="space-y-3">
                {activity.slice(0, 6).map((e) => (
                  <div key={e.id} className="flex gap-3 text-xs">
                    <span className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0"
                      style={{ background: { info: "#3B82F6", success: "#22C55E", warning: "#F59E0B", error: "#EF4444" }[e.level] || "#71717A" }} />
                    <div>
                      <span style={{ color: "var(--text-secondary)" }}>{e.message}</span>
                      <div className="font-mono text-[10px] mt-0.5" style={{ color: "var(--text-muted)" }}>{e.agent}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

export default function AppShell({ children, rightData }) {
  const [rightOpen, setRightOpen] = useState(true);
  const location = useLocation();
  return (
    <div className="flex min-h-screen grain" style={{ background: "var(--bg-app)" }}>
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <TopStrip onToggleRight={() => setRightOpen((v) => !v)} />
        <div className="flex flex-1 min-w-0">
          <main className="flex-1 min-w-0 p-6 lg:p-8 relative z-10" data-testid="main-content">
            {children}
          </main>
          <RightPanel data={rightData} open={rightOpen} key={location.pathname === "/" ? "ctx" : "ctx"} />
        </div>
      </div>
    </div>
  );
}
