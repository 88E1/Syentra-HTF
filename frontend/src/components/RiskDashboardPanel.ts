import { Panel } from './Panel';

interface RiskCategory {
  name: string;
  score: number;
  color: string;
}

interface RiskData {
  overallScore: number;
  categories: RiskCategory[];
  topRisks: { title: string; score: number; trend: 'up' | 'down' | 'stable' }[];
}

const STYLES = `
  <style>
    .risk-dash-wrap {
      padding: 16px;
      background: #111;
      font-family: 'JetBrains Mono', 'Fira Code', monospace;
      color: #e0e0e0;
    }
    .risk-gauge-section {
      display: flex;
      align-items: center;
      gap: 24px;
      margin-bottom: 20px;
      padding-bottom: 16px;
      border-bottom: 1px solid #222;
    }
    .risk-gauge {
      position: relative;
      width: 100px;
      height: 100px;
      flex-shrink: 0;
    }
    .risk-gauge svg { width: 100%; height: 100%; transform: rotate(-90deg); }
    .risk-gauge-bg { fill: none; stroke: #222; stroke-width: 8; }
    .risk-gauge-fill { fill: none; stroke-width: 8; stroke-linecap: round; transition: stroke-dashoffset 0.6s ease; }
    .risk-gauge-label {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }
    .risk-gauge-score {
      font-size: 24px;
      font-weight: 700;
      line-height: 1;
    }
    .risk-gauge-tag {
      font-size: 10px;
      color: #888;
      text-transform: uppercase;
      letter-spacing: 1px;
      margin-top: 2px;
    }
    .risk-gauge-meta {
      flex: 1;
    }
    .risk-gauge-meta h3 {
      margin: 0 0 4px;
      font-size: 14px;
      font-weight: 600;
      color: #ccc;
    }
    .risk-gauge-meta p {
      margin: 0;
      font-size: 11px;
      color: #777;
      line-height: 1.4;
    }
    .risk-categories { margin-bottom: 18px; }
    .risk-categories h4 {
      margin: 0 0 10px;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 1.5px;
      color: #666;
    }
    .risk-cat-row {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 8px;
    }
    .risk-cat-name {
      width: 120px;
      font-size: 12px;
      color: #aaa;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .risk-cat-bar-bg {
      flex: 1;
      height: 6px;
      background: #1a1a1a;
      border-radius: 3px;
      overflow: hidden;
    }
    .risk-cat-bar-fill {
      height: 100%;
      border-radius: 3px;
      transition: width 0.4s ease;
    }
    .risk-cat-score {
      width: 30px;
      text-align: right;
      font-size: 12px;
      font-weight: 600;
    }
    .risk-top-section h4 {
      margin: 0 0 10px;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 1.5px;
      color: #666;
    }
    .risk-top-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 10px;
      margin-bottom: 4px;
      background: #1a1a1a;
      border-radius: 6px;
      border-left: 3px solid transparent;
    }
    .risk-top-title {
      font-size: 12px;
      color: #ccc;
      flex: 1;
    }
    .risk-top-score {
      font-size: 13px;
      font-weight: 700;
      margin: 0 10px;
    }
    .risk-top-trend {
      font-size: 14px;
      width: 18px;
      text-align: center;
    }
    .trend-up { color: #ff4d4d; }
    .trend-down { color: #4dff88; }
    .trend-stable { color: #888; }
    .risk-empty {
      text-align: center;
      color: #444;
      font-size: 13px;
      font-style: italic;
      padding: 30px 0;
    }
  </style>
`;

function scoreColor(score: number): string {
  if (score >= 75) return '#ff4d4d';
  if (score >= 50) return '#ff9f43';
  if (score >= 25) return '#ffd93d';
  return '#4dff88';
}

function scoreLabel(score: number): string {
  if (score >= 75) return 'Critical';
  if (score >= 50) return 'High';
  if (score >= 25) return 'Moderate';
  return 'Low';
}

function trendIcon(trend: string): string {
  if (trend === 'up') return '▲';
  if (trend === 'down') return '▼';
  return '—';
}

export class RiskDashboardPanel extends Panel {
  private riskData: RiskData | null = null;

  constructor() {
    super({ id: 'risk-dashboard', title: 'Risk Dashboard' });
    this.render();
  }

  private render(): void {
    if (!this.riskData) {
      this.setContent(`
        ${STYLES}
        <div class="risk-dash-wrap">
          <div class="risk-empty">No risk data available. Awaiting analysis…</div>
        </div>
      `);
      return;
    }

    const d = this.riskData;
    const color = scoreColor(d.overallScore);
    const circumference = 2 * Math.PI * 42;
    const offset = circumference - (d.overallScore / 100) * circumference;

    const categoriesHtml = d.categories.map((cat) => `
      <div class="risk-cat-row">
        <span class="risk-cat-name">${cat.name}</span>
        <div class="risk-cat-bar-bg">
          <div class="risk-cat-bar-fill" style="width:${cat.score}%;background:${cat.color || scoreColor(cat.score)}"></div>
        </div>
        <span class="risk-cat-score" style="color:${scoreColor(cat.score)}">${cat.score}</span>
      </div>
    `).join('');

    const topRisksHtml = d.topRisks.map((r) => `
      <div class="risk-top-item" style="border-left-color:${scoreColor(r.score)}">
        <span class="risk-top-title">${r.title}</span>
        <span class="risk-top-score" style="color:${scoreColor(r.score)}">${r.score}</span>
        <span class="risk-top-trend trend-${r.trend}">${trendIcon(r.trend)}</span>
      </div>
    `).join('');

    this.setContent(`
      ${STYLES}
      <div class="risk-dash-wrap">
        <div class="risk-gauge-section">
          <div class="risk-gauge">
            <svg viewBox="0 0 100 100">
              <circle class="risk-gauge-bg" cx="50" cy="50" r="42"/>
              <circle class="risk-gauge-fill" cx="50" cy="50" r="42"
                stroke="${color}"
                stroke-dasharray="${circumference}"
                stroke-dashoffset="${offset}"/>
            </svg>
            <div class="risk-gauge-label">
              <span class="risk-gauge-score" style="color:${color}">${d.overallScore}</span>
              <span class="risk-gauge-tag">${scoreLabel(d.overallScore)}</span>
            </div>
          </div>
          <div class="risk-gauge-meta">
            <h3>Overall Risk Score</h3>
            <p>Composite score across ${d.categories.length} risk categories, updated in real-time.</p>
          </div>
        </div>
        <div class="risk-categories">
          <h4>Risk Breakdown</h4>
          ${categoriesHtml || '<div class="risk-empty">No categories</div>'}
        </div>
        <div class="risk-top-section">
          <h4>Top Risks</h4>
          ${topRisksHtml || '<div class="risk-empty">No identified risks</div>'}
        </div>
      </div>
    `);
  }

  public updateRiskData(data: RiskData): void {
    this.riskData = data;
    this.render();
  }
}
