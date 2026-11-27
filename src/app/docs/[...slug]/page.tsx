import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllDocSlugs, getDocBySlug } from "@/lib/docs";
import { getPrevNextDoc } from "@/lib/docs-nav";
import { DocArticle } from "@/components/docs/DocArticle";
import { TableOfContents } from "@/components/docs/TableOfContents";
import { DocPager } from "@/components/docs/DocPager";

export async function generateStaticParams() {
  return getAllDocSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const doc = await getDocBySlug(slug);
  if (!doc) return { title: "未找到文档" };
  return {
    title: doc.title,
    description: doc.description,
  };
}

export default async function DocDetailPage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const doc = await getDocBySlug(slug);
  if (!doc) notFound();

  const { prev, next } = getPrevNextDoc(doc.href);

  return (
    <div className="flex gap-10 items-start">
      <article className="flex-1 min-w-0 max-w-4xl">
        <header className="mb-8 pb-6 border-b border-borderSubtle">
          {doc.badge && (
            <div className="inline-flex items-center px-2.5 py-0.5 rounded-full border border-signal-green/30 bg-signal-green/10 text-signal-green text-[11px] font-mono mb-3">
              {doc.badge}
            </div>
          )}
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink-primary">
            {doc.title}
          </h1>
          {doc.description && (
            <p className="mt-3 text-base text-ink-secondary leading-relaxed">
              {doc.description}
            </p>
          )}
        </header>

        <DocArticle html={doc.html} />
        <DocPager prev={prev} next={next} />
      </article>

      <TableOfContents headings={doc.headings} />
    </div>
  );
}
