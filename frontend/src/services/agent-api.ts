const API_BASE = 'http://localhost:8000';

export interface AgentChatResponse {
  response: string;
  session_id: string;
}

export interface Disruption {
  id: string;
  date: string;
  type: string;
  region: string;
  severity: string;
  description: string;
  affected_suppliers: string[];
  impact_days: number;
  revenue_impact_eur: number;
  mitigation_applied: string;
  mitigation_effectiveness: number;
  outcome: string;
  lessons_learned: string;
}

export interface Supplier {
  id: string;
  name: string;
  country: string;
  country_name: string;
  lat: number;
  lon: number;
  products: string[];
  share_pct: number;
  lead_time_weeks: number;
  health_score: number;
  financial_stability: string;
  delivery_reliability_pct: number;
  risk_factors: string[];
  contact_email: string;
}

export interface RiskSummary {
  overall_score: number;
  categories: { name: string; score: number; trend: string }[];
  top_risks: { description: string; score: number; supplier: string }[];
  revenue_at_risk_eur: number;
}

export interface AgentAction {
  id: string;
  type: string;
  title: string;
  description: string;
  status: 'pending' | 'approved' | 'executed' | 'rejected';
  urgency: string;
  created_at: string;
  details: Record<string, unknown>;
}

export interface ManufacturerProfile {
  industry: string;
  products: string;
  destinationCountries: string[];
  sourceCountries: string[];
  createdAt: string;
}

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export async function sendAgentMessage(message: string, sessionId: string = 'default'): Promise<AgentChatResponse> {
  return apiFetch<AgentChatResponse>('/api/agent/chat', {
    method: 'POST',
    body: JSON.stringify({ message, session_id: sessionId }),
  });
}

export async function getDisruptions(): Promise<Disruption[]> {
  return apiFetch<Disruption[]>('/api/disruptions');
}

export async function getRiskSummary(): Promise<RiskSummary> {
  return apiFetch<RiskSummary>('/api/risk/summary');
}

export async function getSuppliers(): Promise<Supplier[]> {
  return apiFetch<Supplier[]>('/api/suppliers');
}

export async function getActions(): Promise<AgentAction[]> {
  return apiFetch<AgentAction[]>('/api/actions');
}

export async function approveAction(actionId: string): Promise<AgentAction> {
  return apiFetch<AgentAction>(`/api/actions/${actionId}/approve`, { method: 'POST' });
}

export async function rejectAction(actionId: string): Promise<AgentAction> {
  return apiFetch<AgentAction>(`/api/actions/${actionId}/reject`, { method: 'POST' });
}

export async function getManufacturerProfile(): Promise<ManufacturerProfile | null> {
  try { return await apiFetch<ManufacturerProfile>('/api/manufacturer'); } catch { return null; }
}

export async function saveManufacturerProfile(profile: ManufacturerProfile): Promise<void> {
  await apiFetch('/api/manufacturer/profile', {
    method: 'POST',
    body: JSON.stringify(profile),
  });
}

export async function simulateDisruption(scenario: { type: string; region: string; severity: string; description: string }): Promise<unknown> {
  return apiFetch('/api/simulate', {
    method: 'POST',
    body: JSON.stringify(scenario),
  });
}

export async function getDisruptionHistory(): Promise<Disruption[]> {
  return apiFetch<Disruption[]>('/api/history');
}

export class AgentWebSocket {
  private ws: WebSocket | null = null;
  private sessionId: string;
  public onMessage: ((data: { type: string; content: string }) => void) | null = null;
  public onError: ((error: Event) => void) | null = null;
  public onClose: (() => void) | null = null;

  constructor(sessionId: string = 'default') {
    this.sessionId = sessionId;
  }

  connect(): void {
    this.ws = new WebSocket(`ws://localhost:8000/ws/agent?session_id=${this.sessionId}`);
    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        this.onMessage?.(data);
      } catch {
        this.onMessage?.({ type: 'text', content: event.data });
      }
    };
    this.ws.onerror = (error) => this.onError?.(error);
    this.ws.onclose = () => this.onClose?.();
  }

  send(message: string): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ message }));
    }
  }

  disconnect(): void {
    this.ws?.close();
    this.ws = null;
  }
}
