import { Panel } from './Panel';

interface ManufacturerProfile {
  companyName?: string;
  industry?: string;
  products?: string[];
  sourceCountries?: string[];
  destinationCountries?: string[];
}

const STORAGE_KEY = 'manufacturer-profile';

const STYLES = `
  <style>
    .mfg-profile-wrap {
      padding: 16px;
      background: #0c0c10;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
      color: #d8dae0;
    }
    .mfg-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 16px;
      padding-bottom: 12px;
      border-bottom: 1px solid #1a1a22;
    }
    .mfg-company-name {
      font-size: 14px;
      font-weight: 600;
      color: #e0e2e8;
    }
    .mfg-edit-btn {
      font-family: inherit;
      font-size: 10px;
      font-weight: 600;
      padding: 5px 14px;
      border-radius: 3px;
      border: 1px solid #2a2a36;
      background: #14141e;
      color: #3a7bd5;
      cursor: pointer;
      transition: background 0.15s, border-color 0.15s;
      letter-spacing: 0.3px;
    }
    .mfg-edit-btn:hover { background: #1a1a28; border-color: #3a7bd5; }
    .mfg-section {
      margin-bottom: 16px;
    }
    .mfg-section-label {
      font-size: 9px;
      text-transform: uppercase;
      letter-spacing: 1.5px;
      color: #505060;
      margin-bottom: 8px;
    }
    .mfg-section-value {
      font-size: 12px;
      color: #b0b4c0;
      line-height: 1.5;
    }
    .mfg-tag-list {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
    }
    .mfg-tag {
      font-size: 10px;
      padding: 2px 8px;
      border-radius: 3px;
      background: #14141e;
      border: 1px solid #1e1e30;
      color: #909098;
    }
    .mfg-tag.source {
      background: #141e18;
      border-color: #1e3028;
      color: #5cb87a;
    }
    .mfg-tag.dest {
      background: #1e1414;
      border-color: #301e1e;
      color: #c08060;
    }
    .mfg-empty {
      text-align: center;
      color: #3a3a48;
      font-size: 11px;
      padding: 30px 0;
    }
    .mfg-empty p {
      margin: 0 0 12px;
    }
    .mfg-setup-btn {
      font-family: inherit;
      font-size: 11px;
      font-weight: 600;
      padding: 8px 20px;
      border-radius: 4px;
      border: none;
      background: #3a7bd5;
      color: #fff;
      cursor: pointer;
      transition: background 0.15s;
    }
    .mfg-setup-btn:hover { background: #2e6bc0; }
    .mfg-row {
      display: flex;
      gap: 16px;
    }
    .mfg-row .mfg-section { flex: 1; }

    /* Light mode */
    :host-context([data-theme="light"]) .mfg-profile-wrap,
    [data-theme="light"] .mfg-profile-wrap {
      background: #ffffff; color: #1a1e2c;
    }
    :host-context([data-theme="light"]) .mfg-header,
    [data-theme="light"] .mfg-header { border-bottom-color: #e0e2e8; }
    :host-context([data-theme="light"]) .mfg-company-name,
    [data-theme="light"] .mfg-company-name { color: #1a1e2c; }
    :host-context([data-theme="light"]) .mfg-edit-btn,
    [data-theme="light"] .mfg-edit-btn {
      background: #e8f0fe; border-color: #c4d8f0; color: #2b6cb0;
    }
    :host-context([data-theme="light"]) .mfg-edit-btn:hover,
    [data-theme="light"] .mfg-edit-btn:hover { background: #d0e0f8; border-color: #2b6cb0; }
    :host-context([data-theme="light"]) .mfg-section-label,
    [data-theme="light"] .mfg-section-label { color: #8a8e9c; }
    :host-context([data-theme="light"]) .mfg-section-value,
    [data-theme="light"] .mfg-section-value { color: #4a4e5c; }
    :host-context([data-theme="light"]) .mfg-tag,
    [data-theme="light"] .mfg-tag {
      background: #f0f2f5; border-color: #d0d4dc; color: #4a4e5c;
    }
    :host-context([data-theme="light"]) .mfg-tag.source,
    [data-theme="light"] .mfg-tag.source {
      background: #e8f5e8; border-color: #c4e0c4; color: #15803d;
    }
    :host-context([data-theme="light"]) .mfg-tag.dest,
    [data-theme="light"] .mfg-tag.dest {
      background: #fef2e8; border-color: #f0d8c0; color: #b45309;
    }
    :host-context([data-theme="light"]) .mfg-empty,
    [data-theme="light"] .mfg-empty { color: #8a8e9c; }
    :host-context([data-theme="light"]) .mfg-setup-btn,
    [data-theme="light"] .mfg-setup-btn { background: #2b6cb0; }
    :host-context([data-theme="light"]) .mfg-setup-btn:hover,
    [data-theme="light"] .mfg-setup-btn:hover { background: #1e5a9e; }
  </style>
`;

function escape(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export class ManufacturerProfilePanel extends Panel {
  private profile: ManufacturerProfile | null = null;

  constructor() {
    super({ id: 'manufacturer-profile', title: 'Manufacturer Profile' });
    this.loadProfile();
    this.render();
  }

  private loadProfile(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        this.profile = JSON.parse(raw) as ManufacturerProfile;
      }
    } catch { /* ignore parse errors */ }
  }

  private render(): void {
    if (!this.profile) {
      this.setContent(`
        ${STYLES}
        <div class="mfg-profile-wrap">
          <div class="mfg-empty">
            <p>No manufacturer profile configured</p>
            <button class="mfg-setup-btn" id="mfgSetupBtn">Set Up Profile</button>
          </div>
        </div>
      `);
      this.bindSetupButton();
      return;
    }

    const p = this.profile;
    const productsHtml = (p.products ?? []).map((pr) =>
      `<span class="mfg-tag">${escape(pr)}</span>`
    ).join('') || '<span style="color:#555">None specified</span>';

    const sourceHtml = (p.sourceCountries ?? []).map((c) =>
      `<span class="mfg-tag source">${escape(c)}</span>`
    ).join('') || '<span style="color:#555">None specified</span>';

    const destHtml = (p.destinationCountries ?? []).map((c) =>
      `<span class="mfg-tag dest">${escape(c)}</span>`
    ).join('') || '<span style="color:#555">None specified</span>';

    this.setContent(`
      ${STYLES}
      <div class="mfg-profile-wrap">
        <div class="mfg-header">
          <span class="mfg-company-name">${escape(p.companyName ?? 'Unnamed Company')}</span>
          <button class="mfg-edit-btn" id="mfgEditBtn">Edit</button>
        </div>
        <div class="mfg-section">
          <div class="mfg-section-label">Industry</div>
          <div class="mfg-section-value">${escape(p.industry ?? 'Not specified')}</div>
        </div>
        <div class="mfg-section">
          <div class="mfg-section-label">Products</div>
          <div class="mfg-tag-list">${productsHtml}</div>
        </div>
        <div class="mfg-row">
          <div class="mfg-section">
            <div class="mfg-section-label">Source Countries</div>
            <div class="mfg-tag-list">${sourceHtml}</div>
          </div>
          <div class="mfg-section">
            <div class="mfg-section-label">Destination Countries</div>
            <div class="mfg-tag-list">${destHtml}</div>
          </div>
        </div>
      </div>
    `);

    this.bindEditButton();
  }

  private bindSetupButton(): void {
    setTimeout(() => {
      const btn = this.content.querySelector('#mfgSetupBtn');
      btn?.addEventListener('click', () => {
        document.dispatchEvent(new CustomEvent('open-onboarding'));
      });
    }, 0);
  }

  private bindEditButton(): void {
    setTimeout(() => {
      const btn = this.content.querySelector('#mfgEditBtn');
      btn?.addEventListener('click', () => {
        document.dispatchEvent(new CustomEvent('open-onboarding'));
      });
    }, 0);
  }

  public updateProfile(profile: ManufacturerProfile): void {
    this.profile = profile;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    this.render();
  }
}
