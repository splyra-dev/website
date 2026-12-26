import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Cpu, Layers, Gamepad2, SearchCode, AppWindow, ScrollText, Package, PlayCircle, Puzzle } from "lucide-react";
import { getPrevNextDoc } from "@/lib/docs-nav";
import { DocPager } from "@/components/docs/DocPager";

export const metadata: Metadata = {
  title: "API 参考手册总览",
  description: "Splyra 核心内置 Lua API 参考索引：Lifecycle/Splyra、Native、Java、Il2Cpp、DexKit、Ui、Log/Sys 与 Json/Crypto/Protobuf/Fs/Syscall/Bundle。",
};

const API_MODULES = [
  {
    title: "生命周期与全局会话",
    badge: "§1 & §3",
    href: "/docs/api/lifecycle",
    icon: PlayCircle,
    summary: "onNativeInit、onPackageReady、onPageCreate、dump() 与全局 Splyra 会话注册表（Soft Reset / unhookAll / hooks / runtimeMode / plugins）。",
    highlights: ["onPackageReady(param)", "Splyra.reset()", "Splyra.runtimeMode()"],
  },
  {
    title: "Native & 内存引擎",
    badge: "§4 & §11.4",
    href: "/docs/api/native",
    icon: Cpu,
    summary: "Inline Hook、Attach（支持 Flutter/Dart AOT 全寄存器保全与 ctx:reg）、GOT Hook、JNI 槽位 Hook、spoofProps 属性伪装、watchWrite/watchRead 与 ELF 转储。",
    highlights: ["Native.spoofProps", "Native.watchWrite", "Native.hookJni"],
  },
  {
    title: "Java Hook 与模糊反射",
    badge: "§8",
    href: "/docs/api/java",
    icon: Layers,
    summary: "LibXposed API 102 拦截器链、Java.toBytes/fromBytes 与 byte[]/ByteBuffer 全模块直通、inspect 自省、dumpViewTree、Java.choose 堆扫描、trace 与 findMethod。",
    highlights: ["Java.toBytes", "Java.inspect", "Java.choose"],
  },
  {
    title: "Il2Cpp (Unity) 模块",
    badge: "§7",
    href: "/docs/api/il2cpp",
    icon: Gamepad2,
    summary: "支持 Unity 2018 – Unity 6：自动等待 Domain、dumpMetadata / dumpCs、堆实例扫描 choose 与无痕 m:mock()。",
    highlights: ["Il2Cpp.perform", "Il2Cpp.dumpCs", "m:mock(val)"],
  },
  {
    title: "DexKit 与 Smali 自省",
    badge: "§10 & §11.5",
    href: "/docs/api/dex",
    icon: SearchCode,
    summary: "Dex.cached 版本感知缓存、findClasses/findMethods/findFields 检索、hookDynamicLoad 动态加载拦截、离线 Smali 与交叉引用。",
    highlights: ["Dex.cached", "Dex.findClasses", "Dex.hookDynamicLoad"],
  },
  {
    title: "Ui 悬浮窗、吸管与设置页",
    badge: "§9",
    href: "/docs/api/ui",
    icon: AppWindow,
    summary: "零权限 DecorView 悬浮窗、三层屏幕控件吸管（Ui.startInspector）、音量键急救与跨进程 RemotePreferences 设置页。",
    highlights: ["Ui.Overlay", "Ui.startInspector", "Ui.Page"],
  },
  {
    title: "Log 与 Sys 系统模块",
    badge: "§5 & §6",
    href: "/docs/api/log-sys",
    icon: ScrollText,
    summary: "早启动 16MB 会话持久化日志、3600B 自动分片 Logcat、L1/L2/L3 崩溃与退出捕获（Log.enableCrashCapture），以及架构探测、主线程调度与回溯。",
    highlights: ["Log.enableCrashCapture", "Log.hex", "Sys.onMain"],
  },
  {
    title: "Json / Crypto / Protobuf / Syscall",
    badge: "§11",
    href: "/docs/api/utils",
    icon: Package,
    summary: "纯 Zig Json、Crypto（AES/HMAC/gzip/deflate）、无 Schema Protobuf 解码、直连 syscall Fs、免 Root seccomp-bpf Syscall 拦截、Bundle 与独立打包。",
    highlights: ["Syscall.hook", "Protobuf.decodeRaw", "Bundle.loadDex"],
  },
];

export default function ApiOverviewPage() {
  const { prev, next } = getPrevNextDoc("/docs/api");

  return (
    <div className="max-w-4xl">
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full border border-brand/30 bg-brand/10 text-brand text-xs font-mono mb-3">
          API Reference · Core Modules
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink-primary">
          Splyra Lua API 参考手册
        </h1>
        <p className="mt-3 text-base text-ink-secondary leading-relaxed">
          按引擎模块拆分的核心内置 API 参考手册，覆盖全局回调、Splyra 会话注册表、Native/Java/DexKit/IL2CPP、控件吸管、Protobuf 解码与免 Root <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-elevated">Syscall</code> 拦截。独立插件文档（<code className="font-mono text-xs px-1.5 py-0.5 rounded bg-elevated">Emu</code>、<code className="font-mono text-xs px-1.5 py-0.5 rounded bg-elevated">Kernel KPM</code>、<code className="font-mono text-xs px-1.5 py-0.5 rounded bg-elevated">C ABI v1</code>）请参阅{" "}
          <Link href="/docs/plugins" className="text-brand underline">
            插件与扩展中心
          </Link>
          ；需要快速查阅高频语法时，可打开{" "}
          <Link href="/docs/cheatsheet" className="text-brand underline">
            一页速查表
          </Link>
          。
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {API_MODULES.map((mod) => {
          const Icon = mod.icon;
          return (
            <Link
              key={mod.href}
              href={mod.href}
              className="group p-5 rounded-2xl bg-surface hover:bg-elevated transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="w-9 h-9 rounded-xl bg-primaryContainer text-onPrimaryContainer flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-elevated text-ink-muted">
                    {mod.badge}
                  </span>
                </div>
                <h2 className="text-base font-bold text-ink-primary group-hover:text-brand transition-colors">
                  {mod.title}
                </h2>
                <p className="mt-1.5 text-sm text-ink-secondary leading-relaxed">
                  {mod.summary}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-borderSubtle flex items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {mod.highlights.map((h) => (
                    <code
                      key={h}
                      className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-elevated text-ink-secondary"
                    >
                      {h}
                    </code>
                  ))}
                </div>
                <ArrowRight className="w-4 h-4 text-ink-muted group-hover:text-brand group-hover:translate-x-0.5 transition-all shrink-0" />
              </div>
            </Link>
          );
        })}
      </div>

      <Link
        href="/docs/plugins"
        className="mt-6 group p-5 rounded-2xl bg-surface hover:bg-elevated transition-all flex items-center justify-between gap-4"
      >
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-primaryContainer text-onPrimaryContainer flex items-center justify-center shrink-0">
            <Puzzle className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-ink-primary group-hover:text-brand transition-colors">
              寻找 Emu、Kernel (KPM) 或原生插件 C ABI v1 文档？
            </div>
            <p className="mt-1 text-xs text-ink-secondary leading-relaxed">
              这些可选扩展与独立仓库模块已统一归档至「插件与扩展中心」，包含安装指南、API 手册与教学靶场。
            </p>
          </div>
        </div>
        <ArrowRight className="w-4 h-4 text-ink-muted group-hover:text-brand group-hover:translate-x-0.5 transition-all shrink-0" />
      </Link>

      <DocPager prev={prev} next={next} />
    </div>
  );
}
