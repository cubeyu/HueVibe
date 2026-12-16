# HueVibe

[简体中文](./README.zh-CN.md)

> **随光 · HueVibe** — a lightweight Windows companion that adapts your screen to the day–night cycle. It follows sunrise and sunset to adjust system theme, eye-care color temperature and brightness, with break reminders and a tray-first, stay-out-of-the-way presence.

## Why HueVibe

Most eye-care tools either pile on features, ship heavy installers with bundled extras, or only shift color temperature without touching the rest of the screen experience. HueVibe takes the opposite route:

- **Passive, sun-aware** — theme, warmth and brightness follow the day–night curve; you check in occasionally, it does not interrupt.
- **Lean by design** — a single background process, no resident helpers, targeting an installer under 10 MB and under 30 MB idle memory.
- **Eye-care first** — warm-at-night presets, 20-20-20 / Pomodoro break reminders (reminder only, never locks the screen), and a suspend mode for color-sensitive work.
- **Tray-first** — quick light / dark / auto / eye-care switch from the tray; the main window stays optional.

## Gallery

Four built-in visual languages, each shown in dark and light:

| Style | Dark | Light |
|---|---|---|
| Fluent (acrylic) | ![Fluent dark](./docs/screenshots/style-fluent-dark.png) | ![Fluent light](./docs/screenshots/style-fluent-light.png) |
| Tactile (light skeuomorphic) | ![Tactile dark](./docs/screenshots/style-tactile-dark.png) | ![Tactile light](./docs/screenshots/style-tactile-light.png) |
| Liquid Glass | ![Liquid Glass dark](./docs/screenshots/liquid-dark.png) | ![Liquid Glass light](./docs/screenshots/liquid-light.png) |
| Pixel (square blocks) | ![Pixel dark](./docs/screenshots/style-mc-dark.png) | ![Pixel light](./docs/screenshots/style-mc-light.png) |

*Two independent windows — the main settings window and the tray quick panel; any side-by-side framing shown here is a review composition only, not a shell-loaded page. Prototype state; backend not connected.*

## MVP features

- **Theme scheduling** — follow system / light / dark / auto, by fixed hours or sunrise–sunset.
- **Eye-care color temperature** — Night Warm / Reading Soft / Office Natural presets, linked to the schedule.
- **Brightness follow** — day and night brightness targets; degrades gracefully on desktop monitors without a controllable display path.
- **Break reminders** — 20-20-20 or Pomodoro (default 45 min): tray notification + look-away tip; never locks the screen.
- **Pause / suspend** — step out of scheduling for color-sensitive work, resume automatically after the chosen duration.
- **Tray quick switch** — light / dark / auto / eye-care mode; global hotkey to invoke.
- **Auto-start on boot** and **global hotkey**.

## Interface styles

Four built-in visual languages, switchable in the prototype:

- **Fluent** — frosted acrylic, soft matte.
- **Tactile** — light skeuomorphic texture.
- **Liquid Glass** — translucent refraction, edge highlights, layered sheen.
- **Pixel** — square corners, monospace, green accent.

## How it compares

Qualitative comparison only; no measured bundle-size or memory figures are claimed for HueVibe. The <10 MB / <30 MB figures below are design **targets**, not measured results.

| Dimension | HueVibe | f.lux | Generic Chinese eye-care tools |
|---|---|---|---|
| Platform | Windows (target; other platforms not planned yet) | Cross-platform | Mostly Windows |
| Theme light/dark scheduling | Yes — follows sunrise–sunset or fixed hours | Color-temperature focused; does not switch the OS theme | Often partial |
| Eye-care color temperature | Yes — presets, linked to the schedule | Yes, core feature | Common |
| Brightness follow | Yes — day/night targets; degrades on desktop monitors without a controllable path | Limited | Varies |
| Break reminders | Yes — 20-20-20 / Pomodoro, reminder only, never locks the screen | No built-in break reminder | Common |
| Lightweight promise | Target: installer <10 MB, idle memory <30 MB (target, not measured) | — | Installers generally heavier |
| Privacy & bundle | No ads, no bundled software, minimal data collection | Commercial, closed source | Varies; some carry bundles or ads |
| Open source | MIT, source available | Closed source | Mostly closed source |

## Try the prototype

The repository currently ships a high-fidelity frontend prototype (plain HTML/CSS/JS, no framework) under `shared/web/`:

- **Online preview**: https://aka.doubaocdn.com/s/xlDutq1rT0 — a hosted HTML prototype of the v16 Liquid Glass baseline. The backend is not connected; demo figures are illustrative.
### Window model (two independent windows)

The product ships two standalone windows with separate sizes, positions and lifecycles; neither embeds the other:

- **Main window** — `shared/web/index.html`: settings, schedule, eye-care, wallpaper, general and about. It opens only from the tray panel's "Open main window", a desktop shortcut or a global hotkey.
- **Tray quick panel** — `shared/web/tray.html`: appears on tray-icon click or hotkey; holds light/dark/auto quick switch, eye-care shortcuts and the "Open main window" / quit actions. It closes on blur or a second tray click.

At launch the app stays in the background tray and opens neither window by default. The tray-card markup is maintained only in `tray.html`; `index.html` carries no copy. Side-by-side screenshots are design-review compositions and are never loaded by a shell.

- Open `shared/web/index.html` in a browser to preview the main window; `shared/web/tray.html` previews the tray quick panel on its own.
- Language follows the system locale; append `?lang=zh` or `?lang=en` to override. Chinese shows **随光**, English shows **HueVibe**.
- `LightSwitch-Tauri原型.html` is the legacy single-file reference and is no longer the active source.

## Run the desktop shell (prototype)

Two shell tracks live under `app/`, sharing `shared/web/` with no duplicated frontend:

- **Go track (`app/mygo/`)** — runnable on Windows. Wired OS chains: the light/dark theme switch
  (registry `AppsUseLightTheme` / `SystemUsesLightTheme`) and settings persisted to
  `%APPDATA%\HueVibe\config.json`. The dual-window lifecycle (tray-resident at launch, panel toggle,
  open main window, close-to-tray) is implemented in the Go WebView2 adapter. Every other capability
  stays a mock placeholder.
  - Prerequisites: Go 1.27+, WebView2 Runtime.
  - Window: `cd app/mygo; go run .`
  - CLI: `go run . --apply light|dark`, `go run . --toggle`.
  - See `app/mygo/README.md` for the prototype baseline (bundle size / memory / startup).
- **Tauri v2 track (`app/tauri/`)** — mirrors the same dual-window lifecycle, settings persistence and
  registry theme switch on the MSVC Rust toolchain; remaining commands are placeholders pending later milestones.

Baseline numbers are prototype (mock-state) measurements, not release targets.

## Service contract

`shared/contract/` defines the framework-neutral contract shared by both desktop stacks:

| File | Contents |
|---|---|
| `settings.schema.json` | 30-field settings model, backward-compatible with the legacy config |
| `commands.md` | Invokable commands and payload / return types |
| `events.md` | Events emitted to the frontend |
| `bridge.d.ts` | `LSBridge.invoke / on / off` TypeScript declarations |

## Dual-stack approach

Two desktop stacks are prototyped in parallel, sharing one frontend and one service contract:

- **Tauri v2 (Rust)** — main-line candidate.
- **Go + MyGo** — parallel experimental track (MyGo 1.0 beta).

At M5 the main line is decided after measured comparison of bundle size, memory footprint, startup speed and stability; no early single-stack convergence.

### Lightweight targets

- Installer **< 10 MB**
- Idle memory **< 30 MB**
- Idle CPU **0%**
- Single background process, no extra resident child processes
- Cold start opens instantly

## Roadmap

- **M0** — shared frontend layer, contract, browser-side bridge mock.
- **M1** — Tauri and MyGo shell skeletons loading the same web frontend.
- **M2** — core services: theme scheduling, color temperature, brightness.
- **M3** — wallpaper scheduling across monitors.
- **M4** — system integration: tray, hotkey, auto-start, break reminders, suspend.
- **M5** — packaging benchmark and main-line stack decision.

## Status

This is a high-fidelity frontend prototype. Backend scheduling, color temperature, brightness, wallpaper, reminders, auto-start, hotkey and update paths are **not connected yet**. Demo figures are illustrative and do not represent real system behavior.

## Boundaries & privacy

- No ads, no bundled software, no unnecessary data collection.
- HueVibe does **not** build a third-party app launcher, file search, plugin marketplace, or online plugin distribution.
- The core UI does not pile in features unrelated to screen scheduling and eye care.

## Repo layout

```
.
├── shared/web/                  # Shared frontend (prototype source)
│   ├── index.html                # Main window: settings / schedule / eye-care / wallpaper / general / about
│   ├── tray.html                 # Tray quick panel, standalone window (its only markup source)
│   ├── css/app.css               # Design tokens + four-style styles
│   ├── js/bridge.js              # Bridge abstraction: real-backend probe → browser mock fallback
│   ├── js/state.js               # Settings read/write and frontend state
│   ├── js/i18n.js                # Language detection and product-name mapping
│   ├── js/app.js                 # Navigation / sliders / swatches / modal interactions
│   ├── js/vines.js               # Donate-card pixel vine data
│   └── assets/                  # Referenced assets (aligned with root assets, no duplication)
├── shared/contract/              # Framework-neutral settings / commands / events / bridge types
├── app/                          # Desktop shell tracks: mygo/ (Go WebView2), tauri/ (Tauri v2 skeleton)
├── LightSwitch-Tauri原型.html    # Legacy single-file reference (not the active source)
├── LICENSE                       # MIT license
├── CONTRIBUTING.md               # Contribution guide
├── assets/                      # Prototype assets (icons, reward QR plate)
└── docs/screenshots/             # Gallery screenshots
```

## License

Released under the MIT License. See [LICENSE](./LICENSE).

## Repository social preview

`docs/social-preview.png` (1280×640) is the prepared banner. GitHub has no API for the social preview image, so add it manually: **Repository → Settings → General → Social preview → Upload an image**, and choose `docs/social-preview.png`.

Repository topics are also set manually under **Settings → Topics**; suggested tags: `eye-care`, `night-mode`, `blue-light-filter`, `light-dark-mode`, `windows`, `tray`, `tauri`, `prototype`.

## Support

If you find HueVibe useful: donation page — https://donate.techisle.top/
