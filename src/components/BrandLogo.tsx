import React from "react";

export function BrandLogo({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="14" fill="#0A0E14" />
      <rect
        x="2.5"
        y="2.5"
        width="59"
        height="59"
        rx="12"
        stroke="currentColor"
        className="text-signal-green/45"
        strokeWidth="2"
      />
      <path
        d="M44 18.5H25.5C21.358 18.5 18 21.858 18 26C18 30.142 21.358 33.5 25.5 33.5H38.5C42.642 33.5 46 36.858 46 41C46 45.142 42.642 48.5 38.5 48.5H19"
        stroke="#3FB950"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 32H20.5L24.5 24.5L29.5 39.5L34 28L37.5 32H52"
        stroke="#38BDF8"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
