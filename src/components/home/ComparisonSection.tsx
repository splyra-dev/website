import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Minus } from "lucide-react";

const ROWS = [
  {
    dimension: "热注入 & REPL",
    dynamicOnly: "通常依赖 TCP 守护进程（如 27042）",
    traditionalXposed: "改代码需重编 APK 并重启目标",
    splyra: "抽象域 Unix 套接字 @splyra_ipc_* + 2 亿指令看门狗",
  },
  {
    dimension: "独立模块分发",
    dynamicOnly: "需额外注入器或重打包目标 App",
    traditionalXposed: "需 Android Studio + Gradle 工程",
    splyra: "splyra build 免 Gradle 出包（~2.84 MB 起），多模块零冲突",
  },
  {
    dimension: "UI 与跨进程配置",
    dynamicOnly: "需手写悬浮窗与通信层",
    traditionalXposed: "需编写原生设置页 + RemotePreferences",
    splyra: "零权限 Ui.Overlay 三态悬浮球 + Ui.Page 自动双端同步",
  },
  {
    dimension: "反混淆检索",
    dynamicOnly: "运行时反射遍历",
    traditionalXposed: "手动集成 DexKit 并写缓存逻辑",
    splyra: "内置 DexKit 2.3.0 + Dex.cached（命中缓存零加载 .so）",
  },
];

export function ComparisonSection() {
  return (
    <section className="border-t border-borderSubtle bg-surface/30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20 sm:py-24">
        <div className="mb-10 max-w-2xl">
          <div className="text-xs font-mono uppercase tracking-wider text-signal-cyan mb-2">
            Why Splyra
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink-primary">
            一份 Lua 代码库，兼顾热调试与独立发布
          </h2>
        </div>

        <div className="overflow-x-auto rounded-3xl bg-surface/80 shadow-xl">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-borderSubtle">
                <th className="py-4 px-5 font-semibold text-ink-primary min-w-[150px]">能力维度</th>
                <th className="py-4 px-5 font-semibold text-ink-secondary min-w-[200px]">纯动态调试工具</th>
                <th className="py-4 px-5 font-semibold text-ink-secondary min-w-[200px]">传统 Java Xposed</th>
                <th className="py-4 px-5 font-semibold text-brand min-w-[260px] bg-brand/8">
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
                  <td className="py-4 px-5 text-ink-primary text-xs sm:text-sm leading-relaxed bg-brand/8 font-medium">
                    <span className="inline-flex items-start gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                      {row.splyra}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Airy Bottom CTA */}
        <div
          className="mt-14 p-8 sm:p-10 rounded-3xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
          style={{
            background:
              "linear-gradient(135deg, rgba(223,158,212,0.14) 0%, rgba(140,212,255,0.08) 100%)",
          }}
        >
          <div>
            <h3 className="font-display text-2xl font-bold text-ink-primary">
              5 分钟跑通你的第一个 Hook
            </h3>
            <p className="mt-1.5 text-sm text-ink-secondary">
              从 <code className="font-mono text-brand">splyra doctor</code> 到 <code className="font-mono">onPackageReady</code> 与 <code className="font-mono">eval</code> 热调试。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/docs/quickstart"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brand text-[#140E1A] font-semibold text-sm hover:brightness-110 transition-all"
            >
              立即开始
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/docs/cheatsheet"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-surface/90 text-ink-primary font-semibold text-sm hover:bg-elevated transition-colors"
            >
              一页速查表
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
