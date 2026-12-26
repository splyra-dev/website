import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ExternalLink, Cpu, Shield, Puzzle, Sparkles } from "lucide-react";
import { getPrevNextDoc } from "@/lib/docs-nav";
import { DocPager } from "@/components/docs/DocPager";

export const metadata: Metadata = {
  title: "插件与扩展中心",
  description:
    "Splyra 官方插件与扩展生态：基于 Unicorn 2.1.4 的 Emu ARM64 离线模拟插件（splyra-emu）、APatch KernelPatch 内核桥接模块（splyra-kpm）与 C ABI v1 / Host Sandbox 规范。",
};

const PLUGINS = [
  {
    title: "Emu ARM64 离线模拟插件",
    badge: "splyra-emu · GPL-2.0",
    href: "/docs/plugins/emu",
    repoUrl: "https://github.com/splyra-dev/splyra-emu",
    releasesUrl: "https://github.com/splyra-dev/splyra-emu/releases",
    icon: Cpu,
    summary:
      "基于 Unicorn Engine 2.1.4 的 AArch64 离线模拟插件：免启动目标应用即可在 Host Sandbox 加载 ELF64 .so、stub 外部导入、读写内存与寄存器，附带 Emu Labs 01–06 教学靶场。",
    highlights: ["Emu.new", "uc:stubImport", "uc:loadElf"],
  },
  {
    title: "Kernel 内核桥接模块 (KPM)",
    badge: "splyra-kpm · APatch",
    href: "/docs/plugins/kpm",
    repoUrl: "https://github.com/splyra-dev/splyra-kpm",
    releasesUrl: "https://github.com/splyra-dev/splyra-kpm/releases",
    icon: Shield,
    summary:
      "独立 KernelPatch 模块 splyra_bridge.kpm：路径/Maps/FD/Uname 伪装、Syscall 追踪/setArgs/traceNet、无痕 COW 补丁、ARM64 硬件断点 watchHw、watchExit 退出监控与免注入 Pure-KPM 代理模式。",
    highlights: ["Pure-KPM 代理", "Kernel.watchHw", "Kernel.watchExit"],
  },
  {
    title: "原生插件 C ABI v1 & Host Sandbox",
    badge: "规范 · MIT Header",
    href: "/docs/plugins/abi-sandbox",
    repoUrl: "https://github.com/splyra-dev/Splyra",
    releasesUrl: "",
    icon: Puzzle,
    summary:
      "splyra_plugin.h C99 ABI v1 懒加载与安全降级规范（零 LuaJIT 重复链接）、免目标进程的 Host Sandbox 宿主本地实验室及 splyra plugin / sandbox 命令行管理。",
    highlights: ["Splyra.loadPlugin", "Splyra.runtimeMode", "splyra plugin"],
  },
];

export default function PluginsOverviewPage() {
  const { prev, next } = getPrevNextDoc("/docs/plugins");

  return (
    <div className="max-w-4xl">
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full border border-brand/30 bg-brand/10 text-brand text-xs font-mono mb-3">
          Plugins &amp; Extensions
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink-primary">
          Splyra 插件与扩展中心
        </h1>
        <p className="mt-3 text-base text-ink-secondary leading-relaxed">
          将重型或依赖特定内核环境的扩展能力拆分为独立仓库按需安装，保持主引擎轻量精干。通过{" "}
          <code className="font-mono text-brand">splyra plugin install</code> 或手机端「设置 → 原生插件」即可接入，未安装时自动安全降级而不会崩溃。
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {PLUGINS.map((plugin) => {
          const Icon = plugin.icon;
          return (
            <div
              key={plugin.href}
              className="group p-6 rounded-2xl bg-surface hover:bg-elevated/80 transition-all flex flex-col gap-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-xl bg-primaryContainer text-onPrimaryContainer flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={plugin.href}
                        className="text-lg font-bold text-ink-primary hover:text-brand transition-colors"
                      >
                        {plugin.title}
                      </Link>
                      <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-elevated text-ink-muted">
                        {plugin.badge}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-ink-secondary leading-relaxed">
                      {plugin.summary}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-borderSubtle flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {plugin.highlights.map((h) => (
                    <code
                      key={h}
                      className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-elevated text-ink-secondary"
                    >
                      {h}
                    </code>
                  ))}
                </div>

                <div className="flex items-center gap-3 text-xs font-mono">
                  <a
                    href={plugin.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-ink-muted hover:text-brand transition-colors"
                  >
                    仓库 <ExternalLink className="w-3 h-3" />
                  </a>
                  {plugin.releasesUrl && (
                    <a
                      href={plugin.releasesUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-ink-muted hover:text-brand transition-colors"
                    >
                      Releases <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  <Link
                    href={plugin.href}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primaryContainer text-onPrimaryContainer font-semibold hover:brightness-110 transition-all"
                  >
                    查看文档 <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Extensible roadmap note */}
      <div className="mt-6 p-5 rounded-2xl bg-surface flex items-start gap-3.5">
        <div className="w-9 h-9 rounded-xl bg-primaryContainer text-onPrimaryContainer flex items-center justify-center shrink-0">
          <Sparkles className="w-4 h-4" />
        </div>
        <div className="text-sm text-ink-secondary leading-relaxed">
          <strong className="text-ink-primary">可扩展插件生态</strong>：引擎已在{" "}
          <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-elevated">package.preload</code>{" "}
          中为 <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-elevated">Emu</code>、
          <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-elevated">Ebpf</code>、
          <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-elevated">Trace</code>{" "}
          等扩展预留了懒加载入口；任何遵循 C ABI v1（<code className="font-mono text-xs px-1.5 py-0.5 rounded bg-elevated">splyra_plugin.h</code>）编译的{" "}
          <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-elevated">.so</code>{" "}
          也可直接导入运行。后续新增官方插件文档将统一收录于本版块。
        </div>
      </div>

      <DocPager prev={prev} next={next} />
    </div>
  );
}
