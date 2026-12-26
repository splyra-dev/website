---
title: "原生插件 C ABI v1 与 Host Sandbox"
description: "splyra_plugin.h C ABI v1 懒加载与安全降级规范、免目标进程的 Host Sandbox 宿主本地实验室及 splyra plugin / sandbox 管理工作流。"
badge: "Plugin · ABI v1"
---
### 11.10 原生插件 C ABI v1 与宿主实验室 (`Host Sandbox`)

为了让重型扩展能力（`Emu` / `Ebpf` / `Trace` 等）在独立仓库编译并按需接入而**不重复链接 LuaJIT**，Splyra 提供稳定 C99 ABI（`splyra_plugin.h`，`SPLYRA_PLUGIN_ABI_VERSION = 1`）：

- **懒加载与安全降级**：引擎在 `package.preload` 注册常见插件（`"Emu"`、`"Ebpf"`、`"Trace"`），首次 `require("<Name>")` 时按「用户导入目录 (`files/plugins/<abi>/libsplyra_<mod>.so`) → 包内捆绑 `.sly` libs → App `nativeLibraryDir`」顺序 `dlopen(..., RTLD_LOCAL | RTLD_NOW)` 并调用 `splyra_plugin_init(L, host, mod_name)`。若未安装 `.so`，返回一个降级桩表（`isAvailable()` 返回 `false`，任意方法调用返回 `nil, "plugin '<name>' not installed"`），绝不抛出崩溃。
- **插件生命周期与句柄集成**：插件通过 `SplyraHostApi` 共享宿主 `lua_*`、`log_msg`、`lock_lua/unlock_lua`、`push_ptr/try_read_ptr`、`try_read_bytes/free_bytes`、`register_reset_cb` 与 `register_handle`，在 `Splyra.reset()` 时自动逆序触发插件重置回调。
- **Host Sandbox（宿主本地实验室）**：在项目 `splyra.json` 中配置 `"mode": "sandbox"`（或在「新建项目」选择「本地实验室 / Host Sandbox」模板，或在编辑器右上菜单选择「本地沙箱运行」），即可直接在 Splyra 宿主进程内执行 Lua 脚本与 REPL 表达式（`runtimeMode() == "sandbox"`）。该模式**不依赖 LSPosed 或目标应用进程**，开放 `Sys`/`Log`/`Json`/`Crypto`/`Fs`/`Protobuf`/`Bundle`/`Kernel` 与原生插件模块，并自动向当前宿主 UID 签发 KPM Token（若 Root + `splyra_bridge.kpm` 可用）。

- **插件管理（App 页面 & CLI）**：
  - **App 内管理**：进入「设置 → 原生插件」，在独立管理页查看 `ABI v1` 兼容状态与已安装插件（含版本与来源），未安装 `Emu` 等官方扩展时可一键跳转对应 GitHub Releases 页面下载，并直接导入 `.so` 或含 `.so` 的 `.zip` 发行包。
  - **CLI 管理**：`./splyra plugin list` 列出设备端已安装插件及官方扩展；`./splyra plugin install emu`（自动从 `splyra-dev/splyra-emu` Releases 下载校验并推送安装，亦支持传入本地 `.so` / `.zip` 路径）；`./splyra plugin remove emu` 移除已导入插件。
- **官方 `Emu` 插件 (`splyra-emu`)**：独立以 `libsplyra_emu.so` 外部导入分发（基于 Unicorn ARM64），免目标注入即可在 Host Sandbox 中模拟运行 `.so`：支持 `Emu.new("arm64")`、`alloc`/`map`/`read`/`write`/`reg`/`setReg`/`run`、`loadElf`/`loadElfFile`、`stubImport`（固定返回或 Lua 回调）、`symbol`/`call`。详细 API 与发布包见 `splyra-dev/splyra-emu`（`Stage 4` 稳定并打 tag 后主仓将同步 `Emu` 类型存根）。

```lua
local Emu = require("Emu")
print("mode=", Splyra.runtimeMode(), "emu=", Emu.isAvailable())
for _, p in ipairs(Splyra.plugins()) do
    print(p.moduleName, p.installed, p.version, p.source)
end
```

---

> **扩展阅读**：官方首个基于 C ABI v1 的 ARM64 离线模拟插件请查阅 [Emu ARM64 离线模拟插件](/docs/plugins/emu)；`sandbox` / `plugin` CLI 参数说明请查阅 [splyra CLI 参考](/docs/cli)。
