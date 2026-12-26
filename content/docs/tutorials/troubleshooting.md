---
title: "常见问题与排错"
description: "排查 Android 后台冻结器 do_freezer_trap 导致 eval 超时、logcat 单条截断、-r 与 eval -f 混淆、2 亿指令看门狗触发以及索引下标习惯差异。"
badge: "Tutorial · 05"
---

# 常见问题与排错

本页汇集实际逆向调试中最容易踩坑的场景与对应排查手段。

---

## 1. 目标切到后台后 `eval` / `repl` 超时（Android 后台冻结器 `do_freezer_trap`）

### 现象

在目标 App 处于后台、息屏或被系统限制时执行 `./splyra eval -p <pkg> "..."`，命令卡住并最终超时返回退出码 `1`，或连接 IPC 套接字无响应。

### 原因与解决

Android 12+（尤其是 MIUI / HyperOS / ColorOS 等深度定制 ROM）在应用退到后台后会触发内核 cgroup freezer（内核栈常见 `do_freezer_trap`），**整个目标进程的用户态线程（包括 Splyra 的 `@splyra_ipc_<processName>` 监听线程）被内核挂起**，自然无法响应任何 IPC 请求。

- **解决**：调试前先把目标 App 切回**前台亮屏**，或用 `adb shell dumpsys activity` / 系统开发者选项关闭对目标包的后台冻结限制，再重新执行 `eval` / `repl`。
- **排查确认**：运行 `./splyra doctor -p <pkg>` 检查 IPC 套接字是否存在。

---

## 2. 长日志、分片输出与高频异常折叠

### 通道容量与分片说明

当输出 `dump()`、Smali 反汇编、Protobuf 结构或内存 hexdump 时，三个通道的容量策略如下：

- **会话 `.log` 文件**：单文件上限 **16 MB**，直接通过 Linux syscall 实时落盘，**保留完整原文**。
- **Logcat**：单条上限 **3600 B**，超出时自动按换行边界**分片连续输出**（最多 64 片）。
- **UI `Ui.LogView()` 环形缓冲**：单条上限 **2048 B**（超出尾部附加 `... [truncated]`）；`print()` 使用动态缓冲（安全上限 `2 MB`）。
- **内嵌 NUL 字节**：原文含 `\0` 时会转义为字面量 `\0`，防止被 C 字符串提前截断。
- **Hook 回调异常折叠**：Java / Native Hook 回调内发生高频 Lua 异常时，前 3 次打印完整报错堆栈，第 4 次起自动进入折叠并每 5 秒（或每 1000 次）输出计数摘要，避免刷爆日志。

拉取或回顾完整历史会话日志：

```bash
./splyra logs show -p <pkg> -n 100
# 按关键字筛选退出回溯日志
./splyra logs show -p <pkg> -n 100 -g SplyraExit
# 或拉取全部会话日志到本地
./splyra logs pull -p <pkg> --all
```

### 崩溃定位与进程退出回溯（L1 / L2 / L3 & KPM）

- **L1（默认开启，低侵入）**：通过 Xposed Hook `Thread.dispatchUncaughtException` 只读记录未捕获 Java 异常栈与 `Caused by` 链到会话 `.log`，随后原样放行给 App 与系统崩溃流程。
- **L2（默认开启，零风险）**：Android 11+ 下次启动时自动通过 `ApplicationExitInfo` 回溯上次 `CRASH` / `CRASH_NATIVE` / `SIGKILL` / `LOW_MEMORY` 等退出原因，以 `[W/SplyraExit]` 或 `[I/SplyraExit]` 写入新会话日志（可用 `./splyra logs show -p <pkg> -g SplyraExit` 快速检索）。
- **L3（默认关闭，按需开启）**：遇到 Native 闪退时，可在脚本中显式调用 `Log.enableCrashCapture()`，通过独立 `sigaltstack` 无锁直写信号、`fault_addr`、寄存器与模块偏移到 `.log`（强反作弊目标可保持关闭以维持零 `sigaction` 暴露面）。
- **KPM 内核退出监控**：使用 Pure-KPM 代理模式时，可通过 `Kernel.watchExit()` / `Kernel.lastExits()` 无注入捕获目标进程的崩溃或强杀信号。

---

## 3. 修改脚本后执行 `-r` 但新 Lua 代码没有运行

### 现象

改完 `test.lua` 后执行 `./splyra -p <pkg> -s test.lua -r`，目标 App 没有重新执行新脚本逻辑。

### 原因与解决

`-r` 调用的是 LibXposed API 102 的**模块热重载**，设计用于**更新了 Splyra 模块 APK 后**让模块自身的新代码生效，它**不会**重新加载或重跑你的 Lua 脚本。

- **要在不重启 App 的情况下热跑新 Lua 代码**：请使用 `eval`：
  ```bash
  ./splyra eval -p <pkg> -f test.lua
  ```
- **要重新走 `onNativeInit` / `onPackageReady` 完整生命周期**：去掉 `-r` 进行冷重启：
  ```bash
  ./splyra -p <pkg> -s test.lua --no-log
  ```

---

## 4. `eval` 提示 `exceeded 200M Lua VM instructions`

### 现象

```text
eval aborted: exceeded 200M Lua VM instructions (possible infinite loop)
```

### 原因与解决

这不是连接断开或框架崩溃，而是 `eval` 内置的**死循环保护看门狗**生效（默认步长 100 万条、上限 200 次 ≈ 2 亿条 Lua VM 指令）。引擎中止死循环后会自动还原 JIT 与现有 Hook 状态，无需重启目标进程。

- 检查 `while` / `for` 循环条件或递归调用（例如在 Hook 回调内触发了自身 Hook 形成无限递归；Hook `libc` 函数时记得确认 `guard_libc` 或改用基于 syscall 的 `Fs` 模块）。

---

## 5. 推送提示不在作用域 / ABI 冲突

- **未在作用域内**：CLI 预检发现目标未勾选 LSPosed 作用域时会直接中止并提示运行 `./splyra scope add <pkg>`。
- **`.luac` ABI 位宽冲突**：开启 `-b` 编译字节码时，LuaJIT 的 FR2 字节码必须与目标进程位数（32/64 位）一致。不传 `--arch` 时 CLI 会自动匹配目标 ABI；若手动传错 `--arch 32` 到 64 位进程会被拒绝。
- **Tier 2 `--media` 通道无法被目标加载**：注意模块内的 SAF 授权页仅保存状态，CLI **不使用 SAF 投递**；无 Root 且 `adb shell` 无法写入 `/sdcard/Android/media/<pkg>/.splyra/` 时，请优先使用默认 Tier 1 `RemoteFile` 或显式 `--tmp`。

---

## 6. 0 起始与 1 起始下标速查表

在混合编写 Native、Java 与 Lua 代码时，极易混淆下标起点：

| 场景 | 下标起点 | 示例 |
| :--- | :--- | :--- |
| Java Hook 拦截参数 (`chain.args` / `param.args`) | **1 起始** | `chain.args[1]` 表示第 1 个 Java 形参 |
| `Native.attach` 寄存器/栈参 (`args[i]`) | **0 起始** | `args[0]`（非静态方法通常为 `this`）、`args:cstr(0)` |
| Java 数组 / `List` 访问 (`arr[i]`) | **0 起始** | `arr[0] .. arr[#arr - 1]` |
| 标准 Lua table / `ipairs` | **1 起始** | `entries[1]` |

---

## 7. Java 调用报错：`.` 与 `:` 混淆

- 访问 Java 类的静态字段、静态方法、实例字段、实例方法时，**一律使用 `.`**（如 `list.add("a")`、`Toast.makeText(...)`）。
- 若误写成 `list:add("a")`，会把 `list` 自身作为隐式第 1 个参数传给 Java 方法导致签名不匹配；底层防呆检测会给出明确报错提示。
- 只有调用 **Splyra 引擎元方法**（如 `:hook()`、`:overload()`、`:findMethod()`、`chain:proceed()`）时才使用 `:`。
