# HueVibe

[简体中文](./README.zh-CN.md)

> **随光 · HueVibe** — a lightweight Windows companion that adapts your screen to the day–night cycle. It follows sunrise and sunset to adjust system theme, eye-care color temperature and brightness, with break reminders and a tray-first, stay-out-of-the-way presence.

## Why HueVibe

Most eye-care tools either pile on features, ship heavy installers with bundled extras, or only shift color temperature without touching the rest of the screen experience. HueVibe takes the opposite route:

- **Passive, sun-aware** — theme, warmth and brightness follow the day–night curve; you check in occasionally, it does not interrupt.
- **Lean by design** — a single background process, no resident helpers, targeting an installer under 10 MB and under 30 MB idle memory.
- **Eye-care first** — warm-at-night presets, 20-20-20 / Pomodoro break reminders (reminder only, never locks the screen), and a suspend mode for color-sensitive work.
- **Tray-first** — quick light / dark / auto / eye-care switch from the tray; the main window stays optional.

## Screenshots

| Dark | Light |
|---|---|
| ![HueVibe liquid dark](./docs/screenshots/liquid-dark.png) | ![HueVibe liquid light](./docs/screenshots/liquid-light.png) |

*Liquid Glass style, settings window + tray quick card.*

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

## Try the prototype

The repository currently ships a high-fidelity frontend prototype (plain HTML/CSS/JS, no framework):

- Open `LightSwitch-Tauri原型.html` in a browser.
- Language follows the system locale; append `?lang=zh` or `?lang=en` to override. Chinese shows **随光**, English shows **HueVibe**.

> The filename keeps the historical `LightSwitch` name; it is not renamed.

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
├── LightSwitch-Tauri原型.html   # High-fidelity prototype source
├── assets/                     # Prototype assets (icons, reward QR plate)
├── shared/contract/            # Framework-neutral settings / commands / events / bridge types
└── docs/screenshots/           # Preview screenshots
```

## License

License is to be chosen before the first release.

## Support

If you find HueVibe useful: donation page — https://donate.techisle.top/
