import React from "react";
import Link from "next/link";
import { Cpu, Layers, Gamepad2, SearchCode, ArrowUpRight, Shield, FileCode, KeyRound, ScrollText, Terminal } from "lucide-react";

const ENGINES = [
  {
    id: "native",
    title: "Native & 内存引擎",
    module: 'require("Native")',
    href: "/docs/api/native",
    icon: Cpu,
    accent: "text-signal-green border-signal-green/30 bg-signal-green/10",
    summary:
      "纯 Zig 引擎，覆盖 ARM64 / ARM32 / x86_64 / x86。支持 Inline Hook、寄存器级 Native.attach、GOT Hook、IDA 特征码扫描、MemoryPatch 与 Native.hookRegisterNatives。",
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
    title: "Java Hook 与模糊反射",
    module: 'require("Java")',
    href: "/docs/api/java",
    icon: Layers,
    accent: "text-signal-cyan border-signal-cyan/30 bg-signal-cyan/10",
    summary:
      "基于 LibXposed API 101/102：onPackageReady 直接 Java.use 无需 Java.perform。`.` 访问 Java 世界、`:` 调用 Splyra 元能力，支持 chain:proceed()、反内联与继承链检索。",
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
    title: "Unity IL2CPP 运行时",
    module: 'require("Il2Cpp")',
    href: "/docs/api/il2cpp",
    icon: Gamepad2,
    accent: "text-signal-amber border-signal-amber/30 bg-signal-amber/10",
    summary:
      "支持 Unity 2018 – Unity 6，纯内存 ELF 解析绕过 linker namespace。提供 Il2Cpp.perform、assemblies、image、class、堆实例扫描 choose 与 dumpCs 一键导出。",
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
    title: "DexKit 2.3.0 & 离线 Smali",
    module: 'require("Dex") / Java.dex',
    href: "/docs/api/dex",
    icon: SearchCode,
    accent: "text-signal-green border-signal-green/30 bg-signal-green/10",
    summary:
      "严格惰性加载 libdexkit.so。Dex.cached 绑定版本指纹与字节码哈希，热启动零扫描不加载 .so；支持离线 Dalvik Smali 反汇编与交叉引用。",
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
  { name: "Bundle", desc: "mmap 挂载 .sly · loadDex / loadSo", icon: FileCode, href: "/docs/api/utils#117-bundle-模块-requirebundle-与多文件-sly-项目" },
  { name: "Fs", desc: "直连 Linux Syscall · 免疫 libc Hook 递归", icon: Shield, href: "/docs/api/utils#113-fs-模块-requirefs" },
  { name: "Crypto", desc: "AES-CBC/GCM · HMAC · SHA · Base64", icon: KeyRound, href: "/docs/api/utils#112-crypto-模块-requirecrypto" },
  { name: "Json", desc: "纯 Zig 编解码 · Json.null / array()", icon: Terminal, href: "/docs/api/utils#111-json-模块-requirejson" },
  { name: "Log / Sys", desc: "16MB 会话日志 · Sys.onMain 主线程调度", icon: ScrollText, href: "/docs/api/log-sys" },
];

export function CoreEnginesSection() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-signal-cyan mb-2">
            Core Instrumentation Matrix
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink-primary">
            四大核心引擎，全栈覆盖 Android 逆向场景
          </h2>
        </div>
        <Link
          href="/docs/api"
          className="inline-flex items-center gap-1.5 text-sm font-mono text-signal-green hover:underline shrink-0"
        >
          浏览全部 11 章 API 文档 <ArrowUpRight className="w-4 h-4" />
        </Link>
      </div>

      {/* 4 Core Engine Bento Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {ENGINES.map((eng) => {
          const Icon = eng.icon;
          return (
            <div
              key={eng.id}
              className="group rounded-2xl border border-borderSubtle bg-surface hover:border-borderStrong transition-all flex flex-col justify-between overflow-hidden"
            >
              <div className="p-6">
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${eng.accent}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-ink-primary">{eng.title}</h3>
                      <code className="text-xs font-mono text-ink-muted">{eng.module}</code>
                    </div>
                  </div>
                  <Link
                    href={eng.href}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-borderSubtle bg-elevated text-xs font-mono text-ink-secondary hover:text-signal-cyan hover:border-signal-cyan/40 transition-colors"
                  >
                    文档 <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <p className="text-sm text-ink-secondary leading-relaxed">{eng.summary}</p>
              </div>

              <div className="px-6 pb-6">
                <pre className="p-4 rounded-xl bg-[#0A0E14] border border-slate-800/90 text-xs font-mono text-slate-200 overflow-x-auto leading-6">
                  <code>{eng.snippet}</code>
                </pre>
              </div>
            </div>
          );
        })}
      </div>

      {/* Built-in Utility Modules Strip */}
      <div className="mt-6 p-5 rounded-2xl border border-borderSubtle bg-surface/80">
        <div className="text-xs font-mono text-ink-muted uppercase tracking-wider mb-3">
          零外部依赖内置 Zig 实用模块
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {BUILTINS.map((b) => {
            const Icon = b.icon;
            return (
              <Link
                key={b.name}
                href={b.href}
                className="p-3 rounded-xl border border-borderSubtle bg-elevated/40 hover:border-signal-green/40 transition-colors flex items-start gap-2.5"
              >
                <Icon className="w-4 h-4 text-signal-green shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-mono font-bold text-ink-primary">{b.name}</div>
                  <div className="text-xs text-ink-secondary mt-0.5 leading-snug">{b.desc}</div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
