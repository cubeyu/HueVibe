# MyGo 轨壳（M1 占位）

> 目标框架为 Go + MyGo（`github.com/egoist/mygo`）。该 SDK 在本机被合规拦截，按阶段 2
> mandate 不直连重试；当前先用纯 Go 的 WebView2 绑定（`github.com/jchv/go-webview2`，无 CGO、
> 复用系统 WebView2 运行时）出最小可运行窗口。**MyGo 适配器待 SDK 可用后整体替换**，本目录
> 不编造任何 MyGo API 调用。

## 前置条件

- Go 1.27+（本机实测 `go1.27.5 windows/amd64`）
- Windows 已安装 WebView2 运行时（本机实测 158.0.4370.61）
- 前端共享层 `../../shared/web/` 与本目录同级，不复制前端资源

## 本地运行

```powershell
cd app/mygo
go run .
```

窗口标题「随光 HueVibe」，加载 `shared/web/index.html`。

## 构建产物

```powershell
go build -o huevibe-mygo.exe .
```

产物为单文件可执行程序；启动时从工作目录向上逐级查找 `shared/web/index.html`，兼容从仓库根
`go run ./app/mygo` 与直接运行可执行文件两种位置。

## 桥接边界

- 页面加载后注入 `window.__huevibeBridge`，命令经绑定函数 `__huevibeInvoke` 往返；
  若壳内桥缺失，`shared/web/js/bridge.js` 自动回退浏览器内存 mock。
- M1 阶段：配置读写在内存中镜像 `shared/contract/settings.schema.json` 默认值；
  系统主题、色温、亮度、壁纸、提醒、自启、热键、更新安装**均未接真实系统 API**，
  只返回契约形状的演示结果，不伪造系统效果。
- 托盘、单实例为契约预留位，M1 未实现。

## 待替换清单（MyGo 适配器落地时）

- 窗口创建 / WebView2 加载：`mygo.NewWindow(WindowOptions)`
- 命令绑定：`mygo.Bind(service)` 替换 `__huevibeInvoke` 反射分发
- 事件：MyGo Event 订阅替换页面侧 `__huevibeEmit` 派发
- 托盘 / 全局热键 / 单实例 / 自启 / 通知：按 `shared/contract/commands.md` 逐步接入
