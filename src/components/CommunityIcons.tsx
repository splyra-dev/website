"use client";

import React, { useEffect, useRef, useState } from "react";
import { SITE_CONFIG } from "@/lib/site";

export function QQIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M21.395 15.035a39.548 39.548 0 0 0-.803-2.264l-1.079-2.695c.001-.032.014-.562.014-.836C19.526 4.632 17.351 0 12 0S4.474 4.632 4.474 9.241c0 .274.013.804.014.836l-1.08 2.695a39 39 0 0 0-.802 2.264c-1.021 3.283-.69 4.643-.438 4.673.54.065 2.103-2.472 2.103-2.472 0 1.469.756 3.387 2.394 4.771-.612.188-1.363.479-1.845.835-.434.32-.379.646-.301.778.343.578 5.883.369 7.482.189 1.6.18 7.14.389 7.483-.189.078-.132.132-.458-.301-.778-.483-.356-1.233-.646-1.846-.836 1.637-1.384 2.393-3.302 2.393-4.771 0 0 1.563 2.537 2.103 2.472.251-.03.581-1.39-.438-4.673z" />
    </svg>
  );
}

export function TelegramIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
    </svg>
  );
}

export function GitHubIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

type ChannelId = "qq" | "telegram" | "github";

export function CommunityLinks({ popoverAlign = "right" }: { popoverAlign?: "right" | "top-right" }) {
  const [openChannel, setOpenChannel] = useState<ChannelId | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpenChannel(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenChannel(null);
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const { qqGroupNumber, qqGroupUrl, telegramUrl, githubUrl } = SITE_CONFIG.community;

  const channels: {
    id: ChannelId;
    label: string;
    href: string;
    detail: string;
    icon: React.ReactNode;
    hoverColor: string;
  }[] = [
    {
      id: "qq",
      label: "QQ 交流群",
      href: qqGroupUrl,
      detail: qqGroupNumber
        ? `QQ 交流群号：${qqGroupNumber}`
        : "QQ 交流群入口已预留，创建后在 src/lib/site.ts 填入群号或加群链接即可生效。",
      icon: <QQIcon className="w-4 h-4" />,
      hoverColor: "hover:text-signal-cyan hover:bg-signal-cyan/10",
    },
    {
      id: "telegram",
      label: "Telegram 群组",
      href: telegramUrl,
      detail: "Telegram 群组入口已预留，创建后在 src/lib/site.ts 填入 telegramUrl 即可直达。",
      icon: <TelegramIcon className="w-4 h-4" />,
      hoverColor: "hover:text-signal-cyan hover:bg-signal-cyan/10",
    },
    {
      id: "github",
      label: "GitHub 仓库",
      href: githubUrl,
      detail: "GitHub 开源仓库入口已预留，推送代码后在 src/lib/site.ts 填入 githubUrl 即可直达。",
      icon: <GitHubIcon className="w-4 h-4" />,
      hoverColor: "hover:text-brand hover:bg-brand/10",
    },
  ];

  const active = channels.find((c) => c.id === openChannel);

  return (
    <div ref={wrapRef} className="relative flex items-center gap-1">
      {channels.map((ch) =>
        ch.href ? (
          <a
            key={ch.id}
            href={ch.href}
            target="_blank"
            rel="noreferrer"
            aria-label={ch.label}
            title={ch.label}
            className={`p-2 rounded-lg text-ink-secondary transition-colors ${ch.hoverColor}`}
          >
            {ch.icon}
          </a>
        ) : (
          <button
            key={ch.id}
            type="button"
            onClick={() => setOpenChannel((prev) => (prev === ch.id ? null : ch.id))}
            aria-label={ch.label}
            title={`${ch.label}（待公开）`}
            className={`p-2 rounded-lg transition-colors ${
              openChannel === ch.id
                ? "text-brand bg-brand/10"
                : `text-ink-secondary ${ch.hoverColor}`
            }`}
          >
            {ch.icon}
          </button>
        )
      )}

      {active && !active.href && (
        <div
          className={`absolute right-0 w-64 p-3.5 rounded-2xl bg-surface shadow-2xl border border-borderStrong text-xs z-50 ${
            popoverAlign === "top-right" ? "bottom-full mb-2" : "top-full mt-2"
          }`}
        >
          <div className="font-semibold text-ink-primary flex items-center gap-2 mb-1">
            <span className="text-brand">{active.icon}</span>
            <span>{active.label}（预留入口）</span>
          </div>
          <p className="text-ink-secondary leading-relaxed">{active.detail}</p>
        </div>
      )}
    </div>
  );
}
