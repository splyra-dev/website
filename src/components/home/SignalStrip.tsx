import React from "react";

const HIGHLIGHTS = [
  {
    value: "Zig + LuaJIT",
    label: "纯原生插桩引擎",
    accent: "text-brand",
  },
  {
    value: "API 102",
    label: "免 Java.perform 直接 Hook",
    accent: "text-signal-cyan",
  },
  {
    value: "~2.84 MB",
    label: "免 Gradle 独立模块出包",
    accent: "text-[#7C6CE6] dark:text-[#C4B5FD]",
  },
  {
    value: "0 权限 UI",
    label: "悬浮窗 + 跨进程设置页",
    accent: "text-signal-amber",
  },
];

export function SignalStrip() {
  return (
    <section className="border-y border-borderSubtle bg-surface/40">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x lg:divide-borderSubtle">
          {HIGHLIGHTS.map((item) => (
            <div key={item.value} className="lg:px-6 first:lg:pl-0 last:lg:pr-0 text-center lg:text-left">
              <div className={`font-display text-2xl sm:text-3xl font-bold tabular-nums ${item.accent}`}>
                {item.value}
              </div>
              <div className="mt-1 text-xs sm:text-sm text-ink-secondary">{item.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
