import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const API_PATH = path.join(ROOT, "api.md");
const CHEAT_PATH = path.join(ROOT, "cheatsheet.md");
const OUT_API_DIR = path.join(ROOT, "content", "docs", "api");
const OUT_CHEAT_PATH = path.join(ROOT, "content", "docs", "cheatsheet.md");

fs.mkdirSync(OUT_API_DIR, { recursive: true });

const apiLines = fs.readFileSync(API_PATH, "utf8").split(/\r?\n/);

function findHeadingLine(prefix, startFrom = 0) {
  for (let i = startFrom; i < apiLines.length; i++) {
    if (apiLines[i].startsWith(prefix)) return i;
  }
  throw new Error(`Heading not found: ${prefix}`);
}

function sliceSection(startPrefix, endPrefix) {
  const start = findHeadingLine(startPrefix);
  const end = endPrefix ? findHeadingLine(endPrefix, start + 1) : apiLines.length;
  const lines = apiLines.slice(start, end);
  while (lines.length > 0 && (lines[lines.length - 1].trim() === "" || lines[lines.length - 1].trim() === "---")) {
    lines.pop();
  }
  return lines.join("\n").trim();
}

const sec1 = sliceSection("## 1. 快速开始与脚本生命周期", "## 2. splyra 命令行工具");
const sec3 = sliceSection("## 3. 全局函数", "## 4. Native 模块");
const sec4 = sliceSection("## 4. Native 模块", "## 5. Log 模块");
const sec5 = sliceSection("## 5. Log 模块", "## 6. Sys 模块");
const sec6 = sliceSection("## 6. Sys 模块", "## 7. Il2Cpp 模块");
const sec7 = sliceSection("## 7. Il2Cpp 模块", "## 8. Java 模块");
const sec8 = sliceSection("## 8. Java 模块", "## 9. `Ui` 模块");
const sec9 = sliceSection("## 9. `Ui` 模块", "## 10. Dex 模块");
const sec10 = sliceSection("## 10. Dex 模块", "## 11. 内置实用工具模块");

const sec11Intro = sliceSection("## 11. 内置实用工具模块", "### 11.1 `Json` 模块");
const sec11_1 = sliceSection("### 11.1 `Json` 模块", "### 11.2 `Crypto` 模块");
const sec11_2 = sliceSection("### 11.2 `Crypto` 模块", "### 11.3 `Fs` 模块");
const sec11_3 = sliceSection("### 11.3 `Fs` 模块", "### 11.4 `Native.hookRegisterNatives");
const sec11_4 = sliceSection("### 11.4 `Native.hookRegisterNatives", "### 11.5 自省、Smali 反汇编与交叉引用扩展");
const sec11_5 = sliceSection("### 11.5 自省、Smali 反汇编与交叉引用扩展", "### 11.6 CLI 结构化输出");
const sec11_6 = sliceSection("### 11.6 CLI 结构化输出", "### 11.7 `Bundle` 模块");
const sec11_7 = sliceSection("### 11.7 `Bundle` 模块", "### 11.8 独立模块 APK 打包");
const sec11_8 = sliceSection("### 11.8 独立模块 APK 打包", null);

function writeDoc(filePath, frontmatter, body) {
  const fm = [
    "---",
    `title: "${frontmatter.title}"`,
    `description: "${frontmatter.description}"`,
    `badge: "${frontmatter.badge}"`,
    "---",
    "",
  ].join("\n");
  fs.writeFileSync(filePath, fm + body + "\n", "utf8");
}

writeDoc(
  path.join(OUT_API_DIR, "lifecycle.md"),
  {
    title: "生命周期与全局函数",
    description: "Splyra 基于 LibXposed API 102 的多阶段入口回调（onNativeInit / onPackageLoaded / onPackageReady / onPageCreate）与全局 dump() 函数。",
    badge: "API · Lifecycle",
  },
  [
    sec1,
    "",
    "> 提示：`splyra` 命令行工具的完整参数说明请查阅 [CLI 命令行参考](/docs/cli)。",
    "",
    "---",
    "",
    sec3,
  ].join("\n")
);

writeDoc(
  path.join(OUT_API_DIR, "native.md"),
  {
    title: "Native & 内存模块",
    description: "纯 Zig 原生 Hook 引擎：模块符号解析、Inline Hook、Frida 风格 Attach、GOT Hook、特征码扫描、MemoryPatch 与 hookRegisterNatives。",
    badge: "API · Native",
  },
  [sec4, "", "---", "", sec11_4].join("\n")
);

writeDoc(
  path.join(OUT_API_DIR, "java.md"),
  {
    title: "Java Hook 与模糊反射",
    description: "基于 LibXposed API 102 的 Java 反射桥接、点号与冒号黄金铁律、链式拦截、反内联与高级继承链检索（findMethod / findField）。",
    badge: "API · Java",
  },
  sec8
);

writeDoc(
  path.join(OUT_API_DIR, "il2cpp.md"),
  {
    title: "Il2Cpp (Unity) 模块",
    description: "纯 Zig 实现的 Unity IL2CPP 运行时分析模块：自动等待 Domain、metadata/dump.cs 转储、实例扫描与无痕 Mock。",
    badge: "API · Il2Cpp",
  },
  sec7
);

writeDoc(
  path.join(OUT_API_DIR, "dex.md"),
  {
    title: "DexKit 与 Smali 自省",
    description: "惰性加载 DexKit 2.3.0 引擎、版本感知磁盘缓存（热启动零加载 .so）、查询条件 DSL、离线 Smali 反汇编与交叉引用。",
    badge: "API · Dex",
  },
  [sec10, "", "---", "", sec11_5].join("\n")
);

writeDoc(
  path.join(OUT_API_DIR, "ui.md"),
  {
    title: "Ui 零权限悬浮窗与设置页",
    description: "基于宿主 DecorView 的零权限三态悬浮窗 Ui.Overlay、响应式状态 Ui.state、逆向组件与独立模块全屏设置页 Ui.Page。",
    badge: "API · Ui",
  },
  sec9
);

writeDoc(
  path.join(OUT_API_DIR, "log-sys.md"),
  {
    title: "Log 与 Sys 系统模块",
    description: "防递归 Logcat/会话文件双通道日志、Hexdump 工具，以及架构探测、主线程调度、后台异步与回溯 API。",
    badge: "API · Log / Sys",
  },
  [sec5, "", "---", "", sec6].join("\n")
);

writeDoc(
  path.join(OUT_API_DIR, "utils.md"),
  {
    title: "Json / Crypto / Fs / Bundle 与打包",
    description: "零依赖 Json、Crypto（AES/HMAC/SHA/MD5）、直接系统调用 Fs、.sly 资源加载 Bundle、CLI --json 输出与 splyra build 独立模块打包。",
    badge: "API · Utils & Bundle",
  },
  [sec11Intro, "", sec11_1, "", sec11_2, "", sec11_3, "", sec11_6, "", sec11_7, "", sec11_8].join("\n")
);

// Cheatsheet import
let cheatText = fs.readFileSync(CHEAT_PATH, "utf8");
cheatText = cheatText
  .replace(/`references\/api\.md`/g, "[完整 API 参考手册](/docs/api)")
  .replace(/详细见 api\.md §7/g, "详细见 [Il2Cpp 模块手册](/docs/api/il2cpp)");

writeDoc(
  OUT_CHEAT_PATH,
  {
    title: "Splyra API 一页速查表",
    description: "高频 CLI 命令、生命周期、Java/Native/Il2Cpp/Dex/Ui/Bundle 速查索引，适合开发逆向时常驻标签页。",
    badge: "Cheatsheet",
  },
  cheatText.trim()
);

console.log("Successfully split api.md and imported cheatsheet.md into content/docs/");
