# 应用壳（M1）

两条桌面壳共用 `../shared/web/` 前端与 `../shared/contract/` 契约，**不复制前端资源**。
前端业务代码只依赖 `window.LSBridge`；壳内桥 `window.__huevibeBridge` 由各轨适配层注入，
缺失时 `shared/web/js/bridge.js` 自动回退浏览器内存 mock。

| 目录 | 轨 | 状态（M1） | 入口 |
|---|---|---|---|
| `tauri/` | Rust + Tauri v2 | 可运行窗口，加载共享前端；命令分发占位；主题真实链路待接（Go 轨已先行） | `cargo +stable-x86_64-pc-windows-msvc run` |
| `mygo/` | Go + MyGo（占位：纯 Go WebView2） | 可运行窗口，加载共享前端；MyGo 适配器待 SDK 可用后替换 | `go run .` |

## 分支约定

- `app/tauri-shell`：Tauri 轨壳 + Rust 后端服务
- `app/mygo-shell`：MyGo 轨壳 + Go 后端服务
- 共享层（`shared/`）改动先入 `main`，再同步到两条应用分支；禁止在应用分支改共享层后不回灌。

## M1 边界

两条壳均未接真实系统 API：主题深浅、色温、亮度、壁纸、休息提醒、挂起、自启、热键、更新
只返回契约形状的占位结果，不伪造系统效果。托盘、单实例、全局热键、事件广播为契约预留位。

## 工具链实测（本机）

- Go 1.27.5 windows/amd64；Node 22.23.2、npm 10.9.8、pnpm 12.29.0
- Rust 1.97.1，gnu（默认）与 msvc 两套工具链均已安装；Tauri 轨须用
  `+stable-x86_64-pc-windows-msvc` 工具链构建
- VS2022 `cl.exe`/`link.exe` 14.44.35207；WebView2 运行时 158.0.4370.61
- Cargo 走 `rsproxy.cn` 稀疏索引；git 仓库级代理 127.0.0.1:17890 失活时，推送用命令级
  `git -c http.proxy= -c https.proxy=` 覆盖走直连，不改持久配置。
