// 随光 HueVibe · Tauri v2 壳（M4：双窗骨架 · 设置落盘 · 系统主题）
//
// 窗口加载共享前端 ../../shared/web；桥探测到壳内桥 window.__huevibeBridge 走壳命令，
// 否则前端 bridge.js 回退浏览器 mock。
//
// 本轮已接真实链路：
//   - 系统主题深浅切换：读写 Windows 注册表 Personalize 两项（winreg）。
//   - 设置落盘：%APPDATA%\HueVibe\config.json，白名单字段原子写回。
//   - 双隐藏窗：主窗 index.html + 速调面板 tray.html，命令可显隐 / 聚焦 / 退出。
//
// 仍为占位（不伪造系统效果）：色温 / 护眼、亮度、壁纸、提醒、挂起、自启、热键、更新。
// 托盘 NotifyIcon 注册、面板失焦隐藏、关闭按钮回托盘为本轨已知缺口，见 README / 台账。

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde_json::{json, Value};
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager, WebviewUrl, WebviewWindowBuilder};

/// 与 settings.schema.json 一一对应的白名单字段；落盘 / 合并只收这些键。
const SETTINGS_WHITELIST: &[&str] = &[
    "scheduleMode", "changeSystem", "changeApps", "lightTime", "darkTime",
    "latitude", "longitude", "sunrise_offset", "sunset_offset",
    "changeWallpaper", "lightWallpaper", "darkWallpaper", "wallpaperPosition",
    "runAtStartup", "minimizeToTray", "closeToTray", "hotkeyEnabled", "checkForUpdates",
    "eyecareEnabled", "eyecarePreset", "eyecareTemperature",
    "brightnessEnabled", "brightnessDayTarget", "brightnessNightTarget",
    "breakEnabled", "breakMode", "breakIntervalMinutes",
    "suspendEnabled", "suspendDurationMinutes", "language",
];

fn default_settings() -> Value {
    json!({
        "scheduleMode": 0,
        "changeSystem": false,
        "changeApps": false,
        "lightTime": 480,
        "darkTime": 1200,
        "latitude": "39.9",
        "longitude": "116.4",
        "sunrise_offset": 0,
        "sunset_offset": 0,
        "changeWallpaper": false,
        "lightWallpaper": "",
        "darkWallpaper": "",
        "wallpaperPosition": 0,
        "runAtStartup": false,
        "minimizeToTray": true,
        "closeToTray": true,
        "hotkeyEnabled": true,
        "checkForUpdates": true,
        "eyecareEnabled": false,
        "eyecarePreset": "reading",
        "eyecareTemperature": 42,
        "brightnessEnabled": false,
        "brightnessDayTarget": 80,
        "brightnessNightTarget": 35,
        "breakEnabled": false,
        "breakMode": "20-20-20",
        "breakIntervalMinutes": 45,
        "suspendEnabled": false,
        "suspendDurationMinutes": 60,
        "language": "system"
    })
}

/// 配置文件路径：%APPDATA%\HueVibe\config.json；APPDATA 缺失回退 ~/.huevibe/config.json。
fn config_path() -> PathBuf {
    if let Some(ad) = std::env::var_os("APPDATA") {
        return PathBuf::from(ad).join("HueVibe").join("config.json");
    }
    let home = std::env::var("USERPROFILE")
        .or_else(|_| std::env::var("HOME"))
        .unwrap_or_default();
    PathBuf::from(home).join(".huevibe").join("config.json")
}

/// 读盘合并到默认值；文件缺失 / 损坏 / 类型不符均容忍，未知键不进入模型。
fn load_settings(path: &PathBuf) -> Value {
    let mut settings = default_settings();
    if let Ok(b) = fs::read_to_string(path) {
        if let Ok(saved) = serde_json::from_str::<Value>(&b) {
            if let (Some(obj), Some(dst)) = (saved.as_object(), settings.as_object_mut()) {
                for k in SETTINGS_WHITELIST {
                    if let Some(v) = obj.get(*k) {
                        dst.insert((*k).to_string(), v.clone());
                    }
                }
            }
        }
    }
    settings
}

/// 只写白名单字段；写 .tmp 后原子 Rename 替换。
fn persist_settings(path: &PathBuf, settings: &Value) -> Result<(), String> {
    let mut out = serde_json::Map::new();
    if let Some(obj) = settings.as_object() {
        for k in SETTINGS_WHITELIST {
            if let Some(v) = obj.get(*k) {
                out.insert((*k).to_string(), v.clone());
            }
        }
    }
    let b = serde_json::to_string_pretty(&Value::Object(out)).map_err(|e| e.to_string())?;
    if let Some(dir) = path.parent() {
        fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    }
    let tmp = path.with_file_name("config.json.tmp");
    fs::write(&tmp, b).map_err(|e| e.to_string())?;
    fs::rename(&tmp, path).map_err(|e| e.to_string())?;
    Ok(())
}

// ---- Windows 注册表主题链路（HKCU Personalize）----
#[cfg(windows)]
mod theme {
    use winreg::enums::*;
    use winreg::RegKey;

    const KEY: &str = r"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize";

    /// 读回（appsLight, systemLight）；true=浅色。
    pub fn read() -> Result<(bool, bool), String> {
        let hkcu = RegKey::predef(HKEY_CURRENT_USER);
        let key = hkcu
            .open_subkey_with_flags(KEY, KEY_READ)
            .map_err(|e| e.to_string())?;
        let apps: u32 = key.get_value("AppsUseLightTheme").map_err(|e| e.to_string())?;
        let sys: u32 = key.get_value("SystemUsesLightTheme").map_err(|e| e.to_string())?;
        Ok((apps == 1, sys == 1))
    }

    /// light=true 写浅色（=1），false 写深色（=0）。
    pub fn apply(light: bool) -> Result<(), String> {
        let hkcu = RegKey::predef(HKEY_CURRENT_USER);
        let (key, _) = hkcu.create_subkey(KEY).map_err(|e| e.to_string())?;
        let v: u32 = if light { 1 } else { 0 };
        key.set_value("AppsUseLightTheme", &v).map_err(|e| e.to_string())?;
        key.set_value("SystemUsesLightTheme", &v).map_err(|e| e.to_string())?;
        Ok(())
    }
}

#[cfg(not(windows))]
mod theme {
    pub fn read() -> Result<(bool, bool), String> {
        Err("theme registry only available on Windows".into())
    }
    pub fn apply(_light: bool) -> Result<(), String> {
        Err("theme registry only available on Windows".into())
    }
}

struct AppState {
    settings: Mutex<Value>,
    config_path: PathBuf,
    panel_up: Mutex<bool>,
}

fn theme_name(light: bool) -> &'static str {
    if light {
        "light"
    } else {
        "dark"
    }
}

#[tauri::command]
fn huevibe_invoke(
    app: AppHandle,
    state: tauri::State<AppState>,
    cmd: String,
    payload: Option<Value>,
) -> Result<Value, String> {
    let payload = payload.unwrap_or(Value::Null);

    match cmd.as_str() {
        "settings.get" => Ok(state.settings.lock().unwrap().clone()),

        "settings.save" => {
            let mut settings = state.settings.lock().unwrap();
            if let Some(patch) = payload.as_object() {
                if let Some(dst) = settings.as_object_mut() {
                    for k in SETTINGS_WHITELIST {
                        if let Some(v) = patch.get(*k) {
                            dst.insert((*k).to_string(), v.clone());
                        }
                    }
                }
            }
            persist_settings(&state.config_path, &settings)?;
            Ok(settings.clone())
        }

        "settings.reset" => {
            let mut settings = state.settings.lock().unwrap();
            *settings = default_settings();
            persist_settings(&state.config_path, &settings)?;
            Ok(settings.clone())
        }

        "appearance.apply" => {
            let mode = payload
                .get("mode")
                .and_then(|m| m.as_str())
                .unwrap_or("auto");
            let mut applied = mode;
            match mode {
                "light" => theme::apply(true)?,
                "dark" => theme::apply(false)?,
                _ => applied = "auto",
            }
            let (apps_light, sys_light) = theme::read()?;
            let apps = theme_name(apps_light);
            let system = theme_name(sys_light);
            let _ = app.emit(
                "theme-changed",
                json!({ "system": system, "apps": apps }),
            );
            let _ = app.emit(
                "tray-quick-toggle",
                json!({ "mode": applied, "system": system, "apps": apps }),
            );
            Ok(json!({ "mode": applied, "system": system, "apps": apps }))
        }

        "appearance.toggle" => {
            let (apps_light, _) = theme::read()?;
            let next = !apps_light;
            theme::apply(next)?;
            let mode = theme_name(next);
            let _ = app.emit(
                "theme-changed",
                json!({ "system": mode, "apps": mode }),
            );
            let _ = app.emit(
                "tray-quick-toggle",
                json!({ "mode": mode, "system": mode, "apps": mode }),
            );
            Ok(json!({ "mode": mode }))
        }

        "app.openMainWindow" => {
            // 收起面板，显示并聚焦主窗。
            if let Some(panel) = app.get_webview_window("panel") {
                let _ = panel.hide();
            }
            if let Some(main) = app.get_webview_window("main") {
                let _ = main.show();
                let _ = main.set_focus();
            }
            *state.panel_up.lock().unwrap() = false;
            Ok(Value::Null)
        }

        "app.toggleTrayPanel" => {
            let mut up = state.panel_up.lock().unwrap();
            if let Some(panel) = app.get_webview_window("panel") {
                if *up {
                    let _ = panel.hide();
                    *up = false;
                } else {
                    let _ = panel.show();
                    let _ = panel.set_focus();
                    *up = true;
                }
            }
            Ok(Value::Null)
        }

        "app.quit" => {
            app.exit(0);
            Ok(Value::Null)
        }

        // ---- 以下仍为 mock 占位，不伪造系统效果 ----
        "schedule.now" => Ok(json!({
            "mode": state.settings.lock().unwrap()["scheduleMode"],
            "nextChange": Value::Null,
            "reason": "prototype-mock"
        })),
        "wallpaper.pick" => Ok(json!({ "path": "" })),
        "wallpaper.openFolder" => Ok(Value::Null),
        "wallpaper.apply" => Ok(json!({ "ok": false })),
        "startup.set" => {
            if let Some(enabled) = payload.get("enabled").and_then(|v| v.as_bool()) {
                if let Some(dst) = state.settings.lock().unwrap().as_object_mut() {
                    dst.insert("runAtStartup".into(), json!(enabled));
                }
            }
            Ok(json!({ "ok": true }))
        }
        "hotkey.status" => Ok(json!({
            "enabled": state.settings.lock().unwrap()["hotkeyEnabled"],
            "accel": "Ctrl+Alt+Shift+D"
        })),
        "update.check" => Ok(json!({
            "available": false,
            "version": "0.9.x",
            "url": "",
            "notes": "已是最新版本。"
        })),
        "update.install" => Ok(json!({ "started": false })),
        "app.openExternal" => Ok(Value::Null),
        "eyecare.preset" => {
            let preset = payload
                .get("preset")
                .and_then(|v| v.as_str())
                .unwrap_or("reading")
                .to_string();
            Ok(json!({ "ok": true, "preset": preset }))
        }
        "eyecare.setTemperature" => Ok(json!({
            "ok": true,
            "enabled": payload.get("enabled").and_then(|v| v.as_bool()).unwrap_or(false),
            "temperature": payload.get("temperature").and_then(|v| v.as_f64()).unwrap_or(42.0)
        })),
        "brightness.setTarget" => Ok(json!({
            "ok": true,
            "day": payload.get("day").and_then(|v| v.as_f64()).unwrap_or(80.0),
            "night": payload.get("night").and_then(|v| v.as_f64()).unwrap_or(35.0)
        })),
        "break.config" => Ok(json!({
            "ok": true,
            "enabled": payload.get("enabled").and_then(|v| v.as_bool()).unwrap_or(false),
            "mode": payload.get("mode").and_then(|v| v.as_str()).unwrap_or("20-20-20"),
            "intervalMinutes": payload.get("intervalMinutes").and_then(|v| v.as_f64()).unwrap_or(45.0)
        })),
        "suspend.set" => Ok(json!({
            "ok": true,
            "active": true,
            "remainingMinutes": payload.get("durationMinutes").and_then(|v| v.as_f64()).unwrap_or(60.0)
        })),
        "suspend.status" => Ok(json!({ "active": false, "remainingMinutes": 0 })),

        other => Err(format!("unknown bridge command: {other}")),
    }
}

/// 注入页面的壳内桥适配：Tauri invoke 往返；事件订阅接 Tauri listen。
const BRIDGE_PRELOAD: &str = r#"(function () {
  if (window.__TAURI__ && window.__TAURI__.core) {
    window.__huevibeBridge = {
      invoke: function (cmd, payload) {
        return window.__TAURI__.core.invoke('huevibe_invoke', { cmd: cmd, payload: payload });
      },
      on: function (event, cb) {
        var unlisten = null;
        window.__TAURI__.event.listen(event, function (e) { cb(e.payload); })
          .then(function (fn) { unlisten = fn; });
        return function () { if (unlisten) { unlisten(); } };
      },
      off: function () {}
    };
  }
})();"#;

fn main() {
    let config_path = config_path();
    let settings = load_settings(&config_path);

    tauri::Builder::default()
        .manage(AppState {
            settings: Mutex::new(settings),
            config_path,
            panel_up: Mutex::new(false),
        })
        .setup(|app| {
            let handle = app.handle().clone();

            // 主窗：900×760，启动隐藏。关闭按钮拦截为隐藏回托盘，不退出进程。
            let main = WebviewWindowBuilder::new(
                &handle,
                "main",
                WebviewUrl::App("index.html".into()),
            )
            .title("随光 HueVibe")
            .inner_size(900.0, 760.0)
            .resizable(true)
            .center()
            .visible(false)
            .initialization_script(BRIDGE_PRELOAD)
            .build()?;
            let h_main = handle.clone();
            main.on_window_event(move |event| {
                if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                    api.prevent_close();
                    let _ = h_main
                        .get_webview_window("main")
                        .and_then(|w| w.hide().ok());
                }
            });

            // 托盘速调面板：340×620，启动隐藏。失焦 / 关闭即隐藏，托盘态复位。
            let panel = WebviewWindowBuilder::new(
                &handle,
                "panel",
                WebviewUrl::App("tray.html".into()),
            )
            .title("随光 HueVibe · 速调")
            .inner_size(340.0, 620.0)
            .resizable(false)
            .center()
            .visible(false)
            .skip_taskbar(true)
            .initialization_script(BRIDGE_PRELOAD)
            .build()?;
            let h_panel = handle.clone();
            panel.on_window_event(move |event| match event {
                tauri::WindowEvent::CloseRequested { api, .. } => {
                    api.prevent_close();
                    let _ = h_panel
                        .get_webview_window("panel")
                        .and_then(|w| w.hide().ok());
                    if let Some(state) = h_panel.try_state::<AppState>() {
                        *state.panel_up.lock().unwrap() = false;
                    }
                }
                tauri::WindowEvent::Focused(false) => {
                    let _ = h_panel
                        .get_webview_window("panel")
                        .and_then(|w| w.hide().ok());
                    if let Some(state) = h_panel.try_state::<AppState>() {
                        *state.panel_up.lock().unwrap() = false;
                    }
                }
                _ => {}
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![huevibe_invoke])
        .run(tauri::generate_context!())
        .expect("error while running HueVibe Tauri shell");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[cfg(windows)]
    #[test]
    fn theme_roundtrip() {
        let (apps0, sys0) = theme::read().expect("read baseline");
        theme::apply(true).expect("apply light");
        let (apps, sys) = theme::read().expect("read light");
        assert!(apps && sys, "浅色写入后两项应为 1");
        theme::apply(false).expect("apply dark");
        let (apps2, sys2) = theme::read().expect("read dark");
        assert!(!apps2 && !sys2, "深色写入后两项应为 0");
        // 还原基线，避免测试改动系统主题
        let _ = theme::apply(apps0);
        let _ = sys0;
    }

    #[test]
    fn settings_persist_roundtrip() {
        let mut p = std::env::temp_dir();
        p.push("huevibe-tauri-test-config.json");
        let _ = std::fs::remove_file(&p);

        let mut s = load_settings(&p);
        s["language"] = json!("zh-CN");
        s["runAtStartup"] = json!(true);
        if let Some(o) = s.as_object_mut() {
            o.insert("rogue".into(), json!("x"));
        }
        persist_settings(&p, &s).expect("persist");

        let back = load_settings(&p);
        assert_eq!(back["language"], json!("zh-CN"));
        assert_eq!(back["runAtStartup"], json!(true));
        assert!(back.get("rogue").is_none(), "未知键不得落盘 / 回填");
        let _ = std::fs::remove_file(&p);
    }
}
