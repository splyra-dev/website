"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Play, Copy, Check, Terminal, Cpu, Zap, ShieldAlert } from "lucide-react";

type TabId = "java" | "native" | "dex" | "page";

interface PlaygroundScenario {
  id: TabId;
  label: string;
  filename: string;
  code: string[];
  highlightLines: number[];
  command: string;
  logs: { text: string; tone?: "muted" | "green" | "cyan" | "amber" | "err" }[];
}

const SCENARIOS: PlaygroundScenario[] = [
  {
    id: "java",
    label: "Java Hook",
    filename: "src/main.lua",
    code: [
      'local Java = require("Java")',
      'local Log  = require("Log")',
      "",
      "function onPackageReady(param)",
      '    local User = Java.use("com.demo.User")',
      "    -- API 102 链式拦截：无需 Java.perform",
      "    User.checkVip:hook(function(chain)",
      '        Log.i("[vip]", "uid =", chain.args[1])',
      "        return true",
      "    end)",
      "end",
    ],
    highlightLines: [4, 5, 7, 8, 9],
    command: "./splyra -p com.demo.app -P ./my-mod",
    logs: [
      { text: "$ ./splyra -p com.demo.app -P ./my-mod", tone: "cyan" },
      { text: "[preflight] target=com.demo.app abi=arm64-v8a scope=OK", tone: "muted" },
      { text: "[bundle] packed code.sly (ZIP_STORED, 1.8 KB) -> Tier 1 RemoteFile", tone: "muted" },
      { text: "[ipc] attached @splyra_ipc_com.demo.app (no TCP 27042)", tone: "green" },
      { text: "I/Splyra: onPackageReady -> com.demo.app (ClassLoader ready)", tone: "green" },
      { text: "I/Splyra: [vip] uid = 10086 -> intercepted return true", tone: "amber" },
    ],
  },
  {
    id: "native",
    label: "Native Attach",
    filename: "src/native_hook.lua",
    code: [
      'local Native = require("Native")',
      'local Log    = require("Log")',
      "",
      "function onNativeInit()",
      '    Native.onLoad("libtarget.so", function(mod)',
      '        Native.attach(mod:symbol("verify_sig"), {',
      "            onEnter = function(args, ctx)",
      "                ctx.token = args:cstr(0) -- 0-indexed",
      "            end,",
      "            onLeave = function(retval, ctx)",
      '                Log.i("[sig]", ctx.token, "-> 1")',
      "                retval:replace(1)",
      "            end,",
      "        })",
      "    end)",
      "end",
    ],
    highlightLines: [4, 6, 8, 12],
    command: "./splyra -p com.demo.app -s src/native_hook.lua",
    logs: [
      { text: "$ ./splyra -p com.demo.app -s src/native_hook.lua", tone: "cyan" },
      { text: "[zig-engine] inline hook trampoline armed (arm64-v8a)", tone: "muted" },
      { text: "I/Splyra: onNativeInit() libtarget.so base=0x7b4e200000", tone: "green" },
      { text: "I/Splyra: [sig] sha256:9f81c2... -> 1 (retval replaced)", tone: "amber" },
    ],
  },
  {
    id: "dex",
    label: "DexKit 缓存",
    filename: "src/dex_scan.lua",
    code: [
      'local Dex = require("Dex")',
      'local Log = require("Log")',
      "",
      "function onPackageReady(param)",
      '    local r = Dex.cached("vip_v1", function(d)',
      "        return {",
      "            m = d:findMethod({",
      '                usingStrings = { "vip_fail" },',
      '                returnType = "boolean",',
      "            }),",
      "        }",
      "    end)",
      '    Log.i("[dex]", "libdexkit loaded?", Dex.isLoaded())',
      "    r.m:replaceReturn(true)",
      "end",
    ],
    highlightLines: [5, 8, 13, 14],
    command: "./splyra eval -p com.demo.app -f src/dex_scan.lua",
    logs: [
      { text: "$ ./splyra eval -p com.demo.app -f src/dex_scan.lua", tone: "cyan" },
      { text: "[dex-cache] cold start: scanned 4 dex -> saved vip_v1 (versionCode=204)", tone: "muted" },
      { text: "[dex-cache] warm start hit! skipped scan & zero libdexkit.so load", tone: "green" },
      { text: "I/Splyra: [dex] libdexkit loaded? false", tone: "green" },
      { text: "I/Splyra: hooked Lcom/demo/Pay;->isVip()Z -> true", tone: "amber" },
    ],
  },
  {
    id: "page",
    label: "Ui.Page 设置页",
    filename: "src/page.lua",
    code: [
      'local Ui  = require("Ui")',
      'local Log = require("Log")',
      "",
      "function onPageCreate(activity)",
      '    local god = Ui.state(false, "god_mode")',
      '    local spd = Ui.state(1.0, "speed")',
      "    Ui.Page(function()",
      '        Ui.Text("模块设置"):bold(true)',
      '        Ui.Switch("无敌模式", god, function(v)',
      '            Log.i("ui", "god ->", v)',
      "        end)",
      '        Ui.Slider("倍速", spd, 0.5, 5.0, 0.5)',
      '    end):theme("dark"):accent("#3FB950")',
      "end",
    ],
    highlightLines: [4, 5, 7, 9, 13],
    command: "./splyra build ./my-mod --debug-sign --install",
    logs: [
      { text: "$ ./splyra build ./my-mod --debug-sign --install", tone: "cyan" },
      { text: "[build] detected src/page.lua -> Ui.Page LuaJIT UI mode enabled", tone: "muted" },
      { text: "[build] auto-trim: libdexkit.so omitted (-2.30 MB)", tone: "green" },
      { text: "[build] authority -> com.author.mymod.XposedService | 16KB aligned", tone: "muted" },
      { text: "[adb] Success: installed my-mod-release.apk (1.45 MB)", tone: "green" },
    ],
  },
];

interface PresetOutput {
  id: string;
  label: string;
  icon: "doctor" | "eval" | "build" | "watchdog";
  lines: { text: string; tone?: "muted" | "green" | "cyan" | "amber" | "err" }[];
}

const PRESETS: PresetOutput[] = [
  {
    id: "doctor",
    label: "doctor --json",
    icon: "doctor",
    lines: [
      { text: "$ ./splyra doctor -p com.demo.app --json", tone: "cyan" },
      {
        text: '{"adb":"ok","device":"Pixel_8_API35","su":"ok","lsposed":"API 102","scope":true,"abi":"arm64-v8a","ipc":"@splyra_ipc_com.demo.app","summary":{"ok":7,"warn":0,"fail":0}}',
        tone: "green",
      },
    ],
  },
  {
    id: "eval",
    label: "eval --json",
    icon: "eval",
    lines: [
      { text: '$ ./splyra eval --json -p com.demo.app "return Sys.abi(), Sys.pid()"', tone: "cyan" },
      {
        text: '{"ok":true,"pkg":"com.demo.app","output":"arm64-v8a\\t18492","elapsedMs":4}',
        tone: "green",
      },
    ],
  },
  {
    id: "build",
    label: "build --debug-sign",
    icon: "build",
    lines: [
      { text: "$ ./splyra build ./my-mod --name DemoMod --id com.demo.mod --debug-sign", tone: "cyan" },
      { text: "[stub] ~/.splyra/stub/Splyra-stub-1.0.0.apk", tone: "muted" },
      { text: "[dexkit] auto: no require('Dex') found -> trimmed libdexkit.so", tone: "green" },
      { text: "[manifest] XposedService -> com.demo.mod.XposedService", tone: "muted" },
      { text: "[sign] ~/.splyra/debug.keystore -> dist/DemoMod-1.0.0.apk (1.45 MB, 16KB aligned)", tone: "amber" },
    ],
  },
  {
    id: "watchdog",
    label: "看门狗演示",
    icon: "watchdog",
    lines: [
      { text: '$ ./splyra eval -p com.demo.app "while true do end"', tone: "cyan" },
      { text: "[watchdog] JIT paused; instruction counter armed (limit: 200M)", tone: "muted" },
      { text: "eval aborted: exceeded 200M Lua VM instructions (possible infinite loop)", tone: "err" },
      { text: "[watchdog] JIT & hooks restored cleanly. Ready for next eval.", tone: "green" },
    ],
  },
];

// Minimal Lua syntax highlighter preserving exact code tokens
function highlightLuaLine(line: string): React.ReactNode {
  const commentIdx = line.indexOf("--");
  const codePart = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
  const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : "";

  const tokenRegex =
    /("[^"]*"|'[^']*'|\b(?:local|function|end|return|if|then|else|for|in|do|true|false|nil|and|or|not)\b|\b(?:require|Java|Native|Dex|Ui|Log|Sys|Il2Cpp|Bundle|onPackageReady|onNativeInit|onPageCreate)\b|\b\d+(?:\.\d+)?\b)/g;

  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(codePart)) !== null) {
    if (match.index > lastIndex) {
      parts.push(codePart.slice(lastIndex, match.index));
    }
    const tok = match[0];
    let cls = "text-slate-200";
    if (tok.startsWith('"') || tok.startsWith("'")) {
      cls = "text-amber-300";
    } else if (/^(local|function|end|return|if|then|else|for|in|do|true|false|nil|and|or|not)$/.test(tok)) {
      cls = "text-sky-400";
    } else if (/^(require|Java|Native|Dex|Ui|Log|Sys|Il2Cpp|Bundle|onPackageReady|onNativeInit|onPageCreate)$/.test(tok)) {
      cls = "text-emerald-400";
    } else if (/^\d/.test(tok)) {
      cls = "text-violet-300";
    }
    parts.push(
      <span key={keyIdx++} className={cls}>
        {tok}
      </span>
    );
    lastIndex = match.index + tok.length;
  }

  if (lastIndex < codePart.length) {
    parts.push(codePart.slice(lastIndex));
  }

  if (commentPart) {
    parts.push(
      <span key="comment" className="text-slate-500 italic">
        {commentPart}
      </span>
    );
  }

  return parts.length > 0 ? parts : " ";
}

export function HeroPlayground() {
  const [activeTab, setActiveTab] = useState<TabId>("java");
  const [visibleLineCount, setVisibleLineCount] = useState<number>(6);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [activeLines, setActiveLines] = useState<number[]>([4, 5, 7]);
  const [customOutput, setCustomOutput] = useState<PresetOutput | null>(null);
  const [copied, setCopied] = useState(false);
  const timersRef = useRef<number[]>([]);

  const scenario = useMemo(
    () => SCENARIOS.find((s) => s.id === activeTab) || SCENARIOS[0],
    [activeTab]
  );

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const playLines = (lines: { text: string }[], highlightTargets: number[]) => {
    clearTimers();
    setCustomOutput(null);
    setVisibleLineCount(0);
    setIsPlaying(true);
    setActiveLines([]);

    lines.forEach((_, idx) => {
      const t = window.setTimeout(() => {
        setVisibleLineCount(idx + 1);
        if (idx === 0 && highlightTargets.length > 0) {
          setActiveLines([highlightTargets[0]]);
        } else if (idx < highlightTargets.length) {
          setActiveLines(highlightTargets.slice(0, idx + 1));
        } else {
          setActiveLines(highlightTargets);
        }
        if (idx === lines.length - 1) {
          setIsPlaying(false);
        }
      }, 180 * (idx + 1));
      timersRef.current.push(t);
    });
  };

  useEffect(() => {
    playLines(scenario.logs, scenario.highlightLines);
    return () => clearTimers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const handlePresetClick = (preset: PresetOutput) => {
    clearTimers();
    setIsPlaying(true);
    setCustomOutput(preset);
    setVisibleLineCount(0);
    setActiveLines([]);

    preset.lines.forEach((_, idx) => {
      const t = window.setTimeout(() => {
        setVisibleLineCount(idx + 1);
        if (idx === preset.lines.length - 1) {
          setIsPlaying(false);
        }
      }, 170 * (idx + 1));
      timersRef.current.push(t);
    });
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(scenario.code.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  const displayLines = customOutput ? customOutput.lines : scenario.logs;

  return (
    <div className="rounded-2xl border border-borderStrong bg-[#0A0E14] shadow-2xl overflow-hidden">
      {/* Top Window Chrome + Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-800/90 bg-[#0D1117]">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1.5 mr-2 shrink-0">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
          </div>
          {SCENARIOS.map((s) => {
            const selected = s.id === activeTab;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveTab(s.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-mono whitespace-nowrap transition-colors ${
                  selected
                    ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/35"
                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/70 border border-transparent"
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-mono text-slate-300 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "已复制" : "复制代码"}
          </button>
          <button
            type="button"
            onClick={() => playLines(scenario.logs, scenario.highlightLines)}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-mono font-semibold bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-colors"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            {isPlaying ? "注入中..." : "运行示例"}
          </button>
        </div>
      </div>

      {/* Split Editor + Terminal */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left Lua Editor */}
        <div className="lg:col-span-6 border-b lg:border-b-0 lg:border-r border-slate-800/90">
          <div className="px-4 py-1.5 bg-[#0A0E14] border-b border-slate-800/70 flex items-center justify-between text-[11px] font-mono text-slate-400">
            <span>{scenario.filename}</span>
            <span className="text-sky-400">LuaJIT 2.1 · UTF-8</span>
          </div>
          <div className="p-3 sm:p-4 font-mono text-xs sm:text-[13px] leading-6 overflow-x-auto">
            {scenario.code.map((line, idx) => {
              const lineNum = idx + 1;
              const isHighlighted = !customOutput && activeLines.includes(lineNum);
              return (
                <div
                  key={lineNum}
                  className={`flex items-start px-2 rounded transition-colors ${
                    isHighlighted ? "bg-emerald-500/10 border-l-2 border-emerald-400" : "border-l-2 border-transparent"
                  }`}
                >
                  <span className="w-6 shrink-0 select-none text-right pr-3 text-slate-600 tabular-nums">
                    {lineNum}
                  </span>
                  <pre className="whitespace-pre text-slate-200 flex-1">{highlightLuaLine(line)}</pre>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right CLI / REPL Simulated Terminal */}
        <div className="lg:col-span-6 flex flex-col justify-between bg-[#070A0F]">
          <div>
            <div className="px-4 py-1.5 bg-[#0D1117]/70 border-b border-slate-800/70 flex items-center justify-between text-[11px] font-mono text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                @splyra_ipc_com.demo.app
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    isPlaying ? "bg-amber-400 animate-pulse" : "bg-emerald-400"
                  }`}
                />
                {isPlaying ? "STREAMING" : "ATTACHED"}
              </span>
            </div>

            <div className="p-4 font-mono text-xs leading-6 min-h-[240px] space-y-1.5 overflow-x-auto">
              {displayLines.slice(0, visibleLineCount).map((entry, idx) => {
                const color =
                  entry.tone === "cyan"
                    ? "text-sky-400 font-semibold"
                    : entry.tone === "green"
                    ? "text-emerald-400"
                    : entry.tone === "amber"
                    ? "text-amber-300"
                    : entry.tone === "err"
                    ? "text-rose-400 font-semibold"
                    : "text-slate-400";
                return (
                  <div key={idx} className={`${color} break-all whitespace-pre-wrap`}>
                    {entry.text}
                  </div>
                );
              })}
              {isPlaying && (
                <div className="inline-block w-2 h-4 bg-emerald-400 animate-pulse align-middle" />
              )}
            </div>
          </div>

          {/* Preset Quick Commands */}
          <div className="px-4 py-3 border-t border-slate-800/80 bg-[#0B0F17] flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-mono text-slate-500 mr-1">快捷指令:</span>
            {PRESETS.map((preset) => {
              const active = customOutput?.id === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePresetClick(preset)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-mono border transition-colors ${
                    active
                      ? "border-sky-400/50 bg-sky-400/15 text-sky-300"
                      : "border-slate-700/80 bg-slate-800/60 text-slate-300 hover:border-slate-600 hover:text-white"
                  }`}
                >
                  {preset.icon === "watchdog" && <ShieldAlert className="w-3 h-3 text-rose-400" />}
                  {preset.icon === "doctor" && <Cpu className="w-3 h-3 text-emerald-400" />}
                  {preset.icon === "eval" && <Zap className="w-3 h-3 text-sky-400" />}
                  {preset.icon === "build" && <Terminal className="w-3 h-3 text-amber-400" />}
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
