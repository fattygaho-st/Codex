(function () {
  const STYLE_ID = "aurora-overlay-style";
  const OVERLAY_SELECTOR = ".aurora-overlay";
  const PANEL_ID = "aurora-control-panel";
  const STORAGE_KEY = "aurora-overlay-controls-v1";
  const DEFAULT_SETTINGS = {
    top: 0,
    height: 42,
    rotate: -12
  };

  function injectAuroraStyle() {
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      .aurora-overlay {
        --aurora-top: 0%;
        --aurora-height: 42%;
        --aurora-rotate: -12deg;
        position: absolute;
        top: var(--aurora-top);
        left: -22%;
        right: -22%;
        height: var(--aurora-height);
        z-index: 4;
        overflow: hidden;
        filter: blur(6px) saturate(0.94) contrast(1.22);
        opacity: 0.6;
        mix-blend-mode: screen;
        pointer-events: none;
        transform: rotate(var(--aurora-rotate));
        transform-origin: 20% 0%;
        mask-image:
          radial-gradient(150% 128% at 50% 12%, rgba(0, 0, 0, 0.96) 0%, rgba(0, 0, 0, 0.9) 30%, rgba(0, 0, 0, 0.62) 56%, rgba(0, 0, 0, 0.28) 74%, rgba(0, 0, 0, 0.12) 84%, rgba(0, 0, 0, 0.04) 92%, rgba(0, 0, 0, 0) 100%),
          linear-gradient(180deg, rgba(0, 0, 0, 1) 0%, rgba(0, 0, 0, 1) 52%, rgba(0, 0, 0, 0.72) 66%, rgba(0, 0, 0, 0.34) 80%, rgba(0, 0, 0, 0.12) 90%, rgba(0, 0, 0, 0) 100%);
        -webkit-mask-image:
          radial-gradient(150% 128% at 50% 12%, rgba(0, 0, 0, 0.96) 0%, rgba(0, 0, 0, 0.9) 30%, rgba(0, 0, 0, 0.62) 56%, rgba(0, 0, 0, 0.28) 74%, rgba(0, 0, 0, 0.12) 84%, rgba(0, 0, 0, 0.04) 92%, rgba(0, 0, 0, 0) 100%),
          linear-gradient(180deg, rgba(0, 0, 0, 1) 0%, rgba(0, 0, 0, 1) 52%, rgba(0, 0, 0, 0.72) 66%, rgba(0, 0, 0, 0.34) 80%, rgba(0, 0, 0, 0.12) 90%, rgba(0, 0, 0, 0) 100%);
      }

      .aurora-overlay::before {
        content: "";
        position: absolute;
        inset: 0;
        background:
          linear-gradient(180deg, rgba(20, 98, 136, 0.34) 0%, rgba(32, 142, 178, 0.36) 10%, rgba(44, 182, 200, 0.34) 20%, rgba(28, 152, 170, 0.26) 30%, rgba(18, 104, 122, 0.14) 42%, rgba(0, 0, 0, 0) 58%),
          linear-gradient(166deg, rgba(72, 226, 210, 0.34) 2%, rgba(44, 184, 188, 0.3) 14%, rgba(22, 128, 146, 0.2) 26%, rgba(10, 70, 86, 0.08) 38%, rgba(0, 0, 0, 0) 52%);
        mix-blend-mode: screen;
        opacity: 1;
      }

      .aurora-overlay::after {
        content: "";
        position: absolute;
        left: -6%;
        right: -6%;
        bottom: -24%;
        height: 54%;
        background:
          radial-gradient(124% 96% at 50% 0%, rgba(130, 234, 220, 0.12) 0%, rgba(44, 160, 156, 0.06) 20%, rgba(5, 8, 16, 0.14) 38%, rgba(0, 0, 0, 0) 82%),
          linear-gradient(180deg, rgba(20, 120, 122, 0.06) 0%, rgba(6, 12, 24, 0.12) 26%, rgba(4, 8, 16, 0.08) 52%, rgba(0, 0, 0, 0) 100%);
        filter: blur(22px);
        opacity: 0.46;
        mix-blend-mode: screen;
        pointer-events: none;
      }

      .aurora-gif {
        position: absolute;
        inset: -12% -12% -26% -12%;
        width: calc(100% + 24%);
        height: calc(100% + 38%);
        object-fit: cover;
        object-position: center 8%;
        opacity: 0.8;
        filter: hue-rotate(92deg) saturate(1.08) brightness(0.68) contrast(1.34) blur(1px);
        transform: translate3d(0, 0, 0) scale(1.1);
        animation: auroraVideoDrift 7.5s ease-in-out infinite;
        -webkit-mask-image: linear-gradient(180deg, rgba(0, 0, 0, 1) 0%, rgba(0, 0, 0, 1) 40%, rgba(0, 0, 0, 0.78) 54%, rgba(0, 0, 0, 0.4) 70%, rgba(0, 0, 0, 0.14) 84%, rgba(0, 0, 0, 0) 100%);
        mask-image: linear-gradient(180deg, rgba(0, 0, 0, 1) 0%, rgba(0, 0, 0, 1) 40%, rgba(0, 0, 0, 0.78) 54%, rgba(0, 0, 0, 0.4) 70%, rgba(0, 0, 0, 0.14) 84%, rgba(0, 0, 0, 0) 100%);
      }

      .aurora-plate {
        position: absolute;
        left: -8%;
        top: -2%;
        width: 78%;
        max-width: none;
        opacity: 0.72;
        filter: hue-rotate(0deg) saturate(1.04) brightness(0.84) contrast(1.1) blur(6px);
        mix-blend-mode: screen;
        transform: rotate(-10deg) scale(1.08);
        transform-origin: 18% 10%;
        pointer-events: none;
        -webkit-mask-image: linear-gradient(180deg, rgba(0, 0, 0, 0.96) 0%, rgba(0, 0, 0, 0.92) 34%, rgba(0, 0, 0, 0.7) 56%, rgba(0, 0, 0, 0.28) 78%, rgba(0, 0, 0, 0) 100%);
        mask-image: linear-gradient(180deg, rgba(0, 0, 0, 0.96) 0%, rgba(0, 0, 0, 0.92) 34%, rgba(0, 0, 0, 0.7) 56%, rgba(0, 0, 0, 0.28) 78%, rgba(0, 0, 0, 0) 100%);
      }

      .aurora-control-panel {
        position: fixed;
        right: 16px;
        top: 16px;
        z-index: 90;
        width: min(240px, calc(100vw - 24px));
        border-radius: 16px;
        padding: 12px;
        background: rgba(6, 12, 24, 0.82);
        border: 1px solid rgba(120, 164, 188, 0.26);
        box-shadow: 0 18px 40px rgba(0, 0, 0, 0.36);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        color: rgba(244, 249, 255, 0.96);
        font-family: "PingFang SC", "SF Pro Text", -apple-system, BlinkMacSystemFont, sans-serif;
      }

      .aurora-control-panel.collapsed .aurora-control-body {
        display: none;
      }

      .aurora-control-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }

      .aurora-control-title {
        font-size: 14px;
        font-weight: 600;
        letter-spacing: 0.02em;
      }

      .aurora-control-actions {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .aurora-control-toggle,
      .aurora-control-reset {
        border: 0;
        padding: 0;
        margin: 0;
        background: transparent;
        color: rgba(214, 230, 246, 0.86);
        font-size: 12px;
        line-height: 1;
        cursor: pointer;
      }

      .aurora-control-reset {
        padding: 6px 8px;
        border-radius: 999px;
        background: rgba(144, 198, 222, 0.12);
      }

      .aurora-control-body {
        margin-top: 12px;
        display: grid;
        gap: 12px;
      }

      .aurora-control-row {
        display: grid;
        gap: 6px;
      }

      .aurora-control-meta {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }

      .aurora-control-label {
        font-size: 12px;
        color: rgba(211, 226, 240, 0.78);
      }

      .aurora-control-value {
        font-size: 12px;
        color: rgba(255, 255, 255, 0.98);
        font-variant-numeric: tabular-nums;
      }

      .aurora-control-input {
        width: 100%;
        accent-color: #69d3df;
        cursor: pointer;
      }

      @media (max-width: 768px) {
        .aurora-control-panel {
          right: 10px;
          top: 10px;
          padding: 10px;
        }
      }

      @keyframes auroraVideoDrift {
        0%, 100% {
          transform: translate3d(0, 0, 0) scale(1.1);
        }
        50% {
          transform: translate3d(-1.5%, 2%, 0) scale(1.14);
        }
      }
    `;

    document.head.appendChild(style);
  }

  function readSavedSettings() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS };
      const parsed = JSON.parse(raw);
      return {
        top: Number.isFinite(parsed.top) ? parsed.top : DEFAULT_SETTINGS.top,
        height: Number.isFinite(parsed.height) ? parsed.height : DEFAULT_SETTINGS.height,
        rotate: Number.isFinite(parsed.rotate) ? parsed.rotate : DEFAULT_SETTINGS.rotate
      };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings(settings) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {}
  }

  function applySettings(overlay, settings) {
    overlay.style.setProperty("--aurora-top", `${settings.top}%`);
    overlay.style.setProperty("--aurora-height", `${settings.height}%`);
    overlay.style.setProperty("--aurora-rotate", `${settings.rotate}deg`);
  }

  function injectAuroraOverlay(settings) {
    const screen = document.querySelector(".screen");
    const spaceBg = screen?.querySelector(".space-bg");
    if (!screen) return null;

    let overlay = screen.querySelector(OVERLAY_SELECTOR);
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.className = "aurora-overlay";
      overlay.innerHTML = `
        <img class="aurora-plate" src="./aurora-band-source.png" alt="" aria-hidden="true" />
        <img class="aurora-gif" src="./aurora-reference.webp" alt="" aria-hidden="true" />
      `;

      if (spaceBg?.nextSibling) {
        screen.insertBefore(overlay, spaceBg.nextSibling);
      } else {
        screen.appendChild(overlay);
      }
    }

    applySettings(overlay, settings);
    return overlay;
  }

  function createRangeControl(config, settings, onChange) {
    const row = document.createElement("div");
    row.className = "aurora-control-row";

    const meta = document.createElement("div");
    meta.className = "aurora-control-meta";

    const label = document.createElement("span");
    label.className = "aurora-control-label";
    label.textContent = config.label;

    const value = document.createElement("span");
    value.className = "aurora-control-value";

    const input = document.createElement("input");
    input.className = "aurora-control-input";
    input.type = "range";
    input.min = String(config.min);
    input.max = String(config.max);
    input.step = String(config.step);
    input.value = String(settings[config.key]);

    const updateValue = () => {
      const current = Number(input.value);
      value.textContent = `${current}${config.unit}`;
    };

    updateValue();
    input.addEventListener("input", () => {
      settings[config.key] = Number(input.value);
      updateValue();
      onChange();
    });

    meta.append(label, value);
    row.append(meta, input);
    return row;
  }

  function injectControlPanel(overlay, settings) {
    let panel = document.getElementById(PANEL_ID);
    if (panel) return panel;

    panel = document.createElement("aside");
    panel.id = PANEL_ID;
    panel.className = "aurora-control-panel";
    panel.innerHTML = `
      <div class="aurora-control-header">
        <div class="aurora-control-title">极光调节</div>
        <div class="aurora-control-actions">
          <button class="aurora-control-reset" type="button">重置</button>
          <button class="aurora-control-toggle" type="button">收起</button>
        </div>
      </div>
      <div class="aurora-control-body"></div>
    `;

    const body = panel.querySelector(".aurora-control-body");
    const toggleButton = panel.querySelector(".aurora-control-toggle");
    const resetButton = panel.querySelector(".aurora-control-reset");

    const sync = () => {
      applySettings(overlay, settings);
      saveSettings(settings);
    };

    const controls = [
      { key: "top", label: "位置", min: -12, max: 18, step: 0.5, unit: "%" },
      { key: "height", label: "高度", min: 24, max: 60, step: 0.5, unit: "%" },
      { key: "rotate", label: "倾斜", min: -30, max: 20, step: 1, unit: "deg" }
    ];

    controls.forEach((config) => {
      body.appendChild(createRangeControl(config, settings, sync));
    });

    toggleButton.addEventListener("click", () => {
      panel.classList.toggle("collapsed");
      toggleButton.textContent = panel.classList.contains("collapsed") ? "展开" : "收起";
    });

    resetButton.addEventListener("click", () => {
      settings.top = DEFAULT_SETTINGS.top;
      settings.height = DEFAULT_SETTINGS.height;
      settings.rotate = DEFAULT_SETTINGS.rotate;
      panel.remove();
      injectControlPanel(overlay, settings);
      sync();
    });

    document.body.appendChild(panel);
    return panel;
  }

  function initAuroraOverlay() {
    injectAuroraStyle();
    const settings = readSavedSettings();
    const overlay = injectAuroraOverlay(settings);
    if (!overlay) return;
    injectControlPanel(overlay, settings);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAuroraOverlay, { once: true });
  } else {
    initAuroraOverlay();
  }
})();
