(function () {
  const PANEL_ID = "planet-color-control-panel";
  const STORAGE_KEY = "planet-color-control-panel-v1";

  function readStorage() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function writeStorage(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }

  function injectStyles() {
    if (document.getElementById(`${PANEL_ID}-style`)) return;

    const style = document.createElement("style");
    style.id = `${PANEL_ID}-style`;
    style.textContent = `
      .planet-color-control-root {
        position: fixed;
        inset: 0;
        z-index: 91;
        pointer-events: none;
      }

      .planet-color-control-hub {
        position: fixed;
        top: 220px;
        width: min(264px, calc(100vw - 24px));
        display: grid;
        gap: 10px;
        pointer-events: none;
      }

      .planet-color-control-hub[data-side="right"] {
        right: 16px;
      }

      .planet-color-control-hub[data-side="left"] {
        left: 16px;
      }

      .planet-color-control-panel {
        max-height: min(32vh, 320px);
        overflow: auto;
        border-radius: 16px;
        padding: 12px;
        background: rgba(6, 12, 24, 0.86);
        border: 1px solid rgba(120, 164, 188, 0.26);
        box-shadow: 0 18px 40px rgba(0, 0, 0, 0.36);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        color: rgba(244, 249, 255, 0.96);
        font-family: "PingFang SC", "SF Pro Text", -apple-system, BlinkMacSystemFont, sans-serif;
        pointer-events: auto;
      }

      .planet-color-control-panel[data-kind="color"] {
        max-height: min(38vh, 380px);
      }

      .planet-color-control-panel.collapsed .planet-color-control-body {
        display: none;
      }

      .planet-color-control-header,
      .planet-color-control-actions,
      .planet-color-control-line {
        display: flex;
        align-items: center;
      }

      .planet-color-control-header,
      .planet-color-control-line {
        justify-content: space-between;
        gap: 10px;
      }

      .planet-color-control-title {
        font-size: 14px;
        font-weight: 600;
        letter-spacing: 0.02em;
      }

      .planet-color-control-actions {
        gap: 8px;
      }

      .planet-color-control-btn {
        border: 0;
        padding: 6px 8px;
        border-radius: 999px;
        background: rgba(144, 198, 222, 0.12);
        color: rgba(214, 230, 246, 0.86);
        font-size: 12px;
        line-height: 1;
        cursor: pointer;
      }

      .planet-color-control-body {
        margin-top: 12px;
        display: grid;
        gap: 14px;
      }

      .planet-color-control-note {
        font-size: 11px;
        line-height: 1.5;
        color: rgba(196, 214, 230, 0.72);
      }

      .planet-color-control-section {
        display: grid;
        gap: 8px;
      }

      .planet-color-control-section-title {
        font-size: 12px;
        color: rgba(211, 226, 240, 0.68);
        letter-spacing: 0.04em;
      }

      .planet-color-control-list {
        display: grid;
        gap: 8px;
      }

      .planet-color-control-name {
        flex: 1;
        min-width: 0;
        font-size: 12px;
        color: rgba(255, 255, 255, 0.92);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .planet-color-control-hex {
        width: 70px;
        border: 0;
        background: transparent;
        color: rgba(214, 230, 246, 0.82);
        font-size: 11px;
        text-align: right;
      }

      .planet-color-control-picker {
        width: 34px;
        height: 24px;
        border: 0;
        background: transparent;
        padding: 0;
        cursor: pointer;
      }

      .planet-color-control-range {
        width: 100%;
        accent-color: #69d3df;
        cursor: pointer;
      }

      .planet-color-control-slider-meta {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }

      .planet-color-control-slider-name {
        font-size: 12px;
        color: rgba(255, 255, 255, 0.92);
      }

      .planet-color-control-slider-value {
        font-size: 11px;
        color: rgba(214, 230, 246, 0.82);
        font-variant-numeric: tabular-nums;
      }

      @media (max-width: 768px) {
        .planet-color-control-hub[data-side="right"] {
          right: 10px;
          top: 164px;
          width: min(224px, calc(100vw - 20px));
        }

        .planet-color-control-hub[data-side="left"] {
          left: 10px;
          top: 164px;
          width: min(224px, calc(100vw - 20px));
        }

        .planet-color-control-panel {
          max-height: min(27vh, 260px);
        }

        .planet-color-control-panel[data-kind="color"] {
          max-height: min(32vh, 310px);
        }
      }
    `;
    document.head.appendChild(style);
  }

  function createColorRow(item, setter) {
    const row = document.createElement("div");
    row.className = "planet-color-control-line";

    const name = document.createElement("div");
    name.className = "planet-color-control-name";
    name.textContent = item.name;

    const hex = document.createElement("input");
    hex.className = "planet-color-control-hex";
    hex.type = "text";
    hex.value = item.color;

    const picker = document.createElement("input");
    picker.className = "planet-color-control-picker";
    picker.type = "color";
    picker.value = item.color;

    const targetKey = item.index ?? item.key;

    const commit = (value) => {
      const normalized = value.trim().toLowerCase();
      if (!/^#[0-9a-f]{6}$/.test(normalized)) {
        hex.value = picker.value;
        return;
      }
      picker.value = normalized;
      hex.value = normalized;
      setter(targetKey, normalized);
    };

    picker.addEventListener("input", () => {
      hex.value = picker.value;
      setter(targetKey, picker.value);
    });

    hex.addEventListener("change", () => commit(hex.value));
    hex.addEventListener("blur", () => commit(hex.value));

    row.append(name, hex, picker);
    return row;
  }

  function createRangeRow(item, setter, formatter, onCommit) {
    const row = document.createElement("div");
    row.className = "planet-color-control-section";

    const meta = document.createElement("div");
    meta.className = "planet-color-control-slider-meta";

    const name = document.createElement("div");
    name.className = "planet-color-control-slider-name";
    name.textContent = item.name;

    const value = document.createElement("div");
    value.className = "planet-color-control-slider-value";

    const input = document.createElement("input");
    input.className = "planet-color-control-range";
    input.type = "range";
    input.min = String(item.min);
    input.max = String(item.max);
    input.step = String(item.step);
    input.value = String(item.value);

    const updateLabel = () => {
      value.textContent = formatter(Number(input.value), item);
    };

    updateLabel();
    input.addEventListener("input", () => {
      updateLabel();
      setter(item.key, Number(input.value));
    });
    input.addEventListener("change", () => {
      onCommit?.(item, Number(input.value));
    });

    meta.append(name, value);
    row.append(meta, input);
    return row;
  }

  function createPanelCard(title, sections, api, options = {}) {
    const panel = document.createElement("aside");
    panel.className = "planet-color-control-panel";
    panel.dataset.kind = options.kind || "generic";

    panel.innerHTML = `
      <div class="planet-color-control-header">
        <div class="planet-color-control-title">${title}</div>
        <div class="planet-color-control-actions">
          ${options.showPreview ? '<button class="planet-color-control-btn" data-action="preview" type="button">点亮参考</button>' : ""}
          ${options.showReset ? '<button class="planet-color-control-btn" data-action="reset" type="button">重置</button>' : ""}
          <button class="planet-color-control-btn" data-action="toggle" type="button">收起</button>
        </div>
      </div>
      <div class="planet-color-control-body"></div>
    `;

    const body = panel.querySelector(".planet-color-control-body");

    if (options.note) {
      const note = document.createElement("div");
      note.className = "planet-color-control-note";
      note.textContent = options.note;
      body.appendChild(note);
    }

    sections.forEach((section) => {
      if (!section.items?.length) return;
      const wrapper = document.createElement("section");
      wrapper.className = "planet-color-control-section";

      const titleEl = document.createElement("div");
      titleEl.className = "planet-color-control-section-title";
      titleEl.textContent = section.title;

      const list = document.createElement("div");
      list.className = "planet-color-control-list";
      section.items.forEach((item) => {
        list.appendChild(
          section.type === "range"
            ? createRangeRow(item, section.setter, section.formatter, () => {
                if (item.rebuildPanel) buildPanel(api);
              })
            : createColorRow(item, section.setter)
        );
      });

      wrapper.append(titleEl, list);
      body.appendChild(wrapper);
    });

    if (options.showReset) {
      panel.querySelector('[data-action="reset"]').addEventListener("click", () => {
        api.reset();
        writeStorage(null);
        buildPanel(api);
      });
    }

    if (options.showPreview) {
      panel.querySelector('[data-action="preview"]').addEventListener("click", () => {
        api.previewAwakenedPlanet?.();
      });
    }

    const toggleButton = panel.querySelector('[data-action="toggle"]');
    toggleButton.addEventListener("click", () => {
      panel.classList.toggle("collapsed");
      toggleButton.textContent = panel.classList.contains("collapsed") ? "展开" : "收起";
    });

    return panel;
  }

  function buildPanel(api) {
    injectStyles();

    const existing = document.getElementById(PANEL_ID);
    if (existing) existing.remove();

    const root = document.createElement("div");
    root.id = PANEL_ID;
    root.className = "planet-color-control-root";

    const leftHub = document.createElement("div");
    leftHub.className = "planet-color-control-hub";
    leftHub.dataset.side = "left";

    const rightHub = document.createElement("div");
    rightHub.className = "planet-color-control-hub";
    rightHub.dataset.side = "right";

    const state = api.getState();

    const rangeFormatter = (value) => Number.isInteger(value) ? `${value}` : value.toFixed(2);

    const colorSections = [
      {
        title: "贴图实验",
        items: state.texture || [],
        type: "range",
        formatter: (value, item) => item?.key === "enabled" ? (value >= 0.5 ? "开" : "关") : rangeFormatter(value),
        setter: (key, value) => api.setTextureValue?.(key, value)
      },
      {
        title: "点亮后主色·彩色星球",
        items: state.accent,
        type: "color",
        setter: (index, value) => api.setAccentColor(index, value)
      },
      {
        title: "点亮后主色·梦幻星球",
        items: state.dream,
        type: "color",
        setter: (index, value) => api.setDreamColor(index, value)
      },
      {
        title: "主色明度",
        items: state.tones,
        type: "range",
        formatter: (value) => value.toFixed(2),
        setter: (key, value) => api.setToneValue(key, value)
      },
      {
        title: "图像编辑",
        items: state.image || [],
        type: "range",
        formatter: rangeFormatter,
        setter: (key, value) => api.setImageValue(key, value)
      },
      {
        title: "基础轨道",
        items: state.effects.filter((item) => item.stage === "base"),
        type: "color",
        setter: (key, value) => api.setEffectColor(key, value)
      },
      {
        title: "点亮后细节色",
        items: state.effects.filter((item) => item.stage === "awakened"),
        type: "color",
        setter: (key, value) => api.setEffectColor(key, value)
      }
    ];

    const bandedSections = [
      {
        title: "banded 结构",
        items: state.structures.filter((item) => item.group === "banded"),
        type: "range",
        formatter: rangeFormatter,
        setter: (key, value) => api.setStructureValue(key, value)
      }
    ];

    const fancySections = [
      {
        title: "banded-fancy 结构",
        items: state.structures.filter((item) => item.group === "fancy"),
        type: "range",
        formatter: rangeFormatter,
        setter: (key, value) => api.setStructureValue(key, value)
      }
    ];

    const particleSections = [
      {
        title: "通用外轨线",
        items: state.orbit || [],
        type: "range",
        formatter: rangeFormatter,
        setter: (key, value) => api.setOrbitValue(key, value)
      },
      {
        title: "爆发态",
        items: state.burst || [],
        type: "range",
        formatter: rangeFormatter,
        setter: (key, value) => api.setBurstValue(key, value)
      },
      {
        title: "星球外辉光",
        items: state.glow || [],
        type: "range",
        formatter: rangeFormatter,
        setter: (key, value) => api.setGlowValue(key, value)
      },
      {
        title: "宇宙排布",
        items: state.scene || [],
        type: "range",
        formatter: rangeFormatter,
        setter: (key, value) => api.setSceneValue(key, value)
      },
      {
        title: "相机",
        items: state.camera || [],
        type: "range",
        formatter: rangeFormatter,
        setter: (key, value) => api.setCameraValue(key, value)
      }
    ];

    rightHub.appendChild(createPanelCard("配色", colorSections, api, {
      kind: "color",
      showPreview: true,
      showReset: true,
      note: "除了“基础轨道”外，大部分颜色都对应点亮后的星球效果。点“点亮参考”可以直接看点亮态。"
    }));
    rightHub.appendChild(createPanelCard("粒子", particleSections, api, { kind: "particle" }));
    leftHub.appendChild(createPanelCard("banded", bandedSections, api, { kind: "banded" }));
    leftHub.appendChild(createPanelCard("banded-fancy", fancySections, api, { kind: "fancy" }));

    root.append(leftHub, rightHub);
    document.body.appendChild(root);
  }

  function applySavedState(api) {
    const saved = readStorage();
    if (!saved) return;

    saved.accent?.forEach((item) => {
      if (item?.index == null || !item.color) return;
      api.setAccentColor(item.index, item.color);
    });
    saved.dream?.forEach((item) => {
      if (item?.index == null || !item.color) return;
      api.setDreamColor(item.index, item.color);
    });
    saved.effects?.forEach((item) => {
      if (!item?.key || !item.color) return;
      api.setEffectColor(item.key, item.color);
    });
    saved.tones?.forEach((item) => {
      if (!item?.key || item.value == null) return;
      api.setToneValue(item.key, item.value);
    });
    saved.image?.forEach((item) => {
      if (!item?.key || item.value == null) return;
      api.setImageValue(item.key, item.value);
    });
    saved.structures?.forEach((item) => {
      if (!item?.key || item.value == null) return;
      api.setStructureValue(item.key, item.value);
    });
    saved.orbit?.forEach((item) => {
      if (!item?.key || item.value == null) return;
      api.setOrbitValue(item.key, item.value);
    });
    saved.burst?.forEach((item) => {
      if (!item?.key || item.value == null) return;
      api.setBurstValue(item.key, item.value);
    });
    saved.glow?.forEach((item) => {
      if (!item?.key || item.value == null) return;
      api.setGlowValue(item.key, item.value);
    });
    saved.texture?.forEach((item) => {
      if (!item?.key || item.value == null) return;
      api.setTextureValue?.(item.key, item.value);
    });
    saved.scene?.forEach((item) => {
      if (!item?.key || item.value == null) return;
      api.setSceneValue(item.key, item.value);
    });
    saved.camera?.forEach((item) => {
      if (!item?.key || item.value == null) return;
      api.setCameraValue(item.key, item.value);
    });
  }

  function snapshotState(api) {
    const state = api.getState();
    writeStorage({
      accent: state.accent.map(({ index, color }) => ({ index, color })),
      dream: state.dream.map(({ index, color }) => ({ index, color })),
      effects: state.effects.map(({ key, color }) => ({ key, color })),
      tones: state.tones.map(({ key, value }) => ({ key, value })),
      image: (state.image || []).map(({ key, value }) => ({ key, value })),
      structures: state.structures.map(({ key, value }) => ({ key, value })),
      orbit: (state.orbit || []).map(({ key, value }) => ({ key, value })),
      burst: (state.burst || []).map(({ key, value }) => ({ key, value })),
      glow: (state.glow || []).map(({ key, value }) => ({ key, value })),
      texture: (state.texture || []).map(({ key, value }) => ({ key, value })),
      scene: (state.scene || []).map(({ key, value }) => ({ key, value })),
      camera: (state.camera || []).map(({ key, value }) => ({ key, value }))
    });
  }

  function attachPersistence(api) {
    const originalAccentSetter = api.setAccentColor.bind(api);
    const originalDreamSetter = api.setDreamColor.bind(api);
    const originalToneSetter = api.setToneValue.bind(api);
    const originalImageSetter = api.setImageValue.bind(api);
    const originalEffectSetter = api.setEffectColor.bind(api);
    const originalStructureSetter = api.setStructureValue.bind(api);
    const originalOrbitSetter = api.setOrbitValue.bind(api);
    const originalBurstSetter = api.setBurstValue.bind(api);
    const originalGlowSetter = api.setGlowValue.bind(api);
    const originalTextureSetter = api.setTextureValue?.bind(api);
    const originalSceneSetter = api.setSceneValue.bind(api);
    const originalCameraSetter = api.setCameraValue.bind(api);
    const originalReset = api.reset.bind(api);

    api.setAccentColor = (index, color) => {
      originalAccentSetter(index, color);
      snapshotState(api);
    };

    api.setDreamColor = (index, color) => {
      originalDreamSetter(index, color);
      snapshotState(api);
    };

    api.setToneValue = (key, value) => {
      originalToneSetter(key, value);
      snapshotState(api);
    };

    api.setImageValue = (key, value) => {
      originalImageSetter(key, value);
      snapshotState(api);
    };

    api.setEffectColor = (key, color) => {
      originalEffectSetter(key, color);
      snapshotState(api);
    };

    api.setStructureValue = (key, value) => {
      originalStructureSetter(key, value);
      snapshotState(api);
    };

    api.setOrbitValue = (key, value) => {
      originalOrbitSetter(key, value);
      snapshotState(api);
    };

    api.setBurstValue = (key, value) => {
      originalBurstSetter(key, value);
      snapshotState(api);
    };

    api.setGlowValue = (key, value) => {
      originalGlowSetter(key, value);
      snapshotState(api);
    };

    if (originalTextureSetter) {
      api.setTextureValue = (key, value) => {
        originalTextureSetter(key, value);
        snapshotState(api);
      };
    }

    api.setSceneValue = (key, value) => {
      originalSceneSetter(key, value);
      snapshotState(api);
    };

    api.setCameraValue = (key, value) => {
      originalCameraSetter(key, value);
      snapshotState(api);
    };

    api.reset = () => {
      originalReset();
      writeStorage(null);
    };
  }

  function init() {
    const api = window.__xingyuzhouPlanetDebug;
    if (!api) {
      window.setTimeout(init, 250);
      return;
    }

    attachPersistence(api);
    applySavedState(api);
    buildPanel(api);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
