"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Copy, Check, Terminal } from "lucide-react";
import { HeroPlayground } from "./HeroPlayground";

const INIT_CMD = "./splyra init my-mod --template ui -p com.demo.app";

export function HeroSection() {
  const [copiedCmd, setCopiedCmd] = useState(false);

  const copyInit = async () => {
    try {
      await navigator.clipboard.writeText(INIT_CMD);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <section className="relative overflow-hidden border-b border-borderSubtle cyber-grid">
      {/* Ambient oscilloscope radial glow */}
      <div
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[820px] h-[420px] rounded-full opacity-25 blur-3xl"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(63,185,80,0.35), rgba(56,189,248,0.18) 55%, transparent 75%)",
        }}
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-12 sm:pt-16 pb-16 sm:pb-20">
        {/* Badge + Headline */}
        <div className="max-w-4xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-signal-green/35 bg-signal-green/10 text-signal-green text-xs font-mono mb-5">
            <span className="w-2 h-2 rounded-full bg-signal-green animate-pulse" />
            <span>Zig + LuaJIT + LibXposed API 102 · Open Source</span>
          </div>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-ink-primary leading-[1.12]">
            二进制插桩 × 实时热注入
            <span className="block mt-2 bg-gradient-to-r from-signal-green via-signal-cyan to-signal-amber bg-clip-text text-transparent">
              一份 Lua 代码，从 REPL 直达独立模块 APK
            </span>
          </h1>

          <p className="mt-5 text-base sm:text-lg text-ink-secondary max-w-2xl leading-relaxed">
            Splyra 是面向 Android 逆向调试与 Xposed 模块开发的混合引擎：以纯 Zig 驱动 ARM64/x86_64 Native Hook、IL2CPP 与 Syscall，以 LuaJIT 提供交互式{" "}
            <code className="font-mono text-signal-cyan">eval / repl</code> 热调试，并支持通过{" "}
            <code className="font-mono text-signal-green">splyra build</code> 无需 Gradle 秒级封装为独立可安装模块 APK。
          </p>

          {/* Dual CTAs + Copyable CLI Command */}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href="/docs/quickstart"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-signal-green text-slate-950 font-semibold text-sm hover:brightness-110 transition-all shadow-lg shadow-signal-green/15"
            >
              5 分钟快速上手
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              href="/docs/api"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-borderStrong bg-surface text-ink-primary font-semibold text-sm hover:border-signal-cyan/50 hover:text-signal-cyan transition-colors"
            >
              <BookOpen className="w-4 h-4" />
              查看完整 API
            </Link>

            <button
              type="button"
              onClick={copyInit}
              className="inline-flex items-center gap-2.5 px-4 py-3 rounded-xl border border-borderSubtle bg-surface/90 hover:border-borderStrong text-xs font-mono text-ink-secondary hover:text-ink-primary transition-colors"
              title="复制初始化命令"
            >
              <Terminal className="w-3.5 h-3.5 text-signal-green shrink-0" />
              <span className="truncate max-w-[230px] sm:max-w-none">{INIT_CMD}</span>
              {copiedCmd ? (
                <Check className="w-3.5 h-3.5 text-signal-green shrink-0" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-ink-muted shrink-0" />
              )}
            </button>
          </div>
        </div>

        {/* Interactive Component ①: CLI & Hook Playground */}
        <div className="mt-10 sm:mt-12">
          <HeroPlayground />
        </div>
      </div>
    </section>
  );
}
