---
title: "Ui 零权限悬浮窗、控件吸管与设置页"
description: "宿主 DecorView 三态悬浮窗 Ui.Overlay、三层专业屏幕控件吸管（Ui.startInspector / trackViewCreation）、响应式 Ui.state 与独立模块全屏设置页 Ui.Page。"
badge: "API · Ui"
---
## 9. `Ui` 模块 — 零权限悬浮球与折叠面板 DSL

`local Ui = require("Ui")`

基于宿主 `DecorView`（全原生框架控件、禁用焦点抢占、兼容 `SurfaceView` 横竖屏动态移动）实现，无需 `SYSTEM_ALERT_WINDOW` 权限。支持跨 `Activity` 自动迁移、三态切换（悬浮球 `BALL` ↔ 精简标题栏 `MINI` ↔ 展开面板 `EXPANDED`）、边缘吸附、闲置半透明半隐藏、右下角拖拽缩放、同 ID 热替换（保留位置与展开态），并内置 **快速连按两下音量键急救重载置顶**（防止悬浮球被目标应用其他全屏图层遮挡或长按隐藏后找回）。

> **创建时机**：既可写在 `onApplicationCreate()` 中，也可随时在 `onPackageReady()`、REPL 或热重载中动态调用 `Ui.Overlay(...)`；若当前已有顶层 `Activity` 会立即挂载，否则自动排队等待 `onActivityResumed` 挂载。`Ui.Window(...)` 是 `Ui.Overlay(...)` 的完全别名（搭配 `:expanded(true)` 可默认以展开面板形态显示）。

### 9.1 悬浮窗容器与定制 (`Ui.Overlay` / `Ui.Window`)

```lua
local Ui = require("Ui")

function onApplicationCreate()
    local god = Ui.state(false, "god_mode") -- 第 2 参数自动持久化到 SharedPreferences
    local spd = Ui.state(1.0, "speed")
    local spdLabel = spd:map(function(v)
        return string.format("当前倍速: %.1fx", v)
    end)

    Ui.Overlay("main", function()
        Ui.Tab("功能", function()
            Ui.Text(spdLabel):color("#A7A7BC") -- 通过 :map 绑定动态格式化文本
            Ui.Switch("无敌模式", god)
            Ui.Slider("倍速", spd, 0.5, 5.0, 0.5)
            Ui.When(god, function()
                Ui.Text("已激活高级选项"):color("#68D391")
            end)
        end)
        Ui.Tab("日志", function() Ui.LogView() end)
        Ui.Tab("REPL", function() Ui.ReplBox() end)
    end)
        :title("⚡ Splyra")
        :icon("⚡")               -- 支持 Emoji/短文字、本地图片路径，或用 :iconBase64(b64) / :ball(fn) 完全自定义胶囊
        :theme("glass")           -- "dark" | "glass" | "light" | "cyber"
        :accent("#7C5CFF")        -- 主题强调色
        :width(310):height(400)
        :snapEdge(true)           -- 松手自动贴边
        :autoDim(0.4, 3000)       -- 3 秒无操作自动半透明贴边半隐藏
        :resizable(true)          -- 右下角自由缩放
end
```

> **提示**：动态拼接文本应通过 `state:map(fn)` 生成派生状态后再传给 `Ui.Text(derived)`；若直接写 `Ui.Text("倍速: " .. spd())`，只会传入一次性静态字符串而不会随滑块刷新。

| 链式配置 / 运行时控制 | 说明 |
| :--- | :--- |
| `:title(str)` / `:icon(strOrPath)` / `:iconBase64(b64)` | 设置面板标题与悬浮球图标（支持文字、Emoji、图片路径或 Base64） |
| `:ball(builderFn)` | 完全接管悬浮球内容，用 `Ui.Row`/`Ui.Text` 等自定义实时状态胶囊 |
| `:theme(name)` / `:accent(hex)` / `:bg(hex)` / `:radius(dp)` | 预设主题（`dark` / `glass` / `light` / `cyber`）与配色微调 |
| `:width(dp)` / `:height(dp)` / `:size(w, h)` / `:alpha(a)` | 面板尺寸与透明度 |
| `:snapEdge(bool)` / `:autoDim(alpha, delayMs)` / `:resizable(bool)` / `:expanded(bool)` | 贴边吸附、闲置半透明、右下角缩放与初始展开状态 |
| `:mountMode("decor" \| "window")` | 挂载模式：默认 `"decor"`（零额外窗口、全量采用标准原生框架控件无自定义 `View` 子类、全控件禁用焦点抢占，兼容强检测与 MIUI/HyperOS）；可选 `"window"`（应用内 `TYPE_APPLICATION_PANEL` + `FLAG_NOT_FOCUSABLE` 子窗口）。<br>在 `onApplicationCreate` / `onActivityResumed` 中切换 `"window"` 是安全的：内部会先剥离上一轮挂载再重新 `addView`，失败时自动回退 `"decor"` 而不会抛 `IllegalStateException` 崩宿主 |
| `:show()` / `:toBall()` / `:toMini()` / `:hide()` / `:rescue()` / `:rebuild()` / `:close()` | 运行时随时切换三态、急救置顶、重建或销毁 |

### 9.2 响应式状态、布局控件与修饰器

| API | 说明 |
| :--- | :--- |
| `Ui.state(defaultVal, [persistKey])` | 创建响应式状态，支持 `:get()`、`s()`、`:set(v)`、`:toggle()`、`:watch(fn)`、`:map(fn)`；传入 `persistKey` 自动读写 `SharedPreferences` |
| `Ui.Tab(title, fn)` / `Ui.Column(fn)` / `Ui.Row(fn)` / `Ui.Scroll(fn)` / `Ui.Card(fn)` | 作用域式零逗号嵌套布局容器 |
| `Ui.When(condOrState, fn)` | 响应式条件渲染槽，状态变化自动增删子树 |
| `Ui.Text(strOrState)` / `Ui.Button(strOrState, onClick)` | 文本与按钮（绑定 `Ui.state` 自动刷新） |
| `Ui.Switch(title, stateOrBool, [onChange])` | 自定义动画胶囊开关（双向绑定 `Ui.state`） |
| `Ui.Slider(title, stateOrNum, min, max, [step], [onChange])` | 带实时数值回显的滑块 |
| `Ui.Input(hint, [stateOrInit], [onChange])` | 文本输入框（`:text()` 读写文本） |
| `Ui.Divider()` / `Ui.Spacer(dp)` / `Ui.View(javaView)` | 分割线、占位间距与原始 Android `View` 挂载 |
| 通用修饰器 | `:padding(...)`、`:margin(...)`、`:size(w,h)`、`:width(w)`、`:height(h)`、`:fillWidth()`、`:fillHeight()`、`:weight(w)`、`:spacing(dp)`、`:bg(hex,r,bw,bh)`、`:border(w,hex,r)`、`:color(hex)`、`:textSize(sp)`、`:bold(b)`、`:gravity(g)`、`:alpha(v)`、`:visible(b)`、`:enabled(b)`、`:onClick(fn)`、`:view()` |

### 9.3 逆向专用组件、表声明逃生舱与快捷键急救

| API | 说明 |
| :--- | :--- |
| `Ui.HookSwitch(title, target, [persistKey])` | 一键开关统一绑定 `MemoryPatch`（`modify`/`restore`）、`Native`/`Java`/`Il2Cpp` `HookHandle`（`enable(bool)`，并自动读取 `isEnabled()`/`isApplied()` 同步初始开关状态）、`{ enable, disable }` / `{ on, off }` 表或 `function(bool)` |
| `Ui.ValueRow(title, getter, setter, [opts])` | 内置读/写/定时锁定（`opts.lockable`、`opts.interval`）的数值修改卡片 |
| `Ui.LogView([opts])` | 实时捕获 `Log.*` 与 `print` 日志环形缓冲区，自带关键字过滤、清屏与一键复制 |
| `Ui.ReplBox([opts])` | 面板内实时执行任意 Lua 表达式/语句并回显结果 |
| `Ui.layout(tbl, [viewsOut])` | 现代化 AndroLua 表声明逃生舱，同时支持 `Ui.*` 控件与原生 `Java.use(...)` View 类，自动按 `id` 收集控件并支持 `Ui.state` 绑定 |
| `Ui.toast(msg)` / `Ui.copy(text)` | 弹出短提示 / 复制到剪贴板 |
| `Ui.rescue()` / `Ui.setVolumeRescue(bool)` | 手动强制重载置顶所有悬浮窗 / 开关“连按两下音量键急救重载”机制（默认开启，450ms 窗口） |
| `Ui.setAntiFocus(bool)` | 开关扩展“抗焦点检测 Hook 盾”（默认 `false` 不注入 `Activity` 焦点 Hook 以防反 Hook 检测；若目标在弹输入法或 `"window"` 模式下检测失焦，可设为 `true` 拦截 `onWindowFocusChanged(false)` 与 `hasWindowFocus`） |
| `Ui.inspectView([cbOrOpts])` / `Ui.startInspector([cbOrOpts])` / `Ui.stopInspector()` / `Ui.isInspectorActive()` | 开启/停止三层专业屏幕控件吸管：`cbOrOpts` 支持回调或 `{ once, log, trackCreation, onSelect }`。<br>• **精准控制浮窗**：可拖拽移动，支持「父控件」「子控件」「上一个」「下一个」及同级/全局视图树遍历切换；<br>• **View 详情页**：展示 `class`/父类、`width`/`height`/`bounds`（含 `px/dp`）、`id`、`layoutRes`、`state`、`listenerInfo`、`padding`/`margin`、`text`/`textSize`/`textColor`、`hintColor` 等全量属性（点击任意行复制），并提供「移除控件」「隐藏/显示」「控件转图片 (PNG)」「复制 Hook 片段」「调用堆栈」；<br>• **调用堆栈**：支持拷贝、框架栈过滤，以及一键开启创建堆栈采集 |
| `Ui.trackViewCreation(bool)` / `Ui.isTrackViewCreationEnabled()` | 开关 `View.<init>` 创建调用栈追踪（默认关闭以保持零开销；开启后新建控件在吸管「调用堆栈」页展示完整创建栈，随 `Splyra.reset()` 自动关闭） |
| `Ui.InspectorButton([label], [opts])` | 悬浮面板内置“🎯 吸取控件”快捷按钮，点击后自动收起悬浮窗并启动控件吸管 |
| `Ui.close(id)` / `Ui.closeAll()` | 关闭指定或全部悬浮窗（`Ui.closeAll()` 同时停止活跃的控件吸管） |

### 9.4 独立模块设置页 (`Ui.Page`)

独立打包模块（`./splyra build`）采用**「约定优先、按需启动」**的混合设置页架构：

- **默认零开销信息页**：项目未声明 `page` 脚本时，LSPosed「模块设置」或桌面入口打开后由原生 Framework 渲染模块详情页（**完全不启动 LuaJIT**），实时展示 LSPosed 激活状态（框架名 / API 版本 / RemotePreferences 支持情况）、模块元数据及作用域目标快捷启动按钮。
- **自定义 Lua 设置页**：当项目中存在 `src/page.lua`（或 `splyra.json` 中 `"page"` / CLI `--page` 指定脚本）时，独立模块自身进程会以**纯 UI + 反射模式**按需启动 LuaJIT（不注入 Xposed Hook、不开启 REPL），并支持使用全部 `Ui` 控件构建全屏滚动设置页：

```lua
-- src/page.lua
local Ui  = require("Ui")
local Log = require("Log")

local god, spd

function onPageCreate(activity)
    -- persistKey 让状态跨进程/跨重启保留（详见下方「跨进程配置同步」）
    god = Ui.state(false, "god_mode")
    spd = Ui.state(1.0, "speed")

    Ui.Page(function()
        Ui.Text("模块设置"):textSize(20):bold(true)
        Ui.Card(function()
            -- 第三个参数是切换回调；省略也能渲染，但拿不到用户操作通知
            Ui.Switch("无敌模式", god, function(on)
                Log.i("settings", "god_mode ->", on)
            end)
            Ui.Slider("倍速", spd, 0.5, 5.0, 0.5, function(v)
                Log.i("settings", "speed ->", v)
            end)
        end)
    end):theme("dark"):accent("#58A6FF")
end
```

> `:theme()` / `:accent()` / `:bg()` 全部可省略，默认即 `theme="dark"`。页面顶层直接写 `Ui.Page(...)`（不定义 `onPageCreate`）同样可以挂载；定义 `onPageCreate(activity)` 是为了在挂载前初始化状态或拿到 `activity`。

| 特性 / 方法 | 说明 |
| :--- | :--- |
| `Ui.Page(contentFn)` | 将控件树渲染为全屏安全区自适应 `ScrollView`（自动处理 API 35+ 状态栏/导航栏 `WindowInsets`）；支持 `:theme(name)`、`:accent(hex)`、`:bg(hex)`、`:rebuild()` 链式调用。三个样式方法均可省略 |
| 页面生命周期回调 | 可选全局函数 `onPageCreate(activity)`、`onPageResume()`、`onPageDestroy()`；即使仅写顶层 `Ui.Page(...)` 也可直接挂载 |
| 跨进程配置同步 (`Ui.state`) | 模块设置页进程**先写本地** `SharedPreferences`（`splyra_ui_state.xml`，即时落盘），随后镜像写入 `XposedService.getRemotePreferences("splyra_ui_state")`；目标进程内的 `main.lua` 用相同 `persistKey` 读取时优先走框架同步的 RemotePreferences，缺失则回退本地。读取优先级按进程区分，避免 RemotePreferences 只读或未绑定服务时丢配置 |

#### 页面进程内可用的能力

页面脚本运行在**模块自身进程**，与注入目标进程的 `main.lua` 是两个不同的 LuaJIT 实例，但引擎模块注册完全一致。已实测可用：

| 能力 | 说明 |
| :--- | :--- |
| `require("utils.helper")` | 从内嵌 `assets/splyra_code.sly` 按 `package.loaders` 解析包内其余 `.lua` / `.luac` 模块 |
| `Bundle.loadDex("dex/xxx.dex")` | 从 `assets/splyra_res.sly` 释放到模块私有 `code_cache/splyra_bundle/<hash>/` 并用 `DexClassLoader` 加载，返回 `(ClassLoader, path)`；配合 `Java.use(name, loader)` 调用其中类 |
| `Bundle.loadSo("libxxx.so")` | 按 `Sys.abi()` 匹配 `libs/<abi>/` 下的 `.so`，`0755` 释放后 `dlopen`，返回可 `:call` / `:hook` 的 `Module` 对象 |
| `Log` / `Sys` / `Json` / `Crypto` / `Fs` | 与普通脚本一致，可直接使用 |

```lua
-- src/page.lua 中加载资源包内的 DEX / SO
local Bundle = require("Bundle")
local Java   = require("Java")

local cl = Bundle.loadDex("dex/plugin.dex")   -- 找不到/加载失败会抛错，需容错请 pcall
local Calc = Java.use("com.example.Calc", cl) -- 必须传入 loadDex 返回的 ClassLoader
local mod  = Bundle.loadSo("libplugin.so")
local r    = mod:call("add", "int32_t (*)(int32_t,int32_t)", 1, 2)
```

> **限制**：页面进程不注入 Xposed Hook，因此 `Java.use(...):hook(...)`、`Native.hook`、`Il2Cpp` 等需要注入环境的能力在设置页里不可用（调用会报错）。需要在设置页改行为时，通过 `Ui.state` 写配置，由目标进程的 `main.lua` 读取后执行 Hook。
>
> **不依赖 libxposed-api**：模块 UI 进程没有 LSPosed 注入的 ClassLoader，`UiBridge` / `JavaBridge` 已做类型隔离，不要在页面脚本里直接引用 `io.github.libxposed.api.*` 的类型。
