from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Any, Dict
import uuid
from datetime import datetime, timezone, timedelta
import random

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI(title="AgenticOS API")
api_router = APIRouter(prefix="/api")


def now_iso():
    return datetime.now(timezone.utc).isoformat()


def uid():
    return str(uuid.uuid4())


# ---------------- Models ----------------
class IntervenePayload(BaseModel):
    action: str
    note: Optional[str] = None


class DecomposePayload(BaseModel):
    objective: str
    priority: Optional[str] = "hoch"


class MissionCreate(BaseModel):
    objective: str
    priority: Optional[str] = "mittel"
    owner_agent_id: Optional[str] = None


class KnowledgeCreate(BaseModel):
    title: str
    type: str
    body: Optional[str] = ""
    tags: Optional[List[str]] = []


class ApprovalDecision(BaseModel):
    note: Optional[str] = None


class SettingsUpdate(BaseModel):
    data: Dict[str, Any]


# ---------------- Seed Data ----------------
AGENTS_SEED = [
    {"role": "Planner", "name": "Atlas", "specialization": "Zielzerlegung & Priorisierung",
     "tools": ["Zerlegung", "Roadmapping", "Abhängigkeitsanalyse"], "trust": 96, "utilization": 72,
     "color": "#3B82F6", "icon": "compass"},
    {"role": "Research", "name": "Vesta", "specialization": "Recherche & Quellenanalyse",
     "tools": ["Websuche", "Zusammenfassung", "Quellenbewertung"], "trust": 91, "utilization": 64,
     "color": "#22C55E", "icon": "telescope"},
    {"role": "Builder", "name": "Forge", "specialization": "Code- & Artefakterstellung",
     "tools": ["Codegen", "Refactoring", "Tests"], "trust": 88, "utilization": 81,
     "color": "#F59E0B", "icon": "hammer"},
    {"role": "Automation", "name": "Relay", "specialization": "Workflow-Automatisierung",
     "tools": ["Trigger", "Scheduler", "Integrationen"], "trust": 84, "utilization": 77,
     "color": "#A1A1AA", "icon": "workflow"},
    {"role": "Knowledge", "name": "Codex", "specialization": "Kontext & Wissensspeicher",
     "tools": ["Indexierung", "Abruf", "Playbooks"], "trust": 93, "utilization": 55,
     "color": "#06B6D4", "icon": "library"},
    {"role": "Operator", "name": "Nexus", "specialization": "Ausführung & Überwachung",
     "tools": ["Orchestrierung", "Monitoring", "Eskalation"], "trust": 90, "utilization": 68,
     "color": "#8B5CF6", "icon": "radar"},
    {"role": "Critic / QA", "name": "Sentinel", "specialization": "Qualitätssicherung & Prüfung",
     "tools": ["Review", "Validierung", "Risikobewertung"], "trust": 95, "utilization": 49,
     "color": "#EF4444", "icon": "shield-check"},
]

AGENT_STATUS = ["aktiv", "aktiv", "bereit", "wartet", "pausiert"]

MISSION_SEED = [
    {"objective": "Onboarding-Automatisierung für Enterprise-Kunden ausliefern", "priority": "kritisch",
     "status": "in Ausführung", "progress": 64, "role": "Builder"},
    {"objective": "Wettbewerbsanalyse Q3 für AI-Ops Markt erstellen", "priority": "hoch",
     "status": "in Ausführung", "progress": 38, "role": "Research"},
    {"objective": "Wissensdatenbank für Support-Playbooks konsolidieren", "priority": "mittel",
     "status": "wartet auf Freigabe", "progress": 80, "role": "Knowledge"},
    {"objective": "Nightly-Build Pipeline mit Retry-Logik härten", "priority": "hoch",
     "status": "blockiert", "progress": 22, "role": "Automation"},
    {"objective": "QA-Regression für Release 2.4 durchführen", "priority": "mittel",
     "status": "abgeschlossen", "progress": 100, "role": "Critic / QA"},
    {"objective": "Datenretention-Richtlinien GDPR-konform implementieren", "priority": "kritisch",
     "status": "in Ausführung", "progress": 51, "role": "Operator"},
]

SUBTASKS_TEMPLATE = [
    "Anforderungen erfassen und Scope abstecken",
    "Kontext und Quellen aktivieren",
    "Entwurf erstellen und intern prüfen",
    "Freigabe für sensible Aktion einholen",
    "Ausführung und Validierung",
    "Ergebnisse dokumentieren und messen",
]

WORKFLOW_SEED = [
    {"name": "Kunden-Onboarding Automation", "trigger": "Manuell / Webhook", "status": "running", "version": "v3.2"},
    {"name": "Wöchentlicher Research-Digest", "trigger": "Zeitplan (Mo 08:00)", "status": "completed", "version": "v1.8"},
    {"name": "Release QA Gate", "trigger": "CI Event", "status": "waiting", "version": "v2.1"},
    {"name": "Datenlöschung & Export (GDPR)", "trigger": "Auf Anfrage", "status": "queued", "version": "v1.1"},
    {"name": "Incident Triage & Eskalation", "trigger": "Alert Event", "status": "failed", "version": "v4.0"},
]

WF_STEP_TYPES = ["trigger", "agent", "condition", "approval", "agent", "output"]

KNOWLEDGE_SEED = [
    {"title": "Operating Principles — AgenticOS", "type": "Playbook", "tags": ["governance", "betrieb"]},
    {"title": "Prompt: Mission Decomposition", "type": "Prompt", "tags": ["planner", "prompt"]},
    {"title": "Enterprise Onboarding Spec v3", "type": "Dokument", "tags": ["onboarding", "spec"]},
    {"title": "Q3 Markt-Research Rohdaten", "type": "Dokument", "tags": ["research", "markt"]},
    {"title": "GDPR Retention Matrix", "type": "Richtlinie", "tags": ["compliance", "gdpr"]},
    {"title": "Build & Test Konventionen", "type": "Playbook", "tags": ["builder", "qa"]},
    {"title": "Eskalations-Runbook", "type": "Runbook", "tags": ["operator", "incident"]},
    {"title": "Kontext: Projekt Helios", "type": "Kontext-Bundle", "tags": ["projekt", "kontext"]},
]

EXEC_ACTIONS = [
    ("decision", "Atlas", "Ziel in 6 Subtasks zerlegt", "info"),
    ("tool", "Vesta", "Websuche ausgeführt: 14 Quellen bewertet", "info"),
    ("handoff", "Vesta", "Übergabe an Builder (Forge)", "info"),
    ("tool", "Forge", "Code-Artefakt generiert: onboarding_flow.py", "info"),
    ("approval", "Sentinel", "Freigabe angefordert: Produktiv-Deploy", "warning"),
    ("exception", "Relay", "Retry 1/3 nach Timeout der Integration", "error"),
    ("output", "Forge", "Artefakt validiert und gespeichert", "success"),
    ("decision", "Nexus", "Kontext-Quelle 'Helios' aktiviert", "info"),
]

INTEGRATIONS_SEED = [
    {"name": "OpenAI GPT-5.2", "category": "AI Provider", "purpose": "Mission-Zerlegung & Generierung",
     "data_categories": ["Prompt-Inhalte"], "lawful_basis": "Vertrag (Art. 6 Abs. 1b)", "status": "konfiguriert", "enabled": True},
    {"name": "Claude Sonnet 4.5", "category": "AI Provider", "purpose": "Kritik & QA-Bewertung",
     "data_categories": ["Prompt-Inhalte"], "lawful_basis": "Vertrag (Art. 6 Abs. 1b)", "status": "konfiguriert", "enabled": False},
    {"name": "Slack", "category": "Messaging", "purpose": "Operative Benachrichtigungen",
     "data_categories": ["Metadaten"], "lawful_basis": "Einwilligung", "status": "inaktiv", "enabled": False},
    {"name": "Resend", "category": "E-Mail", "purpose": "Freigabe-Benachrichtigungen",
     "data_categories": ["E-Mail-Adresse"], "lawful_basis": "Einwilligung", "status": "inaktiv", "enabled": False},
]


async def seed_db():
    if await db.agents.count_documents({}) > 0:
        return
    logger.info("Seeding AgenticOS demo data...")

    agents = []
    for i, a in enumerate(AGENTS_SEED):
        agents.append({
            "id": uid(),
            "name": a["name"], "role": a["role"], "specialization": a["specialization"],
            "status": AGENT_STATUS[i % len(AGENT_STATUS)],
            "utilization": a["utilization"], "trust": a["trust"], "tools": a["tools"],
            "color": a["color"], "icon": a["icon"],
            "permissions": ["lesen", "schreiben", "ausführen"][: random.randint(2, 3)],
            "scope": "Workspace Helios",
            "escalation": "Bei Risiko > mittel an Operator (Nexus)",
            "last_activity": (datetime.now(timezone.utc) - timedelta(minutes=random.randint(1, 240))).isoformat(),
            "tasks_completed": random.randint(40, 320),
            "success_rate": random.randint(82, 99),
            "avg_turnaround_min": random.randint(8, 65),
            "perf_trend": [random.randint(70, 99) for _ in range(8)],
        })
    await db.agents.insert_many([dict(x) for x in agents])
    by_role = {a["role"]: a for a in agents}

    # Missions + tasks
    missions = []
    tasks = []
    for m in MISSION_SEED:
        owner = by_role.get(m["role"], agents[0])
        mid = uid()
        n_sub = len(SUBTASKS_TEMPLATE)
        done = round(n_sub * m["progress"] / 100)
        for idx, st in enumerate(SUBTASKS_TEMPLATE):
            if idx < done:
                tstatus = "abgeschlossen"
            elif idx == done and m["status"] != "abgeschlossen":
                tstatus = "in Ausführung"
            else:
                tstatus = "offen"
            assignee = agents[(idx + AGENTS_SEED.index(next(x for x in AGENTS_SEED if x["role"] == m["role"]))) % len(agents)]
            tasks.append({
                "id": uid(), "mission_id": mid, "title": st, "order": idx,
                "status": tstatus if m["status"] != "blockiert" or idx != done else "blockiert",
                "owner_agent_id": assignee["id"], "owner_role": assignee["role"],
                "priority": m["priority"],
                "depends_on": idx - 1 if idx > 0 else None,
                "approval_state": "erforderlich" if idx == 3 else "n/a",
            })
        missions.append({
            "id": mid, "objective": m["objective"], "priority": m["priority"],
            "status": m["status"], "progress": m["progress"],
            "owner_agent_id": owner["id"], "owner_role": owner["role"],
            "active_context": ["Projekt Helios", "Operating Principles"],
            "required_approvals": 1 if m["priority"] in ("kritisch", "hoch") else 0,
            "created_at": (datetime.now(timezone.utc) - timedelta(days=random.randint(1, 18))).isoformat(),
            "due_at": (datetime.now(timezone.utc) + timedelta(days=random.randint(1, 12))).isoformat(),
            "artifacts": random.randint(0, 6),
        })
    await db.missions.insert_many(missions)
    await db.tasks.insert_many(tasks)

    # Workflows + runs
    workflows = []
    runs = []
    for w in WORKFLOW_SEED:
        wid = uid()
        steps = []
        for si, stype in enumerate(WF_STEP_TYPES):
            agent = random.choice(agents) if stype == "agent" else None
            steps.append({
                "id": uid(), "order": si, "type": stype,
                "label": {
                    "trigger": w["trigger"], "agent": agent["name"] if agent else "Agent",
                    "condition": "Risiko prüfen", "approval": "Freigabe-Gate",
                    "output": "Ergebnis speichern",
                }[stype],
                "agent_id": agent["id"] if agent else None,
                "agent_role": agent["role"] if agent else None,
            })
        workflows.append({
            "id": wid, "name": w["name"], "trigger": w["trigger"], "status": w["status"],
            "version": w["version"], "steps": steps,
            "runs_total": random.randint(12, 240), "success_rate": random.randint(78, 99),
            "avg_duration_min": random.randint(3, 40),
            "updated_at": (datetime.now(timezone.utc) - timedelta(hours=random.randint(1, 72))).isoformat(),
            "versions": [
                {"version": w["version"], "at": now_iso(), "note": "Aktuelle Version"},
                {"version": "v" + str(round(random.uniform(1, 3), 1)), "at": now_iso(), "note": "Retry-Logik ergänzt"},
            ],
        })
        for r in range(4):
            states = ["completed", "completed", "failed", "running"]
            runs.append({
                "id": uid(), "workflow_id": wid, "workflow_name": w["name"],
                "status": states[r % len(states)],
                "started_at": (datetime.now(timezone.utc) - timedelta(hours=random.randint(1, 100))).isoformat(),
                "duration_min": random.randint(2, 45),
                "steps_total": len(steps), "steps_done": random.randint(2, len(steps)),
            })
    await db.workflows.insert_many(workflows)
    await db.workflow_runs.insert_many(runs)

    # Knowledge
    knowledge = []
    for k in KNOWLEDGE_SEED:
        knowledge.append({
            "id": uid(), "title": k["title"], "type": k["type"], "tags": k["tags"],
            "body": "Inhalt für " + k["title"] + ". Aktiver Kontext für Missionen und Agenten.",
            "active": random.choice([True, False, True]),
            "retention_days": random.choice([30, 90, 180, 365]),
            "size_kb": random.randint(4, 480),
            "updated_at": (datetime.now(timezone.utc) - timedelta(days=random.randint(0, 30))).isoformat(),
            "used_by": random.sample([a["name"] for a in agents], random.randint(1, 3)),
        })
    await db.knowledge_items.insert_many(knowledge)

    # Approvals
    approvals = []
    approval_items = [
        ("Produktiv-Deploy: Onboarding Flow", "Builder", "kritisch", "Forge möchte in Produktion deployen."),
        ("Externe Daten-Abfrage freigeben", "Research", "hoch", "Vesta möchte externe Quelle abrufen."),
        ("Wissensbasis-Löschung", "Knowledge", "mittel", "Codex möchte veraltete Einträge löschen."),
        ("Integration aktivieren: Slack", "Automation", "hoch", "Relay möchte Slack verbinden."),
    ]
    for t, role, risk, desc in approval_items:
        approvals.append({
            "id": uid(), "title": t, "agent_role": role, "risk": risk, "description": desc,
            "status": "ausstehend",
            "requested_at": (datetime.now(timezone.utc) - timedelta(minutes=random.randint(2, 300))).isoformat(),
        })
    await db.approvals.insert_many(approvals)

    # Activity logs
    logs = []
    for i in range(24):
        act = random.choice(EXEC_ACTIONS)
        logs.append({
            "id": uid(), "type": act[0], "agent": act[1], "message": act[2], "level": act[3],
            "at": (datetime.now(timezone.utc) - timedelta(minutes=i * 7 + random.randint(0, 5))).isoformat(),
        })
    await db.activity_logs.insert_many(logs)

    # Integrations + settings
    for ig in INTEGRATIONS_SEED:
        await db.integration_configs.insert_one({"id": uid(), **ig})

    await db.settings.insert_one({
        "id": "workspace",
        "workspace_name": "Helios Operations",
        "default_model": "OpenAI GPT-5.2",
        "theme": "dark",
        "retention_logs_days": 90,
        "retention_knowledge_days": 180,
        "retention_artifacts_days": 365,
        "require_approval_high_risk": True,
        "least_privilege": True,
        "essential_cookies_only": True,
        "audit_logging": True,
        "roles": [
            {"name": "Owner", "permissions": "Voller Zugriff", "members": 1},
            {"name": "Operator", "permissions": "Ausführung & Freigaben", "members": 0},
            {"name": "Viewer", "permissions": "Nur Lesen", "members": 0},
        ],
    })
    logger.info("Seeding complete.")


def clean(doc):
    if doc and "_id" in doc:
        doc.pop("_id")
    return doc


# ---------------- Routes ----------------
@api_router.get("/")
async def root():
    return {"message": "AgenticOS API", "status": "online"}


@api_router.get("/command-center/summary")
async def command_center():
    agents = [clean(a) async for a in db.agents.find({})]
    missions = [clean(m) async for m in db.missions.find({})]
    approvals = [clean(a) async for a in db.approvals.find({"status": "ausstehend"})]
    runs = [clean(r) async for r in db.workflow_runs.find({})]
    logs = [clean(l) async for l in db.activity_logs.find({}).sort("at", -1).limit(8)]
    active_missions = [m for m in missions if m["status"] in ("in Ausführung", "blockiert")]
    active_agents = [a for a in agents if a["status"] == "aktiv"]
    priority_order = {"kritisch": 0, "hoch": 1, "mittel": 2, "niedrig": 3}
    priority_queue = sorted(missions, key=lambda m: priority_order.get(m["priority"], 4))[:5]
    return {
        "metrics": {
            "active_agents": len(active_agents),
            "total_agents": len(agents),
            "active_missions": len(active_missions),
            "pending_approvals": len(approvals),
            "running_workflows": len([r for r in runs if r["status"] == "running"]),
            "delegated_ratio": 78,
            "automation_rate": 64,
            "avg_trust": round(sum(a["trust"] for a in agents) / max(len(agents), 1)),
        },
        "priority_queue": priority_queue,
        "active_missions": active_missions[:4],
        "agents": agents,
        "approvals": approvals,
        "activity": logs,
    }


@api_router.get("/agents")
async def list_agents():
    return [clean(a) async for a in db.agents.find({})]


@api_router.get("/agents/{agent_id}")
async def get_agent(agent_id: str):
    a = await db.agents.find_one({"id": agent_id})
    if not a:
        raise HTTPException(404, "Agent nicht gefunden")
    tasks = [clean(t) async for t in db.tasks.find({"owner_agent_id": agent_id})]
    missions = []
    for t in tasks:
        m = await db.missions.find_one({"id": t["mission_id"]})
        if m:
            missions.append(clean(m))
    logs = [clean(l) async for l in db.activity_logs.find({"agent": a["name"]}).sort("at", -1).limit(10)]
    return {"agent": clean(a), "tasks": tasks, "missions": missions[:4], "activity": logs}


@api_router.patch("/agents/{agent_id}")
async def update_agent(agent_id: str, payload: SettingsUpdate):
    await db.agents.update_one({"id": agent_id}, {"$set": payload.data})
    a = await db.agents.find_one({"id": agent_id})
    return clean(a)


@api_router.get("/missions")
async def list_missions():
    missions = [clean(m) async for m in db.missions.find({})]
    for m in missions:
        m["tasks"] = [clean(t) async for t in db.tasks.find({"mission_id": m["id"]}).sort("order", 1)]
    return missions


@api_router.get("/missions/{mission_id}")
async def get_mission(mission_id: str):
    m = await db.missions.find_one({"id": mission_id})
    if not m:
        raise HTTPException(404, "Mission nicht gefunden")
    m = clean(m)
    m["tasks"] = [clean(t) async for t in db.tasks.find({"mission_id": mission_id}).sort("order", 1)]
    return m


@api_router.post("/missions")
async def create_mission(payload: MissionCreate):
    agents = [clean(a) async for a in db.agents.find({})]
    owner = next((a for a in agents if a["id"] == payload.owner_agent_id), agents[0])
    mid = uid()
    m = {
        "id": mid, "objective": payload.objective, "priority": payload.priority,
        "status": "in Ausführung", "progress": 0,
        "owner_agent_id": owner["id"], "owner_role": owner["role"],
        "active_context": ["Operating Principles"], "required_approvals": 1,
        "created_at": now_iso(), "due_at": (datetime.now(timezone.utc) + timedelta(days=7)).isoformat(),
        "artifacts": 0,
    }
    await db.missions.insert_one(dict(m))
    return clean(m)


@api_router.post("/missions/decompose")
async def decompose(payload: DecomposePayload):
    """Mocked Planner agent: decomposes an objective into missions + subtasks."""
    agents = [clean(a) async for a in db.agents.find({})]
    by_role = {a["role"]: a for a in agents}
    planner = by_role.get("Planner", agents[0])
    mid = uid()
    role_cycle = ["Research", "Knowledge", "Builder", "Critic / QA", "Automation", "Operator"]
    subtasks = []
    for i, st in enumerate(SUBTASKS_TEMPLATE):
        assignee = by_role.get(role_cycle[i % len(role_cycle)], agents[0])
        subtasks.append({
            "id": uid(), "mission_id": mid, "title": st, "order": i, "status": "offen",
            "owner_agent_id": assignee["id"], "owner_role": assignee["role"],
            "priority": payload.priority, "depends_on": i - 1 if i > 0 else None,
            "approval_state": "erforderlich" if i == 3 else "n/a",
        })
    mission = {
        "id": mid, "objective": payload.objective, "priority": payload.priority,
        "status": "in Ausführung", "progress": 0,
        "owner_agent_id": planner["id"], "owner_role": planner["role"],
        "active_context": ["Operating Principles", "Projekt Helios"],
        "required_approvals": 1, "created_at": now_iso(),
        "due_at": (datetime.now(timezone.utc) + timedelta(days=10)).isoformat(), "artifacts": 0,
    }
    await db.missions.insert_one(dict(mission))
    await db.tasks.insert_many([dict(s) for s in subtasks])
    await db.activity_logs.insert_one({
        "id": uid(), "type": "decision", "agent": planner["name"],
        "message": f"Ziel zerlegt in {len(subtasks)} Subtasks: {payload.objective[:48]}",
        "level": "info", "at": now_iso(),
    })
    out = clean(mission)
    out["tasks"] = subtasks
    return out


@api_router.get("/workflows")
async def list_workflows():
    return [clean(w) async for w in db.workflows.find({})]


@api_router.get("/workflows/{workflow_id}")
async def get_workflow(workflow_id: str):
    w = await db.workflows.find_one({"id": workflow_id})
    if not w:
        raise HTTPException(404, "Workflow nicht gefunden")
    w = clean(w)
    w["recent_runs"] = [clean(r) async for r in db.workflow_runs.find({"workflow_id": workflow_id}).limit(6)]
    return w


@api_router.post("/workflows/{workflow_id}/run")
async def run_workflow(workflow_id: str):
    w = await db.workflows.find_one({"id": workflow_id})
    if not w:
        raise HTTPException(404, "Workflow nicht gefunden")
    run = {
        "id": uid(), "workflow_id": workflow_id, "workflow_name": w["name"],
        "status": "running", "started_at": now_iso(), "duration_min": 0,
        "steps_total": len(w["steps"]), "steps_done": 0,
    }
    await db.workflow_runs.insert_one(dict(run))
    await db.workflows.update_one({"id": workflow_id}, {"$set": {"status": "running"}})
    return clean(run)


@api_router.get("/workflow-runs")
async def list_runs():
    return [clean(r) async for r in db.workflow_runs.find({}).sort("started_at", -1).limit(40)]


@api_router.get("/knowledge")
async def list_knowledge():
    return [clean(k) async for k in db.knowledge_items.find({}).sort("updated_at", -1)]


@api_router.post("/knowledge")
async def create_knowledge(payload: KnowledgeCreate):
    k = {
        "id": uid(), "title": payload.title, "type": payload.type, "tags": payload.tags or [],
        "body": payload.body or "", "active": True, "retention_days": 90,
        "size_kb": max(len(payload.body or "") // 1024, 1), "updated_at": now_iso(), "used_by": [],
    }
    await db.knowledge_items.insert_one(dict(k))
    return clean(k)


@api_router.patch("/knowledge/{item_id}")
async def update_knowledge(item_id: str, payload: SettingsUpdate):
    await db.knowledge_items.update_one({"id": item_id}, {"$set": payload.data})
    return clean(await db.knowledge_items.find_one({"id": item_id}))


@api_router.delete("/knowledge/{item_id}")
async def delete_knowledge(item_id: str):
    await db.knowledge_items.delete_one({"id": item_id})
    return {"deleted": item_id}


@api_router.get("/execution")
async def execution_view():
    missions = [clean(m) async for m in db.missions.find({"status": {"$in": ["in Ausführung", "blockiert"]}})]
    logs = [clean(l) async for l in db.activity_logs.find({}).sort("at", -1).limit(20)]
    runs = [clean(r) async for r in db.workflow_runs.find({"status": "running"})]
    return {"active_missions": missions, "timeline": logs, "running": runs}


@api_router.post("/execution/intervene")
async def intervene(payload: IntervenePayload):
    msg_map = {
        "approve": "Mensch hat Aktion freigegeben",
        "reject": "Mensch hat Aktion abgelehnt",
        "reroute": "Mensch hat Ausführung umgeleitet",
        "stop": "Mensch hat Ausführung gestoppt",
        "retry": "Mensch hat Wiederholung ausgelöst",
        "edit": "Mensch hat Kontext bearbeitet",
    }
    log = {
        "id": uid(), "type": "intervention", "agent": "Operator (Mensch)",
        "message": msg_map.get(payload.action, payload.action) + (f": {payload.note}" if payload.note else ""),
        "level": "warning", "at": now_iso(),
    }
    await db.activity_logs.insert_one(dict(log))
    return clean(log)


@api_router.get("/approvals")
async def list_approvals():
    return [clean(a) async for a in db.approvals.find({}).sort("requested_at", -1)]


@api_router.post("/approvals/{approval_id}/{decision}")
async def decide_approval(approval_id: str, decision: str, payload: ApprovalDecision = ApprovalDecision()):
    status = "freigegeben" if decision == "approve" else "abgelehnt"
    await db.approvals.update_one({"id": approval_id}, {"$set": {"status": status, "decided_at": now_iso()}})
    a = await db.approvals.find_one({"id": approval_id})
    await db.activity_logs.insert_one({
        "id": uid(), "type": "approval", "agent": "Operator (Mensch)",
        "message": f"Freigabe {status}: {a['title']}", "level": "success" if decision == "approve" else "error",
        "at": now_iso(),
    })
    return clean(a)


@api_router.get("/analytics")
async def analytics():
    agents = [clean(a) async for a in db.agents.find({})]
    missions = [clean(m) async for m in db.missions.find({})]
    runs = [clean(r) async for r in db.workflow_runs.find({})]
    completed = len([m for m in missions if m["status"] == "abgeschlossen"])
    success_runs = len([r for r in runs if r["status"] == "completed"])
    months = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun"]
    return {
        "kpis": {
            "delegated_ratio": 78,
            "automation_rate": round(success_runs / max(len(runs), 1) * 100),
            "mission_success": round(completed / max(len(missions), 1) * 100) if missions else 0,
            "avg_turnaround_min": round(sum(a["avg_turnaround_min"] for a in agents) / max(len(agents), 1)),
            "approval_bottleneck": len([m for m in missions if m["status"] == "wartet auf Freigabe"]),
            "avg_trust": round(sum(a["trust"] for a in agents) / max(len(agents), 1)),
        },
        "agent_utilization": [{"name": a["name"], "role": a["role"], "utilization": a["utilization"],
                               "trust": a["trust"], "success": a["success_rate"]} for a in agents],
        "throughput": [{"month": m, "delegiert": random.randint(40, 120),
                        "automatisiert": random.randint(30, 100),
                        "manuell": random.randint(10, 40)} for m in months],
        "trust_trend": [{"month": m, "trust": random.randint(82, 97),
                         "erfolg": random.randint(80, 99)} for m in months],
        "approvals": {"freigegeben": 142, "abgelehnt": 18, "ausstehend": len([m for m in missions if m["status"] == "wartet auf Freigabe"])},
    }


@api_router.get("/activity-logs")
async def activity_logs():
    return [clean(l) async for l in db.activity_logs.find({}).sort("at", -1).limit(50)]


@api_router.get("/settings")
async def get_settings():
    s = await db.settings.find_one({"id": "workspace"})
    integrations = [clean(i) async for i in db.integration_configs.find({})]
    s = clean(s) if s else {}
    s["integrations"] = integrations
    return s


@api_router.put("/settings")
async def update_settings(payload: SettingsUpdate):
    await db.settings.update_one({"id": "workspace"}, {"$set": payload.data})
    return clean(await db.settings.find_one({"id": "workspace"}))


@api_router.patch("/integrations/{integration_id}")
async def toggle_integration(integration_id: str, payload: SettingsUpdate):
    await db.integration_configs.update_one({"id": integration_id}, {"$set": payload.data})
    return clean(await db.integration_configs.find_one({"id": integration_id}))


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


@app.on_event("startup")
async def startup():
    await seed_db()


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
