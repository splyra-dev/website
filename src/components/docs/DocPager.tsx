import React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { DocNavItem } from "@/lib/docs-nav";

export function DocPager({
  prev,
  next,
}: {
  prev: DocNavItem | null;
  next: DocNavItem | null;
}) {
  if (!prev && !next) return null;

  return (
    <div className="mt-12 pt-8 border-t border-borderSubtle grid grid-cols-1 sm:grid-cols-2 gap-4">
      {prev ? (
        <Link
          href={prev.href}
          className="group p-4 rounded-xl border border-borderSubtle bg-surface hover:border-signal-cyan/40 transition-colors flex flex-col items-start"
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-mono text-ink-muted mb-1">
            <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
            上一篇
          </span>
          <span className="text-sm font-semibold text-ink-primary group-hover:text-signal-cyan transition-colors">
            {prev.title}
          </span>
        </Link>
      ) : (
        <div />
      )}

      {next ? (
        <Link
          href={next.href}
          className="group p-4 rounded-xl border border-borderSubtle bg-surface hover:border-signal-green/40 transition-colors flex flex-col items-end text-right"
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-mono text-ink-muted mb-1">
            下一篇
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </span>
          <span className="text-sm font-semibold text-ink-primary group-hover:text-signal-green transition-colors">
            {next.title}
          </span>
        </Link>
      ) : (
        <div />
      )}
    </div>
  );
}
