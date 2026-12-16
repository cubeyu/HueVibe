module huevibe.local/app/mygo

go 1.27

// M1 占位说明（对齐《双栈分支开发方案》）：
// 目标框架为 Go + MyGo（github.com/egoist/mygo）；该 SDK 在本机被合规拦截，按阶段 2
//  mandate 不直连重试。当前先用纯 Go 的 WebView2 绑定（jchv/go-webview2，无 CGO、复用
// 系统 WebView2 运行时）出最小可运行窗口；MyGo 适配器待 SDK 可用后替换，本文件不编造
// 任何 MyGo API 调用。

require github.com/jchv/go-webview2 v0.0.0-20260205173254-56598839c808

require (
	github.com/jchv/go-winloader v0.0.0-20250406163304-c1995be93bd1 // indirect
	golang.org/x/sys v0.0.0-20210218145245-beda7e5e158e // indirect
)
