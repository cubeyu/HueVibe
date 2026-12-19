# Contributing / 参与贡献

> English below. 中文说明见各节标题。

## Current state

This repository currently holds a high-fidelity frontend prototype (plain HTML/CSS/JS, no framework) plus a framework-neutral service contract. The desktop backend is **not connected yet**; demo figures are illustrative and do not represent real system behavior.

- 仓库当前为高保真前端原型（原生 HTML/CSS/JS，无框架）与一份框架中立的服务契约；桌面后端尚未接入，演示数据仅作示意。

## Preview locally

The product has two independent windows: `shared/web/index.html` is the main settings window, `shared/web/tray.html` is the standalone tray quick panel (its markup lives only there). Append `?lang=zh` or `?lang=en` to override the UI language; the language otherwise follows the system locale.

- 成品为两个独立窗口：`index.html` 为主窗（设置 / 调度 / 护眼 / 壁纸 / 通用 / 关于），`tray.html` 为独立托盘速调面板（其 markup 仅此一份）；`?lang=zh` / `?lang=en` 覆盖语言。

## Frontend location

Frontend changes live under `shared/web/`: markup in `index.html` / `tray.html`, styles in `css/app.css`, bridge abstraction in `js/bridge.js`, state in `js/state.js`, i18n in `js/i18n.js`, and interactions in `js/app.js`. The legacy single-file `LightSwitch-Tauri原型.html` is kept for reference only — do not edit it as the active source.

- 前端改动统一在 `shared/web/` 下；遗留单文件 `LightSwitch-Tauri原型.html` 仅作参考，不再作为修改目标。

## Contract-first changes

The prototype and both desktop stacks share `shared/contract/`. When adding or changing a command, event, or setting, update the contract **before** touching the UI or backend:

1. `shared/contract/settings.schema.json` — settings field, type, default, enum, backward-compat notes.
2. `shared/contract/commands.md` — command name, payload and return types.
3. `shared/contract/events.md` — event name and payload shape.
4. `shared/contract/bridge.d.ts` — matching TypeScript declarations.

Keep the four files in sync; do not introduce a new UI-only setting that bypasses the contract.

- 新增命令 / 事件 / 配置项时，先改 `shared/contract/` 四件套，再动界面或后端；四者保持同步。

## Verify locally

No build step is required for the frontend. After editing the contract, bridge mock, or bindings, run the consistency check (Node 18+):

```
node scripts/check-contract.mjs
```

It verifies that schema fields, mock command handlers, event producers, and `data-setting` bindings all line up; exit code 0 means they are in sync.

- 前端无需构建；改动契约、bridge mock 或控件绑定后，运行 `node scripts/check-contract.mjs`，核对设置字段 / 命令 / 事件 / 绑定口径一致（退出码 0 即通过）。

The DOM smoke check renders both pages headlessly across the four styles (`fluent`, `tactile`, `liquid`, `mc`) and the two themes (`dark`, `light`). Requires Node 22+ (built-in global WebSocket) and a Chromium/Chrome binary; override the binary path with the `CHROME_BIN` environment variable:

```
node scripts/check-dom-smoke.mjs
```

It collects JS exceptions, `console.error`, failed or HTTP ≥ 404 resources, and horizontal overflow across the 16-group matrix (two pages × four styles × two themes). Exit code 0 means clean, 1 means a check failed, 2 means no browser binary was found (the browser layer is skipped — record the result as pending verification, not green).

- DOM 冒烟检查在无头浏览器中按四套风格（`fluent` / `tactile` / `liquid` / `mc`）× 深浅两主题（`dark` / `light`）渲染双页；需要 Node 22+（内置全局 WebSocket）与 Chromium/Chrome 可执行文件，可用 `CHROME_BIN` 环境变量覆盖路径：

```
node scripts/check-dom-smoke.mjs
```

统计 16 组矩阵（双页 × 四风格 × 两主题）内的 JS 异常、`console.error`、失败 / HTTP ≥ 404 资源与横向溢出。退出码 0 全过、1 检查失败、2 未找到浏览器（浏览器层跳过，结论记「待验」，不记绿）。

## Branch and commit conventions

- Branch from `main`; use short descriptive branches such as `feat/eye-care-presets`, `fix/tray-toggle`.
- Commits are conventional and imperative: `feat: ...`, `fix: ...`, `docs: ...`, `refactor: ...`, `chore: ...`.
- Keep each commit scoped to one change; do not mix prototype behavior, contract edits, and unrelated documentation in a single commit.
- The prototype HTML filename keeps the historical `LightSwitch` name and is intentionally not renamed.

## Reporting issues

- Bugs and feedback: open an issue in this repository, include the OS, theme/style, steps to reproduce and a screenshot when relevant.
- Eye-care, scheduling, privacy and lightweight-promise discussions belong in issues or discussions; do not add unrelated features (app launcher, plugin marketplace, online distribution) to the core scope.

## Boundaries

- Do not mock a real backend: no fake system theme, color temperature, brightness, reminder or wallpaper data passed off as connected behavior.
- The donation link and fixed donation copy are locked; do not alter them.
- Internal working traces (audit reports, analysis drafts, probe scripts) are git-ignored and are not part of the public repository.
