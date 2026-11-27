---
title: "Il2Cpp (Unity) 模块"
description: "纯 Zig 实现的 Unity IL2CPP 运行时分析模块：自动等待 Domain、metadata/dump.cs 转储、实例扫描与无痕 Mock。"
badge: "API · Il2Cpp"
---
## 7. Il2Cpp 模块 (`require("Il2Cpp")`)

纯 Zig 实现的无侵入 Unity IL2CPP 运行时分析、一键静态/动态篡改、Metadata/C# 头文件转储与实例扫描模块（支持 Unity 2018 – Unity 6，符号查找优先走纯内存 ELF `.dynsym`/`.symtab` 解析以绕过 linker namespace 限制）。

```lua
local Il2Cpp = require("Il2Cpp")
local Log = require("Log")

Il2Cpp.perform(function()
    -- 1. 导出内存解密后的 global-metadata.dat 与 dump.cs
    Il2Cpp.dumpMetadata("/data/local/tmp/global-metadata.dat")
    Il2Cpp.dumpCs("/data/local/tmp/dump.cs")

    -- 2. 查找类、查看返回枚举可能值、动态/静态一键改返回值
    local cls = Il2Cpp.class("Game", "PlayerStats")
    local m = cls:method("GetGold")
    m:mock(999999) -- 不改 .text，动态替换返回值

    -- 3. 扫描活跃托管实例并读取/调用成员
    for _, inst in ipairs(cls:instances(10)) do
        Log.i("gold=", inst:get("gold"), "name=", inst:get("playerName"))
        inst:call("AddGold", 100)
    end
end)
```

### 7.1 初始化、转储与全局查找

| 函数 | 说明 | 返回值 |
| :--- | :--- | :--- |
| `Il2Cpp.perform(fn, [opts_or_lib])` | 自动等待 `libil2cpp.so` 加载与 RootDomain 就绪后再异步执行 `fn()`；若已就绪则同步立即执行。`opts` 可传 `{ lib = "libil2cpp.so", timeoutMs = 30000 }` | 无（同步命中时透传 `fn()` 返回值） |
| `Il2Cpp.init([lib_name="libil2cpp.so"])` | 立即解析 `il2cpp_*` API 并检测 Domain 是否就绪（传 `"self"` 可解析当前进程导出符号） | `boolean` |
| `Il2Cpp.isReady()` | 当前是否已绑定就绪的 IL2CPP 运行时 | `boolean` |
| `Il2Cpp.modBase()` | 返回 `libil2cpp.so` 基址 | `Ptr \| nil` |
| `Il2Cpp.assemblies()` | 枚举所有已加载程序集（`Image` 对象数组） | `Image[]` |
| `Il2Cpp.image(name)` | 按镜像名查找（自动忽略 `.dll` 后缀与大小写，如 `"Assembly-CSharp"`） | `Image \| nil` |
| `Il2Cpp.class(ns_or_name, [name], [image_name])` | 查找类：支持 `Il2Cpp.class("Game.Player")`、`Il2Cpp.class("Game", "Player")` 或全局类名 | `Class \| nil` |
| `Il2Cpp.classes([image_or_filter])` | 枚举匹配镜像名或类名/命名空间子串的所有类 | `Class[]` |
| `Il2Cpp.object(ptr)` | 将裸指针包装为 `Il2CppObject` 便利对象 | `Object \| nil` |
| `Il2Cpp.objectNew(cls_ptr)` | 调用 `il2cpp_object_new` 分配托管对象裸指针 | `Ptr \| nil` |
| `Il2Cpp.choose(cls_or_name, [limit=64])` | 扫描 `rw-p` 匿名/堆内存（`obj[0] == klass`），不依赖 Unity 主线程返回活跃实例 | `Object[]` |
| `Il2Cpp.string(utf8)` | 调用 `il2cpp_string_new` 构造托管 `System.String*` | `Ptr \| nil` |
| `Il2Cpp.readString(ptr)` | 读取托管 `Il2CppString*` 转为 UTF-8 Lua 字符串 | `string \| nil` |
| `Il2Cpp.findMetadata()` | 在 `/proc/self/maps` 可读数据段中定位解密后的 `global-metadata.dat`（Magic `0xFAB11BAF`） | `{ addr, size, version, pathHint } \| nil` |
| `Il2Cpp.dumpMetadata(out_path)` | 从内存完整转储解密后的 `global-metadata.dat` 到指定路径 | `{ addr, size, version, pathHint, outPath } \| (nil, err)` |
| `Il2Cpp.dumpCs([out_path], [filter])` | 无需魔数完整，直接基于实时 IL2CPP 运行时生成 `dump.cs`（带 RVA/VA/字段偏移/Enum 值）；不传路径则返回字符串 | `string` / `(true, bytes)` / `(nil, err)` |

### 7.2 `Class` / `Image` / `Field` / `Object` 对象

- **`Image`**：属性 `name`、`filename`、`assembly`、`image`、`classCount`；方法 `img:class(ns_or_name, [name])`、`img:classes([filter])`。
- **`Class`**：属性 `ptr`、`name`、`namespace`、`fullName`、`imageName`、`parentPtr`、`flags`、`isEnum`、`isValueType`、`isInterface`、`instanceSize`；方法：
  - `cls:method(name, [argc])`、`cls:methods([filter])`
  - `cls:field(name)`、`cls:fields()`、`cls:static(name)`、`cls:setStatic(name, val)`
  - `cls:parent()`、`cls:new()`、`cls:instances([limit=64])`
  - `cls:enumValues()` -> `{ NAME = value, ... }`
  - `cls:dumpCs()` -> 单类 C# 声明文本
  - `cls:info([opts])` / `cls:summary([opts])` -> 紧凑自省表（`name`/`namespace`/`fullName`/`image`/`parent`/`fieldCount`/`methodCount` + 截断版 `fields`/`methods` + `truncated`），`opts = { limit }` 控制成员列表条数；适合终端打印与 AI 消费
  - `cls:trace([opts_or_filter])` -> 批量 Hook 类下所有非抽象方法，返回含 `handles` 与统一 `:enable([bool])`/`:isEnabled()`/`:unhook()`/`:isUnhooked()` 的组句柄
- **`Field`**：属性 `ptr`、`name`、`offset`、`flags`、`isStatic`、`isLiteral`、`isReadOnly`、`type`、`kind`、`enumValue`；方法 `f:get([obj])`、`f:set([obj,] val)`。
- **`Object`**：属性 `ptr`、`class`；方法 `obj:get(field_name)`、`obj:set(field_name, val)`、`obj:call(method_name, ...)`（均支持自动沿父类继承链查找）。

### 7.3 `Method` 快捷补丁、Mock、Tracing 与调用

`Method` 属性包含：`ptr`（`MethodInfo*`）、`va`（`methodPointer`）、`rva`、`name`、`flags`、`isStatic`、`isVirtual`、`isAbstract`、`paramCount`、`returnType`、`returnKind`、`isReturnEnum`、`params`。

| 方法 | 说明 |
| :--- | :--- |
| `m:retBool([val=true])` | 静态修改 `.text` 使方法直接返回布尔值，返回 `MemoryPatch`（可 `:restore()`） |
| `m:retInt(val)` | 静态修改 `.text` 使方法直接返回整数，返回 `MemoryPatch` |
| `m:nop()` | 静态在 `.text` 写入对应架构直接返回指令（`RET`/`C3`/`BX LR`），返回 `MemoryPatch` |
| `m:patchHex(hex, [autoApply=true])` | 静态写入自定义十六进制机器码，默认立即 `:modify()` 并返回 `MemoryPatch`（与 `Native.patchHex` 一致，传 `false` 可延迟生效） |
| `m:mock(val_or_fn)` | **不修改 `.text` 代码段**，返回统一 `HookHandle`（支持 `:enable(bool)`、`:isEnabled()`、`:unhook()`、`:isUnhooked()` 及直接绑定 `Ui.HookSwitch`）：<br>- 传**常量**（`bool`/`int`/`float`/`double`/`string`/`nil`）：在 `onEnter` 调用 `ctx:skip(...)` **直接跳过原函数体执行**并立即返回该常量（其中 `float32`/`float64` 会在 `onLeave` 写入 `s0`/`d0`/`xmm0` 浮点返回寄存器）；<br>- 传 **`function`**：`void` 方法在 `onEnter(args, ctx)` 执行（不跳过原体），有返回值方法在 `onLeave(retval, ctx)` 中回调（原函数体已执行，若回调返回非 `nil` 值则替换返回值）；<br>- 传 **`{ onEnter, onLeave }` 表**：直接透传给 `va:attach(...)` |
| `m:setPointer(new_ptr)` / `m:restorePointer()` | 直接改写 `MethodInfo->methodPointer` 指针（不修改 `.text`、不插跳板），适合拦截反射/虚表调用 |
| `m:hookVTable(sig, fake_fn)` | 在所属 `Il2CppClass` 尾部 VTable 槽位替换函数指针（`fake_fn(orig, ...)`），返回统一 `HookHandle`（含 `slot`, `orig`, `:enable([bool])`, `:isEnabled()`, `:unhook()`, `:isUnhooked()`） |
| `m:attach(opts_or_fn)` / `m:hook(sig, fake)` | 等价于在 `m.va` 上调用 `Native.attach` / `Native.hook` |
| `m:possibleReturns()` | 静态分析返回值可能空间（`bool` 返回 `{false, true}`，枚举自动展开 `enumValues()`，其余返回提示） |
| `m:observe([opts])` | 采样器：统计去重后的全部返回值，返回含 `values()`、`counts()` 及统一 `:enable([bool])`/`:isEnabled()`/`:unhook()`/`:isUnhooked()` 的句柄，`opts = { log = false, args = false, onValue = fn }` |
| `m:trace([opts])` | 等价于开启 `log = true, args = true` 的 `observe()`，实时打印调用者 `this` 与返回值 |
| `m:invoke(obj_or_nil, ...)` | 通过 `il2cpp_thread_attach` + `il2cpp_runtime_invoke` 线程安全反射调用，自动封送 `string`/原始类型并拆箱返回值 |
| `m:fn(sig)` / `m:call(sig, ...)` | 等价于 `m.va:fn(sig)` / `m.va:call(sig, ...)` 直调机器码入口 |
