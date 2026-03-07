<div align="center">
  <img width="388" height="130" alt="image-removebg-preview (1)" src="https://github.com/user-attachments/assets/513a2e43-82d7-4dd7-8e71-a3f91da1aea8" />
</div>
<h1 align="center">
    Synetra - Your 24/7 Supply Chain Agent 
</h1>
<p align="center">
   Synetra works your supply chain 24/7 so you can sleep like a baby...
</p>

## Demo

https://github.com/user-attachments/assets/2f83cdf9-46cc-4203-be80-bec6f556fbe5

## Architecture

Synetra Monitors global news, assesses risk to your supply chain, and drafts operational responses for human approval.

Built with Google ADK and Gemini 2.5 Flash.

A root coordinator agent delegates to five sub-agents:

- **Perception** — Parallel monitoring of RSS news feeds, supplier health, and inventory levels
- **Risk Engine** — Disruption probability, concentration risk, revenue-at-risk calculation
- **Planning Engine** — Iterative strategy generation with a generate-critique loop (up to 3 rounds)
- **Action Layer** — Drafts supplier emails, PO adjustments, and escalation alerts for human review
- **Memory** — Logs disruptions and retrieves historical context

### Data flow

RSS feeds → Gemini classification by severity/country → filtered to user's profile countries → agent briefing with actions → human/autonomous approval.

## Setup

**Requirements:** Python 3.11+, Node.js 18+, [Gemini API key](https://aistudio.google.com/apikey)

```bash
# Backend
cd backend
pip install -r requirements.txt
cp .env.example .env    # add your GOOGLE_API_KEY
python -m uvicorn main:app --host 0.0.0.0 --port 8000

# Frontend
cd frontend
npm install
npm run dev
```

Frontend: `http://localhost:3001` — Backend: `http://localhost:8000`

## Usage

1. Open the app and click **Profile** to configure your industry, products, and source/destination countries
2. Alerts populate automatically, filtered to your profile
3. The agent analyzes incoming alerts and produces a risk briefing
4. Ask follow-up questions in the chat
5. Review and approve/reject drafted actions

## Structure

```
backend/
  main.py                  FastAPI server
  alert_fetcher.py         RSS ingestion + classification
  supply_chain_agent/
    agent.py               Root coordinator
    sub_agents/             perception, risk_engine, planning_engine, action_layer, memory
    tools/                  supplier, inventory, risk, simulation, action, memory tools
    prompts/                Coordinator system prompt

frontend/
  src/
    app/panel-layout.ts     Layout
    components/             AgentChatPanel, AlertsPanel, DeckGLMap, OnboardingModal
    styles/main.css
```

## Stack

Google ADK, Gemini 2.5 Flash, FastAPI, TypeScript, Vite, deck.gl, feedparser
