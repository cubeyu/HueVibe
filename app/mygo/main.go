// 随光 HueVibe · MyGo 轨壳（M4 双窗生命周期骨架）
//
// 目标框架为 Go + MyGo；该 SDK 在本机被合规拦截，按阶段 2 mandate 不直连重试。
// 当前先用纯 Go 的 WebView2 绑定（jchv/go-webview2，无 CGO、复用系统 WebView2 运行时）
// 出可运行双窗。MyGo 适配器待 SDK 可用后整体替换，本文件不编造任何 MyGo API 调用。
//
// 双窗模型：主窗 index.html + 托盘速调面板 tray.html，各自独立 WebView；启动后台驻留。
// 桥探测到壳内桥（window.__huevibeBridge）走壳命令，否则前端 bridge.js 回退浏览器 mock。
package main

import (
	"encoding/json"
	"fmt"
	"log"
	"net/url"
	"os"
	"path/filepath"

	"github.com/jchv/go-webview2"
)

func main() {
	// CLI 入口（commands.md）：不经过前端窗口，直接执行主题切换；其余子命令占位。
	if handleCLI(os.Args[1:]) {
		return
	}

	webDir, err := resolveWebDir()
	if err != nil {
		log.Fatalf("找不到共享前端 shared/web：%v", err)
	}
	mainURL, err := fileURL(filepath.Join(webDir, "index.html"))
	if err != nil {
		log.Fatalf("主窗路径转 URL 失败：%v", err)
	}
	panelURL, err := fileURL(filepath.Join(webDir, "tray.html"))
	if err != nil {
		log.Fatalf("托盘面板路径转 URL 失败：%v", err)
	}

	mgr := newShellManager(mainURL, panelURL)
	defer mgr.close()

	views := []webview2.WebView{}
	if mgr.mainW != nil {
		views = append(views, mgr.mainW)
	}
	if mgr.panelW != nil {
		views = append(views, mgr.panelW)
	}

	adapter := newAdapter(views)
	adapter.showMain = mgr.showMain
	adapter.togglePanel = mgr.togglePanel
	adapter.quit = mgr.quit

	for _, wv := range views {
		wv.Init(bridgePreloadJS)
		_ = wv.Bind("__huevibeInvoke", adapter.invoke)
	}

	// 主线程消息循环：两个窗口共用。
	if mgr.mainW != nil {
		mgr.mainW.Run()
	} else if mgr.panelW != nil {
		mgr.panelW.Run()
	}
}

// resolveWebDir 从工作目录向上逐级查找 shared/web，兼容从仓库根运行与可执行文件位置。
func resolveWebDir() (string, error) {
	cwd, err := os.Getwd()
	if err != nil {
		return "", err
	}
	dir := cwd
	for i := 0; i < 8; i++ {
		candidate := filepath.Join(dir, "shared", "web")
		if _, statErr := os.Stat(filepath.Join(candidate, "index.html")); statErr == nil {
			return filepath.Abs(candidate)
		}
		parent := filepath.Dir(dir)
		if parent == dir {
			break
		}
		dir = parent
	}
	return "", fmt.Errorf("未在 %q 及其上级目录找到 shared/web/index.html", cwd)
}

func fileURL(path string) (string, error) {
	abs, err := filepath.Abs(path)
	if err != nil {
		return "", err
	}
	return (&url.URL{Scheme: "file", Path: filepath.ToSlash(abs)}).String(), nil
}

// handleCLI 处理无界面子命令；返回 true 表示已消费参数、无需开窗。
func handleCLI(args []string) bool {
	if len(args) == 0 {
		return false
	}
	switch args[0] {
	case "--apply", "--apply-light", "--apply-dark":
		mode := "dark"
		if args[0] == "--apply-light" || (len(args) > 1 && args[1] == "light") {
			mode = "light"
		}
		if err := applyTheme(mode == "light"); err != nil {
			log.Fatalf("apply theme 失败：%v", err)
		}
		appsLight, sysLight, _ := readTheme()
		writeJSON(map[string]any{"mode": mode, "system": themeName(sysLight), "apps": themeName(appsLight)})
		return true

	case "--toggle":
		appsLight, _, err := readTheme()
		if err != nil {
			log.Fatalf("read theme 失败：%v", err)
		}
		next := !appsLight
		if err := applyTheme(next); err != nil {
			log.Fatalf("apply theme 失败：%v", err)
		}
		writeJSON(map[string]any{"mode": themeName(next)})
		return true

	case "--startup":
		// M4 系统集成：写/删 HKCU\…\Run 自启项，当前占位不伪造结果。
		writeJSON(map[string]any{"ok": false, "reason": "not-implemented-m4"})
		return true
	}
	return false
}

func writeJSON(v any) {
	b, _ := json.Marshal(v)
	fmt.Println(string(b))
}

// bridgePreloadJS 注入壳内桥对象；命令面经绑定函数 __huevibeInvoke 往返，
// 事件订阅在页面侧维护，壳侧经 window.__huevibeEmit 派发。
const bridgePreloadJS = `
(function () {
  var listeners = {};
  window.__huevibeEmit = function (event, payload) {
    (listeners[event] || []).forEach(function (cb) {
      try { cb(payload); } catch (e) { /* 单订阅者异常不影响其余 */ }
    });
  };
  window.__huevibeBridge = {
    invoke: function (cmd, payload) { return window.__huevibeInvoke(cmd, payload); },
    on: function (event, cb) {
      if (typeof cb !== 'function') { return function () {}; }
      (listeners[event] = listeners[event] || []).push(cb);
      return function () {
        var a = listeners[event] || [];
        var i = a.indexOf(cb);
        if (i >= 0) { a.splice(i, 1); }
      };
    },
    off: function (event, cb) {
      var a = listeners[event] || [];
      var i = a.indexOf(cb);
      if (i >= 0) { a.splice(i, 1); }
    }
  };
})();
`
