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
# Gap 1: Agent chat with reasoning traces
# ---------------------------------------------------------------------------

@app.post("/api/agent/chat")
async def agent_chat(req: ChatRequest):
    global DEMO_MODE
    session_id = req.session_id or str(uuid.uuid4())

    if DEMO_MODE:
        await asyncio.sleep(2)
        is_briefing = "[PROACTIVE SUPPLY CHAIN BRIEFING]" in req.message
        return {
            "response": DEMO_BRIEFING_RESPONSE if is_briefing else DEMO_RESPONSE,
            "session_id": session_id,
            "traces": DEMO_BRIEFING_TRACES if is_briefing else DEMO_TRACES,
        }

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
# Gap 2: Human-in-the-loop action review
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
# Gap 3: Demo mode
# ---------------------------------------------------------------------------

DEMO_ALERTS = [
    {
        "id": "demo-eq-taiwan",
        "title": "M7.2 Earthquake strikes Hsinchu, Taiwan — semiconductor hub at risk",
        "message": "Multiple chip fabrication facilities reported halted. TSMC and UMC production suspended.",
        "severity": "critical",
        "countries": ["TW"],
        "source": "USGS / Reuters",
        "timestamp": datetime.utcnow().isoformat() + "Z",
    },
    {
        "id": "demo-tsmc-halt",
        "title": "TSMC halts production at 3 fabs following earthquake damage assessment",
        "message": "Estimated 2-4 week production halt. Global chip supply impact expected within 10 days.",
        "severity": "critical",
        "countries": ["TW"],
        "source": "Nikkei Asia",
        "timestamp": datetime.utcnow().isoformat() + "Z",
    },
    {
        "id": "demo-shipping-delay",
        "title": "Major shipping delays across East Asia ports following seismic activity",
        "message": "Kaohsiung and Keelung ports operating at reduced capacity. Container rerouting to Busan and Yokohama.",
        "severity": "high",
        "countries": ["TW", "KR", "JP"],
        "source": "Freightwaves",
        "timestamp": datetime.utcnow().isoformat() + "Z",
    },
    {
        "id": "demo-supply-shortage",
        "title": "Global semiconductor shortage warning issued by industry consortium",
        "message": "SEMI and SIA issue joint advisory: expect 15-25% supply reduction for automotive and industrial chips over next 6 weeks.",
        "severity": "high",
        "countries": ["TW", "KR", "JP", "US", "DE"],
        "source": "SEMI / SIA Advisory",
        "timestamp": datetime.utcnow().isoformat() + "Z",
    },
]

DEMO_PROMPT = """URGENT: A 7.2 magnitude earthquake has struck near Hsinchu, Taiwan - the heart of the global semiconductor manufacturing hub.
Multiple chip fabrication facilities are reported to have halted production, including those operated by TSMC and other major foundries.

As the Supply Chain Resilience Agent, I need you to:

1. **Assess the situation**: Which of our suppliers are affected? What products are at risk?
2. **Calculate risk exposure**: What is our disruption probability? How much revenue is at risk?
3. **Generate mitigation strategies**: Give me at least 3 options with cost/time/risk trade-offs
4. **Draft immediate actions**: Prepare supplier communications, PO adjustments, and executive escalation
5. **Check historical context**: Have we dealt with similar disruptions before? What worked?

This is a critical situation requiring immediate action."""

DEMO_MODE = False

DEMO_RESPONSE = """**CRITICAL SUPPLY CHAIN DISRUPTION — TAIWAN EARTHQUAKE ASSESSMENT**

**1. SITUATION ANALYSIS (Perception Layer)**

A M7.2 earthquake near Hsinchu, Taiwan has directly impacted our primary supplier **TechSemi Taiwan**, which supplies **60% of our semiconductor components**. Three TSMC fabrication facilities have halted production. Kaohsiung and Keelung ports are operating at reduced capacity.

**Affected suppliers:**
- **TechSemi Taiwan** (SUP-001) — 60% supply share, health score dropping to 35/100
- **KoreaParts Co** (SUP-002) — 25% share, indirectly affected via shipping delays
- **EuroComponents GmbH** (SUP-003) — 15% share, unaffected

**Affected products:** Precision Control Units (PCU-100), Sensor Arrays (SA-200)

---

**2. RISK ASSESSMENT (Risk Engine)**

| Metric | Value |
|--------|-------|
| Disruption Probability | 85% |
| Risk Score | 85/100 |
| Revenue at Risk | €2,304,000 |
| SLA Penalties (est.) | €900,000 |
| Total Exposure | €3,204,000 |
| Estimated Delay | 18 days |
| Concentration Risk | HIGH (60% single-source) |

---

**3. MITIGATION STRATEGIES (Planning Engine — 3 iterations, all approved)**

**Strategy A — Emergency Supplier Switch**
Switch 40% of TechSemi volume to KoreaParts Co. Cost: +15%, Lead time: 3 weeks, Risk reduction: 65%
Overall score: 72.5 — STRONGLY RECOMMENDED

**Strategy B — Buffer Stock Build**
Increase EuroComponents order by 200% to bridge the gap. Cost: +22%, Lead time: 1 week, Risk reduction: 45%
Overall score: 61.0 — RECOMMENDED

**Strategy C — Customer SLA Renegotiation**
Proactively notify key customers of potential delays and renegotiate delivery windows. Cost: 0%, Lead time: immediate, Risk reduction: 30%
Overall score: 58.0 — RECOMMENDED

**Strategy D — Combined A + C (Optimal)**
Execute supplier switch AND proactive SLA renegotiation in parallel. Cost: +12%, Lead time: 2 weeks, Risk reduction: 80%
Overall score: 82.0 — STRONGLY RECOMMENDED ✓

---

**4. DRAFTED ACTIONS (Pending Your Approval)**

**Action 1 — Urgent Supplier Email:**
{
  "to": "procurement@techsemitaiwan.com",
  "subject": "[URGENT] Production Status Inquiry — Earthquake Impact Assessment",
  "body": "Dear TechSemi Taiwan Team,\\n\\nWe are writing regarding the M7.2 earthquake near Hsinchu. As a critical partner supplying 60% of our semiconductor components, we urgently need:\\n\\n1. Current production status and estimated recovery timeline\\n2. Inventory levels of PCU-100 and SA-200 components at your facility\\n3. Any planned rerouting through alternative facilities\\n\\nPlease confirm receipt and provide your response within 24 hours.\\n\\nBest regards,\\nPrecision AutoTech GmbH\\nSupply Chain Operations",
  "urgency": "critical",
  "drafted_at": "2026-03-07T00:45:00Z",
  "status": "pending_approval"
}

**Action 2 — Purchase Order Adjustment:**
{
  "product": "Precision Control Units (PCU-100)",
  "current_quantity": 5000,
  "recommended_quantity": 12000,
  "change_pct": 140.0,
  "reason": "Emergency buffer build via EuroComponents to offset TechSemi Taiwan production halt. 18-day disruption window requires 2.4x normal order volume.",
  "suggested_at": "2026-03-07T00:45:00Z",
  "status": "pending_approval",
  "risk_level": "high"
}

**Action 3 — Executive Escalation:**
{
  "alert_type": "escalation",
  "title": "Critical Supply Chain Disruption — Taiwan Earthquake",
  "severity": "critical",
  "summary": "M7.2 earthquake has halted our primary semiconductor supplier (60% of supply). Total exposure: €3.2M including €900K in potential SLA penalties. 18-day estimated delay. Recommended strategy: Combined supplier switch + customer notification (82/100 score).",
  "recommended_action": "Approve emergency supplier switch to KoreaParts Co and initiate proactive SLA renegotiation with top 5 customers within 24 hours.",
  "created_at": "2026-03-07T00:45:00Z",
  "status": "pending_approval",
  "escalated_to": "VP Operations"
}

---

**5. HISTORICAL CONTEXT (Memory)**

Similar disruption found: **2024 Tainan Earthquake** (M6.4, Feb 2024). That event caused a 12-day delay with €1.1M revenue impact. Mitigation applied: dual-sourcing with KoreaParts. Effectiveness: 78%. Lesson learned: *"Initiate supplier switch within 48 hours — delays beyond that increased costs by 35%."*

**Recommendation:** Act within 24 hours on Strategy D for optimal outcome."""

DEMO_TRACES = [
    {"agent": "supply_chain_coordinator", "type": "response", "timestamp": "2026-03-07T00:44:00Z"},
    {"agent": "news_scanner", "type": "response", "timestamp": "2026-03-07T00:44:01Z"},
    {"agent": "supplier_health_monitor", "type": "tool_call", "tool": "list_all_suppliers", "input": {}, "timestamp": "2026-03-07T00:44:01Z"},
    {"agent": "supplier_health_monitor", "type": "tool_result", "tool": "list_all_suppliers", "output": "[{\"id\":\"SUP-001\",\"name\":\"TechSemi Taiwan\",\"share_pct\":60},{\"id\":\"SUP-002\",\"name\":\"KoreaParts Co\",\"share_pct\":25}]", "timestamp": "2026-03-07T00:44:02Z"},
    {"agent": "supplier_health_monitor", "type": "tool_call", "tool": "calculate_supplier_health_score", "input": {"supplier_id": "SUP-001"}, "timestamp": "2026-03-07T00:44:02Z"},
    {"agent": "supplier_health_monitor", "type": "tool_result", "tool": "calculate_supplier_health_score", "output": "{\"health_score\":35,\"delivery_reliability\":42,\"risk_count\":4}", "timestamp": "2026-03-07T00:44:03Z"},
    {"agent": "erp_monitor", "type": "tool_call", "tool": "get_inventory_status", "input": {}, "timestamp": "2026-03-07T00:44:01Z"},
    {"agent": "erp_monitor", "type": "tool_result", "tool": "get_inventory_status", "output": "{\"products\":[{\"id\":\"PCU-100\",\"stock\":5000,\"days_supply\":12}]}", "timestamp": "2026-03-07T00:44:02Z"},
    {"agent": "erp_monitor", "type": "tool_call", "tool": "check_reorder_points", "input": {}, "timestamp": "2026-03-07T00:44:03Z"},
    {"agent": "erp_monitor", "type": "tool_result", "tool": "check_reorder_points", "output": "{\"reorder_alerts\":[{\"id\":\"PCU-100\",\"status\":\"CRITICAL\"}]}", "timestamp": "2026-03-07T00:44:04Z"},
    {"agent": "risk_engine_agent", "type": "tool_call", "tool": "calculate_risk_score", "input": {"disruption_type": "earthquake", "region": "Taiwan", "affected_supplier_ids": "SUP-001"}, "timestamp": "2026-03-07T00:44:05Z"},
    {"agent": "risk_engine_agent", "type": "tool_result", "tool": "calculate_risk_score", "output": "{\"risk_score\":85,\"concentration_risk\":\"HIGH\",\"supplier_share_pct\":60}", "timestamp": "2026-03-07T00:44:06Z"},
    {"agent": "risk_engine_agent", "type": "tool_call", "tool": "estimate_revenue_at_risk", "input": {"risk_score": 85, "affected_product_ids": "PCU-100,SA-200"}, "timestamp": "2026-03-07T00:44:06Z"},
    {"agent": "risk_engine_agent", "type": "tool_result", "tool": "estimate_revenue_at_risk", "output": "{\"revenue_at_risk_eur\":2304000,\"sla_penalties_eur\":900000,\"estimated_delay_days\":18}", "timestamp": "2026-03-07T00:44:07Z"},
    {"agent": "scenario_generator", "type": "tool_call", "tool": "compare_strategies", "input": {"strategies_json": "[{\"name\":\"Supplier Switch\",\"additional_cost_pct\":15,\"lead_time_weeks\":3,\"risk_reduction_pct\":65}]"}, "timestamp": "2026-03-07T00:44:08Z"},
    {"agent": "scenario_generator", "type": "tool_result", "tool": "compare_strategies", "output": "{\"ranked_strategies\":[{\"name\":\"Combined A+C\",\"overall_score\":82.0}],\"best_strategy\":\"Combined A+C\"}", "timestamp": "2026-03-07T00:44:09Z"},
    {"agent": "strategy_critic", "type": "response", "timestamp": "2026-03-07T00:44:10Z"},
    {"agent": "draft_actions", "type": "tool_call", "tool": "draft_supplier_email", "input": {"supplier_name": "TechSemi Taiwan", "subject": "Production Status Inquiry", "urgency": "critical"}, "timestamp": "2026-03-07T00:44:11Z"},
    {"agent": "draft_actions", "type": "tool_call", "tool": "suggest_po_adjustment", "input": {"product_name": "PCU-100", "current_quantity": 5000, "new_quantity": 12000}, "timestamp": "2026-03-07T00:44:11Z"},
    {"agent": "draft_actions", "type": "tool_call", "tool": "create_escalation_alert", "input": {"title": "Critical Supply Chain Disruption", "severity": "critical"}, "timestamp": "2026-03-07T00:44:12Z"},
    {"agent": "human_review", "type": "response", "timestamp": "2026-03-07T00:44:13Z"},
    {"agent": "memory_agent", "type": "tool_call", "tool": "query_past_disruptions", "input": {"query": "earthquake Taiwan semiconductor"}, "timestamp": "2026-03-07T00:44:14Z"},
    {"agent": "memory_agent", "type": "tool_result", "tool": "query_past_disruptions", "output": "{\"disruptions\":[{\"type\":\"earthquake\",\"region\":\"Taiwan\",\"date\":\"2024-02-15\",\"impact_days\":12}]}", "timestamp": "2026-03-07T00:44:15Z"},
    {"agent": "memory_agent", "type": "tool_call", "tool": "log_disruption", "input": {"disruption_type": "earthquake", "region": "Taiwan", "severity": "critical"}, "timestamp": "2026-03-07T00:44:15Z"},
]

DEMO_BRIEFING_RESPONSE = """**KEY THREATS**
- **Taiwan earthquake** — Direct hit on TechSemi Taiwan (60% of our semiconductor supply). TSMC fab halt will cascade to our PCU-100 and SA-200 production within 10 days.
- **East Asia shipping delays** — Kaohsiung port reduced capacity affects inbound from Taiwan and Korea. Expect 5-8 day additional transit time.

**FINANCIAL EXPOSURE**
- Procurement: +15-22% on emergency sourcing from alternatives
- Shipping: +€120K for container rerouting via Busan
- Revenue at risk: €2.3M over 18-day disruption window
- SLA penalties: up to €900K if customer deliveries slip

**TOP 3 ACTIONS**
1. **Contact TechSemi Taiwan NOW** — Get production status and recovery ETA. Timeline: today.
2. **Activate KoreaParts emergency capacity** — Begin supplier switch for 40% of volume. Timeline: 48 hours.
3. **Notify top 5 customers** — Proactive SLA renegotiation before penalties trigger. Timeline: this week.

**RISK RATING:** CRITICAL — Primary supplier halted, high concentration risk, immediate action required.

---

**DRAFTED ACTIONS (Pending Your Approval)**

**Action 1 — Supplier Status Inquiry:**
{
  "to": "procurement@techsemitaiwan.com",
  "subject": "[URGENT] Earthquake Impact — Production Status Request",
  "body": "Dear TechSemi Taiwan Team,\\n\\nFollowing the earthquake near Hsinchu, we need an immediate status update on:\\n\\n1. Current fab production status and estimated recovery timeline\\n2. Available inventory of PCU-100 and SA-200 components\\n3. Any contingency plans for alternate facility routing\\n\\nPlease respond within 24 hours. This is a priority escalation.\\n\\nRegards,\\nSupply Chain Operations",
  "urgency": "critical",
  "drafted_at": "2026-03-07T00:45:00Z",
  "status": "pending_approval"
}

**Action 2 — Emergency PO to KoreaParts:**
{
  "product": "Sensor Arrays (SA-200)",
  "current_quantity": 3000,
  "recommended_quantity": 7500,
  "change_pct": 150.0,
  "reason": "Emergency sourcing to offset TechSemi Taiwan halt. Redirecting 40% of volume to KoreaParts Co as primary backup supplier during disruption window.",
  "suggested_at": "2026-03-07T00:45:00Z",
  "status": "pending_approval",
  "risk_level": "high"
}

**Action 3 — Customer Notification:**
{
  "to": "key-accounts@precisionautotech.com",
  "subject": "Proactive Notice — Potential Delivery Delay for PCU-100 Orders",
  "body": "Dear Valued Customer,\\n\\nWe are proactively informing you of a potential 10-15 day delay on Precision Control Unit (PCU-100) deliveries due to a supplier disruption in Taiwan.\\n\\nWe have already activated contingency sourcing and expect to minimize impact. Our team will provide weekly updates.\\n\\nWe appreciate your partnership and are committed to transparent communication.\\n\\nBest regards,\\nPrecision AutoTech GmbH",
  "urgency": "high",
  "drafted_at": "2026-03-07T00:45:00Z",
  "status": "pending_approval"
}"""

DEMO_BRIEFING_TRACES = [
    {"agent": "supply_chain_coordinator", "type": "response", "timestamp": "2026-03-07T00:44:00Z"},
    {"agent": "risk_engine_agent", "type": "tool_call", "tool": "calculate_risk_score", "input": {"disruption_type": "earthquake", "region": "Taiwan", "affected_supplier_ids": "SUP-001"}, "timestamp": "2026-03-07T00:44:01Z"},
    {"agent": "risk_engine_agent", "type": "tool_result", "tool": "calculate_risk_score", "output": "{\"risk_score\":85,\"concentration_risk\":\"HIGH\"}", "timestamp": "2026-03-07T00:44:02Z"},
    {"agent": "risk_engine_agent", "type": "tool_call", "tool": "estimate_revenue_at_risk", "input": {"risk_score": 85, "affected_product_ids": "PCU-100,SA-200"}, "timestamp": "2026-03-07T00:44:03Z"},
    {"agent": "risk_engine_agent", "type": "tool_result", "tool": "estimate_revenue_at_risk", "output": "{\"revenue_at_risk_eur\":2304000,\"sla_penalties_eur\":900000}", "timestamp": "2026-03-07T00:44:04Z"},
]


@app.post("/api/demo/trigger")
async def trigger_demo():
    global DEMO_MODE
    DEMO_MODE = True
    from alert_fetcher import live_alerts
    for alert in DEMO_ALERTS:
        if not any(a.get("id") == alert["id"] for a in live_alerts):
            live_alerts.append(alert)
    return {"alerts": DEMO_ALERTS, "prompt": DEMO_PROMPT}


# ---------------------------------------------------------------------------
# Gap 4: Proactive inventory & supplier health monitoring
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
# Gap 5: Supplier health endpoint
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
# Gap 6: What-if simulation compare endpoint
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
