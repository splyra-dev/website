"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  FolderCode,
  FileArchive,
  Wrench,
  PackageCheck,
  Copy,
  Check,
  ArrowRight,
  Sparkles,
} from "lucide-react";

const PIPELINE_STEPS = [
  {
    icon: FolderCode,
    title: "Lua 工程目录",
    sub: "src/main.lua + page.lua + dex/ + libs/",
    tone: "text-signal-cyan border-signal-cyan/35 bg-signal-cyan/10",
  },
  {
    icon: FileArchive,
    title: "ZIP_STORED .sly",
    sub: "动静分离 code.sly + res.sly (mmap)",
    tone: "text-signal-green border-signal-green/35 bg-signal-green/10",
  },
  {
    icon: Wrench,
    title: "splyra build",
    sub: "AXML/ARSC 改写 + DexKit 裁剪 + 16KB 对齐",
    tone: "text-signal-amber border-signal-amber/35 bg-signal-amber/10",
  },
  {
    icon: PackageCheck,
    title: "独立 Xposed APK",
    sub: "多模块 .XposedService 零冲突安装",
    tone: "text-signal-green border-signal-green/35 bg-signal-green/10",
  },
];

export function BuildPipelineSection() {
  const [enablePage, setEnablePage] = useState(true);
  const [enableLauncher, setEnableLauncher] = useState(false);
  const [useDex, setUseDex] = useState(false);
  const [debugSign, setDebugSign] = useState(true);
  const [autoInstall, setAutoInstall] = useState(true);
  const [moduleId, setModuleId] = useState("com.author.mymod");
  const [scopePkg, setScopePkg] = useState("com.target.app");
  const [copied, setCopied] = useState(false);

  const safeId = moduleId.trim() || "com.author.mymod";
  const safeScope = scopePkg.trim() || "com.target.app";

  const metrics = useMemo(() => {
    const stubAndLua = 1.38;
    const pageDelta = enablePage ? 0.05 : 0;
    const codeBundle = 0.02;
    const dexkitDelta = useDex ? 2.3 : 0;
    const totalMb = stubAndLua + pageDelta + codeBundle + dexkitDelta;
    return {
      totalMb: totalMb.toFixed(2),
      dexkitSaved: !useDex,
      dexRatio: Math.round((dexkitDelta / totalMb) * 100),
      coreRatio: Math.round(((stubAndLua + pageDelta + codeBundle) / totalMb) * 100),
    };
  }, [enablePage, useDex]);

  const cliCommand = useMemo(() => {
    const parts = [
      "./splyra build ./my-mod",
      `--id ${safeId}`,
      `--scope ${safeScope}`,
    ];
    if (!enablePage) parts.push("--no-page");
    if (enableLauncher) parts.push("--launcher-icon");
    if (!useDex) parts.push("--no-dexkit");
    if (debugSign) parts.push("--debug-sign");
    if (autoInstall) parts.push("--install");
    return parts.join(" ");
  }, [safeId, safeScope, enablePage, enableLauncher, useDex, debugSign, autoInstall]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(cliCommand);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
      <div className="mb-10 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-signal-amber mb-2">
            Standalone APK Pipeline · Zero Gradle Required
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink-primary">
            「开发 ➔ 独立模块 APK」交互式打包流水线
          </h2>
          <p className="mt-3 text-sm sm:text-base text-ink-secondary max-w-2xl">
            调试脚本可直接由 <code className="font-mono text-signal-amber">splyra build</code> 注入极简 Stub 壳并完成 16KB 页对齐与签名，拨动下方开关预览体积裁剪与 Manifest 实时变更。
          </p>
        </div>
        <Link
          href="/docs/tutorials/build-apk"
          className="inline-flex items-center gap-1.5 text-sm font-mono text-signal-green hover:underline shrink-0"
        >
          查看完整打包教程 <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Animated 4-Stage Flow Diagram */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8 relative">
        {PIPELINE_STEPS.map((step, idx) => {
          const Icon = step.icon;
          return (
            <div
              key={step.title}
              className="relative p-4 rounded-xl border border-borderSubtle bg-surface flex items-start gap-3"
            >
              <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${step.tone}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-mono text-ink-muted tabular-nums">
                  STAGE 0{idx + 1}
                </div>
                <div className="text-sm font-bold text-ink-primary">{step.title}</div>
                <div className="text-xs text-ink-secondary mt-0.5 leading-snug">{step.sub}</div>
              </div>
              {idx < PIPELINE_STEPS.length - 1 && (
                <motion.div
                  aria-hidden="true"
                  animate={{ opacity: [0.35, 1, 0.35], x: [0, 3, 0] }}
                  transition={{ duration: 2.2, repeat: Infinity, delay: idx * 0.35 }}
                  className="hidden lg:flex absolute -right-3 top-1/2 -translate-y-1/2 z-10 w-5 h-5 rounded-full bg-canvas border border-borderStrong items-center justify-center text-signal-green text-xs font-mono"
                >
                  →
                </motion.div>
              )}
            </div>
          );
        })}
      </div>

      {/* Interactive Configurator + Output Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Switches & Inputs */}
        <div className="lg:col-span-5 p-6 rounded-2xl border border-borderSubtle bg-surface space-y-5">
          <div className="text-sm font-bold text-ink-primary flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-signal-amber" />
            构建参数配置器
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-mono text-ink-muted mb-1">
                模块包名 (--id)
              </label>
              <input
                type="text"
                value={moduleId}
                onChange={(e) => setModuleId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-borderSubtle bg-elevated text-xs font-mono text-ink-primary focus:outline-none focus:border-signal-cyan"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono text-ink-muted mb-1">
                默认作用域 (--scope)
              </label>
              <input
                type="text"
                value={scopePkg}
                onChange={(e) => setScopePkg(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-borderSubtle bg-elevated text-xs font-mono text-ink-primary focus:outline-none focus:border-signal-cyan"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            {[
              {
                label: "启用 src/page.lua 设置页",
                desc: enablePage ? "按需启动纯 UI LuaJIT 渲染设置页" : "--no-page 剥离设置页，零开销原生信息页",
                checked: enablePage,
                toggle: () => setEnablePage((v) => !v),
              },
              {
                label: "启用桌面启动图标 (--launcher-icon)",
                desc: enableLauncher ? "激活 <activity-alias> 桌面图标入口" : "默认隐藏，仅从 LSPosed 模块设置打开",
                checked: enableLauncher,
                toggle: () => setEnableLauncher((v) => !v),
              },
              {
                label: '脚本引用 require("Dex") / Java.dex',
                desc: useDex ? "保留 libdexkit.so (+2.30 MB)" : "自动按需裁剪 libdexkit.so，大幅瘦身",
                checked: useDex,
                toggle: () => setUseDex((v) => !v),
              },
              {
                label: "临时测试签名 (--debug-sign)",
                desc: debugSign ? "自动生成 ~/.splyra/debug.keystore" : "使用项目/全局 keystore.properties 正式签名",
                checked: debugSign,
                toggle: () => setDebugSign((v) => !v),
              },
              {
                label: "打包后自动安装 (--install)",
                desc: autoInstall ? "构建完成立即 adb install 到手机" : "仅输出到 dist/ 目录",
                checked: autoInstall,
                toggle: () => setAutoInstall((v) => !v),
              },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between gap-3 p-3 rounded-xl border border-borderSubtle bg-elevated/40"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-ink-primary">{item.label}</div>
                  <div className="text-[11px] text-ink-muted mt-0.5">{item.desc}</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={item.checked}
                  onClick={item.toggle}
                  className={`w-10 h-5 rounded-full transition-colors p-0.5 shrink-0 ${
                    item.checked ? "bg-signal-green" : "bg-slate-600"
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white transition-transform ${
                      item.checked ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Size Bar + Manifest Diff + Generated CLI Command */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-5">
          {/* Size Estimate Card */}
          <div className="p-6 rounded-2xl border border-borderSubtle bg-surface space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-mono text-ink-muted">预估输出 APK 体积（16KB 对齐）</div>
                <div className="text-2xl font-display font-bold text-ink-primary tabular-nums mt-0.5">
                  ~{metrics.totalMb} MB
                  {metrics.dexkitSaved && (
                    <span className="ml-2 text-xs font-mono px-2 py-0.5 rounded bg-signal-green/15 text-signal-green border border-signal-green/30">
                      已自动裁剪 DexKit · 节省 2.30 MB
                    </span>
                  )}
                </div>
              </div>
              <span className="text-xs font-mono text-signal-cyan">
                Standalone Safe Mode
              </span>
            </div>

            <div className="h-3 rounded-full bg-elevated overflow-hidden flex">
              <div
                style={{ width: `${metrics.coreRatio}%` }}
                className="bg-signal-green transition-all duration-300"
                title="Stub + LuaJIT + .sly"
              />
              {useDex && (
                <div
                  style={{ width: `${metrics.dexRatio}%` }}
                  className="bg-signal-amber transition-all duration-300"
                  title="libdexkit.so"
                />
              )}
            </div>

            <div className="flex flex-wrap gap-4 text-[11px] font-mono text-ink-secondary">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-signal-green" />
                Stub + LuaJIT + .sly ({enablePage ? "1.45 MB" : "1.40 MB"})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className={`w-2.5 h-2.5 rounded-sm ${useDex ? "bg-signal-amber" : "bg-slate-600"}`} />
                libdexkit.so ({useDex ? "2.30 MB" : "0.00 MB · 已裁剪"})
              </span>
            </div>
          </div>

          {/* Live Manifest Diff Preview */}
          <div className="rounded-2xl border border-borderStrong bg-[#0A0E14] overflow-hidden flex-1 flex flex-col justify-between">
            <div>
              <div className="px-4 py-2 border-b border-slate-800 bg-[#0D1117] flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span>AndroidManifest.xml &amp; xposed_scope 实时改写预览</span>
                <span className="text-emerald-400">AXML/ARSC Binary Patch</span>
              </div>
              <pre className="p-4 text-xs font-mono leading-6 text-slate-300 overflow-x-auto">
{`<manifest package="${safeId}">
  <meta-data android:name="xposedscope" android:value="${safeScope}" />
  <provider
    android:name="io.github.libxposed.service.XposedServiceProvider"
    android:authorities="`}<span className="text-emerald-400 font-semibold">{`${safeId}.XposedService`}</span>{`" />
  <activity-alias
    android:name=".LauncherEntry"
    android:enabled="`}<span className={enableLauncher ? "text-sky-400 font-semibold" : "text-slate-500"}>{String(enableLauncher)}</span>{`" />
  <!-- assets/splyra_code.sly: `}<span className="text-amber-300">{enablePage ? "main.lua + page.lua" : "main.lua (原生信息页)"}</span>{` -->
</manifest>`}
              </pre>
            </div>

            {/* Generated CLI Command */}
            <div className="p-3.5 border-t border-slate-800 bg-[#0D1117] flex items-center justify-between gap-3">
              <code className="text-xs font-mono text-sky-300 overflow-x-auto whitespace-nowrap">
                {cliCommand}
              </code>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-mono font-bold hover:bg-emerald-400 transition-colors shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? "已复制" : "复制命令"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
