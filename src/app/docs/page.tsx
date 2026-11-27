import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Terminal, Layers, Cpu, Smartphone, FileCode2, ShieldAlert, Search } from "lucide-react";
import { DOCS_NAV, getPrevNextDoc } from "@/lib/docs-nav";
import { DocPager } from "@/components/docs/DocPager";

export const metadata: Metadata = {
  title: "文档中心",
  description: "Splyra 中文官方文档中心：5 分钟快速入门、多文件 Bundle 教程、UI 悬浮窗与独立打包、CLI 参考与完整 API 手册。",
};

const QUICK_CARDS = [
  {
    title: "5 分钟快速上手",
    desc: "从 splyra doctor 环境自检到跑通首个 onPackageReady Hook 与 eval/repl 热调试。",
    href: "/docs/quickstart",
    icon: Terminal,
    accent: "text-signal-green border-signal-green/30 bg-signal-green/10",
  },
  {
    title: "完整 API 参考手册",
    desc: "Native、Java、Il2Cpp、DexKit、Ui、Bundle 等 11 大章节原生参考文档。",
    href: "/docs/api",
    icon: BookOpen,
    accent: "text-signal-cyan border-signal-cyan/30 bg-signal-cyan/10",
  },
  {
    title: "一页速查表 (Cheatsheet)",
    desc: "高频 CLI 命令、Hook 签名与查询 DSL 速查，适合常驻浏览器标签页。",
    href: "/docs/cheatsheet",
    icon: FileCode2,
    accent: "text-signal-amber border-signal-amber/30 bg-signal-amber/10",
  },
  {
    title: "独立模块 APK 打包",
    desc: "无需 Gradle，用 splyra build 秒级打包为带独立作用域与 16KB 对齐的 Xposed APK。",
    href: "/docs/tutorials/build-apk",
    icon: Layers,
    accent: "text-signal-green border-signal-green/30 bg-signal-green/10",
  },
];

export default function DocsHomePage() {
  const { prev, next } = getPrevNextDoc("/docs");

  return (
    <div className="max-w-4xl">
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full border border-signal-green/30 bg-signal-green/10 text-signal-green text-xs font-mono mb-3">
          <span>Splyra Documentation</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink-primary">
          Splyra 中文文档中心
        </h1>
        <p className="mt-3 text-base text-ink-secondary leading-relaxed">
          欢迎查阅 Splyra 官方文档。无论你是初次体验交互式热注入调试，还是准备将多文件工程打包为独立 Xposed 模块 APK，这里都提供从入门教程到完整底层 API 的权威参考。
        </p>
      </div>

      {/* Quick entry cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10">
        {QUICK_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.href}
              href={card.href}
              className="group p-5 rounded-xl border border-borderSubtle bg-surface hover:border-borderStrong transition-all flex flex-col justify-between"
            >
              <div>
                <div className={`w-9 h-9 rounded-lg border flex items-center justify-center mb-3 ${card.accent}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <h2 className="text-base font-bold text-ink-primary group-hover:text-signal-green transition-colors">
                  {card.title}
                </h2>
                <p className="mt-1.5 text-sm text-ink-secondary leading-relaxed">
                  {card.desc}
                </p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1 text-xs font-mono text-ink-muted group-hover:text-signal-green">
                阅读指南 <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Structured directory overview */}
      <div className="space-y-8">
        <div className="p-4 rounded-xl border border-borderSubtle bg-elevated/50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-ink-secondary">
            <Search className="w-4 h-4 text-signal-cyan shrink-0" />
            <span>
              提示：随时按下 <kbd className="px-1.5 py-0.5 rounded border border-borderSubtle bg-surface font-mono text-xs text-ink-primary">⌘K</kbd> / <kbd className="px-1.5 py-0.5 rounded border border-borderSubtle bg-surface font-mono text-xs text-ink-primary">Ctrl+K</kbd> 可离线全文检索全部 API 签名、CLI 参数与排错条目。
            </span>
          </div>
        </div>

        {DOCS_NAV.map((group) => (
          <section key={group.title} className="space-y-3">
            <h2 className="text-lg font-bold text-ink-primary flex items-center gap-2 border-b border-borderSubtle pb-2">
              {group.title === "入门与教程" && <Smartphone className="w-4 h-4 text-signal-green" />}
              {group.title === "命令行与速查" && <Terminal className="w-4 h-4 text-signal-amber" />}
              {group.title === "API 参考手册" && <Cpu className="w-4 h-4 text-signal-cyan" />}
              {group.title}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {group.items
                .filter((item) => item.href !== "/docs")
                .map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="p-3.5 rounded-lg border border-borderSubtle bg-surface hover:border-signal-cyan/40 transition-colors flex flex-col gap-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-ink-primary">
                        {item.title}
                      </span>
                      {item.badge && (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-elevated text-ink-muted border border-borderSubtle">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    {item.description && (
                      <span className="text-xs text-ink-secondary leading-relaxed">
                        {item.description}
                      </span>
                    )}
                  </Link>
                ))}
            </div>
          </section>
        ))}

        <div className="p-4 rounded-xl border border-signal-amber/30 bg-signal-amber/5 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-signal-amber shrink-0 mt-0.5" />
          <div className="text-xs text-ink-secondary leading-relaxed">
            <strong className="text-ink-primary">遇到 `eval` 超时或日志截断？</strong>{" "}
            请优先查看{" "}
            <Link href="/docs/tutorials/troubleshooting" className="text-signal-amber underline">
              常见问题与排错指南
            </Link>
            ，了解 Android 后台冻结器（<code className="font-mono">do_freezer_trap</code>）、<code className="font-mono">splyra logs show</code> 与 0/1 起始下标差异。
          </div>
        </div>
      </div>

      <DocPager prev={prev} next={next} />
    </div>
  );
}
