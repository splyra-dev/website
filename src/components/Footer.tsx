import React from "react";
import Link from "next/link";
import { BrandLogo } from "./BrandLogo";
import { SITE_CONFIG } from "@/lib/site";

export function Footer() {
  return (
    <footer className="border-t border-borderSubtle bg-surface/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <BrandLogo className="w-7 h-7" />
              <span className="font-display font-bold text-base text-ink-primary">
                {SITE_CONFIG.name}
              </span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full border border-borderSubtle text-ink-muted">
                {SITE_CONFIG.engineStack}
              </span>
            </div>
            <p className="text-sm text-ink-secondary max-w-md leading-relaxed">
              面向 Android 逆向工程与模块开发的新一代混合动态插桩框架：一份 Lua 脚本，兼顾秒级热注入调试与无需 Gradle 的独立 Xposed 模块打包。
            </p>
            <p className="text-xs font-mono text-ink-muted">
              License: {SITE_CONFIG.license} · 仅用于合法安全研究与开源模块化开发
            </p>
          </div>

          <div>
            <h3 className="text-xs font-mono uppercase tracking-wider text-ink-muted mb-3">
              入门与指南
            </h3>
            <ul className="space-y-2 text-sm text-ink-secondary">
              <li>
                <Link href="/docs/quickstart" className="hover:text-signal-green transition-colors">
                  5 分钟快速上手
                </Link>
              </li>
              <li>
                <Link href="/docs/tutorials/project-and-bundle" className="hover:text-signal-green transition-colors">
                  多文件工程与 Bundle
                </Link>
              </li>
              <li>
                <Link href="/docs/tutorials/ui-and-settings" className="hover:text-signal-green transition-colors">
                  悬浮球与独立设置页
                </Link>
              </li>
              <li>
                <Link href="/docs/tutorials/build-apk" className="hover:text-signal-green transition-colors">
                  一键打包独立 APK
                </Link>
              </li>
              <li>
                <Link href="/docs/tutorials/troubleshooting" className="hover:text-signal-green transition-colors">
                  常见问题与排错
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-mono uppercase tracking-wider text-ink-muted mb-3">
              文档与发布
            </h3>
            <ul className="space-y-2 text-sm text-ink-secondary">
              <li>
                <Link href="/docs/cli" className="hover:text-signal-cyan transition-colors">
                  splyra CLI 参考
                </Link>
              </li>
              <li>
                <Link href="/docs/api" className="hover:text-signal-cyan transition-colors">
                  完整 API 参考手册
                </Link>
              </li>
              <li>
                <Link href="/docs/cheatsheet" className="hover:text-signal-cyan transition-colors">
                  一页 API 速查表
                </Link>
              </li>
              <li>
                <Link href="/docs/api/dex" className="hover:text-signal-cyan transition-colors">
                  DexKit 2.3.0 & Smali
                </Link>
              </li>
              <li>
                {SITE_CONFIG.releasesUrl ? (
                  <a
                    href={SITE_CONFIG.releasesUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-signal-green transition-colors"
                  >
                    GitHub Releases 下载
                  </a>
                ) : (
                  <Link href="/docs/tutorials/build-apk" className="hover:text-signal-amber transition-colors">
                    Stub 壳与本地发布流程
                  </Link>
                )}
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-borderSubtle flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-ink-muted font-mono">
          <span>Splyra Framework · Built for Zig, LuaJIT & LibXposed API 102</span>
          <span>Zero-config Vercel Ready · Next.js App Router</span>
        </div>
      </div>
    </footer>
  );
}
