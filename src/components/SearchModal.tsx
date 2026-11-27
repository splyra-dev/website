"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X, FileText, ArrowRight, CornerDownLeft } from "lucide-react";
import { useAppTheme } from "./ThemeProvider";

interface SearchRecord {
  id: string;
  url: string;
  pageTitle: string;
  heading: string;
  category: string;
  snippet: string;
  content: string;
}

const SUGGESTED_QUERIES = [
  "Dex.cached",
  "do_freezer_trap",
  "onPackageReady",
  "Native.attach",
  "Ui.Page",
  "splyra build",
];

export function SearchModal() {
  const { searchOpen, setSearchOpen } = useAppTheme();
  const [query, setQuery] = useState("");
  const [records, setRecords] = useState<SearchRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!searchOpen) return;
    setActiveIndex(0);
    setTimeout(() => inputRef.current?.focus(), 30);

    if (records.length === 0 && !loading) {
      setLoading(true);
      fetch("/search-index.json")
        .then((res) => res.json())
        .then((data: SearchRecord[]) => {
          setRecords(data);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [searchOpen, records.length, loading]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return records.slice(0, 8);

    const tokens = q.split(/\s+/).filter(Boolean);
    const scored: { rec: SearchRecord; score: number }[] = [];

    for (const rec of records) {
      const titleLower = rec.pageTitle.toLowerCase();
      const headingLower = rec.heading.toLowerCase();
      const contentLower = rec.content.toLowerCase();

      let matchesAll = true;
      let score = 0;

      for (const tok of tokens) {
        const inTitle = titleLower.includes(tok);
        const inHeading = headingLower.includes(tok);
        const inContent = contentLower.includes(tok);
        if (!inTitle && !inHeading && !inContent) {
          matchesAll = false;
          break;
        }
        if (inTitle) score += 12;
        if (inHeading) score += 8;
        if (inContent) score += 2;
      }

      if (matchesAll) {
        scored.push({ rec, score });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 14).map((s) => s.rec);
  }, [query, records]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const navigateTo = (url: string) => {
    setSearchOpen(false);
    router.push(url);
  };

  if (!searchOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 backdrop-blur-sm px-4 pt-[10vh]"
      role="dialog"
      aria-modal="true"
      aria-label="搜索文档与 API"
      onClick={() => setSearchOpen(false)}
    >
      <div
        className="w-full max-w-2xl rounded-xl border border-borderStrong bg-surface shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Header */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-borderSubtle">
          <Search className="w-4 h-4 text-signal-green shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setSearchOpen(false);
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIndex((i) => Math.min(i + 1, Math.max(0, results.length - 1)));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIndex((i) => Math.max(i - 1, 0));
              } else if (e.key === "Enter" && results[activeIndex]) {
                e.preventDefault();
                navigateTo(results[activeIndex].url);
              }
            }}
            placeholder="搜索 API、CLI 命令、错误码或关键字（如 Dex.cached、do_freezer_trap）..."
            className="w-full bg-transparent text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none font-sans"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="p-1 rounded hover:bg-elevated text-ink-muted hover:text-ink-primary"
              aria-label="清空搜索"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            className="text-[11px] font-mono px-1.5 py-0.5 rounded border border-borderSubtle text-ink-muted hover:text-ink-primary"
          >
            ESC
          </button>
        </div>

        {/* Quick suggestions */}
        {!query.trim() && (
          <div className="px-4 py-2.5 border-b border-borderSubtle bg-elevated/40 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-mono text-ink-muted mr-1">快捷检索:</span>
            {SUGGESTED_QUERIES.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setQuery(tag)}
                className="text-xs font-mono px-2 py-0.5 rounded border border-borderSubtle bg-surface text-ink-secondary hover:text-signal-cyan hover:border-signal-cyan/40 transition-colors"
              >
                {tag}
              </button>
            ))}
          </div>
        )}

        {/* Results */}
        <div className="max-h-[56vh] overflow-y-auto p-2 space-y-1">
          {loading ? (
            <div className="py-10 text-center text-sm font-mono text-ink-muted">
              正在加载本地全文索引...
            </div>
          ) : results.length === 0 ? (
            <div className="py-10 text-center text-sm text-ink-muted">
              未找到与 <span className="font-mono text-ink-primary">&ldquo;{query}&rdquo;</span> 匹配的文档条目
            </div>
          ) : (
            results.map((rec, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={rec.id + idx}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => navigateTo(rec.url)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-lg transition-colors flex items-start justify-between gap-3 ${
                    active
                      ? "bg-signal-green/10 border border-signal-green/35"
                      : "border border-transparent hover:bg-elevated"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <FileText className="w-3.5 h-3.5 text-signal-cyan shrink-0" />
                      <span className="text-sm font-semibold text-ink-primary truncate">
                        {rec.heading}
                      </span>
                      <span className="text-[11px] font-mono px-1.5 py-0.2 rounded bg-elevated text-ink-muted border border-borderSubtle">
                        {rec.pageTitle}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-ink-secondary line-clamp-2 leading-relaxed">
                      {rec.snippet}
                    </p>
                  </div>
                  <ArrowRight
                    className={`w-4 h-4 shrink-0 mt-1 transition-opacity ${
                      active ? "opacity-100 text-signal-green" : "opacity-0"
                    }`}
                  />
                </button>
              );
            })
          )}
        </div>

        {/* Footer hints */}
        <div className="px-4 py-2 border-t border-borderSubtle bg-elevated/50 flex items-center justify-between text-[11px] font-mono text-ink-muted">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <CornerDownLeft className="w-3 h-3" /> 打开
            </span>
            <span>↑↓ 选择</span>
          </div>
          <span className="tabular-nums">{records.length} 条索引就绪 · 纯本地离线检索</span>
        </div>
      </div>
    </div>
  );
}
