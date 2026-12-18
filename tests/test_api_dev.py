"""API integration tests for local dev mode (SQLite, no Docker/MCP required)."""

import pytest


def test_health_dev_mode(client, monkeypatch):
    monkeypatch.setenv("SUPERMON_DEV_MODE", "1")
    res = client.get("/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "healthy"
    assert data["dev_mode"] is True
    assert data["mcp_mesh"]["mode"] == "local_simulated"


def test_project_story_and_meeting_persistence(client, monkeypatch):
    monkeypatch.setenv("SUPERMON_DEV_MODE", "1")

    # 1. Create a project with github_repo_url
    create_res = client.post(
        "/api/v1/projects/",
        json={
            "name": "Local Dev Test Project",
            "description": "Testing SQLite persistence",
            "github_repo_url": "amogh18t/local-dev-test",
        },
    )
    assert create_res.status_code == 201
    created = create_res.json()
    assert created["github_repo_url"] == "amogh18t/local-dev-test"

    # 2. Fetch project hierarchy
    hier_res = client.get(f"/api/v1/projects/{created['id']}/hierarchy")
    assert hier_res.status_code == 200
    hier = hier_res.json()
    assert hier["name"] == "Local Dev Test Project"
    assert hier["github_repo"] == "amogh18t/local-dev-test"
    assert len(hier["epics"]) == 1
    raw_epic_id = int(hier["epics"][0]["id"].replace("epic-", ""))

    # 3. Create a user story with explicit priority
    story_res = client.post(
        "/api/v1/user-stories/",
        json={
            "epic_id": raw_epic_id,
            "title": "Verify local dev SQLite write",
            "priority": "Critical",
            "points": 8,
            "status": "Ready",
        },
    )
    assert story_res.status_code == 201
    story = story_res.json()
    assert story["priority"] == "Critical"
    assert story["points"] == 8

    # 4. Update user story status to Done and verify in hierarchy
    upd_res = client.put(
        f"/api/v1/user-stories/{story['id']}",
        json={"status": "Done"},
    )
    assert upd_res.status_code == 200
    assert upd_res.json()["status"] == "done"

    hier_after = client.get(f"/api/v1/projects/{created['id']}/hierarchy").json()
    statuses = {s["id"]: s["status"] for s in hier_after["epics"][0]["stories"]}
    assert statuses[f"US-{story['id']}"] == "Done"

    # 5. AI decompose project adds a story and returns updated project
    dec_res = client.post(f"/api/v1/projects/{created['id']}/decompose")
    assert dec_res.status_code == 200
    dec_data = dec_res.json()
    assert dec_data["success"] is True
    assert len(dec_data["project"]["epics"][0]["stories"]) == 3


def test_agents_and_mcp_endpoints(client, monkeypatch):
    monkeypatch.setenv("SUPERMON_DEV_MODE", "1")

    before = client.get("/api/v1/agents/status").json()
    dev_before = next(
        a for a in before["agents"] if a["id"] == "development_agent"
    )

    exec_res = client.post(
        "/api/v1/agents/execute",
        json={"agent_id": "development_agent", "project_id": "proj-1"},
    )
    assert exec_res.status_code == 200
    assert exec_res.json()["success"] is True

    after = client.get("/api/v1/agents/status").json()
    dev_after = next(
        a for a in after["agents"] if a["id"] == "development_agent"
    )
    assert dev_after["completed_tasks"] == dev_before["completed_tasks"] + 1

    mcp_res = client.get("/api/v1/communication/mcp-status")
    assert mcp_res.status_code == 200
    assert mcp_res.json()["total_servers"] == 6

    ping_res = client.post("/api/v1/communication/mcp-ping/github_mcp")
    assert ping_res.status_code == 200
    assert ping_res.json()["success"] is True
