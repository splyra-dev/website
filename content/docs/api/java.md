---
title: "Java Hook 与模糊反射"
description: "LibXposed API 102 反射桥接、`.` 与 `:` 黄金铁律、Java.toBytes/fromBytes 与 byte[]/ByteBuffer 全模块直通、inspect 自省、dumpViewTree、Java.choose 堆扫描、tryUseAny、callSuper、trace 追踪与 findMethod/findField。"
badge: "API · Java"
---
## 8. Java 模块 (`require("Java")`)

基于 **LibXposed API 102 + JNI GlobalRef 自动回收 (`__gc`) + 全局递归锁** 实现的 Java 反射桥接与 Hook 引擎。

### 8.1 黄金铁律（`.` 与 `:`）与核心模型

- **`.`（点号）= Java 世界**：访问 Java 静态属性/方法、实例字段/方法、Getter/Setter 属性简写，一律用 `.`（如 `list.add("a")`、`Toast.makeText(...)`）。若误写成 `list:add("a")`，底层防呆检测会给出明确提示。
- **`:`（冒号）= Splyra 引擎世界**：调用 Splyra 提供的元能力（Hook、重载、反内联、逃生反射等），一律用 `:`（如 `User.isVip:hook(...)`、`chain:proceed()`、`Cls:method("a")`）。

四大核心包装对象：`JavaClass`、`JavaMethod`、`JavaField`、`JavaInstance`（底层持有 `GlobalRef` 并在 Lua GC 时自动 `DeleteGlobalRef`）。

### 8.2 查找类、构造、读写与 Luaj++ 糖衣

```lua
local Java = require("Java")

-- 推荐：直接在 onPackageReady(param) 中写 Java 反射与 Hook，无需包裹 Java.perform() 或判断 isFirstPackage
function onPackageReady(param)
    local User = Java.use("com.game.UserInfo")
    local Toast, Button = Java.import("android.widget.Toast", "android.widget.Button")
    Java.import("android.widget.*") -- 通配符懒加载，通过 widget.TextView 访问

    -- 直接实例化 + 批量属性与事件监听器简写糖
    local btn = Button(Java.topActivity()) {
        text = "确认修改",
        enabled = true,
        onClick = function(v)
            Java.backtrace("BtnClick")
        end,
    }

    -- Getter / Setter / is 简写、私有字段直读、数组与集合 # / [idx]
    local t = btn.text          -- 自动走 getText()
    local act = btn.activated   -- 自动走 isActivated()
    local arr = Java.array("byte", { 0x48, 0x69 })
    print(#arr, arr[0])
end
```

> **注意（Java 数组/List 下标）**：访问 Java 数组和 `List` 元素（如 `arr[0]`、`list[0]`）沿用 Java 语义，采用 **0 起始下标**（`0 .. #arr - 1`）。

| API / 糖衣 | 说明 |
| :--- | :--- |
| `onPackageLoaded(param)` / `onPackageReady(param)` / `onApplicationCreate(app)` / `onSystemServerStarting(param)` | 全局 Java 生命周期入口（详见第 1 节）；`onPackageReady` 时默认 `ClassLoader` 已自动切换，可直接调用 `Java.use(...)` |
| `Java.perform(fn)` / `Java.performNow(fn)` | 兼容快捷封装（适合在 `onNativeInit()` 或 REPL 中使用：未就绪时自动排队等待 `onPackageReady`，已就绪则立即执行） |
| `Java.use(name, [loader])` / `Java.tryUse(...)` | 查找类（支持 `"int"`, `"byte[]"`, `"String"` 等简写；`tryUse` 找不到返回 `nil`） |
| `Java.import(...)` | 支持单个/多个类名导入，以及 `"pkg.*"` 懒加载包代理表 |
| `Java.classLoader()` / `Java.setClassLoader(loader)` / `Java.loadDex(path, [optDir])` | 读取、切换默认 `ClassLoader` 或通过 `DexClassLoader` 动态加载外部 DEX |
| `Java.new(cls, ...)` / `Cls(...)` | 智能重载匹配实例化对象（支持可变参数、显式类型与接口自动代理） |
| `Java.getField(obj, k)` / `Java.setField(obj, k, v)` / `Java.call(obj, k, ...)` | 同名碰撞时的逃生通道（同时也可使用 `Cls:field(k)` / `Cls:method(k, ...)`） |
| `Java.dumpFields(obj)` | 沿继承链导出现有对象全部实例字段值表 |
| `Java.int/long/float/double/short/byte/char/boolean(v)` | 显式基本类型包装，消除 `int` / `long` / `float` / `double` 重载歧义 |

### 8.3 LibXposed API 102 Hook、重载与反内联

> **注意（Hook 参数下标）**：`chain.args[1]`、`chain:arg(1)` 与 `param.args[1]` 均为标准 Lua 数组，采用 **1 起始下标**（第 1 个 Java 形参为 `[1]`，与 `Native.attach` 的 `0` 起始寄存器下标以及 Java 数组的 `0` 起始下标区分）。

```lua
-- 方式 A：API 102 拦截器链（1-indexed chain.args）
local h = User.buyItem:overload("int", "String"):hook(function(chain)
    print("购买 ID:", chain.args[1])
    local ok = chain:proceed(999, chain.args[2])
    return ok or true
end, { priority = 100, exceptionMode = "PROTECTIVE", id = "buy_hook" })

-- 方式 B：before / after 包装糖（param:skip(val) / param.result / param.throwable）
User.getNickname:hook({
    after = function(param)
        param.result = "[Splyra] " .. tostring(param.result)
    end,
})

-- 方式 C：一行流快捷糖与反内联 / Origin 调用
User.isVip:deoptimize()
local h2 = User.isVip:replaceReturn(true)
local h3 = User.verify:hookAll(function(chain) return true end)
local raw = User.calcSign:invokeOrigin(userObj, "abc")

-- 动态开关 / 热替换回调 / 永久摘除（与 Native / Il2Cpp 统一的 HookHandle 契约）
h:enable(false)                 -- 临时旁路直接走 chain:proceed()
h:enable(true)                  -- 恢复拦截
h2:replace(function(c) return false end)
h:unhook()
```

### 8.4 工具函数（数组、Proxy、调用栈、上下文）

| 函数 | 说明 |
| :--- | :--- |
| `Java.cast(obj, cls)` / `Java.instanceOf(obj, cls)` / `Java.classOf(obj)` | 类型检查、视角转换与反向获取 `JavaClass` |
| `Java.array(type, len_or_tbl)` / `Cls:array(...)` | 创建强类型 Java 数组（如 `"byte"`, `"String"`, `"android.view.View"`；`type=="byte"` 也支持直接传入 Lua 字节串） |
| `Java.toBytes(obj, [offset], [len])` | 将 Java `byte[]` 或 `java.nio.ByteBuffer`（无副作用读取 `remaining`）零损转为 Lua 二进制字节串（`offset` 从 0 开始） |
| `Java.fromBytes(data)` / `Java.bytes(data)` | 将 Lua 字节串、字节数组表或 `ByteBuffer` 转为 Java `byte[]` |
| `Java.proxy(ifaces, fn_or_tbl, [loader])` | `java.lang.reflect.Proxy` 动态代理（此外在调用方法或 `onClick=` 赋值时也可直接传 function / table 自动转代理） |
| `Java.backtrace([tag])` | 打印当前 Java 栈帧到 Logcat 并返回栈帧字符串数组 |
| `Java.enumerateClassLoaders()` | 枚举进程内全部活跃 `ClassLoader`（合并 `ActivityThread`/`LoadedApk`、父链与 ART 堆扫描结果） |
| `Java.tryUseAny(name, [opts])` / `Java.useAny(name, [opts])` | 自动跨全部活跃 `ClassLoader` 查找目标类，返回 `cls, loader`（`opts.setDefault = true` 时顺带切为默认 Loader） |
| `Java.choose(clsOrName, [opts_or_limit])` | 通过 ART JVMTI 扫描托管堆并返回活跃 `JavaInstance[]`（`opts` 支持 `limit=64`、`subclasses=true`、`onMatch(inst)`、`onComplete(list)`） |
| `Java.trackInstances(clsOrName, [opts])` | 纯 Java 构造器 Hook + `WeakReference` 活跃实例追踪器（跨版本兜底，支持 `:list()` / `:count()` / `:clear()` / `:unhook()`） |
| `Java.inspect(target, [opts])` | 一键自省 `JavaInstance` / `JavaClass` / 类名（继承链、接口、注解、构造、字段值与方法签名）；`opts` 支持 `maxFields`/`maxMethods`/`includeInherited`/`showValues`/`raw`/`print` |
| `Java.dumpViewTree([target,] [opts])` | 递归导出当前 `Activity` / 指定 `View` / 全部窗口的控件层级、`R.id`、可见性、坐标、文本与 `onClick`/`onTouch`/`onLongClick`/`onChecked` 真实类名；`opts` 支持 `maxDepth`/`visibleOnly`/`allWindows`/`fullNames`/`filter`/`print` |
| `Java.callSuper(obj, superClsOrName, methodName, ...)` | 封装 JNI `CallNonvirtual*Method`，跳过子类重写直接调用父类（或指定祖先类）实现；传 `nil` 默认直接父类 |
| `Java.application()` / `Java.topActivity()` / `Java.context()` | 自动通过 `ActivityLifecycleCallbacks` + `ActivityThread` 追踪宿主 `Application` 与顶层 `Activity` |
| `Java.synchronized(obj, fn)` | 基于 JNI `MonitorEnter` / `MonitorExit` 对任意 Java 对象加锁执行 |
| `Java.xposedInfo()` | 读取 LibXposed 框架名、API 版本、能力标志等元信息 |

#### 二进制互通：Lua 字节串 ⇄ Java `byte[]` / `ByteBuffer`

所有消费二进制数据的引擎模块都**直接接受** Lua 字节串、Java `byte[]` 与 `java.nio.ByteBuffer`，无需先手动转换：

| 模块 | 直通接口 |
| :--- | :--- |
| `Protobuf` | `decodeRaw` / `format`(`dump`) / `isProtobuf` |
| `Crypto` | `md5`/`sha1`/`sha256`/`sha512`/`hmac*`/`crc32`/`hex*`/`base64*`/`aesEncrypt`/`aesDecrypt`（含 `opts.iv`/`aad`/`tag`）/`gzip`/`gunzip`/`deflate`/`inflate` |
| `Log` | `hex` / `hexdump` / `hexString`（识别 Java 字节对象，不会误当内存地址解析） |
| `Fs` | `write` / `writeBytes` / `append` |
| `Json` | `decode` / `tryDecode`（解码 UTF-8 JSON 字节） |
| `Native` | `writeBytes` / `patchBytes` / `disasm(..., { bytes = ... })` |
| `Java` | `loadDexBytes` / `Java.array("byte", data)` |

方向转换用 `Java.toBytes(obj, [offset], [len])`（Java → Lua，`ByteBuffer` 走 `duplicate()` 无副作用读取，不移动原 `position()`）与 `Java.fromBytes(data)`（Lua → Java `byte[]`，也接受字节整数表）。

> 典型陷阱：从 Java 侧拿到的 `byte[]` 在日志里显示为 `[B@4a2b3c`，直接传给 `tostring` 得到的是对象标识而非内容——先 `Java.toBytes(arr)` 再喂给 `Protobuf` / `Crypto`。
> REPL 返回值与 `m:trace()` 遇到 Java 字节对象时会自动附带长度与前 16/24 字节十六进制预览。


### 8.5 `JavaClass` / `JavaMethod` / `JavaField` / `JavaInstance` 与 `HookHandle` 参考

- **`JavaClass`**：由 `Java.use(...)` / `Java.tryUse(...)` / `Java.import(...)` / `Java.classOf(...)` 返回：

| 成员 / 方法 | 说明 |
| :--- | :--- |
| `cls.name` / `cls.simpleName` / `cls.superClass` / `cls.class` | 全限定类名、短类名、父类 `JavaClass \| nil` 及底层 `java.lang.Class` `JavaInstance` |
| `cls["$init"]` / `cls:constructors()` | 获取构造方法组（`JavaMethod`），支持 `:overload(...)` 与 `:hook(...)` |
| `cls.<name>` / `cls.<name>(...)` | 按优先级查找：声明方法（`JavaMethod`）→ 静态字段读取 → 嵌套内部类（`JavaClass`）；写入触发静态字段赋值 |
| `cls(...)` | 智能匹配重载构造方法并返回 `JavaInstance` |
| `cls:method(name, [...typeNames])` | 返回同名 `JavaMethod`；若传入参数类型名（如 `"int", "String"` 或 `"$init", "Context"`）直接锁定单重载 |
| `cls:methods([filter])` | 枚举方法数组（`JavaMethod[]`）；等价于 `cls:findMethods(filter)`，兼容旧字符串/简表也支持全部模糊过滤条件 |
| `cls:findMethod(filter)` / `cls:findMethods([filter])` / `cls:tryFindMethod([filter])` | 高级模糊方法检索（支持通配形参 `"*"` / `".."`、`regex:`、修饰符、`superclass`、注解与 `where` 断言；`tryFindMethod` 未找到返回 `nil`，`findMethod` 抛出详细诊断） |
| `cls:field(name)` / `cls:fields([filter])` | 返回 `JavaField \| nil` 或枚举字段数组（等价于 `cls:findFields(filter)`） |
| `cls:findField(filter)` / `cls:findFields([filter])` / `cls:tryFindField([filter])` | 高级模糊字段检索（支持类型别名/`regex:`、修饰符、`superclass`、注解、`where` 与结构化诊断） |
| `cls:findConstructor([filter])` / `cls:findConstructors([filter])` / `cls:tryFindConstructor([filter])` | 高级构造方法检索（支持 `{ "Context", ".." }` 简写或 `{ params = {}, modifiers = ..., annotations = ... }`） |
| `cls:superChain()` / `cls:interfaces()` / `cls:annotations()` | 返回父类链（`JavaClass[]`，从直接父类至 `Object`）、全量已实现接口（`JavaClass[]`）及类注解全名列表（`string[]`） |
| `cls:array(len_or_tbl)` | 创建该类强类型 Java 数组（等价于 `Java.array(cls.name, ...)`） |
| `cls:deoptimizeAll()` | 对类下全部声明方法执行反内联，返回成功数量 |
| `cls:hookAll([name,] fn_or_opts)` | 批量 Hook 指定方法所有重载或整类方法，返回多句柄（含 `handles` 及统一 `:enable([bool])`/`:isEnabled()`/`:unhook()`/`:isUnhooked()`） |
| `cls:trace([opts_or_filter])` | 批量追踪类下方法入参、返回值、耗时与线程（支持子串/`fn` `filter`、`exclude`、默认过滤 `Object` 噪音、`scope = "declared"\|"super"\|"all"` 与防递归守卫），返回含 `.count` 的组句柄 |
| `cls:inspect([opts])` | 类结构自省快捷方法，等价于 `Java.inspect(cls, opts)` |
| `cls:choose([opts_or_limit])` | 扫描托管堆获取该类的活跃实例（等价于 `Java.choose(cls, opts_or_limit)`） |

- **`JavaMethod`**：由 `cls.foo`、`cls:method(...)`、`cls:findMethod(...)`、`cls:constructors()` 或 `chain.executable` 返回：
  - 属性：`name`、`returnType`、`modifiers`、`isStatic`、`isConstructor`、`declaringClass`（`JavaClass | nil`）、`paramTypes`（`string[]`）、`paramCount`、`isPublic`/`isPrivate`/`isProtected`/`isFinal`/`isSynchronized`/`isBridge`/`isVarArgs`/`isNative`/`isAbstract`/`isSynthetic`、`overloads`（底层 `Executable` 引用数组）。

| 方法 | 说明 |
| :--- | :--- |
| `m(...)` / `m(obj, ...)` | 直接调用静态/构造方法（`m(a, b)`）或显式传入实例调用（`m(obj, a, b)`） |
| `m:overload(...typeNames)` | 精确解析单个重载并返回新 `JavaMethod`（支持 `"int"`, `"byte[]"`, `"String"`, `"android.content.Context"`） |
| `m:hook(fn_or_opts, [opts])` | 对单一重载安装 API 102 Hook：`fn(chain)` 或 `{ before, after, intercept, priority, exceptionMode, id }`，返回 `HookHandle` |
| `m:hookAll(fn_or_opts, [opts])` | 同时 Hook 该方法全部重载，返回支持 `:enable([bool])`、`:isEnabled()`、`:unhook()`、`:isUnhooked()` 的组句柄 |
| `m:replaceReturn(val, [opts])` / `m:nop([opts])` | 快捷 Hook 直接返回常量或 `nil`，返回 `HookHandle` |
| `m:deoptimize()` | 对所有重载触发 `deoptimizeExecutable`，防止内联导致 Hook 失效 |
| `m:invokeOrigin([obj,] ...)` | 绕过所有 Hook 直接调用原方法实现（需先完成 Hook） |
| `m:callSuper(obj, ...)` | 非虚调用当前 `JavaMethod` 声明类对应的实现（跳过子类重写） |
| `m:trace([opts])` | 追踪该方法（含全部重载）的入参、返回值、耗时（微秒精度）、线程与可选调用栈；`opts` 支持 `args`/`retval`/`timing`/`thread`/`backtrace`/`backtraceLimit`/`tag`/`filter`/`onEnter`/`onLeave`/`maxArgLen`/`log`/`priority` |
| `m:annotations()` / `m:signature()` | 返回方法/构造注解全名数组（`string[]`）与人类可读完整签名字符串 |

- **`JavaField`**：由 `cls:field(name)`、`cls:findField(...)` 或 `cls:fields()` 返回：
  - 属性：`name`、`type`、`modifiers`、`isStatic`、`isPublic`/`isPrivate`/`isProtected`/`isFinal`/`isVolatile`/`isTransient`/`isSynthetic`/`isEnum`、`declaringClass`（`JavaClass | nil`）。
  - 方法：`f:get([obj])`、`f:set([obj,] val)`（静态字段可省略 `obj`）、`f:annotations()`、`f:signature()`。

- **`JavaInstance`**：支持 `.method(...)` 实例调用、`.field` 读写、`getter`/`is*`/`setter`/`on*Listener` 糖衣、批量属性赋值 `obj { prop = val }`、`#arr` 长度、`arr[0]` 0 起始索引读写与 `map["key"]` 键值读写、`a == b` 引用同源判断与 `tostring(obj)`。

- **Java `HookHandle`**：`h:enable([bool])`（支持运行期无缝开关旁路）、`h:isEnabled()`、`h:unhook()`、`h:isUnhooked()`，以及单重载句柄独有的 `h:replace(fn_or_opts)`（热替换拦截回调并保留当前启用状态）。

### 8.6 高级模糊反射与继承链检索 (`findMethod` / `findField` / `findConstructor`)

面向混淆后类名/方法名变化或需要精准锁定重载的场景，Splyra 提供与 `Hook` 无缝衔接的筛选与分级诊断能力（返回的 `JavaMethod` 可直接链式调用 `:hook(...)` / `:replaceReturn(...)` / `:invokeOrigin(...)`）：

```lua
local TextView = Java.use("android.widget.TextView")

-- 1. 沿父类链搜索被继承的 setVisibility(int) 并直接 Hook
local setVis = TextView:findMethod({
    name = "setVisibility",
    returnType = "void",
    params = { "int" },
    modifiers = "public !static",
    superclass = true, -- false(仅当前类) | true(含父类链) | "interfaces"(含父类+全部接口)
})

-- 2. 通配形参 "*" (任一单参数) 与 ".." (0..N 个任意参数)，"{}" 表示严格 0 参数
local ctors = TextView:findConstructors({ "Context", ".." })
local noArgCtor = Java.use("java.util.ArrayList"):findConstructor({ params = {} })

-- 3. 正则匹配、Lua 模式与自定义 where 断言 + tryFind* 安全回退
local getters = TextView:findMethods({
    name = "regex:^get(Text|Visibility)$",
    paramCount = { min = 0, max = 1 },
    where = function(m) return m.isPublic and not m.isBridge end,
    superclass = true,
})
local maybeField = TextView:tryFindField({ name = "mContext", superclass = true })
```

| 过滤字段 | 适用范围 | 说明 |
| :--- | :--- | :--- |
| `name` | method / field | 精确名称、`"regex:..."`（Java cached `Pattern`）、`"lua:..."`（Lua pattern）或 `function(name) return bool end` |
| `returnType` / `type` | method (`returnType`) / field (`type`) | 支持常见短名（`"String"`, `"Context"`, `"int[]"`, `"byte[]"`）、`JavaClass`、`"regex:..."`、`"lua:..."`、`function(canon, jvmName)` 或简单类名 |
| `params` | method / constructor | `{}`（严格 0 参数）、`"*"`（匹配任意单个形参）、`".."`（匹配 0..N 个任意位置参数）或具体类型列表；`findConstructor` 亦可直接传 `{ "Context", ".." }` |
| `paramCount` | method / constructor | 精确数量 `2` 或范围 `{ min = 1, max = 3 }`（也支持 `{ 1, 3 }`） |
| `modifiers` | 全部 | 正向/取反修饰符串（如 `"private !static !synthetic !bridge final"`，另支持 `"package"`）、字符串数组或 Java `Modifier` 位掩码整数 |
| `isStatic` | method / field | `true` / `false` 快捷筛选静态与否 |
| `superclass` | method / field | `false`（默认，仅当前类声明）、`true`（沿 `superclass` 链向上查找）、`"interfaces"`（含父类与全量已实现接口，含 `default`/接口静态方法） |
| `annotations` | 全部 | 注解类名（支持短名或 `"regex:..."`）或数组，惰性解析（仅当传入该条件时才触发注解查询） |
| `where` | 全部 | 自定义断言 `function(member) return bool end`；异常会被 `pcall` 安全隔离并在诊断表中标记 `[!]` |
| `optional` / `index` / `last` | 全部 | `optional = true`（找不到返回 `nil`，`tryFind*` 默认开启）；`index` 支持负数逆序（如 `-1`）；`last = true` 取最后一个匹配 |

> **失败分级诊断**：当 `findMethod` / `findField` / `findConstructor`（未设 `optional = true`）匹配数为 `0` 时，Splyra 会输出结构化错误，展示每个过滤条件的逐步收敛计数（定位精确归零条件）、`where` 异常 `[!]` 提示以及最后非空阶段的候选签名列表，便于一键排查签名偏差。
