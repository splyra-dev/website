---
title: "splyra CLI 命令行参考"
description: "全面覆盖 splyra 21 个子命令、projects 双向同步、scripts 多项目槽位、Host Sandbox、原生插件管理、无注入 Pure-KPM 代理、Windows 支持与 2 亿指令看门狗。"
badge: "CLI Reference"
---

`splyra` CLI 与设备端模块 APK **各自独立发版**，没有强制的版本对应要求。统一返回退出码约定：**`0` 表示成功，`1` 表示失败**（`--json` 与普通终端模式一致）。

> **Windows 支持**：仓库根目录的 `splyra.bat` 会自动探测 `py -3` → `python` → `python3`，PowerShell / CMD 里直接用 `.\splyra ...` 即可；[GitHub Releases](https://github.com/splyra-dev/Splyra/releases) 另提供免 Python 的独立可执行文件 `splyra-windows-x64.exe`。两者与 Unix `./splyra` 接受完全相同的参数，内部统一按 UTF-8 解码子进程输出。

---

## 全部 21 个子命令总览

| 命令 | 说明 |
| :--- | :--- |
| `./splyra init <dir> [--template basic\|ui\|dex\|il2cpp] [-p <pkg>]` | 创建标准化 Splyra 项目目录（含 `splyra.json`、`.luarc.json` 与 LuaLS 类型补全） |
| `./splyra compile <src> [-o <dst>] [--arch 32\|64]` | 离线用宿主机 LuaJIT 把 `.lua` 编译为 `.luac` 字节码（无需连接设备） |
| `./splyra build <dir>` | 将项目秒级打包为**独立可安装的 Xposed 模块 APK**（自动裁剪 DexKit、16KB 对齐并签名）；加 `--sly` 仅导出单文件 `.sly` |
| `./splyra run` / `-p <pkg> -s <file.lua>` | 推送脚本、强停并重启目标应用，同时跟踪日志（加 `--no-log` 不阻塞跟日志；`-P <dir>` 打包 `.sly` 项目运行；`-b` 编译 `.luac`） |
| `./splyra watch -p <pkg> -s <hook.lua>` / `-P <dir>` | **脚本保存自动热重载**：监听本地 `.lua` 或多文件项目目录，保存后自动执行 `Splyra.reloadScript` / `reloadProject`（先 Soft Reset 清理旧 Hook/Patch/Overlay/定时任务再重跑并重触发生命周期），全程免强杀重启 App；可选 `--no-log`、`--push`、`--interval` |
| `./splyra info` | 查看模块版本、作用域及运行中的目标进程 |
| `./splyra reload [pkg]` / `-r` | 触发 LibXposed API 102 **模块热重载**（不杀 App）。**仅在更新了 Splyra 模块 APK 后用于让新模块代码生效，不会重跑 Lua 脚本**；热跑新 Lua 请用 `watch` 或 `eval -f` |
| `./splyra scope list` / `scope add <pkg>` | 查看或申请将包名加入 LSPosed 模块作用域 |
| `./splyra push` | 推送本地脚本或 `.sly` 项目到手机端（默认优先 `RemoteFile`），不自动重启目标 |
| `./splyra scripts [list\|pause\|resume\|rm\|clear]` | 统一管理 `RemoteFile` 与 `Android/media` 持久化脚本及 App 已部署多项目（支持 `--slot <s>`、`--media`、`--all`、`--json` 及软暂停/恢复） |
| `./splyra projects (project) <list\|info\|files\|read\|write\|rm-file\|pull\|push\|create\|deploy\|rm>` | 双向管理 App 内自建项目与多文件代码（支持 `pull`/`push` 目录同步、`create` 模板含 `sandbox`、`deploy --launch` 与 `--json`） |
| `./splyra log [-c] [-t Splyra,MyTag]` | 清空缓冲区并实时监听指定 Tag 的 Logcat 输出 |
| `./splyra logs list/show/pull/clean -p <pkg>` | 会话持久化日志管理：列出 / 查看末尾原文（支持 `-g` 过滤）/ 拉取全部 / 按保留份数清理 |
| `./splyra doctor [-p <pkg>]` | 环境自检：宿主机 `adb`/`luajit`、设备连接、`su`、模块安装、LSPosed 激活、作用域；带 `-p` 时额外校验目标 ABI、IPC 套接字与已部署脚本 |
| `./splyra update (check-update) [--check] [--apply] [--stub] [--app] [--json]` | 检查 GitHub Releases 各通道最新版本（`check-update` 为别名）；`--apply` 原地更新 CLI、`--stub` 下载最新 Stub 壳、`--app` 通过 ADB 更新手机端 App |
| `./splyra uninstall [--dry-run] [--cache-only] [--keep-keystore] [-y] [--json]` | 清理 `~/.splyra/` 缓存与本机独立 CLI；默认保留签名文件，在 Git 仓库内默认不删除源码 |
| `./splyra eval -p <pkg> "<expr>"` | 向运行中目标进程注入 Lua 表达式求值（支持 `-f <file.lua>`、`--timeout 30`、`--json`） |
| `./splyra sandbox <eval\|status\|reset>` | 在 Splyra 宿主进程 **Host Sandbox** 本地实验室中执行 Lua 代码/文件、查询插件状态或软重置（无需 LSPosed 或目标应用进程） |
| `./splyra plugin <list\|install\|remove>` | 管理设备端原生 C ABI v1 插件（支持自动拉取官方插件如 `emu`，或导入本地 `.so` / `.zip` 发行包） |
| `./splyra kpm <status\|attach\|eval\|run\|detach>` | **无注入 Pure-KPM 代理模式**：通过宿主 Sandbox 跨 UID 控制目标进程（免 LSPosed 作用域、免目标 `.so` 注入；支持 `-p <pkg>`、`--launch`、`--no-launch`、`--reset`） |
| `./splyra repl -p <pkg>` | 通过抽象域 Unix 套接字 `@splyra_ipc_<processName>` 连接交互式 LuaJIT REPL（支持 `-l <file.lua>` 或 `--no-log`） |

全局参数：`--version` 打印 CLI 版本号；`-e <expr>` 可直接在顶层求值；`--force` 跳过作用域/ABI 冲突校验。

---

## 保存即热重载 (`watch` + Soft Reset)

修改脚本后不想每次重启目标 App，可直接使用 `watch`：

```bash
# 单文件热重载监听
./splyra watch -p com.demo.app -s hook.lua

# 多文件项目目录热重载监听
./splyra watch -p com.demo.app -P ./my-mod
```

每次保存文件时，CLI 会向运行中的目标进程下发 `Splyra.reloadScript` / `Splyra.reloadProject`：引擎先执行一次 **Soft Reset**（摘除全部旧 Hook、还原 `MemoryPatch`、关闭打开中的 `Ui.Overlay`、取消挂起的 `Sys.async` 与 `Native.onLoad` 监听并清理缓存），随后立即重新加载新代码并重触发生命周期回调。

---

## 版本检查、自动更新与卸载 (`update` / `uninstall`)

```bash
# 仅检查 CLI、Stub 与已连接手机端 App 版本对比（离线静默降级，不修改文件）
./splyra update

# 校验 SHA256SUMS.txt 后原地更新独立 CLI、更新 Stub 缓存并 ADB 更新手机端 App
./splyra update --apply --stub --app

# 预览清理本机 ~/.splyra 缓存与独立 CLI（默认保留 keystore.properties 与 *.jks）
./splyra uninstall --dry-run
./splyra uninstall --cache-only --keep-keystore -y
```

- **`update` 安全守卫**：所有下载均先用 Release 中的 `SHA256SUMS.txt` 校验后再落盘；在 Git 仓库内执行 `--apply` 默认拒绝覆盖源码（除非显式 `--force`）；`--app` 遇到签名不一致时会给出明确提示，可加 `--force` 强制重装/降级。
- **`uninstall` 安全守卫**：`--dry-run` 仅预览清理条目与释放体积；`--cache-only` 仅清理缓存并保留 CLI；在 Git 仓库内默认保护源码不被误删。

---

## `-p` 包名动态匹配与安全预检

### 动态匹配顺序

`-p` 参数不必每次都敲全包名，CLI 会按以下优先级在 **LSPosed 作用域 + 已安装应用列表** 中自动匹配：

1. **精确匹配**：如 `com.miui.notes`
2. **末段精确匹配**：如 `-p notes` 命中 `com.miui.notes`
3. **后缀匹配**
4. **子串匹配**

当匹配到多个候选包名时，CLI 会列出所有候选并报错退出（返回 `1`），此时请传入更具体的包名。

### 推送前预检与 `--force`

在 `-s` / `push` 执行推送与 `am force-stop` **之前**，CLI 会依次校验：

1. **目标已安装**（`pm path`）— 未安装则直接中止，防止误杀无关进程。
2. **在作用域内** — 未勾选时提示 `./splyra scope add <pkg>` 并中止。

添加 `--force` 可跳过作用域/ABI 预检（`push`/`eval` 下的 `--force` 仅跳过 ABI 位宽冲突校验），请谨慎使用。

---

## 三档脚本投递通道与软暂停

`-s`、`push` 与 `-P` 共用三档投递优先级。当高优先级通道写入成功后，CLI 会自动清理低优先级位置残留的旧脚本，避免重启后误加载过期代码：

| 优先级 | 通道 | 触发方式 | 落地位置与说明 |
| :--- | :--- | :--- | :--- |
| **Tier 1** | `RemoteFile` | 默认首选 | 通过 LSPosed `PROP_CAP_REMOTE` 托管流式直写（无真实文件路径，`./splyra info` 可查看支持状态） |
| **Tier 2** | `Android/media` | Tier 1 不可用时自动回退，或显式 `--media` | `/sdcard/Android/media/<pkg>/.splyra/`（自动写入 `.nomedia`）。依赖 `adb shell` 对目标目录有写权限且目标进程可读 |
| **Tier 3** | `/data/local/tmp` | Tier 1/2 失败，或显式 `--tmp` / `--dest` | `/data/local/tmp/splyra_<pkg>.lua` 等兜底路径 |

> **持久化软暂停 (`scripts pause / resume`)**：`push` / `-P` 推入 `RemoteFile` 或 `Android/media` 的脚本以及 App 内已部署的多项目会在目标冷启动时自动加载。使用 `./splyra scripts pause -p <pkg> [--slot <s>]` 可按包名或精确到单个项目槽位暂停自动注入同时保留缓存文件（与手机 App「项目 → 已部署」页面开关实时同步），需要恢复时运行 `./splyra scripts resume -p <pkg> [--slot <s>]` 或重新推送即可。

---

## `eval` 死循环看门狗与 REPL 内置指令

在执行 `eval` 求值时，引擎会临时关闭 JIT 并挂载 VM 指令计数钩子（步长 100 万条，上限 200 次 ≈ **2 亿条 VM 指令**）。若遇到死循环会立刻中止：

```text
eval aborted: exceeded 200M Lua VM instructions (possible infinite loop)
```

中止后会自动恢复 JIT 编译与原有 Hook 状态，无需重启 App 即可继续下一次 `eval`。默认 `--timeout` 为 60 秒，可通过 `--timeout 30` 调整。

在 `splyra repl` 交互终端中，可使用点号指令（且返回值遇到普通 `table` 时会自动调用 `dump(val, 3)` 做摘要展示，上限 `2048 B`）：

- `.hooks`：查看所有层活跃 Hook 与 `MemoryPatch`
- `.unhook all`：一键摘除全部活跃 Hook
- `.reset`：执行 Soft Reset
- `.views [filter]`：导出当前界面 View 树
- `.cl`：枚举全部活跃 `ClassLoader`
- `.file <path>`：加载并执行本地 Lua 文件
- `.log [n]`：查看最近 `n` 条会话日志
- `.reload [pkg]`：触发模块热重载
- `.help` / `.exit`：查看帮助与退出 REPL

---

## Host Sandbox、原生插件与 Pure-KPM 代理 (`sandbox` / `plugin` / `kpm`)

除了注入目标应用进程，Splyra 还提供宿主本地实验室（Host Sandbox）、按需导入的原生 C ABI v1 插件（如基于 Unicorn ARM64 的 `Emu`），以及免作用域、免目标 `.so` 注入的 **Pure-KPM 代理模式**：

```bash
# 1) Host Sandbox 本地实验室（不依赖 LSPosed 或目标进程）
./splyra sandbox status
./splyra sandbox eval 'return Splyra.runtimeMode()'
./splyra sandbox eval -f ./lab.lua --json
./splyra sandbox reset

# 2) 原生 C ABI v1 插件管理（支持官方插件名或本地 .so / .zip）
./splyra plugin list
./splyra plugin install emu [--version <tag>] [--repo <owner/repo>]
./splyra plugin install ./libsplyra_custom.so
./splyra plugin remove emu

# 3) 无注入 Pure-KPM 代理模式（目标无需加入 LSPosed 作用域）
./splyra kpm status
./splyra kpm attach -p com.example.target --launch
./splyra kpm eval -p com.example.target -f ./probe.lua --reset
./splyra kpm run -p com.example.target -s ./pure_kpm.lua [--no-launch] [--reset]
./splyra kpm detach -p com.example.target
```

- `kpm eval` 与 `kpm run` 均支持 `-f <file>` / `--reset`（软重置 Sandbox 状态但保留当前 Proxy 会话）与 `--timeout <sec>`；`kpm run` 默认自动拉起目标应用，传入 `--no-launch` 则仅附着已运行进程。
- `plugin install` 的 `--version <tag>` 可指定官方 Release tag（默认 `latest`），`--repo <owner/repo>` 可覆盖默认插件仓库。
- 相关扩展文档请参阅 [原生插件 C ABI v1 与 Host Sandbox](/docs/plugins/abi-sandbox)、[Emu ARM64 离线模拟插件](/docs/plugins/emu) 与 [Kernel 内核桥接 (splyra-kpm)](/docs/plugins/kpm)。

---

## App 内自建项目双向管理 (`projects`)

`splyra projects`（别名 `project`）用于直接查看、读写、双向同步与部署手机 App 内自建的多文件项目（全部操作均支持 `--json`）：

```bash
# 查看项目与文件清单
./splyra projects list
./splyra projects info <id>
./splyra projects files <id>

# 单文件读写与删除（write 支持本地文件、`-` 标准输入或 --code 内联文本）
./splyra projects read <id> src/main.lua [-o ./main.lua]
./splyra projects write <id> src/main.lua ./main.lua
./splyra projects write <id> src/main.lua --code 'print("hi")'
./splyra projects rm-file <id> src/old.lua

# 整项目双向同步（pull 导出到本地 / push 同步或导入回 App）
./splyra projects pull <id> [dir] [--force]
./splyra projects push <dir> [-p <pkg>] [--id <id>] [--name <name>] [--mode inject|sandbox]

# 创建、部署与删除
./splyra projects create <name> [-p <pkg>] [--template basic|ui|dex|il2cpp|sandbox] [--desc <desc>]
./splyra projects deploy <id> [--launch]
./splyra projects rm <id> [--keep-deployments]
```

- `deploy` 既可部署注入目标包（加 `--launch` 重启并拉起目标应用），也可直接运行 `sandbox` 本地实验室项目；`rm` 默认同步清理关联部署槽位，传入 `--keep-deployments` 可保留。

---

## `--json` 结构化输出（面向 CI 与 AI Agent）

`eval --json`、`sandbox --json`、`plugin --json`、`kpm --json`、`projects --json`、`info --json`、`doctor --json`、`logs list|show|pull|clean --json`、`scripts --json`、`update --json`、`uninstall --json` 统一向 **stdout 输出严格单行合法 JSON**，诊断与进度信息自动分流至 **stderr**，退出码严格遵循 `0` / `1`：

```bash
./splyra doctor --json | jq '.summary'
# {"ok": 7, "warn": 0, "fail": 0}

./splyra eval --json -p com.demo.app "return 1 + 1" | jq -r '.output'
```

---

## 会话持久化日志管理 (`splyra logs`)

Splyra 会在引擎启动前（`onModuleLoaded` 提前同步建档，若不可写则在 `onPackageLoaded` / `onPackageReady` / `Application.onCreate` 自动重试）通过直接 Linux 系统调用（免疫 `libc` Hook 递归）实时将完整日志写入会话 `.log` 文件（优先 `/sdcard/Android/media/<pkg>/splyra_logs/`，不可写时回退 `dataDir/files/splyra_logs/`，单目录最多保留 30 份、单文件上限 16 MB）。

默认内置 **L1 未捕获 Java 异常记录**（Hook `Thread.dispatchUncaughtException` 只读落盘后原样放行）与 **L2 进程退出原因回溯**（Android 11+ 下次启动自动通过 `ApplicationExitInfo` 将上次 `CRASH` / `CRASH_NATIVE` / `SIGKILL` / `LOW_MEMORY` 等写入 `[W/SplyraExit]` / `[I/SplyraExit]`）；遇到 Native 闪退时可按需调用 **L3 `Log.enableCrashCapture()`**（默认关闭以维持零 `sigaction` 暴露面）。

Logcat 单条支持最大 **3600 B**（超出时自动按换行边界分片连续输出，最多 64 片），如需拉取或检索完整历史会话日志，使用以下命令：

```bash
./splyra logs list -p com.demo.app
./splyra logs show -p com.demo.app -n 100
./splyra logs show -p com.demo.app -n 100 -g SplyraExit
./splyra logs pull -p com.demo.app --all
./splyra logs clean -p com.demo.app --keep 3
```
