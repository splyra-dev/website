import type { Config } from "tailwindcss";
import typography from "@tailwindcss/typography";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "rgb(var(--bg-canvas) / <alpha-value>)",
        surface: "rgb(var(--bg-surface) / <alpha-value>)",
        elevated: "rgb(var(--bg-elevated) / <alpha-value>)",
        codebg: "rgb(var(--bg-code) / <alpha-value>)",
        borderSubtle: "var(--border-subtle)",
        borderStrong: "var(--border-strong)",
        brand: "rgb(var(--accent-primary) / <alpha-value>)",
        onBrand: "rgb(var(--on-primary) / <alpha-value>)",
        primaryContainer: "rgb(var(--primary-container) / <alpha-value>)",
        onPrimaryContainer: "rgb(var(--on-primary-container) / <alpha-value>)",
        ink: {
          primary: "rgb(var(--text-primary) / <alpha-value>)",
          secondary: "rgb(var(--text-secondary) / <alpha-value>)",
          muted: "rgb(var(--text-muted) / <alpha-value>)",
        },
        signal: {
          green: "rgb(var(--accent-green) / <alpha-value>)",
          cyan: "rgb(var(--accent-cyan) / <alpha-value>)",
          amber: "rgb(var(--accent-amber) / <alpha-value>)",
        },
      },
      fontFamily: {
        display: [
          '"Space Grotesk"',
          '"PingFang SC"',
          '"Noto Sans SC"',
          '"Hiragino Sans GB"',
          '"Microsoft YaHei"',
          "sans-serif",
        ],
        sans: [
          '"Space Grotesk"',
          '"PingFang SC"',
          '"Noto Sans SC"',
          '"Hiragino Sans GB"',
          '"Microsoft YaHei"',
          "system-ui",
          "sans-serif",
        ],
        mono: [
          '"JetBrains Mono"',
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Monaco",
          "Consolas",
          "monospace",
        ],
      },
      animation: {
        "pulse-slow": "pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      },
    },
  },
  plugins: [typography],
};

export default config;
