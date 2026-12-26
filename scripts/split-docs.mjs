import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const API_PATH = path.join(ROOT, "api.md");
const CHEAT_PATH = path.join(ROOT, "cheatsheet.md");
const OUT_API_DIR = path.join(ROOT, "content", "docs", "api");
const OUT_PLUGINS_DIR = path.join(ROOT, "content", "docs", "plugins");
const OUT_CHEAT_PATH = path.join(ROOT, "content", "docs", "cheatsheet.md");

fs.mkdirSync(OUT_API_DIR, { recursive: true });
fs.mkdirSync(OUT_PLUGINS_DIR, { recursive: true });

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

function normalizeLatex(text) {
  return text
    .replace(/\$>\s*2\^\{53\}\$/g, "`> 2^53`")
    .replace(/\$2\^\{53\}\$/g, "`2^53`");
}

const sec1 = sliceSection("## 1. 快速开始与脚本生命周期", "## 2. splyra 命令行工具");
const sec3 = sliceSection("## 3. 全局函数", "## 4. Native 模块");
const sec4 = normalizeLatex(sliceSection("## 4. Native 模块", "## 5. Log 模块"));
const sec5 = sliceSection("## 5. Log 模块", "## 6. Sys 模块");
const sec6 = sliceSection("## 6. Sys 模块", "## 7. Il2Cpp 模块");
const sec7 = sliceSection("## 7. Il2Cpp 模块", "## 8. Java 模块");
const sec8 = sliceSection("## 8. Java 模块", "## 9. `Ui` 模块");
const sec9 = sliceSection("## 9. `Ui` 模块", "## 10. Dex 模块");
let sec10 = sliceSection("## 10. Dex 模块", "## 11. 内置实用工具模块");

// Fix 2-column vs 3-column GFM table mismatch in §10.1 so return-type column renders cleanly
sec10 = sec10.replace(
  /^\| `Dex\.findClasses\(q\)`/m,
  `\n#### 检索与会话方法\n\n| API | 说明 | 返回值 |\n| :--- | :--- | :--- |\n| \`Dex.findClasses(q)\``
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
const sec11_9 = sliceSection("### 11.9 `Protobuf` 模块", "### 11.10 原生插件 C ABI v1");
const sec11_10 = sliceSection("### 11.10 原生插件 C ABI v1", "### 11.11 `Syscall` 模块");
const sec11_11 = sliceSection("### 11.11 `Syscall` 模块", "## 12. Kernel 模块");
const sec12 = normalizeLatex(sliceSection("## 12. Kernel 模块", null));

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
    description: "LibXposed API 102 多阶段入口回调（onNativeInit / onPackageLoaded / onPackageReady / onPageCreate）、dump() 与全局 Splyra 会话注册表（Soft Reset / hooks / unhookAll / runtimeMode / plugins / loadPlugin）。",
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
    description: "纯 Zig 原生引擎：Inline Hook、Attach（支持 Flutter/Dart AOT 全寄存器保全与 ctx:reg/setReg/regs）、GOT Hook、JNI 槽位 Hook（hookJni）、spoofProps 属性伪装、ARM64 反汇编（disasm）、内存监控断点（watch / watchWrite / watchRead，自动剥离 MTE/TBI 标签）、ELF 转储（dumpModule）与 hookRegisterNatives。",
    badge: "API · Native",
  },
  [sec4, "", "---", "", sec11_4].join("\n")
);

writeDoc(
  path.join(OUT_API_DIR, "java.md"),
  {
    title: "Java Hook 与模糊反射",
    description: "LibXposed API 102 反射桥接、`.` 与 `:` 黄金铁律、Java.toBytes/fromBytes 与 byte[]/ByteBuffer 全模块直通、inspect 自省、dumpViewTree、Java.choose 堆扫描、tryUseAny、callSuper、trace 追踪与 findMethod/findField。",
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
    description: "3600B 自动分片 Logcat、早启动 16MB 会话持久化日志、L1 Java 异常 / L2 ApplicationExitInfo 退出回溯 / L3 按需 Native 崩溃捕获（Log.enableCrashCapture）、Hook 高频异常折叠，以及架构探测、主线程调度、后台异步与回溯 API。",
    badge: "API · Log / Sys",
  },
  [sec5, "", "---", "", sec6].join("\n")
);

writeDoc(
  path.join(OUT_API_DIR, "utils.md"),
  {
    title: "Json / Crypto / Protobuf / Fs / Syscall / Bundle",
    description: "零依赖 Json、Crypto（AES/HMAC/gzip/deflate）、无 Schema Protobuf 解码、直连 syscall Fs、免 Root seccomp-bpf Syscall 拦截、Bundle 资源加载与独立打包规范。",
    badge: "API · Utils & Bundle",
  },
  [sec11Intro, "", sec11_1, "", sec11_2, "", sec11_9, "", sec11_3, "", sec11_11, "", sec11_6, "", sec11_7, "", sec11_8].join("\n")
);

writeDoc(
  path.join(OUT_PLUGINS_DIR, "abi-sandbox.md"),
  {
    title: "原生插件 C ABI v1 与 Host Sandbox",
    description: "splyra_plugin.h C ABI v1 懒加载与安全降级规范、免目标进程的 Host Sandbox 宿主本地实验室及 splyra plugin / sandbox 管理工作流。",
    badge: "Plugin · ABI v1",
  },
  [
    sec11_10,
    "",
    "---",
    "",
    "> **扩展阅读**：官方首个基于 C ABI v1 的 ARM64 离线模拟插件请查阅 [Emu ARM64 离线模拟插件](/docs/plugins/emu)；`sandbox` / `plugin` CLI 参数说明请查阅 [splyra CLI 参考](/docs/cli)。",
  ].join("\n")
);

const kpmCallout = [
  "> **独立扩展模块 (`splyra-kpm`)**：`Kernel` 模块的内核侧组件 `splyra_bridge.kpm` 由独立仓库 [splyra-dev/splyra-kpm](https://github.com/splyra-dev/splyra-kpm) 维护与分发，预编译产物与 `SHA256SUMS.txt` 可从 [GitHub Releases](https://github.com/splyra-dev/splyra-kpm/releases) 获取。",
  ">",
  "> 源码构建支持 `python3 kpm/build.py clean all` 或 `make -C kpm clean all`；用户态与内核态共享的 MIT 协议契约位于 `include/splyra_kpm_abi.h`（`SPLYRA_KPM_ABI_VER = 1`）。",
].join("\n");

writeDoc(
  path.join(OUT_PLUGINS_DIR, "kpm.md"),
  {
    title: "Kernel 内核桥接模块 (splyra-kpm)",
    description: "独立 APatch KernelPatch 模块 splyra_bridge.kpm：路径/Maps/FD/Uname 伪装、Syscall 追踪/setArgs/traceNet、无痕 COW 补丁、ARM64 硬件断点 watchHw、do_exit 退出监控（watchExit / lastExits）与免注入 Pure-KPM 代理模式。",
    badge: "Plugin · KPM",
  },
  [kpmCallout, "", sec12].join("\n")
);

let cheatText = fs.readFileSync(CHEAT_PATH, "utf8");
cheatText = cheatText
  .replace(/`references\/api\.md`/g, "[完整 API 参考手册](/docs/api)")
  .replace(/详细见 api\.md §7/g, "详细见 [Il2Cpp 模块手册](/docs/api/il2cpp)");

writeDoc(
  OUT_CHEAT_PATH,
  {
    title: "Splyra API 一页速查表",
    description: "高频 CLI 命令、生命周期、Java/Native/Il2Cpp/Dex/Ui/Protobuf/Syscall/Host Sandbox/Kernel (Pure-KPM)/Bundle 速查索引，适合开发逆向时常驻标签页。",
    badge: "Cheatsheet",
  },
  cheatText.trim()
);

console.log("Successfully split api.md (8 core API modules + KPM/ABI plugin docs) and imported cheatsheet.md into content/docs/");
