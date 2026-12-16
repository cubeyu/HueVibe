// 随光 HueVibe · Tauri v2 壳（M1 骨架）
//
// 窗口加载共享前端 ../../shared/web/index.html；桥探测到壳内桥 window.__huevibeBridge
// 走壳命令，否则前端 bridge.js 回退浏览器 mock。
//
// M1 边界：命令分发适配器为占位；系统主题 / 色温 / 亮度 / 壁纸 / 提醒 / 自启 / 热键 /
// 更新均未接真实系统 API，不伪造系统效果。真实链路（首条：系统主题深浅切换）在 M2 接入。

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::Manager;

/// 注入页面的壳内桥适配：把 Tauri 核心 invoke 包成契约要求的 LSBridge 形状。
/// 事件订阅（on/off）M1 预留，待接 Tauri listen / emit。
const BRIDGE_PRELOAD: &str = r#"(function () {
  if (window.__TAURI__ && window.__TAURI__.core) {
    window.__huevibeBridge = {
      invoke: function (cmd, payload) {
        return window.__TAURI__.core.invoke('huevibe_invoke', { cmd: cmd, payload: payload });
      },
      on: function () { return function () {}; },
      off: function () {}
    };
  }
})();"#;

/// 统一命令入口（对齐 shared/contract/commands.md）。
/// M1 骨架：仅占位回包，命令白名单与真实服务在 M2 起逐步落地。
#[tauri::command]
fn huevibe_invoke(cmd: String, payload: Option<serde_json::Value>) -> Result<serde_json::Value, String> {
    let _ = payload;
    Ok(serde_json::json!({
        "cmd": cmd,
        "ok": false,
        "reason": "not-implemented-m1"
    }))
}

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            if let Some(win) = app.get_webview_window("main") {
                win.eval(BRIDGE_PRELOAD).ok();
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![huevibe_invoke])
        .run(tauri::generate_context!())
        .expect("error while running HueVibe Tauri shell");
}
