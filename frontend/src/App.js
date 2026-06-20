import "@/App.css";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { ThemeProvider } from "@/context/ThemeContext";
import AppShell from "@/components/AppShell";
import { api } from "@/lib/api";
import { Toaster } from "@/components/ui/sonner";
import CommandCenter from "@/pages/CommandCenter";
import Agents from "@/pages/Agents";
import AgentDetail from "@/pages/AgentDetail";
import Missions from "@/pages/Missions";
import Workflows from "@/pages/Workflows";
import Knowledge from "@/pages/Knowledge";
import Execution from "@/pages/Execution";
import Analytics from "@/pages/Analytics";
import Settings from "@/pages/Settings";

function Shell() {
  const location = useLocation();
  const { data: cc, refetch } = useQuery({ queryKey: ["command-center"], queryFn: api.commandCenter });

  return (
    <AppShell rightData={cc}>
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<CommandCenter refetchRight={refetch} />} />
          <Route path="/agents" element={<Agents />} />
          <Route path="/agents/:id" element={<AgentDetail />} />
          <Route path="/missions" element={<Missions />} />
          <Route path="/workflows" element={<Workflows />} />
          <Route path="/knowledge" element={<Knowledge />} />
          <Route path="/execution" element={<Execution />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </AnimatePresence>
    </AppShell>
  );
}

function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Shell />
        <Toaster position="top-right" />
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
