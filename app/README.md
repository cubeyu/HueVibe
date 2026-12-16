# 应用壳（M4 骨架）

两条桌面壳共用 `../shared/web/` 前端与 `../shared/contract/` 契约，**不复制前端资源**。
前端业务代码只依赖 `window.LSBridge`；壳内桥 `window.__huevibeBridge` 由各轨适配层注入，
缺失时 `shared/web/js/bridge.js` 自动回退浏览器内存 mock。

## 窗口模型（双窗）

成品为两个**独立窗口**，各自有独立尺寸、位置与生命周期，互不内嵌：

- **主窗** `index.html`：设置 / 调度 / 护眼 / 壁纸 / 通用 / 关于；仅从托盘面板「打开主窗口」、快捷方式或热键唤起。
- **托盘速调面板** `tray.html`：点托盘图标或热键弹出，含浅 / 深 / 自动速切、护眼快捷操作与「打开主窗口」「退出」；失焦或再点托盘关闭。

启动后后台驻留托盘，默认不开主窗、不弹面板。托盘卡 markup 只维护在 `tray.html`，`index.html` 不再拷贝；并排构图仅为设计评审，不进壳加载页。**M4 骨架已在两轨实现核心双窗生命周期**：启动驻留隐藏、面板切换、面板唤起主窗、主窗 / 面板关闭回托盘；托盘图标、全局热键、单实例、通知等仍为预留占位。

| 目录 | 轨 | 状态（M4 骨架） | 入口 |
|---|---|---|---|
| `tauri/` | Rust + Tauri v2 | 双窗骨架 + 设置落盘 + 注册表主题切换；其余命令占位 | `cargo +stable-x86_64-pc-windows-msvc run` |
| `mygo/` | Go + MyGo（占位：纯 Go WebView2） | 双窗骨架 + 设置落盘 + 注册表主题切换；MyGo 适配器待 SDK 可用后替换 | `go run .` |

## 分支约定

- `app/tauri-shell`：Tauri 轨壳 + Rust 后端服务
- `app/mygo-shell`：MyGo 轨壳 + Go 后端服务
- 共享层（`shared/`）改动先入 `main`，再同步到两条应用分支；禁止在应用分支改共享层后不回灌。

## M4 边界

两轨已接通：系统主题深浅切换（注册表 Personalize 两项）、设置落盘 `%APPDATA%\HueVibe\config.json`、
核心双窗生命周期（驻留隐藏 / 面板切换 / 唤起主窗 / 关闭回托盘）。其余真实系统 API 尚未接入：
色温 / 护眼、亮度、壁纸、休息提醒、挂起、自启、全局热键、更新检查与安装，只返回契约形状的占位结果，
不伪造系统效果。托盘 NotifyIcon、单实例、全局热键、自启写入、通知仍为契约预留位，待后续里程碑实现。

## 工具链实测（本机）

- Go 1.27.5 windows/amd64；Node 22.23.2、npm 10.9.8、pnpm 12.29.0
- Rust 1.97.1，gnu（默认）与 msvc 两套工具链均已安装；Tauri 轨须用
  `+stable-x86_64-pc-windows-msvc` 工具链构建
- VS2022 `cl.exe`/`link.exe` 14.44.35207；WebView2 运行时 158.0.4370.61
- Cargo 走 `rsproxy.cn` 稀疏索引；git 仓库级代理 127.0.0.1:17890 失活时，推送用命令级
  `git -c http.proxy= -c https.proxy=` 覆盖走直连，不改持久配置。
