---
title: "Json / Crypto / Protobuf / Fs / Syscall / Bundle"
description: "零依赖 Json、Crypto（AES/HMAC/gzip/deflate）、无 Schema Protobuf 解码、直连 syscall Fs、免 Root seccomp-bpf Syscall 拦截、Bundle 资源加载与独立打包规范。"
badge: "API · Utils & Bundle"
---
## 11. 内置实用工具模块与自省扩展 (`Json` / `Crypto` / `Fs` / `Native.hookRegisterNatives` / `Bundle`)

基于 Zig `std.json`、`std.crypto` 与 Linux 原生系统调用直接提供零外部依赖的常用逆向能力。所有模块均为纯 Zig 实现，不依赖任何外部 `.so`。`Bundle`（§11.7）额外提供 `.sly` 包内只读文件系统与资源/DEX/SO 释放加载能力。

### 11.1 `Json` 模块 (`require("Json")`)

| API | 说明 |
| :--- | :--- |
| `Json.encode(val, [opts])` | 序列化为 JSON 字符串。`opts = { pretty = true, indent = 2 }` 输出缩进格式（默认紧凑单行） |
| `Json.decode(str, [opts])` | 反序列化；默认把 `null` 转为 Lua `nil`（数组中的 `null` 会被丢弃）。`opts = { keepNull = true }` 时保留为 `Json.null` 哨兵 |
| `Json.tryDecode(str, [opts])` | 安全版本，返回 `(val | nil, err)`，解析失败不抛错 |
| `Json.null` | `null` 哨兵对象，`tostring(Json.null) == "Json.null"`。用于区分「字段不存在」与「字段显式为 null」 |
| `Json.array([tbl])` | 构造一定被编码为空数组 `[]` 的 table（Lua 空表默认编码为 `{}`） |

```lua
local Json = require("Json")
local s = Json.encode({ ok = true, n = 42, msg = "中文\n换行", arr = { 1, 2 }, e = Json.array() })
local v = Json.decode(s)
assert(v.msg == "中文\n换行" and v.arr[2] == 2 and #v.e == 0)

local strict = Json.decode('{"a":null}', { keepNull = true })
assert(strict.a == Json.null)          -- 未开 keepNull 时 a 为 nil

local bad, err = Json.tryDecode("{bad}")
assert(bad == nil and err ~= nil)      -- err 为 SyntaxError 描述
```

### 11.2 `Crypto` 模块 (`require("Crypto")`)

| 分组 | API |
| :--- | :--- |
| 哈希 | `md5(s, [raw])`、`sha1(s, [raw])`、`sha256(s, [raw])`、`sha512(s, [raw])`、`hmacMd5(key, msg, [raw])`、`hmacSha1(key, msg, [raw])`、`hmacSha256(key, msg, [raw])`、`crc32(s)` |
| 编码 | `hexEncode(s)` / `hexDecode(s)`、`base64Encode(s, [urlSafe])` / `base64Decode(s, [urlSafe])` |
| 压缩 | `gzip(s, [level])` / `gunzip(s)`、`deflate(s, [optsOrRaw])` / `inflate(s, [optsOrRaw])` |
| 随机 | `randomBytes(len)`（走 `getrandom` 系统调用） |
| 对称加密 | `aesEncrypt(key, plain, [opts])`、`aesDecrypt(key, cipher, [opts])` |

- `gzip(s, [level])` 与 `gunzip(s)` 采用 RFC 1952（`level` 默认 `6`，可选 `1..9`）；`deflate(s, [optsOrRaw])` 默认生成 zlib 容器（传 `true` 或 `{ raw = true, level = ... }` 输出 raw deflate）。`inflate(s, [optsOrRaw])` 省略第 2 参数时会**先尝试 zlib，失败后自动回退 raw deflate**；均设 64MB 解压上限保护，出错返回 `(nil, err)` 而不抛异常。

- 哈希第 2 参数 `raw = true` 返回原始字节串，默认返回**小写 hex**（长度为摘要字节数的 2 倍，如 `#sha256(s) == 64`）。
- `base64Decode` 兼容无 padding 输入；`urlSafe = true` 使用 `-`/`_` 字母表且自动去除 `=`。
- `aesEncrypt(key, plain, opts)` 中 `key` 长度决定算法：16 字节 = AES-128，32 字节 = AES-256。
  - `opts.mode = "cbc"`（默认）| `"ecb"` | `"ctr"` | `"gcm"`
  - `opts.iv`：cbc/ctr 需 16 字节，gcm 建议 12 字节
  - `opts.padding = "pkcs7"`（默认）| `"none"`（ecb/cbc 有效）
  - `opts.aad`：GCM 附加认证数据
  - **GCM 模式返回两个值**：`cipher, tag`（`tag` 为 16 字节）
- `aesDecrypt(key, cipher, opts)` 返回 `(plain | nil, err)`；GCM 需传 `opts.tag`，认证失败返回 `(nil, "AES-GCM authentication failed")` 而不抛错。

```lua
local Crypto = require("Crypto")
assert(Crypto.sha256("abc") == "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad")
assert(#Crypto.sha256("abc", true) == 32)

local key, iv = "0123456789abcdef", "fedcba9876543210"
local ct = Crypto.aesEncrypt(key, "payload", { mode = "cbc", iv = iv })
assert(Crypto.aesDecrypt(key, ct, { mode = "cbc", iv = iv }) == "payload")

local gcmCt, tag = Crypto.aesEncrypt(key, "secret", { mode = "gcm", iv = "123456789012", aad = "hdr" })
local pt, err = Crypto.aesDecrypt(key, gcmCt, { mode = "gcm", iv = "123456789012", aad = "wrong", tag = tag })
assert(pt == nil and err ~= nil)   -- 篡改被拒绝
```

### 11.9 `Protobuf` 模块 (`require("Protobuf")`)

基于纯 Zig 实现的无 Schema Protobuf Wire Format 递归解析器，适用于协议逆向、未混淆/无 `.proto` 二进制抓包载荷的即时解码与结构打印。

| API | 说明 | 返回值 |
| :--- | :--- | :--- |
| `Protobuf.decodeRaw(bytes, [opts])` | 递归解码 Protobuf 二进制（直通支持 Lua 字节串、Java `byte[]` 与 `ByteBuffer`）。`opts = { recursive = true, maxDepth = 8, asMap = false }`。<br>每条记录含 `field`、`wire`、`wireName`，按类型附带 `value`/`sint`/`u64`/`i32`/`f32`/`f64`/`utf8`/`hex`/`raw`/`message` | `table \| nil, err` |
| `Protobuf.format(bytesOrDecoded, [opts])` | 格式化为 `protoc --decode_raw` 风格多行缩进文本；别名 `Protobuf.dump`（同样直通支持 Java `byte[]` / `ByteBuffer`） | `string \| nil, err` |
| `Protobuf.isProtobuf(bytes)` | 启发式快速判定二进制是否为合法 Protobuf（纯可读文本返回 `false`；支持 `byte[]` / `ByteBuffer`） | `boolean` |

```lua
local Protobuf = require("Protobuf")
local Crypto   = require("Crypto")

-- 常见场景：先解压 gzip / inflate 响应包，再判断并解码 Protobuf
local plain = assert(Crypto.gunzip(rawResp))
if Protobuf.isProtobuf(plain) then
    print(Protobuf.format(plain))
    local fields = Protobuf.decodeRaw(plain, { asMap = true })
    print("field #2 utf8:", fields[2] and fields[2].utf8)
end
```

### 11.3 `Fs` 模块 (`require("Fs")`)

直接走 Linux 系统调用（`openat`/`statx`/`mkdirat`/`unlinkat`/`renameat`/`getdents64`），**完全免疫 `libc` Hook 递归**——当你的脚本 Hook 了 `fopen`/`open`/`read` 时，用 `Fs` 读写日志与文件不会触发自身 Hook。

| API | 返回 |
| :--- | :--- |
| `Fs.read(path)` / `Fs.readBytes(path)` | 文件内容字符串（文本 / 原始字节）；失败返回 `nil, err` |
| `Fs.write(path, data)` / `Fs.append(path, data)` | `true` / `false` |
| `Fs.exists(path)` / `Fs.isFile(path)` / `Fs.isDir(path)` | `boolean` |
| `Fs.stat(path)` | `{ size, isFile, isDir, mode, mtime, ... }` 或 `nil` |
| `Fs.mkdir(path, [recursive=true])` | `boolean`，默认递归创建父目录 |
| `Fs.remove(path)` / `Fs.rename(old, new)` | `boolean` |
| `Fs.list(dirPath)` | 子项名数组（不含 `.`/`..`） |

```lua
local Fs = require("Fs")
local dir = "/data/data/" .. require("Sys").packageName() .. "/files/logs"
assert(Fs.mkdir(dir))
Fs.write(dir .. "/a.txt", "line1\n")
Fs.append(dir .. "/a.txt", "line2\n")
assert(Fs.read(dir .. "/a.txt") == "line1\nline2\n")
assert(Fs.stat(dir .. "/a.txt").size == 12)
assert(#Fs.list(dir) == 1)
```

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

### 11.6 CLI 结构化输出 (`--json`)

`./splyra eval --json`、`info --json`、`doctor --json`、`logs list/show/pull/clean --json` 统一向 **stdout 输出单行合法 JSON**，诊断/进度日志自动分流到 **stderr**，便于管道与 AI 自动化消费：

```bash
./splyra doctor --json | jq '.summary'
# {"ok": 7, "warn": 0, "fail": 0}

./splyra eval --json -p com.app "return 1 + 1" | jq -r '.output'
```

### 11.7 `Bundle` 模块 (`require("Bundle")`) 与多文件 `.sly` 项目

通过 `./splyra init` 与 `./splyra -P <dir>` 运行项目包时，Zig 引擎会通过 `mmap` 零拷贝挂载 `.sly`（纯 ZIP STORE）压缩包并注册 LuaJIT `package.loaders`：

- `require("utils.helper")`：自动按序检索 `src/utils/helper.luac` ➔ `src/utils/helper.lua` ➔ `src/utils/helper/init.luac` ➔ `src/utils/helper/init.lua`（以及包根路径）。
- **三档分发与加载优先级**：**Tier 1 `RemoteFile`**（经 `ContentProvider` 管道流直写） ➔ **Tier 2 `/sdcard/Android/media/<pkg>/.splyra/`**（CLI 用 `adb push` 写入，依赖 adb shell 对目标目录有写权限；`--media` 可强制走此档） ➔ **Tier 3 `/data/local/tmp/`**（`--tmp`）。
- **关于 SAF**：模块内置的 SAF 授权页（MainActivity「授权 Android/media」按钮）目前只保存授权状态，`MediaSafStorage.writePackageFile()` 尚无调用方，**CLI 不使用它投递脚本**。在无 Root 且 adb shell 无法写入目标 media 目录的设备上，请改用 Tier 1 或 Tier 3。
- 资源包（`assets/` + `dex/` + `libs/`）与代码包分离存储，按 SHA256 校验未改动时自动跳过推送。

| 接口 | 说明 |
| :--- | :--- |
| `Bundle.read(path)` | 读取 `.sly` 包内任意文件内容（原始字节串），不存在返回 `nil` |
| `Bundle.exists(path)` | 判断包内路径是否存在（boolean） |
| `Bundle.list([prefix])` | 列出 `code.sly` 与 `res.sly` 中去重后的全部路径（可选按前缀过滤） |
| `Bundle.info()` | 返回 `{ active, codeCount, resCount, entry, manifest }` |
| `Bundle.extract(path, [opts])` | 按内容 SHA256 去重释放到目标应用私有 `code_cache/splyra_bundle/<hash>/`（重复启动秒级复用）；默认按后缀自动设权（`.so` `0755`、`.dex/.jar/.apk` `0444` 只读合规 Android 14+）；支持 `{ dest?, baseDir?, readonly?, executable?, mode?, force? }` |
| `Bundle.loadDex(path, [opts])` | 解析 `path` / `dex/<name>` / `dex/<name>.dex`：默认只读 `0444` 原子释放并调用 `DexClassLoader`，返回 `(ClassLoader, extractedPath)`；支持 `{ inMemory=true }` 走 `InMemoryDexClassLoader` 免落盘，及 `parent`/`nativeLibDir`/`asAppLoader`/`force` |
| `Bundle.loadSo(nameOrPath, [opts])` | 按当前进程 `Sys.abi()` 自动匹配 `libs/<abi>/<name>`、`libs/<abi>/lib<name>.so` 或 `jni/<abi>/...`，`0755` 释放并 `dlopen` 返回完整 Splyra `Module` 对象（可直接 `:call` / `:hook` / `:attach` / `:gotHook`） |

> **错误契约（Error Contract）**：
> - `Bundle.read(path)`：找不到返回 `nil`（不抛异常）。
> - `Bundle.extract(path, [opts])`：找不到或提取失败返回 `nil, err`（软失败，不抛异常）。
> - `Bundle.loadDex(path, [opts])` / `Bundle.loadSo(nameOrPath, [opts])`：找不到、提取失败或加载（`DexClassLoader` / `dlopen`）失败时直接抛出 Lua 错误（`luaL_error`）；如需容错回退，请使用 `pcall` 包裹。
>
> **补充**：`Java.loadDex(dexPath, optDirOrOpts)` 现也支持传入 `{ optDir?, nativeLibDir?, parent? }` 表，以及 `Java.loadDexBytes(bytes, [parent])` 直接内存加载。

### 11.8 独立模块 APK 打包 (`./splyra build`)

使用 `./splyra build <project_dir>` 可将任意 Splyra 项目秒级封装为**完全独立可安装的 Xposed 模块 APK**（基于 `./gradlew buildStub` 产出的极简 `:stub` 壳，无需 Gradle/源码环境）：

```bash
# 使用项目或全局 ~/.splyra/keystore.properties 正式签名打包
./splyra build ./my-mod --name "我的模块" --id com.author.mymod --scope com.target.app

# 本地临时测试签名 + 自动安装到手机（还支持 --ext .apK / --sly 单文件导出）
./splyra build ./my-mod --debug-sign --install
```

- **Stub 壳放置与查找顺序**：纯脚本用户拿到发布页分发的 `Splyra-stub-*.apk` 后，只需将其放到全局 **`~/.splyra/stub/`**（或单项目的 `<project>/.splyra/stub/`）即可直接运行 `./splyra build`（无需源码仓库、JDK 或 Gradle）；CLI 按 `--stub` ➔ `SPLYRA_STUB_APK` ➔ `<project>/.splyra/stub/` ➔ `~/.splyra/stub/` ➔ 仓库 `app/release/` 依次查找。
- **自动按需瘦身 (`dexkit`)**：默认 `"auto"` 扫描 `src/**/*.lua`；仅当脚本显式调用 `require("Dex")` 或 `Java.dex` 时才保留 `libdexkit.so`，否则自动裁剪以减小包体积（若仅使用离线描述符或需强制开关，可用 `--dexkit` / `--no-dexkit` 或在 `splyra.json` 配置 `build.dexkit`）。
- **Standalone 安全隔离**：打包后的独立模块内嵌只读 `assets/splyra_code.sly` / `assets/splyra_res.sly`（通过 `mmap` 零拷贝挂载），默认锁定内置加载源（不回退外部 `RemoteFile` / `/sdcard/Android/media` / `/data/local/tmp`）、默认关闭 `@splyra_repl` 调试套接字与持久化落盘日志（可按需加 `--debug-repl` / `--session-log` 开启）。
- **混合设置页与桌面图标开关**：
  - 支持 `--page <path>`（或在 `splyra.json` 配置 `"page"`，或按约定放置 `src/page.lua`）启用自定义 `Ui.Page` 设置页；传 `--no-page` 或 `--page ""` 可强制剥离自定义设置页并回退纯原生信息页。未配置时默认以纯原生详情页零延迟展示激活状态与作用域。
  - 默认隐藏桌面图标（仅从 LSPosed 模块设置打开），可通过 `--launcher-icon` / `splyra.json` 中 `launcherIcon: true` 启用 `<activity-alias>` 桌面入口，或 `--no-launcher-icon` 显式关闭。
  - CLI 会自动将 Manifest 中 `<provider>` 的 authority 从 `com.kulipai.splyra.stub.placeholder.XposedService` 改写为 `<id>.XposedService`，确保多个独立模块同时安装零冲突且均可使用 `RemotePreferences`。
- **4 级签名密钥优先级**（格式兼容 `keystore.properties`）：
  1. CLI 显式指定：`--keystore-props <file>` 或 `--keystore <jks> --ks-alias <alias> --ks-pass <pass|env:VAR|file:PATH>`
  2. 项目目录 `<project>/keystore.properties`（或 `splyra.json` 中 `signing.keystoreProperties`）
  3. 全局 `~/.splyra/keystore.properties` ➔ 仓库根目录 `keystore.properties`
  4. `--debug-sign` 自动生成并使用 `~/.splyra/debug.keystore`
