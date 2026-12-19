---
title: "原生插件、Host Sandbox 与 Syscall"
description: "C ABI v1 懒加载原生插件（Emu 等）、免注入宿主本地实验室（Host Sandbox）与免 Root seccomp-bpf 用户态内联 Syscall 拦截器。"
badge: "API · Plugins & Syscall"
---
### 11.10 原生插件 C ABI v1 与宿主实验室 (`Host Sandbox`)

为了让重型扩展能力（`Emu` / `Ebpf` / `Trace` 等）在独立仓库编译并按需接入而**不重复链接 LuaJIT**，Splyra 提供稳定 C99 ABI（`splyra_plugin.h`，`SPLYRA_PLUGIN_ABI_VERSION = 1`）：

- **懒加载与安全降级**：引擎在 `package.preload` 注册常见插件（`"Emu"`、`"Ebpf"`、`"Trace"`），首次 `require("<Name>")` 时按「用户导入目录 (`files/plugins/<abi>/libsplyra_<mod>.so`) → 包内捆绑 `.sly` libs → App `nativeLibraryDir`」顺序 `dlopen(..., RTLD_LOCAL | RTLD_NOW)` 并调用 `splyra_plugin_init(L, host, mod_name)`。若未安装 `.so`，返回一个降级桩表（`isAvailable()` 返回 `false`，任意方法调用返回 `nil, "plugin '<name>' not installed"`），绝不抛出崩溃。
- **插件生命周期与句柄集成**：插件通过 `SplyraHostApi` 共享宿主 `lua_*`、`log_msg`、`lock_lua/unlock_lua`、`push_ptr/try_read_ptr`、`try_read_bytes/free_bytes`、`register_reset_cb` 与 `register_handle`，在 `Splyra.reset()` 时自动逆序触发插件重置回调。
- **Host Sandbox（宿主本地实验室）**：在项目 `splyra.json` 中配置 `"mode": "sandbox"`（或在「新建项目」选择「本地实验室 / Host Sandbox」模板，或在编辑器右上菜单选择「本地沙箱运行」），即可直接在 Splyra 宿主进程内执行 Lua 脚本与 REPL 表达式（`runtimeMode() == "sandbox"`）。该模式**不依赖 LSPosed 或目标应用进程**，开放 `Sys`/`Log`/`Json`/`Crypto`/`Fs`/`Protobuf`/`Bundle`/`Kernel` 与原生插件模块，并自动向当前宿主 UID 签发 KPM Token（若 Root + `splyra_bridge.kpm` 可用）。

- **插件管理（App 页面 & CLI）**：
  - **App 内管理**：进入「设置 → 原生插件」，在独立管理页查看 `ABI v1` 兼容状态与已安装插件（含版本与来源），未安装 `Emu` 等官方扩展时可一键跳转对应 GitHub Releases 页面下载，并直接导入 `.so` 或含 `.so` 的 `.zip` 发行包。
  - **CLI 管理**：`./splyra plugin list` 列出设备端已安装插件及官方扩展；`./splyra plugin install emu`（自动从 `splyra-dev/splyra-emu` Releases 下载校验并推送安装，亦支持传入本地 `.so` / `.zip` 路径）；`./splyra plugin remove emu` 移除已导入插件。
- **官方 `Emu` 插件 (`splyra-emu`)**：独立以 `libsplyra_emu.so` 外部导入分发（基于 Unicorn ARM64），免目标注入即可在 Host Sandbox 中模拟运行 `.so`：支持 `Emu.new("arm64")`、`alloc`/`map`/`read`/`write`/`reg`/`setReg`/`run`、`loadElf`/`loadElfFile`、`stubImport`（固定返回或 Lua 回调）、`symbol`/`call`。详细 API 与发布包见 `splyra-dev/splyra-emu`（`Stage 4` 稳定并打 tag 后主仓将同步 `Emu` 类型存根）。

```lua
local Emu = require("Emu")
print("mode=", Splyra.runtimeMode(), "emu=", Emu.isAvailable())
for _, p in ipairs(Splyra.plugins()) do
    print(p.moduleName, p.installed, p.version, p.source)
end
```

---

### 11.11 `Syscall` 模块 (`seccomp-bpf` 用户态内联 syscall 拦截)

面向 **Magisk / 原版 KernelSU / 免 Root** 环境（无需 KPM 或 `ptrace`），内置基于 `seccomp-bpf` (`SECCOMP_RET_TRAP`) + `SIGSYS` + 固定地址白名单跳板 `splyraRawSyscall6` 的轻量用户态内联 `svc #0` 拦截器（当前支持 `arm64-v8a` Android）：

| API | 说明 | 返回值 |
| :--- | :--- | :--- |
| `Syscall.isSupported()` / `Syscall.tsyncUsed()` | 检查当前架构是否支持 `seccomp-bpf` 拦截，以及是否已通过 `SECCOMP_FILTER_FLAG_TSYNC` 同步全线程 | `boolean` |
| `Syscall.hook(nrOrName, cbOrOpts, [cb])` | 拦截指定系统调用号或名称（如 `"openat"`, `"faccessat"`, `"newfstatat"`, `"statx"`, `"readlinkat"`, `"ptrace"`, `"uname"`）。支持函数回调 `cb(ctx)`（opts 表支持 `callback` / `onEnter` / `onHit` 别名）或无锁声明式表 `{ strArg = 1, match = "frida", matchArg, matchVal, skip = true, ret = -2 }` | `handle \| nil, err` |
| `Syscall.hidePath(pattern, [ret=-2])` | 快捷在 `openat`/`faccessat`/`newfstatat`/`statx`/`readlinkat` 上挂载无锁声明式路径隐藏规则 | `handle \| nil, err` |
| `Syscall.hooks()` / `Syscall.clear()` | 查询当前活跃规则（含 `slot`, `nr`, `enabled`, `hits`, `match`）或清空全部规则（`Splyra.reset()` 自动清理） | `table[]` / `integer` |
| `Syscall.raw(nrOrName, [a0..a5])` | 通过固定白名单 `svc #0` 跳板直接发起系统调用，绕过 `Syscall.hook` 规则且不递归触发 `SIGSYS` | `integer` |

- **`SyscallCtx` 方法（0 起始寄存器约定）**：`ctx:nr()`、`ctx:arg(i)`、`ctx:argPtr(i)`、`ctx:setArg(i, v)`、`ctx:argStr(i)`、`ctx:pc()`、`ctx:lr()`、`ctx:sp()`、`ctx:proceed()`（在放行真实 syscall 时临时释放全局 Lua 锁）。回调返回整数则直接跳过原调用并以该值作为返回；声明式规则直接在 `SIGSYS` 信号处理器内无锁完成过滤与返回，不进入 Lua VM。
- **句柄方法**：均实现统一 `HookHandle`（`:enable([bool])`、`:isEnabled()`、`:unhook()`、`:isUnhooked()`、`:hits()`）。

```lua
local Syscall = require("Syscall")
if Syscall.isSupported() then
    -- 1) 声明式无锁拦截（高吞吐，不进 Lua VM）
    local h1 = assert(Syscall.hidePath("magisk_probe"))
    -- 2) 函数回调：查看路径，命中返回 -2 (-ENOENT)，其余走白名单 svc 放行
    local h2 = assert(Syscall.hook(Syscall.NR_OPENAT, function(ctx)
        local path = ctx:argStr(1)
        if path and path:find("secret_probe", 1, true) then
            return -2
        end
        return ctx:proceed()
    end))
end
```
