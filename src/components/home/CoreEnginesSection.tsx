"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Cpu, Layers, Gamepad2, SearchCode } from "lucide-react";

const ENGINES = [
  {
    id: "native",
    title: "Native & 内存",
    module: 'require("Native")',
    href: "/docs/api/native",
    icon: Cpu,
    summary:
      "纯 Zig 驱动 ARM64 / ARM32 / x86_64 / x86。支持 Inline Hook、寄存器级 Native.attach、GOT Hook、特征码扫描与 hookRegisterNatives。",
    snippet: `Native.attach("libc.so", "strcmp", {
    onEnter = function(args, ctx)
        ctx.s1 = args:cstr(0) -- 0-indexed
    end,
    onLeave = function(retval, ctx)
        if ctx.s1 == "secret" then retval:replace(0) end
    end,
})`,
  },
  {
    id: "java",
    title: "Java Hook & 模糊反射",
    module: 'require("Java")',
    href: "/docs/api/java",
    icon: Layers,
    summary:
      "onPackageReady 直接 Java.use 无需 Java.perform。`.` 访问 Java 成员、`:` 调用引擎元能力，支持链式拦截、反内联与继承链检索。",
    snippet: `local View = Java.use("android.widget.TextView")
local setVis = View:findMethod({
    name = "setVisibility",
    params = { "int" },
    modifiers = "public !static",
    superclass = true,
})
setVis:deoptimize()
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
      "惰性加载 libdexkit.so。Dex.cached 版本感知磁盘缓存命中后热启动零加载 .so；支持离线 Dalvik Smali 反汇编与交叉引用。",
    snippet: `local r = Dex.cached("vip_v1", function(d)
    return {
        m = d:findMethod({
            usingStrings = { "vip_fail" },
            returnType = "boolean",
        }),
    }
end)
print(r.m:smali({ maxLines = 40 }))`,
  },
];

const BUILTINS = [
  { name: "Bundle", href: "/docs/api/utils#117-bundle-模块-requirebundle-与多文件-sly-项目" },
  { name: "Fs (Syscall)", href: "/docs/api/utils#113-fs-模块-requirefs" },
  { name: "Crypto", href: "/docs/api/utils#112-crypto-模块-requirecrypto" },
  { name: "Json", href: "/docs/api/utils#111-json-模块-requirejson" },
  { name: "Log & Sys", href: "/docs/api/log-sys" },
];

export function CoreEnginesSection() {
  const [activeId, setActiveId] = useState<string>("native");
  const active = ENGINES.find((e) => e.id === activeId) || ENGINES[0];

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-20 sm:py-24">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-brand mb-2">
            Core Capabilities
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink-primary">
            四大核心引擎，按需取用
          </h2>
        </div>
        <Link
          href="/docs/api"
          className="inline-flex items-center gap-1 text-sm font-mono text-signal-cyan hover:underline shrink-0"
        >
          查看全部 API <ArrowUpRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Sleek Tabbed Showcase — replaces 9 rigid cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Interactive Capability Selector */}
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
                    ? "bg-surface shadow-lg border-l-2 border-l-brand"
                    : "hover:bg-surface/60 opacity-75 hover:opacity-100"
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                    selected ? "bg-brand/15 text-brand" : "bg-elevated text-ink-muted"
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
          <div className="rounded-3xl bg-[#100E18] border border-white/[0.08] shadow-2xl overflow-hidden">
            <div className="px-5 py-3 bg-[#151320]/90 border-b border-white/[0.06] flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
                <span className="w-2 h-2 rounded-full bg-[#DF9ED4]" />
                <span>{active.title}</span>
              </div>
              <Link
                href={active.href}
                className="inline-flex items-center gap-1 text-xs font-mono text-[#8CD4FF] hover:underline"
              >
                模块文档 <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <pre className="p-5 sm:p-6 text-xs sm:text-[13px] font-mono text-slate-200 overflow-x-auto leading-7 min-h-[250px]">
              <code>{active.snippet}</code>
            </pre>
          </div>

          {/* Minimal Built-in Modules Row */}
          <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono text-ink-muted mr-1">零依赖内置模块:</span>
            {BUILTINS.map((b) => (
              <Link
                key={b.name}
                href={b.href}
                className="px-3 py-1 rounded-full bg-surface hover:bg-elevated text-ink-secondary hover:text-brand transition-colors font-mono"
              >
                {b.name}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
