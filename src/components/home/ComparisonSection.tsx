import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Minus } from "lucide-react";

const ROWS = [
  {
    dimension: "实时热注入与交互式 REPL",
    dynamicOnly: "支持（常见依赖守护进程与 TCP 端口）",
    traditionalXposed: "不支持，改一行代码需重编译 APK 并重启进程",
    splyra: "原生支持（@splyra_ipc_* 抽象域套接字 + eval 2亿指令看门狗）",
  },
  {
    dimension: "独立 Xposed 模块分发",
    dynamicOnly: "需额外安装客户端或重打包目标 App",
    traditionalXposed: "支持（需要 Android Studio + Gradle 工程）",
    splyra: "支持（splyra build 免 Gradle 秒级封包，多模块 .XposedService 隔离）",
  },
  {
    dimension: "开发语言与运行开销",
    dynamicOnly: "JS / Frida V8 引擎（内存占用较高）",
    traditionalXposed: "Java / Kotlin（原生运行）",
    splyra: "LuaJIT 2.1 + 纯 Zig 原生引擎（低内存、零额外代理）",
  },
  {
    dimension: "悬浮窗 & 跨进程设置页",
    dynamicOnly: "通常需手动写原生悬浮窗或外部通信",
    traditionalXposed: "需自行编写 XML/Compose + RemotePreferences 样板",
    splyra: "零权限 Ui.Overlay 三态悬浮球 + Ui.Page 自动双端同步",
  },
  {
    dimension: "反混淆检索性能",
    dynamicOnly: "多为运行时反射遍历",
    traditionalXposed: "手动集成 DexKit 并编写缓存序列化",
    splyra: "内置 DexKit 2.3.0 + Dex.cached（命中缓存热启动零加载 .so）",
  },
];

export function ComparisonSection() {
  return (
    <section className="border-t border-borderSubtle bg-surface/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="mb-10 max-w-2xl">
          <div className="text-xs font-mono uppercase tracking-wider text-signal-cyan mb-2">
            Architecture Positioning
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink-primary">
            单一 Lua 代码库：兼顾热调试与独立发布
          </h2>
          <p className="mt-3 text-sm sm:text-base text-ink-secondary">
            无需在「交互式逆向调试效率」与「独立 Xposed 模块分发体验」之间二选一。
          </p>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-borderSubtle bg-surface">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-borderSubtle bg-elevated/70">
                <th className="py-4 px-5 font-semibold text-ink-primary min-w-[180px]">对比维度</th>
                <th className="py-4 px-5 font-semibold text-ink-secondary min-w-[210px]">纯动态调试工具</th>
                <th className="py-4 px-5 font-semibold text-ink-secondary min-w-[210px]">传统 Java Xposed 开发</th>
                <th className="py-4 px-5 font-semibold text-signal-green min-w-[260px] bg-signal-green/5">
                  Splyra 混合框架
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderSubtle">
              {ROWS.map((row) => (
                <tr key={row.dimension} className="hover:bg-elevated/30 transition-colors">
                  <td className="py-4 px-5 font-semibold text-ink-primary">{row.dimension}</td>
                  <td className="py-4 px-5 text-ink-secondary text-xs sm:text-sm leading-relaxed">
                    <span className="inline-flex items-start gap-1.5">
                      <Minus className="w-3.5 h-3.5 text-ink-muted shrink-0 mt-1" />
                      {row.dynamicOnly}
                    </span>
                  </td>
                  <td className="py-4 px-5 text-ink-secondary text-xs sm:text-sm leading-relaxed">
                    <span className="inline-flex items-start gap-1.5">
                      <Minus className="w-3.5 h-3.5 text-ink-muted shrink-0 mt-1" />
                      {row.traditionalXposed}
                    </span>
                  </td>
                  <td className="py-4 px-5 text-ink-primary text-xs sm:text-sm leading-relaxed bg-signal-green/5 font-medium">
                    <span className="inline-flex items-start gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-signal-green shrink-0 mt-0.5" />
                      {row.splyra}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Bottom CTA Banner */}
        <div className="mt-12 p-8 rounded-2xl border border-signal-green/30 bg-gradient-to-r from-signal-green/10 via-surface to-signal-cyan/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h3 className="font-display text-2xl font-bold text-ink-primary">
              准备好在 5 分钟内跑通第一个 Hook 了吗？
            </h3>
            <p className="mt-1.5 text-sm text-ink-secondary">
              查看快速开始指南，了解 <code className="font-mono">splyra doctor</code>、<code className="font-mono">onPackageReady</code> 与 <code className="font-mono">eval</code> 热调试完整流程。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/docs/quickstart"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-signal-green text-slate-950 font-semibold text-sm hover:brightness-110 transition-all"
            >
              立即开始
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/docs/cheatsheet"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-borderStrong bg-surface text-ink-primary font-semibold text-sm hover:border-signal-cyan/50 transition-colors"
            >
              一页 API 速查
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
