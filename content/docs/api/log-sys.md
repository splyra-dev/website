---
title: "Log 与 Sys 系统模块"
description: "3600B 自动分片 Logcat、早启动 16MB 会话持久化日志、L1 Java 异常 / L2 ApplicationExitInfo 退出回溯 / L3 按需 Native 崩溃捕获（Log.enableCrashCapture）、Hook 高频异常折叠，以及架构探测、主线程调度、后台异步与回溯 API。"
badge: "API · Log / Sys"
---
## 5. Log 模块 (`require("Log")`)

所有输出方法内部自带 `libc` 防递归守卫，并同时同步到 Logcat 与 REPL：

| 函数 | 说明 |
| :--- | :--- |
| `Log.v(...)` / `Log.d(...)` / `Log.i(...)` / `Log.w(...)` / `Log.e(...)` | 按对应日志等级输出多参数（自动 `tostring`，空格拼接） |
| `Log.setTag(tag)` / `Log.getTag()` | 设置/读取当前 Logcat Tag（长度 `1..63`，默认 `"Splyra"`） |
| `Log.getFile()` | 返回当前正在实时写入的会话日志文件路径（未启用或已关闭时返回 `nil`） |
| `Log.setFile(path_or_false)` | 手动切换日志输出文件路径，或传 `false`/`nil` 关闭本地文件写入 |
| `Log.dump(val, [opts_or_depth])` | 调用全局 `dump()` 并以 Debug 级别打印 |
| `Log.hex(ptr_or_bytes, [len=64])` / `Log.hexdump(...)` | 打印 16 字节/行经典 Hex + ASCII 转储（支持内存指针、Lua 字节串以及 Java `byte[]`/`ByteBuffer`，安全校验不可读地址） |
| `Log.hexString(ptr_or_bytes, [len=64])` | 仅返回格式化后的 hexdump 字符串（不自动打印），读取失败返回 `nil` |
| `Log.enableCrashCapture([opts])` | 按需启用 L3 Native 致命信号捕获（**默认关闭**）；`opts = { signals?: (string\|integer)[], trap?: boolean, maxFrames?: integer (0..16, 默认 8) }`；捕获后无锁直写当前 `.log`（含信号、fault_addr、PC/LR/SP/FP、寄存器与 `/proc/self/maps` 模块偏移）并恢复/转发原处理器至 `tombstoned` |
| `Log.disableCrashCapture()` | 关闭 Native 致命信号捕获并恢复此前保存的 `sigaction` 处理器，返回是否已执行关闭 |
| `Log.isCrashCaptureEnabled()` | 查询当前是否已启用 Native 致命信号捕获 |

> **自动会话日志持久化与异常/退出记录**：每次注入目标应用运行后，Splyra 会在引擎启动前（`onModuleLoaded` 提前同步建档，若不可写则在 `onPackageLoaded` / `onPackageReady` / `Application.onCreate` 自动重试）创建独立会话日志文件（优先 `/sdcard/Android/media/<pkg>/splyra_logs/YYYYMMDD_HHMMSS_pid<PID>.log`，不可写时回退 `dataDir/files/splyra_logs/`）。底层直接通过 Linux 系统调用实时落盘（防闪退丢日志且免疫 `libc.so` Hook 递归），并自动按时间顺序回放早启动日志；单目录最多保留最近 `30` 份历史日志，单文件上限 `16 MB`。
> - **L1（默认开启，低侵入）**：通过 Xposed Hook `Thread.dispatchUncaughtException`（不替换 `DefaultUncaughtExceptionHandler`）只读记录未捕获 Java 异常栈与 `Caused by` 链，无锁直写会话 `.log` 与 Logcat，随后原样放行给 App 与系统崩溃流程。
> - **L2（默认开启，零风险）**：Android 11+ 下次启动时自动通过 `ApplicationExitInfo` 回溯上次进程退出原因（`CRASH` / `CRASH_NATIVE` / `LOW_MEMORY` / `SIGNALED` / `ANR` / `FREEZER` 等、信号名与 PSS/RSS），以 `[W/SplyraExit]` 或 `[I/SplyraExit]` 写入新会话日志。
> - **L3（默认关闭，按需开启）**：`Log.enableCrashCapture()` 注册独立 `sigaltstack` + `SA_SIGINFO | SA_ONSTACK`（通过 Bionic `sigaction` / `libsigchain`，不抢 ART 空指针检测）；强反作弊目标可保持关闭以维持零 `sigaction` 暴露面。

### 5.1 长日志与内嵌 NUL 的处理约定

三个输出通道的容量不同，行为也不同，排查「日志显示不全」时按下表对照：

| 通道 | 容量 | 超限行为 |
| :--- | :--- | :--- |
| 会话 `.log` 文件 | 单文件 16 MB | **保留完整原文**，超限后停止写入并在末尾追加提示 |
| 环形缓冲（UI `Log` 面板） | 单条 2048 B | 截断并附加 `... [truncated]` |
| Logcat | 单条最大 3600 B | 超过 `3600 B` 时自动按换行边界分片连续输出（最多 64 片；全部原文同步写入会话 `.log` 文件） |

因此即便单条日志超过几 KB，也能直接在 Logcat 和会话日志文件中查看完整内容，完整会话历史仍可通过 `./splyra logs show -p <pkg>` 或 `logs pull` 取回。

`print()` 现改用动态缓冲（安全上限 `2 MB`），长文本与大对象在 REPL 和会话日志中均可完整输出，Logcat 同步自动分片。

**Hook 回调异常折叠**：Java / Native Hook 回调内若发生高频 Lua 异常，引擎按报错来源与堆栈前缀做节流：前 3 次打印完整报错，第 4 次提示进入折叠，之后每 5 秒（或每 1000 次）汇总输出一条计数摘要，避免刷爆日志或拖慢宿主。

**内嵌 NUL 字节**：字符串中出现 `\0`（例如从内存里读出的二进制数据）时，三个通道都会转义为字面量 `\0` 再输出，避免日志被 C 字符串语义提前截断。

---

## 6. Sys 模块 (`require("Sys")`)

| 函数 | 说明 | 返回值 |
| :--- | :--- | :--- |
| `Sys.os()` | 操作系统名（`"android"` / `"linux"`） | `string` |
| `Sys.arch()` | Frida 风格架构名（`"arm64"` / `"arm"` / `"x64"` / `"ia32"`） | `string` |
| `Sys.abi()` | Android ABI 名（`"arm64-v8a"` / `"armeabi-v7a"` / `"x86_64"` / `"x86"`） | `string` |
| `Sys.pointerSize()` / `Sys.pageSize()` | 指针字节宽度（`8`/`4`）与系统页大小 | `integer` |
| `Sys.pid()` / `Sys.tid()` / `Sys.uid()` | 当前进程 PID、当前线程 TID、UID | `integer` |
| `Sys.processName()` | 进程名（优先 `/proc/self/cmdline`，早期启动阶段自动回退到 Xposed `param.processName`） | `string` |
| `Sys.packageName()` | 主包名（去掉 `:subproc` 后缀） | `string` |
| `Sys.sdkInt()` | Android SDK API 版本号（宿主机返回 `0`） | `integer` |
| `Sys.prop(key, [default=""])` | 读取 Android 系统属性（`__system_property_get`） | `string` |
| `Sys.getenv(name)` | 读取环境变量 | `string \| nil` |
| `Sys.timeMs()` | 单调递增时钟毫秒数（`CLOCK_MONOTONIC`） | `integer` |
| `Sys.timeUs()` | 单调递增时钟微秒数（`CLOCK_MONOTONIC`） | `number` |
| `Sys.sleep(ms)` | 当前线程休眠（**休眠期间会自动释放全局 Lua 锁**，不阻塞其他线程 Hook 与 REPL；但仍勿在 Android 主线程阻塞休眠） | 无 |
| `Sys.async(fn, [delay_ms=0])` | 在独立 Bionic 后台线程延时后加锁执行 `fn()`（也可用 `Sys.setTimeout` 别名） | `boolean` |
| `Sys.onMain(fn)` | 通过 `Looper.getMainLooper()` 投递到 Android 主线程执行 | `boolean`（失败返回 `false, err`） |
| `Sys.backtrace([max=16])` | 基于当前线程 FP 链回溯调用栈 | `ResolvedAddr[]` |
| `Sys.lastError()` | 获取最近一次启动脚本 / `onNativeInit()` 的报错信息 | `string \| nil` |
