import React from "react";
import Link from "next/link";
import { BrandLogo } from "./BrandLogo";
import { CommunityLinks } from "./CommunityIcons";
import { SITE_CONFIG } from "@/lib/site";

export function Footer() {
  return (
    <footer className="border-t border-borderSubtle bg-canvas">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo className="w-6 h-6" />
            <span className="font-display font-semibold text-sm text-ink-primary">
              {SITE_CONFIG.name}
            </span>
            <span className="text-xs font-mono text-ink-muted">
              {SITE_CONFIG.engineStack}
            </span>
          </div>

          <nav className="flex flex-wrap items-center justify-center gap-5 text-xs text-ink-secondary">
            <Link href="/docs/quickstart" className="hover:text-brand transition-colors">
              快速上手
            </Link>
            <Link href="/docs/cli" className="hover:text-brand transition-colors">
              CLI 参考
            </Link>
            <Link href="/docs/api" className="hover:text-brand transition-colors">
              API 手册
            </Link>
            <Link href="/docs/plugins" className="hover:text-brand transition-colors">
              插件生态
            </Link>
            <a
              href={SITE_CONFIG.community.releasesUrl}
              target="_blank"
              rel="noreferrer"
              className="hover:text-brand transition-colors"
            >
              Releases 下载
            </a>
          </nav>

          <CommunityLinks popoverAlign="top-right" />
        </div>

        <div className="mt-6 pt-4 border-t border-borderSubtle text-center sm:text-left text-[11px] font-mono text-ink-muted">
          {SITE_CONFIG.license} · 独立打包模块享脚本豁免 · 仅用于合法安全研究与模块化开发
        </div>
      </div>
    </footer>
  );
}
