---
title: "打造图形界面（悬浮球 & 设置页）"
description: "零权限宿主内 Ui.Overlay 三态悬浮窗、Ui.HookSwitch 联动，以及独立模块全屏设置页 Ui.Page 与 Ui.state 跨进程同步实战。"
badge: "Tutorial · 03"
---

# 打造图形界面（悬浮球 & 设置页）

Splyra 的 `Ui` 模块提供两种互补的图形界面形态：

1. **宿主内悬浮窗 (`Ui.Overlay` / `Ui.Window`)**：直接挂载在目标 App 的 `DecorView` 上，**全原生框架控件，无需 `SYSTEM_ALERT_WINDOW` 悬浮窗权限**。
2. **独立模块设置页 (`Ui.Page`)**：运行在独立打包模块自身的进程中（`src/page.lua`），打开 LSPosed 模块设置或桌面图标时展示全屏自适应配置页，并通过 `Ui.state` 自动同步给目标进程。

---

## 1. 宿主内三态悬浮球 (`Ui.Overlay`)

`Ui.Overlay` 支持在 **悬浮球 (`BALL`) ↔ 精简标题栏 (`MINI`) ↔ 展开面板 (`EXPANDED`)** 之间平滑切换，自带边缘吸附、闲置半透明半隐藏、右下角缩放，以及 **450ms 内快速连按两下音量键急救置顶**（被全屏游戏图层遮挡或长按隐藏后可一键找回）。

```lua
local Ui     = require("Ui")
local Java   = require("Java")
local Il2Cpp = require("Il2Cpp")

local godHook = nil

function onPackageReady(param)
    local User = Java.use("com.demo.User")
    -- 先安装 Hook，再用 Ui.HookSwitch 控制启用/旁路状态
    godHook = User.isGod:replaceReturn(true)
    godHook:enable(false)
end

function onApplicationCreate(app)
    local god = Ui.state(false, "god_mode")
    local spd = Ui.state(1.0, "speed")

    -- 动态拼接文本必须使用 state:map(fn) 生成派生状态
    local spdText = spd:map(function(v)
        return string.format("当前倍速: %.1fx", v)
    end)

    Ui.Overlay("main", function()
        Ui.Tab("功能", function()
            Ui.Text(spdText):color("#94A3B8")
            if godHook then
                Ui.HookSwitch("无敌模式", godHook, "god_mode")
            else
                Ui.Switch("无敌模式", god)
            end
            Ui.Slider("倍速调节", spd, 0.5, 5.0, 0.5)

            -- 响应式条件渲染：状态为 true 时动态挂载子控件
            Ui.When(god, function()
                Ui.Text("已激活无敌拦截"):color("#3FB950")
            end)
        end)

        Ui.Tab("日志", function()
            Ui.LogView()
        end)

        Ui.Tab("REPL", function()
            Ui.ReplBox()
        end)
    end)
        :title("⚡ Splyra")
        :icon("⚡")
        :theme("cyber")        -- "dark" | "glass" | "light" | "cyber"
        :accent("#3FB950")
        :width(310):height(400)
        :snapEdge(true)
        :autoDim(0.4, 3000)
        :resizable(true)
end
```

### 避坑要点

- **动态文本用 `:map`** 直接写 `Ui.Text("倍速: " .. spd())` 只会传入一次性字符串；用 `spd:map(...)` 才会随滑块实时刷新。
- **挂接模式选择**：默认 `:mountMode("decor")` 零额外窗口、禁用焦点抢占，兼容强检测与 MIUI/HyperOS；如遇特殊 Surface 遮挡，可在 `onApplicationCreate` 中切为 `:mountMode("window")`（失败会自动回退 `"decor"` 不会崩溃）。

---

## 2. 独立模块设置页 (`src/page.lua` + `Ui.Page`)

当你准备用 `./splyra build` 打包为独立 Xposed 模块 APK 时，可以在项目中添加 `src/page.lua`。

- **若不存在 `src/page.lua`**：Splyra 默认显示纯原生信息页，**完全不启动 LuaJIT**，零额外内存开销。
- **若存在 `src/page.lua`**：独立模块进程按需以纯 UI + 反射模式启动 LuaJIT 渲染你的设置页。

```lua
-- src/page.lua
local Ui  = require("Ui")
local Log = require("Log")

function onPageCreate(activity)
    local god = Ui.state(false, "god_mode")
    local spd = Ui.state(1.0, "speed")

    Ui.Page(function()
        Ui.Text("模块控制中心"):textSize(20):bold(true)
        Ui.Card(function()
            Ui.Switch("无敌模式", god, function(on)
                Log.i("page", "god_mode ->", on)
            end)
            Ui.Slider("倍速", spd, 0.5, 5.0, 0.5, function(v)
                Log.i("page", "speed ->", v)
            end)
        end)
    end):theme("dark"):accent("#38BDF8")
end
```

---

## 3. `Ui.state` 跨进程同步原理

页面进程（`src/page.lua`）与注入目标进程（`src/main.lua`）是**两个独立的 LuaJIT 实例**，它们通过带 `persistKey` 的 `Ui.state(default, key)` 自动完成跨进程配置同步：

1. **在设置页进程写入时**：先即时落盘到本地 `SharedPreferences`（`splyra_ui_state.xml`），随后镜像写入 `XposedService.getRemotePreferences("splyra_ui_state")`。
2. **在目标进程 `main.lua` 读取时**：`Ui.state(false, "god_mode")` 优先从框架同步的 `RemotePreferences` 读取最新值，缺失时再回退本地文件。

> **页面进程能力边界**：
> - **可以使用**：`require` 包内模块、`Bundle.loadDex` / `Bundle.loadSo`、`Log` / `Sys` / `Json` / `Crypto` / `Fs`。
> - **禁止使用**：`Java.use(...):hook()`、`Native.hook`、`Il2Cpp`（页面进程本身没有 Xposed 注入环境，调用会报错）。所有 Hook 逻辑都应放在 `src/main.lua` 中，根据读取到的 `Ui.state` 状态决定是否开启拦截。

完整控件列表请参考 [Ui 模块 API 参考](/docs/api/ui)。
