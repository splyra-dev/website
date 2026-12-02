"use client";

import React, { useState } from "react";
import { Terminal, Smartphone, PackageCheck, Code2 } from "lucide-react";
import { HeroPlayground } from "./HeroPlayground";
import { UiPreviewSection } from "./UiPreviewSection";
import { BuildPipelineSection } from "./BuildPipelineSection";
import { CoreEnginesSection } from "./CoreEnginesSection";

type LabId = "playground" | "ui" | "build" | "engines";

const LAB_TABS: { id: LabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "playground", label: "热注入演练", icon: Terminal },
  { id: "ui", label: "零权限 UI 预览", icon: Smartphone },
  { id: "build", label: "独立 APK 构建", icon: PackageCheck },
  { id: "engines", label: "核心引擎代码", icon: Code2 },
];

export function InteractiveLabSection() {
  const [activeLab, setActiveLab] = useState<LabId>("playground");

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20 sm:pb-24">
      {/* Header + M3 Segmented Pill Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-brand mb-2">
            Interactive Workbench
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink-primary">
            按需切换体验 Splyra 核心工作流
          </h2>
        </div>

        <div
          className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-full bg-surface self-start"
          role="tablist"
          aria-label="Splyra 交互实验室"
        >
          {LAB_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeLab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveLab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-all ${
                  active
                    ? "bg-primaryContainer text-onPrimaryContainer font-semibold shadow-sm"
                    : "text-ink-secondary hover:text-ink-primary hover:bg-elevated/70"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Unified Calm M3 Surface Container */}
      <div className="p-5 sm:p-8 rounded-[32px] bg-surface">
        {activeLab === "playground" && <HeroPlayground />}
        {activeLab === "ui" && <UiPreviewSection />}
        {activeLab === "build" && <BuildPipelineSection />}
        {activeLab === "engines" && <CoreEnginesSection />}
      </div>
    </section>
  );
}
