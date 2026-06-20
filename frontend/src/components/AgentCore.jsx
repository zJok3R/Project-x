import React, { useEffect, useRef } from "react";
import { useTheme } from "@/context/ThemeContext";

// Abstract canvas-based "Agent Core" — central node with orbiting agent nodes,
// connecting lines and a slow rotating data field. Status-driven, not decorative.
export default function AgentCore({ agents = [], height = 320 }) {
  const canvasRef = useRef(null);
  const { theme } = useTheme();
  const dataRef = useRef({ agents, theme });
  dataRef.current = { agents, theme };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let raf;
    let t = 0;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const draw = () => {
      const { agents: ag, theme: th } = dataRef.current;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const cx = w / 2;
      const cy = h / 2;
      const isDark = th === "dark";
      ctx.clearRect(0, 0, w, h);

      const lineBase = isDark ? "255,255,255" : "10,10,10";
      const count = Math.max(ag.length, 6);
      const radius = Math.min(w, h) * 0.34;

      // background ring grid
      ctx.strokeStyle = `rgba(${lineBase},0.05)`;
      ctx.lineWidth = 1;
      for (let r = 1; r <= 3; r++) {
        ctx.beginPath();
        ctx.arc(cx, cy, radius * (r / 3) + 14, 0, Math.PI * 2);
        ctx.stroke();
      }

      const nodes = [];
      for (let i = 0; i < count; i++) {
        const a = ag[i];
        const speed = 0.0004 + (i % 3) * 0.00012;
        const angle = (i / count) * Math.PI * 2 + t * speed * 60;
        const wobble = Math.sin(t * 0.0012 + i) * 10;
        const x = cx + Math.cos(angle) * (radius + wobble);
        const y = cy + Math.sin(angle) * (radius + wobble);
        nodes.push({ x, y, color: a?.color || "#A1A1AA", active: a?.status === "aktiv", name: a?.name });
      }

      // connections to core + neighbors
      nodes.forEach((n, i) => {
        const grad = ctx.createLinearGradient(cx, cy, n.x, n.y);
        grad.addColorStop(0, `rgba(${lineBase},0.18)`);
        grad.addColorStop(1, `rgba(${lineBase},0.02)`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = n.active ? 1.2 : 0.6;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(n.x, n.y);
        ctx.stroke();

        // travelling pulse on active links
        if (n.active) {
          const p = (Math.sin(t * 0.002 + i) + 1) / 2;
          const px = cx + (n.x - cx) * p;
          const py = cy + (n.y - cy) * p;
          ctx.fillStyle = n.color;
          ctx.beginPath();
          ctx.arc(px, py, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // agent nodes
      nodes.forEach((n) => {
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.active ? 6 : 4, 0, Math.PI * 2);
        ctx.fillStyle = n.color;
        ctx.shadowColor = n.color;
        ctx.shadowBlur = n.active ? 16 : 6;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = `rgba(${lineBase},0.12)`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.active ? 10 : 7, 0, Math.PI * 2);
        ctx.stroke();
      });

      // central core
      const pulse = (Math.sin(t * 0.002) + 1) / 2;
      const coreR = 18 + pulse * 4;
      const coreGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, coreR + 22);
      coreGrad.addColorStop(0, isDark ? "rgba(255,255,255,0.9)" : "rgba(10,10,10,0.9)");
      coreGrad.addColorStop(0.4, isDark ? "rgba(255,255,255,0.25)" : "rgba(10,10,10,0.25)");
      coreGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR + 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = isDark ? "#FFFFFF" : "#0A0A0A";
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(${lineBase},0.3)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
      ctx.stroke();

      t += 16;
      raf = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="agent-core-canvas"
      style={{ width: "100%", height }}
      className="block"
    />
  );
}
