"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, Sun, Moon, Menu, X, Download } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { CommunityLinks } from "./CommunityIcons";
import { useAppTheme } from "./ThemeProvider";
import { SITE_CONFIG } from "@/lib/site";

const NAV_LINKS = [
  { label: "快速上手", href: "/docs/quickstart" },
  { label: "文档", href: "/docs" },
  { label: "插件", href: "/docs/plugins" },
  { label: "速查", href: "/docs/cheatsheet" },
];

export function Navbar() {
  const pathname = usePathname();
  const { theme, toggleTheme, setSearchOpen } = useAppTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-borderSubtle bg-canvas/85 backdrop-blur-xl">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Left: Real Logo + Clean Nav */}
        <div className="flex items-center gap-7">
          <Link href="/" className="flex items-center gap-2.5 group focus:outline-none">
            <BrandLogo className="w-8 h-8 transition-transform group-hover:scale-105" />
            <span className="font-display font-bold text-lg tracking-tight text-ink-primary">
              {SITE_CONFIG.name}
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map((item) => {
              const isActive =
                item.href === "/docs"
                  ? pathname === "/docs" ||
                    pathname?.startsWith("/docs/api") ||
                    pathname?.startsWith("/docs/tutorials") ||
                    pathname === "/docs/cli"
                  : pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-primaryContainer text-onPrimaryContainer font-semibold"
                      : "text-ink-secondary hover:text-ink-primary hover:bg-surface"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            <a
              href={SITE_CONFIG.community.releasesUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-medium text-ink-secondary hover:text-brand hover:bg-brand/12 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              下载
            </a>
          </nav>
        </div>

        {/* Right: Search, Theme, QQ/TG/GitHub */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface hover:bg-elevated text-ink-secondary hover:text-ink-primary transition-colors text-xs"
            aria-label="搜索文档"
          >
            <Search className="w-3.5 h-3.5 text-brand" />
            <span className="hidden sm:inline">搜索</span>
            <kbd className="hidden md:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono rounded-full bg-elevated text-ink-muted">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-full text-ink-secondary hover:text-brand hover:bg-brand/12 transition-colors"
            aria-label={theme === "dark" ? "切换到亮色模式" : "切换到暗色模式"}
            title={theme === "dark" ? "切换到亮色模式" : "切换到暗色模式"}
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>

          <div className="hidden sm:block pl-1.5 ml-0.5 border-l border-borderSubtle">
            <CommunityLinks popoverAlign="right" />
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2 rounded-full text-ink-primary hover:bg-surface"
            aria-label="展开导航菜单"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-borderSubtle bg-surface px-4 py-3 space-y-2">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2 rounded-full text-sm font-medium text-ink-secondary hover:bg-elevated hover:text-ink-primary"
              >
                {item.label}
              </Link>
            ))}
            <a
              href={SITE_CONFIG.community.releasesUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-sm font-medium text-brand hover:bg-brand/12"
            >
              <Download className="w-4 h-4" />
              下载发布版
            </a>
          </div>
          <div className="pt-2 border-t border-borderSubtle flex items-center justify-between">
            <span className="text-xs text-ink-muted">社区与仓库</span>
            <CommunityLinks popoverAlign="right" />
          </div>
        </div>
      )}
    </header>
  );
}
