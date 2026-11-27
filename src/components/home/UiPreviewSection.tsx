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
  '                Ui.Text("已激活高级选项"):color("#3FB950")',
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
  '    end):theme("dark"):accent("#38BDF8")',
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
    <section className="border-t border-b border-borderSubtle bg-surface/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        {/* Section Header + Mode Switcher */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-signal-green mb-2">
              Zero-Permission Native UI & Cross-Process State
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink-primary">
              零权限悬浮球 & 独立模块设置页预览器
            </h2>
            <p className="mt-3 text-sm sm:text-base text-ink-secondary max-w-2xl">
              一套响应式 <code className="font-mono text-signal-cyan">Ui.state</code> DSL，既能在宿主 <code className="font-mono">DecorView</code> 内渲染三态悬浮窗，也能在独立模块中构建全屏设置页并通过 <code className="font-mono">RemotePreferences</code> 自动同步。
            </p>
          </div>

          <div className="inline-flex p-1 rounded-xl border border-borderStrong bg-surface self-start">
            <button
              type="button"
              onClick={() => {
                setMode("overlay");
                setActiveCodeLines([8, 11, 12]);
              }}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-mono font-medium transition-colors ${
                mode === "overlay"
                  ? "bg-signal-green text-slate-950 font-semibold"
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
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-mono font-medium transition-colors ${
                mode === "page"
                  ? "bg-signal-cyan text-slate-950 font-semibold"
                  : "text-ink-secondary hover:text-ink-primary"
              }`}
            >
              Ui.Page（独立设置页）
            </button>
          </div>
        </div>

        {/* Main 2-column Interactive Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Phone Mockup */}
          <div className="lg:col-span-5 flex flex-col items-center">
            <div className="w-full max-w-[340px] rounded-[2.2rem] p-3 bg-[#10151E] border-2 border-slate-700/80 shadow-2xl">
              {/* Phone Screen */}
              <div className="relative h-[530px] rounded-[1.6rem] bg-[#07090D] border border-slate-800 overflow-hidden flex flex-col">
                {/* Status Bar */}
                <div className="px-5 py-2 flex items-center justify-between text-[10px] font-mono text-slate-400 border-b border-slate-800/70 bg-[#0A0E14]">
                  <span>23:15</span>
                  <div className="w-16 h-3 rounded-full bg-slate-900 border border-slate-800" />
                  <span>5G · 92%</span>
                </div>

                {mode === "overlay" ? (
                  /* Overlay Mode: Target App Backdrop + Interactive 3-state Floating Overlay */
                  <div className="relative flex-1 p-4 flex flex-col justify-between bg-gradient-to-b from-[#0B1018] to-[#07090D]">
                    {/* Simulated Host App UI */}
                    <div className="space-y-3 opacity-60 pointer-events-none select-none">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono text-slate-400">com.demo.app</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                          DecorView 挂载
                        </span>
                      </div>
                      <div className="h-24 rounded-xl bg-slate-900/90 border border-slate-800 p-3 flex flex-col justify-between">
                        <div className="text-xs font-semibold text-slate-300">目标应用主界面</div>
                        <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                          <span>Player.HP: {godMode ? "∞ (LOCKED)" : "1200"}</span>
                          <span>Speed: {speed.toFixed(1)}x</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="h-14 rounded-lg bg-slate-900/70 border border-slate-800/80" />
                        <div className="h-14 rounded-lg bg-slate-900/70 border border-slate-800/80" />
                      </div>
                    </div>

                    {/* Volume Rescue Toast */}
                    <AnimatePresence>
                      {rescueToast && (
                        <motion.div
                          initial={{ opacity: 0, y: -8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="absolute top-3 left-4 right-4 z-30 px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[11px] font-mono text-center"
                        >
                          音量键双击急救触发 · 已置顶重载
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Three-State Overlay Widget */}
                    <div className="relative z-20 flex-1 flex items-center justify-center">
                      {overlayState === "BALL" && (
                        <motion.button
                          layoutId="overlay-shell"
                          type="button"
                          onClick={() => {
                            setOverlayState("EXPANDED");
                            setActiveCodeLines([8, 19]);
                          }}
                          className="ml-auto mr-1 w-14 h-14 rounded-full bg-gradient-to-br from-emerald-500 to-sky-500 text-slate-950 font-bold shadow-lg shadow-emerald-500/30 flex flex-col items-center justify-center cursor-pointer hover:scale-105 transition-transform"
                          title="点击悬浮球展开面板"
                        >
                          <span className="text-lg leading-none">⚡</span>
                          <span className="text-[9px] font-mono font-bold mt-0.5">BALL</span>
                        </motion.button>
                      )}

                      {overlayState === "MINI" && (
                        <motion.div
                          layoutId="overlay-shell"
                          className="w-full rounded-xl border border-emerald-500/40 bg-[#0D131D]/95 backdrop-blur-md px-3.5 py-2.5 shadow-xl flex items-center justify-between"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-sm">⚡</span>
                            <span className="text-xs font-mono font-semibold text-white">Splyra MINI</span>
                            <span className="text-[10px] font-mono text-emerald-400">
                              {speed.toFixed(1)}x
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setOverlayState("EXPANDED")}
                              className="p-1 rounded bg-slate-800 text-slate-300 hover:text-white"
                              aria-label="展开面板"
                            >
                              <Maximize2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setOverlayState("BALL")}
                              className="p-1 rounded bg-slate-800 text-slate-300 hover:text-white"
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
                          className="w-full rounded-2xl border border-emerald-500/40 bg-[#0D131D]/95 backdrop-blur-md shadow-2xl overflow-hidden"
                        >
                          {/* Overlay Header */}
                          <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between bg-[#111826]">
                            <span className="text-xs font-mono font-bold text-white">⚡ Splyra</span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setOverlayState("MINI")}
                                className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-300 hover:text-white"
                              >
                                MINI
                              </button>
                              <button
                                type="button"
                                onClick={() => setOverlayState("BALL")}
                                className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-300 hover:text-white"
                              >
                                BALL
                              </button>
                            </div>
                          </div>

                          {/* Tabs */}
                          <div className="grid grid-cols-3 border-b border-slate-800 text-[11px] font-mono">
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
                                    ? "text-emerald-400 border-b-2 border-emerald-400 bg-emerald-500/5"
                                    : "text-slate-400 hover:text-slate-200"
                                }`}
                              >
                                {t.label}
                              </button>
                            ))}
                          </div>

                          {/* Tab Body */}
                          <div className="p-3.5 min-h-[210px]">
                            {overlayTab === "features" && (
                              <div className="space-y-3.5">
                                <div className="text-xs font-mono text-slate-300 tabular-nums">
                                  当前倍速: <span className="text-sky-400 font-bold">{speed.toFixed(1)}x</span>
                                </div>

                                <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                                  <span className="text-xs font-medium text-slate-200">无敌模式</span>
                                  <button
                                    type="button"
                                    role="switch"
                                    aria-checked={godMode}
                                    onClick={handleToggleGod}
                                    className={`w-10 h-5 rounded-full transition-colors p-0.5 ${
                                      godMode ? "bg-emerald-500" : "bg-slate-700"
                                    }`}
                                  >
                                    <div
                                      className={`w-4 h-4 rounded-full bg-white transition-transform ${
                                        godMode ? "translate-x-5" : "translate-x-0"
                                      }`}
                                    />
                                  </button>
                                </div>

                                <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5">
                                  <div className="flex justify-between text-[11px] font-mono text-slate-400">
                                    <span>倍速 (0.5 - 5.0)</span>
                                    <span className="text-emerald-400 tabular-nums">{speed.toFixed(1)}x</span>
                                  </div>
                                  <input
                                    type="range"
                                    min={0.5}
                                    max={5.0}
                                    step={0.5}
                                    value={speed}
                                    onChange={(e) => handleSpeedChange(parseFloat(e.target.value))}
                                    className="w-full accent-emerald-400 cursor-pointer"
                                    aria-label="倍速调节"
                                  />
                                </div>

                                {godMode && (
                                  <div className="px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-[11px] font-mono text-emerald-300 flex items-center gap-1.5">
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
                                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-200 focus:outline-none focus:border-emerald-400"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => runMiniRepl(replInput)}
                                    className="px-2.5 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold"
                                  >
                                    Eval
                                  </button>
                                </div>
                                <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-emerald-400 min-h-[70px]">
                                  {replOut}
                                </div>
                                <div className="flex flex-wrap gap-1">
                                  {["return Sys.abi()", "return 1 + 1"].map((cmd) => (
                                    <button
                                      key={cmd}
                                      type="button"
                                      onClick={() => {
                                        setReplInput(cmd);
                                        runMiniRepl(cmd);
                                      }}
                                      className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] hover:text-white"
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

                    {/* Bottom Controls inside Phone */}
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/70">
                      <div className="flex items-center gap-1">
                        {(["BALL", "MINI", "EXPANDED"] as OverlayState[]).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setOverlayState(st)}
                            className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                              overlayState === st
                                ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                                : "bg-slate-900 text-slate-400 border border-slate-800"
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={handleVolumeRescue}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[10px] font-mono hover:bg-amber-500/25"
                      >
                        <Volume2 className="w-3 h-3" />
                        双击音量键急救
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Ui.Page Mode: Full-screen Standalone Module Settings UI */
                  <div className="flex-1 p-4 flex flex-col justify-between bg-[#0D1117]">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                        <div>
                          <div className="text-base font-bold text-white">模块设置</div>
                          <div className="text-[11px] font-mono text-sky-400">
                            com.author.mymod · Ui.Page
                          </div>
                        </div>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30">
                          纯 UI 进程
                        </span>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-[#131922] border border-slate-800 space-y-4">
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
                              godMode ? "bg-sky-400" : "bg-slate-700"
                            }`}
                          >
                            <div
                              className={`w-4 h-4 rounded-full bg-white transition-transform ${
                                godMode ? "translate-x-5" : "translate-x-0"
                              }`}
                            />
                          </button>
                        </div>

                        <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                          <div className="flex justify-between text-xs">
                            <span className="text-white font-medium">倍速</span>
                            <span className="font-mono text-sky-400 tabular-nums">{speed.toFixed(1)}x</span>
                          </div>
                          <input
                            type="range"
                            min={0.5}
                            max={5.0}
                            step={0.5}
                            value={speed}
                            onChange={(e) => handleSpeedChange(parseFloat(e.target.value))}
                            className="w-full accent-sky-400 cursor-pointer"
                            aria-label="设置页倍速滑块"
                          />
                        </div>
                      </div>

                      {/* Cross-process Sync Flow inside/below preview */}
                      <div
                        key={syncPulseKey}
                        className="p-3 rounded-xl bg-slate-950/90 border border-sky-500/30 space-y-2"
                      >
                        <div className="flex items-center justify-between text-[10px] font-mono text-sky-400">
                          <span className="inline-flex items-center gap-1">
                            <RefreshCw className="w-3 h-3" />
                            跨进程配置流实时同步
                          </span>
                          <span>2-Stage Sync</span>
                        </div>
                        <div className="space-y-1.5 text-[10px] font-mono">
                          <div className="px-2 py-1 rounded bg-slate-900 border border-slate-800 text-slate-300 flex justify-between">
                            <span>1. 本地 splyra_ui_state.xml</span>
                            <span className="text-emerald-400">god={String(godMode)}</span>
                          </div>
                          <div className="flex justify-center text-sky-400">↓ 镜像写入</div>
                          <div className="px-2 py-1 rounded bg-slate-900 border border-slate-800 text-slate-300 flex justify-between">
                            <span>2. XposedService.RemotePrefs</span>
                            <span className="text-sky-400">spd={speed.toFixed(1)}</span>
                          </div>
                          <div className="flex justify-center text-emerald-400">↓ 目标进程优先读取</div>
                          <div className="px-2 py-1 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">
                            3. main.lua 生效 Hook 开关
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="text-[10px] font-mono text-slate-500 text-center pt-2 border-t border-slate-800/70">
                      WindowInsets 安全区自适应 · 无页脚本时不启动 LuaJIT
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right: Synchronized Lua Code + Capability Summary */}
          <div className="lg:col-span-7 space-y-5">
            <div className="rounded-2xl border border-borderStrong bg-[#0A0E14] overflow-hidden shadow-xl">
              <div className="px-4 py-2.5 border-b border-slate-800 bg-[#0D1117] flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
                  <Smartphone className="w-4 h-4 text-emerald-400" />
                  <span>{mode === "overlay" ? "src/main.lua (Ui.Overlay)" : "src/page.lua (Ui.Page)"}</span>
                </div>
                <span className="text-[11px] font-mono text-sky-400">
                  拨动左侧控件实时联动高亮
                </span>
              </div>

              <div className="p-4 font-mono text-xs sm:text-[13px] leading-6 overflow-x-auto">
                {codeLines.map((line, idx) => {
                  const num = idx + 1;
                  const hl = activeCodeLines.includes(num);
                  return (
                    <div
                      key={num}
                      className={`flex px-2 rounded transition-colors ${
                        hl
                          ? "bg-sky-500/15 border-l-2 border-sky-400 text-white"
                          : "border-l-2 border-transparent text-slate-300"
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-borderSubtle bg-surface">
                <div className="text-xs font-mono text-signal-green mb-1">宿主内悬浮窗亮点</div>
                <p className="text-xs text-ink-secondary leading-relaxed">
                  默认 <code className="font-mono">mountMode(&quot;decor&quot;)</code>，全原生控件零自定义 View 子类、禁用焦点抢占，兼容强检测与 MIUI/HyperOS；内置 450ms 双击音量键急救置顶。
                </p>
              </div>
              <div className="p-4 rounded-xl border border-borderSubtle bg-surface">
                <div className="text-xs font-mono text-signal-cyan mb-1">独立设置页边界</div>
                <p className="text-xs text-ink-secondary leading-relaxed">
                  页面进程支持 <code className="font-mono">require</code>、<code className="font-mono">Bundle.loadDex/loadSo</code>、<code className="font-mono">Log/Sys/Json/Crypto/Fs</code>；无注入环境，Hook 统一由 <code className="font-mono">main.lua</code> 读取 <code className="font-mono">Ui.state</code> 后执行。
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/docs/tutorials/ui-and-settings"
                className="inline-flex items-center gap-1.5 text-sm font-mono text-signal-green hover:underline"
              >
                阅读 UI 实战教程 <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/docs/api/ui"
                className="inline-flex items-center gap-1.5 text-sm font-mono text-signal-cyan hover:underline"
              >
                查看 Ui 模块完整 API <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
