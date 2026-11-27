---
title: "splyra CLI 命令行参考"
description: "全面覆盖 splyra 全部子命令、三档脚本投递通道、ABI 自动字节码编译、--json 结构化输出、会话日志管理与 2 亿指令看门狗。"
badge: "CLI Reference"
---

# `splyra` 命令行工具参考

`splyra` CLI 与宿主模块 APK **各自独立发版**，没有强制的版本对应要求。统一返回退出码约定：**`0` 表示成功，`1` 表示失败**（`--json` 与普通终端模式一致）。

---

## 高频子命令总览

| 命令 | 说明 |
| :--- | :--- |
| `./splyra doctor [-p <pkg>]` | 环境自检：宿主机 `adb`/`luajit`、设备连接、`su`、模块安装、LSPosed 激活、作用域；带 `-p` 时额外校验目标 ABI、IPC 套接字与已部署脚本 |
| `./splyra --version` | 打印 CLI 版本号（与模块 APK 版本独立） |
| `./splyra info` | 查看模块版本、作用域及运行中的目标进程 |
| `./splyra init <dir> [--template basic\|ui\|dex\|il2cpp] [-p <pkg>]` | 生成标准化 Splyra 项目骨架（含 `splyra.json`、`.luarc.json` 与 LuaLS 类型补全） |
| `./splyra -p <pkg> -s <file.lua>` | 推送脚本、强停并重启目标应用，同时跟踪日志（加 `--no-log` 不阻塞跟日志） |
| `./splyra -p <pkg> -s <file.lua> -b` | 使用宿主机 LuaJIT 预编译为 `.luac` 后推送（自动匹配目标 ABI 位宽；可用 `--arch 32\|64` 显式指定） |
| `./splyra -p <pkg> -s <file.lua> -r` | 触发 LibXposed API 102 **模块热重载**（不杀 App）。**仅在更新了 Splyra 模块 APK 后用于让新模块代码生效，不会重跑 Lua 脚本**；热跑新 Lua 请用 `eval -f` |
| `./splyra -P <dir> [-b]` | 将项目目录打包为 `.sly`（ZIP STORE 动静分离）推送运行，支持多文件 `require` 与 `Bundle` |
| `./splyra build <dir>` | 将项目秒级打包为**独立可安装的 Xposed 模块 APK**（自动裁剪 DexKit、16KB 对齐并签名）；加 `--sly` 仅导出单文件 `.sly` |
| `./splyra repl -p <pkg>` | 通过抽象域 Unix 套接字 `@splyra_ipc_<processName>` 连接交互式 LuaJIT REPL（支持 `-l <file.lua>` 推脚本重启后进入，或 `--no-log`） |
| `./splyra eval -p <pkg> "<expr>"` | 向运行中目标进程注入 Lua 表达式求值（支持 `-f <file.lua>`、`--timeout 30`、`--json`） |
| `./splyra scope list` / `scope add <pkg>` | 查看或申请将包名加入 LSPosed 模块作用域 |
| `./splyra log [-c] [-t Splyra,MyTag]` | 清空缓冲区并跟踪指定 Tag 的 Logcat 输出 |
| `./splyra logs list/show/pull/clean -p <pkg>` | 会话持久化日志管理：列表 / 查看末尾行 / 拉取全部 / 按保留份数清理 |
| `./splyra scripts` | 查看 LSPosed `RemoteFile` 托管脚本，支持 `rm` 与 `clear` |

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

## 三档脚本投递通道

`-s`、`push` 与 `-P` 共用三档投递优先级。当高优先级通道写入成功后，CLI 会自动清理低优先级位置残留的旧脚本，避免重启后误加载过期代码：

| 优先级 | 通道 | 触发方式 | 落地位置与说明 |
| :--- | :--- | :--- | :--- |
| **Tier 1** | `RemoteFile` | 默认首选 | 通过 LSPosed `PROP_CAP_REMOTE` 托管流式直写（无真实文件路径，`./splyra info` 可查看支持状态） |
| **Tier 2** | `Android/media` | Tier 1 不可用时自动回退，或显式 `--media` | `/sdcard/Android/media/<pkg>/.splyra/`（自动写入 `.nomedia`）。依赖 `adb shell` 对目标目录有写权限且目标进程可读（注意：模块内 SAF 授权状态不用于 CLI 投递） |
| **Tier 3** | `/data/local/tmp` | Tier 1/2 失败，或显式 `--tmp` / `--dest` | `/data/local/tmp/splyra_<pkg>.lua` 等兜底路径 |

> `--media` 与 `--tmp` 互斥，且 `--media` 必须配合 `-p` 使用。

---

## `eval` 死循环看门狗与 REPL 内置指令

在执行 `eval` 求值时，引擎会临时关闭 JIT 并挂载 VM 指令计数钩子（步长 100 万条，上限 200 次 ≈ **2 亿条 VM 指令**）。若遇到死循环会立刻中止：

```text
eval aborted: exceeded 200M Lua VM instructions (possible infinite loop)
```

中止后会自动恢复 JIT 编译与原有 Hook 状态，无需重启 App 即可继续下一次 `eval`。默认 `--timeout` 为 60 秒，可通过 `--timeout 30` 调整。

在 `splyra repl` 交互终端中，可使用点号指令：

- `.file <path>`：加载并执行本地 Lua 文件
- `.log [n]`：查看最近 `n` 条会话日志
- `.reload [pkg]`：触发模块热重载
- `.help` / `.exit`：查看帮助与退出 REPL

---

## `--json` 结构化输出（面向 CI 与 AI Agent）

以下命令支持 `--json` 标志：

- `./splyra doctor --json`
- `./splyra info --json`
- `./splyra eval --json -p <pkg> "return ..."`
- `./splyra logs list --json` / `show` / `pull` / `clean`

开启 `--json` 后，CLI 保证向 **stdout 输出严格单行合法 JSON**，诊断与进度信息自动分流至 **stderr**，退出码仍严格遵循 `0` / `1`：

```bash
./splyra doctor --json | jq '.summary'
# {"ok": 7, "warn": 0, "fail": 0}

./splyra eval --json -p com.demo.app "return 1 + 1" | jq -r '.output'
```

---

## 会话持久化日志管理 (`splyra logs`)

Splyra 在目标进程获取到 `Application` 后，会通过直接 Linux 系统调用（免疫 `libc` Hook 递归）实时将完整日志写入会话 `.log` 文件（优先 `/sdcard/Android/media/<pkg>/splyra_logs/`，不可写时回退 `/sdcard/Android/data/<pkg>/files/splyra_logs/`，单目录最多保留 30 份、单文件上限 16 MB）。

当 Logcat 因单条超过 ~940 B 被截断并出现 `... [logcat truncated; see session .log]` 时，使用以下命令取回完整原文：

```bash
# 列出历史会话日志
./splyra logs list -p com.demo.app

# 打印最新会话日志末尾 100 行（完整不截断）
./splyra logs show -p com.demo.app -n 100

# 拉取全部会话日志到本地
./splyra logs pull -p com.demo.app --all

# 仅保留最近 3 份，清理旧日志
./splyra logs clean -p com.demo.app --keep 3
```
