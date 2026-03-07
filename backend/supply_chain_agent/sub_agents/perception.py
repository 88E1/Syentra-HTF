from google.adk.agents import LlmAgent, ParallelAgent
from ..tools.supplier_tools import get_supplier_info, list_all_suppliers, calculate_supplier_health_score
from ..tools.inventory_tools import get_inventory_status, check_reorder_points
from ..prompts.perception import PERCEPTION_PROMPT

news_scanner_agent = LlmAgent(
    name="news_scanner",
    model="gemini-2.5-flash",
    description="Scans for supply chain disruption news and events using web search.",
    instruction="You monitor global news for supply chain disruptions. When asked to scan for disruptions, search for recent events like earthquakes, shipping delays, geopolitical tensions, trade wars, or supplier issues that could affect manufacturing supply chains. Report findings with type, region, severity, and potential supplier impact.",
    output_key="news_scan_results",
)

supplier_health_agent = LlmAgent(
    name="supplier_health_monitor",
    model="gemini-2.5-flash",
    description="Monitors supplier health scores and identifies at-risk suppliers.",
    instruction="You monitor supplier health. Use the available tools to check supplier health scores, list all suppliers, and identify those at risk. Report any suppliers with declining health or elevated risk factors.",
    tools=[get_supplier_info, list_all_suppliers, calculate_supplier_health_score],
    output_key="supplier_health_results",
)

erp_monitor_agent = LlmAgent(
    name="erp_monitor",
    model="gemini-2.5-flash",
    description="Monitors ERP signals including inventory levels and reorder points.",
    instruction="You monitor inventory and ERP signals. Use the available tools to check inventory status and reorder points. Flag any products with critically low stock, approaching reorder points, or unusual consumption patterns.",
    tools=[get_inventory_status, check_reorder_points],
    output_key="erp_monitor_results",
)

perception_agent = ParallelAgent(
    name="perception_agent",
    description="Perception layer that concurrently monitors news, supplier health, and ERP signals for supply chain disruptions.",
    sub_agents=[news_scanner_agent, supplier_health_agent, erp_monitor_agent],
)
