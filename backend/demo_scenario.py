"""
Taiwan Earthquake Demo Scenario
================================
This script simulates the full pipeline:
1. Perception: earthquake near Hsinchu detected
2. Risk Assessment: 85% disruption probability, EUR 2.3M at risk
3. Planning: generate 3 mitigation strategies
4. Action: draft emails, PO adjustments, escalation
5. Memory: log event, compare to 2021 chip shortage

Run: python demo_scenario.py
Requires: google-adk and Vertex AI credentials configured in .env
"""
import asyncio
import json
import sys
import os

sys.path.insert(0, os.path.dirname(__file__))

from dotenv import load_dotenv
load_dotenv()

DEMO_MESSAGE = """
URGENT: A 7.2 magnitude earthquake has struck near Hsinchu, Taiwan - the heart of the global semiconductor manufacturing hub. 
Multiple chip fabrication facilities are reported to have halted production, including those operated by TSMC and other major foundries.

As the Supply Chain Resilience Agent for Precision AutoTech GmbH, I need you to:

1. **Assess the situation**: Which of our suppliers are affected? What products are at risk?
2. **Calculate risk exposure**: What is our disruption probability? How much revenue is at risk? How many days of production delay can we expect?
3. **Generate mitigation strategies**: Give me at least 3 options with cost/time/risk trade-offs
4. **Draft immediate actions**: Prepare supplier communications, PO adjustments, and executive escalation
5. **Check historical context**: Have we dealt with similar disruptions before? What worked?

This is a critical situation - our buffer inventory is only 2 weeks and our SLA penalties are EUR 50K/day.
"""

async def run_demo():
    try:
        from google.adk.runners import Runner
        from google.adk.sessions import InMemorySessionService
        from google.genai import types
        from supply_chain_agent import root_agent
    except ImportError as e:
        print(f"[ERROR] Missing dependency: {e}")
        print("Install with: pip install -r requirements.txt")
        print("Configure .env with Vertex AI credentials")
        return

    print("=" * 70)
    print("SUPPLY CHAIN RESILIENCE AGENT - TAIWAN EARTHQUAKE DEMO")
    print("=" * 70)
    print()

    session_service = InMemorySessionService()
    runner = Runner(
        agent=root_agent,
        app_name="supply_chain_agent",
        session_service=session_service,
    )

    session = await session_service.create_session(
        app_name="supply_chain_agent",
        user_id="demo_user",
        session_id="demo_session_taiwan_eq",
    )

    print("[SCENARIO] 7.2 magnitude earthquake near Hsinchu, Taiwan")
    print("[SCENARIO] TechSemi Taiwan (60% supplier share) likely affected")
    print("[SCENARIO] Buffer inventory: 2 weeks | SLA penalty: EUR 50K/day")
    print()
    print("-" * 70)
    print("[USER MESSAGE]")
    print(DEMO_MESSAGE.strip())
    print("-" * 70)
    print()
    print("[AGENT RESPONSE]")
    print()

    content = types.Content(
        role="user",
        parts=[types.Part.from_text(text=DEMO_MESSAGE)]
    )

    full_response = ""
    async for event in runner.run_async(
        user_id="demo_user",
        session_id="demo_session_taiwan_eq",
        new_message=content,
    ):
        if event.content and event.content.parts:
            for part in event.content.parts:
                if part.text:
                    print(part.text, end="", flush=True)
                    full_response += part.text

    print()
    print()
    print("=" * 70)
    print("DEMO COMPLETE")
    print(f"Total response length: {len(full_response)} characters")
    print("=" * 70)

if __name__ == "__main__":
    asyncio.run(run_demo())
