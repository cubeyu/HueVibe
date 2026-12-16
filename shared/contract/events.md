# 事件契约（后端 → 前端）

后端经 `LSBridge.on(event, cb)` 推送事件，两条栈按同名事件同口径广播；事件名、载荷类型在本文件定死。口径对齐《双栈分支开发方案》第 6 节。

## 既有事件（对齐方案第 6 节）

| 事件名 | 载荷 | 触发时机 |
|---|---|---|
| `theme-changed` | `{ system: "light"\|"dark", apps: "light"\|"dark" }` | 系统 / 应用主题被外部改变 |
| `nightlight-changed` | `{ on: bool }` | 夜灯状态变化（CloudStore 监听） |
| `schedule-tick` | `{ mode, nextChange, reason }` | 调度推进、到点切换 |
| `update-available` | `{ version, url, notes }` | 后台检测到新版本 |
| `tray-quick-toggle` | `{ mode: "light"\|"dark"\|"auto" }` | 托盘速调面板触发切换后回推 |

## 新增事件（护眼 / 亮度 / 休息 / 挂起）

| 事件名 | 载荷 | 触发时机 |
|---|---|---|
| `eyecare-changed` | `{ preset: "night" \| "reading" \| "office", temperature: number, enabled: bool }` | 护眼色温开关 / 预设档位 / 强度变化 |
| `brightness-changed` | `{ day: number, night: number }` | 白天 / 夜间亮度目标变化 |
| `break-reminder` | `{ mode: "20-20-20" \| "pomodoro", message: string }` | 到点触发休息提醒，托盘通知 + 远眺提示；只提醒不锁屏 |
| `suspend-changed` | `{ active: bool, remainingMinutes: number }` | 挂起开始 / 恢复 / 倒计时剩余分钟变化 |
