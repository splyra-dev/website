"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Smartphone,
  Volume2,
  ArrowRight,
  Minimize2,
  Maximize2,
  RefreshCw,
  ArrowUpRight,
  CheckCircle2,
} from "lucide-react";

type UiMode = "overlay" | "page";
type OverlayState = "BALL" | "MINI" | "EXPANDED";
type OverlayTab = "features" | "logs" | "repl";

const OVERLAY_CODE = [
  'local Ui = require("Ui")',
  "function onApplicationCreate(app)",
  '    local god = Ui.state(false, "god_mode")',
  '    local spd = Ui.state(1.0, "speed")',
  "    local spdText = spd:map(function(v)",
  '        return string.format("当前倍速: %.1fx", v)',
  "    end)",
  '    Ui.Overlay("main", function()',
  '        Ui.Tab("功能", function()',
  "            Ui.Text(spdText)",
  '            Ui.Switch("无敌模式", god)',
  '            Ui.Slider("倍速", spd, 0.5, 5.0, 0.5)',
  "            Ui.When(god, function()",
  '                Ui.Text("已激活高级选项"):color("#DF9ED4")',
  "            end)",
  "        end)",
  '        Ui.Tab("日志", function() Ui.LogView() end)',
  '        Ui.Tab("REPL", function() Ui.ReplBox() end)',
  '    end):title("⚡ Splyra"):theme("cyber"):snapEdge(true)',
  "end",
];

const PAGE_CODE = [
  "-- src/page.lua (独立模块进程 · 无注入环境)",
  'local Ui  = require("Ui")',
  'local Log = require("Log")',
  "function onPageCreate(activity)",
  '    local god = Ui.state(false, "god_mode")',
  '    local spd = Ui.state(1.0, "speed")',
  "    Ui.Page(function()",
  '        Ui.Text("模块设置"):textSize(20):bold(true)',
  "        Ui.Card(function()",
  '            Ui.Switch("无敌模式", god, function(on)',
  '                Log.i("settings", "god_mode ->", on)',
  "            end)",
  '            Ui.Slider("倍速", spd, 0.5, 5.0, 0.5, function(v)',
  '                Log.i("settings", "speed ->", v)',
  "            end)",
  "        end)",
  '    end):theme("dark"):accent("#DF9ED4")',
  "end",
];

export function UiPreviewSection() {
  const [mode, setMode] = useState<UiMode>("overlay");
  const [overlayState, setOverlayState] = useState<OverlayState>("EXPANDED");
  const [overlayTab, setOverlayTab] = useState<OverlayTab>("features");
  const [godMode, setGodMode] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(1.5);
  const [rescueToast, setRescueToast] = useState<boolean>(false);
  const [syncPulseKey, setSyncPulseKey] = useState<number>(0);
  const [activeCodeLines, setActiveCodeLines] = useState<number[]>([11, 12]);
  const [replInput, setReplInput] = useState<string>("return Sys.abi()");
  const [replOut, setReplOut] = useState<string>('=> "arm64-v8a"');
  const [logs, setLogs] = useState<string[]>([
    "I/Splyra: Ui.Overlay mounted on DecorView (0 permission)",
    "I/Splyra: [ui] speed = 1.5",
  ]);

  const appendLog = (msg: string) => {
    setLogs((prev) => [...prev.slice(-7), msg]);
  };

  const handleToggleGod = () => {
    const next = !godMode;
    setGodMode(next);
    setSyncPulseKey((k) => k + 1);
    setActiveCodeLines(mode === "overlay" ? [3, 11, 13, 14] : [5, 10, 11]);
    appendLog(`I/Splyra: [state] god_mode -> ${next}`);
  };

  const handleSpeedChange = (val: number) => {
    setSpeed(val);
    setSyncPulseKey((k) => k + 1);
    setActiveCodeLines(mode === "overlay" ? [4, 5, 6, 12] : [6, 13, 14]);
    appendLog(`I/Splyra: [state] speed -> ${val.toFixed(1)}x`);
  };

  const handleVolumeRescue = () => {
    setOverlayState("EXPANDED");
    setRescueToast(true);
    setActiveCodeLines([8, 19]);
    appendLog("W/Splyra: [rescue] 450ms double volume key -> overlay brought to top");
    setTimeout(() => setRescueToast(false), 1800);
  };

  const runMiniRepl = (expr: string) => {
    const trimmed = expr.trim();
    if (trimmed === "return Sys.abi()") {
      setReplOut('=> "arm64-v8a"');
    } else if (trimmed === "return 1+1" || trimmed === "return 1 + 1") {
      setReplOut("=> 2");
    } else if (trimmed.includes("god")) {
      setReplOut(`=> ${godMode}`);
    } else {
      setReplOut(`=> executed: ${trimmed}`);
    }
    appendLog(`I/Splyra: [repl] ${trimmed}`);
  };

  const codeLines = mode === "overlay" ? OVERLAY_CODE : PAGE_CODE;

  return (
    <section className="border-t border-borderSubtle bg-surface/30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20 sm:py-24">
        {/* Header + Mode Switch */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-brand mb-2">
              Zero-Permission Native UI
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink-primary">
              零权限悬浮球 &amp; 独立设置页
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-ink-secondary max-w-2xl">
              同一套响应式 <code className="font-mono text-brand">Ui.state</code> DSL，既可挂载宿主 <code className="font-mono">DecorView</code>，也能作为独立模块全屏设置页：本地 <code className="font-mono">SharedPreferences</code> 先落盘并镜像到 <code className="font-mono">RemotePreferences</code>，目标进程优先读 <code className="font-mono">RemotePreferences</code>、缺失回退本地。
            </p>
          </div>

          <div className="inline-flex p-1 rounded-full bg-surface border border-borderSubtle self-start">
            <button
              type="button"
              onClick={() => {
                setMode("overlay");
                setActiveCodeLines([8, 11, 12]);
              }}
              className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-mono transition-all ${
                mode === "overlay"
                  ? "bg-brand text-[#140E1A] font-semibold shadow-sm"
                  : "text-ink-secondary hover:text-ink-primary"
              }`}
            >
              Ui.Overlay（宿主悬浮窗）
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("page");
                setActiveCodeLines([4, 7, 10]);
              }}
              className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-mono transition-all ${
                mode === "page"
                  ? "bg-signal-cyan text-[#0B111A] font-semibold shadow-sm"
                  : "text-ink-secondary hover:text-ink-primary"
              }`}
            >
              Ui.Page（独立设置页）
            </button>
          </div>
        </div>

        {/* 2-Column Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left: Phone Mockup */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="w-full max-w-[330px] rounded-[2.4rem] p-3 bg-[#171422] shadow-[0_24px_70px_-15px_rgba(0,0,0,0.6)]">
              <div className="relative h-[515px] rounded-[1.8rem] bg-[#0B0A11] overflow-hidden flex flex-col">
                {/* Status Bar */}
                <div className="px-5 py-2 flex items-center justify-between text-[10px] font-mono text-slate-400 bg-[#100E18]">
                  <span>23:15</span>
                  <div className="w-14 h-2.5 rounded-full bg-black/60" />
                  <span>5G · 92%</span>
                </div>

                {mode === "overlay" ? (
                  <div className="relative flex-1 p-4 flex flex-col justify-between bg-gradient-to-b from-[#110F1B] to-[#0B0A11]">
                    {/* Simulated Host App Backdrop */}
                    <div className="space-y-3 opacity-55 pointer-events-none select-none">
                      <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                        <span>com.demo.app</span>
                        <span className="px-2 py-0.5 rounded-full bg-white/[0.06] text-[10px]">DecorView</span>
                      </div>
                      <div className="h-20 rounded-2xl bg-white/[0.04] p-3 flex flex-col justify-between">
                        <div className="text-xs font-medium text-slate-300">目标应用界面</div>
                        <div className="flex justify-between text-[11px] font-mono text-slate-400">
                          <span>HP: {godMode ? "∞ (LOCKED)" : "1200"}</span>
                          <span>Speed: {speed.toFixed(1)}x</span>
                        </div>
                      </div>
                    </div>

                    {/* Volume Rescue Toast */}
                    <AnimatePresence>
                      {rescueToast && (
                        <motion.div
                          initial={{ opacity: 0, y: -8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="absolute top-3 left-4 right-4 z-30 px-3 py-1.5 rounded-full bg-amber-400/20 text-amber-200 text-[11px] font-mono text-center backdrop-blur-md"
                        >
                          音量键双击急救 · 已置顶重载
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* 3-State Overlay */}
                    <div className="relative z-20 flex-1 flex items-center justify-center">
                      {overlayState === "BALL" && (
                        <motion.button
                          layoutId="overlay-shell"
                          type="button"
                          onClick={() => {
                            setOverlayState("EXPANDED");
                            setActiveCodeLines([8, 19]);
                          }}
                          className="ml-auto mr-1 w-14 h-14 rounded-full bg-gradient-to-br from-[#DF9ED4] to-[#8CD4FF] text-[#140E1A] font-bold shadow-lg shadow-[#DF9ED4]/30 flex flex-col items-center justify-center cursor-pointer hover:scale-105 transition-transform"
                          title="点击悬浮球展开面板"
                        >
                          <span className="text-lg leading-none">⚡</span>
                          <span className="text-[9px] font-mono font-bold mt-0.5">BALL</span>
                        </motion.button>
                      )}

                      {overlayState === "MINI" && (
                        <motion.div
                          layoutId="overlay-shell"
                          className="w-full rounded-2xl bg-[#181524]/95 backdrop-blur-md px-3.5 py-2.5 shadow-xl flex items-center justify-between border border-white/[0.08]"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-sm">⚡</span>
                            <span className="text-xs font-mono font-semibold text-white">Splyra MINI</span>
                            <span className="text-[10px] font-mono text-[#DF9ED4]">
                              {speed.toFixed(1)}x
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setOverlayState("EXPANDED")}
                              className="p-1.5 rounded-lg bg-white/[0.06] text-slate-300 hover:text-white"
                              aria-label="展开面板"
                            >
                              <Maximize2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setOverlayState("BALL")}
                              className="p-1.5 rounded-lg bg-white/[0.06] text-slate-300 hover:text-white"
                              aria-label="收起为悬浮球"
                            >
                              <Minimize2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </motion.div>
                      )}

                      {overlayState === "EXPANDED" && (
                        <motion.div
                          layoutId="overlay-shell"
                          className="w-full rounded-2xl bg-[#171423]/95 backdrop-blur-md shadow-2xl overflow-hidden border border-white/[0.09]"
                        >
                          <div className="px-3.5 py-2.5 flex items-center justify-between bg-white/[0.03]">
                            <span className="text-xs font-mono font-bold text-white">⚡ Splyra</span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setOverlayState("MINI")}
                                className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/[0.06] text-slate-300 hover:text-white"
                              >
                                MINI
                              </button>
                              <button
                                type="button"
                                onClick={() => setOverlayState("BALL")}
                                className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/[0.06] text-slate-300 hover:text-white"
                              >
                                BALL
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-3 border-y border-white/[0.06] text-[11px] font-mono">
                            {[
                              { id: "features", label: "功能" },
                              { id: "logs", label: "日志" },
                              { id: "repl", label: "REPL" },
                            ].map((t) => (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => {
                                  setOverlayTab(t.id as OverlayTab);
                                  setActiveCodeLines(
                                    t.id === "features" ? [9, 11, 12] : t.id === "logs" ? [17] : [18]
                                  );
                                }}
                                className={`py-2 transition-colors ${
                                  overlayTab === t.id
                                    ? "text-[#DF9ED4] bg-[#DF9ED4]/10 font-semibold"
                                    : "text-slate-400 hover:text-slate-200"
                                }`}
                              >
                                {t.label}
                              </button>
                            ))}
                          </div>

                          <div className="p-3.5 min-h-[210px]">
                            {overlayTab === "features" && (
                              <div className="space-y-3">
                                <div className="text-xs font-mono text-slate-300 tabular-nums">
                                  当前倍速: <span className="text-[#8CD4FF] font-bold">{speed.toFixed(1)}x</span>
                                </div>

                                <div className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.04]">
                                  <span className="text-xs font-medium text-slate-200">无敌模式</span>
                                  <button
                                    type="button"
                                    role="switch"
                                    aria-checked={godMode}
                                    onClick={handleToggleGod}
                                    className={`w-10 h-5 rounded-full transition-colors p-0.5 ${
                                      godMode ? "bg-[#DF9ED4]" : "bg-slate-700"
                                    }`}
                                  >
                                    <div
                                      className={`w-4 h-4 rounded-full bg-white transition-transform ${
                                        godMode ? "translate-x-5" : "translate-x-0"
                                      }`}
                                    />
                                  </button>
                                </div>

                                <div className="p-2.5 rounded-xl bg-white/[0.04] space-y-1.5">
                                  <div className="flex justify-between text-[11px] font-mono text-slate-400">
                                    <span>倍速 (0.5 - 5.0)</span>
                                    <span className="text-[#DF9ED4] tabular-nums">{speed.toFixed(1)}x</span>
                                  </div>
                                  <input
                                    type="range"
                                    min={0.5}
                                    max={5.0}
                                    step={0.5}
                                    value={speed}
                                    onChange={(e) => handleSpeedChange(parseFloat(e.target.value))}
                                    className="w-full accent-[#DF9ED4] cursor-pointer"
                                    aria-label="倍速调节"
                                  />
                                </div>

                                {godMode && (
                                  <div className="px-3 py-2 rounded-xl bg-[#DF9ED4]/15 text-[11px] font-mono text-[#DF9ED4] flex items-center gap-1.5">
                                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                    Ui.When: 已激活高级选项
                                  </div>
                                )}
                              </div>
                            )}

                            {overlayTab === "logs" && (
                              <div className="space-y-1 font-mono text-[10px] leading-4 max-h-[185px] overflow-y-auto">
                                {logs.map((line, i) => (
                                  <div key={i} className="text-slate-300 break-all">
                                    {line}
                                  </div>
                                ))}
                              </div>
                            )}

                            {overlayTab === "repl" && (
                              <div className="space-y-2.5 font-mono text-[11px]">
                                <div className="flex gap-1.5">
                                  <input
                                    type="text"
                                    value={replInput}
                                    onChange={(e) => setReplInput(e.target.value)}
                                    className="flex-1 px-2.5 py-1.5 rounded-xl bg-black/40 border border-white/10 text-slate-200 focus:outline-none focus:border-[#DF9ED4]"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => runMiniRepl(replInput)}
                                    className="px-3 py-1.5 rounded-xl bg-[#DF9ED4] text-[#140E1A] font-bold"
                                  >
                                    Eval
                                  </button>
                                </div>
                                <div className="p-2.5 rounded-xl bg-black/35 text-[#C4B5FD] min-h-[70px]">
                                  {replOut}
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  {["return Sys.abi()", "return 1 + 1"].map((cmd) => (
                                    <button
                                      key={cmd}
                                      type="button"
                                      onClick={() => {
                                        setReplInput(cmd);
                                        runMiniRepl(cmd);
                                      }}
                                      className="px-2 py-0.5 rounded-full bg-white/[0.06] text-slate-300 text-[10px] hover:text-white"
                                    >
                                      {cmd}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </div>

                    {/* Bottom Controls */}
                    <div className="flex items-center justify-between gap-2 pt-2">
                      <div className="flex items-center gap-1">
                        {(["BALL", "MINI", "EXPANDED"] as OverlayState[]).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setOverlayState(st)}
                            className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                              overlayState === st
                                ? "bg-[#DF9ED4]/20 text-[#DF9ED4]"
                                : "bg-white/[0.05] text-slate-400"
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={handleVolumeRescue}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-300/15 text-amber-200 text-[10px] font-mono hover:bg-amber-300/25"
                      >
                        <Volume2 className="w-3 h-3" />
                        双击音量键急救
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Ui.Page Mode */
                  <div className="flex-1 p-4 flex flex-col justify-between bg-[#100E18]">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
                        <div>
                          <div className="text-base font-bold text-white">模块设置</div>
                          <div className="text-[11px] font-mono text-[#8CD4FF]">
                            com.author.mymod · Ui.Page
                          </div>
                        </div>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#8CD4FF]/15 text-[#8CD4FF]">
                          纯 UI 进程
                        </span>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-white/[0.04] space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-xs font-semibold text-white">无敌模式</div>
                            <div className="text-[10px] font-mono text-slate-400">key: &quot;god_mode&quot;</div>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={godMode}
                            onClick={handleToggleGod}
                            className={`w-10 h-5 rounded-full transition-colors p-0.5 ${
                              godMode ? "bg-[#8CD4FF]" : "bg-slate-700"
                            }`}
                          >
                            <div
                              className={`w-4 h-4 rounded-full bg-white transition-transform ${
                                godMode ? "translate-x-5" : "translate-x-0"
                              }`}
                            />
                          </button>
                        </div>

                        <div className="space-y-1.5 pt-2 border-t border-white/[0.06]">
                          <div className="flex justify-between text-xs">
                            <span className="text-white font-medium">倍速</span>
                            <span className="font-mono text-[#8CD4FF] tabular-nums">{speed.toFixed(1)}x</span>
                          </div>
                          <input
                            type="range"
                            min={0.5}
                            max={5.0}
                            step={0.5}
                            value={speed}
                            onChange={(e) => handleSpeedChange(parseFloat(e.target.value))}
                            className="w-full accent-[#8CD4FF] cursor-pointer"
                            aria-label="设置页倍速滑块"
                          />
                        </div>
                      </div>

                      <div
                        key={syncPulseKey}
                        className="p-3 rounded-2xl bg-black/35 space-y-2"
                      >
                        <div className="flex items-center justify-between text-[10px] font-mono text-[#8CD4FF]">
                          <span className="inline-flex items-center gap-1">
                            <RefreshCw className="w-3 h-3" />
                            跨进程配置实时同步
                          </span>
                        </div>
                        <div className="space-y-1.5 text-[10px] font-mono">
                          <div className="px-2.5 py-1 rounded-lg bg-white/[0.04] text-slate-300 flex justify-between">
                            <span>1. 本地 splyra_ui_state.xml</span>
                            <span className="text-[#DF9ED4]">god={String(godMode)}</span>
                          </div>
                          <div className="flex justify-center text-[#8CD4FF]">↓ 镜像写入</div>
                          <div className="px-2.5 py-1 rounded-lg bg-white/[0.04] text-slate-300 flex justify-between">
                            <span>2. XposedService.RemotePrefs</span>
                            <span className="text-[#8CD4FF]">spd={speed.toFixed(1)}</span>
                          </div>
                          <div className="flex justify-center text-[#C4B5FD]">↓ 目标进程优先读取（回退本地）</div>
                          <div className="px-2.5 py-1 rounded-lg bg-[#DF9ED4]/14 text-[#DF9ED4]">
                            3. main.lua 生效 Hook 开关
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="text-[10px] font-mono text-slate-500 text-center pt-2">
                      无 page 脚本时不启动 LuaJIT（零额外开销）
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right: Synchronized Lua Code */}
          <div className="lg:col-span-7 space-y-5">
            <div className="rounded-3xl bg-[#100E18] border border-white/[0.08] overflow-hidden shadow-2xl">
              <div className="px-5 py-3 bg-[#151320]/90 border-b border-white/[0.06] flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
                  <Smartphone className="w-4 h-4 text-[#DF9ED4]" />
                  <span>{mode === "overlay" ? "src/main.lua (Ui.Overlay)" : "src/page.lua (Ui.Page)"}</span>
                </div>
                <span className="text-[11px] font-mono text-[#8CD4FF]">
                  控件交互联动高亮
                </span>
              </div>

              <div className="p-4 font-mono text-xs sm:text-[13px] leading-6 overflow-x-auto">
                {codeLines.map((line, idx) => {
                  const num = idx + 1;
                  const hl = activeCodeLines.includes(num);
                  return (
                    <div
                      key={num}
                      className={`flex px-2.5 rounded-lg transition-colors ${
                        hl ? "bg-[#DF9ED4]/14 text-white" : "text-slate-300"
                      }`}
                    >
                      <span className="w-6 shrink-0 select-none text-right pr-3 text-slate-600 tabular-nums">
                        {num}
                      </span>
                      <pre className="whitespace-pre">{line}</pre>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 px-1">
              <Link
                href="/docs/tutorials/ui-and-settings"
                className="inline-flex items-center gap-1.5 text-sm font-mono text-brand hover:underline"
              >
                阅读 UI 实战教程 <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/docs/api/ui"
                className="inline-flex items-center gap-1.5 text-sm font-mono text-signal-cyan hover:underline"
              >
                查看 Ui 模块 API <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
