---
title: "Native & 内存模块"
description: "纯 Zig 原生引擎：Inline Hook、Attach（支持 Flutter/Dart AOT 全寄存器保全与 ctx:reg/setReg/regs）、GOT Hook、JNI 槽位 Hook（hookJni）、spoofProps 属性伪装、ARM64 反汇编（disasm）、内存监控断点（watch / watchWrite / watchRead，自动剥离 MTE/TBI 标签）、ELF 转储（dumpModule）与 hookRegisterNatives。"
badge: "API · Native"
---
## 4. Native 模块 (`require("Native")`)

### 4.1 模块与地址解析

| 函数 | 说明 | 返回值 |
| :--- | :--- | :--- |
| `Native.onLoad(pattern, cb, [immediate=true])` | 监听动态库加载，回调签名 `cb(mod)`。`immediate=true` 时若目标库已在内存中会立即触发一次回调 | 无 |
| `Native.module(name)` | 按后缀或文件名查找已加载模块 | `Module \| nil` |
| `Native.dumpModule(nameOrMod, [outPathOrOpts])` | 安全转储内存（或 `fromDisk=true` 磁盘）ELF 模块到文件或二进制串，默认自动修复 `e_shoff` 与 PHDR `p_offset`/`p_filesz` | `table \| bytes, info` |
| `Native.modules([filter])` | 枚举进程内已加载 ELF 模块（按路径子串可选过滤） | `Module[]` |
| `Native.base(name, [offset])` | 获取模块基址并可选加上偏移 | `Ptr \| nil` |
| `Native.maps([filter])` | 解析 `/proc/self/maps`（可选路径子串过滤） | `MapEntry[]`（含 `start`, `endAddr`, `size`, `perms`, `path`） |
| `Native.symbol(mod_or_handle_or_nil, sym)` | 统一符号解析（缓存句柄 -> `dlopen(RTLD_NOLOAD)` -> 纯内存 ELF 符号表）；`Native.dlsym` 为兼容别名 | `Ptr \| nil` |
| `Native.dlopen(name, [noload=true])` | 获取缓存或 Bionic `soinfo` 不透明句柄（仅用于传给 `dlsym`，非内存地址） | `userdata \| nil` |
| `Native.resolve(addr)` | 通过 `dladdr` + `maps` 反查代码地址所属模块、偏移和符号 | `ResolvedAddr \| nil` |
| `Native.ptr(addr)` | 将整数、十六进制字符串 `"0x..."`、cdata 等包装为 `Ptr` 对象 | `Ptr` |

### 4.2 Hook、Attach、GOT Hook 与主动调用

| 函数 | 说明 | 返回值 |
| :--- | :--- | :--- |
| `Native.hook(target, sig, fake, [guard_libc])` | 签名式替换 Hook；`sig` 可写 C 函数原型（如 `int(int)`），内部转换为 FFI 函数指针类型；`fake(orig, ...args)` 中不调 `orig` 即完全替换原函数 | `HookHandle` |
| `Native.hook(mod_name, sym, sig, fake, [guard_libc])` | 直接指定模块名与符号名安装签名 Hook（`sig` 使用 C 函数原型，如 `int(const char *, char *)`） | `HookHandle` |
| `Native.spoofProps(props)` | 在当前进程 Hook Bionic `libc.so::__system_property_get`，按属性名返回自定义值；`props` 为非空 `{ [name] = value }` 字符串表，单值最多 91 字节；返回标准 `HookHandle`，可 `unhook`/随 `Splyra.reset()` 清理 | `HookHandle \| nil, err` |
| `Native.attach(target, opts_or_fn, [guard_libc])` | 无签名 Frida 风格 Hook；`opts = { onEnter = fn(args, ctx), onLeave = fn(retval, ctx) }`，或直接传单个函数简写 `onEnter`。**原函数在全局 Lua 锁外执行**（支持 `arm64` / `x86_64`） | `HookHandle` |
| `Native.attach(mod_name, sym, opts_or_fn, [guard_libc])` | 按模块名 + 符号名安装 `attach` | `HookHandle` |
| `Native.gotHook(mod_name, sym, sig, fake, [guard_libc])` | 单模块 PLT/GOT Hook：仅改写目标模块自身的 `.got`/`.got.plt` 槽位，不修改目标函数 `.text` 代码段 | `HookHandle` |
| `Native.hookJni(name, cbOrOptsOrSig, [fakeOrGuard], [guard])` | 一键 Hook `JNINativeInterface` 函数（如 `"FindClass"`、`"NewStringUTF"`）；同时支持 Attach（函数 / `{ onEnter, onLeave }`）与签名式（`sig, fake`）两种写法，默认开启防递归守卫 | `HookHandle` |
| `Native.jniAddr(name)` / `Native.jniList([filter])` | 查询指定 JNI 函数表入口地址 / 按关键字枚举 `JNINativeInterface` 槽位 (`{ name, addr, index }`) | `Ptr \| table[]` |
| `Native.hooks()` | 枚举当前所有活跃的 `"hook"` / `"attach"` / `"got"` 槽位（含 `type`, `slot`, `target`, `enabled` 等） | `table[]` |
| `Native.call(target, sig, ...args)` | 单次主动调用原生函数；参数中若传入 `Ptr` 对象会自动转为 C 指针 | 原生返回值 |
| `Native.call(mod_name, sym, sig, ...args)` | 按模块名 + 符号名直接调用原生函数 | 原生返回值 |
| `Native.fn(target, sig)` / `Native.fn(mod_name, sym, sig)` | 缓存 `ffi.cast` 签名并返回可高频复用的 Lua 函数 | `function` |

> **属性伪装边界**：`Native.spoofProps` 仅覆盖进程内经过 `__system_property_get` 的读取，不改内核/全局属性，也不覆盖 `__system_property_read_callback`、Java 层缓存或直接 mmap 读取 prop_area；属性值表通过 Hook 回调逐次查找，会增加属性读取开销。
>
> 说明：`guard_libc` 省略时自动识别目标是否位于 `libc.so`；为 `true` 时会启用线程级防递归守卫，避免日志/FFI 内部调用 `strcmp`、`fopen` 等触发死循环。在 ARM64/x86_64 Android 下，`Native.hook` 回调里调用 `orig(...)` 与 `Native.attach` 一样会自动临时释放全局 Lua 锁并在返回后恢复，避免跨线程阻塞或死锁；回调内发生的 Lua 运行时异常均会对同源高频报错自动折叠节流（前 3 次全栈输出，第 4 次起提示折叠并在 5 秒窗口内汇总计数）。

### 4.3 内存读写、权限、扫描与 Patch

以下函数也可直接在 `Ptr` 实例上以冒号链式调用（`addr` 参数可为 `Ptr`、`number`、`"0x..."`、cdata 等）：

- **安全读取**（先检查映射与可读权限）：
  - `Native.readU8(addr)` / `readU16` / `readU32` / `readU64`
  - `Native.readS32(addr)` / `readS64` / `readFloat` / `readDouble`
  - `Native.readPtr(addr) -> Ptr | nil`
  - `Native.readBytes(addr, len) -> string | nil`（二进制 Lua string）
  - `Native.readCString(addr, [max_len=512]) -> string | nil`
- **安全写入与页保护**（`write*` 写入代码页时会自动临时 `mprotect` 加写权限并刷新指令缓存）：
  - `Native.writeU8(addr, val)` / `writeU16` / `writeU32` / `writeU64` / `writeFloat` / `writeDouble` -> `boolean`
  - `Native.writeBytes(addr, bytes_str) -> boolean`
  - `Native.protect(addr, len, prot) -> boolean`（`prot` 支持 `"rwx"`/`"rx"` 字符串或整数掩码）
- **Patch 工具**（所有快捷/十六进制 Patch 方法默认**立即生效**，并统一返回可随时 `:restore()` / `:modify()` 的 `MemoryPatch`）：
  - `Native.patchBytes(addr, bytes_str, [autoApply=true]) -> MemoryPatch | nil`（传 `autoApply = false` 可仅构造未应用补丁，稍后手动调 `:modify()` 或交给默认关闭的 `Ui.HookSwitch` 控制）
  - `Native.patchHex(addr, "90 90 ...", [autoApply=true]) -> MemoryPatch | nil`（默认立即应用，传 `autoApply = false` 可延迟生效）
  - `Native.nop(addr, [count=1]) -> MemoryPatch | nil`（立即应用对应架构 `NOP` 指令）
  - `Native.retBool(addr, [val=true]) -> MemoryPatch | nil`（立即应用返回 `true`/`false` 指令）
  - `Native.retInt(addr, val) -> MemoryPatch | nil`（立即应用返回整数指令；ARM32/Thumb 支持 `0..255`，ARM64 支持 32 位立即数）
- **特征码扫描、ARM64 反汇编与内存监控**：
  - `Native.scan("libfoo.so", "FF 03 ?? D1")`：扫描模块内首个 IDA 风格特征码匹配 -> `Ptr | nil`
  - `Native.scan(ptr, size, "FF 03 ?? D1")`：扫描指定区间首个匹配 -> `Ptr | nil`
  - `Native.scanAll("libfoo.so", "FF 03 ?? D1")`：返回模块内全部匹配 -> `Ptr[]`
  - `Native.scanMask(ptr, size, bytes, mask)`：按字节串 + 掩码（如 `"\x48\x8b\x00\x10"`, `"xx?x"`）扫描 -> `Ptr | nil`
  - `Native.disasm(addr, [countOrOpts])`（`ptr:disasm(...)`）：纯 Zig ARM64 反汇编；`opts = { count = 16, raw = false, annotate = true, stopAtRet = false, bytes = nil }`。默认输出带分支目标与符号注释的对齐文本；`raw = true` 返回 `{ addr, bytes, insn, mnemonic, operands, text, target, symbol }` 数组；传入 `bytes` 可离线反汇编任意二进制 ARM64 指令串
  - `Native.watch(addr, [sizeOrOpts], [cb])`（`ptr:watch(...)`，**实验性**）：基于页保护 `mprotect` + `SIGSEGV` 的内存监控断点；`opts = { size = pointerSize, mode = "w"|"r"|"rw", once = false, maxHits = 0, callback | onHit }`。命中时后台线程异步派发回调 `cb({ addr, faultAddr, pc, lr, tid, hit, size, mode, backend, resolved, insn })`（会在当前 Lua 执行让出全局锁后触发）；自动剥离 ARM64 MTE/TBI 高字节标签（传入 Scudo 等 MTE 高位地址 `> 2^53` 时请用 `Native.ptr`、FFI cdata 或 `"0x..."` 字符串，勿用 `tonumber()` 以免 double 丢精度）。返回句柄支持 `:unhook()` / `:enable([bool])` / `:hits()` / `:rearm()` / `:backend()`（自动拒绝代码页、栈邻近页与引擎内部页，共享页误触发达阈值自动熔断，并随 `Splyra.reset()` 自动还原页权限）
  - `Native.watchWrite(addr, [sizeOrOpts], [cb])` / `Native.watchRead(addr, [sizeOrOpts], [cb])`（`ptr:watchWrite(...)` / `ptr:watchRead(...)`）：统一内存读写观察点高阶路由。默认 `backend = "auto"`：当 `Kernel.isAvailable()` 且硬件观察点可用、`size ∈ {1,2,4,8}` 且对齐时优先走 `Kernel.watchHw`（`ev.backend = "kpm"`），否则自动降级至 `Native.watch` 页保护（`ev.backend = "pageguard"`）；也可传 `{ backend = "kpm" | "pageguard", callback | onHit }` 显式锁定后端，支持 ARM64 MTE/TBI 标签地址（请以 `Native.ptr` / cdata / `"0x..."` 传入），返回统一 `HookHandle`（含 `:backend()`）

### 4.4 `Ptr` 对象

- **运算符**：
  - `ptr + offset` / `offset + ptr` -> 新 `Ptr`
  - `ptr - offset` -> 新 `Ptr`；`ptr1 - ptr2` -> 有符号差值整数
  - `ptr1 == ptr2` -> 比较地址是否相等
  - `tostring(ptr)` -> `"0x..."`
- **常用方法**：
  - `ptr:offset(off)`、`ptr:addr()`、`ptr:toInt()`、`ptr:isNull()`
  - `ptr:readU8()` ... `ptr:readCString([max])`、`ptr:writeU8(v)` ... `ptr:writeBytes(s)`、`ptr:protect(len, prot)`
  - `ptr:patchBytes(s, [autoApply=true])`、`ptr:patchHex(hex, [autoApply=true])`、`ptr:nop([count])`、`ptr:retBool([val])`、`ptr:retInt(val)`
  - `ptr:scan(size, pattern)`、`ptr:scanMask(size, bytes, mask)`
  - `ptr:hook(sig, fake, [guard])`、`ptr:attach(opts_or_fn, [guard])`
  - `ptr:call(sig, ...args)`、`ptr:fn(sig)`
  - `ptr:disasm([countOrOpts])`、`ptr:watch([sizeOrOpts], [cb])`、`ptr:watchWrite([sizeOrOpts], [cb])`、`ptr:watchRead([sizeOrOpts], [cb])`
  - `ptr:hex([len=64])`（等价于 `Log.hex(ptr, len)`）

### 4.5 `Module` 对象

- **属性字段**：`mod.name`（文件名）、`mod.path`（完整路径）、`mod.base`（`Ptr | nil`）、`mod.endAddr`（`Ptr | nil`）、`mod.size`（字节数）、`mod.handle`（linker 缓存句柄，可能为 `nil`）
- **方法**：
  - `mod:offset(off)` -> `mod.base + off`
  - `mod:symbol(sym_name)` -> `Ptr | nil`
  - `mod:exports([filter])` -> `{ { name, addr, size }, ... }`
  - `mod:imports([filter])` -> `{ { name, got, target }, ... }`
  - `mod:maps()` -> 该模块在 `/proc/self/maps` 中的映射段数组
  - `mod:dump([outPathOrOpts])` -> 同 `Native.dumpModule(mod, [outPathOrOpts])`
  - `mod:scan(pattern)` / `mod:scanAll(pattern)`
  - `mod:hook(sym_or_off_or_ptr, sig, fake, [guard])`
  - `mod:attach(sym_or_off_or_ptr, opts_or_fn, [guard])`
  - `mod:gotHook(sym_name, sig, fake, [guard])`
  - `mod:call(sym_or_off_or_ptr, sig, ...args)`
  - `mod:fn(sym_or_off_or_ptr, sig)`

### 4.6 `HookHandle` 对象

Splyra 全端（`Native` 的 `hook`/`attach`/`gotHook`、`Il2Cpp` 的 `mock`/`hookVTable`/`observe`/`trace`、`Java` 的 `hook`/`replaceReturn`/`nop`/`hookAll`、`Kernel` 的 `hidePath`/`redirectPath`/`hideMaps`/`hideTracerPid`/`blockPtrace`/`blockSelfKill`/`traceSyscall`/`hookSyscall`/`watchHw`）统一遵循同一套 `HookHandle` 契约，均可直接传给 `Ui.HookSwitch`：
- `h:enable([bool])`：不传参或传 `nil` 返回当前是否生效；传 `false` 临时摘除/旁路，传 `true` 重新激活（若已 `unhook()` 返回 `false`）
- `h:unhook() -> boolean`：永久解除钩子并释放槽位与引用
- `h:isEnabled() -> boolean`：返回是否处于激活态（未 `unhook` 且已启用）
- `h:isUnhooked() -> boolean`：返回是否已被永久摘除

### 4.7 `AttachArgs` / `AttachCtx` / `AttachRetval` 对象

> **注意（下标规则）**：`AttachArgs` 的寄存器/栈索引采用 **0 起始下标**（`args[0] .. args[15]` 对应 ARM64 `X0..X7` / `Q0..Q7` 与栈参；实例方法若未声明为 `static`，通常 `args[0]` 为 `this` 指针）。

在 `Native.attach(target, { onEnter = function(args, ctx) ... end, onLeave = function(retval, ctx) ... end })` 中使用：
- **`args`（仅在 `onEnter` 期间有效）**：
  - `args[0] .. args[15]`：读取参数寄存器与栈上参数，返回 `Ptr`（空指针返回 `0x0`）
  - `args[i] = val`（或 `args:set(i, val)`）：在进入原函数前改写参数（支持 `Ptr`、`number`、`boolean`）
  - `args:get(i)`：同 `args[i]`
  - `args:getFloat(i)` / `args:getDouble(i)`：读取浮点参数寄存器（`q0..q7` / `xmm0..xmm7`）
  - `args:setFloat(i, val)` / `args:setDouble(i, val)`：在进入原函数前修改浮点参数寄存器
  - `args:cstr(i)`：高速读取参数指向的 C 字符串（仅用 `msync` 按页校验，适合 `strcmp` 等高频 Hook）
- **`ctx`（单次调用在 `onEnter` 与 `onLeave` 间共享）**：
  - 任意自定义字段（如 `ctx.buf = args[1]`）
  - `ctx.returnAddress`：调用者返回地址 `Ptr`
  - `ctx:backtrace([max=16])`（仅 `onEnter` 内有效）：基于调用者 `LR + FP` 回溯完整调用链
  - `ctx:skip([retval=0])`（仅 `onEnter` 内有效）：跳过原函数执行并直接以指定值返回（若同时定义了 `onLeave`，会先走 `onLeave`）
  - `ctx:reg(idxOrName) -> Ptr | nil`（`ARM64` 在 `onEnter` 与 `onLeave` 均可用）：读取任意通用寄存器（`0..31`、`"x0"`..`"x30"`、`"sp"`/`"fp"`/`"lr"`，以及 Dart AOT / Blutter 别名 `"dart_sp"`=`x15`、`"null"`=`x22`、`"thr"`=`x26`、`"pp"`=`x27`、`"heap"`=`x28`）
  - `ctx:setReg(idxOrName, val) -> boolean`：改写通用寄存器（禁止写入 `x16`/`x17`/`sp`，`onLeave` 另保留 `x30`）
  - `ctx:regs() -> table<string, Ptr>`：返回全部 ARM64 寄存器快照 `{ x0..x30, sp, fp, lr }`
  - **Dart AOT / Blutter 支持说明**：ARM64 `Native.attach` 已完整保全/恢复 `x0..x15`、`x18..x29`、`q0..q7`（避免 `x15` Dart SP 与 `x22`/`x26`/`x27`/`x28` 被破坏），并在栈展开（如抛异常）时自动清理过期 `onLeave` 返回帧。Hook Flutter `libapp.so` 函数请统一使用 `Native.attach` 而非 `Native.hook`（`Native.hook` 在调用 `orig()` 时会受 LuaJIT VM 占用 `x19..x28` 影响）。

```lua
-- Flutter / Dart AOT (Blutter) 示例：读取 Dart 栈 (x15)、Object Pool (x27) 与 Heap Base (x28)
Native.attach(dartFnAddr, {
    onEnter = function(args, ctx)
        local dsp  = ctx:reg("dart_sp") -- x15
        local pp   = ctx:reg("pp")      -- x27 (Object Pool)
        local heap = ctx:reg("heap")    -- x28 (Compressed Pointer Base)
        Log.i("[Dart]", "x15=", tostring(dsp), "pp=", tostring(pp), "heap=", tostring(heap))
    end,
    onLeave = function(retval, ctx)
        Log.i("[DartRet]", tostring(retval), "x28=", tostring(ctx:reg("x28")))
    end
})
```
- **`retval`（仅在 `onLeave` 期间有效可修改）**：
  - `retval:replace(val)`：篡改整数/指针返回值寄存器
  - `retval:replaceFloat(val)` / `retval:replaceDouble(val)`：篡改单/双精度浮点返回值寄存器（`s0`/`d0` 或 `xmm0`）
  - `retval:toPtr()`、`retval:toInt()`、`retval:toInt32()`（有符号 32 位转换）、`retval:toFloat()`、`retval:toDouble()`、`retval:isNull()`、`retval:addr()`
  - `retval:readCString()`、`retval:hex([len=64])`

### 4.8 `MemoryPatch` 对象

- `p:modify() -> boolean`：应用补丁
- `p:restore() -> boolean`：还原原始字节
- `p:isApplied() -> boolean`：是否已应用

### 4.9 `ResolvedAddr` 对象

- 字段：`addr`（`Ptr`）、`module`、`path`、`base`（`Ptr | nil`）、`offset`、`symbol`、`symbolOffset`、`text`
- `tostring(resolved)` 返回 `text`

---

### 11.4 `Native.hookRegisterNatives([cb], [opts])`

监听 JNI `RegisterNatives` 动态注册——常用于脱壳后定位真正实现的 native 方法、或在加固 App 中拿到 `fnPtr` 直接 Hook。

- `cb(className, entries, rc)`：`entries` 为数组，每项含 `{ name, sig, signature, fnPtr, resolved }`
  - `fnPtr` 为注册的函数地址（`Ptr`），`resolved` 为 `Native.resolve(fnPtr)` 结果（所属 `.so` 与符号）
- 不传 `cb` 时自动把所属 `.so + offset` 打印到日志
- `opts.filter`：类名过滤（子串匹配，如 `"com.example.game"`）
- 返回句柄支持 `:enable([bool])` / `:isEnabled()` / `:unhook()` / `:isUnhooked()`

```lua
local Native = require("Native")
function onNativeInit()
    Native.hookRegisterNatives(function(clsName, entries, rc)
        for _, e in ipairs(entries) do
            print("RegisterNatives:", clsName, e.name, e.sig, e.resolved)
        end
    end, { filter = "com.example" })
end
```
