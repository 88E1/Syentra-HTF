from google.adk.agents import LlmAgent, SequentialAgent
from ..tools.action_tools import draft_supplier_email, suggest_po_adjustment, create_escalation_alert
from ..prompts.action import ACTION_PROMPT

draft_agent = LlmAgent(
    name="draft_actions",
    model="gemini-2.5-flash",
    description="Drafts concrete operational actions based on mitigation strategies.",
    instruction=ACTION_PROMPT,
    tools=[draft_supplier_email, suggest_po_adjustment, create_escalation_alert],
    output_key="drafted_actions",
)

review_agent = LlmAgent(
    name="human_review",
    model="gemini-2.5-flash",
    description="Reviews drafted actions and prepares them for human approval.",
    instruction="""You review drafted actions before they are sent for human approval.
For each action:
1. Verify it is complete and professional
2. Check urgency level is appropriate
3. Ensure all required information is included
4. Add a brief risk assessment for each action
5. Present all actions clearly with APPROVE/REJECT recommendation

Format your output as a clear action summary that a human operations manager can quickly review.""",
    output_key="reviewed_actions",
)

action_agent = SequentialAgent(
    name="action_agent",
    description="Action layer that drafts operational actions and prepares them for human review in sequence.",
    sub_agents=[draft_agent, review_agent],
)
