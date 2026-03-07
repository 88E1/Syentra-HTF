interface StrategyRow {
  name: string;
  additional_cost_pct: number;
  lead_time_weeks: number;
  risk_reduction_pct: number;
}

interface StrategyResult {
  name: string;
  overall_score: number;
  cost_score: number;
  time_score: number;
  risk_score: number;
  recommendation?: string;
}

const MODAL_STYLES = `
<style>
  .sim-overlay {
    position: fixed; inset: 0; z-index: 10000;
    background: rgba(0,0,0,0.5);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    display: flex; align-items: center; justify-content: center;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
  }
  .sim-modal {
    background: #111; border: 1px solid #333; border-radius: 8px;
    max-width: 620px; width: 95%; max-height: 85vh; overflow-y: auto;
    padding: 24px; color: #e0e0e0;
  }
  .sim-header {
    display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;
  }
  .sim-title { font-size: 14px; font-weight: 600; color: #fff; }
  .sim-close {
    background: none; border: 1px solid #333; border-radius: 4px;
    color: #888; font-size: 18px; width: 28px; height: 28px;
    cursor: pointer; display: flex; align-items: center; justify-content: center;
  }
  .sim-close:hover { border-color: #888; color: #ccc; }
  .sim-desc { font-size: 11px; color: #888; margin-bottom: 16px; line-height: 1.5; }
  .sim-row {
    display: grid; grid-template-columns: 1fr 80px 80px 80px 28px;
    gap: 6px; align-items: center; margin-bottom: 6px;
  }
  .sim-row input {
    background: #1a1a1a; border: 1px solid #333; border-radius: 4px;
    color: #e0e0e0; padding: 6px 8px; font-family: inherit; font-size: 11px;
    outline: none;
  }
  .sim-row input:focus { border-color: #3a7bd5; }
  .sim-row input[type="number"] { text-align: right; }
  .sim-labels {
    display: grid; grid-template-columns: 1fr 80px 80px 80px 28px;
    gap: 6px; margin-bottom: 6px; font-size: 9px; color: #666;
    text-transform: uppercase; letter-spacing: 0.5px;
  }
  .sim-add-btn, .sim-compare-btn {
    padding: 6px 14px; border-radius: 4px; border: none;
    font-family: inherit; font-size: 11px; font-weight: 600; cursor: pointer;
    transition: all 0.15s;
  }
  .sim-add-btn {
    background: #1a2a3a; color: #3a7bd5; border: 1px solid #1e3450;
  }
  .sim-add-btn:hover { background: #1e3450; }
  .sim-compare-btn {
    background: #3a7bd5; color: #fff; margin-left: 8px;
  }
  .sim-compare-btn:hover { background: #2e6bc0; }
  .sim-compare-btn:disabled { background: #333; color: #666; cursor: not-allowed; }
  .sim-actions { display: flex; align-items: center; margin-top: 16px; }
  .sim-remove {
    background: none; border: none; color: #555; font-size: 16px; cursor: pointer;
    width: 24px; height: 24px; display: flex; align-items: center; justify-content: center;
    border-radius: 4px;
  }
  .sim-remove:hover { color: #d04848; background: rgba(208,72,72,0.1); }
  .sim-results { margin-top: 20px; }
  .sim-result-card {
    padding: 12px; border-radius: 4px; background: #141422;
    border: 1px solid #222; margin-bottom: 8px;
    animation: simFadeIn 0.3s ease;
  }
  .sim-result-rank { font-size: 9px; color: #666; text-transform: uppercase; letter-spacing: 0.5px; }
  .sim-result-name { font-size: 12px; font-weight: 600; color: #fff; margin-top: 2px; }
  .sim-result-bar-wrap { margin-top: 8px; height: 6px; background: #1a1a1a; border-radius: 3px; overflow: hidden; }
  .sim-result-bar { height: 100%; border-radius: 3px; transition: width 0.5s; }
  .sim-result-score { font-size: 11px; font-weight: 600; margin-top: 4px; }
  .sim-result-subs {
    display: flex; gap: 12px; margin-top: 6px; font-size: 10px; color: #888;
  }
  .sim-result-badge {
    display: inline-block; margin-top: 6px; font-size: 9px;
    padding: 2px 8px; border-radius: 3px;
    background: rgba(92,184,122,0.12); color: #5cb87a;
    font-weight: 600; text-transform: uppercase; letter-spacing: 0.3px;
  }
  .sim-loading { text-align: center; color: #3a7bd5; font-size: 11px; padding: 20px; }
  @keyframes simFadeIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }

  /* Light mode */
  [data-theme="light"] .sim-overlay { background: rgba(255,255,255,0.3); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); }
  [data-theme="light"] .sim-modal {
    background: #ffffff; border-color: #d0d4dc; color: #1a1e2c;
    box-shadow: 0 8px 32px rgba(0,0,0,0.12);
  }
  [data-theme="light"] .sim-title { color: #1a1e2c; }
  [data-theme="light"] .sim-close { border-color: #d0d4dc; color: #6a6e7c; }
  [data-theme="light"] .sim-close:hover { border-color: #a0a4b0; color: #1a1e2c; }
  [data-theme="light"] .sim-desc { color: #6a6e7c; }
  [data-theme="light"] .sim-row input {
    background: #f4f5f7; border-color: #d0d4dc; color: #1a1e2c;
  }
  [data-theme="light"] .sim-row input:focus { border-color: #2b6cb0; }
  [data-theme="light"] .sim-labels { color: #8a8e9c; }
  [data-theme="light"] .sim-add-btn {
    background: #e8f0fe; color: #2b6cb0; border-color: #c4d8f0;
  }
  [data-theme="light"] .sim-add-btn:hover { background: #d0e0f8; }
  [data-theme="light"] .sim-compare-btn { background: #2b6cb0; }
  [data-theme="light"] .sim-compare-btn:hover { background: #1e5a9e; }
  [data-theme="light"] .sim-compare-btn:disabled { background: #e0e2e8; color: #a0a4b0; }
  [data-theme="light"] .sim-remove:hover { color: #d04848; background: rgba(208,72,72,0.08); }
  [data-theme="light"] .sim-result-card {
    background: #f4f5f7; border-color: #e0e2e8;
  }
  [data-theme="light"] .sim-result-rank { color: #8a8e9c; }
  [data-theme="light"] .sim-result-name { color: #1a1e2c; }
  [data-theme="light"] .sim-result-bar-wrap { background: #e0e2e8; }
  [data-theme="light"] .sim-result-score { color: #1a1e2c; }
  [data-theme="light"] .sim-result-subs { color: #6a6e7c; }
  [data-theme="light"] .sim-result-badge {
    background: rgba(21,128,61,0.1); color: #15803d;
  }
  [data-theme="light"] .sim-loading { color: #2b6cb0; }
</style>
`;

export class SimulationModal {
  private el: HTMLDivElement | null = null;
  private strategies: StrategyRow[] = [
    { name: 'Dual-source supplier', additional_cost_pct: 15, lead_time_weeks: 2, risk_reduction_pct: 40 },
    { name: 'Increase safety stock', additional_cost_pct: 8, lead_time_weeks: 1, risk_reduction_pct: 25 },
  ];
  private results: StrategyResult[] = [];
  private isComparing = false;

  constructor() {
    document.addEventListener('open-simulation', () => this.show());
  }

  public show(): void {
    if (this.el) { this.el.remove(); this.el = null; return; }
    this.results = [];
    this.el = document.createElement('div');
    this.renderModal();
    document.body.appendChild(this.el);
  }

  private renderModal(): void {
    if (!this.el) return;

    const strategiesHtml = this.strategies.map((s, i) => `
      <div class="sim-row" data-idx="${i}">
        <input type="text" value="${this.esc(s.name)}" data-field="name" placeholder="Strategy name" />
        <input type="number" value="${s.additional_cost_pct}" data-field="additional_cost_pct" step="1" />
        <input type="number" value="${s.lead_time_weeks}" data-field="lead_time_weeks" step="0.5" />
        <input type="number" value="${s.risk_reduction_pct}" data-field="risk_reduction_pct" step="1" />
        <button class="sim-remove" data-remove="${i}">&times;</button>
      </div>
    `).join('');

    const resultsHtml = this.results.length > 0 ? `
      <div class="sim-results">
        <div style="font-size:12px;color:#888;margin-bottom:8px;font-weight:600;">COMPARISON RESULTS</div>
        ${this.results.map((r, i) => {
          const barColor = r.overall_score >= 70 ? '#44cc66' : r.overall_score >= 40 ? '#ffaa44' : '#ff4444';
          const isTop = i === 0;
          return `
            <div class="sim-result-card">
              <div class="sim-result-rank">#${i + 1}</div>
              <div class="sim-result-name">${this.esc(r.name)}</div>
              <div class="sim-result-bar-wrap"><div class="sim-result-bar" style="width:${r.overall_score}%;background:${barColor};"></div></div>
              <div class="sim-result-score" style="color:${barColor};">${r.overall_score}/100</div>
              <div class="sim-result-subs">
                <span>Cost: ${r.cost_score}</span>
                <span>Time: ${r.time_score}</span>
                <span>Risk: ${r.risk_score}</span>
              </div>
              ${isTop ? '<div class="sim-result-badge">Recommended</div>' : ''}
            </div>
          `;
        }).join('')}
      </div>
    ` : '';

    const loadingHtml = this.isComparing ? '<div class="sim-loading">Comparing strategies...</div>' : '';

    this.el.innerHTML = `
      ${MODAL_STYLES}
      <div class="sim-overlay">
        <div class="sim-modal">
          <div class="sim-header">
            <span class="sim-title">What-If Simulation</span>
            <button class="sim-close" id="simClose">&times;</button>
          </div>
          <div class="sim-desc">
            Compare different mitigation strategies by entering their estimated cost, lead time, and risk reduction.
            The system will score and rank them to help you decide.
          </div>
          <div class="sim-labels">
            <span>Strategy Name</span>
            <span>Cost +%</span>
            <span>Lead (wks)</span>
            <span>Risk -%</span>
            <span></span>
          </div>
          ${strategiesHtml}
          <div class="sim-actions">
            <button class="sim-add-btn" id="simAdd">+ Add Strategy</button>
            <button class="sim-compare-btn" id="simCompare" ${this.strategies.length < 2 || this.isComparing ? 'disabled' : ''}>Compare</button>
          </div>
          ${loadingHtml}
          ${resultsHtml}
        </div>
      </div>
    `;

    this.bindEvents();
  }

  private bindEvents(): void {
    if (!this.el) return;

    this.el.querySelector('#simClose')?.addEventListener('click', () => this.close());
    this.el.querySelector('.sim-overlay')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).classList.contains('sim-overlay')) this.close();
    });

    this.el.querySelector('#simAdd')?.addEventListener('click', () => {
      this.syncInputs();
      this.strategies.push({ name: '', additional_cost_pct: 0, lead_time_weeks: 0, risk_reduction_pct: 0 });
      this.renderModal();
    });

    this.el.querySelectorAll('.sim-remove').forEach(btn => {
      btn.addEventListener('click', () => {
        this.syncInputs();
        const idx = parseInt((btn as HTMLElement).dataset.remove ?? '-1');
        if (idx >= 0 && this.strategies.length > 1) {
          this.strategies.splice(idx, 1);
          this.renderModal();
        }
      });
    });

    this.el.querySelector('#simCompare')?.addEventListener('click', () => {
      this.syncInputs();
      void this.runComparison();
    });
  }

  private syncInputs(): void {
    if (!this.el) return;
    this.el.querySelectorAll('.sim-row').forEach((row) => {
      const idx = parseInt((row as HTMLElement).dataset.idx ?? '-1');
      if (idx < 0 || idx >= this.strategies.length) return;
      const s = this.strategies[idx]!;
      row.querySelectorAll('input').forEach(input => {
        const field = input.dataset.field ?? '';
        if (field === 'name') s.name = input.value;
        else if (field === 'additional_cost_pct') s.additional_cost_pct = parseFloat(input.value) || 0;
        else if (field === 'lead_time_weeks') s.lead_time_weeks = parseFloat(input.value) || 0;
        else if (field === 'risk_reduction_pct') s.risk_reduction_pct = parseFloat(input.value) || 0;
      });
    });
  }

  private async runComparison(): Promise<void> {
    this.isComparing = true;
    this.results = [];
    this.renderModal();

    try {
      const res = await fetch('/api/simulate/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ strategies: this.strategies }),
      });
      const data = await res.json();
      if (data.ranked_strategies) {
        this.results = data.ranked_strategies;
      } else if (Array.isArray(data)) {
        this.results = data;
      }
    } catch {
      this.results = [];
    }

    this.isComparing = false;
    this.renderModal();
  }

  private close(): void {
    this.el?.remove();
    this.el = null;
  }

  private esc(s: string): string {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
}
