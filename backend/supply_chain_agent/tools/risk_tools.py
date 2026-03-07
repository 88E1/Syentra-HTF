import json
import os

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "data")

def calculate_risk_score(disruption_type: str, region: str, affected_supplier_ids: str) -> str:
    """Calculate disruption risk score (0-100) based on disruption type, affected region, and which suppliers are impacted. Higher scores mean higher risk. affected_supplier_ids is a comma-separated string."""
    type_weights = {"earthquake": 90, "tsunami": 95, "shipping_disruption": 70, "geopolitical": 80, "supplier_bankruptcy": 85, "pandemic": 75, "cyberattack": 65, "trade_war": 70, "climate": 60}
    base = type_weights.get(disruption_type, 50)
    ids = [s.strip() for s in affected_supplier_ids.split(",") if s.strip()]
    with open(os.path.join(DATA_DIR, "suppliers.json")) as f:
        suppliers = json.load(f)
    total_share = sum(s.get("share_pct", 0) for s in suppliers if s["id"] in ids)
    concentration_factor = min(total_share / 100, 1.0)
    score = min(100, base * (0.5 + 0.5 * concentration_factor))
    return json.dumps({"risk_score": round(score, 1), "disruption_type": disruption_type, "region": region, "affected_suppliers": ids, "supplier_share_pct": total_share, "concentration_risk": "HIGH" if total_share > 50 else "MODERATE" if total_share > 25 else "LOW"})

def estimate_revenue_at_risk(risk_score: float, affected_product_ids: str) -> str:
    """Estimate revenue at risk in EUR based on the risk score and affected products. affected_product_ids is a comma-separated string of product IDs."""
    with open(os.path.join(DATA_DIR, "manufacturer_profile.json")) as f:
        profile = json.load(f)
    with open(os.path.join(DATA_DIR, "inventory.json")) as f:
        inventory = json.load(f)
    ids = [p.strip() for p in affected_product_ids.split(",") if p.strip()]
    affected = [p for p in inventory if p["id"] in ids]
    daily_revenue = profile["revenue_eur"] / 365
    affected_share = sum(p.get("daily_usage_rate", 0) * p.get("unit_cost_eur", 0) for p in affected) if affected else daily_revenue * 0.6
    prob = risk_score / 100
    delay_days = int(risk_score / 5)
    revenue_at_risk = affected_share * delay_days * prob * 3
    sla_penalties = profile.get("sla_penalty_per_day_eur", 50000) * delay_days * prob
    return json.dumps({"revenue_at_risk_eur": round(revenue_at_risk), "sla_penalties_eur": round(sla_penalties), "estimated_delay_days": delay_days, "disruption_probability_pct": round(prob * 100, 1), "total_exposure_eur": round(revenue_at_risk + sla_penalties)})
