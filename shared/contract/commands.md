# 命令面契约（前端 → 后端）

前端经 `LSBridge.invoke(cmd, payload)` 调用，Tauri v2（Rust）与 Go + MyGo 两条栈按同名命令同口径实现；命令名、载荷类型、返回类型在本文件定死，两侧后端照表实现，避免各写各的接口。口径对齐《双栈分支开发方案》第 5 节。

## 既有命令（对齐方案第 5 节）

| 命令 | 载荷 | 返回 | 职责 |
|---|---|---|---|
| `settings.get` | — | `AppSettings` | 读取当前配置（含旧配置兼容） |
| `settings.save` | `patch: Partial<AppSettings>` | `AppSettings` | 保存配置并持久化 |
| `settings.reset` | — | `AppSettings` | 恢复默认值 |
| `appearance.apply` | `mode: "light" \| "dark" \| "auto"` | `{ mode, system, apps }` | 应用指定外观 / 手动覆盖 |
| `appearance.toggle` | — | `{ mode }` | 手动在浅 / 深间切换 |
| `schedule.now` | — | `{ mode, nextChange: ISO8601 \| null, reason }` | 当前调度状态与下次切换 |
| `wallpaper.pick` | `which: "light" \| "dark"` | `{ path: string }` | 打开文件选择器选壁纸 |
| `wallpaper.openFolder` | — | — | 打开壁纸所在目录 |
| `wallpaper.apply` | — | `{ ok }` | 立即应用当前壁纸配置 |
| `startup.set` | `enabled: bool` | `{ ok }` | 写 / 删开机自启项 |
| `hotkey.status` | — | `{ enabled, accel }` | 热键注册状态 |
| `update.check` | — | `{ available, version, url, notes }` | 检查 GitHub Release 更新 |
| `update.install` | — | `{ started }` | 下载并安装更新 |
| `app.quit` | — | — | 退出应用（销毁全部窗口并结束进程） |
| `app.openMainWindow` | — | — | 从托盘打开主窗口（显示并聚焦主窗，不退出进程） |
| `app.toggleTrayPanel` | — | — | 切换托盘速调面板可见性（显示则隐藏，隐藏则显示并聚焦） |
| `app.openExternal` | `url: string` | — | 系统浏览器打开外链（捐赠站） |

## 新增命令（护眼 / 亮度 / 休息 / 挂起）

| 命令 | 载荷 | 返回 | 职责 |
|---|---|---|---|
| `eyecare.preset` | `{ preset: "night" \| "reading" \| "office" }` | `{ ok: bool, preset: "night" \| "reading" \| "office" }` | 切换护眼色温预设档位（夜间暖 / 阅读柔 / 办公自然） |
| `eyecare.setTemperature` | `{ enabled: bool, temperature: number }` | `{ ok: bool, enabled: bool, temperature: number }` | 开关护眼色温并写入色温强度（0–100） |
| `brightness.setTarget` | `{ day: number, night: number }` | `{ ok: bool, day: number, night: number }` | 写入白天 / 夜间亮度目标（0–100）；台式显示器受限则降级 |
| `break.config` | `{ enabled: bool, mode: "20-20-20" \| "pomodoro", intervalMinutes: number }` | `{ ok: bool, enabled: bool, mode: "20-20-20" \| "pomodoro", intervalMinutes: number }` | 配置休息提醒开关、模式与番茄钟时长；只提醒不锁屏 |
| `suspend.set` | `{ durationMinutes: 15 \| 60 \| 240 }` | `{ ok: bool, active: bool, remainingMinutes: number }` | 进入暂停挂起，临时退出调度；到时自动恢复 |
| `suspend.status` | — | `{ active: bool, remainingMinutes: number }` | 查询当前挂起状态与剩余分钟 |

## CLI 入口（不经过前端）

`--toggle` / `--apply light|dark` / `--startup`，两侧各自解析。
