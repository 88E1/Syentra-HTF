from google.adk.agents import LlmAgent
from ..tools.risk_tools import calculate_risk_score, estimate_revenue_at_risk
from ..tools.supplier_tools import get_supplier_info, list_all_suppliers
from ..tools.memory_tools import query_past_disruptions, get_manufacturer_profile
from ..prompts.risk import RISK_PROMPT

risk_engine_agent = LlmAgent(
    name="risk_engine_agent",
    model="gemini-2.5-flash",
    description="Risk Intelligence Engine that calculates disruption probability, models operational impact, and estimates revenue at risk.",
    instruction=RISK_PROMPT,
    tools=[calculate_risk_score, estimate_revenue_at_risk, get_supplier_info, list_all_suppliers, query_past_disruptions, get_manufacturer_profile],
    output_key="risk_assessment",
)
