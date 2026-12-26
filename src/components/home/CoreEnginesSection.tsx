"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Cpu, Layers, Gamepad2, SearchCode, Shield } from "lucide-react";

const ENGINES = [
  {
    id: "native",
    title: "Native & 内存",
    module: 'require("Native")',
    href: "/docs/api/native",
    icon: Cpu,
    summary:
      "纯 Zig 驱动 ARM64 / ARM32 / x86_64 / x86。支持 Inline Hook、Flutter/Dart AOT 全寄存器保全 Attach、GOT Hook、JNI Hook、spoofProps 属性伪装、watchWrite/watchRead 与 ELF 转储。",
    snippet: `Native.attach(dartFnAddr, {
    onEnter = function(args, ctx)
        local dsp = ctx:reg("dart_sp") -- x15
        local pp  = ctx:reg("pp")      -- x27 (Object Pool)
        Log.i("[Dart]", tostring(dsp), tostring(pp))
    end,
})`,
  },
  {
    id: "kernel",
    title: "Kernel 内核桥接 (KPM 插件)",
    module: 'require("Kernel")',
    href: "/docs/plugins/kpm",
    icon: Shield,
    summary:
      "由独立扩展 splyra-kpm 提供：支持 Pure-KPM 无注入代理模式（免 LSPosed 作用域 / 免目标 .so 注入）、路径/Maps/FD 伪装、Syscall 追踪/setArgs/traceNet、watchHw (allThreads) 与 watchExit。",
    snippet: `if Kernel.isAvailable() then
    Kernel.hideMaps({ "frida", "lsposed" })
    Kernel.hookSyscall("openat", { match = "su", skip = true, ret = -2 })
    Kernel.traceNet(function(ev) Log.i("[net]", ev.name, ev.args[1]) end)
    Kernel.watchHw(fnAddr, {
        mode = "x",
        allThreads = true,
        once = true,
        setRegs = { x0 = 1, pc = "lr" }, -- 零字节跳过函数体
    }, function(ev) Log.i("[HWBP]", ev.pc, ev.hits) end)
end`,
  },
  {
    id: "java",
    title: "Java Hook & 模糊反射",
    module: 'require("Java")',
    href: "/docs/api/java",
    icon: Layers,
    summary:
      "onPackageReady 直接 Java.use 无需 Java.perform。支持 byte[]/ByteBuffer 全模块直通、inspect 自省、dumpViewTree、Java.choose 堆扫描与 trace。",
    snippet: `local View = Java.use("android.widget.TextView")
local setVis = View:findMethod({
    name = "setVisibility",
    params = { "int" },
    modifiers = "public !static",
    superclass = true,
})
setVis:trace({ args = true, timing = true })
setVis:hook(function(chain) return chain:proceed(0) end)`,
  },
  {
    id: "il2cpp",
    title: "Unity IL2CPP",
    module: 'require("Il2Cpp")',
    href: "/docs/api/il2cpp",
    icon: Gamepad2,
    summary:
      "覆盖 Unity 2018 – Unity 6，纯内存 ELF 解析绕过 linker namespace。支持 dumpCs、堆实例扫描 choose 与无痕 m:mock()。",
    snippet: `Il2Cpp.perform(function()
    Il2Cpp.dumpCs("/data/local/tmp/dump.cs")
    local img = Il2Cpp.image("Assembly-CSharp")
    local Player = img:class("Game", "Player")
    Player:method("get_HP", 0):mock(9999)
    for _, p in ipairs(Il2Cpp.choose(Player, 5)) do
        Log.i("hp=", p:get("hp"))
    end
end)`,
  },
  {
    id: "dex",
    title: "DexKit 2.3.0 & Smali",
    module: 'require("Dex")',
    href: "/docs/api/dex",
    icon: SearchCode,
    summary:
      "Dex.cached 缓存命中零加载 .so；提供 findClasses / findMethods / findFields 全量检索、hookDynamicLoad 拦截与离线 Smali 反汇编。",
    snippet: `local r = Dex.cached("vip_v1", function(d)
    return {
        list = d:findMethods({
            usingStrings = { "vip_fail" },
            returnType = "boolean",
        }),
    }
end)
print(r.list[1]:smali({ maxLines = 40 }))`,
  },
];

const BUILTINS = [
  { name: "Syscall (seccomp-bpf)", href: "/docs/api/utils#1111-syscall-模块-seccomp-bpf-用户态内联-syscall-拦截" },
  { name: "Emu 离线模拟插件", href: "/docs/plugins/emu" },
  { name: "插件与扩展中心", href: "/docs/plugins" },
  { name: "Protobuf", href: "/docs/api/utils#119-protobuf-模块-requireprotobuf" },
  { name: "Crypto (AES / Gzip)", href: "/docs/api/utils#112-crypto-模块-requirecrypto" },
  { name: "Bundle", href: "/docs/api/utils#117-bundle-模块-requirebundle-与多文件-sly-项目" },
  { name: "Fs (Syscall)", href: "/docs/api/utils#113-fs-模块-requirefs" },
  { name: "Json", href: "/docs/api/utils#111-json-模块-requirejson" },
  { name: "Log & Sys", href: "/docs/api/log-sys" },
];

export function CoreEnginesSection() {
  const [activeId, setActiveId] = useState<string>("native");
  const active = ENGINES.find((e) => e.id === activeId) || ENGINES[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
      {/* Left: M3 Selector */}
      <div className="lg:col-span-5 space-y-2">
        {ENGINES.map((eng) => {
          const Icon = eng.icon;
          const selected = eng.id === activeId;
          return (
            <button
              key={eng.id}
              type="button"
              onClick={() => setActiveId(eng.id)}
              className={`w-full text-left p-4 rounded-2xl transition-all flex items-start gap-3.5 ${
                selected
                  ? "bg-elevated shadow-sm"
                  : "hover:bg-elevated/50 opacity-80 hover:opacity-100"
              }`}
            >
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                  selected
                    ? "bg-primaryContainer text-onPrimaryContainer"
                    : "bg-surface text-ink-muted"
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm sm:text-base text-ink-primary">
                    {eng.title}
                  </span>
                  <code className="text-[11px] font-mono text-ink-muted">{eng.module}</code>
                </div>
                <p className="mt-1 text-xs sm:text-sm text-ink-secondary leading-relaxed">
                  {eng.summary}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Right: Single Floating Code Canvas */}
      <div className="lg:col-span-7">
        <div className="rounded-3xl bg-[#16131D] shadow-xl overflow-hidden">
          <div className="px-5 py-3 bg-[#1E1A28] border-b border-white/[0.06] flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
              <span className="w-2 h-2 rounded-full bg-[#F2B8E8]" />
              <span>{active.title}</span>
            </div>
            <Link
              href={active.href}
              className="inline-flex items-center gap-1 text-xs font-mono text-[#F2B8E8] hover:underline"
            >
              模块文档 <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <pre className="p-5 sm:p-6 text-xs sm:text-[13px] font-mono text-slate-200 overflow-x-auto leading-7 min-h-[245px]">
            <code>{active.snippet}</code>
          </pre>
        </div>

        {/* Minimal Built-in Modules Row */}
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-mono text-ink-muted mr-1">零依赖内置模块:</span>
          {BUILTINS.map((b) => (
            <Link
              key={b.name}
              href={b.href}
              className="px-3 py-1 rounded-full bg-elevated hover:bg-primaryContainer hover:text-onPrimaryContainer text-ink-secondary transition-colors font-mono"
            >
              {b.name}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
