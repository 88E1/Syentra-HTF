import { Panel } from './Panel';

interface TraceEntry {
  agent: string;
  type: 'tool_call' | 'tool_result' | 'response';
  tool?: string;
  input?: Record<string, unknown>;
  output?: string;
  timestamp: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'agent' | 'system';
  content: string;
  timestamp: number;
  traces?: TraceEntry[];
}

const STYLES = `
  <style>
    .agent-chat-wrap {
      display: flex;
      flex-direction: column;
      height: 100%;
      background: #0c0c10;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
      color: #d8dae0;
    }
    .agent-chat-messages {
      flex: 1;
      overflow-y: auto;
      padding: 10px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      scrollbar-width: thin;
      scrollbar-color: #1e1e28 #0c0c10;
    }
    .agent-chat-messages::-webkit-scrollbar { width: 4px; }
    .agent-chat-messages::-webkit-scrollbar-track { background: #0c0c10; }
    .agent-chat-messages::-webkit-scrollbar-thumb { background: #1e1e28; border-radius: 2px; }
    .chat-msg {
      max-width: 95%;
      padding: 6px 10px;
      border-radius: 6px;
      font-size: 10px;
      line-height: 1.35;
      word-wrap: break-word;
      animation: chatFadeIn 0.2s ease;
    }
    .chat-msg.user {
      align-self: flex-end;
      background: #162640;
      border: 1px solid #1e3450;
      color: #c0d4e8;
    }
    .chat-msg.agent {
      align-self: flex-start;
      background: #14141e;
      border: 1px solid #1e1e30;
      color: #c8cad4;
    }
    .chat-msg-time {
      font-size: 10px;
      color: #666;
      margin-top: 4px;
      text-align: right;
    }
    .chat-msg.agent .chat-msg-time { text-align: left; }
    .chat-msg.system {
      align-self: flex-start;
      background: #141e18;
      border: 1px solid #1e3028;
      color: #b8d0c0;
      max-width: 95%;
    }
    .chat-msg.system .chat-msg-time { text-align: left; }
    .msg-body { line-height: 1.35; }
    .msg-body .md-h1, .msg-body .md-h2, .msg-body .md-h3 {
      margin: 4px 0 2px; font-size: 10px; font-weight: 600; color: #8098b8;
    }
    .msg-body .md-h1 { font-size: 11px; color: #90a8c8; border-bottom: 1px solid #1e1e30; padding-bottom: 3px; margin-top: 2px; }
    .msg-body .md-p { margin: 1px 0; }
    .msg-body .md-list { margin: 2px 0 2px 6px; padding-left: 12px; }
    .msg-body .md-list li { margin: 1px 0; }
    .msg-body .md-list li::marker { color: #3a7bd5; }
    .msg-body .md-hr { border: none; border-top: 1px solid #1e1e28; margin: 4px 0; }
    .msg-body .md-spacer { height: 3px; }
    .msg-body .md-code { background: rgba(255,255,255,0.04); padding: 1px 4px; border-radius: 2px; font-size: 9px; font-family: 'SF Mono', 'Consolas', monospace; }
    .msg-body strong { color: #d0d2e0; font-weight: 600; }
    .msg-body em { color: #8098b8; font-style: italic; }
    .chat-msg.system .msg-body .md-h1, .chat-msg.system .msg-body .md-h2,
    .chat-msg.system .msg-body .md-h3 { color: #5cb87a; }
    .chat-msg.system .msg-body strong { color: #b0d0b8; }
    .chat-msg.system .msg-body .md-list li::marker { color: #5cb87a; }
    .system-label {
      font-size: 9px;
      font-weight: 600;
      color: #5cb87a;
      text-transform: uppercase;
      letter-spacing: 1px;
      margin-bottom: 3px;
    }
    .agent-chat-input-wrap {
      display: flex;
      gap: 6px;
      padding: 8px 10px;
      border-top: 1px solid #1a1a22;
      background: #08080c;
    }
    .agent-chat-input {
      flex: 1;
      background: #12121a;
      border: 1px solid #2a2a36;
      border-radius: 4px;
      padding: 7px 10px;
      color: #d8dae0;
      font-family: inherit;
      font-size: 10px;
      outline: none;
      resize: none;
      min-height: 16px;
      max-height: 60px;
      transition: border-color 0.15s;
    }
    .agent-chat-input::placeholder { color: #4a4a58; }
    .agent-chat-input:focus { border-color: #3a7bd5; }
    .agent-chat-send {
      background: #3a7bd5;
      border: none;
      border-radius: 4px;
      color: #fff;
      padding: 0 14px;
      font-family: inherit;
      font-size: 10px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.15s;
      white-space: nowrap;
    }
    .agent-chat-send:hover { background: #2e6bc0; }
    .agent-chat-send:disabled { background: #1e1e28; color: #4a4a58; cursor: not-allowed; }
    .chat-empty {
      display: flex;
      align-items: center;
      justify-content: center;
      flex: 1;
      color: #3a3a48;
      font-size: 10px;
    }
    .chat-typing {
      align-self: flex-start;
      padding: 4px 10px;
      color: #3a7bd5;
      font-size: 10px;
    }
    .chat-typing::after {
      content: '...';
      animation: typingDots 1.2s infinite;
    }
    @keyframes chatFadeIn {
      from { opacity: 0; transform: translateY(4px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @keyframes typingDots {
      0%, 20% { content: '.'; }
      40% { content: '..'; }
      60%, 100% { content: '...'; }
    }
    /* Reasoning trace */
    .trace-toggle {
      font-size: 9px; color: #505060; cursor: pointer; margin-top: 4px;
      user-select: none; display: inline-flex; align-items: center; gap: 4px;
    }
    .trace-toggle:hover { color: #808090; }
    .trace-panel {
      display: none; margin-top: 4px; padding: 6px 8px;
      background: #0a0a12; border-left: 2px solid #2a2a44;
      border-radius: 3px; font-size: 9px; line-height: 1.5; color: #707080;
      font-family: 'SF Mono', 'Fira Code', 'Consolas', monospace;
    }
    .trace-panel.open { display: block; }
    .trace-entry { margin-bottom: 3px; }
    .trace-agent { color: #6670c0; font-weight: 600; }
    .trace-tool { color: #c08840; }
    .trace-arrow { color: #3a3a48; }
    /* Action cards */
    .action-card {
      margin-top: 6px; background: #10141c; border: 1px solid #1e2838;
      border-radius: 4px; padding: 8px 10px; font-size: 10px;
    }
    .action-card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px; }
    .action-card-type { font-size: 9px; text-transform: uppercase; letter-spacing: 0.8px; font-weight: 700; }
    .action-card-type.email { color: #3a7bd5; }
    .action-card-type.po { color: #c08840; }
    .action-card-type.escalation { color: #d04848; }
    .action-card-field { margin-bottom: 3px; }
    .action-card-label { color: #606070; font-size: 9px; text-transform: uppercase; letter-spacing: 0.5px; }
    .action-card-value { color: #b8bcc8; }
    .action-card-body { white-space: pre-wrap; color: #909098; margin-top: 3px; padding: 5px 8px; background: #08080e; border-radius: 3px; max-height: 60px; overflow-y: auto; font-size: 9px; line-height: 1.4; }
    .action-card-btns { display: flex; gap: 6px; margin-top: 6px; }
    .action-card-btns button {
      padding: 4px 12px; border-radius: 3px; border: none; font-size: 9px;
      font-family: inherit; font-weight: 600; cursor: pointer; letter-spacing: 0.3px;
      text-transform: uppercase; transition: background 0.15s;
    }
    .action-btn-approve { background: #1a3828; color: #5cb87a; }
    .action-btn-approve:hover { background: #204430; }
    .action-btn-reject { background: #381a1a; color: #d06060; }
    .action-btn-reject:hover { background: #442020; }
    .action-status { font-size: 9px; font-weight: 600; padding: 2px 8px; border-radius: 3px; text-transform: uppercase; letter-spacing: 0.3px; }
    .action-status.approved { background: #1a3828; color: #5cb87a; }
    .action-status.rejected { background: #381a1a; color: #d06060; }
    .ai-disclaimer {
      font-size: 8px; color: #3a3a48; margin-top: 4px;
      border-top: 1px solid #1a1a22; padding-top: 3px; letter-spacing: 0.2px;
      font-style: italic;
    }

    /* ---- Light theme ---- */
    :host-context([data-theme="light"]) .agent-chat-wrap,
    [data-theme="light"] .agent-chat-wrap {
      background: #ffffff; color: #1a1a1a;
    }
    :host-context([data-theme="light"]) .agent-chat-messages,
    [data-theme="light"] .agent-chat-messages {
      scrollbar-color: #ccc #fff;
    }
    :host-context([data-theme="light"]) .agent-chat-messages::-webkit-scrollbar-track,
    [data-theme="light"] .agent-chat-messages::-webkit-scrollbar-track { background: #fff; }
    :host-context([data-theme="light"]) .agent-chat-messages::-webkit-scrollbar-thumb,
    [data-theme="light"] .agent-chat-messages::-webkit-scrollbar-thumb { background: #ccc; }
    :host-context([data-theme="light"]) .chat-msg.user,
    [data-theme="light"] .chat-msg.user {
      background: #e8f0fe; border-color: #c4d8f0; color: #1a3a5c;
    }
    :host-context([data-theme="light"]) .chat-msg.agent,
    [data-theme="light"] .chat-msg.agent {
      background: #f0f0f8; border-color: #d4d4e8; color: #2a2a3a;
    }
    :host-context([data-theme="light"]) .chat-msg-time,
    [data-theme="light"] .chat-msg-time { color: #999; }
    :host-context([data-theme="light"]) .chat-msg.system,
    [data-theme="light"] .chat-msg.system {
      background: #e8f5e8; border-color: #c4e0c4; color: #1a3a1a;
    }
    :host-context([data-theme="light"]) .system-label,
    [data-theme="light"] .system-label { color: #16a34a; }
    :host-context([data-theme="light"]) .agent-chat-input-wrap,
    [data-theme="light"] .agent-chat-input-wrap {
      border-top-color: #ddd; background: #f4f4f4;
    }
    :host-context([data-theme="light"]) .agent-chat-input,
    [data-theme="light"] .agent-chat-input {
      background: #fff; border-color: #ccc; color: #1a1a1a;
    }
    :host-context([data-theme="light"]) .agent-chat-input::placeholder,
    [data-theme="light"] .agent-chat-input::placeholder { color: #999; }
    :host-context([data-theme="light"]) .chat-empty,
    [data-theme="light"] .chat-empty { color: #999; }
    :host-context([data-theme="light"]) .chat-typing,
    [data-theme="light"] .chat-typing { color: #2b7cd0; }
    :host-context([data-theme="light"]) .trace-toggle,
    [data-theme="light"] .trace-toggle { color: #888; }
    :host-context([data-theme="light"]) .trace-toggle:hover,
    [data-theme="light"] .trace-toggle:hover { color: #555; }
    :host-context([data-theme="light"]) .trace-panel,
    [data-theme="light"] .trace-panel {
      background: #f0f0ff; border-left-color: #a0a0d0; color: #555;
    }
    :host-context([data-theme="light"]) .trace-agent,
    [data-theme="light"] .trace-agent { color: #4a58cc; }
    :host-context([data-theme="light"]) .trace-tool,
    [data-theme="light"] .trace-tool { color: #cc7700; }
    :host-context([data-theme="light"]) .action-card,
    [data-theme="light"] .action-card {
      background: #f0f4fa; border-color: #c4d4e0;
    }
    :host-context([data-theme="light"]) .action-card-body,
    [data-theme="light"] .action-card-body {
      background: #f8f8f8; color: #333;
    }
    :host-context([data-theme="light"]) .action-card-value,
    [data-theme="light"] .action-card-value { color: #2a2a3a; }
    :host-context([data-theme="light"]) .action-card-label,
    [data-theme="light"] .action-card-label { color: #666; }
    :host-context([data-theme="light"]) .action-btn-approve,
    [data-theme="light"] .action-btn-approve { background: #d4f0d8; color: #1a6a2a; }
    :host-context([data-theme="light"]) .action-btn-approve:hover,
    [data-theme="light"] .action-btn-approve:hover { background: #b8e8bf; }
    :host-context([data-theme="light"]) .action-btn-reject,
    [data-theme="light"] .action-btn-reject { background: #f5d4d4; color: #a02020; }
    :host-context([data-theme="light"]) .action-btn-reject:hover,
    [data-theme="light"] .action-btn-reject:hover { background: #f0b8b8; }
    :host-context([data-theme="light"]) .action-status.approved,
    [data-theme="light"] .action-status.approved { background: #d4f0d8; color: #1a6a2a; }
    :host-context([data-theme="light"]) .action-status.rejected,
    [data-theme="light"] .action-status.rejected { background: #f5d4d4; color: #a02020; }
    :host-context([data-theme="light"]) .ai-disclaimer,
    [data-theme="light"] .ai-disclaimer { color: #888; border-top-color: #ddd; }
    :host-context([data-theme="light"]) .msg-body .md-h1,
    [data-theme="light"] .msg-body .md-h1 { color: #1a5a9e; border-bottom-color: #dde; }
    :host-context([data-theme="light"]) .msg-body .md-h2,
    :host-context([data-theme="light"]) .msg-body .md-h3,
    [data-theme="light"] .msg-body .md-h2,
    [data-theme="light"] .msg-body .md-h3 { color: #2a6ab8; }
    :host-context([data-theme="light"]) .msg-body strong,
    [data-theme="light"] .msg-body strong { color: #1a1a2e; }
    :host-context([data-theme="light"]) .msg-body em,
    [data-theme="light"] .msg-body em { color: #3a6a9e; }
    :host-context([data-theme="light"]) .msg-body .md-list li::marker,
    [data-theme="light"] .msg-body .md-list li::marker { color: #2b7cd0; }
    :host-context([data-theme="light"]) .msg-body .md-hr,
    [data-theme="light"] .msg-body .md-hr { border-top-color: #ddd; }
    :host-context([data-theme="light"]) .msg-body .md-code,
    [data-theme="light"] .msg-body .md-code { background: rgba(0,0,0,0.06); }
    :host-context([data-theme="light"]) .chat-msg.system .msg-body .md-h1,
    :host-context([data-theme="light"]) .chat-msg.system .msg-body .md-h2,
    :host-context([data-theme="light"]) .chat-msg.system .msg-body .md-h3,
    [data-theme="light"] .chat-msg.system .msg-body .md-h1,
    [data-theme="light"] .chat-msg.system .msg-body .md-h2,
    [data-theme="light"] .chat-msg.system .msg-body .md-h3 { color: #16a34a; }
    :host-context([data-theme="light"]) .chat-msg.system .msg-body strong,
    [data-theme="light"] .chat-msg.system .msg-body strong { color: #1a3a1a; }
    :host-context([data-theme="light"]) .chat-msg.system .msg-body .md-list li::marker,
    [data-theme="light"] .chat-msg.system .msg-body .md-list li::marker { color: #16a34a; }
  </style>
`;

const PROFILE_KEY = 'manufacturer-profile';

export class AgentChatPanel extends Panel {
  private messages: ChatMessage[] = [];
  private ws: WebSocket | null = null;
  private isTyping = false;
  private isAnalyzing = false;

  constructor() {
    super({ id: 'agent-chat', title: 'Synetra Agent' });
    this.render();
    this.bindEvents();
    this.listenForNewAlerts();
    this.listenForDemoMode();
    document.addEventListener('profile-updated', () => {
      this.render();
      this.bindEvents();
    });
  }

  private getProfileContext(): string {
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      if (!raw) return '';
      const p = JSON.parse(raw);
      const parts: string[] = [];
      if (p.industry) parts.push(`Industry: ${p.industry}`);
      if (p.products) parts.push(`Products: ${p.products}`);
      if (p.operatingCountry) parts.push(`HQ/Manufacturing base: ${p.operatingCountry}`);
      if (p.sourceCountries?.length) parts.push(`Source countries: ${p.sourceCountries.join(', ')}`);
      if (p.destinationCountries?.length) parts.push(`Destination countries: ${p.destinationCountries.join(', ')}`);
      if (p.additionalInfo) parts.push(`Additional context: ${p.additionalInfo}`);
      let ctx = parts.length ? `[Manufacturer Profile: ${parts.join(' | ')}]\n` : '';
      if (p.pdfText) {
        ctx += `[Uploaded Document (${p.pdfFileName || 'PDF'}):\n${p.pdfText.slice(0, 6000)}\n]\n`;
      }
      return ctx;
    } catch { return ''; }
  }

  private hasProfile(): boolean {
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      if (!raw) return false;
      const p = JSON.parse(raw);
      return !!(p.industry);
    } catch { return false; }
  }

  private listenForNewAlerts(): void {
    document.addEventListener('news-batch-analysis', ((e: CustomEvent) => {
      const alerts: Array<{ title: string; message: string; severity: string; countries: string[] }> = e.detail;
      if (!alerts || alerts.length === 0) return;
      if (!this.hasProfile()) return;
      void this.analyzeBatch(alerts);
    }) as EventListener);
  }

  private listenForDemoMode(): void {
    document.addEventListener('demo-trigger-chat', ((e: CustomEvent) => {
      const prompt: string = e.detail?.prompt ?? '';
      if (prompt) void this.sendMessage(prompt);
    }) as EventListener);
  }

  private async analyzeBatch(alerts: Array<{ title: string; message: string; severity: string; countries: string[] }>): Promise<void> {
    if (this.isAnalyzing) return;
    this.isAnalyzing = true;

    const count = alerts.length;
    const topSeverity = alerts.some(a => a.severity === 'critical') ? 'CRITICAL'
      : alerts.some(a => a.severity === 'high') ? 'HIGH' : 'MEDIUM';

    const systemMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'system',
      content: `${count} new alert${count > 1 ? 's' : ''} detected — ${topSeverity} severity\nAnalyzing supply chain impact...`,
      timestamp: Date.now(),
    };
    this.messages.push(systemMsg);
    this.isTyping = true;
    this.renderMessages();

    const profileCtx = this.getProfileContext();
    const alertList = alerts.slice(0, 10).map((a, i) =>
      `${i + 1}. [${a.severity.toUpperCase()}] ${a.title}${a.countries.length ? ` (${a.countries.join(', ')})` : ''}`
    ).join('\n');

    const prompt = `${profileCtx}[PROACTIVE SUPPLY CHAIN BRIEFING]

${count} new supply chain events detected this cycle:

${alertList}

Using our company profile, provide a SINGLE consolidated briefing:

1. KEY THREATS — Which of these alerts matter most to us and why? Focus only on events that directly affect our supply routes, source/destination countries, or industry.

2. FINANCIAL EXPOSURE — Estimated combined impact: procurement cost changes, shipping delays, revenue at risk. Give rough ranges.

3. TOP 3 ACTIONS — The 3 most important things we should do right now, ranked by urgency. For each: what to do, why, and timeline.

4. RISK RATING — Overall exposure: LOW / MEDIUM / HIGH / CRITICAL.

Keep it concise and scannable. No more than 200 words total. Skip any alerts that don't affect our business.`;

    try {
      const res = await fetch('/api/agent/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: prompt }),
        signal: this.signal,
      });
      const data = await res.json();
      this.isTyping = false;

      const reply = data.response ?? data.reply ?? 'Unable to analyze at this time.';
      const agentMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'agent',
        content: reply,
        timestamp: Date.now(),
        traces: data.traces ?? [],
      };
      this.messages.push(agentMsg);
    } catch {
      this.isTyping = false;
      const fallbackMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'agent',
        content: `${count} new alerts detected — AI analysis unavailable.\n\nTop alerts:\n${alertList}\n\nReview these alerts in the Agent Alerts panel and assess supplier exposure manually.`,
        timestamp: Date.now(),
      };
      this.messages.push(fallbackMsg);
    }

    this.isAnalyzing = false;
    this.renderMessages();
  }

  private render(): void {
    this.setContent(`
      ${STYLES}
      <div class="agent-chat-wrap">
        <div class="agent-chat-messages" id="agentChatMessages">
          <div class="chat-empty">${this.hasProfile() ? 'Send a message to start a conversation with Synetra' : 'Set up your profile to activate Synetra'}</div>
        </div>
        <form class="agent-chat-input-wrap" id="agentChatForm">
          <textarea class="agent-chat-input" id="agentChatInput"
            placeholder="${this.hasProfile() ? 'Ask Synetra anything...' : 'Complete your profile to get started...'}" rows="1"></textarea>
          <button type="submit" class="agent-chat-send" id="agentChatSend">Send</button>
        </form>
      </div>
    `);
  }

  private bindEvents(): void {
    this.content.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!this.hasProfile()) {
        document.dispatchEvent(new CustomEvent('open-onboarding'));
        return;
      }
      const input = this.content.querySelector('#agentChatInput') as HTMLTextAreaElement | null;
      if (!input) return;
      const text = input.value.trim();
      if (!text) return;
      input.value = '';
      void this.sendMessage(text);
    });

    this.content.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        const target = e.target as HTMLElement;
        if (target.id === 'agentChatInput') {
          e.preventDefault();
          const form = this.content.querySelector('#agentChatForm') as HTMLFormElement | null;
          form?.requestSubmit();
        }
      }
    });

    this.content.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      if (target.classList.contains('trace-toggle')) {
        const panel = target.nextElementSibling;
        if (panel) panel.classList.toggle('open');
        const arrow = target.querySelector('.trace-arrow-icon');
        if (arrow) arrow.textContent = panel?.classList.contains('open') ? '▾' : '▸';
      }
      if (target.classList.contains('action-btn-approve') || target.classList.contains('action-btn-reject')) {
        const actionId = target.dataset.actionId ?? '';
        const decision = target.classList.contains('action-btn-approve') ? 'approve' : 'reject';
        void this.handleActionReview(actionId, decision, target);
      }
    });
  }

  private async handleActionReview(actionId: string, decision: string, btn: HTMLElement): Promise<void> {
    try {
      await fetch('/api/actions/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action_id: actionId, decision }),
      });
      const card = btn.closest('.action-card');
      const btnsContainer = card?.querySelector('.action-card-btns');
      if (btnsContainer) {
        const statusClass = decision === 'approve' ? 'approved' : 'rejected';
        const statusLabel = decision === 'approve' ? 'Approved' : 'Rejected';
        btnsContainer.innerHTML = `<span class="action-status ${statusClass}">${statusLabel}</span>`;
      }
    } catch { /* ignore */ }
  }

  private renderTraces(traces: TraceEntry[]): string {
    if (!traces.length) return '';
    const items = traces.map(t => {
      if (t.type === 'tool_call') {
        const args = t.input ? Object.entries(t.input).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(', ') : '';
        return `<div class="trace-entry"><span class="trace-agent">${this.esc(t.agent)}</span> <span class="trace-arrow">→</span> <span class="trace-tool">${this.esc(t.tool ?? '')}</span>(${this.esc(args.slice(0, 120))})</div>`;
      }
      if (t.type === 'tool_result') {
        const out = t.output ? t.output.slice(0, 100) : '';
        return `<div class="trace-entry"><span class="trace-tool">${this.esc(t.tool ?? '')}</span> <span class="trace-arrow">↩</span> <span style="color:#8a8;">${this.esc(out)}${(t.output?.length ?? 0) > 100 ? '...' : ''}</span></div>`;
      }
      return `<div class="trace-entry"><span class="trace-agent">${this.esc(t.agent)}</span> <span class="trace-arrow">→</span> responded</div>`;
    }).join('');
    return `<div class="trace-toggle"><span class="trace-arrow-icon">▸</span> Show reasoning (${traces.length} steps)</div><div class="trace-panel">${items}</div>`;
  }

  private renderActionCards(content: string, msgId: string): string {
    const jsonPattern = /\{[\s\S]*?"status"\s*:\s*"pending_approval"[\s\S]*?\}/g;
    const matches = content.match(jsonPattern);
    if (!matches) return '';
    const cards: string[] = [];
    for (const raw of matches) {
      try {
        const obj = JSON.parse(raw);
        const actionId = `${msgId}-${cards.length}`;
        if (obj.to && obj.subject && obj.body) {
          cards.push(`<div class="action-card"><div class="action-card-header"><span class="action-card-type email">Email Draft</span><span style="color:#666;font-size:10px;">${obj.urgency ?? ''}</span></div><div class="action-card-field"><span class="action-card-label">To:</span> <span class="action-card-value">${this.esc(obj.to)}</span></div><div class="action-card-field"><span class="action-card-label">Subject:</span> <span class="action-card-value">${this.esc(obj.subject)}</span></div><div class="action-card-body">${this.esc(obj.body)}</div><div class="action-card-btns"><button class="action-btn-approve" data-action-id="${actionId}">Approve &amp; Send</button><button class="action-btn-reject" data-action-id="${actionId}">Reject</button></div></div>`);
        } else if (obj.product && obj.recommended_quantity !== undefined) {
          const changePct = obj.change_pct ?? 0;
          const changeColor = changePct > 0 ? '#ffaa44' : '#66bbff';
          cards.push(`<div class="action-card"><div class="action-card-header"><span class="action-card-type po">PO Adjustment</span><span style="color:${changeColor};font-size:11px;font-weight:700;">${changePct > 0 ? '+' : ''}${changePct}%</span></div><div class="action-card-field"><span class="action-card-label">Product:</span> <span class="action-card-value">${this.esc(obj.product)}</span></div><div class="action-card-field"><span class="action-card-label">Qty:</span> <span class="action-card-value">${obj.current_quantity} → ${obj.recommended_quantity}</span></div><div class="action-card-field"><span class="action-card-label">Reason:</span> <span class="action-card-value">${this.esc(obj.reason ?? '')}</span></div><div class="action-card-btns"><button class="action-btn-approve" data-action-id="${actionId}">Approve</button><button class="action-btn-reject" data-action-id="${actionId}">Reject</button></div></div>`);
        } else if (obj.alert_type === 'escalation') {
          cards.push(`<div class="action-card"><div class="action-card-header"><span class="action-card-type escalation">Escalation</span><span style="color:#ff6666;font-size:11px;">${this.esc(obj.severity ?? '')}</span></div><div class="action-card-field"><span class="action-card-label">Title:</span> <span class="action-card-value">${this.esc(obj.title ?? '')}</span></div><div class="action-card-body">${this.esc(obj.summary ?? '')}</div><div class="action-card-field"><span class="action-card-label">Action:</span> <span class="action-card-value">${this.esc(obj.recommended_action ?? '')}</span></div><div class="action-card-btns"><button class="action-btn-approve" data-action-id="${actionId}">Acknowledge</button><button class="action-btn-reject" data-action-id="${actionId}">Dismiss</button></div></div>`);
        }
      } catch { /* skip invalid JSON */ }
    }
    return cards.join('');
  }

  private renderMessages(): void {
    const container = this.content.querySelector('#agentChatMessages');
    if (!container) return;

    if (this.messages.length === 0) {
      container.innerHTML = `<div class="chat-empty">${this.hasProfile() ? 'Send a message to start a conversation with Synetra' : 'Set up your profile to activate Synetra'}</div>`;
      return;
    }

    let html = this.messages.map((msg) => {
      const time = new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const formatted = (msg.role === 'agent' || msg.role === 'system')
        ? this.formatMarkdown(msg.content)
        : this.esc(msg.content);
      const label = msg.role === 'system' ? '<div class="system-label">PROACTIVE ALERT</div>' : '';
      const traceHtml = (msg.role === 'agent' && msg.traces?.length) ? this.renderTraces(msg.traces) : '';
      const actionCards = msg.role === 'agent' ? this.renderActionCards(msg.content, msg.id) : '';
      const disclaimer = msg.role === 'agent' ? '<div class="ai-disclaimer">AI-generated analysis. Verify critical decisions with your operations team.</div>' : '';
      return `
        <div class="chat-msg ${msg.role}">
          ${label}
          <div class="msg-body">${formatted}</div>
          ${actionCards}
          ${traceHtml}
          ${disclaimer}
          <div class="chat-msg-time">${time}</div>
        </div>
      `;
    }).join('');

    if (this.isTyping) {
      html += '<div class="chat-typing">Agent is thinking</div>';
    }

    container.innerHTML = html;
    container.scrollTop = container.scrollHeight;
  }

  public async sendMessage(text: string): Promise<void> {
    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: text,
      timestamp: Date.now(),
    };
    this.messages.push(userMsg);
    this.isTyping = true;
    this.renderMessages();

    try {
      const profileCtx = this.getProfileContext();
      const res = await fetch('/api/agent/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: profileCtx + text }),
        signal: this.signal,
      });
      const data = await res.json();
      this.isTyping = false;

      const reply = data.response ?? data.reply ?? 'No response received.';
      const agentMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'agent',
        content: reply,
        timestamp: Date.now(),
        traces: data.traces ?? [],
      };
      this.messages.push(agentMsg);

      if (data.alert) {
        document.dispatchEvent(new CustomEvent('agent-alert', {
          detail: {
            title: data.alert.title ?? 'Agent Update',
            message: data.alert.message ?? reply.slice(0, 200),
            severity: data.alert.severity ?? 'medium',
            source: data.alert.source ?? 'Synetra Agent',
          },
        }));
      }
    } catch (err) {
      this.isTyping = false;
      if (!this.isAbortError(err)) {
        const errorMsg: ChatMessage = {
          id: crypto.randomUUID(),
          role: 'agent',
          content: 'Connection error. Please try again.',
          timestamp: Date.now(),
        };
        this.messages.push(errorMsg);
      }
    }

    this.renderMessages();
  }

  private esc(s: string): string {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  private formatMarkdown(raw: string): string {
    const escaped = raw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const lines = escaped.split('\n');
    const out: string[] = [];
    let inList = false;

    for (let i = 0; i < lines.length; i++) {
      let line = lines[i];

      // Hide JSON action blocks — they render as action cards below the message
      if (/^\s*\{/.test(line) && /status/.test(line + (lines[i + 1] ?? '') + (lines[i + 2] ?? ''))) {
        let braces = (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
        while (braces > 0 && i + 1 < lines.length) {
          i++;
          braces += (lines[i].match(/\{/g) || []).length - (lines[i].match(/\}/g) || []).length;
        }
        continue;
      }

      // Close list if line is not a list item
      if (inList && !/^\s*[-•]\s/.test(line)) {
        out.push('</ul>');
        inList = false;
      }

      // Heading lines
      const h3 = line.match(/^###\s+(.*)/);
      if (h3) { out.push(`<h4 class="md-h3">${this.inlineFormat(h3[1])}</h4>`); continue; }
      const h2 = line.match(/^##\s+(.*)/);
      if (h2) { out.push(`<h3 class="md-h2">${this.inlineFormat(h2[1])}</h3>`); continue; }
      const h1 = line.match(/^#\s+(.*)/);
      if (h1) { out.push(`<h3 class="md-h1">${this.inlineFormat(h1[1])}</h3>`); continue; }

      // Horizontal rule
      if (/^[-—]{3,}\s*$/.test(line.trim())) { out.push('<hr class="md-hr">'); continue; }

      // List items
      const li = line.match(/^\s*[-•]\s+(.*)/);
      if (li) {
        if (!inList) { out.push('<ul class="md-list">'); inList = true; }
        out.push(`<li>${this.inlineFormat(li[1])}</li>`);
        continue;
      }

      // Empty line → spacing
      if (line.trim() === '') {
        out.push('<div class="md-spacer"></div>');
        continue;
      }

      // Regular paragraph
      out.push(`<p class="md-p">${this.inlineFormat(line)}</p>`);
    }

    if (inList) out.push('</ul>');
    return out.join('\n');
  }

  private inlineFormat(text: string): string {
    return text
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/`(.+?)`/g, '<code class="md-code">$1</code>');
  }

  public connectWebSocket(url: string): void {
    if (this.ws) {
      this.ws.close();
    }

    this.ws = new WebSocket(url);

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data as string);
        if (data.type === 'agent-message') {
          const msg: ChatMessage = {
            id: crypto.randomUUID(),
            role: 'agent',
            content: data.content,
            timestamp: Date.now(),
          };
          this.messages.push(msg);
          this.renderMessages();
        }
        if (data.type === 'agent-alert' || data.alert) {
          const a = data.alert ?? data;
          document.dispatchEvent(new CustomEvent('agent-alert', {
            detail: {
              title: a.title ?? 'Agent Alert',
              message: a.message ?? a.content ?? '',
              severity: a.severity ?? 'medium',
              source: a.source ?? 'Synetra Agent',
            },
          }));
        }
      } catch { /* ignore malformed messages */ }
    };

    this.ws.onclose = () => { this.ws = null; };
  }

  public override destroy(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    super.destroy();
  }
}
