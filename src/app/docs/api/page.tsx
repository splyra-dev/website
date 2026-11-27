import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Cpu, Layers, Gamepad2, SearchCode, AppWindow, ScrollText, Package, PlayCircle } from "lucide-react";
import { getPrevNextDoc } from "@/lib/docs-nav";
import { DocPager } from "@/components/docs/DocPager";

export const metadata: Metadata = {
  title: "API 参考手册总览",
  description: "Splyra Lua API 完整模块参考索引：Lifecycle、Native、Java、Il2Cpp、DexKit、Ui、Log/Sys 与 Json/Crypto/Fs/Bundle。",
};

const API_MODULES = [
  {
    title: "生命周期与全局函数",
    badge: "§1 & §3",
    href: "/docs/api/lifecycle",
    icon: PlayCircle,
    summary: "onNativeInit、onPackageLoaded、onPackageReady、onApplicationCreate、onPageCreate 与循环引用安全 dump()。",
    highlights: ["onPackageReady(param)", "onNativeInit()", "dump(value, opts)"],
  },
  {
    title: "Native & 内存引擎",
    badge: "§4 & §11.4",
    href: "/docs/api/native",
    icon: Cpu,
    summary: "纯 Zig 多架构 Inline Hook、Frida 风格 Attach、单模块 GOT Hook、IDA 特征码扫描、MemoryPatch 与 RegisterNatives。",
    highlights: ["Native.attach", "Native.gotHook", "Native.hookRegisterNatives"],
  },
  {
    title: "Java Hook 与模糊反射",
    badge: "§8",
    href: "/docs/api/java",
    icon: Layers,
    summary: "LibXposed API 102 拦截器链、`.` 与 `:` 铁律、反内联 deoptimize、动态代理与 findMethod/findField 继承链检索。",
    highlights: ["Java.use", "chain:proceed()", "cls:findMethod(filter)"],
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
    summary: "惰性加载 libdexkit.so、版本感知磁盘缓存（热启动零加载 .so）、查询 DSL、离线 Smali 反汇编与交叉引用。",
    highlights: ["Dex.cached", "d:findMethod", "m:smali() / m:xrefs()"],
  },
  {
    title: "Ui 悬浮窗与设置页",
    badge: "§9",
    href: "/docs/api/ui",
    icon: AppWindow,
    summary: "基于宿主 DecorView 的零权限三态悬浮窗、Ui.HookSwitch、音量键急救与跨进程 RemotePreferences 设置页。",
    highlights: ["Ui.Overlay", "Ui.Page", "Ui.state(val, key)"],
  },
  {
    title: "Log 与 Sys 系统模块",
    badge: "§5 & §6",
    href: "/docs/api/log-sys",
    icon: ScrollText,
    summary: "防递归 Logcat + 会话文件双通道持久化、Hexdump 工具，以及架构/ABI 探测、主线程调度与 FP 调用栈回溯。",
    highlights: ["Log.hex", "Sys.onMain", "Sys.async"],
  },
  {
    title: "Json / Crypto / Fs / Bundle",
    badge: "§11",
    href: "/docs/api/utils",
    icon: Package,
    summary: "纯 Zig Json、AES/HMAC/SHA 加解密、免疫 libc Hook 的 syscall Fs、.sly 资源加载 Bundle 与独立打包规范。",
    highlights: ["Crypto.aesEncrypt", "Fs.read", "Bundle.loadDex / loadSo"],
  },
];

export default function ApiOverviewPage() {
  const { prev, next } = getPrevNextDoc("/docs/api");

  return (
    <div className="max-w-4xl">
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full border border-signal-cyan/30 bg-signal-cyan/10 text-signal-cyan text-xs font-mono mb-3">
          API Reference · 11 Sections
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink-primary">
          Splyra Lua API 参考手册
        </h1>
        <p className="mt-3 text-base text-ink-secondary leading-relaxed">
          按引擎模块拆分自完整参考文档，覆盖所有全局回调、Zig 原生接口、Java/DexKit/IL2CPP 对象契约与内置工具库。需要快速查阅高频语法时，可打开{" "}
          <Link href="/docs/cheatsheet" className="text-signal-green underline">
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
              className="group p-5 rounded-xl border border-borderSubtle bg-surface hover:border-signal-cyan/45 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="w-9 h-9 rounded-lg border border-borderSubtle bg-elevated flex items-center justify-center text-signal-cyan">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-elevated text-ink-muted border border-borderSubtle">
                    {mod.badge}
                  </span>
                </div>
                <h2 className="text-base font-bold text-ink-primary group-hover:text-signal-cyan transition-colors">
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
                      className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-elevated text-ink-secondary"
                    >
                      {h}
                    </code>
                  ))}
                </div>
                <ArrowRight className="w-4 h-4 text-ink-muted group-hover:text-signal-cyan group-hover:translate-x-0.5 transition-all shrink-0" />
              </div>
            </Link>
          );
        })}
      </div>

      <DocPager prev={prev} next={next} />
    </div>
  );
}
