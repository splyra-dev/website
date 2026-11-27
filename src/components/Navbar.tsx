"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, Sun, Moon, Menu, X, Terminal, BookOpen, Zap, GitBranch } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { useAppTheme } from "./ThemeProvider";
import { SITE_CONFIG } from "@/lib/site";

const NAV_LINKS = [
  { label: "快速开始", href: "/docs/quickstart", icon: Zap },
  { label: "文档中心", href: "/docs", icon: BookOpen },
  { label: "CLI 参考", href: "/docs/cli", icon: Terminal },
  { label: "API 手册", href: "/docs/api", icon: BookOpen },
  { label: "一页速查", href: "/docs/cheatsheet", icon: Terminal },
];

export function Navbar() {
  const pathname = usePathname();
  const { theme, toggleTheme, setSearchOpen } = useAppTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [repoHintOpen, setRepoHintOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-borderSubtle bg-canvas/85 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Left: Brand + Nav */}
        <div className="flex items-center gap-7">
          <Link
            href="/"
            className="flex items-center gap-2.5 group focus:outline-none"
          >
            <BrandLogo className="w-8 h-8 transition-transform group-hover:scale-105" />
            <div className="flex items-baseline gap-2">
              <span className="font-display font-bold text-lg tracking-tight text-ink-primary">
                {SITE_CONFIG.name}
              </span>
              <span className="hidden sm:inline-block text-[10px] font-mono px-1.5 py-0.5 rounded bg-signal-green/10 text-signal-green border border-signal-green/25">
                API 102
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((item) => {
              const isActive =
                item.href === "/docs"
                  ? pathname === "/docs"
                  : pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? "text-signal-green bg-signal-green/10"
                      : "text-ink-secondary hover:text-ink-primary hover:bg-elevated"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right: Search, Theme, GitHub status, Mobile menu */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg border border-borderSubtle bg-surface hover:border-borderStrong text-ink-secondary hover:text-ink-primary transition-colors text-xs"
            aria-label="搜索文档"
          >
            <Search className="w-3.5 h-3.5 text-signal-cyan" />
            <span className="hidden sm:inline">搜索 API / 教程...</span>
            <kbd className="hidden md:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono rounded bg-elevated border border-borderSubtle text-ink-muted">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-lg border border-borderSubtle bg-surface hover:border-borderStrong text-ink-secondary hover:text-ink-primary transition-colors"
            aria-label={theme === "dark" ? "切换到亮色模式" : "切换到暗色模式"}
            title={theme === "dark" ? "切换到亮色模式" : "切换到暗色模式"}
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4 text-signal-amber" />
            ) : (
              <Moon className="w-4 h-4 text-signal-cyan" />
            )}
          </button>

          {/* GitHub button: graceful local-preview popover until githubUrl is configured */}
          <div className="relative hidden sm:block">
            {SITE_CONFIG.githubUrl ? (
              <a
                href={SITE_CONFIG.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-borderSubtle bg-surface hover:border-signal-green/40 text-xs font-mono text-ink-primary transition-colors"
              >
                <GitBranch className="w-3.5 h-3.5 text-signal-green" />
                GitHub
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setRepoHintOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-borderSubtle bg-surface hover:border-signal-amber/40 text-xs font-mono text-ink-secondary hover:text-ink-primary transition-colors"
              >
                <GitBranch className="w-3.5 h-3.5 text-signal-amber" />
                <span>仓库待绑定</span>
              </button>
            )}
            {repoHintOpen && !SITE_CONFIG.githubUrl && (
              <div className="absolute right-0 mt-2 w-72 p-3.5 rounded-xl border border-borderStrong bg-surface shadow-xl text-xs z-50">
                <div className="font-semibold text-ink-primary mb-1">
                  本地预览模式（GitHub 尚未创建）
                </div>
                <p className="text-ink-secondary leading-relaxed">
                  当前网站已完整就绪并支持本地提交与 Vercel 部署。创建仓库后在{" "}
                  <code className="font-mono text-signal-cyan">src/lib/site.ts</code>{" "}
                  填入 <code className="font-mono">githubUrl</code> 即可激活直达入口。
                </p>
                <div className="mt-2.5 flex justify-end">
                  <Link
                    href="/docs/tutorials/build-apk"
                    onClick={() => setRepoHintOpen(false)}
                    className="text-signal-green hover:underline font-mono"
                  >
                    查看独立打包指南 →
                  </Link>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-2 rounded-lg border border-borderSubtle bg-surface text-ink-primary"
            aria-label="展开导航菜单"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-borderSubtle bg-surface px-4 py-3 space-y-1">
          {NAV_LINKS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/docs"
                ? pathname === "/docs"
                : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium ${
                  isActive
                    ? "bg-signal-green/10 text-signal-green"
                    : "text-ink-secondary hover:bg-elevated hover:text-ink-primary"
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
}
