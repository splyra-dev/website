---
title: "DexKit 与 Smali 自省"
description: "DexKit 2.3.0 引擎、Dex.cached 版本感知缓存、findClasses/findMethods/findFields 全量查询 DSL、hookDynamicLoad 动态加载拦截、离线 Smali 与交叉引用。"
badge: "API · Dex"
---
## 10. Dex 模块 (`require("Dex")` / `Java.dex`)

基于 **DexKit 2.3.0 C++ 引擎（严格惰性加载 `libdexkit.so`）+ 版本感知原子磁盘缓存 + 离线纯 Java 描述符解析** 构建的高性能全 APK / 内存 DEX 检索与交叉引用分析模块。

```lua
local Dex = require("Dex") -- 或通过懒加载别名 Java.dex 访问

-- 1. 推荐：版本感知磁盘缓存（冷启动扫描一次并自动 close 释放内存；热启动零扫描且完全不加载 libdexkit.so）
local targets = Dex.cached("vip_hooks_v1", function(d)
    return {
        isVip = d:findMethod({
            packages = { "com.app.vip" },
            usingStrings = { "vip_check_failed" },
            returnType = "boolean",
            modifiers = "public !static !synthetic",
        }),
        userMgr = d:findClass({
            usingStrings = { "UserSession" },
            fields = { { type = "String", modifiers = "private" } },
        }),
    }
end)

-- 2. 一键转回 Java 对象并直接 Hook（离线命中缓存时纯 Java 解析，zero native overhead）
local h = targets.isVip:hook(function(chain) return true end)
local cls = targets.userMgr:toJava()
```

### 10.1 惰性加载、会话管理、内存 DEX 与版本感知缓存

| API | 说明 |
| :--- | :--- |
| `Dex.isLoaded()` | 查询当前进程是否已加载 `libdexkit.so`（未调用 `open`/`with` 或命中 `Dex.cached` 时始终为 `false`） |
| `Dex.open([opts])` | 创建检索会话 `DexSession`；`opts` 可传 APK 路径字符串或 `{ apk, path, classLoader, bytes, memory = true, threads, fullCache }` |
| `Dex.with([opts,] fn)` | 作用域自动管理会话：`fn(session)` 执行完毕或抛错后自动 `:close()` 释放 C++ 内存 |
| `Dex.cached(key, [opts,] fn)` | 版本感知持久化缓存（绑定包名、`longVersionCode`、APK 大小、时间戳，以及默认自动计算的 `string.dump(fn)` SHA-256 与可选 `opts.version`，防改规则命中旧缓存）；命中直接还原对象并跳过 `fn`（不加载 `.so`），未命中自动走 `Dex.with` 构建并原子落盘；可传 `autoInvalidate = false` 关闭函数哈希 |
| `Dex.setDefaultLimit(n)` / `Dex.getDefaultLimit()` | 设置/读取 `findClasses` / `findMethods` / `findFields` / `batchFind*` 的默认返回条数上限（默认 `0` 不限制；单次查询可传 `limit` / `offset` 覆盖） |
| `Dex.clearCache([key])` / `Dex.cacheInfo()` | 清理指定或全部缓存文件 / 查看缓存目录、指纹与各缓存有效性状态 |
| `Dex.exportDex(outDir, [opts])` / `d:exportDex(outDir)` | 导出当前会话解析到的全部 DEX（可配合 `{ memory = true }` 转储热更新/加壳内存 DEX） |
| `Dex.hookDynamicLoad([cb], [opts])` | 拦截 `DexClassLoader` / `PathClassLoader` / `InMemoryDexClassLoader` / `DexFile.loadDex`，回调 `cb(info)` 提供 `kind`/`loader`/`path`/`readBuffer(i)`/`saveTo(dest)`/`openDex()`；支持 `opts = { dumpDir, autoSetClassLoader, includePathClassLoader, includeDexFile }` |
| `Dex.close()` / `Dex.closeAll()` | 关闭默认共享会话或全部活跃 `DexSession` |
| `Dex.class(desc)` / `Dex.method(desc)` / `Dex.field(desc)` | 离线构造描述符对象（不开启 DexKit 会话、不加载 `.so`），可直接 `:toJava()`/`:hook()`。<br>格式示例：`Dex.class("com.x.Y")` 或 `"Lcom/x/Y;"`；`Dex.method("Lcom/x/Y;->flag(I)V")`（需完整方法描述符，传类描述符会报错）；`Dex.field("Lcom/x/Y;->count:I")` |

#### 检索与会话方法

| API | 说明 | 返回值 |
| :--- | :--- | :--- |
| `Dex.findClasses(q)` / `d:findClasses(q, [mode])` | 查询全部匹配类（受默认上限或 `limit`/`offset` 约束）；`mode` 可选 `"all"` \| `"single"` \| `"try"` | `DexClass[]` |
| `Dex.findClass(q)` / `d:findClass(q)` | 查询单个匹配类；找不到或未设 `optional` 时抛错 | `DexClass` |
| `Dex.tryFindClass(q)` / `d:tryFindClass(q)` | 安全查询单个类，未找到返回 `nil` | `DexClass \| nil` |
| `Dex.findMethods(q)` / `d:findMethods(q, [mode])` | 查询全部匹配方法（支持分页 `limit` / `offset`） | `DexMethod[]` |
| `Dex.findMethod(q)` / `d:findMethod(q)` | 查询单个匹配方法；找不到时抛错 | `DexMethod` |
| `Dex.tryFindMethod(q)` / `d:tryFindMethod(q)` | 安全查询单个方法，未找到返回 `nil` | `DexMethod \| nil` |
| `Dex.findFields(q)` / `d:findFields(q, [mode])` | 查询全部匹配字段 | `DexField[]` |
| `Dex.findField(q)` / `d:findField(q)` | 查询单个匹配字段；找不到时抛错 | `DexField` |
| `Dex.tryFindField(q)` / `d:tryFindField(q)` | 安全查询单个字段，未找到返回 `nil` | `DexField \| nil` |
| `Dex.batchFindClasses(q)` / `d:batchFindClasses(q)` | 单遍扫描按 `groups` 常量字符串分组检索类 | `table<string, DexClass[]>` |
| `Dex.batchFindMethods(q)` / `d:batchFindMethods(q)` | 单遍扫描按 `groups` 常量字符串分组检索方法 | `table<string, DexMethod[]>` |
| `Dex.getClass(c)` / `Dex.getMethod(m)` / `Dex.getField(f)` | 按 `JavaClass` / `Dex*` 或描述符从会话取对象（会话实例 `d:getClass` / `d:getMethod` / `d:getField` 等价） | `DexClass \| DexMethod \| DexField \| nil` |
| `d:info()` / `d:dexCount()` / `d:close()` | 获取会话元信息（`{ dexCount, ... }`）、DEX 数量或关闭当前 `DexSession` | `table` / `integer` / `boolean` |

### 10.2 查询条件 DSL (`findClass` / `findMethod` / `findField` / `batchFind*`)

- **字符串匹配前缀**（适用 `name`、`className`、`source`、`superClass`、`usingStrings` 等）：支持 `"exact"`（类名/方法名默认）、`"contains:"`（`usingStrings` 默认）、`"starts:"`、`"ends:"`、`"regex:"`（映射到 DexKit `SimilarRegex`，仅支持 `^`/`$` 锚点的类正则部分匹配，不支持 `.*`/`[a-z]` 等完整 PCRE 语法；复杂正则请配合 `where` 回调）、`"eq:"`/`"="` 与不区分大小写前导 `"i:"`（如 `"i:starts:com.app"`），或 `{ value, match, ignoreCase }` 表。
- **包与范围约束**：`packages`、`excludePackages`、`ignorePackagesCase`、`inClasses`、`inMethods`、`inFields`。
- **修饰符与标志位**：`modifiers`（如 `"public !static !synthetic !bridge"`、`"package"` 或 Java `Modifier` 位掩码）、`accessFlags`（原始 DEX flag，支持 `constructor`/`declared_synchronized`）、`isStatic`。
- **方法/字段专属条件**：
  - `returnType` / `type`（支持 `"String"`, `"Context"`, `"int[]"`, `JavaClass`, `DexClass` 或 matcher）
  - `params`（`{}` 严格 0 参、`{"Context", "*"}`、含 `".."` 时自动转最小参数约束+Lua 精确通配匹配）、`paramCount`（整数或 `{ min, max }`）
  - `usingNumbers`（整数、浮点，或 `"long:10001"` / `"float:0.5"` / `Java.long(...)` / `Java.float(...)`）
  - `usingFields`（描述符或 `{ descriptor/name/type, usingType = "read"|"write"|"any" }`）
  - `invokes` / `callers` / `readers` / `writers`（描述符或嵌套 `MethodMatcher`）
  - `opCodes`（操作码数组或 smali 指令名数组如 `{ "iget-object", "invoke-virtual" }`，或 `{ opNames, match, size }`）
  - `annotations`（注解名/数组或 `{ type, usingStrings, elements }`）
  - `allOf` / `anyOf` / `noneOf`（布尔组合）、`where`（Lua 后置断言）、`index`（支持负索引）/ `last` / `optional`、`limit` / `offset`（结果分页防爆，无 `where`/`..` 时下推 Kotlin 侧先切片再序列化）。
- **批量字符串检索**：`d:batchFindClasses({ packages = ..., groups = { keyA = { "str1", "starts:str2" }, ... } })` 与 `d:batchFindMethods(...)` 单遍扫描返回分组结果表。注意：`groups` 中的每个列表匹配的是 **DEX 方法体/类中引用的字符串常量（`usingStrings`）**，而非类名或方法名。

### 10.3 `DexClass` / `DexMethod` / `DexField` 结果对象与交叉引用

| 对象 | 属性与方法 |
| :--- | :--- |
| **`DexClass`** | 属性：`name`、`simpleName`、`descriptor`、`sourceFile`、`modifiers`、`accessFlags`、`methodCount`、`fieldCount`、`interfaceCount`、`isPublic`/`isStatic`/`isInterface`/`isAbstract`/`isSynthetic`/`isEnum`等。<br>方法：`:toJava([loader])`、`:superClass()`、`:interfaces()`、`:methods()`、`:fields()`、`:annotations()`、`:findMethod(q)`/`:findMethods(q)`/`:tryFindMethod(q)`、`:findField(q)`/`:findFields(q)`/`:tryFindField(q)`、`:info([opts])`/`:summary([opts])`、`:xrefs([opts])`、`:smali([opts])`、`:snippet([opts])`（离线缓存命中时 `:smali()` 直接解包 APK DEX，无需加载 `libdexkit.so`） |
| **`DexMethod`** | 属性：`name`、`className`、`descriptor`、`methodSign`、`returnType`、`paramTypes`、`paramCount`、`modifiers`、`accessFlags`、`isConstructor`、`isStatic`、`isSynthetic`/`isBridge` 等。<br>方法：`:toJava([loader])`、`:hook(fn_or_opts)`、`:replaceReturn(val)`、`:nop()`、`:deoptimize()`、`:invokeOrigin(...)`、`:signature()`、`:declaredClass()`、`:callers()`、`:invokes()`、`:usingStrings()`、`:usingNumbers()`、`:usingFields()`、`:opCodes()`、`:opNames()`、`:annotations()`、`:paramNames()`、`:info([opts])`/`:summary([opts])`、`:xrefs([opts])`、`:smali([opts])`、`:snippet([opts])` |
| **`DexField`** | 属性：`name`、`className`、`descriptor`、`type`、`typeSign`、`modifiers`、`accessFlags`、`isStatic`/`isPublic`/`isFinal`/`isSynthetic` 等。<br>方法：`:toJava([loader])`、`:get([obj])`、`:set([obj,] val)`、`:signature()`、`:declaredClass()`、`:readers()`、`:writers()`、`:annotations()`、`:info([opts])`/`:summary([opts])`、`:xrefs([opts])`、`:snippet([opts])` |

---

### 11.5 自省、Smali 反汇编与交叉引用扩展

`DexClass` / `DexMethod` / `DexField` 在 §10.3 基础方法之上新增以下能力（详见 §10.3 表格）：

| 方法 | 说明 |
| :--- | :--- |
| `:info([opts])` | 紧凑自省表：基本信息 + 结构化成员摘要。`opts = { limit, smali = true, maxLines }` |
| `:summary([opts])` | 极简单表摘要，适合终端打印与 AI 消费；`opts = { maxLines, maxMethods, headersOnly }` |
| `:xrefs([opts])` | 交叉引用聚合：`{ callers, invokes, readers, writers, usingStrings, usingNumbers, usingFields }`；`opts = { limit }` |
| `:smali([opts])` | 纯 Kotlin Dalvik 反汇编（完整 DEX 035~041 指令、分支/`try-catch` 标签、`switch`/`array-data` payload） |
| `:snippet([opts])` | 带 `Descriptor:` 头部的可读片段，适合快速查看 |

`smali()` / `summary()` / `snippet()` 的公共参数：

- `maxLines`：最大输出行数，**默认 200~250（视方法不同）；`maxLines <= 0` 表示完整输出**，超限时末尾追加 `# ... truncated (N more lines; pass { maxLines = 0 } for full output)`
- `headersOnly`：仅输出签名/字段声明等头部，不含方法体（适合大类的类级 `smali()`）
- `maxMethods`：类级反汇编时最多展开的方法数

**离线能力**：缓存命中（`Dex.cached`）或 `Dex.method(...)` 构造的对象，`:smali()` / `:info()` / `:snippet()` 直接解包 APK 的 DEX，**全程不加载 `libdexkit.so`**；`bytes = ...`（内存 DEX）会话同样支持。

```lua
-- 离线：不开启会话、不加载 .so
local m = Dex.method("Lcom/app/MainActivity;->flag(I)V")
print(m:smali({ maxLines = 60 }))
print(m:info({ smali = true, maxLines = 40 }).smali)

-- 在线：交叉引用
Dex.with(function(d)
    local m2 = d:findMethod({ packages = { "com.app" }, name = "flag" })
    local x = m2:xrefs({ limit = 20 })
    print("callers:", #x.callers, "strings:", #x.usingStrings)
    print(m2:declaredClass():smali({ headersOnly = true, maxLines = 80 }))
end)
```
