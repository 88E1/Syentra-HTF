import { Panel } from './Panel';

interface DisruptionEvent {
  id: string;
  title: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  region: string;
  affectedSuppliers: string[];
  timestamp: number;
  lat?: number;
  lng?: number;
}

const SEVERITY_CONFIG: Record<string, { bg: string; text: string; border: string; label: string }> = {
  critical: { bg: '#3a1111', text: '#ff4d4d', border: '#5a2020', label: 'CRITICAL' },
  high:     { bg: '#3a2811', text: '#ff9f43', border: '#5a4020', label: 'HIGH' },
  medium:   { bg: '#3a3511', text: '#ffd93d', border: '#5a5020', label: 'MEDIUM' },
  low:      { bg: '#113a1a', text: '#4dff88', border: '#205a30', label: 'LOW' },
};

const STYLES = `
  <style>
    .disruption-feed-wrap {
      height: 100%;
      overflow-y: auto;
      background: #111;
      font-family: 'JetBrains Mono', 'Fira Code', monospace;
      padding: 8px;
      scrollbar-width: thin;
      scrollbar-color: #333 #111;
    }
    .disruption-feed-wrap::-webkit-scrollbar { width: 6px; }
    .disruption-feed-wrap::-webkit-scrollbar-track { background: #111; }
    .disruption-feed-wrap::-webkit-scrollbar-thumb { background: #333; border-radius: 3px; }
    .disruption-item {
      padding: 12px;
      margin-bottom: 6px;
      background: #1a1a1a;
      border-radius: 8px;
      border-left: 3px solid #333;
      cursor: pointer;
      transition: background 0.15s, border-color 0.15s;
    }
    .disruption-item:hover { background: #222; }
    .disruption-item-header {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 6px;
    }
    .severity-badge {
      font-size: 9px;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 3px;
      letter-spacing: 0.8px;
      line-height: 1.3;
      flex-shrink: 0;
    }
    .disruption-title {
      font-size: 13px;
      font-weight: 600;
      color: #ddd;
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .disruption-meta {
      display: flex;
      align-items: center;
      gap: 12px;
      font-size: 11px;
      color: #777;
    }
    .disruption-region {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .disruption-region::before {
      content: '◉';
      font-size: 8px;
      color: #555;
    }
    .disruption-suppliers {
      color: #666;
    }
    .disruption-time {
      margin-left: auto;
      font-size: 10px;
      color: #555;
    }
    .disruption-empty {
      text-align: center;
      color: #444;
      font-size: 13px;
      font-style: italic;
      padding: 30px 0;
    }
    .disruption-item.new-item {
      animation: disruptionSlideIn 0.3s ease;
    }
    @keyframes disruptionSlideIn {
      from { opacity: 0; transform: translateX(-10px); }
      to { opacity: 1; transform: translateX(0); }
    }
  </style>
`;

export class DisruptionFeedPanel extends Panel {
  private disruptions: DisruptionEvent[] = [];

  constructor() {
    super({ id: 'disruption-feed', title: 'Disruption Feed', showCount: true });
    this.render();
  }

  private render(): void {
    if (this.disruptions.length === 0) {
      this.setContent(`
        ${STYLES}
        <div class="disruption-feed-wrap">
          <div class="disruption-empty">No active disruptions detected</div>
        </div>
      `);
      return;
    }

    const itemsHtml = this.disruptions.map((d) => {
      const sev = (SEVERITY_CONFIG[d.severity] ?? SEVERITY_CONFIG['low'])!;
      const timeStr = this.formatTimestamp(d.timestamp);
      const suppliersText = d.affectedSuppliers.length > 0
        ? `${d.affectedSuppliers.length} supplier${d.affectedSuppliers.length > 1 ? 's' : ''}`
        : 'No suppliers';
      const escaped = d.title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

      return `
        <div class="disruption-item" data-disruption-id="${d.id}"
             style="border-left-color:${sev.border}">
          <div class="disruption-item-header">
            <span class="severity-badge" style="background:${sev.bg};color:${sev.text}">${sev.label}</span>
            <span class="disruption-title">${escaped}</span>
          </div>
          <div class="disruption-meta">
            <span class="disruption-region">${d.region}</span>
            <span class="disruption-suppliers">${suppliersText}</span>
            <span class="disruption-time">${timeStr}</span>
          </div>
        </div>
      `;
    }).join('');

    this.setContent(`
      ${STYLES}
      <div class="disruption-feed-wrap">${itemsHtml}</div>
    `);

    this.setCount(this.disruptions.length);
    this.bindClickHandlers();
  }

  private bindClickHandlers(): void {
    this.content.querySelectorAll('.disruption-item').forEach((el) => {
      el.addEventListener('click', () => {
        const id = (el as HTMLElement).dataset.disruptionId;
        const disruption = this.disruptions.find((d) => d.id === id);
        if (disruption && disruption.lat !== undefined && disruption.lng !== undefined) {
          document.dispatchEvent(new CustomEvent('focus-map-location', {
            detail: { lat: disruption.lat, lng: disruption.lng, disruptionId: disruption.id },
          }));
        }
      });
    });
  }

  private formatTimestamp(ts: number): string {
    const diff = Date.now() - ts;
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return new Date(ts).toLocaleDateString();
  }

  public addDisruption(event: DisruptionEvent): void {
    this.disruptions.unshift(event);
    this.render();
  }

  public updateDisruptions(events: DisruptionEvent[]): void {
    this.disruptions = events;
    this.render();
  }
}
