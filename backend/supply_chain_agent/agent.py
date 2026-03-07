from google.adk.agents import LlmAgent
from .sub_agents.perception import perception_agent
from .sub_agents.risk_engine import risk_engine_agent
from .sub_agents.planning_engine import planning_agent
from .sub_agents.action_layer import action_agent
from .sub_agents.memory import memory_agent
from .prompts.coordinator import COORDINATOR_PROMPT

root_agent = LlmAgent(
    name="supply_chain_coordinator",
    model="gemini-2.5-flash",
    description="Root coordinator for supply chain resilience. Routes queries to specialized sub-agents for perception, risk assessment, planning, action execution, and memory.",
    instruction=COORDINATOR_PROMPT,
    sub_agents=[perception_agent, risk_engine_agent, planning_agent, action_agent, memory_agent],
)
