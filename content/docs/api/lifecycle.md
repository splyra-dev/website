---
title: "生命周期与全局函数"
description: "LibXposed API 102 多阶段入口回调（onNativeInit / onPackageLoaded / onPackageReady / onPageCreate）、dump() 与全局 Splyra 会话注册表（Soft Reset / hooks / unhookAll / runtimeMode / plugins / loadPlugin）。"
badge: "API · Lifecycle"
---
## 1. 快速开始与脚本生命周期

Splyra 对应 LibXposed API 102 将 Native 与 Java 入口按实际加载阶段彻底拆开，按需定义对应全局回调即可：

| 入口回调 | 触发时机 | 参数 | 典型用途 |
| :--- | :--- | :--- | :--- |
| `onNativeInit()` | `onModuleLoaded`（进程最早阶段） | 无 | `Kernel` 反检测/Syscall 规则、`Native.onLoad`、`Native.hook`、`Il2Cpp.perform` |
| `onPackageLoaded(param)` | 主包 `onPackageLoaded`（默认 ClassLoader 已就绪、`AppComponentFactory` 之前，仅主包触发一次） | `{ packageName, isFirstPackage, defaultClassLoader, classLoader, appInfo }` | 壳/自定义 `AppComponentFactory` 拦截、早期系统类 Hook |
| `onPackageReady(param)` | 主包 `onPackageReady`（应用最终 `ClassLoader` 已就绪，仅主包触发一次；副包/插件包如 MIUI `contentcatcher` 走可选 `onSubPackageReady`） | `{ packageName, isFirstPackage, classLoader, defaultClassLoader, appInfo, appComponentFactory }` | **最常用 Java Hook 主入口**，直接 `Java.use(...)` 无需 `Java.perform` 或手写 `isFirstPackage` 判断 |
| `onApplicationCreate(app)` | `Application.onCreate()` 执行后 | `app`（`JavaInstance`） | 读取 `Context`/资源、初始化 UI 悬浮窗 |
| `onSystemServerStarting(param)` | `onSystemServerStarting`（仅系统进程） | `{ packageName = "android", classLoader }` | `system_server` 服务层 Hook |
| `onSubPackageReady(param)` | 副包/插件包（如 MIUI `contentcatcher`）加载完成；主包走 `onPackageReady` | 与 `onPackageReady` 相同 | 副进程/插件包内的 Java Hook |
| `onPageCreate(activity)` | 独立模块打开设置页且存在 `page` 脚本时 | `activity`（`JavaInstance`） | 初始化设置页自定义状态或额外窗口配置 |
| `onPageResume()` / `onPageDestroy()` | 独立模块设置页前后台切换 / 销毁 | `activity`（`JavaInstance`） | 刷新设置页状态或释放页面资源 |

```lua
local Native = require("Native")
local Java = require("Java")
local Log = require("Log")

-- Native 阶段入口
function onNativeInit()
    Native.onLoad("libtarget.so", function(mod)
        mod:hook("check", "int (*)(void*)", function(orig, arg)
            return 1
        end)
    end)
end

-- Java 阶段入口（ClassLoader 已就绪，无需 Java.perform 包装，也无需判断 isFirstPackage）
function onPackageReady(param)
    local User = Java.use("com.game.UserInfo")
    User.isVip:replaceReturn(true)
end
```

- 全局 `print(...)` 已重绑定：同时输出到 Android Logcat（Tag `Splyra`）以及当前 REPL 会话输出，并在内部开启 `libc` 防递归守卫。
- 脚本若在加载阶段或 `onNativeInit()` 中发生报错，错误信息可通过 `Sys.lastError()` 读取，且进入 `./splyra repl` 时会自动提示。

> 提示：`splyra` 命令行工具的完整参数说明请查阅 [CLI 命令行参考](/docs/cli)。

---

## 3. 全局函数

### `dump(value, [opts_or_depth]) -> string`
将任意 Lua 值（table、数组、嵌套表、`Module`、`Ptr`、字符串等）格式化为带缩进、键排序及循环引用检测的字符串。
- `opts_or_depth`：传数字表示最大递归深度（默认 `6`），或传配置表 `{ depth = 4, indent = 2 }`。

```lua
local s = dump({ a = 1, arr = { 10, 20, 30 }, mod = Native.module("libc.so") })
print(s)
```

### 全局会话注册表与热重载 (`Splyra`)
引擎自动把 `Java`、`Native`（含 `hook`/`attach`/`gotHook`/`hookRegisterNatives`）、`Il2Cpp`（`hookVTable`）、`MemoryPatch` 与 `Ui.Overlay` 收入全局 `Splyra` 会话表：
- `Splyra.hooks() -> table[]`：列出所有活跃条目（`{ id, kind, target, enabled }`）
- `Splyra.unhookAll() -> integer`：永久摘除所有活跃 Hook 并返回数量
- `Splyra.onReset(fn)`：注册自定义清理函数（在下次 `Soft Reset` 时优先执行）
- `Splyra.reset() -> { hooks, patches, overlays, onLoads }`：执行一次 **Soft Reset**（取消挂起 `Sys.async`、`Native` `onLoad` 监听、全部活跃 Hook、已应用 `MemoryPatch`、打开中的 `Ui.Overlay`、用户模块缓存与生命周期回调，并按注册逆序触发外部插件 `register_reset_cb`）
- `Splyra.runtimeMode() -> "inject" | "sandbox"`：返回当前运行时模式（注入目标进程为 `"inject"`，宿主本地实验室为 `"sandbox"`）
- `Splyra.plugins() -> SplyraPluginInfo[]`：列出预置及已加载的原生插件信息（`moduleName`, `pluginId`, `version`, `abiVersion`, `loaded`, `available`, `installed`, `source`, `path`, `error`）
- `Splyra.loadPlugin(modName, [explicitPath]) -> table`：按模块名（如 `"Emu"` / `"Dummy"`）或显式 `.so` 路径懒加载原生 C ABI 插件；未安装或加载失败时返回安全降级桩表（`mod.isAvailable() == false`）
- `Splyra.reloadScript(code, [chunkName])` / `Splyra.reloadProject(filesTbl, [entry])`：`splyra watch` 底层调用的增量热重载原语
