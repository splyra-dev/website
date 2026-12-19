"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Play, Copy, Check, Terminal, Cpu, Zap, ShieldAlert, RefreshCw } from "lucide-react";

type TabId = "java" | "native" | "kernel" | "dex" | "page";

interface PlaygroundScenario {
  id: TabId;
  label: string;
  filename: string;
  code: string[];
  highlightLines: number[];
  logs: { text: string; tone?: "muted" | "lavender" | "cyan" | "amber" | "err" | "brand" }[];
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
    logs: [
      { text: "$ ./splyra -p com.demo.app -P ./my-mod", tone: "cyan" },
      { text: "[preflight] target=com.demo.app abi=arm64-v8a scope=OK", tone: "muted" },
      { text: "[bundle] code.sly (ZIP_STORED, 1.8 KB) -> Tier 1 RemoteFile", tone: "muted" },
      { text: "[ipc] @splyra_ipc_com.demo.app connected", tone: "brand" },
      { text: "I/Splyra: onPackageReady -> com.demo.app", tone: "lavender" },
      { text: "I/Splyra: [vip] uid = 10086 -> return true", tone: "amber" },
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
    logs: [
      { text: "$ ./splyra -p com.demo.app -s src/native_hook.lua", tone: "cyan" },
      { text: "[zig-engine] inline hook trampoline armed (arm64-v8a)", tone: "muted" },
      { text: "I/Splyra: onNativeInit() libtarget.so base=0x7b4e200000", tone: "lavender" },
      { text: "I/Splyra: [sig] sha256:9f81c2... -> 1 (retval replaced)", tone: "amber" },
    ],
  },
  {
    id: "kernel",
    label: "Kernel (KPM)",
    filename: "src/kernel_stealth.lua",
    code: [
      'local Kernel = require("Kernel")',
      'local Native = require("Native")',
      "",
      "function onNativeInit()",
      "    if not Kernel.isAvailable() then return end",
      '    Kernel.hideMaps({ "frida", "lsposed" })',
      '    Kernel.hookSyscall("openat", { match = "su", skip = true, ret = -2 })',
      '    Native.onLoad("libtarget.so", function(mod)',
      '        Kernel.watchHw(mod:symbol("check_sig"), {',
      '            mode = "x", once = true, setRegs = { x0 = 1, pc = "lr" }',
      "        })",
      "    end)",
      "end",
    ],
    highlightLines: [5, 6, 7, 9, 10],
    logs: [
      { text: "$ ./splyra -p com.demo.app -s src/kernel_stealth.lua", tone: "cyan" },
      { text: "[kpm] splyra_bridge token verified (uid=10248)", tone: "muted" },
      { text: "[kpm] armed hideMaps + openat hookSyscall + ARM64 watchHw", tone: "brand" },
      { text: "I/Splyra: [HWBP] check_sig hit -> x0=1 pc=lr (0-byte patch)", tone: "amber" },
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
    logs: [
      { text: "$ ./splyra eval -p com.demo.app -f src/dex_scan.lua", tone: "cyan" },
      { text: "[dex-cache] cold start: scanned dex -> saved vip_v1", tone: "muted" },
      { text: "[dex-cache] warm start hit! zero libdexkit.so load", tone: "lavender" },
      { text: "I/Splyra: [dex] libdexkit loaded? false", tone: "brand" },
      { text: "I/Splyra: hooked Lcom/demo/Pay;->isVip()Z -> true", tone: "amber" },
    ],
  },
  {
    id: "page",
    label: "Ui.Page",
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
      '    end):theme("dark"):accent("#F2B8E8")',
      "end",
    ],
    highlightLines: [4, 5, 7, 9, 13],
    logs: [
      { text: "$ ./splyra build ./my-mod --debug-sign --install", tone: "cyan" },
      { text: "[stub] ~/.splyra/stub/Splyra-stub.apk (arm64-v8a)", tone: "muted" },
      { text: "[dexkit] auto: trimmed libdexkit.so (-0.38 MB)", tone: "lavender" },
      { text: "[manifest] authority -> com.author.mymod.XposedService", tone: "brand" },
      { text: "[adb] Success: installed my-mod-release.apk (2.84 MB)", tone: "amber" },
    ],
  },
];

interface PresetOutput {
  id: string;
  label: string;
  icon: "doctor" | "eval" | "watch" | "watchdog" | "kpm";
  lines: { text: string; tone?: "muted" | "lavender" | "cyan" | "amber" | "err" | "brand" }[];
}

const PRESETS: PresetOutput[] = [
  {
    id: "watch",
    label: "watch 热重载",
    icon: "watch",
    lines: [
      { text: "$ ./splyra watch -p com.demo.app -s src/main.lua", tone: "cyan" },
      { text: "[watch] detected save: src/main.lua", tone: "muted" },
      { text: "[reset] Soft Reset -> cleared 3 hooks, 1 patch, 1 overlay", tone: "brand" },
      { text: "I/Splyra: reloaded & re-triggered onPackageReady (12 ms)", tone: "amber" },
    ],
  },
  {
    id: "kpm",
    label: "Pure-KPM 代理",
    icon: "kpm",
    lines: [
      { text: "$ ./splyra kpm attach -p com.demo.app --launch", tone: "cyan" },
      { text: "[kpm-proxy] session armed (no LSPosed scope / no target .so)", tone: "brand" },
      { text: '$ ./splyra kpm eval -p com.demo.app \'return Kernel.waitModule("libc.so"):symbol("open")\'', tone: "cyan" },
      { text: "0x7b512a43c0  (remote ELF64 symbol via Kernel.readMem)", tone: "amber" },
    ],
  },
  {
    id: "doctor",
    label: "doctor --json",
    icon: "doctor",
    lines: [
      { text: "$ ./splyra doctor -p com.demo.app --json", tone: "cyan" },
      {
        text: '{"adb":"ok","lsposed":"API 102","scope":true,"abi":"arm64-v8a","ipc":"@splyra_ipc_com.demo.app","summary":{"ok":7,"warn":0,"fail":0}}',
        tone: "lavender",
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
        tone: "lavender",
      },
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
      { text: "[watchdog] JIT & hooks restored cleanly.", tone: "lavender" },
    ],
  },
];

function highlightLuaLine(line: string): React.ReactNode {
  const commentIdx = line.indexOf("--");
  const codePart = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
  const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : "";

  const tokenRegex =
    /("[^"]*"|'[^']*'|\b(?:local|function|end|return|if|then|else|for|in|do|true|false|nil|and|or|not)\b|\b(?:require|Java|Native|Kernel|Dex|Ui|Log|Sys|Il2Cpp|Bundle|onPackageReady|onNativeInit|onPageCreate)\b|\b\d+(?:\.\d+)?\b)/g;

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
      cls = "text-amber-200";
    } else if (/^(local|function|end|return|if|then|else|for|in|do|true|false|nil|and|or|not)$/.test(tok)) {
      cls = "text-sky-300";
    } else if (/^(require|Java|Native|Kernel|Dex|Ui|Log|Sys|Il2Cpp|Bundle|onPackageReady|onNativeInit|onPageCreate)$/.test(tok)) {
      cls = "text-[#F2B8E8]";
    } else if (/^\d/.test(tok)) {
      cls = "text-[#C4B5FD]";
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
      }, 170 * (idx + 1));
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
      }, 160 * (idx + 1));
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
    <div className="rounded-3xl bg-[#16131D] overflow-hidden shadow-xl">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3 bg-[#1E1A28] border-b border-white/[0.06]">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {SCENARIOS.map((s) => {
            const selected = s.id === activeTab;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveTab(s.id)}
                className={`px-3 py-1 rounded-full text-xs font-mono whitespace-nowrap transition-colors ${
                  selected
                    ? "bg-[#5B2B54] text-[#FFD8F5] font-semibold"
                    : "text-slate-400 hover:text-slate-200 hover:bg-white/[0.05]"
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
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-mono text-slate-300 bg-white/[0.06] hover:bg-white/[0.11] transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#F2B8E8]" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "已复制" : "复制"}
          </button>
          <button
            type="button"
            onClick={() => playLines(scenario.logs, scenario.highlightLines)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-mono font-semibold bg-[#F2B8E8] text-[#40143B] hover:brightness-110 transition-all"
          >
            <Play className="w-3 h-3 fill-current" />
            {isPlaying ? "运行中..." : "运行"}
          </button>
        </div>
      </div>

      {/* Split Editor + Terminal */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left Lua Editor */}
        <div className="lg:col-span-6 border-b lg:border-b-0 lg:border-r border-white/[0.06]">
          <div className="px-5 py-2 flex items-center justify-between text-[11px] font-mono text-slate-500">
            <span>{scenario.filename}</span>
            <span>LuaJIT 2.1</span>
          </div>
          <div className="px-3 pb-4 font-mono text-xs sm:text-[13px] leading-6 overflow-x-auto">
            {scenario.code.map((line, idx) => {
              const lineNum = idx + 1;
              const isHighlighted = !customOutput && activeLines.includes(lineNum);
              return (
                <div
                  key={lineNum}
                  className={`flex items-start px-2 rounded-lg transition-colors ${
                    isHighlighted ? "bg-[#F2B8E8]/10" : ""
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
        <div className="lg:col-span-6 flex flex-col justify-between bg-[#110F17]">
          <div>
            <div className="px-5 py-2 flex items-center justify-between text-[11px] font-mono text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-[#F2B8E8]" />
                @splyra_ipc_com.demo.app
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#F2B8E8]/90">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isPlaying ? "bg-amber-300 animate-pulse" : "bg-[#F2B8E8]"
                  }`}
                />
                {isPlaying ? "STREAMING" : "READY"}
              </span>
            </div>

            <div className="px-5 pb-4 font-mono text-xs leading-6 min-h-[220px] space-y-1.5 overflow-x-auto">
              {displayLines.slice(0, visibleLineCount).map((entry, idx) => {
                const color =
                  entry.tone === "cyan"
                    ? "text-sky-300 font-semibold"
                    : entry.tone === "lavender"
                    ? "text-[#C4B5FD]"
                    : entry.tone === "brand"
                    ? "text-[#F2B8E8]"
                    : entry.tone === "amber"
                    ? "text-amber-200"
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
                <div className="inline-block w-2 h-4 bg-[#F2B8E8] animate-pulse align-middle" />
              )}
            </div>
          </div>

          {/* Preset Quick Commands */}
          <div className="px-4 py-3 border-t border-white/[0.06] bg-[#181521] flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-mono text-slate-500 mr-1">指令:</span>
            {PRESETS.map((preset) => {
              const active = customOutput?.id === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePresetClick(preset)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-mono transition-colors ${
                    active
                      ? "bg-[#5B2B54] text-[#FFD8F5]"
                      : "bg-white/[0.05] text-slate-300 hover:bg-white/[0.1] hover:text-white"
                  }`}
                >
                  {preset.icon === "watchdog" && <ShieldAlert className="w-3 h-3 text-rose-400" />}
                  {preset.icon === "kpm" && <ShieldAlert className="w-3 h-3 text-[#F2B8E8]" />}
                  {preset.icon === "doctor" && <Cpu className="w-3 h-3 text-[#C4B5FD]" />}
                  {preset.icon === "eval" && <Zap className="w-3 h-3 text-sky-300" />}
                  {preset.icon === "watch" && <RefreshCw className="w-3 h-3 text-[#F2B8E8]" />}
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
