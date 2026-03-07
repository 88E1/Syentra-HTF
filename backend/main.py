import asyncio
import json
import logging
import os
import uuid
from datetime import datetime
from pathlib import Path
from typing import Any

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from alert_fetcher import alert_fetch_loop, get_live_alerts

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("main")

try:
    from google.adk.runners import Runner
    from google.adk.sessions import InMemorySessionService
    from google.genai import types
    from dotenv import load_dotenv

    load_dotenv()

    from supply_chain_agent import root_agent

    session_service = InMemorySessionService()
    runner = Runner(
        agent=root_agent,
        app_name="supply_chain_agent",
        session_service=session_service,
    )
    ADK_AVAILABLE = True
except ImportError:
    ADK_AVAILABLE = False
    runner = None
    session_service = None

DATA_DIR = Path(__file__).parent / "data"

app = FastAPI(title="Supply Chain Resilience API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup_event():
    logger.info("Starting live alert fetcher background task")
    asyncio.create_task(alert_fetch_loop())
    logger.info("Starting proactive inventory/supplier check loop")
    asyncio.create_task(inventory_check_loop())


# ---------------------------------------------------------------------------
# In-memory state
# ---------------------------------------------------------------------------
pending_actions: list[dict] = []
action_reviews: list[dict] = []

manufacturer_profile: dict = {
    "company_name": "Acme Manufacturing Co.",
    "industry": "Electronics",
    "location": "San Francisco, CA",
    "tier": "OEM",
    "employees": 2500,
    "annual_revenue": "$450M",
    "key_products": ["Consumer Electronics", "IoT Devices", "Industrial Sensors"],
    "risk_tolerance": "moderate",
}


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _load_json(filename: str) -> list | dict:
    filepath = DATA_DIR / filename
    if filepath.exists():
        with open(filepath, "r", encoding="utf-8") as f:
            return json.load(f)
    return []


def _extract_traces(event: Any) -> list[dict]:
    """Extract reasoning trace entries from an ADK event."""
    traces = []
    ts = datetime.utcnow().isoformat() + "Z"
    agent_name = getattr(event, "author", None) or ""
    if hasattr(event, "actions") and event.actions:
        if hasattr(event.actions, "tool_code_execution"):
            pass
        for action in (event.actions if isinstance(event.actions, list) else [event.actions]):
            parts = getattr(action, "parts", None) or []
            for part in parts:
                fc = getattr(part, "function_call", None)
                fr = getattr(part, "function_response", None)
                if fc:
                    args = {}
                    if hasattr(fc, "args") and fc.args:
                        try:
                            args = dict(fc.args) if not isinstance(fc.args, dict) else fc.args
                        except Exception:
                            args = {"raw": str(fc.args)}
                    traces.append({
                        "agent": agent_name,
                        "type": "tool_call",
                        "tool": getattr(fc, "name", "unknown"),
                        "input": args,
                        "timestamp": ts,
                    })
                if fr:
                    output = ""
                    if hasattr(fr, "response") and fr.response:
                        try:
                            output = json.dumps(dict(fr.response))[:500]
                        except Exception:
                            output = str(fr.response)[:500]
                    traces.append({
                        "agent": agent_name,
                        "type": "tool_result",
                        "tool": getattr(fr, "name", "unknown"),
                        "output": output,
                        "timestamp": ts,
                    })
    if not traces and agent_name and event.content and event.content.parts:
        for part in event.content.parts:
            if part.text:
                traces.append({
                    "agent": agent_name,
                    "type": "response",
                    "timestamp": ts,
                })
                break
    return traces


# ---------------------------------------------------------------------------
# Pydantic models
# ---------------------------------------------------------------------------

class ChatRequest(BaseModel):
    message: str
    session_id: str = ""


class ActionReviewRequest(BaseModel):
    action_id: str
    decision: str  # "approve" or "reject"
    notes: str = ""


class StrategyInput(BaseModel):
    name: str
    additional_cost_pct: float
    lead_time_weeks: float
    risk_reduction_pct: float


class CompareRequest(BaseModel):
    strategies: list[StrategyInput]


# ---------------------------------------------------------------------------
# Agent chat with reasoning traces
# ---------------------------------------------------------------------------

@app.post("/api/agent/chat")
async def agent_chat(req: ChatRequest):
    session_id = req.session_id or str(uuid.uuid4())

    if not ADK_AVAILABLE:
        return {
            "response": "Agent backend is not available. Please install google-adk and configure credentials.",
            "session_id": req.session_id,
            "traces": [],
        }

    try:
        session = await session_service.get_session(
            app_name="supply_chain_agent", user_id="user", session_id=session_id
        )
        if not session:
            session = await session_service.create_session(
                app_name="supply_chain_agent", user_id="user", session_id=session_id
            )

        content = types.Content(role="user", parts=[types.Part.from_text(text=req.message)])
        response_text = ""
        traces: list[dict] = []
        async for event in runner.run_async(
            user_id="user", session_id=session_id, new_message=content
        ):
            try:
                event_traces = _extract_traces(event)
                traces.extend(event_traces)
            except Exception:
                pass
            if event.content and event.content.parts:
                for part in event.content.parts:
                    if part.text:
                        response_text += part.text

        return {"response": response_text, "session_id": session_id, "traces": traces}
    except Exception as e:
        err_str = str(e)
        if "429" in err_str or "RESOURCE_EXHAUSTED" in err_str:
            return {
                "response": "The Gemini API quota is temporarily exhausted. The agent will be available once the quota resets (usually within a few minutes). In the meantime, live alerts are still being monitored via keyword classification.",
                "session_id": session_id,
                "traces": [],
            }
        logger.error("Agent chat error: %s", e)
        return {
            "response": "An error occurred while processing your request. Please try again shortly.",
            "session_id": session_id,
            "traces": [],
        }


# ---------------------------------------------------------------------------
# Human-in-the-loop action review
# ---------------------------------------------------------------------------

@app.post("/api/actions/review")
async def review_action(req: ActionReviewRequest):
    review = {
        "action_id": req.action_id,
        "decision": req.decision,
        "notes": req.notes,
        "reviewed_at": datetime.utcnow().isoformat() + "Z",
    }
    action_reviews.append(review)
    for action in pending_actions:
        if action.get("id") == req.action_id:
            action["status"] = "approved" if req.decision == "approve" else "rejected"
            return {"message": f"Action {req.action_id} {req.decision}d", "action": action, "review": review}
    return {"message": f"Action {req.action_id} {req.decision}d (not in store)", "review": review}


@app.get("/api/actions")
async def get_actions():
    return {"actions": pending_actions, "reviews": action_reviews}



# ---------------------------------------------------------------------------
# Proactive inventory & supplier health monitoring
# ---------------------------------------------------------------------------

async def inventory_check_loop():
    """Background task that periodically checks inventory reorder points
    and supplier health scores, injecting alerts for critical issues."""
    await asyncio.sleep(30)  # initial delay
    from alert_fetcher import live_alerts as alert_store
    from supply_chain_agent.tools.inventory_tools import check_reorder_points
    from supply_chain_agent.tools.supplier_tools import list_all_suppliers, calculate_supplier_health_score

    while True:
        try:
            reorder_result = check_reorder_points()
            if "reorder_alerts" in reorder_result:
                data = json.loads(reorder_result)
                for item in data.get("reorder_alerts", []):
                    alert_id = f"erp-reorder-{item['id']}"
                    if not any(a.get("id") == alert_id for a in alert_store):
                        alert_store.append({
                            "id": alert_id,
                            "title": f"Low inventory: {item['name']} — {item['days_of_supply']} days remaining",
                            "message": f"Stock at {item['current_stock']} units (reorder point: {item['reorder_point']}). Status: {item['status']}.",
                            "severity": "high" if item["days_of_supply"] <= 7 else "medium",
                            "countries": [],
                            "source": "ERP Monitor",
                            "timestamp": datetime.utcnow().isoformat() + "Z",
                        })

            suppliers_raw = list_all_suppliers()
            suppliers = json.loads(suppliers_raw)
            for s in suppliers:
                health_raw = calculate_supplier_health_score(s["id"])
                health = json.loads(health_raw)
                if health.get("health_score", 100) < 60:
                    alert_id = f"supplier-health-{s['id']}"
                    if not any(a.get("id") == alert_id for a in alert_store):
                        alert_store.append({
                            "id": alert_id,
                            "title": f"Supplier health warning: {health['name']} (score: {health['health_score']})",
                            "message": f"Delivery reliability: {health.get('delivery_reliability', 'N/A')}%. Risk factors: {health.get('risk_count', 0)}.",
                            "severity": "high" if health["health_score"] < 40 else "medium",
                            "countries": [s.get("country", "")],
                            "source": "Supplier Monitor",
                            "timestamp": datetime.utcnow().isoformat() + "Z",
                        })
        except Exception as exc:
            logger.warning("Inventory check error: %s", exc)

        await asyncio.sleep(600)  # every 10 minutes


# ---------------------------------------------------------------------------
# Supplier health endpoint
# ---------------------------------------------------------------------------

@app.get("/api/suppliers/health")
async def get_supplier_health():
    suppliers = _load_json("suppliers.json")
    if not isinstance(suppliers, list):
        return {"suppliers": []}
    from supply_chain_agent.tools.supplier_tools import calculate_supplier_health_score
    enriched = []
    for s in suppliers:
        try:
            health = json.loads(calculate_supplier_health_score(s["id"]))
        except Exception:
            health = {"health_score": s.get("health_score", 0)}
        enriched.append({
            **s,
            "computed_health_score": health.get("health_score", s.get("health_score", 0)),
            "delivery_reliability": health.get("delivery_reliability", s.get("delivery_reliability_pct", 0)),
            "financial_stability": health.get("financial_stability", s.get("financial_stability", "?")),
            "risk_count": health.get("risk_count", len(s.get("risk_factors", []))),
        })
    return {"suppliers": enriched}


# ---------------------------------------------------------------------------
# What-if simulation compare endpoint
# ---------------------------------------------------------------------------

@app.post("/api/simulate/compare")
async def simulate_compare(req: CompareRequest):
    from supply_chain_agent.tools.simulation_tools import compare_strategies
    strategies_input = [s.dict() for s in req.strategies]
    result = compare_strategies(json.dumps(strategies_input))
    return json.loads(result)


# ---------------------------------------------------------------------------
# Existing endpoints
# ---------------------------------------------------------------------------

@app.get("/api/disruptions")
async def get_disruptions():
    data = _load_json("disruption_history.json")
    return {"disruptions": data}


@app.get("/api/risk/summary")
async def get_risk_summary():
    return {
        "overall_risk_score": 72,
        "risk_level": "elevated",
        "categories": [
            {"name": "Geopolitical", "score": 85, "trend": "increasing"},
            {"name": "Natural Disaster", "score": 60, "trend": "stable"},
            {"name": "Supplier Financial", "score": 55, "trend": "decreasing"},
            {"name": "Logistics", "score": 78, "trend": "increasing"},
            {"name": "Cyber", "score": 45, "trend": "stable"},
        ],
        "active_alerts": 3,
        "last_updated": "2026-03-01T08:00:00Z",
    }


@app.get("/api/suppliers")
async def get_suppliers():
    data = _load_json("suppliers.json")
    return {"suppliers": data}


@app.post("/api/actions/{action_id}/approve")
async def approve_action(action_id: str):
    for action in pending_actions:
        if action["id"] == action_id:
            action["status"] = "approved"
            return {"message": f"Action {action_id} approved", "action": action}
    return {"error": "Action not found"}, 404


@app.post("/api/actions/{action_id}/reject")
async def reject_action(action_id: str):
    for action in pending_actions:
        if action["id"] == action_id:
            action["status"] = "rejected"
            return {"message": f"Action {action_id} rejected", "action": action}
    return {"error": "Action not found"}, 404


@app.get("/api/manufacturer")
async def get_manufacturer():
    return {"profile": manufacturer_profile}


@app.post("/api/manufacturer/profile")
async def save_manufacturer_profile(profile: dict):
    global manufacturer_profile
    manufacturer_profile = profile
    return {"message": "Profile updated", "profile": manufacturer_profile}


@app.get("/api/alerts")
async def get_alerts():
    """Return alerts filtered to the manufacturer profile's source + destination countries."""
    live = get_live_alerts()
    static = _load_json("alerts.json") if not live else []
    all_alerts = live + (static if isinstance(static, list) else [])

    profile_countries: set[str] = set()
    if isinstance(manufacturer_profile, dict):
        for key in ("sourceCountries", "destinationCountries", "operatingCountry"):
            val = manufacturer_profile.get(key)
            if isinstance(val, list):
                profile_countries.update(val)
            elif isinstance(val, str) and val:
                profile_countries.add(val)

    if not profile_countries:
        return {"alerts": all_alerts, "filtered": False}

    filtered = [
        a for a in all_alerts
        if isinstance(a, dict) and profile_countries.intersection(a.get("countries", []))
    ]
    return {"alerts": filtered, "filtered": True, "profile_countries": sorted(profile_countries)}


@app.get("/api/history")
async def get_history():
    data = _load_json("disruption_history.json")
    return {"history": data}


# ---------------------------------------------------------------------------
# WebSocket for streaming agent responses
# ---------------------------------------------------------------------------

@app.websocket("/ws/agent")
async def websocket_agent(ws: WebSocket):
    await ws.accept()
    try:
        while True:
            data = await ws.receive_json()
            message = data.get("message", "")
            session_id = data.get("session_id", str(uuid.uuid4()))

            if not ADK_AVAILABLE:
                await ws.send_json({
                    "type": "error",
                    "content": "Agent backend is not available.",
                })
                continue

            try:
                session = await session_service.get_session(
                    app_name="supply_chain_agent", user_id="user", session_id=session_id
                )
                if not session:
                    session = await session_service.create_session(
                        app_name="supply_chain_agent", user_id="user", session_id=session_id
                    )

                content = types.Content(role="user", parts=[types.Part.from_text(text=message)])

                async for event in runner.run_async(
                    user_id="user", session_id=session_id, new_message=content
                ):
                    if event.content and event.content.parts:
                        for part in event.content.parts:
                            if part.text:
                                await ws.send_json({
                                    "type": "chunk",
                                    "content": part.text,
                                    "session_id": session_id,
                                })

                await ws.send_json({"type": "done", "session_id": session_id})
            except Exception as e:
                err_str = str(e)
                if "429" in err_str or "RESOURCE_EXHAUSTED" in err_str:
                    await ws.send_json({
                        "type": "chunk",
                        "content": "The Gemini API quota is temporarily exhausted. The agent will be available once the quota resets. Live alerts are still being monitored via keyword classification.",
                        "session_id": session_id,
                    })
                else:
                    await ws.send_json({
                        "type": "chunk",
                        "content": "An error occurred while processing your request. Please try again shortly.",
                        "session_id": session_id,
                    })
                await ws.send_json({"type": "done", "session_id": session_id})

    except WebSocketDisconnect:
        pass


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
