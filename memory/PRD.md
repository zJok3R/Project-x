# AgenticOS — Product Requirements Document

## Original Problem Statement
Production-grade, investor-ready web-based operating system for AI agents — a personal AI command center, workflow automation hub, and delegation layer for an AI engineer/operator. Centralizes agent orchestration, mission execution, workflow automation, knowledge context, approvals, and operational analytics with a dark-luxury "mission control" UX and privacy-first (GDPR/TDDDG) architecture.

## User Choices (v1)
- Single-user with **simulated roles** (no auth/login)
- **Mocked AI** (rule-based Planner decomposition; simulated execution/workflow statuses)
- Polished **workflow viewer** with limited editing
- **German UI** (de-DE)
- **Dark luxury** default + light mode toggle

## Architecture
- Frontend: React (JS) + Tailwind + framer-motion + recharts + lucide-react; custom Canvas "Agent Core" visualization. Routing via react-router. State via react-query. Theme via context.
- Backend: FastAPI, all routes under `/api`, MongoDB via motor. Auto-seeds demo data on startup (idempotent). `clean()` strips `_id`.
- Collections: agents, missions, tasks, workflows, workflow_runs, knowledge_items, approvals, activity_logs, integration_configs, settings.
- Note: craco.config.js patched to migrate CRA's deprecated webpack-dev-server v4 options (onAfterSetupMiddleware, https) to v5 schema.

## Implemented (2026-06-20)
- **Command Center**: live metrics (counter animations), 3D Agent Core cluster, priority queue, live agent status, quick-delegate (mocked Planner → 6 subtasks), right contextual panel (approvals + system events).
- **Agents**: registry grid with trust/utilization/tools + status filters; **Agent Detail** with performance area chart, assigned missions, recent actions, permissions/scope/escalation.
- **Missions**: decomposition tree + delegation chains, expandable, create-via-decompose, approval gates on subtasks.
- **Workflows**: list + node-based execution graph viewer, version history, recent runs, run trigger.
- **Knowledge**: context items CRUD, activate/deactivate, retention + used-by, GDPR delete.
- **Execution**: live timeline (decision/tool/handoff/approval/exception/output) + 6 human-intervention controls (approve/reject/edit/reroute/stop/retry).
- **Analytics**: 6 KPIs + throughput bar, trust/success line, approvals breakdown, agent utilization.
- **Settings/Compliance**: workspace, roles, security toggles, retention windows, integration register (purpose/data/lawful basis), export & delete data-rights flows.

## Status
- Testing: backend 19/19 pytest pass; all critical frontend flows pass (iteration_1.json). No blocking issues.

## Backlog
- P1: Validate approval decision path param (approve|reject → 400 otherwise) and priority enum on decompose.
- P2: Real LLM provider wiring (Emergent key) for live decomposition; interactive drag-drop workflow builder; multi-user auth + true RBAC.
- P2: Split server.py into routers as it grows; replace N+1 in agent detail with `$in`.

## Next Tasks
- Await user feedback on polished prototype; prioritize real AI wiring or workflow editing per demo needs.
