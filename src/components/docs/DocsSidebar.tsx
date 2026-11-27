"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, ChevronDown, PanelLeft } from "lucide-react";
import { DOCS_NAV } from "@/lib/docs-nav";

export function DocsSidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navContent = (
    <nav className="space-y-6" aria-label="文档目录">
      {DOCS_NAV.map((group) => (
        <div key={group.title}>
          <h3 className="px-2.5 mb-2 text-[11px] font-mono uppercase tracking-wider text-ink-muted">
            {group.title}
          </h3>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`group flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-sm transition-colors ${
                      active
                        ? "bg-signal-green/12 text-signal-green font-semibold border border-signal-green/25"
                        : "text-ink-secondary hover:text-ink-primary hover:bg-elevated border border-transparent"
                    }`}
                  >
                    <span className="truncate">{item.title}</span>
                    {item.badge && (
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 ${
                          active
                            ? "bg-signal-green/20 text-signal-green"
                            : "bg-elevated text-ink-muted group-hover:text-ink-secondary"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <>
      {/* Mobile collapsible sidebar trigger */}
      <div className="lg:hidden mb-4">
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl border border-borderSubtle bg-surface text-sm font-medium text-ink-primary"
        >
          <span className="inline-flex items-center gap-2">
            <PanelLeft className="w-4 h-4 text-signal-green" />
            文档导航目录
          </span>
          <ChevronDown
            className={`w-4 h-4 text-ink-muted transition-transform ${
              mobileOpen ? "rotate-180" : ""
            }`}
          />
        </button>
        {mobileOpen && (
          <div className="mt-2 p-4 rounded-xl border border-borderSubtle bg-surface">
            {navContent}
          </div>
        )}
      </div>

      {/* Desktop sticky sidebar */}
      <aside className="hidden lg:block w-64 shrink-0">
        <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-2">
          <div className="flex items-center gap-2 px-2.5 pb-4 mb-4 border-b border-borderSubtle">
            <BookOpen className="w-4 h-4 text-signal-green" />
            <span className="text-xs font-mono font-semibold text-ink-primary">
              Splyra Docs v1.0
            </span>
          </div>
          {navContent}
        </div>
      </aside>
    </>
  );
}
