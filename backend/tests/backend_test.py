"""Backend integration tests for AgenticOS API."""
import os
import sys
import requests
import pytest

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')
if not BASE_URL:
    # fallback: read from frontend/.env
    try:
        from pathlib import Path
        for line in (Path(__file__).resolve().parents[2] / 'frontend' / '.env').read_text().splitlines():
            if line.startswith('REACT_APP_BACKEND_URL'):
                BASE_URL = line.split('=', 1)[1].strip().rstrip('/')
    except Exception:
        pass

API = f"{BASE_URL}/api"


@pytest.fixture(scope="session")
def s():
    sess = requests.Session()
    sess.headers.update({"Content-Type": "application/json"})
    return sess


# ----------------- Command Center -----------------
class TestCommandCenter:
    def test_summary(self, s):
        r = s.get(f"{API}/command-center/summary", timeout=20)
        assert r.status_code == 200, r.text
        d = r.json()
        for k in ("metrics", "priority_queue", "active_missions", "agents", "approvals", "activity"):
            assert k in d, f"missing {k}"
        assert len(d["agents"]) == 7, f"expected 7 agents got {len(d['agents'])}"
        m = d["metrics"]
        for k in ("active_agents", "total_agents", "active_missions", "pending_approvals", "avg_trust"):
            assert k in m


# ----------------- Agents -----------------
class TestAgents:
    def test_list_agents(self, s):
        r = s.get(f"{API}/agents", timeout=15)
        assert r.status_code == 200
        agents = r.json()
        assert isinstance(agents, list) and len(agents) == 7
        for a in agents:
            assert "id" in a and "name" in a and "role" in a
            assert "_id" not in a

    def test_get_agent_detail(self, s):
        agents = s.get(f"{API}/agents").json()
        aid = agents[0]["id"]
        r = s.get(f"{API}/agents/{aid}", timeout=15)
        assert r.status_code == 200
        d = r.json()
        for k in ("agent", "tasks", "missions", "activity"):
            assert k in d
        assert d["agent"]["id"] == aid

    def test_get_agent_404(self, s):
        r = s.get(f"{API}/agents/nonexistent-id")
        assert r.status_code == 404


# ----------------- Missions -----------------
class TestMissions:
    def test_list_missions_with_tasks(self, s):
        r = s.get(f"{API}/missions", timeout=15)
        assert r.status_code == 200
        ms = r.json()
        assert len(ms) >= 6
        assert all("tasks" in m and isinstance(m["tasks"], list) for m in ms)

    def test_get_mission(self, s):
        mid = s.get(f"{API}/missions").json()[0]["id"]
        r = s.get(f"{API}/missions/{mid}")
        assert r.status_code == 200
        d = r.json()
        assert d["id"] == mid and "tasks" in d

    def _create_mission(self, s):
        payload = {"objective": "TEST_ Automatisierte Reporting-Pipeline einführen", "priority": "hoch"}
        r = s.post(f"{API}/missions/decompose", json=payload, timeout=20)
        assert r.status_code == 200, r.text
        return payload, r.json()

    def test_decompose_returns_mission_with_six_tasks(self, s):
        payload, d = self._create_mission(s)
        assert d["objective"] == payload["objective"]
        assert d["priority"] == "hoch"
        assert "tasks" in d and len(d["tasks"]) == 6

    def test_decompose_persists_tasks(self, s):
        _, d = self._create_mission(s)
        g = s.get(f"{API}/missions/{d['id']}")
        assert g.status_code == 200
        assert len(g.json()["tasks"]) == 6

    def test_decompose_writes_activity_log(self, s):
        payload, _ = self._create_mission(s)
        logs = s.get(f"{API}/activity-logs").json()
        assert any(payload["objective"][:30] in (l.get("message") or "") for l in logs)


# ----------------- Workflows -----------------
class TestWorkflows:
    def test_list(self, s):
        r = s.get(f"{API}/workflows")
        assert r.status_code == 200
        wfs = r.json()
        assert len(wfs) == 5

    def test_get_with_steps_and_runs(self, s):
        wid = s.get(f"{API}/workflows").json()[0]["id"]
        r = s.get(f"{API}/workflows/{wid}")
        assert r.status_code == 200
        d = r.json()
        assert "steps" in d and len(d["steps"]) >= 1
        assert "recent_runs" in d

    def test_run_sets_running(self, s):
        wid = s.get(f"{API}/workflows").json()[0]["id"]
        r = s.post(f"{API}/workflows/{wid}/run")
        assert r.status_code == 200
        run = r.json()
        assert run["status"] == "running"
        # confirm workflow status updated
        wf = s.get(f"{API}/workflows/{wid}").json()
        assert wf["status"] == "running"


# ----------------- Knowledge -----------------
class TestKnowledge:
    def test_crud(self, s):
        r = s.get(f"{API}/knowledge")
        assert r.status_code == 200 and len(r.json()) >= 1
        # create
        payload = {"title": "TEST_Item", "type": "Playbook", "body": "Hallo", "tags": ["test"]}
        c = s.post(f"{API}/knowledge", json=payload)
        assert c.status_code == 200
        kid = c.json()["id"]
        assert c.json()["active"]
        # patch toggle active
        p = s.patch(f"{API}/knowledge/{kid}", json={"data": {"active": False}})
        assert p.status_code == 200 and not p.json()["active"]
        # delete
        d = s.delete(f"{API}/knowledge/{kid}")
        assert d.status_code == 200


# ----------------- Execution -----------------
class TestExecution:
    def test_execution_view(self, s):
        r = s.get(f"{API}/execution")
        assert r.status_code == 200
        d = r.json()
        for k in ("active_missions", "timeline", "running"):
            assert k in d

    def test_intervene(self, s):
        r = s.post(f"{API}/execution/intervene", json={"action": "approve", "note": "TEST"})
        assert r.status_code == 200
        assert "freigegeben" in r.json()["message"] or "approve" in r.json()["message"]


# ----------------- Approvals -----------------
class TestApprovals:
    def test_list(self, s):
        r = s.get(f"{API}/approvals")
        assert r.status_code == 200 and len(r.json()) >= 1

    def test_approve_and_reject(self, s):
        items = s.get(f"{API}/approvals").json()
        pending = [a for a in items if a["status"] == "ausstehend"]
        if len(pending) < 2:
            pytest.skip("need 2 pending approvals")
        a1 = s.post(f"{API}/approvals/{pending[0]['id']}/approve", json={"note": "ok"})
        assert a1.status_code == 200 and a1.json()["status"] == "freigegeben"
        a2 = s.post(f"{API}/approvals/{pending[1]['id']}/reject", json={"note": "nope"})
        assert a2.status_code == 200 and a2.json()["status"] == "abgelehnt"


# ----------------- Analytics -----------------
class TestAnalytics:
    def test_analytics(self, s):
        r = s.get(f"{API}/analytics")
        assert r.status_code == 200
        d = r.json()
        for k in ("kpis", "agent_utilization", "throughput", "trust_trend", "approvals"):
            assert k in d


# ----------------- Settings + Integrations -----------------
class TestSettings:
    def test_get_settings(self, s):
        r = s.get(f"{API}/settings")
        assert r.status_code == 200
        d = r.json()
        assert "workspace_name" in d and "integrations" in d
        assert len(d["integrations"]) >= 1

    def test_update_settings_persists(self, s):
        original = s.get(f"{API}/settings").json().get("workspace_name")
        new_name = "TEST_Workspace"
        u = s.put(f"{API}/settings", json={"data": {"workspace_name": new_name}})
        assert u.status_code == 200
        assert s.get(f"{API}/settings").json()["workspace_name"] == new_name
        # restore
        s.put(f"{API}/settings", json={"data": {"workspace_name": original}})

    def test_toggle_integration(self, s):
        integ = s.get(f"{API}/settings").json()["integrations"][0]
        new_state = not integ["enabled"]
        r = s.patch(f"{API}/integrations/{integ['id']}", json={"data": {"enabled": new_state}})
        assert r.status_code == 200 and r.json()["enabled"] is new_state
        # restore
        s.patch(f"{API}/integrations/{integ['id']}", json={"data": {"enabled": integ['enabled']}})
