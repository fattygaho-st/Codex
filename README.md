# Codex

Static HTML/JavaScript prototypes and visual experiments for galaxy, planet, aurora, and transition effects.

Repository:
[fattygaho-st/Codex](https://github.com/fattygaho-st/Codex)

## What Is In This Repo

- Interactive preview pages built as standalone `.html` files
- Supporting runtime scripts for burst, particle, aurora, and planet effects
- Local image and video assets used for visual reference and testing

## Quick Start

Most pages can be opened directly in a browser, but running a simple local server is more reliable for script and asset loading.

```bash
cd /Users/admin/Downloads/Codex
python3 -m http.server 8000
```

Then open:

- `http://localhost:8000/xingyuzhou-awaken-galaxy-transition-burst-opt.html`
- `http://localhost:8000/xingyuzhou-awaken-galaxy-transition.html`
- `http://localhost:8000/planet-texture-lab.html`
- `http://localhost:8000/transfer-order-preview.html`

## Main Files

### Transition / Burst

- `xingyuzhou-awaken-galaxy-transition-burst-opt.html`
- `xingyuzhou-awaken-galaxy-transition.html`
- `xingyuzhou-awaken-burst-runtime-opt.js`
- `xingyuzhou-awaken-galaxy-transition-aurora.js`
- `xingyuzhou-awaken-galaxy-transition-planet-colors.js`

### Texture / Particle Labs

- `planet-texture-lab.html`
- `planet-texture-studio.html`
- `planet-texture-lab-runtime.js`
- `particle-warp-intro-demo.html`
- `particle-warp-intro-cosmic-demo.html`
- `particle-warp-intro-aurora-demo.html`

### Other Preview Pages

- `transfer-order-preview.html`
- `merchant-qualification-preview.html`
- `merchant-qualification-preview-minimal.html`
- `order-2025-2026-preview.html`
- `member-top-aurora-3d.html`
- `home-concept.html`

## Notes

- This repo currently stores large media assets directly in Git.
- If the repo grows further, Git LFS may be worth considering for videos and large binaries.
