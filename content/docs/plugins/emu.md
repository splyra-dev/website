---
title: "Emu ARM64 离线模拟插件 (splyra-emu)"
description: "基于 Unicorn Engine 2.1.4 的 Splyra C ABI v1 原生插件：在 Host Sandbox 中免目标注入加载 AArch64 .so、stub 外部导入、读写内存寄存器并附带 Emu Labs 01–06 教学靶场。"
badge: "Plugin · Emu"
---

# Emu ARM64 离线模拟插件 (`splyra-emu`)

`splyra-emu` 是 [Splyra](https://github.com/splyra-dev/Splyra) 的官方 ARM64 离线模拟插件，底层基于 **Unicorn Engine 2.1.4**。你可以在 Splyra 的 [Host Sandbox](/docs/plugins/abi-sandbox) 中直接加载独立的 AArch64 `.so`（无需启动或注入目标应用），用固定返回值或 Lua 回调 `stub` 外部导入函数，读写 Guest 内存与寄存器，并在受控指令/超时边界内调用导出函数。

- **插件仓库**：[splyra-dev/splyra-emu](https://github.com/splyra-dev/splyra-emu)
- **预编译下载**：[GitHub Releases](https://github.com/splyra-dev/splyra-emu/releases)（`libsplyra_emu.so` 或 `arm64-v8a` `.zip` 发行包）
- **接入协议**：Splyra Native Plugin C ABI v1（`include/splyra_plugin.h`，零 LuaJIT 重复链接，仅 3 个导出入口）

---

## 核心特性

- **Unicorn 2.1.4 AArch64 引擎**：运行于 C ABI v1 边界之后，随 `Splyra.reset()` 与 Lua GC 自动完成资源清理。
- **开箱即用 Guest 运行环境**：预映射堆、栈、Stub 跳板区域、LR 返回哨兵，以及虚拟 TLS 页（`TPIDR_EL0+0x28` 处预置 stack canary，兼容 `-fstack-protector` 二进制）。
- **ELF64 `ET_DYN` 加载器**：支持小端 AArch64 `PT_LOAD`、`R_AARCH64_RELATIVE`、`R_AARCH64_ABS64`、`R_AARCH64_GLOB_DAT` 以及 RELA `R_AARCH64_JUMP_SLOT`。
- **导出符号解析**：同时支持 SysV `DT_HASH` 与 GNU `DT_GNU_HASH` 动态符号表检索。
- **灵活导入 Stub**：支持在加载 ELF 前将外部导入符号绑定为固定 64 位整数 / `Ptr` 返回值（`movz`/`movk`/`ret`），或绑定为可实时访问 Guest `read`/`write`/`reg` 的 Lua 回调（兼容协程内调用）。

---

## 安装方式

### 方式一：通过 Splyra CLI 安装（推荐）

```bash
./splyra plugin install emu
./splyra plugin list
```

### 方式二：通过 Splyra App 导入

从 [splyra-emu Releases](https://github.com/splyra-dev/splyra-emu/releases) 下载 `libsplyra_emu.so`（或包含 `.so` 的 `arm64-v8a` `.zip` 包），然后在手机端进入 **Splyra → 设置 → 原生插件** 导入即可。

---

## 快速上手

### 加载独立 `.so` 并调用导出函数

```lua
local Emu = require("Emu")
local ok, reason = Emu.isAvailable()
assert(ok, reason)

local uc = Emu.new("arm64", { heapSize = 4 * 1024 * 1024, stackSize = 1024 * 1024 })

-- 1. 在加载 ELF 之前注册导入符号 Stub
assert(uc:stubImport("check_license", 1))
assert(uc:stubImport("log_value", function(emu, args)
    -- args[1..8] 对应 Guest x0..x7（0 为整数 0，非零为 Ptr）
    print("guest called log_value with x0 =", args[1])
    return 42
end))

-- 2. 加载自包含的 AArch64 .so（非 Host Sandbox 环境请改用 loadElf(bytes)）
local entry, err = uc:loadElfFile("/data/local/tmp/libtarget.so")
assert(entry, err)
print("ELF info:", uc:info()) -- 包含已声明的 DT_NEEDED 依赖项

-- 3. 分配 Guest 内存并调用导出函数
local buf = assert(uc:alloc(32))
assert(uc:write(buf, "hello"))

local ret, callErr = uc:call("encrypt_buf", { buf, 5 }, { timeoutMs = 3000, maxInsn = 500000 })
assert(ret ~= nil, callErr)
print("return x0 =", ret, "out =", uc:read(buf, 5))

uc:close()
```

### 执行裸 ARM64 Shellcode

```lua
local Emu = require("Emu")
local uc = Emu.new("arm64")
local code = 0x70000000
assert(uc:map(code, 0x1000, 7)) -- RWX
-- mov w0, #42; ret
assert(uc:write(code, "\x40\x05\x80\x52\xc0\x03\x5f\xd6"))
local ret, err = uc:call(code)
assert(ret ~= nil, err)
print("x0 =", ret) -- 0x2a
uc:close()
```

---

## 返回值约定

由于 Splyra C ABI 辅助函数 `push_ptr(L, 0)` 会压入 `nil`，`splyra-emu` 在以下接口中会将 Guest 值 `0` 统一转换为 **Lua 整数 `0`**：

- `uc:call(...)`
- `uc:reg(idx)`
- `stubImport` 回调函数参数 `args[1..8]`

非零 64 位值以 Splyra `Ptr` 对象返回；发生运行时错误时返回 `nil, errorMessage`。因此即使目标函数合法返回 `0`，也可以安全使用 `local r, err = assert(uc:call(...))`。

---

## Lua API 参考

完整 LuaLS 类型定义位于插件仓库的 [`lua-stubs/Emu.lua`](https://github.com/splyra-dev/splyra-emu/blob/main/lua-stubs/Emu.lua)：

| 方法签名 | 说明 | 返回值 |
| :--- | :--- | :--- |
| `Emu.isAvailable()` | 检查 `libsplyra_emu.so` 是否已加载且可用 | `boolean, string?` |
| `Emu.new("arm64", [opts])` | 创建模拟实例；`opts = { heapSize: integer, stackSize: integer }` | `EmuInstance` |
| `uc:close()` | 释放模拟实例与 Unicorn 资源 | `boolean` |
| `uc:alloc(size)` | 从预映射 Guest 堆分配内存 | `Ptr?, string?` |
| `uc:map(addr, size, [perms])` | 映射 Guest 内存页（权限位：`1`=读，`2`=写，`4`=执行） | `boolean?, string?` |
| `uc:write(addr, bytes)` | 向 Guest 内存写入 `string` / `ByteArray` / `ByteBuffer` | `boolean?, string?` |
| `uc:read(addr, length)` | 从 Guest 内存读取指定长度字节 | `string?, string?` |
| `uc:reg(idx)` | 读取 0 起始通用寄存器 `x0..x30`（`0` 返回整数 `0`） | `Ptr \| integer?, string?` |
| `uc:setReg(idx, value)` | 写入 0 起始通用寄存器 `x0..x30` | `boolean` |
| `uc:stubImport(symbol, handler)` | 注册导入 Stub（需在加载 ELF 前调用；重定位后不可重绑）。`handler` 支持整数、`Ptr` 或 `fun(emu, args)` | `boolean?, string?` |
| `uc:loadElf(bytes)` | 从字节串 / `ByteArray` / `ByteBuffer` 加载 ELF64 小端 AArch64 `ET_DYN` | `Ptr?, string?` |
| `uc:loadElfFile(path)` | 从宿主侧文件路径加载 ELF（**仅限 Host Sandbox**） | `Ptr?, string?` |
| `uc:info()` | 返回 ELF 加载信息（含声明的 `DT_NEEDED` 依赖库列表） | `string` |
| `uc:symbol(name)` | 解析导出动态函数符号地址（支持 `DT_HASH` / `DT_GNU_HASH`） | `Ptr?, string?` |
| `uc:call(addrOrSymbol, [args], [opts])` | 调用 Guest 地址或导出符号；`args` 最多 8 个整数/`Ptr`（`x0..x7`）；`opts = { timeoutMs, maxInsn }` | `Ptr \| integer?, string?` |
| `uc:run(start, [stop], [timeoutMs], [maxInsn])` | 从指定地址执行至 `stop`（传 `nil` 或 `0` 不设停止地址）；默认 `timeoutMs = 5000`、`maxInsn = 5000000` | `boolean?, string?` |

---

## Emu Labs 01–06 教学靶场

`splyra-emu` 仓库的 `examples/` 目录是一个开箱即用的 **Splyra Host Sandbox 项目**（含 `splyra.json`、`src/` 与 `libs/arm64-v8a/`），通过 `Bundle.read("libs/arm64-v8a/...")` 直接加载靶场 `.so`（项目外单独运行时自动回退 `uc:loadElfFile`）。每关都会解出一个真实的 `SPLYRA{...}` Flag：

| 关卡 | 脚本 | 目标 `.so` | 覆盖 API / 知识点 | Flag |
| :--- | :--- | :--- | :--- | :--- |
| **01** | `src/lab01_shellcode.lua` | *(裸 ARM64 指令)* | `Emu.isAvailable`, `Emu.new`, `map`, `alloc`, `write`, `read`, `setReg`, `reg`, `run`, `call`, `close` | `SPLYRA{LAB01_SHELLCODE}` |
| **02** | `src/lab02_xtea_flag.lua` | `liblab02_xtea.so` | `Bundle.read`, `loadElf`, `loadElfFile`, `symbol`, XTEA 解密 | `SPLYRA{LAB02_XTEA_SO!!}` |
| **03** | `src/lab03_license_flag.lua` | `liblab03_license.so` | `stubImport(symbol, fixedValue)`（0 / 整数 / 64 位返回值） | `SPLYRA{LAB03_STUB_WIN}` |
| **04** | `src/lab04_callback_flag.lua` | `liblab04_callback.so` | `stubImport(symbol, fn)`（Lua 回调、`args[1..8]`、回调内 `read`/`write`） | `SPLYRA{LAB04_LUA_CB!!}` |
| **05** | `src/lab05_bruteforce_flag.lua` | `liblab05_bruteforce.so` | 复用单实例 + 缓存 `symbol` + `{ timeoutMs, maxInsn }` 爆破 PIN `739` | `SPLYRA{LAB05_PIN_739!}` |
| **06** | `src/lab06_crackme_flag.lua` | `liblab06_crackme.so` | `uc:info()`（`DT_NEEDED: liblab06_env.so`）、`-fstack-protector-strong`（`TPIDR_EL0+0x28` + `__stack_chk_fail`） | `SPLYRA{EMU_LAB_06_PASS}` |

编译并运行全部 6 个关卡：

```bash
./examples/build_labs.sh
./splyra projects push ./examples
./splyra projects run emu-labs
```

也可以在 **Splyra App** 中打开 `emu-labs` 项目，切换到任意 `src/lab0X_*.lua` 或 `src/main.lua` 点击「本地沙箱运行」。宿主机可通过 `ctest` 回归全部关卡：

```bash
cmake -S . -B build/host -G Ninja -DCMAKE_BUILD_TYPE=Release
cmake --build build/host
ctest --test-dir build/host -R emu_labs_e2e --output-on-failure -V
```

---

## 源码构建、当前限制与开源协议

### 源码构建

拉取固定的 Unicorn Engine 2.1.4 子模块后，可使用辅助脚本快速构建：

```bash
git submodule update --init --recursive

# 宿主机 Release 构建与测试（需 cmake / ninja / clang / lld / libluajit-5.1-dev）
./scripts/build_unicorn.sh
ctest --test-dir build/host --output-on-failure --no-tests=error

# Android arm64-v8a 构建（自动探测 ANDROID_NDK_HOME，产物 build/android-arm64/libsplyra_emu.so）
./scripts/build_unicorn.sh android
```

### 当前限制

- `DT_NEEDED` 依赖库仅通过 `uc:info()` 报告，不会递归加载；外部导入符号需显式 `stubImport`。
- 暂不支持非 RELA 的 PLT 重定位。
- `uc:call` 最多支持 8 个整数 / `Ptr` 参数（`x0..x7`）；浮点 / NEON ABI、可变参数与超过 `x7` 的栈参数尚未实现。
- 不会自动执行 `.init_array` 构造函数。
- 暂不支持 `armeabi-v7a`（ARM32）模拟。

### 开源协议

由于静态链接 **Unicorn Engine 2.1.4**，`splyra-emu` 插件本体遵循 **GNU GPL v2.0 (`GPL-2.0-only`)**；头文件 `include/splyra_plugin.h` 单独采用 **MIT License**。
