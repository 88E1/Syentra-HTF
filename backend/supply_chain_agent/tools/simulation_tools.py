import json

def simulate_scenario(strategy: str, additional_cost_pct: float, lead_time_weeks: float, risk_reduction_pct: float) -> str:
    """Simulate a mitigation strategy scenario. Evaluates cost vs service trade-offs.
    strategy: description of the strategy
    additional_cost_pct: percentage increase in costs
    lead_time_weeks: new lead time in weeks
    risk_reduction_pct: how much this reduces the disruption risk (0-100)"""
    cost_score = max(0, 100 - additional_cost_pct * 3)
    time_score = max(0, 100 - lead_time_weeks * 10)
    risk_score = risk_reduction_pct
    overall = cost_score * 0.3 + time_score * 0.3 + risk_score * 0.4
    return json.dumps({
        "strategy": strategy,
        "cost_impact": {"additional_pct": additional_cost_pct, "score": round(cost_score, 1)},
        "time_impact": {"lead_time_weeks": lead_time_weeks, "score": round(time_score, 1)},
        "risk_reduction": {"pct": risk_reduction_pct, "score": round(risk_score, 1)},
        "overall_score": round(overall, 1),
        "recommendation": "STRONGLY RECOMMENDED" if overall >= 70 else "RECOMMENDED" if overall >= 50 else "CONSIDER ALTERNATIVES"
    }, indent=2)

def compare_strategies(strategies_json: str) -> str:
    """Compare multiple mitigation strategies side by side. Input is a JSON string containing array of strategy objects, each with: name, additional_cost_pct, lead_time_weeks, risk_reduction_pct."""
    strategies = json.loads(strategies_json)
    results = []
    for s in strategies:
        cost_score = max(0, 100 - s["additional_cost_pct"] * 3)
        time_score = max(0, 100 - s["lead_time_weeks"] * 10)
        risk_score = s["risk_reduction_pct"]
        overall = cost_score * 0.3 + time_score * 0.3 + risk_score * 0.4
        results.append({"name": s["name"], "overall_score": round(overall, 1), "cost_score": round(cost_score, 1), "time_score": round(time_score, 1), "risk_score": round(risk_score, 1)})
    results.sort(key=lambda x: x["overall_score"], reverse=True)
    return json.dumps({"ranked_strategies": results, "best_strategy": results[0]["name"] if results else "none"}, indent=2)
