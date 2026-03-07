import json
from datetime import datetime

def draft_supplier_email(supplier_name: str, subject: str, context: str, urgency: str) -> str:
    """Draft an email to a supplier. Returns the complete email draft ready for review.
    urgency should be: critical, high, medium, or low"""
    urgency_prefix = {"critical": "[URGENT] ", "high": "[HIGH PRIORITY] ", "medium": "", "low": ""}.get(urgency, "")
    email = {
        "to": f"procurement@{supplier_name.lower().replace(' ', '')}.com",
        "subject": f"{urgency_prefix}{subject}",
        "body": f"Dear {supplier_name} Team,\n\n{context}\n\nWe kindly request your immediate attention to this matter. Please confirm receipt and provide your response within {'24 hours' if urgency in ('critical','high') else '72 hours'}.\n\nBest regards,\nPrecision AutoTech GmbH\nSupply Chain Operations",
        "urgency": urgency,
        "drafted_at": datetime.now().isoformat(),
        "status": "pending_approval"
    }
    return json.dumps(email, indent=2)

def suggest_po_adjustment(product_name: str, current_quantity: int, new_quantity: int, reason: str) -> str:
    """Suggest a purchase order adjustment. Returns the PO change recommendation for human approval."""
    change_pct = ((new_quantity - current_quantity) / current_quantity * 100) if current_quantity > 0 else 100
    return json.dumps({
        "product": product_name,
        "current_quantity": current_quantity,
        "recommended_quantity": new_quantity,
        "change_pct": round(change_pct, 1),
        "reason": reason,
        "suggested_at": datetime.now().isoformat(),
        "status": "pending_approval",
        "risk_level": "high" if abs(change_pct) > 50 else "medium" if abs(change_pct) > 20 else "low"
    }, indent=2)

def create_escalation_alert(title: str, severity: str, summary: str, recommended_action: str) -> str:
    """Create an escalation alert for executive review. Use for high-stakes situations requiring management attention."""
    return json.dumps({
        "alert_type": "escalation",
        "title": title,
        "severity": severity,
        "summary": summary,
        "recommended_action": recommended_action,
        "created_at": datetime.now().isoformat(),
        "status": "pending_review",
        "escalated_to": "VP Operations"
    }, indent=2)
