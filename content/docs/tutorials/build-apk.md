---
title: "打包发布独立 Xposed 模块 APK"
description: "无需 Gradle 或 Android Studio，通过 CLI splyra build 或手机端应用内打包，将 Lua 项目秒级封装为带独立作用域、16KB 对齐、按需裁剪 DexKit 的 Xposed 模块 APK。"
badge: "Tutorial · 04"
---

开发调试阶段用 `./splyra -P ./my-mod` 热跑即可；当你希望把模块分享给他人使用，**电脑端 CLI** 与 **手机端 Splyra App** 均支持使用同一套 `:stub` 壳一键封装为**完全独立可安装的 Xposed 模块 APK**——**不需要安装 Gradle、Android SDK 或源码仓库**。

> **免 GPL 传染豁免（GPL-3.0 Section 7 Exception）**：虽然 Splyra 核心引擎基于 GPL-3.0 开源，但你编写的**用户 Lua 脚本、`.luac` 字节码、`.sly` 项目包，以及未修改核心源码而通过 `splyra build` / App 内打包封装的独立模块 APK**，均**不受 GPL 传染限制**，可自由选择任意开源协议或闭源分发。

---

## 方式一：电脑端 CLI 打包 (`splyra build`)

### 1. 获取 Stub 壳 APK

最简单的方式是直接通过 CLI 从 [GitHub Releases](https://github.com/splyra-dev/Splyra/releases) 自动下载并校验最新 Stub 壳到 `~/.splyra/stub/`：

```bash
./splyra update --stub
```

或者手动将下载到的 `Splyra-stub-*.apk` 放入 `~/.splyra/stub/` 或 `<project>/.splyra/stub/`。CLI 按以下优先级依次查找 Stub 壳：
`--stub` 参数 ➔ `SPLYRA_STUB_APK` 环境变量 ➔ `<project>/.splyra/stub/` ➔ `~/.splyra/stub/` ➔ 仓库 `app/release/`。

### 2. 执行打包命令

```bash
# 使用项目或全局 ~/.splyra/keystore.properties 正式签名打包
./splyra build ./my-mod \
  --name "我的模块" \
  --id com.author.mymod \
  --scope com.target.app

# 本地临时测试签名并直接 adb install 安装到设备
./splyra build ./my-mod --debug-sign --install
```

常见构建选项：

| 参数 / 配置 | 说明 |
| :--- | :--- |
| `--name` / `--id` / `--scope` | 改写目标 APK 的模块名称、独立包名与默认 Xposed 作用域 |
| `--page <path>` / `--no-page` | 显式指定设置页脚本；传 `--no-page` 或 `--page ""` 强制剥离设置页并回退零开销原生信息页 |
| `--launcher-icon` / `--no-launcher-icon` | 默认隐藏桌面图标（仅从 LSPosed 模块列表打开）；启用后会激活 `LauncherAlias` 桌面入口 |
| `--dexkit` / `--no-dexkit` | 控制是否打入 `libdexkit.so`（默认 `"auto"` 自动扫描源码按需裁剪） |
| `--debug-sign` | 若无正式签名配置，自动生成并使用 `~/.splyra/debug.keystore` 签名 |
| `--install` | 打包完成后自动调用 `adb install` 安装 |
| `--sly` | 仅导出单文件 `.sly` 资源包而不封装 APK |

---

## 方式二：手机端应用内直接打包

无需电脑，在手机端 **Splyra App → 项目 → 打包独立 APK** 即可在设备本地完成重打包与签名：

- **Stub 模板管理**：支持从 GitHub Releases 在线下载最新 `Splyra-stub-*.apk`（自动通过 `SHA256SUMS.txt` 校验）或从手机存储导入本地模板，保存在私有 `stub_templates/` 目录，可随时切换或清理。
- **设备端签名**：内置纯 Kotlin X.509 v3 自签证书生成与持久化 PKCS12 密钥，使用 `apksig` 执行 v1/v2/v3 签名并用 `ApkVerifier` 二次校验（正式对外发布仍建议使用 CLI `--keystore` 指定正式密钥）。
- **完全等价产物**：包名 / authority / 图标 / 作用域改写、`LauncherAlias` 开关、DexKit 自动裁剪与 16KB 页对齐与 CLI 完全一致，打包后可直接安装、分享或另存为。

---

## 构建引擎内部机制

1. **自动按需瘦身 (`dexkit`)**：默认 `"auto"` 会扫描 `src/**/*.lua`；**只有当脚本显式调用 `require("Dex")` 或 `Java.dex` 时**才会保留 `libdexkit.so`，否则自动剔除以减小最终 APK 体积（以 `arm64-v8a` Stub 实测为例，裁剪后约 **2.84 MB**，保留 `libdexkit.so` 约 **3.22 MB**；若仅用离线 `Dex.method(...)` 描述符，可加 `--no-dexkit` 手动排除）。
2. **多模块 `XposedService` 零冲突**：自动改写 `AndroidManifest.xml` 中 `<provider>` 的 `android:authorities` 为 `<id>.XposedService`，并在 `META-INF/xposed/scope.list` 与 `module.prop`（`minApiVersion=101`, `targetApiVersion=102`）写入独立作用域与元信息，保证多模块共存零冲突。
3. **零拷贝与 16KB 页对齐**：将项目封装为只读 `assets/splyra_code.sly` 与 `assets/splyra_res.sly`（通过 `mmap` 零拷贝挂载），并自动执行 Android 15/16 要求的 **16KB 页对齐**。
4. **Standalone 安全隔离**：打包后的独立模块默认锁定内置只读资源，**不再回退读取外部 `RemoteFile` / `/sdcard/Android/media` / `/data/local/tmp`**，并默认关闭 `@splyra_repl` 调试套接字与持久化日志文件（需要调试时可显式加 `--debug-repl` / `--session-log` 开启）。

---

## 4 级签名密钥优先级

`./splyra build` 兼容标准 Android `keystore.properties` 格式，按以下顺序查找签名配置：

1. **CLI 显式参数**：`--keystore-props <file>` 或 `--keystore <jks> --ks-alias <alias> --ks-pass <pass|env:VAR|file:PATH>`
2. **项目目录配置**：`<project>/keystore.properties`（或在 `splyra.json` 中配置 `signing.keystoreProperties`）
3. **全局/仓库配置**：`~/.splyra/keystore.properties` ➔ 仓库根目录 `keystore.properties`
4. **测试签名兜底**：传入 `--debug-sign` 时自动生成并使用 `~/.splyra/debug.keystore`
