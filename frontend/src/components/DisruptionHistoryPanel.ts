import { Panel } from './Panel';

interface HistoryEntry {
  id: string;
  date: string;
  type: string;
  impactScore: number;
  mitigation: string;
  outcome: 'resolved' | 'mitigated' | 'ongoing' | 'escalated';
}

const OUTCOME_CONFIG: Record<string, { bg: string; text: string; label: string }> = {
  resolved:  { bg: '#113a1a', text: '#4dff88', label: 'RESOLVED' },
  mitigated: { bg: '#11283a', text: '#4da6ff', label: 'MITIGATED' },
  ongoing:   { bg: '#3a3511', text: '#ffd93d', label: 'ONGOING' },
  escalated: { bg: '#3a1111', text: '#ff4d4d', label: 'ESCALATED' },
};

const STYLES = `
  <style>
    .history-wrap {
      height: 100%;
      overflow-y: auto;
      background: #111;
      font-family: 'JetBrains Mono', 'Fira Code', monospace;
      padding: 12px;
      scrollbar-width: thin;
      scrollbar-color: #333 #111;
    }
    .history-wrap::-webkit-scrollbar { width: 6px; }
    .history-wrap::-webkit-scrollbar-track { background: #111; }
    .history-wrap::-webkit-scrollbar-thumb { background: #333; border-radius: 3px; }
    .history-timeline {
      position: relative;
      padding-left: 20px;
    }
    .history-timeline::before {
      content: '';
      position: absolute;
      left: 6px;
      top: 0;
      bottom: 0;
      width: 2px;
      background: linear-gradient(to bottom, #333, #1a1a1a);
    }
    .history-entry {
      position: relative;
      padding: 12px 14px;
      margin-bottom: 10px;
      background: #1a1a1a;
      border-radius: 8px;
      border: 1px solid #222;
    }
    .history-entry::before {
      content: '';
      position: absolute;
      left: -18px;
      top: 18px;
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: #333;
      border: 2px solid #111;
    }
    .history-entry.resolved::before { background: #4dff88; }
    .history-entry.mitigated::before { background: #4da6ff; }
    .history-entry.ongoing::before { background: #ffd93d; }
    .history-entry.escalated::before { background: #ff4d4d; }
    .history-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 8px;
    }
    .history-date {
      font-size: 11px;
      color: #666;
      font-weight: 600;
    }
    .history-outcome-badge {
      font-size: 9px;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 3px;
      letter-spacing: 0.8px;
    }
    .history-type {
      font-size: 13px;
      font-weight: 600;
      color: #ddd;
      margin-bottom: 8px;
    }
    .history-detail-row {
      display: flex;
      align-items: center;
      gap: 16px;
      font-size: 11px;
      color: #888;
    }
    .history-impact {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .history-impact-bar {
      width: 60px;
      height: 4px;
      background: #222;
      border-radius: 2px;
      overflow: hidden;
    }
    .history-impact-fill {
      height: 100%;
      border-radius: 2px;
    }
    .history-mitigation {
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: #777;
    }
    .history-empty {
      text-align: center;
      color: #444;
      font-size: 13px;
      font-style: italic;
      padding: 30px 0;
    }
  </style>
`;

function impactColor(score: number): string {
  if (score >= 75) return '#ff4d4d';
  if (score >= 50) return '#ff9f43';
  if (score >= 25) return '#ffd93d';
  return '#4dff88';
}

export class DisruptionHistoryPanel extends Panel {
  private history: HistoryEntry[] = [];

  constructor() {
    super({ id: 'disruption-history', title: 'Disruption History' });
    this.render();
  }

  private render(): void {
    if (this.history.length === 0) {
      this.setContent(`
        ${STYLES}
        <div class="history-wrap">
          <div class="history-empty">No disruption history available</div>
        </div>
      `);
      return;
    }

    const entriesHtml = this.history.map((entry) => {
      const outcome = (OUTCOME_CONFIG[entry.outcome] ?? OUTCOME_CONFIG['ongoing'])!;
      const iColor = impactColor(entry.impactScore);
      const escapedType = entry.type.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const escapedMitigation = entry.mitigation.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

      return `
        <div class="history-entry ${entry.outcome}">
          <div class="history-header">
            <span class="history-date">${entry.date}</span>
            <span class="history-outcome-badge" style="background:${outcome.bg};color:${outcome.text}">${outcome.label}</span>
          </div>
          <div class="history-type">${escapedType}</div>
          <div class="history-detail-row">
            <div class="history-impact">
              <span>Impact</span>
              <div class="history-impact-bar">
                <div class="history-impact-fill" style="width:${entry.impactScore}%;background:${iColor}"></div>
              </div>
              <span style="color:${iColor};font-weight:600">${entry.impactScore}</span>
            </div>
            <span class="history-mitigation" title="${escapedMitigation}">⚡ ${escapedMitigation}</span>
          </div>
        </div>
      `;
    }).join('');

    this.setContent(`
      ${STYLES}
      <div class="history-wrap">
        <div class="history-timeline">${entriesHtml}</div>
      </div>
    `);
  }

  public updateHistory(entries: HistoryEntry[]): void {
    this.history = entries;
    this.render();
  }
}
