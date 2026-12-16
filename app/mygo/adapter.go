package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"sync"

	"github.com/jchv/go-webview2"
)

// adapter 是 MyGo 轨的壳命令适配器。
// 命令名 / 载荷 / 返回对齐 shared/contract/commands.md、events.md、bridge.d.ts。
//
// M2 边界：仅「系统主题深浅切换」接真实 Windows 注册表（Apps/SystemUsesLightTheme）；
// 色温、亮度、壁纸、提醒、挂起、自启、热键、更新安装仍未接真实系统 API，返回契约
// 形状的占位结果，不伪造系统效果。配置落盘到 %APPDATA%\HueVibe\config.json，
// 落盘只收 schema 白名单字段，未知键容忍忽略。
type adapter struct {
	views      []webview2.WebView
	mu         sync.Mutex
	settings   map[string]any
	lastTheme  string
	configPath string
	// shell 生命周期回调（由 main 注入）；nil 时为 CLI / 占位路径，不弹窗。
	showMain     func()
	togglePanel  func()
	quit         func()
}

func newAdapter(views []webview2.WebView) *adapter {
	a := &adapter{
		views:      views,
		settings:   defaultSettings(),
		lastTheme:  "dark",
		configPath: configFilePath(),
	}
	a.loadPersisted()
	return a
}

// configFilePath 解析配置文件路径：%APPDATA%\HueVibe\config.json；
// APPDATA 缺失时回退用户主目录下 .huevibe/config.json。
func configFilePath() string {
	if appData := os.Getenv("APPDATA"); appData != "" {
		return filepath.Join(appData, "HueVibe", "config.json")
	}
	home, err := os.UserHomeDir()
	if err != nil {
		return filepath.Join(".", "config.json")
	}
	return filepath.Join(home, ".huevibe", "config.json")
}

// loadPersisted 读取落盘配置合并到默认值；文件缺失 / 损坏 / 字段类型不符均容忍，
// 不阻塞启动，未知键不进入模型。
func (a *adapter) loadPersisted() {
	b, err := os.ReadFile(a.configPath)
	if err != nil {
		return
	}
	var saved map[string]any
	if json.Unmarshal(b, &saved) != nil {
		return
	}
	for _, k := range settingsWhitelist {
		if v, ok := saved[k]; ok {
			a.settings[k] = v
		}
	}
}

// persist 只把白名单字段写入配置文件；目录缺失时创建。写盘失败返回错误。
func (a *adapter) persist() error {
	payload := map[string]any{}
	for _, k := range settingsWhitelist {
		payload[k] = a.settings[k]
	}
	b, err := json.MarshalIndent(payload, "", "  ")
	if err != nil {
		return err
	}
	if dir := filepath.Dir(a.configPath); dir != "" {
		_ = os.MkdirAll(dir, 0o755)
	}
	tmp := a.configPath + ".tmp"
	if err := os.WriteFile(tmp, b, 0o644); err != nil {
		return err
	}
	return os.Rename(tmp, a.configPath)
}

// settingsWhitelist 与 settings.schema.json 字段一一对应；落盘/合并只收这些键。
var settingsWhitelist = []string{
	"scheduleMode", "changeSystem", "changeApps", "lightTime", "darkTime",
	"latitude", "longitude", "sunrise_offset", "sunset_offset",
	"changeWallpaper", "lightWallpaper", "darkWallpaper", "wallpaperPosition",
	"runAtStartup", "minimizeToTray", "closeToTray", "hotkeyEnabled", "checkForUpdates",
	"eyecareEnabled", "eyecarePreset", "eyecareTemperature",
	"brightnessEnabled", "brightnessDayTarget", "brightnessNightTarget",
	"breakEnabled", "breakMode", "breakIntervalMinutes",
	"suspendEnabled", "suspendDurationMinutes", "language",
}

func defaultSettings() map[string]any {
	return map[string]any{
		"scheduleMode":           0,
		"changeSystem":          false,
		"changeApps":            false,
		"lightTime":             480,
		"darkTime":              1200,
		"latitude":              "39.9",
		"longitude":             "116.4",
		"sunrise_offset":        0,
		"sunset_offset":         0,
		"changeWallpaper":       false,
		"lightWallpaper":        "",
		"darkWallpaper":         "",
		"wallpaperPosition":     0,
		"runAtStartup":          false,
		"minimizeToTray":        true,
		"closeToTray":           true,
		"hotkeyEnabled":         true,
		"checkForUpdates":       true,
		"eyecareEnabled":        false,
		"eyecarePreset":         "reading",
		"eyecareTemperature":     42,
		"brightnessEnabled":     false,
		"brightnessDayTarget":   80,
		"brightnessNightTarget": 35,
		"breakEnabled":          false,
		"breakMode":             "20-20-20",
		"breakIntervalMinutes":  45,
		"suspendEnabled":         false,
		"suspendDurationMinutes": 60,
		"language":              "system",
	}
}

func cloneSettings(src map[string]any) map[string]any {
	b, _ := json.Marshal(src)
	out := map[string]any{}
	_ = json.Unmarshal(b, &out)
	return out
}

func (a *adapter) invoke(cmd string, raw json.RawMessage) (map[string]any, error) {
	var payload map[string]any
	if len(raw) > 0 && string(raw) != "null" {
		if err := json.Unmarshal(raw, &payload); err != nil {
			return nil, err
		}
	}

	a.mu.Lock()
	defer a.mu.Unlock()

	switch cmd {
	case "settings.get":
		return cloneSettings(a.settings), nil

	case "settings.save":
		for _, k := range settingsWhitelist {
			if v, ok := payload[k]; ok {
				a.settings[k] = v
			}
		}
		if err := a.persist(); err != nil {
			return nil, err
		}
		return cloneSettings(a.settings), nil

	case "settings.reset":
		a.settings = defaultSettings()
		if err := a.persist(); err != nil {
			return nil, err
		}
		return cloneSettings(a.settings), nil

	case "appearance.apply":
		// M2 首条真实链路：读写 Windows 主题注册表（Apps/SystemUsesLightTheme）。
		// auto 不强制写入，仅读回当前系统主题；其余能力仍为占位。
		mode := strPayload(payload, "mode", "auto")
		switch mode {
		case "light":
			if err := applyTheme(true); err != nil {
				return nil, err
			}
		case "dark":
			if err := applyTheme(false); err != nil {
				return nil, err
			}
		default:
			mode = "auto"
		}
		appsLight, sysLight, err := readTheme()
		if err != nil {
			return nil, err
		}
		apps := themeName(appsLight)
		system := themeName(sysLight)
		a.lastTheme = apps
		a.emit("theme-changed", map[string]any{"system": system, "apps": apps})
		a.emit("tray-quick-toggle", map[string]any{"mode": mode, "system": system, "apps": apps})
		return map[string]any{"mode": mode, "system": system, "apps": apps}, nil

	case "appearance.toggle":
		// 读回当前应用主题并翻转，写注册表后回推事件。
		appsLight, _, err := readTheme()
		if err != nil {
			return nil, err
		}
		next := !appsLight
		if err := applyTheme(next); err != nil {
			return nil, err
		}
		mode := themeName(next)
		a.lastTheme = mode
		a.emit("theme-changed", map[string]any{"system": mode, "apps": mode})
		a.emit("tray-quick-toggle", map[string]any{"mode": mode, "system": mode, "apps": mode})
		return map[string]any{"mode": mode}, nil

	case "schedule.now":
		return map[string]any{
			"mode":        a.settings["scheduleMode"],
			"nextChange":  nil,
			"reason":      "prototype-mock",
		}, nil

	case "wallpaper.pick":
		return map[string]any{"path": ""}, nil

	case "wallpaper.openFolder":
		return map[string]any{}, nil

	case "wallpaper.apply":
		return map[string]any{"ok": false}, nil

	case "startup.set":
		// M1 占位：未写 HKCU\…\Run 自启项，待 M4 系统集成。
		a.settings["runAtStartup"] = boolPayload(payload, "enabled")
		return map[string]any{"ok": true}, nil

	case "hotkey.status":
		return map[string]any{"enabled": a.settings["hotkeyEnabled"], "accel": "Ctrl+Alt+Shift+D"}, nil

	case "update.check":
		return map[string]any{
			"available": false,
			"version":   "0.9.x",
			"url":       "",
			"notes":     "已是最新版本。",
		}, nil

	case "update.install":
		return map[string]any{"started": false}, nil

	case "app.quit":
		if a.quit != nil {
			a.quit()
		} else {
			for _, wv := range a.views {
				if wv != nil {
					wv.Destroy()
				}
			}
		}
		return map[string]any{}, nil

	case "app.openMainWindow":
		if a.showMain != nil {
			a.showMain()
		}
		return map[string]any{}, nil

	case "app.toggleTrayPanel":
		if a.togglePanel != nil {
			a.togglePanel()
		}
		return map[string]any{}, nil

	case "app.openExternal":
		// M1：外链由 <a target="_blank"> 直接打开；壳内不接管导航。
		return map[string]any{}, nil

	case "eyecare.preset":
		preset := strPayload(payload, "preset", strSetting(a.settings["eyecarePreset"], "reading"))
		a.settings["eyecarePreset"] = preset
		return map[string]any{"ok": true, "preset": preset}, nil

	case "eyecare.setTemperature":
		enabled := boolPayload(payload, "enabled")
		temp := numPayload(payload, "temperature", numSetting(a.settings["eyecareTemperature"], 42))
		a.settings["eyecareEnabled"] = enabled
		a.settings["eyecareTemperature"] = temp
		return map[string]any{"ok": true, "enabled": enabled, "temperature": temp}, nil

	case "brightness.setTarget":
		day := numPayload(payload, "day", numSetting(a.settings["brightnessDayTarget"], 80))
		night := numPayload(payload, "night", numSetting(a.settings["brightnessNightTarget"], 35))
		a.settings["brightnessDayTarget"] = day
		a.settings["brightnessNightTarget"] = night
		return map[string]any{"ok": true, "day": day, "night": night}, nil

	case "break.config":
		enabled := boolPayload(payload, "enabled")
		mode := strPayload(payload, "mode", strSetting(a.settings["breakMode"], "20-20-20"))
		interval := numPayload(payload, "intervalMinutes", numSetting(a.settings["breakIntervalMinutes"], 45))
		a.settings["breakEnabled"] = enabled
		a.settings["breakMode"] = mode
		a.settings["breakIntervalMinutes"] = interval
		return map[string]any{"ok": true, "enabled": enabled, "mode": mode, "intervalMinutes": interval}, nil

	case "suspend.set":
		minutes := numPayload(payload, "durationMinutes", numSetting(a.settings["suspendDurationMinutes"], 60))
		a.settings["suspendEnabled"] = true
		a.settings["suspendDurationMinutes"] = minutes
		return map[string]any{"ok": true, "active": true, "remainingMinutes": minutes}, nil

	case "suspend.status":
		return map[string]any{"active": false, "remainingMinutes": 0}, nil
	}

	return nil, errors.New("unknown bridge command: " + cmd)
}

// emit 经预载的 window.__huevibeEmit 向各窗口订阅者广播事件（对齐 events.md）。
func (a *adapter) emit(event string, payload any) {
	b, err := json.Marshal(payload)
	if err != nil {
		return
	}
	expr := fmt.Sprintf(`window.__huevibeEmit(%q, %s);`, event, string(b))
	for _, wv := range a.views {
		if wv != nil {
			wv.Eval(expr)
		}
	}
}

func themeName(light bool) string {
	if light {
		return "light"
	}
	return "dark"
}

func strPayload(p map[string]any, key, fallback string) string {
	if v, ok := p[key].(string); ok && v != "" {
		return v
	}
	return fallback
}

func strSetting(v any, fallback string) string {
	if s, ok := v.(string); ok {
		return s
	}
	return fallback
}

func boolPayload(p map[string]any, key string) bool {
	v, ok := p[key]
	if !ok {
		return false
	}
	b, _ := v.(bool)
	return b
}

func numPayload(p map[string]any, key string, fallback float64) float64 {
	if v, ok := p[key]; ok {
		if n, ok := toFloat(v); ok {
			return n
		}
	}
	return fallback
}

func numSetting(v any, fallback float64) float64 {
	if n, ok := toFloat(v); ok {
		return n
	}
	return fallback
}

func toFloat(v any) (float64, bool) {
	switch n := v.(type) {
	case float64:
		return n, true
	case int:
		return float64(n), true
	case json.Number:
		f, err := n.Float64()
		return f, err == nil
	}
	return 0, false
}
