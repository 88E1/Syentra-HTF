import json
import os

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "data")

def log_disruption(event_type: str, region: str, severity: str, description: str, affected_suppliers: str, mitigation_applied: str) -> str:
    """Log a new disruption event to the memory system for future reference. affected_suppliers is comma-separated supplier IDs."""
    from datetime import datetime
    entry = {
        "id": f"DIS-{datetime.now().strftime('%Y%m%d%H%M%S')}",
        "date": datetime.now().isoformat(),
        "type": event_type,
        "region": region,
        "severity": severity,
        "description": description,
        "affected_suppliers": [s.strip() for s in affected_suppliers.split(",")],
        "mitigation_applied": mitigation_applied,
        "status": "active"
    }
    return json.dumps({"logged": True, "event": entry}, indent=2)

def query_past_disruptions(query_type: str = "", region: str = "") -> str:
    """Query historical disruption events from memory. Filter by disruption type and/or region. Returns past events with their mitigation outcomes."""
    with open(os.path.join(DATA_DIR, "disruption_history.json")) as f:
        history = json.load(f)
    results = history
    if query_type:
        results = [h for h in results if h.get("type", "").lower() == query_type.lower()]
    if region:
        results = [h for h in results if region.lower() in h.get("region", "").lower()]
    if not results:
        return "No matching historical disruptions found."
    return json.dumps(results, indent=2)

def get_manufacturer_profile() -> str:
    """Get the current manufacturer's operational profile including suppliers, SLAs, and inventory policies."""
    with open(os.path.join(DATA_DIR, "manufacturer_profile.json")) as f:
        profile = json.load(f)
    return json.dumps(profile, indent=2)
