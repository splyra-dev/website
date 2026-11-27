import React from "react";
import { Cpu, Layers, AppWindow, HardDrive, PackageCheck, Braces } from "lucide-react";

const METRICS = [
  {
    icon: Cpu,
    title: "Zig + LuaJIT 引擎",
    value: "ARM64 / x64",
    desc: "纯 Zig 原生插桩 + LuaJIT 2.1，无 Dalvik 冗余代理",
    tone: "text-signal-green",
  },
  {
    icon: Layers,
    title: "LibXposed API 102",
    value: "API 101 / 102",
    desc: "生命周期彻底拆分，onPackageReady 直接 Java.use",
    tone: "text-signal-cyan",
  },
  {
    icon: AppWindow,
    title: "零权限原生 UI",
    value: "0 Permission",
    desc: "宿主 DecorView 三态悬浮球 + 独立 Ui.Page 设置页",
    tone: "text-signal-amber",
  },
  {
    icon: HardDrive,
    title: "16KB 页对齐",
    value: "Android 15+",
    desc: "splyra build 自动按需裁剪 DexKit 并完成 16KB 对齐",
    tone: "text-signal-green",
  },
  {
    icon: PackageCheck,
    title: "免 Gradle 秒级出包",
    value: "Stub + .sly",
    desc: "ZIP_STORED 动静分离，多模块 .XposedService 零冲突",
    tone: "text-signal-cyan",
  },
  {
    icon: Braces,
    title: "AI 友好 JSON & 保护",
    value: "200M Watchdog",
    desc: "eval --json 单行输出，内置 2 亿指令死循环看门狗",
    tone: "text-signal-amber",
  },
];

export function SignalStrip() {
  return (
    <section className="border-b border-borderSubtle bg-surface/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {METRICS.map((m) => {
            const Icon = m.icon;
            return (
              <div
                key={m.title}
                className="p-4 rounded-xl border border-borderSubtle bg-surface hover:border-borderStrong transition-colors"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <Icon className={`w-4 h-4 ${m.tone}`} />
                  <span className="text-[11px] font-mono font-semibold text-ink-muted tabular-nums">
                    {m.value}
                  </span>
                </div>
                <div className="text-sm font-bold text-ink-primary">{m.title}</div>
                <p className="mt-1 text-xs text-ink-secondary leading-relaxed">{m.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
