"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Copy, Check, Terminal } from "lucide-react";
import { HeroPlayground } from "./HeroPlayground";
import { SITE_CONFIG } from "@/lib/site";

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
    <section className="relative overflow-hidden">
      {/* Soft Orchid & Moonlight Ambient Glow */}
      <div
        className="pointer-events-none absolute -top-36 left-1/2 -translate-x-1/2 w-[780px] h-[380px] rounded-full opacity-35 blur-3xl"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(223,158,212,0.34), rgba(140,212,255,0.16) 55%, transparent 78%)",
        }}
      />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-14 sm:pt-20 pb-16 sm:pb-20">
        {/* Centered, Airy Hero Header */}
        <div className="max-w-3xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-brand/12 text-brand text-xs font-mono mb-6">
            <span>splyra v{SITE_CONFIG.version}</span>
            <span className="opacity-40">·</span>
            <span>Zig + LuaJIT + LibXposed API 102</span>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-ink-primary leading-[1.16]">
            Android 动态插桩引擎，
            <span className="block mt-1.5 bg-gradient-to-r from-brand via-[#C86BB8] to-[#7C6CE6] dark:via-[#EAB8E3] dark:to-[#B9A4F8] bg-clip-text text-transparent">
              热调试与独立模块合二为一
            </span>
          </h1>

          <p className="mt-5 text-base sm:text-lg text-ink-secondary leading-relaxed">
            集 Native / Java / IL2CPP / DexKit 于一体的新一代 Android 动态插桩框架。
            开发期用 <code className="font-mono text-signal-cyan">eval / repl</code> 实时调试，
            发布时无需 Gradle 一条 <code className="font-mono text-brand">splyra build</code> 封装独立 APK。
          </p>

          {/* Clean CTAs */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/docs/quickstart"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brand text-[#140E1A] font-semibold text-sm hover:brightness-110 transition-all shadow-lg shadow-brand/20"
            >
              5 分钟上手
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              href="/docs/api"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-surface/90 border border-borderSubtle text-ink-primary font-semibold text-sm hover:bg-elevated transition-colors"
            >
              <BookOpen className="w-4 h-4 text-signal-cyan" />
              API 文档
            </Link>
          </div>

          {/* Minimal copyable init command */}
          <div className="mt-5 flex justify-center">
            <button
              type="button"
              onClick={copyInit}
              className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-surface/65 hover:bg-surface border border-borderSubtle text-xs font-mono text-ink-secondary hover:text-ink-primary transition-colors"
              title="复制初始化命令"
            >
              <Terminal className="w-3.5 h-3.5 text-brand shrink-0" />
              <span className="truncate max-w-[230px] sm:max-w-none">{INIT_CMD}</span>
              {copiedCmd ? (
                <Check className="w-3.5 h-3.5 text-brand shrink-0" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-ink-muted shrink-0" />
              )}
            </button>
          </div>
        </div>

        {/* Interactive Component ①: CLI & Hook Playground */}
        <div className="mt-12 sm:mt-14">
          <HeroPlayground />
        </div>
      </div>
    </section>
  );
}
