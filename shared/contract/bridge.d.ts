/**
 * LSBridge 类型声明
 *
 * 口径对齐：
 * - settings.schema.json（AppSettings 字段 / 枚举 / 默认值）
 * - commands.md（命令名 / 载荷 / 返回）
 * - events.md（事件名 / 载荷）
 *
 * 前端业务代码只允许引用 window.LSBridge，不得出现 Tauri / MyGo 专有 API；
 * 框架专有调用集中在各轨 adapter 文件内。
 *
 * 浏览器 mock：无后端时配置保存在内存，命令延迟返回，事件本地触发；
 * 保证原型脱离框架可独立演示四风格、双窗、捐赠弹窗。
 */

export type EyecarePreset = "night" | "reading" | "office";
export type BreakMode = "20-20-20" | "pomodoro";
export type SuspendDuration = 15 | 60 | 240;
export type AppLanguage = "zh" | "en" | "system";
export type ThemeMode = "light" | "dark" | "auto";

/** 配置模型，字段与 settings.schema.json 一一对应（兼容旧 config.json） */
export interface AppSettings {
  /** Off=0 / FixedHours=1 / SunsetToSunrise=2 / FollowNightLight=3 */
  scheduleMode: 0 | 1 | 2 | 3;
  changeSystem: boolean;
  changeApps: boolean;
  /** 浅色时刻（分钟，0–1439） */
  lightTime: number;
  /** 深色时刻（分钟，0–1439） */
  darkTime: number;
  latitude: string;
  longitude: string;
  /** 日出偏移（分钟，snake_case 旧字段） */
  sunrise_offset: number;
  /** 日落偏移（分钟，snake_case 旧字段） */
  sunset_offset: number;
  changeWallpaper: boolean;
  lightWallpaper: string;
  darkWallpaper: string;
  /** Center=0 / Tile=1 / Stretch=2 / Fit=3 / Fill=4 / Span=5 */
  wallpaperPosition: 0 | 1 | 2 | 3 | 4 | 5;
  runAtStartup: boolean;
  minimizeToTray: boolean;
  closeToTray: boolean;
  hotkeyEnabled: boolean;
  checkForUpdates: boolean;
  eyecareEnabled: boolean;
  eyecarePreset: EyecarePreset;
  /** 色温强度（0–100） */
  eyecareTemperature: number;
  brightnessEnabled: boolean;
  brightnessDayTarget: number;
  brightnessNightTarget: number;
  breakEnabled: boolean;
  breakMode: BreakMode;
  /** 番茄钟时长（分钟），默认 45 */
  breakIntervalMinutes: number;
  suspendEnabled: boolean;
  suspendDurationMinutes: SuspendDuration;
  language: AppLanguage;
}

/** 命令载荷占位（无载荷命令为 void） */
export interface CommandPayloadMap {
  "settings.save": Partial<AppSettings>;
  "appearance.apply": { mode: ThemeMode };
  "wallpaper.pick": { which: "light" | "dark" };
  "startup.set": { enabled: boolean };
  "app.openExternal": { url: string };
  "eyecare.preset": { preset: EyecarePreset };
  "eyecare.setTemperature": { enabled: boolean; temperature: number };
  "brightness.setTarget": { day: number; night: number };
  "break.config": { enabled: boolean; mode: BreakMode; intervalMinutes: number };
  "suspend.set": { durationMinutes: SuspendDuration };
}

/** 命令返回占位 */
export interface CommandReturnMap {
  "settings.get": AppSettings;
  "settings.save": AppSettings;
  "settings.reset": AppSettings;
  "appearance.apply": { mode: ThemeMode; system: "light" | "dark"; apps: "light" | "dark" };
  "appearance.toggle": { mode: "light" | "dark" };
  "schedule.now": { mode: number; nextChange: string | null; reason: string };
  "wallpaper.pick": { path: string };
  "wallpaper.openFolder": void;
  "wallpaper.apply": { ok: boolean };
  "startup.set": { ok: boolean };
  "hotkey.status": { enabled: boolean; accel: string };
  "update.check": { available: boolean; version: string; url: string; notes: string };
  "update.install": { started: boolean };
  "app.quit": void;
  "app.openMainWindow": void;
  "app.toggleTrayPanel": void;
  "app.openExternal": void;
  "eyecare.preset": { ok: boolean; preset: EyecarePreset };
  "eyecare.setTemperature": { ok: boolean; enabled: boolean; temperature: number };
  "brightness.setTarget": { ok: boolean; day: number; night: number };
  "break.config": { ok: boolean; enabled: boolean; mode: BreakMode; intervalMinutes: number };
  "suspend.set": { ok: boolean; active: boolean; remainingMinutes: number };
  "suspend.status": { active: boolean; remainingMinutes: number };
}

/** 事件载荷占位 */
export interface EventPayloadMap {
  "theme-changed": { system: "light" | "dark"; apps: "light" | "dark" };
  "nightlight-changed": { on: boolean };
  "schedule-tick": { mode: number; nextChange: string | null; reason: string };
  "update-available": { version: string; url: string; notes: string };
  "tray-quick-toggle": { mode: ThemeMode };
  "eyecare-changed": { preset: EyecarePreset; temperature: number; enabled: boolean };
  "brightness-changed": { day: number; night: number };
  "break-reminder": { mode: BreakMode; message: string };
  "suspend-changed": { active: boolean; remainingMinutes: number };
}

/** Bridge 抽象：前端唯一允许依赖的一层 IPC 接口 */
export interface LSBridge {
  invoke<T = unknown>(cmd: string, payload?: object): Promise<T>;
  on(event: string, cb: (payload: unknown) => void): () => void;
  off(event: string, cb: (payload: unknown) => void): void;
}

/** 前端状态层（state.js）：经 bridge 读写 settings，订阅配置变更 */
export interface HVState {
  init(): Promise<AppSettings>;
  get(): AppSettings;
  isReady(): boolean;
  update(patch: Partial<AppSettings>): Promise<AppSettings>;
  subscribe(cb: (settings: AppSettings) => void): () => void;
}

/** 语言层（i18n.js）：字典取值与静态文案回填 */
export interface HVi18n {
  lang: 'zh' | 'en';
  appName: string;
  apply(): void;
  /** 按键取当前语言文案；vars 用于 {占位符} 替换；缺键回退中文，再回退键名 */
  t(key: string, vars?: Record<string, string>): string;
}

/** 花藤像素格（vines.js）：stem/flowers 为 [x, y, w, h, inkIndex] 数组 */
export type HVCell = [number, number, number, number, number];
export interface HVVine {
  pos: 'tl' | 'tr' | 'bl' | 'br';
  first: number;
  cols: number;
  rows: number;
  stem: HVCell[];
  flowers: HVCell[][];
}
export interface HVVines {
  INKS: Record<'light' | 'dark', string[]>;
  VINES: HVVine[];
}

declare global {
  interface Window {
    LSBridge: LSBridge;
    /** bridge.js 别名，便于 state/i18n 层引用 */
    HVBridge: LSBridge;
    HVState: HVState;
    HVi18n: HVi18n;
    HVVines: HVVines;
  }
}
