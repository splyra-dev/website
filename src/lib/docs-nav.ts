export interface DocNavItem {
  title: string;
  href: string;
  badge?: string;
  description?: string;
}

export interface DocNavGroup {
  title: string;
  items: DocNavItem[];
}

export const DOCS_NAV: DocNavGroup[] = [
  {
    title: "入门与教程",
    items: [
      {
        title: "文档中心概览",
        href: "/docs",
        description: "Splyra 架构脉络、学习路线与全部模块索引",
      },
      {
        title: "快速开始（5 分钟跑通）",
        href: "/docs/quickstart",
        badge: "01",
        description: "doctor 自检、作用域配置、onPackageReady 与 eval/repl 热调试",
      },
      {
        title: "多文件工程与资源加载",
        href: "/docs/tutorials/project-and-bundle",
        badge: "02",
        description: "splyra init、require() 模块化、.sly 打包与 Bundle.loadDex/loadSo",
      },
      {
        title: "打造图形界面（悬浮球 & 设置页）",
        href: "/docs/tutorials/ui-and-settings",
        badge: "03",
        description: "零权限 Ui.Overlay 三态悬浮窗与 Ui.Page 跨进程设置页",
      },
      {
        title: "打包发布独立模块 APK",
        href: "/docs/tutorials/build-apk",
        badge: "04",
        description: "无需 Gradle 的 splyra build、DexKit 自动裁剪与 16KB 对齐签名",
      },
      {
        title: "常见问题与排错",
        href: "/docs/tutorials/troubleshooting",
        badge: "05",
        description: "后台冻结 do_freezer_trap、logcat 截断、-r 与 eval -f 区分",
      },
    ],
  },
  {
    title: "命令行与速查",
    items: [
      {
        title: "splyra CLI 参考",
        href: "/docs/cli",
        badge: "CLI",
        description: "21 个子命令、watch 热重载、projects 双向同步、Host Sandbox、插件管理与 Pure-KPM 代理",
      },
      {
        title: "一页速查表 (Cheatsheet)",
        href: "/docs/cheatsheet",
        badge: "速查",
        description: "高频 API 与 CLI 命令紧凑速查，适合开发时常驻标签页",
      },
    ],
  },
  {
    title: "API 参考手册",
    items: [
      {
        title: "API 总览矩阵",
        href: "/docs/api",
        description: "按模块划分的完整 Zig + LuaJIT API 参考索引",
      },
      {
        title: "生命周期与全局函数",
        href: "/docs/api/lifecycle",
        badge: "§1 / §3",
        description: "onNativeInit / onPackageLoaded / onPackageReady / onPageCreate 与 dump()",
      },
      {
        title: "Native & 内存引擎",
        href: "/docs/api/native",
        badge: "§4 / §11.4",
        description: "Hook、Attach、GOT Hook、spoofProps、watchWrite/watchRead、MemoryPatch 与 RegisterNatives",
      },
      {
        title: "Java Hook 与模糊反射",
        href: "/docs/api/java",
        badge: "§8",
        description: "LibXposed API 102 链式拦截、反内联与 findMethod/findField 检索",
      },
      {
        title: "Il2Cpp (Unity) 模块",
        href: "/docs/api/il2cpp",
        badge: "§7",
        description: "Unity 运行时解析、dumpCs / dumpMetadata、实例扫描与 Mock",
      },
      {
        title: "DexKit 与 Smali 自省",
        href: "/docs/api/dex",
        badge: "§10 / §11.5",
        description: "Dex.cached 版本感知缓存、查询 DSL、离线 Smali 与交叉引用",
      },
      {
        title: "Ui 悬浮窗与设置页",
        href: "/docs/api/ui",
        badge: "§9",
        description: "Ui.Overlay、Ui.Page、Ui.state 跨进程同步与逆向专用控件",
      },
      {
        title: "Log 与 Sys 系统模块",
        href: "/docs/api/log-sys",
        badge: "§5 / §6",
        description: "防递归持久化日志、L1/L2/L3 崩溃与退出捕获、Hexdump、ABI 探测与主线程调度",
      },
      {
        title: "Json / Crypto / Fs / Syscall",
        href: "/docs/api/utils",
        badge: "§11",
        description: "零依赖编码加密、Protobuf 解码、直连 syscall Fs、免 Root Syscall 拦截、Bundle 与打包",
      },
    ],
  },
  {
    title: "插件与扩展",
    items: [
      {
        title: "插件与扩展中心",
        href: "/docs/plugins",
        description: "官方原生插件 (Emu)、KernelPatch 桥接 (KPM) 与 C ABI v1 扩展生态",
      },
      {
        title: "Emu ARM64 离线模拟",
        href: "/docs/plugins/emu",
        badge: "Emu",
        description: "Unicorn 2.1.4 AArch64 离线模拟、ELF 加载、导入 Stub 与 Emu Labs 01–06",
      },
      {
        title: "Kernel 内核桥接 (KPM)",
        href: "/docs/plugins/kpm",
        badge: "KPM",
        description: "APatch splyra_bridge.kpm、Pure-KPM 无注入代理、watchHw 与 watchExit",
      },
      {
        title: "原生插件 ABI & Sandbox",
        href: "/docs/plugins/abi-sandbox",
        badge: "ABI v1",
        description: "C ABI v1 懒加载规范、安全降级与 Host Sandbox 本地实验室",
      },
    ],
  },
];

// Flat ordered list excluding index hubs (/docs and /docs/api) or including them cleanly
export function getFlatDocsOrder(): DocNavItem[] {
  const flat: DocNavItem[] = [];
  for (const group of DOCS_NAV) {
    for (const item of group.items) {
      flat.push(item);
    }
  }
  return flat;
}

export function getPrevNextDoc(currentHref: string): {
  prev: DocNavItem | null;
  next: DocNavItem | null;
} {
  const flat = getFlatDocsOrder();
  const idx = flat.findIndex((item) => item.href === currentHref);
  if (idx === -1) return { prev: null, next: null };
  return {
    prev: idx > 0 ? flat[idx - 1] : null,
    next: idx < flat.length - 1 ? flat[idx + 1] : null,
  };
}
