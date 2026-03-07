import json
import os

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "data")

def get_supplier_info(supplier_id: str) -> str:
    """Get detailed information about a specific supplier by their ID. Returns supplier profile including location, products, health score, and risk factors."""
    with open(os.path.join(DATA_DIR, "suppliers.json")) as f:
        suppliers = json.load(f)
    supplier = next((s for s in suppliers if s["id"] == supplier_id), None)
    if not supplier:
        return f"Supplier {supplier_id} not found."
    return json.dumps(supplier, indent=2)

def list_all_suppliers() -> str:
    """List all suppliers with their health scores and key metrics. Use this to get an overview of the supplier base."""
    with open(os.path.join(DATA_DIR, "suppliers.json")) as f:
        suppliers = json.load(f)
    summary = [{"id": s["id"], "name": s["name"], "country": s["country"], "health_score": s["health_score"], "share_pct": s.get("share_pct", 0)} for s in suppliers]
    return json.dumps(summary, indent=2)

def calculate_supplier_health_score(supplier_id: str) -> str:
    """Calculate and return the current health score for a supplier based on delivery reliability, financial stability, and risk factors."""
    with open(os.path.join(DATA_DIR, "suppliers.json")) as f:
        suppliers = json.load(f)
    supplier = next((s for s in suppliers if s["id"] == supplier_id), None)
    if not supplier:
        return f"Supplier {supplier_id} not found."
    score = supplier.get("health_score", 50)
    reliability = supplier.get("delivery_reliability_pct", 90)
    fin = {"A": 30, "B": 20, "C": 10}.get(supplier.get("financial_stability", "B"), 15)
    risk_penalty = len(supplier.get("risk_factors", [])) * 5
    adjusted = min(100, max(0, score * 0.4 + reliability * 0.3 + fin + 20 - risk_penalty))
    return json.dumps({"supplier_id": supplier_id, "name": supplier["name"], "health_score": round(adjusted, 1), "delivery_reliability": reliability, "financial_stability": supplier.get("financial_stability"), "risk_count": len(supplier.get("risk_factors", []))})
