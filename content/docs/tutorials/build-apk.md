---
title: "打包发布独立 Xposed 模块 APK"
description: "无需 Gradle 或 Android Studio，使用 splyra build 秒级将 Lua 项目封装为带独立作用域、16KB 对齐、按需裁剪 DexKit 的 Xposed 模块 APK。"
badge: "Tutorial · 04"
---

# 打包发布独立 Xposed 模块 APK

开发调试阶段用 `./splyra -P ./my-mod` 热跑即可；当你希望把模块分享给他人使用，只需一条 `./splyra build` 命令，即可将项目打包为**完全独立可安装的 Xposed 模块 APK**——**不需要安装 Gradle、Android SDK 或源码仓库**。

---

## 1. 准备 Stub 壳 APK

从 Splyra 发布包中获取极简壳文件 `Splyra-stub-*.apk`，放到全局目录或单项目目录中即可：

- 全局放置（推荐）：`~/.splyra/stub/Splyra-stub-*.apk`
- 单项目放置：`<project>/.splyra/stub/Splyra-stub-*.apk`

CLI 按以下优先级自动查找 Stub 壳：
`--stub` 参数 ➔ `SPLYRA_STUB_APK` 环境变量 ➔ `<project>/.splyra/stub/` ➔ `~/.splyra/stub/` ➔ 仓库 `app/release/`。

---

## 2. 执行打包命令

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
| `--launcher-icon` / `--no-launcher-icon` | 默认隐藏桌面图标（仅从 LSPosed 模块列表打开）；启用后会激活 `<activity-alias>` 桌面入口 |
| `--dexkit` / `--no-dexkit` | 控制是否打入 `libdexkit.so`（默认 `"auto"` 自动扫描源码按需裁剪） |
| `--debug-sign` | 若无正式签名配置，自动生成并使用 `~/.splyra/debug.keystore` 签名 |
| `--install` | 打包完成后自动调用 `adb install` 安装 |
| `--sly` | 仅导出单文件 `.sly` 资源包而不封装 APK |

---

## 3. 构建引擎内部做了什么？

1. **自动按需瘦身 (`dexkit`)**：默认 `"auto"` 会扫描 `src/**/*.lua`；**只有当脚本显式调用 `require("Dex")` 或 `Java.dex` 时**才会保留 `libdexkit.so`，否则自动剔除以减小最终 APK 体积（以 `arm64-v8a` Stub 实测为例，裁剪后约 **2.84 MB**，保留 `libdexkit.so` 约 **3.22 MB**；若仅用离线 `Dex.method(...)` 描述符，可加 `--no-dexkit` 手动排除）。
2. **多模块 `XposedService` 零冲突**：CLI 自动改写 `AndroidManifest.xml` 中 `<provider>` 的 `android:authorities` 为 `<id>.XposedService`，并在 `META-INF/xposed/scope.list` 与 `module.prop` 写入独立作用域与 API 101/102 元信息，保证同一台设备上安装多个 Splyra 打包出的独立模块时互不冲突。
3. **零拷贝与 16KB 页对齐**：将项目封装为只读 `assets/splyra_code.sly` 与 `assets/splyra_res.sly`（通过 `mmap` 零拷贝挂载），并自动执行 Android 15+ 要求的 **16KB 页对齐**。
4. **Standalone 安全隔离**：打包后的独立模块默认锁定内置只读资源，**不再回退读取外部 `RemoteFile` / `/sdcard/Android/media` / `/data/local/tmp`**，并默认关闭 `@splyra_repl` 调试套接字与持久化日志文件（需要调试时可显式加 `--debug-repl` / `--session-log` 开启）。

---

## 4. 4 级签名密钥优先级

`./splyra build` 兼容标准 Android `keystore.properties` 格式，按以下顺序查找签名配置：

1. **CLI 显式参数**：`--keystore-props <file>` 或 `--keystore <jks> --ks-alias <alias> --ks-pass <pass|env:VAR|file:PATH>`
2. **项目目录配置**：`<project>/keystore.properties`（或在 `splyra.json` 中配置 `signing.keystoreProperties`）
3. **全局/仓库配置**：`~/.splyra/keystore.properties` ➔ 仓库根目录 `keystore.properties`
4. **测试签名兜底**：传入 `--debug-sign` 时自动生成并使用 `~/.splyra/debug.keystore`

> 提示：可以在 `splyra.json` 中固化 `name`、`id`、`scope`、`launcherIcon`、`build.dexkit` 等字段，日常发布只需运行 `./splyra build ./my-mod` 即可。
