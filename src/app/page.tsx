import React from "react";
import { HeroSection } from "@/components/home/HeroSection";
import { ValueHighlights } from "@/components/home/ValueHighlights";
import { InteractiveLabSection } from "@/components/home/InteractiveLabSection";
import { CommunityDownloadSection } from "@/components/home/CommunityDownloadSection";

export default function HomePage() {
  return (
    <main className="flex-1">
      <HeroSection />
      <ValueHighlights />
      <InteractiveLabSection />
      <CommunityDownloadSection />
    </main>
  );
}
