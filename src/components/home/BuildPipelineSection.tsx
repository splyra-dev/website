"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Copy, Check, ArrowRight, ChevronRight } from "lucide-react";

const STAGES = [
  { label: "Lua 工程", sub: "main.lua + page.lua" },
  { label: "ZIP_STORED .sly", sub: "code.sly + res.sly" },
  { label: "splyra build", sub: "Stub 改写 + 16KB 对齐" },
  { label: "独立 Xposed APK", sub: "多模块零冲突安装" },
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

  // Verified against real /mnt/aosp/.home/Project/Splyra/app/release/Splyra-stub-0.2.0-3-gda39441.apk:
  // Total compressed = 3.22 MB; libdexkit.so = 0.38 MB; Without dexkit = 2.84 MB
  // (libsplyra.so = 1.83 MB, classes.dex + builtins + manifest/res = 1.01 MB)
  const metrics = useMemo(() => {
    const baseWithoutDexkit = 2.84;
    const dexkitSize = useDex ? 0.38 : 0;
    const totalMb = baseWithoutDexkit + dexkitSize;
    return {
      totalMb: totalMb.toFixed(2),
      coreRatio: Math.round((baseWithoutDexkit / totalMb) * 100),
      dexRatio: Math.round((dexkitSize / totalMb) * 100),
    };
  }, [useDex]);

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
    <section className="border-t border-borderSubtle">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20 sm:py-24">
        <div className="mb-10 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-brand mb-2">
              Standalone APK Pipeline · Stub 0.2.0
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink-primary">
              无需 Gradle，秒级封装独立 Xposed APK
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-ink-secondary max-w-2xl">
              基于极简 <code className="font-mono text-brand">Splyra-stub</code> 壳，自动按源码引用决定是否打入 <code className="font-mono">libdexkit.so</code>，并完成 16KB 页对齐与多模块隔离。
            </p>
          </div>
          <Link
            href="/docs/tutorials/build-apk"
            className="inline-flex items-center gap-1.5 text-sm font-mono text-signal-cyan hover:underline shrink-0"
          >
            打包文档 <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Sleek Horizontal Step Ribbon (no stiff box grid) */}
        <div className="mb-10 px-5 py-4 rounded-2xl bg-surface/65 flex flex-wrap items-center justify-between gap-4">
          {STAGES.map((st, idx) => (
            <React.Fragment key={st.label}>
              <div className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-brand/15 text-brand font-mono text-xs font-bold flex items-center justify-center tabular-nums">
                  {idx + 1}
                </span>
                <div>
                  <div className="text-sm font-semibold text-ink-primary">{st.label}</div>
                  <div className="text-[11px] font-mono text-ink-muted">{st.sub}</div>
                </div>
              </div>
              {idx < STAGES.length - 1 && (
                <ChevronRight className="hidden md:block w-4 h-4 text-ink-muted/60 shrink-0" />
              )}
            </React.Fragment>
          ))}
        </div>

        {/* Interactive Configurator + Output */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left: Clean Controls */}
          <div className="lg:col-span-5 p-6 rounded-3xl bg-surface/75 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-mono text-ink-muted mb-1.5">
                  模块包名 (--id)
                </label>
                <input
                  type="text"
                  value={moduleId}
                  onChange={(e) => setModuleId(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-elevated/80 text-xs font-mono text-ink-primary focus:outline-none focus:ring-1 focus:ring-brand"
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono text-ink-muted mb-1.5">
                  默认作用域 (--scope)
                </label>
                <input
                  type="text"
                  value={scopePkg}
                  onChange={(e) => setScopePkg(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-elevated/80 text-xs font-mono text-ink-primary focus:outline-none focus:ring-1 focus:ring-brand"
                />
              </div>
            </div>

            <div className="space-y-2">
              {[
                {
                  label: "启用 src/page.lua 设置页",
                  desc: enablePage ? "按需启动纯 UI LuaJIT 渲染设置页" : "--no-page 回退零开销原生信息页",
                  checked: enablePage,
                  toggle: () => setEnablePage((v) => !v),
                },
                {
                  label: "启用桌面启动图标 (--launcher-icon)",
                  desc: enableLauncher ? "激活 LauncherAlias 桌面入口" : "默认隐藏，仅从 LSPosed 进入",
                  checked: enableLauncher,
                  toggle: () => setEnableLauncher((v) => !v),
                },
                {
                  label: '脚本引用 require("Dex") / Java.dex',
                  desc: useDex ? "保留 libdexkit.so (+0.38 MB)" : "自动裁剪 libdexkit.so (-0.38 MB)",
                  checked: useDex,
                  toggle: () => setUseDex((v) => !v),
                },
                {
                  label: "测试签名 (--debug-sign)",
                  desc: debugSign ? "使用 ~/.splyra/debug.keystore" : "使用 keystore.properties 正式签名",
                  checked: debugSign,
                  toggle: () => setDebugSign((v) => !v),
                },
                {
                  label: "打包后自动安装 (--install)",
                  desc: autoInstall ? "构建完成即 adb install" : "仅导出到本地目录",
                  checked: autoInstall,
                  toggle: () => setAutoInstall((v) => !v),
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-elevated/45"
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
                      item.checked ? "bg-brand" : "bg-slate-600/70"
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

          {/* Right: Real Size Breakdown + Real Manifest/Xposed Preview */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-5">
            {/* Real Size Card */}
            <div className="p-6 rounded-3xl bg-surface/75 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-mono text-ink-muted">
                    arm64-v8a 实测产物大小（16KB 对齐）
                  </div>
                  <div className="text-2xl font-display font-bold text-ink-primary tabular-nums mt-0.5">
                    ~{metrics.totalMb} MB
                    {!useDex && (
                      <span className="ml-2.5 text-xs font-mono px-2.5 py-0.5 rounded-full bg-signal-green/15 text-signal-green">
                        已裁剪 DexKit · -0.38 MB
                      </span>
                    )}
                  </div>
                </div>
                <span className="text-xs font-mono text-ink-muted">Splyra-stub-0.2.0</span>
              </div>

              <div className="h-2.5 rounded-full bg-elevated overflow-hidden flex">
                <div
                  style={{ width: `${metrics.coreRatio}%` }}
                  className="bg-brand transition-all duration-300"
                />
                {useDex && (
                  <div
                    style={{ width: `${metrics.dexRatio}%` }}
                    className="bg-signal-cyan transition-all duration-300"
                  />
                )}
              </div>

              <div className="flex flex-wrap gap-5 text-[11px] font-mono text-ink-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-brand" />
                  libsplyra.so (1.83 MB) + classes.dex &amp; .sly (1.01 MB)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className={`w-2.5 h-2.5 rounded-full ${useDex ? "bg-signal-cyan" : "bg-slate-600"}`} />
                  libdexkit.so ({useDex ? "0.38 MB" : "0.00 MB · 已裁剪"})
                </span>
              </div>
            </div>

            {/* Real Manifest & Xposed Metadata Preview */}
            <div className="rounded-3xl bg-[#100E18] border border-white/[0.08] overflow-hidden flex-1 flex flex-col justify-between shadow-2xl">
              <div>
                <div className="px-5 py-2.5 bg-[#151320]/90 border-b border-white/[0.06] flex items-center justify-between text-[11px] font-mono text-slate-400">
                  <span>Manifest &amp; META-INF/xposed 实时改写</span>
                  <span className="text-[#DF9ED4]">API 101–102</span>
                </div>
                <pre className="p-5 text-xs font-mono leading-6 text-slate-300 overflow-x-auto">
{`<!-- AndroidManifest.xml -->
<manifest package="${safeId}">
  <provider android:authorities="`}<span className="text-[#7CE3B3] font-semibold">{`${safeId}.XposedService`}</span>{`" />
  <activity-alias
    android:name="com.kulipai.splyra.stub.LauncherAlias"
    android:enabled="`}<span className={enableLauncher ? "text-[#8CD4FF] font-semibold" : "text-slate-500"}>{String(enableLauncher)}</span>{`"
    android:targetActivity="com.kulipai.splyra.stub.StubInfoActivity" />
</manifest>

<!-- META-INF/xposed/scope.list & assets/splyra_standalone.json -->
scope: ${safeScope} | mode: `}<span className="text-[#DF9ED4]">{enablePage ? "src/page.lua (Ui.Page)" : "原生信息页 (零 LuaJIT 开销)"}</span>
                </pre>
              </div>

              {/* Generated CLI Command */}
              <div className="p-3.5 border-t border-white/[0.06] bg-[#151320]/80 flex items-center justify-between gap-3">
                <code className="text-xs font-mono text-[#8CD4FF] overflow-x-auto whitespace-nowrap">
                  {cliCommand}
                </code>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-brand text-[#140E1A] text-xs font-mono font-bold hover:brightness-110 transition-all shrink-0"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? "已复制" : "复制"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
