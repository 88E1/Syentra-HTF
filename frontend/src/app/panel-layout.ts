import type { AppContext, AppModule } from "@/app/app-context";
import type { ManufacturerProfile } from "@/types";
import { MapContainer } from "@/components";
import { saveToStorage } from "@/utils";
import { STORAGE_KEYS } from "@/config";
import { getCurrentTheme } from "@/utils";

export interface PanelLayoutCallbacks {
  openCountryStory: (code: string, name: string) => void;
  loadAllData: () => Promise<void>;
  updateMonitorResults: () => void;
  loadSecurityAdvisories?: () => Promise<void>;
}

export class PanelLayoutManager implements AppModule {
  private ctx: AppContext;
  public callbacks: PanelLayoutCallbacks;

  constructor(ctx: AppContext, callbacks: PanelLayoutCallbacks) {
    this.ctx = ctx;
    this.callbacks = callbacks;
  }

  init(): void {
    this.renderLayout();
  }

  destroy(): void {}

  renderLayout(): void {
    this.ctx.container.innerHTML = `
      <div class="header">
        <div class="header-left">
          <span class="logo">SYNETRA</span>
        </div>
        <div class="header-right">
          <button class="theme-toggle-btn" id="headerThemeToggle" title="Toggle Theme">
            ${
              getCurrentTheme() === "dark"
                ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>'
                : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>'
            }
          </button>
          <button class="header-action-btn" id="editProfileBtn" title="Edit Manufacturer Profile">Profile</button>
          <span id="unifiedSettingsMount"></span>
        </div>
      </div>
      <div class="main-content" style="display:grid;grid-template-columns:1fr 340px;grid-template-rows:1fr;gap:0;overflow:hidden;">
        <div style="display:flex;flex-direction:column;min-height:0;overflow:hidden;">
          <div class="map-section" id="mapSection" style="flex:1;min-height:0;">
            <span class="header-clock" id="headerClock" style="display:none"></span>
            <div class="map-container" id="mapContainer"></div>
          </div>
          <div id="chatResizeHandle" style="height:4px;cursor:ns-resize;background:transparent;flex-shrink:0;position:relative;z-index:10;">
            <div style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:32px;height:2px;border-radius:1px;background:rgba(255,255,255,0.08);"></div>
          </div>
          <div id="chatPanel" style="height:280px;flex-shrink:0;overflow:hidden;"></div>
        </div>
        <div id="alertsPanel" style="min-height:0;overflow:hidden;border-left:1px solid var(--border, #222);"></div>
      </div>
    `;

    this.createPanels();

    document.getElementById("editProfileBtn")?.addEventListener("click", () => {
      document.dispatchEvent(new CustomEvent("open-onboarding"));
    });

    document
      .getElementById("responsibleAiBtn")
      ?.addEventListener("click", () => {
        this.showResponsibleAiModal();
      });

    this.setupChatResize();
  }

  private setupChatResize(): void {
    const handle = document.getElementById("chatResizeHandle");
    const chatPanel = document.getElementById("chatPanel");
    if (!handle || !chatPanel) return;

    let startY = 0;
    let startH = 0;
    let dragging = false;

    const onMouseMove = (e: MouseEvent) => {
      if (!dragging) return;
      const delta = startY - e.clientY;
      const newH = Math.max(120, Math.min(startH + delta, window.innerHeight - 200));
      chatPanel.style.height = `${newH}px`;
    };

    const onMouseUp = () => {
      dragging = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      handle.querySelector("div")?.setAttribute("style",
        handle.querySelector("div")?.getAttribute("style")?.replace("rgba(58,123,213,0.5)", "rgba(255,255,255,0.08)") ?? "");
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", onMouseUp);
    };

    handle.addEventListener("mousedown", (e) => {
      e.preventDefault();
      dragging = true;
      startY = e.clientY;
      startH = chatPanel.offsetHeight;
      document.body.style.cursor = "ns-resize";
      document.body.style.userSelect = "none";
      handle.querySelector("div")?.setAttribute("style",
        handle.querySelector("div")?.getAttribute("style")?.replace("rgba(255,255,255,0.08)", "rgba(58,123,213,0.5)") ?? "");
      document.addEventListener("mousemove", onMouseMove);
      document.addEventListener("mouseup", onMouseUp);
    });

    handle.addEventListener("mouseenter", () => {
      if (!dragging) {
        const bar = handle.querySelector("div") as HTMLElement | null;
        if (bar) bar.style.background = "rgba(58,123,213,0.4)";
      }
    });
    handle.addEventListener("mouseleave", () => {
      if (!dragging) {
        const bar = handle.querySelector("div") as HTMLElement | null;
        if (bar) bar.style.background = "rgba(255,255,255,0.15)";
      }
    });
  }

  renderCriticalBanner(): void {}

  applyPanelSettings(): void {
    Object.entries(this.ctx.panelSettings).forEach(([key, config]) => {
      if (key === "map") {
        const mapSection = document.getElementById("mapSection");
        if (mapSection) mapSection.classList.toggle("hidden", !config.enabled);
        return;
      }
      const panel = this.ctx.panels[key];
      panel?.toggle(config.enabled);
    });
  }

  private createPanels(): void {
    const mapContainer = document.getElementById("mapContainer") as HTMLElement;
    this.ctx.map = new MapContainer(mapContainer, {
      zoom: this.ctx.isMobile ? 2.5 : 1.0,
      pan: { x: 0, y: 0 },
      view: this.ctx.isMobile ? this.ctx.resolvedLocation : "global",
      layers: this.ctx.mapLayers,
      timeRange: "7d",
    });

    this.ctx.map.initEscalationGetters();
    this.ctx.currentTimeRange = this.ctx.map.getTimeRange();

    this.loadSupplyChainProfile();

    this.loadPanels();
    this.applyPanelSettings();
    this.applyInitialUrlState();
  }

  private async loadPanels(): Promise<void> {
    try {
      const [{ AgentChatPanel }, { AlertsPanel }] = await Promise.all([
        import("@/components/AgentChatPanel"),
        import("@/components/AlertsPanel"),
      ]);

      const chatContainer = document.getElementById("chatPanel")!;
      const chatPanel = new AgentChatPanel();
      this.ctx.panels["agent-chat"] = chatPanel;
      const chatEl = chatPanel.getElement();
      chatEl.dataset.panel = "agent-chat";
      chatEl.style.height = "100%";
      chatContainer.appendChild(chatEl);

      const alertsContainer = document.getElementById("alertsPanel")!;
      const alertsPanel = new AlertsPanel();
      this.ctx.panels["agent-alerts"] = alertsPanel;
      const alertsEl = alertsPanel.getElement();
      alertsEl.dataset.panel = "agent-alerts";
      alertsEl.style.height = "100%";
      alertsContainer.appendChild(alertsEl);
    } catch {
      /* panels not available */
    }
  }

  private applyInitialUrlState(): void {
    if (!this.ctx.initialUrlState || !this.ctx.map) return;
    const { view, zoom, lat, lon, timeRange, layers } =
      this.ctx.initialUrlState;
    if (view) this.ctx.map.setView(view);
    if (timeRange) this.ctx.map.setTimeRange(timeRange);
    if (layers) {
      this.ctx.mapLayers = layers;
      saveToStorage(STORAGE_KEYS.mapLayers, this.ctx.mapLayers);
      this.ctx.map.setLayers(layers);
    }
    if (lat !== undefined && lon !== undefined) {
      const effectiveZoom = zoom ?? this.ctx.map.getState().zoom;
      if (effectiveZoom > 2) this.ctx.map.setCenter(lat, lon, zoom);
    } else if (!view && zoom !== undefined) {
      this.ctx.map.setZoom(zoom);
    }
    // region selector removed
  }

  private loadSupplyChainProfile(): void {
    const pushProfile = () => {
      try {
        const raw = localStorage.getItem("manufacturer-profile");
        const profile: ManufacturerProfile | null = raw
          ? JSON.parse(raw)
          : null;
        this.ctx.map?.setSupplyChainProfile(profile);
      } catch {
        /* invalid profile data */
      }
    };
    pushProfile();
    document.addEventListener("profile-updated", () => pushProfile());

    document.addEventListener("sc-alerts-updated", ((e: CustomEvent) => {
      this.updateAffectedRoutes(e.detail ?? []);
    }) as EventListener);
  }

  private updateAffectedRoutes(
    alerts: Array<{ title: string; countries?: string[]; severity?: string }>,
  ): void {
    try {
      const raw = localStorage.getItem("manufacturer-profile");
      if (!raw) return;
      const profile: ManufacturerProfile = JSON.parse(raw);
      const profileCodes = new Set(
        [
          profile.operatingCountry,
          ...profile.sourceCountries,
          ...profile.destinationCountries,
        ].filter(Boolean),
      );

      const affected = new Map<string, string[]>();
      const criticalOnly = alerts.filter(
        (a) => a.severity === "critical" || a.severity === "high",
      );
      for (const alert of criticalOnly) {
        for (const code of alert.countries ?? []) {
          if (!profileCodes.has(code)) continue;
          const existing = affected.get(code) ?? [];
          existing.push(alert.title);
          affected.set(code, existing);
        }
      }
      this.ctx.map?.setSupplyChainAffected(affected);
    } catch {
      /* ignore */
    }
  }

  private showResponsibleAiModal(): void {
    const existing = document.getElementById("responsibleAiOverlay");
    if (existing) {
      existing.remove();
      return;
    }
    const overlay = document.createElement("div");
    overlay.id = "responsibleAiOverlay";
    overlay.innerHTML = `
      <div style="position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,0.8);display:flex;align-items:center;justify-content:center;font-family:'JetBrains Mono','Fira Code',monospace;">
        <div style="background:#111;border:1px solid #333;border-radius:12px;max-width:560px;width:95%;max-height:80vh;overflow-y:auto;padding:28px;color:#e0e0e0;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
            <h2 style="margin:0;font-size:16px;color:#fff;">Responsible AI Framework</h2>
            <button id="closeRaiModal" style="background:none;border:1px solid #333;border-radius:6px;color:#888;font-size:18px;width:28px;height:28px;cursor:pointer;display:flex;align-items:center;justify-content:center;">&times;</button>
          </div>
          <div style="font-size:12px;line-height:1.7;color:#bbb;">
            <div style="margin-bottom:16px;">
              <div style="font-weight:700;color:#88bbff;margin-bottom:4px;">Human-in-the-Loop</div>
              All operational actions (supplier emails, PO adjustments, escalations) require explicit human approval before execution. The agent drafts — humans decide.
            </div>
            <div style="margin-bottom:16px;">
              <div style="font-weight:700;color:#88ffaa;margin-bottom:4px;">Guardrails &amp; Thresholds</div>
              • Risk scores above 80 trigger automatic executive escalation<br>
              • Revenue-at-risk estimates include confidence ranges<br>
              • Actions marked with urgency levels for prioritized review<br>
              • Multi-source news validation reduces false positives
            </div>
            <div style="margin-bottom:16px;">
              <div style="font-weight:700;color:#ffaa44;margin-bottom:4px;">Transparency</div>
              • Every agent response includes a "Show reasoning" trace<br>
              • Sub-agent calls and tool invocations are fully logged<br>
              • Risk scores show calculation methodology<br>
              • Simulation results display all input assumptions
            </div>
            <div style="margin-bottom:16px;">
              <div style="font-weight:700;color:#ff8888;margin-bottom:4px;">Known Limitations</div>
              • Prototype uses mock data for ERP, inventory, and supplier profiles<br>
              • AI-generated analysis may contain inaccuracies — always verify<br>
              • News classification uses keyword heuristics when Gemini quota is exhausted<br>
              • No real email sending or ERP integration — actions are drafted for review only
            </div>
            <div>
              <div style="font-weight:700;color:#cc88ff;margin-bottom:4px;">Bias Mitigation</div>
              • Multi-source RSS feeds across 10+ news outlets reduce source bias<br>
              • Severity classification cross-validated between Gemini and keyword systems<br>
              • Supplier recommendations consider geographic diversification<br>
              • All recommendations are advisory — human judgment remains paramount
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    document
      .getElementById("closeRaiModal")
      ?.addEventListener("click", () => overlay.remove());
    overlay.querySelector("div")?.addEventListener("click", (e) => {
      if (e.target === overlay.querySelector("div")) overlay.remove();
    });
  }

  savePanelOrder(): void {}

  getLocalizedPanelName(_panelKey: string, fallback: string): string {
    return fallback;
  }

  getAllSourceNames(): string[] {
    return [];
  }
}
