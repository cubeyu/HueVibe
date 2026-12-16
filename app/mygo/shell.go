// 随光 HueVibe · Go 轨双窗生命周期管理（M4 基础骨架）
//
// 两个独立 WebView2 窗口：
//   - 主窗 mainW：加载 index.html（设置 / 调度 / 护眼 / 壁纸 / 通用 / 关于）
//   - 托盘速调面板 panelW：加载 tray.html（速切 / 打开主窗口 / 退出）
//
// 启动后两窗均隐藏（后台驻留）；openMainWindow 显示并聚焦主窗；toggleTrayPanel
// 切换面板显隐；主窗 / 面板关闭按钮（WM_CLOSE）隐藏回托盘而不结束进程；只有
// app.quit 销毁全部窗口并退出消息循环。
//
// 已知边界：本轨未注册系统托盘 NotifyIcon 图标与左键 / 右键菜单（预留位）；
// 面板失焦自动隐藏待焦点跟踪补齐。两条 WebView2 实例共用主线程消息循环，
// 面板命令回调队列在当前单循环模型下为已知缺口，待 MyGo 框架 / 独立消息循环替换。
package main

import (
	"syscall"

	"github.com/jchv/go-webview2"
)

const (
	swHide    = 0
	swShow    = 5
	swRestore = 9
	wmClose   = 0x0010
	gwlWndProc = uintptr(4294967292) // GWL_WNDPROC (-4)，64 位指针槽位
)

var (
	user32                  = syscall.NewLazyDLL("user32.dll")
	procShowWindow         = user32.NewProc("ShowWindow")
	procGetWindowLongPtr   = user32.NewProc("GetWindowLongPtrW")
	procSetWindowLongPtr   = user32.NewProc("SetWindowLongPtrW")
	procSetFocus           = user32.NewProc("SetFocus")
	procPostQuitMessage    = user32.NewProc("PostQuitMessage")
)

type shellManager struct {
	mainW   webview2.WebView
	panelW  webview2.WebView
	panelUp bool
	orig    map[uintptr]uintptr
}

func newShellManager(mainURL, panelURL string) *shellManager {
	m := &shellManager{orig: map[uintptr]uintptr{}}

	m.mainW = webview2.NewWithOptions(webview2.WebViewOptions{
		Debug: false,
		WindowOptions: webview2.WindowOptions{
			Title:  "随光 HueVibe",
			Width:  900,
			Height: 760,
			Center: true,
		},
	})
	m.panelW = webview2.NewWithOptions(webview2.WebViewOptions{
		Debug: false,
		WindowOptions: webview2.WindowOptions{
			Title:  "随光 HueVibe · 速调",
			Width:  340,
			Height: 620,
			Center: true,
		},
	})

	if m.mainW != nil {
		m.mainW.Navigate(mainURL)
		m.subclass(uintptr(m.mainW.Window()))
		m.hide(m.mainW) // 启动后台驻留，不弹主窗
	}
	if m.panelW != nil {
		m.panelW.Navigate(panelURL)
		m.subclass(uintptr(m.panelW.Window()))
		m.hide(m.panelW) // 启动不弹托盘面板
	}
	return m
}

// subclass 替换窗口过程：WM_CLOSE 隐藏回托盘而非销毁；其余消息转交原过程。
func (m *shellManager) subclass(hwnd uintptr) {
	if hwnd == 0 {
		return
	}
	orig, _, _ := procGetWindowLongPtr.Call(hwnd, gwlWndProc)
	m.orig[hwnd] = orig

	newProc := syscall.NewCallback(func(h, msg, wp, lp uintptr) uintptr {
		if msg == wmClose {
			m.hideByHwnd(h)
			return 0
		}
		if origProc, ok := m.orig[h]; ok && origProc != 0 {
			r, _, _ := syscall.SyscallN(origProc, h, msg, wp, lp)
			return r
		}
		return 0
	})
	procSetWindowLongPtr.Call(hwnd, gwlWndProc, newProc)
}

func (m *shellManager) hide(wv webview2.WebView) {
	if wv == nil {
		return
	}
	m.hideByHwnd(uintptr(wv.Window()))
}

func (m *shellManager) hideByHwnd(hwnd uintptr) {
	if hwnd == 0 {
		return
	}
	procShowWindow.Call(hwnd, swHide)
}

func (m *shellManager) show(wv webview2.WebView) {
	if wv == nil {
		return
	}
	hwnd := uintptr(wv.Window())
	procShowWindow.Call(hwnd, swRestore)
	procSetFocus.Call(hwnd)
}

// showMain 显示并聚焦主窗，同时收起托盘面板。
func (m *shellManager) showMain() {
	if m.panelUp {
		m.hide(m.panelW)
		m.panelUp = false
	}
	m.show(m.mainW)
}

// togglePanel 切换托盘速调面板显隐。
func (m *shellManager) togglePanel() {
	if m.panelW == nil {
		return
	}
	if m.panelUp {
		m.hide(m.panelW)
		m.panelUp = false
	} else {
		m.show(m.panelW)
		m.panelUp = true
	}
}

// quit 销毁全部窗口并退出消息循环。
func (m *shellManager) quit() {
	if m.mainW != nil {
		m.mainW.Destroy()
	}
	if m.panelW != nil {
		m.panelW.Destroy()
	}
	procPostQuitMessage.Call(0)
}

// close 兜底释放。
func (m *shellManager) close() {
	if m.mainW != nil {
		m.mainW.Destroy()
	}
	if m.panelW != nil {
		m.panelW.Destroy()
	}
}
