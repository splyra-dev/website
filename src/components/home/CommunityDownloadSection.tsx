"use client";

import React, { useState } from "react";
import { Download, Copy, Check, ArrowUpRight } from "lucide-react";
import { QQIcon, TelegramIcon, GitHubIcon } from "@/components/CommunityIcons";
import { SITE_CONFIG } from "@/lib/site";

const UPDATE_CMD = "./splyra update --apply --stub --app";

export function CommunityDownloadSection() {
  const [copiedUpdate, setCopiedUpdate] = useState(false);
  const [copiedQQ, setCopiedQQ] = useState(false);

  const copyUpdate = async () => {
    try {
      await navigator.clipboard.writeText(UPDATE_CMD);
      setCopiedUpdate(true);
      setTimeout(() => setCopiedUpdate(false), 1600);
    } catch {
      // ignore
    }
  };

  const copyQQ = async () => {
    try {
      await navigator.clipboard.writeText(SITE_CONFIG.community.qqGroupNumber);
      setCopiedQQ(true);
      setTimeout(() => setCopiedQQ(false), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20 sm:pb-24">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: M3 Download Card */}
        <div
          className="lg:col-span-7 p-7 sm:p-9 rounded-[28px] flex flex-col justify-between gap-6"
          style={{
            background:
              "linear-gradient(135deg, rgba(242,184,232,0.16) 0%, rgba(185,164,248,0.08) 100%)",
          }}
        >
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-brand mb-2">
              <Download className="w-3.5 h-3.5" />
              GitHub Releases
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink-primary">
              立即获取 Splyra 发布版
            </h2>
            <p className="mt-2.5 text-sm text-ink-secondary leading-relaxed max-w-xl">
              包含手机端 <strong className="text-ink-primary">Splyra APK</strong>（内置 Sora Lua IDE 与应用内打包）、<strong className="text-ink-primary">Stub 壳</strong>、<strong className="text-ink-primary">splyra-windows-x64.exe</strong> 及完整类型存根。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={SITE_CONFIG.community.releasesUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brand text-onBrand font-semibold text-sm hover:brightness-110 transition-all shadow-lg shadow-brand/20"
            >
              <Download className="w-4 h-4" />
              前往 Releases 下载
            </a>

            <button
              type="button"
              onClick={copyUpdate}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-surface hover:bg-elevated text-xs font-mono text-ink-secondary hover:text-ink-primary transition-colors"
              title="复制 CLI 一键升级命令"
            >
              <span>{UPDATE_CMD}</span>
              {copiedUpdate ? (
                <Check className="w-3.5 h-3.5 text-brand shrink-0" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-ink-muted shrink-0" />
              )}
            </button>
          </div>
        </div>

        {/* Right: 3 M3 Community Cards with unified orchid hover */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-3.5">
          <a
            href={SITE_CONFIG.community.githubUrl}
            target="_blank"
            rel="noreferrer"
            className="group p-5 rounded-[24px] bg-surface hover:bg-elevated transition-colors flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-primaryContainer text-onPrimaryContainer flex items-center justify-center shrink-0">
                <GitHubIcon className="w-5 h-5" />
              </div>
              <div>
                <div className="font-semibold text-sm text-ink-primary group-hover:text-brand transition-colors">
                  GitHub 开源仓库
                </div>
                <div className="text-xs font-mono text-ink-muted mt-0.5">
                  splyra-dev/Splyra
                </div>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-ink-muted group-hover:text-brand transition-colors shrink-0" />
          </a>

          <a
            href={SITE_CONFIG.community.telegramUrl}
            target="_blank"
            rel="noreferrer"
            className="group p-5 rounded-[24px] bg-surface hover:bg-elevated transition-colors flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-primaryContainer text-onPrimaryContainer flex items-center justify-center shrink-0">
                <TelegramIcon className="w-5 h-5" />
              </div>
              <div>
                <div className="font-semibold text-sm text-ink-primary group-hover:text-brand transition-colors">
                  Telegram 交流群组
                </div>
                <div className="text-xs font-mono text-ink-muted mt-0.5">
                  t.me/splyra
                </div>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-ink-muted group-hover:text-brand transition-colors shrink-0" />
          </a>

          <button
            type="button"
            onClick={copyQQ}
            className="group w-full text-left p-5 rounded-[24px] bg-surface hover:bg-elevated transition-colors flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-primaryContainer text-onPrimaryContainer flex items-center justify-center shrink-0">
                <QQIcon className="w-5 h-5" />
              </div>
              <div>
                <div className="font-semibold text-sm text-ink-primary group-hover:text-brand transition-colors">
                  QQ 交流群
                </div>
                <div className="text-xs font-mono text-ink-muted mt-0.5 tabular-nums">
                  {SITE_CONFIG.community.qqGroupNumber}
                </div>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-mono text-ink-muted group-hover:text-brand transition-colors shrink-0">
              {copiedQQ ? (
                <>
                  <Check className="w-3.5 h-3.5 text-brand" />
                  <span className="text-brand">已复制</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>复制群号</span>
                </>
              )}
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
