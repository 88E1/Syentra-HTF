import json
import os

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "data")

def get_inventory_status(product_id: str = "") -> str:
    """Get current inventory status for a specific product or all products. Shows stock levels, days of supply, and reorder status."""
    with open(os.path.join(DATA_DIR, "inventory.json")) as f:
        inventory = json.load(f)
    if product_id:
        product = next((p for p in inventory if p["id"] == product_id), None)
        return json.dumps(product, indent=2) if product else f"Product {product_id} not found."
    return json.dumps(inventory, indent=2)

def check_reorder_points() -> str:
    """Check all products against their reorder points. Returns products that need reordering or are critically low."""
    with open(os.path.join(DATA_DIR, "inventory.json")) as f:
        inventory = json.load(f)
    alerts = []
    for p in inventory:
        if p["current_stock_units"] <= p["reorder_point"]:
            alerts.append({"id": p["id"], "name": p["name"], "status": p["status"], "current_stock": p["current_stock_units"], "reorder_point": p["reorder_point"], "days_of_supply": p["days_of_supply"]})
    if not alerts:
        return "All products are above reorder points."
    return json.dumps({"reorder_alerts": alerts, "count": len(alerts)}, indent=2)
