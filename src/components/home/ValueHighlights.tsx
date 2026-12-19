import React from "react";
import { Zap, PackageCheck, Layers } from "lucide-react";

const CARDS = [
  {
    icon: Zap,
    title: "保存即热重载，不重启 App",
    desc: "splyra watch 监听文件改动自动执行 Soft Reset 清理旧 Hook 后重跑，配合抽象域 IPC eval / repl 与 2 亿指令看门狗，随时调试与软暂停。",
  },
  {
    icon: PackageCheck,
    title: "电脑与手机，都能一键出 APK",
    desc: "免 Gradle，使用 CLI splyra build 或直接在手机 App 内重打包并完成 apksig 签名（~2.84 MB 起），自动裁剪 DexKit 并完成 16KB 页对齐。",
  },
  {
    icon: Layers,
    title: "全栈逆向工具链开箱即用",
    desc: "集成 Native（Dart AOT / spoofProps / watchWrite）、Java、IL2CPP、DexKit、Syscall（免 Root seccomp-bpf）、Host Sandbox 原生插件（Emu）与 Kernel（Pure-KPM 无注入代理 / 硬件断点）。",
  },
];

export function ValueHighlights() {
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 sm:pb-20">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="p-7 rounded-[28px] bg-surface hover:bg-elevated/80 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="w-11 h-11 rounded-2xl bg-primaryContainer text-onPrimaryContainer flex items-center justify-center mb-5">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="font-display text-lg font-bold text-ink-primary">
                  {card.title}
                </h2>
                <p className="mt-2.5 text-sm text-ink-secondary leading-relaxed">
                  {card.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
