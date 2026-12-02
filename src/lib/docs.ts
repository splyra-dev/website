import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import GithubSlugger from "github-slugger";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeShiki from "@shikijs/rehype";
import rehypeStringify from "rehype-stringify";

const DOCS_ROOT = path.join(process.cwd(), "content", "docs");

export interface TocHeading {
  id: string;
  text: string;
  level: number;
}

export interface ParsedDoc {
  slug: string[];
  href: string;
  title: string;
  description: string;
  badge?: string;
  html: string;
  headings: TocHeading[];
}

function walkMarkdownFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  let results: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results = results.concat(walkMarkdownFiles(full));
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      results.push(full);
    }
  }
  return results;
}

export function getAllDocSlugs(): string[][] {
  return walkMarkdownFiles(DOCS_ROOT).map((filePath) => {
    const rel = path.relative(DOCS_ROOT, filePath).replace(/\\/g, "/");
    return rel.replace(/\.md$/, "").split("/");
  });
}

function extractHeadings(markdown: string): TocHeading[] {
  const slugger = new GithubSlugger();
  const headings: TocHeading[] = [];
  const lines = markdown.split(/\r?\n/);
  let inCodeFence = false;

  for (const line of lines) {
    if (/^```/.test(line.trim())) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) continue;

    const match = /^(#{1,3})\s+(.+)$/.exec(line);
    if (!match) continue;
    const level = match[1].length;
    const rawText = match[2]
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/\s+#*$/, "")
      .trim();
    const id = slugger.slug(rawText);
    if (level >= 2 && level <= 3) {
      headings.push({ id, text: rawText, level });
    }
  }
  return headings;
}

// Normalize opening code fences without language hints (line-by-line so closing ``` is preserved)
function normalizeCodeFences(markdown: string): string {
  const lines = markdown.split(/\r?\n/);
  let inFence = false;
  return lines
    .map((line) => {
      const m = /^(\s*```)([a-zA-Z0-9_-]*)\s*$/.exec(line);
      if (m) {
        if (!inFence) {
          inFence = true;
          return m[2] ? line : `${m[1]}text`;
        }
        inFence = false;
        return m[1];
      }
      return line;
    })
    .join("\n");
}

export async function getDocBySlug(slug: string[]): Promise<ParsedDoc | null> {
  const relPath = slug.join("/") + ".md";
  const filePath = path.join(DOCS_ROOT, relPath);
  if (!fs.existsSync(filePath)) {
    return null;
  }

  const raw = fs.readFileSync(filePath, "utf8");
  const { data, content } = matter(raw);
  // Strip leading Markdown H1 because the page header already renders doc.title as <h1>
  const contentWithoutH1 = content.replace(/^\s*#\s+[^\r\n]+\r?\n*/, "");
  const normalized = normalizeCodeFences(contentWithoutH1);
  const headings = extractHeadings(normalized);

  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeSlug)
    .use(rehypeAutolinkHeadings, {
      behavior: "append",
      properties: {
        className: ["doc-heading-anchor"],
        ariaLabel: "定位到此小节",
      },
    })
    .use(rehypeShiki, {
      theme: "github-dark-default",
      addLanguageClass: true,
      defaultLanguage: "text",
      fallbackLanguage: "text",
      langs: ["lua", "bash", "json", "xml", "yaml", "ini"],
    })
    .use(rehypeStringify, { allowDangerousHtml: true })
    .process(normalized);

  return {
    slug,
    href: `/docs/${slug.join("/")}`,
    title: (data.title as string) || slug[slug.length - 1],
    description: (data.description as string) || "",
    badge: data.badge as string | undefined,
    html: String(file),
    headings,
  };
}
