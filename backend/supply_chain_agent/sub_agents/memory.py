from google.adk.agents import LlmAgent
from ..tools.memory_tools import log_disruption, query_past_disruptions, get_manufacturer_profile
from ..prompts.memory import MEMORY_PROMPT

memory_agent = LlmAgent(
    name="memory_agent",
    model="gemini-2.5-flash",
    description="Memory and reflection system that logs disruptions, retrieves historical data, and provides lessons learned for better decision-making.",
    instruction=MEMORY_PROMPT,
    tools=[log_disruption, query_past_disruptions, get_manufacturer_profile],
    output_key="memory_output",
)
