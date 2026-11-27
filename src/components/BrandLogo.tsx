import React from "react";

export function BrandLogo({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <img
      src="/logo.png"
      alt="Splyra"
      width={64}
      height={64}
      className={`object-contain select-none drop-shadow-[0_0_10px_rgba(223,158,212,0.28)] ${className}`}
    />
  );
}
