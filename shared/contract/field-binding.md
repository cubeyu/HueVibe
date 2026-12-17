# 设置字段绑定分类（settings.schema.json ↔ 前端控件 ↔ 后端链路）

> 本文档是 C2 的核对结论：逐一标注 30 个 schema 字段在前端的绑定状态、归属分类与待办口径。
> 静态一致性由 `scripts/check-contract.mjs` 兜底：schema properties ↔ `default`、schema ↔ bridge `DEFAULT_SETTINGS`、HTML `data-setting` 字段 ⊆ schema。
> 分类口径以代码实测为准；后续若新增控件或字段，须先回到本文档更新分类。

## 分类定义

- **A · 前端控件已绑定**：`index.html` 上存在 `data-setting` 控件，change/input 经 `HVState.update` → `settings.save` 落配置；壳后端是否落地系统能力另见备注。
- **B1 · 待壳后端链路**：schema 内字段，系统能力（系统/应用主题、全局热键注册等）只能由壳实现，云端 mock 不伪造结果。
- **B2 · 前端控件待补**：schema 内字段，mock 默认值保留，但当前设置页无控件；补控件时按 `commands.md` 已有命令接入。
- **C · 未入 schema 的展示态**：前端控件存在但不属于 30 字段，仅作原型演示，不持久化进 settings 模型；新增此类演示控件无需扩 schema。

## A · 前端控件已绑定（23）

| 字段 | 类型 | 默认 | 控件 | 所在页 | 备注 |
|---|---|---|---|---|---|
| `scheduleMode` | integer enum 0–3 | 0 | select | 调度 | 调度方式；真实调度时钟待壳后端 |
| `lightTime` | integer 0–1439 | 480 | time 输入 | 调度 | 浅色时刻（分钟） |
| `darkTime` | integer 0–1439 | 1200 | time 输入 | 调度 | 深色时刻（分钟） |
| `latitude` | string | "39.9" | number 输入 | 调度 | 太阳计算纬度 |
| `longitude` | string | "116.4" | number 输入 | 调度 | 太阳计算经度 |
| `sunrise_offset` | integer | 0 | number 输入 | 调度 | 日出偏移（snake_case 旧字段兼容） |
| `sunset_offset` | integer | 0 | number 输入 | 调度 | 日落偏移（snake_case 旧字段兼容） |
| `changeWallpaper` | boolean | false | checkbox | 壁纸 | 壁纸总开关；壁纸应用为壳后端链路 |
| `wallpaperPosition` | integer enum 0–5 | 0 | select | 壁纸 | 填充方式 |
| `runAtStartup` | boolean | false | checkbox | 通用 | 开机自启；写启动项/注册表为壳后端链路 |
| `closeToTray` | boolean | true | checkbox | 通用 | 关闭窗口收进托盘 |
| `checkForUpdates` | boolean | true | checkbox | 关于 | 启动时自动检查更新 |
| `eyecareEnabled` | boolean | false | checkbox | 护眼 | 护眼色温开关 |
| `eyecarePreset` | string enum | "reading" | seg 分段 | 护眼 | 色温预设 night/reading/office |
| `eyecareTemperature` | integer 0–100 | 42 | range 滑块 | 护眼 | 色温强度 |
| `brightnessEnabled` | boolean | false | checkbox | 护眼 | 亮度跟随开关；硬件降级口径见 schema 描述 |
| `brightnessDayTarget` | integer 0–100 | 80 | range 滑块 | 护眼 | 白天亮度目标 |
| `brightnessNightTarget` | integer 0–100 | 35 | range 滑块 | 护眼 | 夜间亮度目标 |
| `breakEnabled` | boolean | false | checkbox | 护眼 | 休息提醒开关；只提醒不锁屏 |
| `breakMode` | string enum | "20-20-20" | seg 分段 | 护眼 | 提醒模式 |
| `breakIntervalMinutes` | integer 1–180 | 45 | number 输入 | 护眼 | 番茄钟时长；20-20-20 模式下不使用 |
| `suspendEnabled` | boolean | false | checkbox | 护眼 | 暂停挂起开关 |
| `suspendDurationMinutes` | integer enum 15/60/240 | 60 | select | 护眼 | 挂起时长 |

## B · 契约字段 · 前端未绑定（7）

| 字段 | 类型 | 默认 | 分类 | 现状与待办 |
|---|---|---|---|---|
| `changeSystem` | boolean | false | B1 | 是否切换系统主题；当前 `appearance.apply` 直接下发主题，作用域开关未暴露。系统主题切换链路待壳后端实现。 |
| `changeApps` | boolean | false | B1 | 是否切换应用主题；应用主题作用域开关未暴露，链路待壳后端实现。 |
| `hotkeyEnabled` | boolean | true | B1 + B2 | 热键主开关：设置页无控件（B2）；全局热键注册/注销为壳后端链路（B1）。`hotkey.status` 命令已读取该值。 |
| `lightWallpaper` | string | "" | B2 | 浅色壁纸路径；`wallpaper.pick` 命令已在 mock，UI 选择器与路径回显未接。 |
| `darkWallpaper` | string | "" | B2 | 深色壁纸路径；同上，待补选择器与回显。 |
| `minimizeToTray` | boolean | true | B2 | 最小化收进托盘；与 `closeToTray`（关闭收进托盘）是两个窗口行为，控件待补，窗口行为由壳实现。 |
| `language` | string enum zh/en/system | "system" | B2 | 界面语言；i18n 层已支持 `?lang` 覆盖与系统检测，设置页语言选择器未做，该字段当前不参与界面回填。 |

## C · 未入 schema 的展示态控件（不持久化）

以下控件属于原型演示，不对应 settings 字段；后续若要固化为设置项，须先扩 schema 并回写本文档。

**外观页**
- 主题三枚预览（跟随系统 / 浅色 / 深色）：走 `appearance.apply` 命令，不写 settings。
- 风格缩略图与风格单选（`fluent` / `tactile` / `liquid` / `mc`）：仅写根节点 `data-style`。
- 强调色色板（`#accentSwatches`，`data-accent`）。
- 亚克力强度、窗口圆角演示滑块（无 `data-setting`）。
- 跟随壁纸取色开关（无 `data-setting`）。
- 透明效果分段（模糊窗口背后内容）。

**壁纸页**
- 幻灯片轮播开关、轮播间隔、壁纸源文件夹选择。
- 多显示器独立壁纸开关、随机壁纸开关。
- 壁纸卡片「选择 / 应用 / 清除」按钮：mock 交互，路径未回写 settings。

**护眼页**
- 护眼开始 / 结束时间输入。
- 护眼跟随调度自动开关。

**通用页**
- 通知横幅开关、启动时恢复上次外观开关、手动覆盖后自动恢复时长。
- 导出 / 导入配置、打开日志、打开数据目录（动作按钮，非设置字段）。
- 三条热键录制按钮（`hk.record`）。

## 一致性核对结论

- schema `properties` 30 个；`default` 30 个；bridge `DEFAULT_SETTINGS` 30 个键，三方一致（脚本检查项 1、2）。
- HTML `data-setting` 绑定字段 23 个，全部在 schema 内（脚本检查项 5）；未绑定 7 个见 B 表。
- 命令 23 条、事件 9 个（`nightlight-changed` 待后端链路白名单），与 `commands.md` / `events.md` 一致（脚本检查项 3、4）。
