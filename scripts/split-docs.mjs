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
let sec10 = sliceSection("## 10. Dex 模块", "## 11. 内置实用工具模块");

// Expand Dex.find* / tryFind* / batchFind* / get* shorthand into explicit singular & plural signatures
const DEX_EXPLICIT_EXPANSION = `| \`Dex.findClasses(q)\` / \`d:findClasses(q, [mode])\` | 查询全部匹配类（受默认上限或 \`limit\`/\`offset\` 约束）；\`mode\` 可选 \`"all"\` \\| \`"single"\` \\| \`"try"\` | \`DexClass[]\` |
| \`Dex.findClass(q)\` / \`d:findClass(q)\` | 查询单个匹配类；找不到或未设 \`optional\` 时抛错 | \`DexClass\` |
| \`Dex.tryFindClass(q)\` / \`d:tryFindClass(q)\` | 安全查询单个类，未找到返回 \`nil\` | \`DexClass \\| nil\` |
| \`Dex.findMethods(q)\` / \`d:findMethods(q, [mode])\` | 查询全部匹配方法（支持分页 \`limit\` / \`offset\`） | \`DexMethod[]\` |
| \`Dex.findMethod(q)\` / \`d:findMethod(q)\` | 查询单个匹配方法；找不到时抛错 | \`DexMethod\` |
| \`Dex.tryFindMethod(q)\` / \`d:tryFindMethod(q)\` | 安全查询单个方法，未找到返回 \`nil\` | \`DexMethod \\| nil\` |
| \`Dex.findFields(q)\` / \`d:findFields(q, [mode])\` | 查询全部匹配字段 | \`DexField[]\` |
| \`Dex.findField(q)\` / \`d:findField(q)\` | 查询单个匹配字段；找不到时抛错 | \`DexField\` |
| \`Dex.tryFindField(q)\` / \`d:tryFindField(q)\` | 安全查询单个字段，未找到返回 \`nil\` | \`DexField \\| nil\` |
| \`Dex.batchFindClasses(q)\` / \`d:batchFindClasses(q)\` | 单遍扫描按 \`groups\` 常量字符串分组检索类 | \`table<string, DexClass[]>\` |
| \`Dex.batchFindMethods(q)\` / \`d:batchFindMethods(q)\` | 单遍扫描按 \`groups\` 常量字符串分组检索方法 | \`table<string, DexMethod[]>\` |
| \`Dex.getClass(c)\` / \`Dex.getMethod(m)\` / \`Dex.getField(f)\` | 按 \`JavaClass\` / \`Dex*\` 或描述符从会话取对象（会话实例 \`d:getClass\` / \`d:getMethod\` / \`d:getField\` 等价） | \`DexClass \\| DexMethod \\| DexField \\| nil\` |
| \`d:info()\` / \`d:dexCount()\` / \`d:close()\` | 获取会话元信息（\`{ dexCount, ... }\`）、DEX 数量或关闭当前 \`DexSession\` | \`table\` / \`integer\` / \`boolean\` |`;

sec10 = sec10.replace(
  /\| `Dex\.find\*` \/ `Dex\.tryFind\*` \/ `Dex\.batchFind\*` \/ `Dex\.get\*` \| 基于默认共享会话的全局快捷入口（与 `DexSession` 同名方法等价） \|/,
  DEX_EXPLICIT_EXPANSION
);

const sec11Intro = sliceSection("## 11. 内置实用工具模块", "### 11.1 `Json` 模块");
const sec11_1 = sliceSection("### 11.1 `Json` 模块", "### 11.2 `Crypto` 模块");
const sec11_2 = sliceSection("### 11.2 `Crypto` 模块", "### 11.3 `Fs` 模块");
const sec11_3 = sliceSection("### 11.3 `Fs` 模块", "### 11.4 `Native.hookRegisterNatives");
const sec11_4 = sliceSection("### 11.4 `Native.hookRegisterNatives", "### 11.5 自省、Smali 反汇编与交叉引用扩展");
const sec11_5 = sliceSection("### 11.5 自省、Smali 反汇编与交叉引用扩展", "### 11.6 CLI 结构化输出");
const sec11_6 = sliceSection("### 11.6 CLI 结构化输出", "### 11.7 `Bundle` 模块");
const sec11_7 = sliceSection("### 11.7 `Bundle` 模块", "### 11.8 独立模块 APK 打包");
const sec11_8 = sliceSection("### 11.8 独立模块 APK 打包", "### 11.9 `Protobuf` 模块");
const sec11_9 = sliceSection("### 11.9 `Protobuf` 模块", null);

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
    description: "LibXposed API 102 多阶段入口回调（onNativeInit / onPackageLoaded / onPackageReady / onPageCreate）、dump() 与全局 Splyra 会话注册表（Soft Reset / hooks / unhookAll）。",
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
    description: "纯 Zig 原生引擎：Inline Hook、Attach、GOT Hook、JNI 槽位 Hook（hookJni）、ARM64 反汇编（disasm）、内存监控断点（watch）、ELF 转储（dumpModule）与 hookRegisterNatives。",
    badge: "API · Native",
  },
  [sec4, "", "---", "", sec11_4].join("\n")
);

writeDoc(
  path.join(OUT_API_DIR, "java.md"),
  {
    title: "Java Hook 与模糊反射",
    description: "LibXposed API 102 反射桥接、`.` 与 `:` 黄金铁律、inspect 自省、dumpViewTree、Java.choose 堆扫描、tryUseAny、callSuper、trace 追踪与 findMethod/findField。",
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
    description: "DexKit 2.3.0 引擎、Dex.cached 版本感知缓存、findClasses/findMethods/findFields 全量查询 DSL、hookDynamicLoad 动态加载拦截、离线 Smali 与交叉引用。",
    badge: "API · Dex",
  },
  [sec10, "", "---", "", sec11_5].join("\n")
);

writeDoc(
  path.join(OUT_API_DIR, "ui.md"),
  {
    title: "Ui 零权限悬浮窗、控件吸管与设置页",
    description: "宿主 DecorView 三态悬浮窗 Ui.Overlay、三层专业屏幕控件吸管（Ui.startInspector / trackViewCreation）、响应式 Ui.state 与独立模块全屏设置页 Ui.Page。",
    badge: "API · Ui",
  },
  sec9
);

writeDoc(
  path.join(OUT_API_DIR, "log-sys.md"),
  {
    title: "Log 与 Sys 系统模块",
    description: "3600B 自动分片 Logcat、16MB 会话持久化日志、Hook 高频异常折叠，以及架构探测、主线程调度、后台异步与回溯 API。",
    badge: "API · Log / Sys",
  },
  [sec5, "", "---", "", sec6].join("\n")
);

writeDoc(
  path.join(OUT_API_DIR, "utils.md"),
  {
    title: "Json / Crypto / Protobuf / Fs / Bundle",
    description: "零依赖 Json、Crypto（AES/HMAC/SHA/gzip/deflate）、无 Schema Protobuf 解码、直连 syscall Fs、Bundle 资源加载与独立打包规范。",
    badge: "API · Utils & Bundle",
  },
  [sec11Intro, "", sec11_1, "", sec11_2, "", sec11_9, "", sec11_3, "", sec11_6, "", sec11_7, "", sec11_8].join("\n")
);

let cheatText = fs.readFileSync(CHEAT_PATH, "utf8");
cheatText = cheatText
  .replace(/`references\/api\.md`/g, "[完整 API 参考手册](/docs/api)")
  .replace(/详细见 api\.md §7/g, "详细见 [Il2Cpp 模块手册](/docs/api/il2cpp)");

writeDoc(
  OUT_CHEAT_PATH,
  {
    title: "Splyra API 一页速查表",
    description: "高频 CLI 命令、生命周期、Java/Native/Il2Cpp/Dex/Ui/Protobuf/Bundle 速查索引，适合开发逆向时常驻标签页。",
    badge: "Cheatsheet",
  },
  cheatText.trim()
);

console.log("Successfully split updated api.md and imported cheatsheet.md into content/docs/");
