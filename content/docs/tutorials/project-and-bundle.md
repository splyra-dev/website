---
title: "多文件工程与资源加载"
description: "使用 splyra init 初始化标准化项目、.sly 动静分离打包、多文件 require 模块拆分，以及 Bundle.loadDex / Bundle.loadSo 安全释放与加载。"
badge: "Tutorial · 02"
---

# 多文件工程与资源加载

当逆向脚本变大后，把所有代码塞进单个 `.lua` 文件会很难维护，或者需要附带外部 `.dex`、原生 `.so` 与 JSON 配置。Splyra 提供 `.sly` 多文件工程机制（纯 `ZIP_STORED` 动静分离压缩包 + `mmap` 零拷贝挂载）。

---

## 1. 初始化项目骨架 (`splyra init`)

```bash
./splyra init my-mod --template basic -p com.demo.app
```

可选模板包括 `basic`、`ui`、`dex`、`il2cpp`。生成后的标准目录结构如下：

```text
my-mod/
├── splyra.json          # 项目清单（包名、名称、版本、作用域、构建选项）
├── .luarc.json          # LuaLS 类型补全配置，VS Code 开箱即享提示
└── src/
    ├── main.lua         # 主入口脚本（onNativeInit / onPackageReady 等）
    ├── page.lua         # （可选）独立模块设置页（Ui.Page）
    └── utils/
        └── helper.lua   # 可被 require("utils.helper") 加载的子模块
```

如果脚本需要附带外部资源或二进制库，可按约定目录放置：

- `assets/`：配置文件、模型或文本资源（通过 `Bundle.read` / `Bundle.extract` 访问）
- `dex/`：辅助 `.dex` 文件（通过 `Bundle.loadDex` 加载）
- `libs/<abi>/`：原生 `.so` 动态库（如 `libs/arm64-v8a/libhelper.so`，通过 `Bundle.loadSo` 按 `Sys.abi()` 自动匹配加载）

---

## 2. 打包运行与模块解析 (`splyra -P`)

使用 `-P` 直接将整个目录打包为 `.sly` 并推送运行：

```bash
# 打包推送并运行（自动按 RemoteFile -> --media -> --tmp 投递）
./splyra -P ./my-mod

# 先批量编译为 .luac 字节码再打包（自动匹配目标 ABI）
./splyra -P ./my-mod -b
```

引擎会通过 `mmap` 零拷贝挂载代码包，并自动注册 LuaJIT `package.loaders`。当你在代码中调用 `require("utils.helper")` 时，加载器按以下顺序检索：

1. `src/utils/helper.luac`
2. `src/utils/helper.lua`
3. `src/utils/helper/init.luac`
4. `src/utils/helper/init.lua`
5. 包根对应路径

> **增量资源缓存**：Splyra 将代码包（`code.sly`）与资源包（`res.sly`）分离存储。资源包按 SHA-256 校验，在静态资源未修改时再次运行 `-P` 会自动跳过资源包推送，只更新代码包。

---

## 3. 使用 `Bundle` 读取文件、释放 DEX 与加载 SO

```lua
local Bundle = require("Bundle")
local Java   = require("Java")
local Log    = require("Log")

function onPackageReady(param)
    -- 1. 直接读取包内任意文件字节（找不到返回 nil，不抛异常）
    local cfgBytes = Bundle.read("assets/config.json")
    if cfgBytes then
        local cfg = require("Json").decode(cfgBytes)
        Log.i("bundle", "loaded config version =", cfg.version)
    end

    -- 2. 按 SHA-256 去重释放到目标应用私有 code_cache/splyra_bundle/<hash>/
    --    软失败返回 (nil, err)，不会直接抛错
    local extractedPath, err = Bundle.extract("assets/rules.bin")
    if not extractedPath then
        Log.w("bundle", "extract skipped:", err)
    end

    -- 3. 加载外部 DEX（自动 0444 只读释放以合规 Android 14+，返回 ClassLoader 与路径）
    --    注意：找不到或加载失败会抛出 Lua 错误，需容错请用 pcall 包裹
    local okDex, clOrErr = pcall(Bundle.loadDex, "demo.dex")
    if okDex then
        local Helper = Java.use("com.example.Helper", clOrErr)
        Log.i("bundle", "Helper result:", Helper.ping())
    end

    -- 也可走纯内存 InMemoryDexClassLoader 免落盘加载：
    -- local memCl = Bundle.loadDex("demo.dex", { inMemory = true })

    -- 4. 按当前进程 Sys.abi() 自动匹配 libs/<abi>/ 下对应 .so 并 dlopen
    --    返回完整 Splyra Module 对象，可直接 :call / :hook / :attach / :gotHook
    local okSo, modOrErr = pcall(Bundle.loadSo, "libhelper.so")
    if okSo then
        local sum = modOrErr:call("add", "int32_t (*)(int32_t, int32_t)", 20, 22)
        Log.i("bundle", "native add =", sum)
    end
end
```

### `Bundle` 错误契约速查

| 接口 | 失败行为 | 适用场景 |
| :--- | :--- | :--- |
| `Bundle.read(path)` | 找不到返回 `nil`（不抛错） | 可选读取包内配置或文本 |
| `Bundle.extract(path, [opts])` | 返回 `(nil, err)`（软失败，不抛错） | 提取文件到应用私有 `code_cache` |
| `Bundle.loadDex(path, [opts])` | 直接抛出 Lua 错误（`luaL_error`） | 加载关键 DEX（需容错请 `pcall`） |
| `Bundle.loadSo(nameOrPath, [opts])` | 直接抛出 Lua 错误（`luaL_error`） | 按 ABI 释放并 `dlopen` 原生库（需容错请 `pcall`） |

进一步 API 详情请查阅 [Bundle 与实用工具模块参考](/docs/api/utils)。
