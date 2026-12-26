<div align="center">

# Splyra Official Website

**Splyra 官方网站与中文文档中心** — 基于 **Next.js 15 (App Router) + TypeScript + Tailwind CSS + Shiki + Material Design 3** 构建。

[官网首页](https://splyra.kulipai.top) · [主仓库](https://github.com/splyra-dev/Splyra) · [下载 Releases](https://github.com/splyra-dev/Splyra/releases) · [Telegram](https://t.me/splyra) · QQ 交流群：`618193157`

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fsplyra-dev%2Fwebsite)

</div>

---

## 核心特性

- **Material Design 3 主题体系**：以 Splyra 兰粉（Orchid）为核心色系，提供暗色 / 亮色双模式切换与高可读性吨位层级。
- **交互式核心工作台**：首页内置四合一交互实验室，涵盖 **热注入演练**（`watch` 保存热重载 / `eval --json` / `Kernel` KPM / 2 亿指令看门狗）、**零权限 `Ui.Overlay` & `Ui.Page` 双端同步预览**、**免 Gradle 独立 APK 构建配置器**及 **Native / Kernel / Java / Il2Cpp / DexKit 核心引擎切换展示**。
- **完整中文文档中心 (`/docs`)**：
  - 1 篇快速上手 + 4 篇进阶教程（多文件与 Bundle、UI 与设置页、独立 APK 打包、常见问题与排错）
  - `splyra` 21 个子命令 CLI 参考（含 `watch`、`projects` 双向管理、`scripts --slot` 多项目槽位、`sandbox`、`plugin`、`kpm` 无注入代理、Windows 支持、`update` / `uninstall`）与一页速查表
  - 完整拆分自 `api.md` 的 8 大核心内置模块 API 参考手册（覆盖 `Splyra.reset()`/`runtimeMode()`/`plugins()`、`Native.spoofProps`/`watchWrite`/`hookJni`/`disasm`/`dumpModule` 与 Flutter/Dart AOT 全寄存器保全、`Java.inspect`/`choose`/`dumpViewTree`/`toBytes`、`Dex.findClasses`/`findMethods`/`findFields`/`hookDynamicLoad`、`Ui.startInspector`、`Log.enableCrashCapture`（L1/L2/L3 崩溃与退出捕获）、`Protobuf` / `Crypto.gunzip` 与免 Root `Syscall` `seccomp-bpf`）
  - 独立 **插件与扩展中心 (`/docs/plugins`)**：收录 [Emu ARM64 离线模拟插件 (`splyra-emu`)](https://github.com/splyra-dev/splyra-emu)（含 API 手册与 Emu Labs 01–06 教学靶场）、[Kernel 内核桥接模块 (`splyra-kpm`)](https://github.com/splyra-dev/splyra-kpm)（Pure-KPM 无注入代理 / `traceNet` / `watchHw` / `watchExit` & `lastExits`）与 C ABI v1 / `Host Sandbox` 规范

---

## 本地开发

```bash
npm install
npm run dev
```

访问 `http://localhost:3000`。

### 常用脚本

- `node scripts/split-docs.mjs`：从根目录 `api.md` 与 `cheatsheet.md` 无损拆分生成 `content/docs/api/*.md` 与 `content/docs/cheatsheet.md`。
- `npm run build:search`：构建离线全文检索索引 `public/search-index.json`（`npm run dev` 与 `npm run build` 会自动触发）。
- `npm run typecheck && npm run build`：运行 TypeScript 类型检查与生产静态构建。

---

## Vercel 一键部署

本项目零后端、零外部数据库、零必需环境变量，支持 Vercel 零配置构建部署：

1. 点击上方 **Deploy with Vercel** 按钮，或在 [Vercel Dashboard](https://vercel.com/new) 中选择导入 `splyra-dev/website`。
2. Framework Preset 保持默认 **Next.js**，Build Command 为 `npm run build`，无需配置环境变量。
3. 点击 **Deploy** 即可完成部署上线。

---

## 开源协议

本网站源码与文档排版采用 [MIT License](LICENSE) 开源；其中引用的 Splyra 主项目引擎与模块许可说明请参阅 [splyra-dev/Splyra](https://github.com/splyra-dev/Splyra)。
