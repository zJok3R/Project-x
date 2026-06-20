import React, { useEffect, useRef } from "react";
import { useTheme } from "@/context/ThemeContext";

function drawRings(ctx, cx, cy, radius, lineBase) {
  ctx.strokeStyle = `rgba(${lineBase},0.05)`;
  ctx.lineWidth = 1;
  for (let r = 1; r <= 3; r++) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius * (r / 3) + 14, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function computeNodes(ag, count, cx, cy, radius, t) {
  const nodes = [];
  for (let i = 0; i < count; i++) {
    const a = ag[i];
    // Slow, steady orbit (≈8–14°/s). The previous `* 60` factor made it spin wildly.
    const speed = 0.00007 + (i % 3) * 0.00002;
    const angle = (i / count) * Math.PI * 2 + t * speed;
    const wobble = Math.sin(t * 0.0006 + i) * 8;
    nodes.push({
      x: cx + Math.cos(angle) * (radius + wobble),
      y: cy + Math.sin(angle) * (radius + wobble),
      color: a?.color || "#A1A1AA",
      active: a?.status === "aktiv",
    });
  }
  return nodes;
}

function drawConnections(ctx, nodes, cx, cy, lineBase, t) {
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

    if (n.active) {
      const p = (Math.sin(t * 0.002 + i) + 1) / 2;
      ctx.fillStyle = n.color;
      ctx.beginPath();
      ctx.arc(cx + (n.x - cx) * p, cy + (n.y - cy) * p, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function drawNodes(ctx, nodes, lineBase) {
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
}

function drawCore(ctx, cx, cy, lineBase, isDark, t) {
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
}

function drawScene(ctx, canvas, data, t) {
  const { agents: ag, theme: th } = data;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const cx = w / 2;
  const cy = h / 2;
  const isDark = th === "dark";
  const lineBase = isDark ? "255,255,255" : "10,10,10";
  const radius = Math.min(w, h) * 0.34;
  const nodes = computeNodes(ag, Math.max(ag.length, 6), cx, cy, radius, t);

  ctx.clearRect(0, 0, w, h);
  drawRings(ctx, cx, cy, radius, lineBase);
  drawConnections(ctx, nodes, cx, cy, lineBase, t);
  drawNodes(ctx, nodes, lineBase);
  drawCore(ctx, cx, cy, lineBase, isDark, t);
}

// Runs the requestAnimationFrame loop against a canvas; reads live data from dataRef.
function useAgentCoreAnimation(canvasRef, dataRef) {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    let raf;
    let t = 0;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const loop = () => {
      drawScene(ctx, canvas, dataRef.current, t);
      t += 16;
      raf = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- canvasRef/dataRef are stable refs; loop runs once and reads live data via ref
  }, []);
}

// Abstract canvas-based "Agent Core" — central node with orbiting agent nodes,
// connecting lines and a slow rotating data field. Status-driven, not decorative.
export default function AgentCore({ agents = [], height = 320 }) {
  const canvasRef = useRef(null);
  const { theme } = useTheme();
  const dataRef = useRef({ agents, theme });
  dataRef.current = { agents, theme };

  useAgentCoreAnimation(canvasRef, dataRef);

  return (
    <canvas
      ref={canvasRef}
      data-testid="agent-core-canvas"
      style={{ width: "100%", height }}
      className="block"
    />
  );
}
