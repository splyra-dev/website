---
title: "Kernel 内核桥接模块 (splyra-kpm)"
description: "独立 APatch KernelPatch 模块 splyra_bridge.kpm：路径/Maps/FD/Uname 伪装、Syscall 追踪/setArgs/traceNet、无痕 COW 补丁、ARM64 硬件断点 watchHw、do_exit 退出监控（watchExit / lastExits）与免注入 Pure-KPM 代理模式。"
badge: "Plugin · KPM"
---
> **独立扩展模块 (`splyra-kpm`)**：`Kernel` 模块的内核侧组件 `splyra_bridge.kpm` 由独立仓库 [splyra-dev/splyra-kpm](https://github.com/splyra-dev/splyra-kpm) 维护与分发，预编译产物与 `SHA256SUMS.txt` 可从 [GitHub Releases](https://github.com/splyra-dev/splyra-kpm/releases) 获取。
>
> 源码构建支持 `python3 kpm/build.py clean all` 或 `make -C kpm clean all`；用户态与内核态共享的 MIT 协议契约位于 `include/splyra_kpm_abi.h`（`SPLYRA_KPM_ABI_VER = 1`）。

## 12. Kernel 模块 (`require("Kernel")`)

基于 KernelPatch 常驻桥接模块 `splyra_bridge.kpm`（v0.7.0+）的内核级反检测与系统调用引擎（当前仅限 `arm64-v8a`，需设备通过 APatch 加载配套 `splyra_bridge.kpm` 并在 Splyra 设置中开启 Root 模式）。相比用户态 Hook，它直接工作在 Linux 系统调用与进程页表上下文中，可直接捕获/伪装加固二进制里的内联 `svc #0` 系统调用且不触碰目标 `.text` 段字节。

### 12.1 授权握手、时机、并发上限与独立打包降级

- **零 SuperKey 自动授权**：在 Splyra 设置页开启 Root 模式后，无论是 App 内部署还是通过 `./splyra -p <pkg> -s / -P / push / resume` 推送，Splyra 都会通过 `libsu` `RootService` 向 `splyra_bridge.kpm` 申请目标包 UID 的随机 64 位 Session Token，并写入由 LSPosed 框架托管的 RemoteFile（`splyra_kp_token_<pkg>`）；脚本启动前 `SplyraModule` 会自动完成注入，`Lua` 中可直接调用 `Kernel.isAvailable()`。
- **进程生命周期隔离**：从目标进程注册的所有规则、策略与事件 RingBuffer 默认绑定当前 `TGID`；在 `Splyra.reset()`、CLI `scripts clear`、`Kernel.clear()` 或目标进程退出时（内核 `do_exit` Hook），所有规则与内存自动回收清理，不会污染系统或其它进程。
- **调用时机与搭配使用**：
  - `hidePath` / `redirectPath` / `hideMaps` / `hideFd` / `spoofUname` / `hideTracerPid` / `blockPtrace` / `blockSelfKill` / `traceSyscall` / `hookSyscall` 不依赖 `.so` 加载，**越早越好**：建议直接写在脚本顶层或 `onNativeInit()` 内（运行在 `onModuleLoaded` 最早阶段，早于 `Application` 与多数业务 `.so` 初始化）。
  - `readMem` / `writeMem` / `patchBytes` / `patchHex` / `nop` / `retBool` / `retInt` / `scanMem` / `watchHw` 依赖目标虚拟地址，需等对应 `.so` 映射进内存后在 `Native.onLoad("libxxx.so", function(mod) ... end)`（或 REPL）中调用。
  - `Kernel` 可与 `Native` / `Java` / `Ui.HookSwitch` 自由搭配使用：`ev.pc` / `ev.lr` 可直接传入 `Native.resolve()`，全部规则句柄与 `Kernel.patch*`/`nop`/`retBool`/`retInt` 补丁句柄均兼容 `Ui.HookSwitch`（同一地址避免同时混用 `Native.patchHex` 与 `Kernel.patch*` / `Kernel.writeMem`）。
- **多应用并发与内核资源上限**：KPM 按 `uid + owner_tgid` 隔离，**支持多个目标应用同时启动运行**；全局静态槽位池上限如下：
  - 并发授权会话：最多 **16** 个不同 UID（`MAX_SESSIONS`）；并发异步事件 RingBuffer：最多 **8** 个进程（`MAX_EVENT_RINGS`，每环容量 **512** 条、`pollEvents` 单次上限 **64** 条、`str` 最长 **255** 字节保留尾部）；
  - 全局规则池：`hidePath` **64** 条、`redirectPath` **32** 条、`hideMaps` **32** 条、`hideFd` **32** 条、`spoofUname` **16** 条、策略 **32** 项、`traceSyscall`/`hookSyscall` **64** 条、`watchHw` 每进程 **16** 条规则 / 全局 **256** 个线程绑定（单线程受 ARM64 硬件调试寄存器限制约 4 执行断点 + 4 观察点）、单次 `readMem`/`writeMem` 上限 **256 KiB**、`setRegs` 单条最多 **4** 个寄存器。
- **独立打包模块（Standalone APK）降级行为**：独立 Xposed 模块默认不注入 KPM Token，但 `require("Kernel")` 不会抛错：`Kernel.isAvailable()` 返回 `false`，其余 `Kernel.*` 接口优雅返回 `(nil, "Kernel session token not set ...")` 而不会崩溃。请务必先判断 `if Kernel.isAvailable() then ... end`，不要在未检测时直接 `assert(...)`，即可让同一份脚本兼容独立模块与调试环境。

| API | 说明 | 返回值 |
| :--- | :--- | :--- |
| `Kernel.isAvailable()` | 检测配套 `splyra_bridge.kpm` 是否已加载且当前进程已完成授权握手 | `boolean` |
| `Kernel.ping()` | 探测内核桥接模块版本、`kpver` 及当前 `uid`/`tgid` | `string \| nil, err` |
| `Kernel.diag()` | 查询内核诊断信息：`version`/`kpver`/`hwbpMode`/`brpSlots`/`wrpSlots`/`mdscrEl1`/`hooks`（含 `openat2`/`faccessat2`/`statx`/`inotify`/`uname` 状态）及最近 32 条环形日志 `logs`（`v0.7.0+`） | `table \| nil, err` |
| `Kernel.setToken(hexStrOrNum)` / `Kernel.getToken()` | 手动覆盖或读取当前会话 64 位十六进制 Token（一般无需手动调用；传 `nil` 清空） | `boolean, [err]` / `string \| nil` |
| `Kernel.listRules()` | 查看当前进程/UID 的全部活跃隐藏/重定向/Maps/FD/Uname/策略/Syscall 规则与命中次数 | `string \| nil, err` |
| `Kernel.clear([opts])` | 清空当前进程在内核态与本地的全部规则、策略与回调引用；传 `{ allUid = true }` 时一并清空同 UID 其它进程与 UID 持久规则 | `integer \| nil, err` |

- **进程与 UID 双作用域（多进程 / Termux 子 Shell）**：从目标进程注册的规则默认绑定当前 `TGID`（`scope = "process"`），进程退出或 `Kernel.clear()` 时自动回收。若目标是多进程应用（WebView / 独立安全检测进程）或需要在 Termux 中同时作用于 `bash` / `uname` 等子进程，可在规则接口传入 `{ scope = "uid" }`（或 `{ allUid = true }`），使规则对该 UID 全部进程生效；卸载时调用 `h:unhook()` 或 `Kernel.clear({ allUid = true })` 即可。

### 12.2 文件路径伪装、Maps 过滤与反反调试策略

所有路径、Maps、FD/Uname 伪装与反调试策略 API 均返回统一 `HookHandle`（支持 `:enable([bool])`、`:isEnabled()`、`:unhook()`、`:isUnhooked()`，可直接传给 `Ui.HookSwitch` 一键开关；多数均支持可选 `{ scope = "uid" }` / `{ allUid = true }`）：

| API | 说明 | 返回值 |
| :--- | :--- | :--- |
| `Kernel.hidePath(pattern, [opts])` | 在内核 Syscall 层（`openat`/`openat2`/`faccessat`/`faccessat2`/`newfstatat`/`statx`/`readlinkat`/`inotify_add_watch`/`getdents64`）隐藏路径与目录枚举项；`opts = { scope = "uid" }` 可全 UID 生效 | `handle \| nil, err` |
| `Kernel.unhidePath(pattern)` | 按子串移除路径隐藏规则，返回移除数量 | `integer \| nil, err` |
| `Kernel.redirectPath(fromPattern, toPath, [opts])` | 命中 `fromPattern` 时在内核态将路径参数替换为 `toPath`（涵盖 `statx` / `inotify_add_watch`），且自动记录原始路径以便 `readlinkat("/proc/*/fd/<fd>")` 返回真实来源路径而非伪造目标路径（`v0.7.0+`） | `handle \| nil, err` |
| `Kernel.unredirectPath(fromPattern)` | 按 `fromPattern` 移除路径重定向规则，返回移除数量 | `integer \| nil, err` |
| `Kernel.hideMaps(keywordOrList, [opts])` | 实时剔除目标读取 `/proc/self/maps`（含 `smaps`、`mountinfo`、`mounts` 及 `/proc/<tgid>/maps`）中匹配关键字的行；支持单字符串或数组，可与 `openat` 通用 Syscall 规则安全共存 | `handle \| nil, err` |
| `Kernel.unhideMaps(keyword)` | 移除指定 `maps` 过滤关键字 | `integer \| nil, err` |
| `Kernel.hideFd(pattern, [opts])` | 隐藏目标路径匹配 `pattern` 的 `/proc/*/fd/<n>` 目录项与 `readlinkat("/proc/*/fd/<n>")` 符号链接（返回 `-ENOENT`，`v0.7.0+`） | `handle \| nil, err` |
| `Kernel.unhideFd(pattern)` | 按匹配子串移除 FD 隐藏规则，返回移除数量（`v0.7.0+`） | `integer \| nil, err` |
| `Kernel.spoofUname(opts)` | 拦截 `__NR_uname` 并篡改 `utsname` 字段：`opts = { sysname, nodename, release, version, machine, scope? }`（每项最多 64 字节；传 `scope = "uid"` 可同步作用于同 UID 子进程，`v0.7.0+`） | `handle \| nil, err` |
| `Kernel.hideTracerPid([enabled], [opts])` | 实时将读取 `/proc/*/status` 返回的 `TracerPid` 改写为 `0`（默认 `true`），支持 `{ scope = "uid" }`，可与 `openat` 通用 Syscall 规则共存 | `handle \| nil, err` |
| `Kernel.blockPtrace([enabled], [opts])` | 拦截内联/直调 `ptrace` 反调试探测（`PTRACE_TRACEME` 伪装返回 `0`，`ATTACH`/`SEIZE` 返回 `-EPERM`），支持 `{ scope = "uid" }` | `handle \| nil, err` |
| `Kernel.blockSelfKill([enabled], [opts])` | 拦截针对自身的致命信号（`kill`/`tkill`/`tgkill`）及非零 `exit_group`；`opts = { blockExitGroup = true, scope = "uid" }` | `handle \| nil, err` |
| `Kernel.getPolicies()` | 返回 `{ hideTracerPid, blockPtrace, blockSelfKill, blockExitGroup }` 当前生效策略位图 | `table \| nil, err` |

### 12.3 通用 Syscall 追踪/拦截引擎与 RingBuffer 监控

| API | 说明 | 返回值 |
| :--- | :--- | :--- |
| `Kernel.syscallNr(name)` / `Kernel.syscallName(nr)` | 常用 ARM64 系统调用名与编号互转 | `integer \| nil` / `string \| nil` |
| `Kernel.traceSyscall(nrOrNames, [cb], [opts])` | 异步 RingBuffer 追踪指定或一组 Syscall（直接捕获内联 `svc #0`）；支持同号挂载多条独立过滤/追踪规则；`opts = { match, strArg, matchArg, matchVal, scope? }` | `handle \| nil, err` |
| `Kernel.hookSyscall(nrOrName, opts)` | 通用声明式 Syscall 拦截/篡改；`opts = { match, strArg, matchArg, matchVal, setArgs, skip, ret, setRet, trace, onMatch, scope? }`；`setArgs` 可按 0 起始寄存器索引静态替换 `x0..x5`，且可单独使用而不产生事件；支持 `AT_FDCWD = -100` 等有符号 32 位负值 `matchVal` 匹配 | `handle \| nil, err` |
| `Kernel.traceNet([callback], [opts])` | 组合追踪 `socket` / `connect` / `sendto` / `recvfrom`；回调收到原始 syscall 事件及 `x0..x5`，不自动解析/复制 sockaddr 或网络负载。支持 `matchArg`/`matchVal` 数值过滤；显式传入 `match` 或 `strArg` 会返回说明性错误（这四个 syscall 没有可安全作为 C 字符串读取的默认参数） | `handle \| nil, err` |
| `Kernel.redirectConnect(fd, sockaddrPtr, sockaddrLen)` | 对指定 fd 的 `connect` 静态替换 sockaddr 指针与长度；缓冲区必须是当前目标进程内有效且在规则存活期内稳定的地址（可由 LuaJIT FFI 持有），不会复制地址内容 | `handle \| nil, err` |
| `Kernel.pollEvents([maxCount])` | 非阻塞拉取当前进程 RingBuffer 事件数组。省略或传 `nil` 默认拉取最多 `64` 条；传参必须为 `1..64` 的有限整数，非法/越界返回 `nil, err` | `Event[] \| nil, err` |
| `Kernel.ringStats()` | 查询当前进程与 UID 持久事件 RingBuffer 的状态 `{ dropped, pending, capacity }`（容量固定 `512`） | `table \| nil, err` |

- **网络 API 边界**：`traceNet` 当前只做四类 syscall 的异步原始参数观测，可用 `matchArg`/`matchVal` 数值过滤；由于这些 syscall 的参数是整数、指针或二进制缓冲区，显式传入 `match` 或 `strArg` 会返回说明性错误（需要字符串过滤时请改用 `traceSyscall` 选择具有 C 字符串参数的 syscall）。不缓存/解码 sockaddr，也不捕获数据包负载；`redirectConnect` 只替换 `connect` 的 sockaddr 指针/长度，调用方必须提供目标进程内持续有效的结构体缓冲区。它不是通用 socket 层代理，也不支持自动 DNS/IPv4/IPv6 构造。
- **参数改写与多规则语义**：`hookSyscall(..., { setArgs = { [0] = value, [1] = value } })` 在 syscall 原函数执行前改写 ARM64 `x0..x5`；键为 0 起始参数索引，值可为整数、`Ptr`、或十进制/`0x` 字符串。仅对静态值生效，**不会同步调用 Lua**；字符串/结构体指针指向的数据不会自动复制或改写。多个匹配规则按规则槽位顺序应用，同一参数由最后一条设置该参数的规则获胜。`setArgs` 可作为唯一动作注册；除非另外设置 `trace = true` 或 `onMatch`，纯改写规则不会写入事件。它使用新增 ABI 命令 26，旧命令 12 的布局不变；旧 KPM 不支持此能力时会返回错误。同一 `nr` 下挂载多条规则时，所有匹配规则都会累计 `hits`；每条启用 `trace` / `onMatch` 的规则独立投递事件。
- **`Event` 结构字段**：`seq`、`tsNs`、`ruleId`、`kind`（`"trace"` / `"hook"`）、`nr`、`name`、`uid`、`tgid`、`tid`、`args`（1 起始数组 `[1]..[6]`）、`regs`（按名访问 `{ x0..x5, sp, lr, pc }`）、`pc`（`Ptr`，`svc #0` 后返回地址，可直接传给 `Native.resolve(ev.pc)` 溯源暗桩偏移）、`lr`（`Ptr`）、`sp`（`Ptr`）、`ret`、`skipped`、`hasRet`、`str`（可选，最长 255 字节，超长路径自动保留 `...` 结尾文件名）。注：`matchArg` / `strArg` 传参为 **0 起始**（`0..5` 对应 `x0..x5`），`ev.args` 为 Lua **1 起始**（`[1]..[6]`），推荐优先读取 `ev.regs.x0..x5` 避免混淆。
- **句柄切换与开关联动**：`traceSyscall` / `hookSyscall` / `watchHw` 返回句柄同样实现 `:enable([bool])`、`:isEnabled()`、`:unhook()`、`:isUnhooked()`；其中 `:enable(false)` 临时静音但不释放规则槽位，适合直接绑定 `Ui.HookSwitch`。

```lua
local Kernel = require("Kernel")
local Native = require("Native")

function onNativeInit()
    if not Kernel.isAvailable() then return end

    -- 1) 反检测与反反调试组合（放在 onNativeInit/顶层尽早生效，均返回统一 HookHandle）
    Kernel.hidePath("frida")
    Kernel.hideMaps({ "frida", "lsposed", "libsplyra", "magisk" })
    local tracerH = assert(Kernel.hideTracerPid(true))
    Kernel.blockPtrace(true)
    Kernel.blockSelfKill(true)
    -- 支持绑定悬浮窗开关：Ui.HookSwitch("伪装 TracerPid", tracerH)

    -- 2) 同一系统调用挂载多条独立条件追踪/拦截规则（支持 AT_FDCWD=-100 与 Native.resolve(ev.pc) 溯源）
    Kernel.traceSyscall("openat", function(ev)
        local loc = ev.pc and Native.resolve(ev.pc)
        print(string.format("[SC %s] str=%s from=%s ret=%d",
            ev.name or tostring(ev.nr), tostring(ev.str), tostring(loc or ev.pc), ev.ret))
    end, { matchArg = 0, matchVal = -100 })

    Kernel.hookSyscall("openat", { match = "su", skip = true, ret = -2 })

    -- 网络追踪会返回原始寄存器参数；sockaddr 指针只在原 syscall 时有效，建议即时 Kernel.readMem
    Kernel.traceNet(function(ev)
        print("net syscall", ev.name, ev.args[1], ev.args[2], ev.args[3])
    end)
    -- 静态改写数值/指针参数；如需替换字符串内容，须另行准备目标进程可读的缓冲区
    -- Kernel.hookSyscall("openat", { match = "su", setArgs = { [0] = -100 } })

    -- 3) 监控异步 RingBuffer 积压与丢包
    local st = Kernel.ringStats()
    if st and st.dropped > 0 then
        print("ring dropped:", st.dropped, "pending:", st.pending)
    end
end
```

### 12.4 无痕内存读写、COW 热补丁、特征码扫描与 ARM64 硬件断点

基于内核 `access_process_vm` / `access_remote_vm`（`FOLL_FORCE`）与 `register_user_hw_breakpoint` + `perf_event_output_forward` / `perf_bp_event` Hook（`splyra_bridge.kpm` v0.7.0+），不经过 `ptrace`、不打开 `/proc/pid/mem`、也不调用 `mprotect`（`/proc/maps` 仍保持 `r-xp`）即可完成内存读写、COW 静默热补丁、受保护段特征码扫描与硬件断点/观察点监控。

| API | 说明 | 返回值 |
| :--- | :--- | :--- |
| `Kernel.readMem(addr, len, [opts])` | 无痕读取用户态内存（`len` 范围 `1..262144`，携带 `FOLL_FORCE` 可读隐藏/保护页）；`opts = { pid }`（默认当前进程，非 Root 限同 UID 进程） | `string \| nil, err` |
| `Kernel.writeMem(addr, data, [opts])` | 无痕写入用户态内存（支持 Lua 字符串、Java `byte[]`、`ByteBuffer`，写后自动 `flush_icache_all`）；`opts = { pid, force = true }`，开启 `force` 可走 COW 写 `.text` 只读页且 `/proc/maps` 仍保持 `r-xp` | `integer \| nil, err` |
| `Kernel.patchBytes(addr, bytes, [opts])` / `Kernel.patchHex(addr, hexStr, [opts])` | 基于 `readMem` 备份原字节 + `writeMem(force=true)` COW 写入的无痕热补丁语法糖（`1..64` 字节，`opts = { pid, force = true, apply = true }`）。**注意区分格式**：`patchBytes` 接收**原始二进制字节**（如 `"\x1f\x20\x03\xd5"` / `byte[]`；若传 `"4142"` 会按 ASCII 写入），十六进制文本请用 `patchHex(addr, "1F 20 03 D5")`；返回句柄同时实现 `MemoryPatch`（`:modify()`/`:restore()`/`:isApplied()`）与 `HookHandle`（`:enable([bool])`/`:isEnabled()`/`:unhook()`/`Splyra.reset()` 自动还原）（`v0.7.0+`） | `patch \| nil, err` |
| `Kernel.nop(addr, [count=1], [opts])` / `Kernel.retBool(addr, [val=true], [opts])` / `Kernel.retInt(addr, val, [opts])` | 常用 ARM64 无痕 COW 补丁快捷构造器：`nop`（`1..16` 条）、`retBool`、`retInt`（32 位整数），均不触发 `mprotect` 且兼容 `Ui.HookSwitch` 与 `Splyra.reset()` 自动还原（`v0.7.0+`） | `patch \| nil, err` |
| `Kernel.scanMem(pattern, [opts])` / `Kernel.scanMem(moduleName, pattern, [opts])` | 基于内核 `FOLL_FORCE` 页表读取的 IDA 通配符扫描器（支持 `??`/`?`，最长 128 字节）；`opts = { module, start, endAddr, size, perms, pid, limit = 64 }`（`limit` 上限 1024）。未指定 `perms` 时连同 `---p` 保护段一并扫描且跳过未映射空洞不崩溃（`v0.7.0+`） | `Ptr[] \| nil, err` |
| `Kernel.watchHw(addr, [opts], [cb])` | 安装 ARM64 硬件断点/观察点并自动完成单步重装；`opts = { mode = "x"\|"w"\|"r"\|"rw", size = 1\|2\|4\|8, tid = 0, allThreads = false, once = false, setRegs = { x0 = ..., pc = "lr" }, setReg, onHit }` | `handle \| nil, err` |
| `Kernel.watchExit([opts], [cb])` | 注册 KPM `do_exit` 进程/线程退出监控（需 `splyra_bridge.kpm v0.10.0+`，推荐在 Pure-KPM 宿主代理模式下监听目标崩溃）；`opts = { threads = false, persistUid = true }`；回调收到 `kind = "exit"` 事件（含 `signal`、`signalName`、`status`、`exitCode`、`isGroupLeader`、`coredump`、`isCrash`、`tgid`、`tid`） | `handle \| nil, err` |
| `Kernel.lastExits([limit=32])` | 查询当前 UID 最近捕获的 `do_exit` 退出历史（`1..32` 条，最新在前，需 `splyra_bridge.kpm v0.10.0+`）；只要目标 UID 存在活跃会话或退出监控，组长退出时会自动记录 | `ExitRecord[] \| nil, err` |

- **约束与自动多槽位**：
  - 地址 `addr` 必须按 `size` 对齐（`addr % size == 0`），且 `mode = "x"`（执行断点）固定要求 `size = 4`；分配调试寄存器槽位前 KPM 会通过 `access_process_vm` 探针校验目标地址在当前进程已映射可读（如传入 `0x1000` 等未映射地址直接返回 `nil, "FAULT"`）。受硬件调试寄存器限制，每个线程可用执行断点与观察点各约 4 个。
  - **入口零字节篡改返回值语义**：在函数入口（第一条指令）命中执行断点时，`x0` 尚为入参而非返回值；若只改 `x0` 而不改 `pc`，函数体会继续执行并覆盖 `x0`。零字节篡改返回值请使用 `setRegs = { x0 = 1, pc = "lr" }`（`pc = "lr"` 直接跳回调用方，跳过整个函数体）。
  - **TBI / MTE 高位地址**：Android ARM64 Scudo 堆分配的带 tag 指针（如 `0xb4000072...`）已由 KPM 自动去标签；Lua 侧传参请务必直接传入 `Ptr`（`Native.ptr` / FFI cdata）或 `"0x..."` 十六进制字符串，切勿使用 `tonumber(ffi.cast("uintptr_t", p))`（LuaJIT `number` 为 double，超过 `2^53` 会丢失低位精度）。
  - **设备内核兼容性**：部分 OEM 或定制内核（如启动参数含 `nodebugmon` 或内核 perf 硬件断点事件层未上报调试异常）虽可正常写入 `DBGBVR`/`DBGWVR` 寄存器，但可能不会产生命中事件；使用 `Kernel.watchHw` 前建议先用 `Kernel.pollEvents()` 自测是否触发，并可通过 `dmesg | grep splyra_bridge` 查看 `mdscr`/`b0`/`w0` 与命中诊断日志。
  - 省略 `tid` 或传 `0` 时至少挂载当前线程；若内核提供安全获取/释放其他线程引用所需的符号，也会一并尝试挂载进程主线程，但主线程的可选挂载失败不会回滚当前线程规则。显式设置 `allThreads = true` 会先安装 `wake_up_new_task` 继承路径，再通过 Bionic `opendir/readdir` 枚举 `/proc/self/task` 并挂载存量线程，竞态重复挂载会幂等去重；目录打开/读取失败或没有枚举到有效 TID 时返回 `nil, err` 并回滚规则。规则上限为每进程 16 条，线程绑定池全局 256 个。返回句柄的 `allThreadsComplete` 表示存量线程是否全部挂载，`threadsSkipped` 为因内核能力不支持而跳过的线程数；部分 4.19 内核未导出可用的 `put_task_struct` 时，存量非当前线程会被跳过，但当前线程规则保留，新线程继承路径仍可运行，并由句柄和 WARN 日志报告部分覆盖。新增线程超过容量或设备内核未导出 `wake_up_new_task` Hook 时仍无法完整覆盖。`allThreads = true` 不可与非零 `tid` 同时使用。`:enable([bool])` / `:unhook()` / `Splyra.reset()` / 线程与进程退出时由内核自动停用或反注册回收。
  - `poc_client` 调试命令说明：`mem-read`/`mem-write` 传 `pid=0` 时读写 `poc_client` 自身内存，跨进程调试需传入目标 `pid`；运行 `mem-read`/`mem-write`/`hwbp-add`/`ring-stats`/`sc-*` 等数据面命令时需切到目标 UID 执行（如 `su <uid> -c "/data/local/tmp/poc_client <token> ring-stats"`），否则会因 UID 与 Token 不匹配返回 `EINVAL`。
- **`hwbp` 事件字段**：`kind = "hwbp"`、`mode`、`size`、`pc`（`Ptr`）、`addr`（`Ptr`）、`lr`（`Ptr`）、`sp`（`Ptr`）、`hits`、`args`（1 起始 `x0..x5`）、`regs`（`{ x0..x5, sp, lr, pc }`）、`tid`、`ruleId`。

```lua
local Kernel = require("Kernel")
local Native = require("Native")

function onNativeInit()
    if not Kernel.isAvailable() then return end

    -- readMem / writeMem / watchHw 需要目标库加载后的虚拟地址，配合 Native.onLoad 使用
    Native.onLoad("libtarget.so", function(mod)
        local fn = mod:symbol("check_sig")
        if not fn then return end

        -- 1) 无痕读取指令字节；或用 writeMem(fn, "\x20\x00\x80\x52\xc0\x03\x5f\xd6") 保持 r-xp
        local raw = assert(Kernel.readMem(fn, 16))
        print("bytes hex len:", #raw)

        -- 2) 零字节改写硬件执行断点：入口命中时写 x0 = 1 并把 pc 切到 lr，直接返回 1 跳过函数体
        local hw = assert(Kernel.watchHw(fn, {
            mode = "x",
            once = true,
            setRegs = { x0 = 1, pc = "lr" },
        }, function(ev)
            print(string.format("[HWBP] pc=%s lr=%s x0=%d hits=%d",
                tostring(ev.pc), tostring(ev.lr), ev.regs.x0, ev.hits))
        end))
        -- 随时暂停/卸载：hw:enable(false) / hw:unhook()
    end)
end
```

### 12.5 无注入 Pure-KPM 代理模式与远程自省

当目标具备强反注入/完整性检测（连 LSPosed/Xposed 或宿主模块加载都不能进入目标进程）时，可使用 **Pure-KPM 代理模式**：脚本仅运行在 Splyra 宿主进程自己的 `Host Sandbox` 中，通过 `splyra_bridge.kpm`（`v0.9.0+`）的 **Proxy Session** 跨 UID 对目标应用生效，**目标应用无需加入 LSPosed 作用域，也不加载任何 `.so`**：

| 接口 | 说明 | 返回值 |
| :--- | :--- | :--- |
| `Kernel.target()` | 返回当前代理绑定的目标上下文 `{ package, uid, pid, isProxy }` | `table` |
| `Kernel.setTargetPid(pid)` | 设置当前默认目标 PID（传 `nil` 或 `0` 清除）；绑定后 `readMem`/`writeMem`/`patch*`/`scanMem`/`watchHw`/`vmas`/`modules` 省略 `pid` 时自动指向该目标 | `boolean, [err]` |
| `Kernel.pids([pkg])` / `Kernel.pid([pkg])` | 查询包名对应的全部活跃 PID（主进程优先）或首个 PID；省略 `pkg` 使用当前绑定的代理目标 | `integer[] \| nil, err` / `integer \| nil` |
| `Kernel.waitProcess([pkg], [timeoutMs], [intervalMs])` | 轮询等待目标应用进程启动（也支持 `(pkg, { timeoutMs, intervalMs })`） | `integer \| nil, err` |
| `Kernel.vmas([pid])` | 读取目标进程真实 `/proc/<pid>/maps` 段列表（宿主 Root 读取，不惊动目标内部 syscalls，绕过 `hideMaps`） | `Vma[] \| nil, err` |
| `Kernel.modules([pid])` / `Kernel.module(name, [pid])` | 枚举或按文件名查找目标进程内已加载 `.so`，返回 `{ name, path, base, endAddr, size, pid, symbol }` | `RemoteModule \| nil, err` |
| `mod:symbol(symName)` | 纯通过 `Kernel.readMem` 解析目标远程进程内 ELF64 动态符号表（`DT_GNU_HASH` / `DT_HASH`）并返回虚拟地址 `Ptr` | `Ptr \| nil, err` |
| `Kernel.waitModule(name, [opts])` | 轮询等待目标进程加载指定 `.so`（`opts = { timeoutMs = 15000, intervalMs = 100, pid }`） | `RemoteModule \| nil, err` |

**CLI 工作流（免作用域 / 免目标重启注入）**：

```bash
./splyra kpm status                              # 检查 KPM 代理支持状态与当前附着目标
./splyra kpm attach -p com.example.target --launch
./splyra kpm eval -p com.example.target '
    local pid = assert(Kernel.waitProcess(5000))
    local libc = assert(Kernel.waitModule("libc.so", 5000))
    local sym = assert(libc:symbol("open"))
    return string.format("pid=%d libc=%s open=%s magic=%q",
        pid, tostring(libc.base), tostring(sym), Kernel.readMem(libc.base, 4))
'
./splyra kpm run -p com.example.target -s ./pure_kpm.lua
./splyra kpm detach -p com.example.target        # 释放目标 UID 全部代理规则与 Token
```

- 在代理会话中调用 `Kernel.hidePath` / `hideMaps` / `hideFd` / `spoofUname` / `traceSyscall` / `hookSyscall` /反调试策略等规则自动按目标 UID 作用域下发到目标进程，无需 `{ allUid = true }`。
- `Kernel.watchHw(addr, { mode = "x", allThreads = true }, cb)` 在代理模式下会自动填充目标默认 `pid` 并通过宿主 Root 枚举 `/proc/<pid>/task` 覆盖存量与后续新建线程。
