import React from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Download } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { SITE_CONFIG } from "@/lib/site";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden">
      {/* Soft M3 Orchid Ambient Glow */}
      <div
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[760px] h-[380px] rounded-full opacity-35 blur-3xl"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(242,184,232,0.34), rgba(185,164,248,0.16) 55%, transparent 78%)",
        }}
      />

      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 pt-16 sm:pt-24 pb-14 sm:pb-20 text-center">
        {/* Official Logo + Tonal Version Chip */}
        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-surface text-ink-secondary text-xs font-mono mb-7">
          <BrandLogo className="w-5 h-5" />
          <span>App v{SITE_CONFIG.appVersion}</span>
          <span className="opacity-35">·</span>
          <span>CLI v{SITE_CONFIG.version}</span>
          <span className="opacity-35">·</span>
          <span className="text-brand font-semibold">开源发布</span>
        </div>

        <h1 className="font-display text-3xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight text-ink-primary leading-[1.18]">
          Android 动态插桩引擎，
          <span className="block mt-1.5 bg-gradient-to-r from-brand via-[#C86BB8] to-[#7C6CE6] dark:via-[#EAB8E3] dark:to-[#B9A4F8] bg-clip-text text-transparent">
            热调试与独立模块合二为一
          </span>
        </h1>

        <p className="mt-6 text-base sm:text-lg text-ink-secondary max-w-2xl mx-auto leading-relaxed">
          基于 Zig + LuaJIT + LibXposed API 102。开发期用交互式{" "}
          <code className="font-mono text-brand">eval / repl</code> 实时调试，
          发布时在电脑或手机端秒级封装为免 Gradle 独立 Xposed 模块 APK。
        </p>

        {/* M3 Pill CTAs */}
        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <a
            href={SITE_CONFIG.community.releasesUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brand text-onBrand font-semibold text-sm hover:brightness-110 transition-all shadow-lg shadow-brand/20"
          >
            <Download className="w-4 h-4" />
            下载发布版
          </a>

          <Link
            href="/docs/quickstart"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primaryContainer text-onPrimaryContainer font-semibold text-sm hover:brightness-110 transition-all"
          >
            5 分钟快速上手
            <ArrowRight className="w-4 h-4" />
          </Link>

          <Link
            href="/docs"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-surface text-ink-primary font-semibold text-sm hover:bg-elevated transition-colors"
          >
            <BookOpen className="w-4 h-4 text-brand" />
            浏览文档
          </Link>
        </div>

        {/* Clean 1-line platform capabilities ribbon */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-mono text-ink-muted">
          <span>Android 8.0–16 (API 26–37)</span>
          <span className="opacity-30">•</span>
          <span>16KB 页对齐</span>
          <span className="opacity-30">•</span>
          <span>Windows / Linux / macOS</span>
          <span className="opacity-30">•</span>
          <span>独立模块免 GPL 传染</span>
        </div>
      </div>
    </section>
  );
}
