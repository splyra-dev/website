"use client";

import React, { useEffect, useRef } from "react";

export function DocArticle({ html }: { html: string }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const pres = root.querySelectorAll("pre.shiki");
    pres.forEach((pre) => {
      if (pre.parentElement?.classList.contains("code-block-wrapper")) return;

      const wrapper = document.createElement("div");
      wrapper.className = "code-block-wrapper";

      const codeEl = pre.querySelector("code");
      const langClass = Array.from(pre.classList).find((c) => c.startsWith("language-"));
      const dataLang = pre.getAttribute("data-language") || codeEl?.getAttribute("data-language");
      const lang = (dataLang || (langClass ? langClass.replace("language-", "") : "code")).toUpperCase();

      const header = document.createElement("div");
      header.className = "code-block-header";

      const langBadge = document.createElement("span");
      langBadge.textContent = lang;

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.textContent = "复制";
      copyBtn.className =
        "px-2 py-0.5 rounded border border-slate-700/80 bg-slate-800/70 text-slate-300 hover:text-emerald-400 hover:border-emerald-500/40 transition-colors cursor-pointer";

      copyBtn.addEventListener("click", async () => {
        const text = codeEl?.innerText ?? pre.textContent ?? "";
        try {
          await navigator.clipboard.writeText(text);
          copyBtn.textContent = "已复制 ✓";
          setTimeout(() => {
            copyBtn.textContent = "复制";
          }, 1600);
        } catch {
          copyBtn.textContent = "复制失败";
        }
      });

      header.appendChild(langBadge);
      header.appendChild(copyBtn);

      pre.parentNode?.insertBefore(wrapper, pre);
      wrapper.appendChild(header);
      wrapper.appendChild(pre);
    });
  }, [html]);

  return (
    <div
      ref={containerRef}
      className="splyra-prose"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
