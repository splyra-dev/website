import React from "react";
import { Zap, PackageCheck, Layers } from "lucide-react";

const CARDS = [
  {
    icon: Zap,
    title: "毫秒热调试，不重启 App",
    desc: "通过抽象域 Unix 套接字 @splyra_ipc_* 执行 eval / repl（彻底不占 27042 端口），内置 2 亿指令看门狗；支持 scripts pause 一键软暂停自启。",
  },
  {
    icon: PackageCheck,
    title: "电脑与手机，都能一键出 APK",
    desc: "免 Gradle，使用 CLI splyra build 或直接在手机 App 内重打包并完成 apksig 签名（~2.84 MB 起），自动裁剪 DexKit 并完成 16KB 页对齐。",
  },
  {
    icon: Layers,
    title: "全栈能力开箱即用",
    desc: "Native / Java / IL2CPP / DexKit 2.3.0 与零权限悬浮球/设置页一体化集成，提供 Windows 免 Python 可执行版与 splyra update 一键更新。",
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
