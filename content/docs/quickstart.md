---
title: "快速开始（5 分钟跑通第一个 Hook）"
description: "从环境自检 splyra doctor 到安装激活模块、编写首个 onPackageReady Hook，再到用 eval / repl 热调试的完整 5 分钟上手流程。"
badge: "Tutorial · 01"
---

# 快速开始（5 分钟跑通第一个 Hook）

Splyra 将 **Zig + LuaJIT** 的原生性能与 **LibXposed API 102** 的现代 Hook 模型结合在一起：写一份 Lua 脚本即可秒级热注入调试，也能随时一键打包为独立的 Xposed 模块 APK。

本教程带你在 5 分钟内跑通完整闭环：

1. 环境自检（`splyra doctor`）
2. 安装模块与配置 LSPosed 作用域
3. 编写并推送第一个 `onPackageReady` Hook
4. 使用 `eval` / `repl` 热调试（不重启 App 执行新代码）

---

## 第一步：环境自检 (`splyra doctor`)

确保 Android 设备已开启 USB 调试并接入 `adb`，且设备已激活 LSPosed（支持 LibXposed API 101/102）：

```bash
./splyra doctor
```

如果要针对特定目标包（例如 `com.demo.app`）检查目标 ABI、IPC 套接字与已部署脚本，加上 `-p`：

```bash
./splyra doctor -p com.demo.app
```

> **提示**：`-p` 支持动态模糊匹配（按「精确 → 末段精确 → 后缀 → 子串」在作用域与已安装列表中查找），例如 `-p notes` 会命中 `com.miui.notes`。如同时匹配多个候选，CLI 会列出清单并报错，此时改写完整包名即可。

结构化输出模式（适合 CI 或 AI 辅助排错）：

```bash
./splyra doctor --json | jq '.summary'
# {"ok": 7, "warn": 0, "fail": 0}
```

---

## 第二步：检查状态与加入作用域

查看当前 Splyra 模块状态、已配置作用域与已附加的运行进程：

```bash
./splyra info
```

将目标应用包名加入 LSPosed 模块作用域：

```bash
./splyra scope add com.demo.app
```

确认作用域列表中已包含目标应用：

```bash
./splyra scope list
```

> **安全预检机制**：使用 `-s` 或 `push` 推送脚本时，CLI 会在执行 `am force-stop` **之前**先校验「目标是否已安装」与「是否在 LSPosed 作用域内」。未通过时直接中止并返回退出码 `1`，防止误杀进程或残留脚本。

---

## 第三步：编写第一个 Hook 脚本

新建 `hello.lua`。在 Splyra 中，**`onPackageReady(param)` 是最常用的 Java Hook 主入口**：此时应用的最终 `ClassLoader` 已就绪，**不需要**像传统框架那样套一层 `Java.perform`，也**不需要**手写 `isFirstPackage` 判断：

```lua
local Java = require("Java")
local Log  = require("Log")
local TAG  = "[first-hook]"

function onPackageReady(param)
    Log.i(TAG, "attached pkg =", param.packageName)

    local ok, err = pcall(function()
        local Activity = Java.use("android.app.Activity")

        -- 黄金铁律：`.` 访问 Java 成员，`:` 调用 Splyra 引擎方法
        Activity.onResume:hook(function(chain)
            local act = chain.thisObject
            Log.i(TAG, "onResume ->", act.getClass().getName())
            return chain:proceed()
        end)
    end)

    if not ok then
        Log.e(TAG, "hook failed:", err)
    end
end
```

### 牢记两条核心语法铁律

1. **`.` 属于 Java 世界，`:` 属于 Splyra 引擎世界**
   - `act.getClass().getName()`、静态字段读写、方法调用都用 `.`
   - `Activity.onResume:hook(...)`、`chain:proceed()`、`cls:findMethod(...)` 等 Splyra 元能力都用 `:`
2. **注意下标约定**：在 Java Hook 的 `chain.args[1]` 中采用 Lua 标准的 **1 起始下标**；而在 `Native.attach` 寄存器参数 `args[0]` 与 Java 数组 `arr[0]` 中采用 **0 起始下标**。

推送脚本并重启目标应用（推荐配合 `--no-log` 自己过滤日志，或直接跟日志）：

```bash
# 方式 A：推送 + 重启 + 自动跟日志
./splyra -p com.demo.app -s hello.lua

# 方式 B：推送 + 重启后手工筛选 Splyra Tag 日志（推荐）
adb logcat -c
./splyra -p com.demo.app -s hello.lua --no-log
adb logcat -s Splyra
```

> **加速冷启动**：加上 `-b` 参数，宿主机 LuaJIT 会先将脚本编译为 `.luac` 字节码再推送，CLI 会自动匹配目标进程的 32/64 位 ABI。

---

## 第四步：不重启 App 热调试 (`eval` 与 `repl`)

修改逻辑时，无需每次都强杀重启 App。Splyra 在每个已附加的宿主进程内启动了按进程名隔离的**抽象域 Unix 套接字** `@splyra_ipc_<processName>`（**彻底不监听 TCP `27042` 端口**，有效避开反 Frida 端口扫描）：

### 单次表达式或文件求值 (`eval`)

```bash
# 直接执行 Lua 表达式
./splyra eval -p com.demo.app "return require('Sys').pid(), require('Sys').abi()"

# 改完本地脚本后直接向运行中进程热执行（注意：不是 -r）
./splyra eval -p com.demo.app -f hot_patch.lua

# AI / 脚本自动化推荐单行 JSON 输出
./splyra eval --json -p com.demo.app "return 1 + 1"
```

> **2 亿指令死循环保护**：`eval` 执行期间会自动挂载指令计数看门狗（约 2 亿条 Lua VM 指令）。如果意外写出 `while true do end`，引擎会在 1~2 秒内安全中止并提示 `eval aborted: exceeded 200M Lua VM instructions (possible infinite loop)`，随后自动恢复 JIT 与原有 Hook 状态。

### 进入交互式终端 (`repl`)

```bash
./splyra repl -p com.demo.app
```

进入 REPL 后可以使用内置指令：

- `.file <path>`：加载并执行本地 Lua 文件
- `.log [n]`：查看最近 `n` 条会话日志
- `.reload [pkg]`：触发模块热重载
- `.help` / `.exit`：帮助与退出

---

## 下一步推荐阅读

- [多文件工程与资源加载](/docs/tutorials/project-and-bundle) — 使用 `splyra init`、`require()` 与 `Bundle.loadDex/loadSo`
- [打造图形界面（悬浮球 & 设置页）](/docs/tutorials/ui-and-settings) — 零权限 `Ui.Overlay` 与独立模块 `Ui.Page`
- [打包发布独立 Xposed 模块 APK](/docs/tutorials/build-apk) — 一条 `splyra build` 无需 Gradle 生成独立模块
- [Splyra API 一页速查表](/docs/cheatsheet) — 常驻参考索引
