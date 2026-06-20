import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

const client = axios.create({ baseURL: API });

export const api = {
  commandCenter: () => client.get("/command-center/summary").then((r) => r.data),
  agents: () => client.get("/agents").then((r) => r.data),
  agent: (id) => client.get(`/agents/${id}`).then((r) => r.data),
  updateAgent: (id, data) => client.patch(`/agents/${id}`, { data }).then((r) => r.data),
  missions: () => client.get("/missions").then((r) => r.data),
  mission: (id) => client.get(`/missions/${id}`).then((r) => r.data),
  decompose: (objective, priority) =>
    client.post("/missions/decompose", { objective, priority }).then((r) => r.data),
  workflows: () => client.get("/workflows").then((r) => r.data),
  workflow: (id) => client.get(`/workflows/${id}`).then((r) => r.data),
  runWorkflow: (id) => client.post(`/workflows/${id}/run`).then((r) => r.data),
  runs: () => client.get("/workflow-runs").then((r) => r.data),
  knowledge: () => client.get("/knowledge").then((r) => r.data),
  createKnowledge: (payload) => client.post("/knowledge", payload).then((r) => r.data),
  updateKnowledge: (id, data) => client.patch(`/knowledge/${id}`, { data }).then((r) => r.data),
  deleteKnowledge: (id) => client.delete(`/knowledge/${id}`).then((r) => r.data),
  execution: () => client.get("/execution").then((r) => r.data),
  intervene: (action, note) => client.post("/execution/intervene", { action, note }).then((r) => r.data),
  approvals: () => client.get("/approvals").then((r) => r.data),
  decideApproval: (id, decision, note) =>
    client.post(`/approvals/${id}/${decision}`, { note }).then((r) => r.data),
  analytics: () => client.get("/analytics").then((r) => r.data),
  settings: () => client.get("/settings").then((r) => r.data),
  updateSettings: (data) => client.put("/settings", { data }).then((r) => r.data),
  toggleIntegration: (id, data) => client.patch(`/integrations/${id}`, { data }).then((r) => r.data),
};
