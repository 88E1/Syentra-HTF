import { Panel } from "./Panel";
import { fetchFilteredSupplyChainNews } from "@/services/supply-chain-news";
import type { RssAlert } from "@/services/supply-chain-news";

export interface AgentAlert {
  id: string;
  title: string;
  message: string;
  severity: "critical" | "high" | "medium" | "low" | "info";
  timestamp: number;
  read: boolean;
  source?: string;
  countries?: string[];
}

interface SupplierHealth {
  id: string;
  name: string;
  country: string;
  country_name: string;
  computed_health_score: number;
  delivery_reliability: number;
  financial_stability: string;
  risk_count: number;
  risk_factors: string[];
  share_pct: number;
  products: string[];
}

const SEVERITY_STYLES: Record<
  string,
  { color: string; bg: string; icon: string }
> = {
  critical: { color: "#ff4060", bg: "rgba(255,64,96,0.08)", icon: "" },
  high: { color: "#ff8800", bg: "rgba(255,136,0,0.06)", icon: "" },
  medium: { color: "#e0b400", bg: "rgba(224,180,0,0.05)", icon: "" },
  low: { color: "#4a9eff", bg: "rgba(74,158,255,0.05)", icon: "" },
  info: { color: "#888", bg: "rgba(136,136,136,0.04)", icon: "" },
};

const STORAGE_KEY = "sc-agent-alerts";
const PROFILE_KEY = "manufacturer-profile";

const COUNTRY_NAMES: Record<string, string> = {
  US: "United States",
  CA: "Canada",
  MX: "Mexico",
  BR: "Brazil",
  AR: "Argentina",
  CL: "Chile",
  CO: "Colombia",
  GB: "United Kingdom",
  DE: "Germany",
  FR: "France",
  IT: "Italy",
  ES: "Spain",
  NL: "Netherlands",
  PL: "Poland",
  SE: "Sweden",
  CH: "Switzerland",
  AT: "Austria",
  BE: "Belgium",
  CZ: "Czech Republic",
  RO: "Romania",
  CN: "China",
  JP: "Japan",
  KR: "South Korea",
  TW: "Taiwan",
  IN: "India",
  VN: "Vietnam",
  TH: "Thailand",
  MY: "Malaysia",
  ID: "Indonesia",
  PH: "Philippines",
  SG: "Singapore",
  BD: "Bangladesh",
  AU: "Australia",
  NZ: "New Zealand",
  AE: "UAE",
  SA: "Saudi Arabia",
  TR: "Turkey",
  IL: "Israel",
  EG: "Egypt",
  ZA: "South Africa",
  NG: "Nigeria",
  KE: "Kenya",
  ET: "Ethiopia",
  RU: "Russia",
  UA: "Ukraine",
};

const STYLES = `
  <style>
    .alerts-wrap {
      display: flex;
      flex-direction: column;
      height: 100%;
      background: #0c0c10;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
      color: #d8dae0;
    }
    .tab-bar {
      display: flex;
      border-bottom: 1px solid #1a1a22;
      background: #08080c;
    }
    .tab-btn {
      flex: 1;
      padding: 8px 0;
      background: none;
      border: none;
      color: #505060;
      font-family: inherit;
      font-size: 10px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      cursor: pointer;
      border-bottom: 2px solid transparent;
      transition: all 0.15s;
    }
    .tab-btn:hover { color: #909098; }
    .tab-btn.active { color: #3a7bd5; border-bottom-color: #3a7bd5; }
    .alerts-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 6px 12px;
      border-bottom: 1px solid #1a1a22;
      background: #0a0a10;
      gap: 8px;
    }
    .alerts-toolbar-left {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .alerts-count { font-size: 10px; color: #505060; }
    .alerts-unread-badge {
      font-size: 9px; background: #d04848; color: #fff;
      padding: 1px 6px; border-radius: 3px; font-weight: 600; letter-spacing: 0.3px;
    }
    .alerts-clear-btn, .alerts-mark-read-btn {
      background: none; border: 1px solid #2a2a36; color: #606070;
      padding: 3px 8px; border-radius: 3px; font-size: 9px;
      cursor: pointer; font-family: inherit; transition: all 0.15s;
      text-transform: uppercase; letter-spacing: 0.3px;
    }
    .alerts-clear-btn:hover { border-color: #d04848; color: #d04848; }
    .alerts-mark-read-btn:hover { border-color: #3a7bd5; color: #3a7bd5; }
    .alerts-list {
      flex: 1; overflow-y: auto; padding: 6px;
      display: flex; flex-direction: column; gap: 4px;
      scrollbar-width: thin; scrollbar-color: #1e1e28 #0c0c10;
    }
    .alerts-list::-webkit-scrollbar { width: 4px; }
    .alerts-list::-webkit-scrollbar-track { background: #0c0c10; }
    .alerts-list::-webkit-scrollbar-thumb { background: #1e1e28; border-radius: 2px; }
    .alert-item {
      padding: 8px 10px; border-radius: 4px; border-left: 3px solid;
      cursor: pointer; transition: all 0.15s; animation: alertSlideIn 0.2s ease;
    }
    .alert-item:hover { filter: brightness(1.1); }
    .alert-item.unread { box-shadow: inset 0 0 0 1px rgba(255,255,255,0.04); }
    .alert-item.read { opacity: 0.5; }
    .alert-item-header {
      display: flex; align-items: center; justify-content: space-between; margin-bottom: 3px;
    }
    .alert-item-title {
      font-size: 10px; font-weight: 600;
      display: flex; align-items: center; gap: 6px; color: #c8cad4;
    }
    .alert-item-severity {
      font-size: 8px; padding: 1px 5px; border-radius: 2px;
      text-transform: uppercase; font-weight: 700; letter-spacing: 0.5px;
    }
    .alert-item-time { font-size: 9px; color: #404050; white-space: nowrap; }
    .alert-item-message { font-size: 10px; color: #707080; line-height: 1.4; margin-top: 2px; }
    .alert-item-source { font-size: 9px; color: #404050; margin-top: 3px; font-style: italic; }
    .alerts-empty {
      display: flex; align-items: center; justify-content: center; flex: 1;
      color: #404050; font-size: 10px; flex-direction: column; gap: 8px;
    }
    .alert-item-countries { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 6px; }
    .alert-country-tag {
      font-size: 9px; padding: 1px 5px; border-radius: 2px;
      background: rgba(58,123,213,0.08); color: #6090c0;
      border: 1px solid rgba(58,123,213,0.15);
    }
    .alerts-filter-info {
      font-size: 9px; color: #505060; padding: 5px 12px;
      border-bottom: 1px solid #1a1a22; background: rgba(58,123,213,0.02);
    }
    .alerts-filter-info strong { color: #3a7bd5; }
    .alerts-countdown { font-size: 9px; color: #404050; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .alerts-countdown-label { color: #3a3a48; }
    /* Supplier cards */
    .supplier-card {
      padding: 8px 10px; border-radius: 4px; background: #10101a;
      border: 1px solid #1a1a24; margin-bottom: 4px; animation: alertSlideIn 0.2s ease;
    }
    .supplier-card-name { font-size: 10px; font-weight: 600; color: #c8cad4; }
    .supplier-card-country { font-size: 9px; color: #505060; margin-top: 2px; }
    .supplier-card-bar-wrap {
      margin-top: 5px; height: 4px; background: #12121c; border-radius: 2px; overflow: hidden;
    }
    .supplier-card-bar { height: 100%; border-radius: 2px; transition: width 0.3s; }
    .supplier-card-score { font-size: 10px; font-weight: 600; margin-top: 3px; }
    .supplier-card-meta { font-size: 9px; color: #505060; margin-top: 3px; }
    .supplier-card-risks { display: flex; flex-wrap: wrap; gap: 3px; margin-top: 4px; }
    .supplier-risk-tag {
      font-size: 8px; padding: 1px 4px; border-radius: 2px;
      background: rgba(192,136,64,0.08); color: #c08840;
      border: 1px solid rgba(192,136,64,0.15);
    }
    .supplier-card-products { font-size: 9px; color: #505060; margin-top: 3px; }
    @keyframes alertSlideIn {
      from { opacity: 0; transform: translateX(8px); }
      to { opacity: 1; transform: translateX(0); }
    }

    /* ---- Light theme ---- */
    :host-context([data-theme="light"]) .alerts-wrap,
    [data-theme="light"] .alerts-wrap {
      background: #ffffff; color: #1a1a1a;
    }
    :host-context([data-theme="light"]) .tab-bar,
    [data-theme="light"] .tab-bar {
      background: #f8f8f8; border-bottom-color: #ddd;
    }
    :host-context([data-theme="light"]) .tab-btn,
    [data-theme="light"] .tab-btn { color: #888; }
    :host-context([data-theme="light"]) .tab-btn:hover,
    [data-theme="light"] .tab-btn:hover { color: #555; }
    :host-context([data-theme="light"]) .tab-btn.active,
    [data-theme="light"] .tab-btn.active { color: #2b7cd0; border-bottom-color: #2b7cd0; }
    :host-context([data-theme="light"]) .alerts-toolbar,
    [data-theme="light"] .alerts-toolbar {
      background: #f4f4f4; border-bottom-color: #ddd;
    }
    :host-context([data-theme="light"]) .alerts-count,
    [data-theme="light"] .alerts-count { color: #666; }
    :host-context([data-theme="light"]) .alerts-clear-btn,
    :host-context([data-theme="light"]) .alerts-mark-read-btn,
    [data-theme="light"] .alerts-clear-btn,
    [data-theme="light"] .alerts-mark-read-btn {
      border-color: #ccc; color: #666;
    }
    :host-context([data-theme="light"]) .alerts-clear-btn:hover,
    [data-theme="light"] .alerts-clear-btn:hover { border-color: #ff4060; color: #ff4060; }
    :host-context([data-theme="light"]) .alerts-mark-read-btn:hover,
    [data-theme="light"] .alerts-mark-read-btn:hover { border-color: #2b7cd0; color: #2b7cd0; }
    :host-context([data-theme="light"]) .alerts-list,
    [data-theme="light"] .alerts-list {
      scrollbar-color: #ccc #fff;
    }
    :host-context([data-theme="light"]) .alerts-list::-webkit-scrollbar-track,
    [data-theme="light"] .alerts-list::-webkit-scrollbar-track { background: #fff; }
    :host-context([data-theme="light"]) .alerts-list::-webkit-scrollbar-thumb,
    [data-theme="light"] .alerts-list::-webkit-scrollbar-thumb { background: #ccc; }
    :host-context([data-theme="light"]) .alert-item.unread,
    [data-theme="light"] .alert-item.unread { box-shadow: inset 0 0 0 1px rgba(0,0,0,0.06); }
    :host-context([data-theme="light"]) .alert-item-title,
    [data-theme="light"] .alert-item-title { color: #1a1a1a; }
    :host-context([data-theme="light"]) .alert-item-message,
    [data-theme="light"] .alert-item-message { color: #555; }
    :host-context([data-theme="light"]) .alert-item-time,
    [data-theme="light"] .alert-item-time { color: #888; }
    :host-context([data-theme="light"]) .alert-item-source,
    [data-theme="light"] .alert-item-source { color: #888; }
    :host-context([data-theme="light"]) .alerts-empty,
    [data-theme="light"] .alerts-empty { color: #999; }
    :host-context([data-theme="light"]) .alert-country-tag,
    [data-theme="light"] .alert-country-tag {
      background: rgba(43,124,208,0.08); color: #2b7cd0;
      border-color: rgba(43,124,208,0.2);
    }
    :host-context([data-theme="light"]) .alerts-filter-info,
    [data-theme="light"] .alerts-filter-info {
      color: #666; border-bottom-color: #e8e8e8;
      background: rgba(43,124,208,0.04);
    }
    :host-context([data-theme="light"]) .alerts-filter-info strong,
    [data-theme="light"] .alerts-filter-info strong { color: #2b7cd0; }
    :host-context([data-theme="light"]) .alerts-countdown,
    [data-theme="light"] .alerts-countdown { color: #888; }
    :host-context([data-theme="light"]) .alerts-countdown-label,
    [data-theme="light"] .alerts-countdown-label { color: #aaa; }
    :host-context([data-theme="light"]) .supplier-card,
    [data-theme="light"] .supplier-card {
      background: #f8f8ff; border-color: #ddd;
    }
    :host-context([data-theme="light"]) .supplier-card-name,
    [data-theme="light"] .supplier-card-name { color: #1a1a1a; }
    :host-context([data-theme="light"]) .supplier-card-country,
    [data-theme="light"] .supplier-card-country { color: #666; }
    :host-context([data-theme="light"]) .supplier-card-bar-wrap,
    [data-theme="light"] .supplier-card-bar-wrap { background: #e8e8e8; }
    :host-context([data-theme="light"]) .supplier-card-meta,
    [data-theme="light"] .supplier-card-meta { color: #666; }
    :host-context([data-theme="light"]) .supplier-card-products,
    [data-theme="light"] .supplier-card-products { color: #888; }
    :host-context([data-theme="light"]) .supplier-risk-tag,
    [data-theme="light"] .supplier-risk-tag {
      background: rgba(255,136,0,0.08); color: #cc7700;
      border-color: rgba(255,136,0,0.2);
    }
  </style>
`;

const REFRESH_INTERVAL_MS = 2 * 60 * 1000;

export class AlertsPanel extends Panel {
  private alerts: AgentAlert[] = [];
  private profileCountries: string[] = [];
  private refreshTimer: ReturnType<typeof setInterval> | null = null;
  private activeTab: "alerts" | "suppliers" = "alerts";
  private suppliers: SupplierHealth[] = [];

  constructor() {
    super({ id: "agent-alerts", title: "AGENT ALERTS" });
    this.loadProfileCountries();
    this.alerts = [];
    this.render();
    this.listenForAlerts();
    this.fetchAllAlerts();
    this.scheduleRefresh();
  }

  private scheduleRefresh(): void {
    this.refreshTimer = setInterval(() => {
      this.fetchAllAlerts();
    }, REFRESH_INTERVAL_MS);
  }

  private loadProfileCountries(): void {
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      if (raw) {
        const profile = JSON.parse(raw);
        const src: string[] = profile.sourceCountries ?? [];
        const dst: string[] = profile.destinationCountries ?? [];
        this.profileCountries = [...new Set([...src, ...dst])];
      }
    } catch {
      /* ignore */
    }
  }

  private saveAlerts(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.alerts));
    } catch {
      /* ignore */
    }
  }

  private seenAlertIds = new Set<string>();

  private async fetchBackendAlerts(): Promise<AgentAlert[]> {
    const newAlerts: AgentAlert[] = [];
    try {
      const res = await fetch("/api/alerts");
      if (!res.ok) return newAlerts;
      const data = await res.json();
      const backendAlerts: Array<{
        id: string;
        title: string;
        message: string;
        severity: string;
        countries?: string[];
        source?: string;
        timestamp?: string;
      }> = data.alerts ?? [];

      const currentIds = new Set(this.alerts.map((a) => a.id));

      for (const ba of backendAlerts) {
        if (currentIds.has(ba.id)) continue;
        const alert: AgentAlert = {
          id: ba.id,
          title: ba.title,
          message: ba.message,
          severity: (ba.severity as AgentAlert["severity"]) || "medium",
          timestamp: ba.timestamp
            ? new Date(ba.timestamp).getTime()
            : Date.now(),
          read: false,
          source: ba.source,
          countries: ba.countries,
        };
        this.alerts.push(alert);
        if (!this.seenAlertIds.has(ba.id)) {
          this.seenAlertIds.add(ba.id);
          newAlerts.push(alert);
        }
      }
    } catch {
      /* backend may not be running */
    }
    return newAlerts;
  }

  private async fetchRssAlerts(): Promise<AgentAlert[]> {
    const newAlerts: AgentAlert[] = [];
    try {
      const rssAlerts: RssAlert[] = await fetchFilteredSupplyChainNews();
      const currentIds = new Set(this.alerts.map((a) => a.id));

      for (const ra of rssAlerts) {
        if (currentIds.has(ra.id)) continue;
        const alert: AgentAlert = {
          id: ra.id,
          title: ra.title,
          message: ra.message,
          severity: ra.severity,
          timestamp: new Date(ra.timestamp).getTime(),
          read: false,
          source: ra.source,
          countries: ra.countries,
        };
        this.alerts.push(alert);
        if (!this.seenAlertIds.has(ra.id)) {
          this.seenAlertIds.add(ra.id);
          newAlerts.push(alert);
        }
      }
    } catch {
      /* rss fetch failed */
    }
    return newAlerts;
  }

  private async fetchAllAlerts(): Promise<void> {
    const [backendNew, rssNew] = await Promise.all([
      this.fetchBackendAlerts(),
      this.fetchRssAlerts(),
    ]);

    this.alerts.sort((a, b) => b.timestamp - a.timestamp);
    if (this.alerts.length > 150) this.alerts = this.alerts.slice(0, 150);
    this.saveAlerts();
    this.render();

    document.dispatchEvent(
      new CustomEvent("sc-alerts-updated", {
        detail: this.alerts.filter(
          (a) =>
            a.severity === "critical" ||
            a.severity === "high" ||
            a.severity === "medium",
        ),
      }),
    );

    const allNew = [...backendNew, ...rssNew].filter(
      (a) =>
        a.severity === "critical" ||
        a.severity === "high" ||
        a.severity === "medium",
    );

    if (allNew.length > 0) {
      document.dispatchEvent(
        new CustomEvent("news-batch-analysis", {
          detail: allNew.map((a) => ({
            title: a.title,
            message: a.message,
            severity: a.severity,
            countries: a.countries ?? [],
          })),
        }),
      );
    }
  }

  private async fetchSupplierHealth(): Promise<void> {
    try {
      const res = await fetch("/api/suppliers/health");
      if (!res.ok) return;
      const data = await res.json();
      this.suppliers = data.suppliers ?? [];
      this.render();
    } catch {
      /* backend may not be running */
    }
  }

  public addAlert(alert: Omit<AgentAlert, "id" | "timestamp" | "read">): void {
    const newAlert: AgentAlert = {
      ...alert,
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      read: false,
    };
    this.alerts.unshift(newAlert);
    if (this.alerts.length > 100) this.alerts = this.alerts.slice(0, 100);
    this.saveAlerts();
    this.render();
  }

  private listenForAlerts(): void {
    document.addEventListener("agent-alert", ((e: CustomEvent) => {
      if (e.detail) {
        this.addAlert(e.detail);
      }
    }) as EventListener);

    document.addEventListener("open-onboarding", () => {
      const onDone = () => {
        this.loadProfileCountries();
        this.alerts = [];
        this.saveAlerts();
        this.fetchAllAlerts();
        document.removeEventListener("profile-updated", onDone);
      };
      document.addEventListener("profile-updated", onDone);
    });

    document.addEventListener("profile-updated", () => {
      this.loadProfileCountries();
      this.alerts = [];
      this.saveAlerts();
      this.fetchAllAlerts();
    });

    document.addEventListener("demo-alerts-injected", ((e: CustomEvent) => {
      const demoAlerts: Array<{
        id: string;
        title: string;
        message: string;
        severity: string;
        countries?: string[];
        source?: string;
        timestamp?: string;
      }> = e.detail ?? [];
      for (const da of demoAlerts) {
        if (this.alerts.find((a) => a.id === da.id)) continue;
        this.alerts.unshift({
          id: da.id,
          title: da.title,
          message: da.message,
          severity: (da.severity as AgentAlert["severity"]) || "critical",
          timestamp: da.timestamp
            ? new Date(da.timestamp).getTime()
            : Date.now(),
          read: false,
          source: da.source,
          countries: da.countries,
        });
      }
      this.saveAlerts();
      this.render();
      document.dispatchEvent(
        new CustomEvent("sc-alerts-updated", {
          detail: this.alerts.filter(
            (a) =>
              a.severity === "critical" ||
              a.severity === "high" ||
              a.severity === "medium",
          ),
        }),
      );
    }) as EventListener);
  }

  private formatTime(ts: number): string {
    const now = Date.now();
    const diff = now - ts;
    if (diff < 60_000) return "Just now";
    if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
    if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`;
    return new Date(ts).toLocaleDateString([], {
      month: "short",
      day: "numeric",
    });
  }

  private render(): void {
    if (this.activeTab === "suppliers") {
      this.renderSuppliers();
    } else {
      this.renderAlerts();
    }
    this.bindTabEvents();
  }

  private renderAlerts(): void {
    const unreadCount = this.alerts.filter((a) => !a.read).length;

    if (this.alerts.length === 0) {
      this.setContent(`
        ${STYLES}
        <div class="alerts-wrap">
          ${this.renderTabBar()}
          <div class="alerts-toolbar">
            <div class="alerts-toolbar-left">
              <span class="alerts-count">0 alerts</span>
            </div>
            
          </div>
          <div class="alerts-empty">
            No active alerts. Synetra will surface disruptions here automatically.
          </div>
        </div>
      `);
      return;
    }

    const filterHtml =
      this.profileCountries.length > 0
        ? `<div class="alerts-filter-info">Filtered to <strong>${this.profileCountries.length}</strong> countries from your profile</div>`
        : "";

    const alertsHtml = this.alerts
      .map((a) => {
        const sev = SEVERITY_STYLES[a.severity] ?? SEVERITY_STYLES["info"]!;
        const countriesHtml =
          a.countries && a.countries.length > 0
            ? `<div class="alert-item-countries">${a.countries
                .map(
                  (c) =>
                    `<span class="alert-country-tag">${COUNTRY_NAMES[c] ?? c}</span>`,
                )
                .join("")}</div>`
            : "";
        return `
        <div class="alert-item ${a.read ? "read" : "unread"}" data-alert-id="${a.id}"
             style="background:${sev.bg};border-left-color:${sev.color};">
          <div class="alert-item-header">
            <div class="alert-item-title">
              <span>${this.escapeHtml(a.title)}</span>
              <span class="alert-item-severity" style="color:${sev.color};background:${sev.bg};">${a.severity}</span>
            </div>
            <span class="alert-item-time">${this.formatTime(a.timestamp)}</span>
          </div>
          <div class="alert-item-message">${this.escapeHtml(a.message)}</div>
          ${countriesHtml}
          ${a.source ? `<div class="alert-item-source">Source: ${this.escapeHtml(a.source)}</div>` : ""}
        </div>
      `;
      })
      .join("");

    this.setContent(`
      ${STYLES}
      <div class="alerts-wrap">
        ${this.renderTabBar()}
        <div class="alerts-toolbar">
          <div class="alerts-toolbar-left">
            <span class="alerts-count">${this.alerts.length} alert${this.alerts.length !== 1 ? "s" : ""}</span>
            ${unreadCount > 0 ? `<span class="alerts-unread-badge">${unreadCount} new</span>` : ""}
            
          </div>
          <div class="alerts-toolbar-left">
            ${unreadCount > 0 ? '<button class="alerts-mark-read-btn" id="alertsMarkRead">Mark all read</button>' : ""}
            <button class="alerts-clear-btn" id="alertsClear">Clear all</button>
          </div>
        </div>
        ${filterHtml}
        <div class="alerts-list">${alertsHtml}</div>
      </div>
    `);

    this.bindAlertActions();
  }

  private renderSuppliers(): void {
    const suppliersHtml =
      this.suppliers.length === 0
        ? '<div class="alerts-empty">Loading supplier data...</div>'
        : this.suppliers
            .map((s) => {
              const score = s.computed_health_score;
              const barColor =
                score >= 70 ? "#44cc66" : score >= 40 ? "#ffaa44" : "#ff4444";
              const risksHtml = (s.risk_factors ?? [])
                .map(
                  (r) =>
                    `<span class="supplier-risk-tag">${this.escapeHtml(r)}</span>`,
                )
                .join("");
              return `
            <div class="supplier-card">
              <div class="supplier-card-name">${this.escapeHtml(s.name)}</div>
              <div class="supplier-card-country">${COUNTRY_NAMES[s.country] ?? s.country_name ?? s.country}${s.share_pct > 0 ? ` · ${s.share_pct}% share` : ""}</div>
              <div class="supplier-card-bar-wrap"><div class="supplier-card-bar" style="width:${score}%;background:${barColor};"></div></div>
              <div class="supplier-card-score" style="color:${barColor};">Health: ${score}/100</div>
              <div class="supplier-card-meta">Delivery: ${s.delivery_reliability}% · Financial: ${s.financial_stability}</div>
              <div class="supplier-card-products">Products: ${(s.products ?? []).slice(0, 3).join(", ")}</div>
              ${risksHtml ? `<div class="supplier-card-risks">${risksHtml}</div>` : ""}
            </div>
          `;
            })
            .join("");

    this.setContent(`
      ${STYLES}
      <div class="alerts-wrap">
        ${this.renderTabBar()}
        <div class="alerts-list">${suppliersHtml}</div>
      </div>
    `);
  }

  private renderTabBar(): string {
    return `
      <div class="tab-bar">
        <button class="tab-btn active" data-tab="alerts">Alerts</button>
      </div>
    `;
  }

  private bindTabEvents(): void {
    this.content.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tab = (btn as HTMLElement).dataset.tab as "alerts" | "suppliers";
        if (tab === this.activeTab) return;
        this.activeTab = tab;
        if (tab === "suppliers" && this.suppliers.length === 0) {
          void this.fetchSupplierHealth();
        } else {
          this.render();
        }
      });
    });
  }

  private bindAlertActions(): void {
    this.content
      .querySelector("#alertsClear")
      ?.addEventListener("click", () => {
        this.alerts = [];
        this.saveAlerts();
        this.render();
      });

    this.content
      .querySelector("#alertsMarkRead")
      ?.addEventListener("click", () => {
        this.alerts.forEach((a) => {
          a.read = true;
        });
        this.saveAlerts();
        this.render();
      });

    this.content.querySelectorAll(".alert-item.unread").forEach((el) => {
      el.addEventListener("click", () => {
        const id = (el as HTMLElement).dataset.alertId;
        const alert = this.alerts.find((a) => a.id === id);
        if (alert) {
          alert.read = true;
          this.saveAlerts();
          this.render();
        }
      });
    });
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  public override destroy(): void {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
      this.refreshTimer = null;
    }

    super.destroy();
  }
}
