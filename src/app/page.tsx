import React from "react";
import { HeroSection } from "@/components/home/HeroSection";
import { SignalStrip } from "@/components/home/SignalStrip";
import { CoreEnginesSection } from "@/components/home/CoreEnginesSection";
import { UiPreviewSection } from "@/components/home/UiPreviewSection";
import { BuildPipelineSection } from "@/components/home/BuildPipelineSection";
import { ComparisonSection } from "@/components/home/ComparisonSection";

export default function HomePage() {
  return (
    <main className="flex-1">
      <HeroSection />
      <SignalStrip />
      <CoreEnginesSection />
      <UiPreviewSection />
      <BuildPipelineSection />
      <ComparisonSection />
    </main>
  );
}
