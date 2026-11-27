"use client";

import React, { useEffect, useState } from "react";
import { List } from "lucide-react";
import type { TocHeading } from "@/lib/docs";

export function TableOfContents({ headings }: { headings: TocHeading[] }) {
  const [activeId, setActiveId] = useState<string>("");

  useEffect(() => {
    if (headings.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
            break;
          }
        }
      },
      { rootMargin: "-90px 0px -68% 0px", threshold: 0.1 }
    );

    const els = headings
      .map((h) => document.getElementById(h.id))
      .filter((el): el is HTMLElement => el !== null);

    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [headings]);

  if (headings.length === 0) return null;

  return (
    <aside className="hidden xl:block w-56 shrink-0">
      <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pl-4 border-l border-borderSubtle">
        <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-ink-muted mb-3">
          <List className="w-3.5 h-3.5 text-signal-cyan" />
          本页目录
        </div>
        <ul className="space-y-1.5 text-xs">
          {headings.map((h) => {
            const isActive = activeId === h.id;
            return (
              <li key={h.id} className={h.level === 3 ? "pl-3" : ""}>
                <a
                  href={`#${h.id}`}
                  className={`block py-0.5 leading-snug transition-colors ${
                    isActive
                      ? "text-signal-green font-medium"
                      : "text-ink-muted hover:text-ink-primary"
                  }`}
                >
                  {h.text}
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </aside>
  );
}
