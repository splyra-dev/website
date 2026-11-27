# Splyra Official Website & Documentation Center

基于 **Next.js 15 (App Router) + TypeScript + Tailwind CSS + Shiki + Framer Motion** 构建的 **Splyra** 官方网站、交互式入门教程与完整中文文档中心。

## 核心特性

- **交互式 CLI & Hook 演练场**：支持切换 `Java Hook` / `Native Attach` / `DexKit 缓存` / `Ui.Page 设置页`，内置流式仿真终端与快捷指令（`doctor --json` / `eval --json` / `build --debug-sign` / 2 亿指令看门狗演示）。
- **「开发 ➔ 独立 APK」交互式打包配置器**：动态计算 `libdexkit.so` 自动裁剪体积、实时生成 `AndroidManifest.xml` Diff 与一键复制 `splyra build` CLI 命令。
- **手机端 `Ui.Overlay` & `Ui.Page` 交互预览器**：支持 `BALL` / `MINI` / `EXPANDED` 三态切换、开关/滑块/LogView/REPL 联动以及跨进程 `RemotePreferences` 数据流可视化。
- **完整中文文档中心 (`/docs`)**：
  - 1 篇快速上手 + 4 篇进阶教程（多文件与 Bundle、UI 与设置页、独立 APK 打包、常见问题与排错）
  - `splyra` CLI 参考与一页速查表 (`Cheatsheet`)
  - 完整拆分自 `api.md` 的 8 大模块 API 手册（Shiki 语法高亮 + 一键复制 + 右侧 TOC + 本地离线 `⌘K` 全文检索）

## 本地开发

```bash
npm install
npm run dev
```

访问 `http://localhost:3000`。

### 文档与搜索索引脚本

- `node scripts/split-docs.mjs`：从根目录 `api.md` 与 `cheatsheet.md` 无损拆分生成 `content/docs/api/*.md` 与 `content/docs/cheatsheet.md`。
- `npm run build:search`：构建离线全文检索索引 `public/search-index.json`（`npm run dev` 与 `npm run build` 会自动触发）。

### 绑定 GitHub 仓库与 Releases 链接

在 `src/lib/site.ts` 中填入 `githubUrl` 与 `releasesUrl` 即可启用顶部导航栏和页脚的 GitHub 直达按钮。

## 一键部署到 Vercel

本项目零后端、零外部数据库、零必需环境变量，支持 Vercel 零配置构建部署：

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)

1. 将本地仓库推送至 GitHub。
2. 登录 [Vercel](https://vercel.com/new)，选择 **Import Git Repository** 并导入该仓库。
3. Framework Preset 保持 **Next.js** 默认配置，无需配置环境变量，点击 **Deploy** 即可完成上线。
