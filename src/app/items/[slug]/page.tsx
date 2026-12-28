import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Award, Code2, ExternalLink, FileText } from "lucide-react";
import { AnimatedBackdrop } from "@/components/AnimatedBackdrop";
import { MediaPlayer } from "@/components/MediaPlayer";
import { Cursor } from "@/components/ui/Cursor";
import { getItemBySlug, getPublicSiteData } from "@/lib/db";
import {
  categoryLabel,
  getVideoPosterFallback,
  parseVideoSource,
  projectStatusMeta,
} from "@/lib/video";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = await getItemBySlug(slug);
  if (!item) return { title: "Item Not Found" };
  return {
    title: `${item.title} — ${categoryLabel(item.category)}`,
    description: item.subtitle || item.description.slice(0, 160),
    openGraph: {
      title: item.title,
      description: item.subtitle || item.description.slice(0, 160),
      images: item.coverUrl ? [item.coverUrl] : undefined,
    },
  };
}

export default async function ItemDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [item, siteData] = await Promise.all([
    getItemBySlug(slug),
    getPublicSiteData(),
  ]);

  if (!item) notFound();

  const videoSource = parseVideoSource(item.videoUrl);
  const showVideo = item.category === "video" || videoSource.kind !== "none";
  const allImages = Array.from(
    new Set([item.coverUrl, ...item.gallery].filter(Boolean))
  );
  const statusMeta = projectStatusMeta(item.projectStatus);

  return (
    <div className="relative min-h-screen bg-[#070709] text-[#f4f3ef]">
      <AnimatedBackdrop />
      <Cursor />
      <header className="border-b border-white/8 bg-[#070709]/80 backdrop-blur-md sticky top-0 z-30">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] text-zinc-300 transition hover:text-[#e8a855]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to {siteData.profile.brandName}
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e8a855]/30 bg-[#e8a855]/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#f2c482]">
            {item.category === "achievement" ? (
              <Award className="h-3 w-3" />
            ) : item.category === "certificate" ? (
              <FileText className="h-3 w-3" />
            ) : null}
            {categoryLabel(item.category)}
          </span>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-5xl px-5 py-12 sm:px-6 sm:py-16 space-y-10">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            {(item.dateLabel || item.year) && (
              <span className="font-mono text-xs text-zinc-400">
                {item.dateLabel || item.year}
              </span>
            )}
            {item.category === "project" && (
              <span
                className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${statusMeta.tone}`}
              >
                {statusMeta.label}
              </span>
            )}
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight leading-tight">
            {item.title}
          </h1>
          {item.subtitle && (
            <p className="max-w-3xl text-base sm:text-lg text-zinc-300 leading-relaxed">
              {item.subtitle}
            </p>
          )}
        </div>

        {showVideo ? (
          <div
            className={
              item.videoAspect === "9:16" ? "mx-auto max-w-[400px]" : "w-full"
            }
          >
            <MediaPlayer
              videoUrl={item.videoUrl}
              posterUrl={getVideoPosterFallback(item.coverUrl, item.videoUrl)}
              title={item.title}
              aspect={item.videoAspect}
            />
          </div>
        ) : allImages.length > 0 ? (
          <div className="space-y-5">
            {allImages.map((imgUrl, idx) => (
              <div
                key={`${imgUrl}-${idx}`}
                className="overflow-hidden rounded-2xl border border-white/10 bg-black"
              >
                <img
                  src={imgUrl}
                  alt={`${item.title} ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[75vh] object-contain mx-auto"
                />
              </div>
            ))}
          </div>
        ) : null}

        <div className="grid gap-10 lg:grid-cols-[1.55fr_1fr] pt-4">
          <div className="space-y-6">
            {item.description && (
              <div className="space-y-4 text-base leading-relaxed text-zinc-300">
                {item.description
                  .split(/\n{2,}/)
                  .filter(Boolean)
                  .map((p, i) => (
                    <p key={i} className="whitespace-pre-line">
                      {p}
                    </p>
                  ))}
              </div>
            )}

            {item.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {item.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1 font-mono text-xs text-zinc-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          <aside className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 space-y-5 h-fit">
            <dl className="divide-y divide-white/8 text-sm">
              {item.client && (
                <div className="flex justify-between gap-4 py-3 first:pt-0">
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                    Client
                  </dt>
                  <dd className="text-right text-zinc-200">{item.client}</dd>
                </div>
              )}
              {item.issuer && (
                <div className="flex justify-between gap-4 py-3 first:pt-0">
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                    Issuer
                  </dt>
                  <dd className="text-right text-zinc-200">{item.issuer}</dd>
                </div>
              )}
              {item.role && (
                <div className="flex justify-between gap-4 py-3 first:pt-0">
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                    Role
                  </dt>
                  <dd className="text-right text-zinc-200">{item.role}</dd>
                </div>
              )}
              {item.videoDuration && (
                <div className="flex justify-between gap-4 py-3 first:pt-0">
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                    Runtime
                  </dt>
                  <dd className="text-right font-mono text-[#e8a855]">
                    {item.videoDuration}
                  </dd>
                </div>
              )}
              {item.metrics && (
                <div className="flex justify-between gap-4 py-3 first:pt-0">
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                    Highlight
                  </dt>
                  <dd className="text-right text-zinc-200">{item.metrics}</dd>
                </div>
              )}
            </dl>

            <div className="flex flex-col gap-2.5 pt-2">
              {item.externalUrl && item.category !== "certificate" && (
                <a
                  href={item.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#e8a855] px-4 py-2.5 text-sm font-medium text-[#09090b] transition hover:bg-[#f5c98a]"
                >
                  {item.category === "achievement"
                    ? "View Verification"
                    : "Open Live Link"}
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
              {item.repoUrl && (
                <a
                  href={item.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-zinc-100 transition hover:border-white/30"
                >
                  <Code2 className="h-4 w-4" />
                  Source Code
                </a>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
