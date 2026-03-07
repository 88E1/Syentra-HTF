import { Panel } from './Panel';

type ActionStatus = 'pending' | 'approved' | 'executed' | 'rejected';

interface AgentAction {
  id: string;
  title: string;
  description: string;
  status: ActionStatus;
  timestamp: number;
  details?: string;
}

const STATUS_CONFIG: Record<ActionStatus, { bg: string; text: string; label: string }> = {
  pending:  { bg: '#3a3511', text: '#ffd93d', label: 'PENDING' },
  approved: { bg: '#113a1a', text: '#4dff88', label: 'APPROVED' },
  executed: { bg: '#11283a', text: '#4da6ff', label: 'EXECUTED' },
  rejected: { bg: '#3a1111', text: '#ff4d4d', label: 'REJECTED' },
};

const STYLES = `
  <style>
    .action-log-wrap {
      height: 100%;
      overflow-y: auto;
      background: #111;
      font-family: 'JetBrains Mono', 'Fira Code', monospace;
      padding: 8px;
      scrollbar-width: thin;
      scrollbar-color: #333 #111;
    }
    .action-log-wrap::-webkit-scrollbar { width: 6px; }
    .action-log-wrap::-webkit-scrollbar-track { background: #111; }
    .action-log-wrap::-webkit-scrollbar-thumb { background: #333; border-radius: 3px; }
    .action-item {
      padding: 12px;
      margin-bottom: 6px;
      background: #1a1a1a;
      border-radius: 8px;
      border-left: 3px solid #333;
    }
    .action-item-header {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 6px;
    }
    .action-status-badge {
      font-size: 9px;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 3px;
      letter-spacing: 0.8px;
      line-height: 1.3;
      flex-shrink: 0;
    }
    .action-title {
      font-size: 13px;
      font-weight: 600;
      color: #ddd;
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .action-expand-btn {
      background: none;
      border: 1px solid #333;
      color: #888;
      width: 22px;
      height: 22px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: color 0.15s, border-color 0.15s;
      flex-shrink: 0;
    }
    .action-expand-btn:hover { color: #ccc; border-color: #555; }
    .action-expand-btn.expanded { transform: rotate(90deg); }
    .action-desc {
      font-size: 12px;
      color: #888;
      margin-bottom: 8px;
      line-height: 1.4;
    }
    .action-details {
      display: none;
      padding: 10px;
      margin-top: 8px;
      background: #141414;
      border: 1px solid #222;
      border-radius: 6px;
      font-size: 11px;
      color: #999;
      line-height: 1.5;
      white-space: pre-wrap;
    }
    .action-details.visible { display: block; }
    .action-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: 8px;
    }
    .action-time {
      font-size: 10px;
      color: #555;
    }
    .action-buttons {
      display: flex;
      gap: 6px;
    }
    .action-btn {
      font-family: inherit;
      font-size: 11px;
      font-weight: 600;
      padding: 4px 12px;
      border-radius: 4px;
      border: none;
      cursor: pointer;
      transition: opacity 0.15s;
    }
    .action-btn:hover { opacity: 0.85; }
    .action-btn.approve { background: #1a4a2a; color: #4dff88; }
    .action-btn.reject { background: #4a1a1a; color: #ff4d4d; }
    .action-empty {
      text-align: center;
      color: #444;
      font-size: 13px;
      font-style: italic;
      padding: 30px 0;
    }
  </style>
`;

export class ActionLogPanel extends Panel {
  private actions: AgentAction[] = [];

  constructor() {
    super({ id: 'action-log', title: 'Action Log', showCount: true });
    this.render();
  }

  private render(): void {
    if (this.actions.length === 0) {
      this.setContent(`
        ${STYLES}
        <div class="action-log-wrap">
          <div class="action-empty">No agent actions recorded</div>
        </div>
      `);
      return;
    }

    const itemsHtml = this.actions.map((a, idx) => {
      const status = STATUS_CONFIG[a.status];
      const timeStr = new Date(a.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const escaped = a.title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const descEscaped = a.description.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const isPending = a.status === 'pending';
      const hasDetails = Boolean(a.details);

      return `
        <div class="action-item" data-action-id="${a.id}" style="border-left-color:${status.bg}">
          <div class="action-item-header">
            <span class="action-status-badge" style="background:${status.bg};color:${status.text}">${status.label}</span>
            <span class="action-title">${escaped}</span>
            ${hasDetails ? `<button class="action-expand-btn" data-expand-idx="${idx}" title="Show details">▶</button>` : ''}
          </div>
          <div class="action-desc">${descEscaped}</div>
          ${hasDetails ? `<div class="action-details" data-details-idx="${idx}">${a.details!.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</div>` : ''}
          <div class="action-footer">
            <span class="action-time">${timeStr}</span>
            ${isPending ? `
              <div class="action-buttons">
                <button class="action-btn approve" data-approve-id="${a.id}">Approve</button>
                <button class="action-btn reject" data-reject-id="${a.id}">Reject</button>
              </div>
            ` : ''}
          </div>
        </div>
      `;
    }).join('');

    this.setContent(`
      ${STYLES}
      <div class="action-log-wrap">${itemsHtml}</div>
    `);

    this.setCount(this.actions.length);
    this.bindEvents();
  }

  private bindEvents(): void {
    this.content.querySelectorAll('.action-expand-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = (btn as HTMLElement).dataset.expandIdx;
        const details = this.content.querySelector(`[data-details-idx="${idx}"]`);
        if (details) {
          details.classList.toggle('visible');
          btn.classList.toggle('expanded');
        }
      });
    });

    this.content.querySelectorAll('[data-approve-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = (btn as HTMLElement).dataset.approveId;
        if (id) {
          document.dispatchEvent(new CustomEvent('agent-action-approve', { detail: { actionId: id } }));
          const action = this.actions.find((a) => a.id === id);
          if (action) {
            action.status = 'approved';
            this.render();
          }
        }
      });
    });

    this.content.querySelectorAll('[data-reject-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = (btn as HTMLElement).dataset.rejectId;
        if (id) {
          document.dispatchEvent(new CustomEvent('agent-action-reject', { detail: { actionId: id } }));
          const action = this.actions.find((a) => a.id === id);
          if (action) {
            action.status = 'rejected';
            this.render();
          }
        }
      });
    });
  }

  public addAction(action: AgentAction): void {
    this.actions.unshift(action);
    this.render();
  }

  public updateActions(actions: AgentAction[]): void {
    this.actions = actions;
    this.render();
  }
}
