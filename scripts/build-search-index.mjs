import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import GithubSlugger from "github-slugger";

const ROOT = process.cwd();
const DOCS_DIR = path.join(ROOT, "content", "docs");
const OUT_PATH = path.join(ROOT, "public", "search-index.json");

function walkMarkdown(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  let files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files = files.concat(walkMarkdown(full));
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      files.push(full);
    }
  }
  return files;
}

function stripMarkdown(md) {
  return md
    .replace(/```[\s\S]*?```/g, (block) => {
      return block.replace(/```[a-zA-Z0-9_-]*\n?/g, " ").replace(/```/g, " ");
    })
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_~>|]/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function toDocUrl(filePath) {
  const rel = path.relative(DOCS_DIR, filePath).replace(/\\/g, "/");
  const withoutExt = rel.replace(/\.md$/, "");
  return `/docs/${withoutExt}`;
}

function buildIndex() {
  const files = walkMarkdown(DOCS_DIR);
  const records = [];

  for (const file of files) {
    const raw = fs.readFileSync(file, "utf8");
    const { data, content } = matter(raw);
    const url = toDocUrl(file);
    const pageTitle = data.title || path.basename(file, ".md");
    const category = data.badge || "Docs";
    const description = data.description || "";

    const slugger = new GithubSlugger();
    const lines = content.split(/\r?\n/);

    let currentHeading = pageTitle;
    let currentAnchor = "";
    let buffer = [];

    const flush = () => {
      const text = stripMarkdown(buffer.join("\n"));
      if (!text && currentAnchor === "") return;
      records.push({
        id: currentAnchor ? `${url}#${currentAnchor}` : url,
        url: currentAnchor ? `${url}#${currentAnchor}` : url,
        pageTitle,
        heading: currentHeading,
        category,
        snippet: (text || description).slice(0, 220),
        content: `${pageTitle} ${currentHeading} ${description} ${text}`.slice(0, 4000),
      });
    };

    for (const line of lines) {
      const m = /^(#{1,3})\s+(.+)$/.exec(line);
      if (m) {
        flush();
        buffer = [];
        const rawHeading = m[2]
          .replace(/`([^`]+)`/g, "$1")
          .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
          .trim();
        currentHeading = rawHeading;
        currentAnchor = slugger.slug(rawHeading);
      } else {
        buffer.push(line);
      }
    }
    flush();
  }

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(records), "utf8");
  console.log(`Generated search index with ${records.length} entries -> public/search-index.json`);
}

buildIndex();
