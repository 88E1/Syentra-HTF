from google.adk.agents import LlmAgent, LoopAgent
from ..tools.simulation_tools import simulate_scenario, compare_strategies
from ..tools.supplier_tools import list_all_suppliers
from ..tools.inventory_tools import get_inventory_status
from ..prompts.planning import PLANNING_PROMPT

scenario_generator = LlmAgent(
    name="scenario_generator",
    model="gemini-2.5-flash",
    description="Generates mitigation strategies and simulates their outcomes.",
    instruction=PLANNING_PROMPT,
    tools=[simulate_scenario, compare_strategies, list_all_suppliers, get_inventory_status],
    output_key="generated_strategies",
)

strategy_critic = LlmAgent(
    name="strategy_critic",
    model="gemini-2.5-flash",
    description="Critically evaluates proposed mitigation strategies for feasibility, completeness, and effectiveness.",
    instruction="""You are a critical evaluator of supply chain mitigation strategies. 
Review the proposed strategies and:
1. Score each strategy on feasibility (0-10), completeness (0-10), and effectiveness (0-10)
2. Identify gaps or risks in each strategy
3. Suggest improvements
4. If all strategies score >= 7 in all categories, output 'STRATEGIES_APPROVED' to end the review cycle.
5. If strategies need improvement, provide specific feedback for the next iteration.

Be rigorous but practical - these are time-sensitive decisions.""",
    output_key="strategy_review",
)

planning_agent = LoopAgent(
    name="planning_agent",
    description="Planning engine that iteratively generates and refines mitigation strategies through a generate-critique loop.",
    sub_agents=[scenario_generator, strategy_critic],
    max_iterations=3,
)
