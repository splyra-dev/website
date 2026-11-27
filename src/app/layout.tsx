import type { Metadata } from "next";
import "@fontsource/space-grotesk/500.css";
import "@fontsource/space-grotesk/700.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/700.css";
import "./globals.css";
import { SITE_CONFIG } from "@/lib/site";
import { ThemeProvider } from "@/components/ThemeProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SearchModal } from "@/components/SearchModal";

export const metadata: Metadata = {
  title: {
    default: SITE_CONFIG.title,
    template: "%s | Splyra",
  },
  description: SITE_CONFIG.description,
  keywords: [
    "Splyra",
    "Android Hook",
    "Xposed",
    "LSPosed",
    "LibXposed API 102",
    "LuaJIT",
    "Zig",
    "DexKit",
    "Il2Cpp",
    "Android 逆向",
  ],
  openGraph: {
    title: SITE_CONFIG.title,
    description: SITE_CONFIG.description,
    type: "website",
    locale: "zh_CN",
    siteName: SITE_CONFIG.name,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_CONFIG.title,
    description: SITE_CONFIG.description,
  },
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('splyra-theme');
    if (saved === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {
    document.documentElement.classList.add('dark');
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen flex flex-col font-sans antialiased bg-canvas text-ink-primary selection:bg-signal-green/25 selection:text-ink-primary">
        <ThemeProvider>
          <Navbar />
          <SearchModal />
          <div className="flex-1 flex flex-col">{children}</div>
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  );
}
