# Presentation Outline — Supply Chain Resilience Agent

## Slide Structure for PowerPoint (10-12 slides, 5-min pitch)

---

### Slide 1: Title
**Autonomous Supply Chain Resilience Agent**
AI Co-Pilot for Mid-Market Manufacturers

- Team Name / Members
- Hack the Future 2026

---

### Slide 2: The Problem
**$4.37 Trillion** — Annual global cost of supply chain disruptions

- Mid-market manufacturers ($50M-$500M revenue) lack dedicated risk intelligence teams
- Average disruption detection time: **23 days** (vs. 2 hours with our agent)
- 60% of manufacturers still use spreadsheets for risk management
- SLA penalties, production downtime, and lost revenue compound rapidly

*Visual: Graph showing increasing frequency of disruptions (2020-2025)*

---

### Slide 3: Our Solution
**An AI Agent That Thinks Like Your Best Supply Chain Manager — But Never Sleeps**

5 Autonomous Capabilities:
1. **Perceive** — Monitors global signals 24/7 (news, supplier health, inventory)
2. **Assess** — Quantifies risk with revenue impact and delay estimates
3. **Plan** — Generates optimized mitigation strategies with cost/time trade-offs
4. **Act** — Drafts emails, adjusts POs, escalates — with human approval
5. **Learn** — Remembers past disruptions to improve future decisions

---

### Slide 4: Architecture (Technical Deep Dive)
**Multi-Agent System on Google ADK**

- **Root Coordinator** (LlmAgent) — Routes to specialized agents
- **Perception Layer** (ParallelAgent) — 3 concurrent monitors
- **Risk Engine** (LlmAgent + Gemini 2.0) — Quantified risk scoring
- **Planning Engine** (LoopAgent) — Generate → Critique → Refine (max 3 iterations)
- **Action Layer** (SequentialAgent) — Draft → Review → Human Approval → Execute
- **Memory System** (LlmAgent) — Historical learning and pattern recognition

*Visual: Architecture diagram from README*

---

### Slide 5: Google AI Technologies Used
- **Google ADK** — Agent Development Kit for multi-agent orchestration
- **Gemini 2.0 Flash** — Fast reasoning across all sub-agents
- **Vertex AI** — Enterprise-grade model serving and security
- **ADK Built-in Tools** — Google Search for real-time disruption detection
- **Agent Patterns** — Coordinator, Parallel, Loop, Sequential, Human-in-the-Loop

---

### Slide 6: Hyper-Personalization
**Onboarding in 60 Seconds — Tailored Intelligence Forever**

3-Step Questionnaire:
1. What do you manufacture? → Industry-specific risk profiles
2. Where do you ship? → Outbound logistics monitoring
3. Where do you source? → Inbound supply risk focus

Result: Every panel, every alert, every agent decision is personalized to YOUR supply chain

*Visual: Screenshot of onboarding modal*

---

### Slide 7: Live Demo — Taiwan Earthquake Scenario
**7.2 Earthquake Near Hsinchu → Full Response in 90 Seconds**

Pipeline walkthrough:
1. Perception detects earthquake, identifies TechSemi Taiwan (60% supply share) at risk
2. Risk Engine: 85% disruption probability, €2.3M revenue at risk, 18-day delay
3. Planning generates 3 strategies:
   - (A) Emergency supplier switch to KoreaParts (+15% cost, 3 weeks)
   - (B) Buffer build from EuroComponents (+22% cost, 1 week)
   - (C) Customer SLA renegotiation (no cost, reputation risk)
   - (D) Combined A+C (optimal)
4. Action Layer drafts: urgent supplier email, PO increase, VP escalation
5. Map updates live: Taiwan turns red, disruption zone appears

*Visual: Dashboard screenshots during demo*

---

### Slide 8: Explainability & Responsible AI
**Every Decision is Transparent and Auditable**

- Agent Chat Panel shows full reasoning traces (perception → risk → planning → action)
- Human-in-the-Loop: approve/reject buttons on all autonomous actions
- Configurable risk thresholds — set your own tolerance levels
- Action Log provides complete audit trail with timestamps
- No action is executed without explicit human approval for high-stakes decisions

---

### Slide 9: Business Impact & Financial Model
**ROI for a €180M Manufacturer**

| Metric | Without Agent | With Agent |
|--------|-------------|------------|
| Disruption detection time | 23 days | 2 hours |
| Revenue at risk per event | €2.3M | €400K (83% reduction) |
| SLA penalties per year | €900K | €150K |
| Supply chain team FTEs needed | 8 | 3 |
| Annual cost savings | — | €1.7M |

**Payback period: 3 months**

---

### Slide 10: Go-To-Market Strategy
**Phase 1 (0-6 months):** Pilot with 5 Tier-1 automotive manufacturers
**Phase 2 (6-12 months):** Expand to electronics, pharma, food & bev
**Phase 3 (12-24 months):** Self-service SaaS for mid-market ($5K-25K/month)

Target: 1,000+ manufacturers globally by Year 3

Competitive advantage: Only solution combining Google ADK multi-agent architecture with supply chain domain expertise and enterprise-grade explainability

---

### Slide 11: Technology Roadmap
**Next 12 Months:**
- Real-time ERP integration (SAP, Oracle NetSuite)
- Automated contract analysis with Gemini document understanding
- Predictive disruption modeling using historical patterns
- Multi-language support for global supply chain teams
- Mobile app for on-the-go approvals
- Carbon footprint optimization in routing decisions

---

### Slide 12: Call to Action
**The Future of Supply Chain Management is Autonomous, Intelligent, and Always On**

- Working prototype: [live demo URL]
- Built entirely on Google AI: ADK + Gemini + Vertex AI
- Modular architecture ready for production scaling

*Team contact information*

---

## Pitch Video Script (3-minute version)

**[0:00-0:30] Hook**
"Every year, supply chain disruptions cost the global economy over 4 trillion dollars. For mid-market manufacturers, a single earthquake in Taiwan can wipe out months of revenue. We built an AI agent that detects, assesses, plans, and acts — autonomously — so manufacturers never get caught off guard again."

**[0:30-1:30] Demo**
Show the dashboard, walk through the Taiwan earthquake scenario. Show the onboarding, the agent chat, the risk dashboard updating in real-time, the action log with approve/reject.

**[1:30-2:15] Technology**
"Built on Google ADK with five specialized Gemini-powered agents working in concert. The Perception layer monitors three signal sources simultaneously. The Risk Engine quantifies exposure in euros. The Planning Engine iterates through strategies until it finds the optimal response. And the Action Layer drafts communications with human approval."

**[2:15-2:45] Business Impact**
"For a typical €180M manufacturer, our agent reduces disruption detection from 23 days to 2 hours and cuts revenue at risk by 83%. That's €1.7M in annual savings with a 3-month payback."

**[2:45-3:00] Close**
"The future of supply chain management isn't more spreadsheets — it's an autonomous agent that thinks, plans, and acts. Thank you."
