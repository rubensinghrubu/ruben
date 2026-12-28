"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, Save, Star, Trash2, X } from "lucide-react";
import type {
  ItemCategory,
  ItemStatus,
  PortfolioItem,
  ProjectStatus,
  VideoAspect,
} from "@/lib/types";
import { MediaPlayer } from "@/components/MediaPlayer";
import {
  isGooglePhotosShareUrl,
  normalizeImageUrl,
  parseVideoSource,
} from "@/lib/video";
import { slugify } from "@/lib/validation";
import { MediaUploader } from "./MediaUploader";

export type ItemFormValues = {
  id?: string;
  slug: string;
  category: ItemCategory;
  title: string;
  subtitle: string;
  description: string;
  coverUrl: string;
  videoUrl: string;
  videoAspect: VideoAspect;
  videoDuration: string;
  gallery: string[];
  tagsText: string;
  year: string;
  dateLabel: string;
  featured: boolean;
  status: ItemStatus;
  externalUrl: string;
  repoUrl: string;
  client: string;
  role: string;
  issuer: string;
  projectStatus: ProjectStatus;
  metrics: string;
};

interface ItemEditorModalProps {
  open: boolean;
  initialItem: PortfolioItem | null;
  defaultCategory: ItemCategory;
  clientBlobEnabled: boolean;
  onClose: () => void;
  onSave: (payload: Record<string, unknown>, id?: string) => Promise<void>;
}

const CATEGORIES: Array<{ value: ItemCategory; label: string }> = [
  { value: "project", label: "Project (Web / App)" },
  { value: "achievement", label: "Achievement (Win / Award)" },
  { value: "certificate", label: "Certificate / Credential" },
  { value: "work", label: "Work / Case Study" },
  { value: "video", label: "Side Quest (Edit / Reel)" },
];

function buildInitial(
  item: PortfolioItem | null,
  defaultCategory: ItemCategory
): ItemFormValues {
  if (item) {
    return {
      id: item.id,
      slug: item.slug,
      category: item.category,
      title: item.title,
      subtitle: item.subtitle,
      description: item.description,
      coverUrl: item.coverUrl,
      videoUrl: item.videoUrl,
      videoAspect: item.videoAspect || "16:9",
      videoDuration: item.videoDuration,
      gallery: item.gallery || [],
      tagsText: (item.tags || []).join(", "),
      year: item.year,
      dateLabel: item.dateLabel,
      featured: item.featured,
      status: item.status,
      externalUrl: item.externalUrl,
      repoUrl: item.repoUrl,
      client: item.client,
      role: item.role,
      issuer: item.issuer,
      projectStatus: item.projectStatus || "live",
      metrics: item.metrics,
    };
  }
  return {
    slug: "",
    category: defaultCategory,
    title: "",
    subtitle: "",
    description: "",
    coverUrl: "",
    videoUrl: "",
    videoAspect: "16:9",
    videoDuration: "",
    gallery: [],
    tagsText: "",
    year: String(new Date().getFullYear()),
    dateLabel: "",
    featured: false,
    status: "published",
    externalUrl: "",
    repoUrl: "",
    client: "",
    role: "",
    issuer: "",
    projectStatus: "live",
    metrics: "",
  };
}

export function ItemEditorModal({
  open,
  initialItem,
  defaultCategory,
  clientBlobEnabled,
  onClose,
  onSave,
}: ItemEditorModalProps) {
  const [form, setForm] = useState<ItemFormValues>(() =>
    buildInitial(initialItem, defaultCategory)
  );
  const [initialSnapshot, setInitialSnapshot] = useState<string>(() =>
    JSON.stringify(buildInitial(initialItem, defaultCategory))
  );
  const [slugTouched, setSlugTouched] = useState(Boolean(initialItem));
  const [galleryInput, setGalleryInput] = useState("");
  const [galleryError, setGalleryError] = useState("");
  const [galleryAdding, setGalleryAdding] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [backdropPulse, setBackdropPulse] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    const init = buildInitial(initialItem, defaultCategory);
    setForm(init);
    setInitialSnapshot(JSON.stringify(init));
    setSlugTouched(Boolean(initialItem));
    setGalleryInput("");
    setGalleryError("");
    setConfirmDiscard(false);
    setBackdropPulse(false);
    setError("");
  }, [open, initialItem, defaultCategory]);

  const isDirty = JSON.stringify(form) !== initialSnapshot;

  const requestClose = () => {
    if (saving) return;
    if (isDirty) {
      setConfirmDiscard(true);
      return;
    }
    onClose();
  };

  const handleBackdropClick = () => {
    // Do NOT accidentally close the edit modal when clicking outside!
    setBackdropPulse(true);
    window.setTimeout(() => setBackdropPulse(false), 320);
  };

  const handleAddGalleryUrl = async () => {
    const trimmed = galleryInput.trim();
    if (!trimmed) return;
    setGalleryError("");

    const normalized = normalizeImageUrl(trimmed);
    if (isGooglePhotosShareUrl(normalized)) {
      setGalleryAdding(true);
      try {
        const res = await fetch("/api/admin/resolve-image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: normalized }),
        });
        const data = await res.json();
        if (!res.ok || !data.url) {
          setGalleryError(
            data.error ||
              "Could not extract a direct image from that Google Photos link."
          );
          return;
        }
        setField("gallery", [...form.gallery, data.url]);
        setGalleryInput("");
        if (data.warning) setGalleryError(data.warning);
      } catch {
        setGalleryError("Could not resolve Google Photos link right now.");
      } finally {
        setGalleryAdding(false);
      }
      return;
    }

    setField("gallery", [...form.gallery, normalized]);
    setGalleryInput("");
  };

  if (!open) return null;

  const setField = <K extends keyof ItemFormValues>(
    key: K,
    val: ItemFormValues[K]
  ) => {
    setForm((prev) => {
      const next = { ...prev, [key]: val };
      if (key === "title" && !slugTouched) {
        next.slug = slugify(String(val));
      }
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!form.title.trim()) {
      setError("Title is required.");
      return;
    }

    const tags = form.tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 20);

    setSaving(true);
    try {
      await onSave(
        {
          slug: form.slug.trim(),
          category: form.category,
          title: form.title.trim(),
          subtitle: form.subtitle.trim(),
          description: form.description.trim(),
          coverUrl: normalizeImageUrl(form.coverUrl.trim()),
          videoUrl: form.videoUrl.trim(),
          videoAspect: form.videoAspect,
          videoDuration: form.videoDuration.trim(),
          gallery: form.gallery.filter(Boolean).map((u) => normalizeImageUrl(u)),
          tags,
          year: form.year.trim(),
          dateLabel: form.dateLabel.trim(),
          featured: form.featured,
          status: form.status,
          externalUrl: form.externalUrl.trim(),
          repoUrl: form.repoUrl.trim(),
          client: form.client.trim(),
          role: form.role.trim(),
          issuer: form.issuer.trim(),
          projectStatus: form.projectStatus,
          metrics: form.metrics.trim(),
        },
        form.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save item.");
    } finally {
      setSaving(false);
    }
  };

  const videoSource = parseVideoSource(form.videoUrl);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-0 sm:p-5 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleBackdropClick();
      }}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className={`flex w-full max-w-4xl max-h-[92dvh] sm:max-h-[92vh] flex-col rounded-t-2xl sm:rounded-2xl border bg-[#0d0d11] shadow-2xl overflow-hidden transition-colors duration-200 ${
          backdropPulse ? "border-[#e8a855]/75" : "border-white/12"
        }`}
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 border-b border-white/8 px-4 py-3.5 sm:px-6 sm:py-4 bg-[#0f0f14]">
          <div className="min-w-0">
            <h2 className="font-display text-base sm:text-lg font-semibold text-white truncate">
              {initialItem ? "Edit Entry" : "Add New Portfolio Entry"}
            </h2>
            <p className="text-[11px] sm:text-xs text-zinc-400">
              Upload covers, videos, embeds, links, and metadata.
            </p>
          </div>
          <button
            type="button"
            onClick={requestClose}
            aria-label="Close editor"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/12 text-zinc-300 transition hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Unsaved Changes Guard */}
        {confirmDiscard && (
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2.5 border-b border-amber-400/25 bg-amber-400/10 px-4 py-2.5 sm:px-6 text-xs text-amber-100">
            <span>You have unsaved changes. Discard them?</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmDiscard(false)}
                className="rounded-lg border border-white/15 bg-black/35 px-3 py-1.5 text-[11px] font-medium text-zinc-100 hover:bg-black/50"
              >
                Keep Editing
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDiscard(false);
                  onClose();
                }}
                className="rounded-lg bg-red-500 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-red-400"
              >
                Discard
              </button>
            </div>
          </div>
        )}

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 sm:space-y-6">
          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs sm:text-sm text-red-200">
              {error}
            </div>
          )}

          {/* Category Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {CATEGORIES.map((cat, idx) => (
              <button
                key={cat.value}
                type="button"
                onClick={() => setField("category", cat.value)}
                className={`rounded-xl border px-2.5 py-2.5 text-[11px] sm:text-xs font-medium leading-tight transition ${
                  idx === CATEGORIES.length - 1
                    ? "col-span-2 sm:col-span-1"
                    : ""
                } ${
                  form.category === cat.value
                    ? "border-[#e8a855] bg-[#e8a855]/15 text-[#f5c98a]"
                    : "border-white/10 bg-white/[0.02] text-zinc-400 hover:border-white/25 hover:text-zinc-200"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Core Info */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-zinc-200">
                Title *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setField("title", e.target.value)}
                placeholder="e.g., Afterglow — Nocturne Cut"
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#e8a855]/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-200">
                URL Slug
              </label>
              <input
                type="text"
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setField("slug", e.target.value);
                }}
                placeholder="afterglow-nocturne-cut"
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2 text-xs font-mono text-zinc-200 placeholder:text-zinc-500 focus:border-[#e8a855]/60 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-200">
                  Year
                </label>
                <input
                  type="text"
                  value={form.year}
                  onChange={(e) => setField("year", e.target.value)}
                  placeholder="2026"
                  className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-xs text-white focus:border-[#e8a855]/60 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-200">
                  Date Label
                </label>
                <input
                  type="text"
                  value={form.dateLabel}
                  onChange={(e) => setField("dateLabel", e.target.value)}
                  placeholder="Oct 2026"
                  className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-xs text-white focus:border-[#e8a855]/60 focus:outline-none"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-zinc-200">
                Short Subtitle / Summary
              </label>
              <input
                type="text"
                value={form.subtitle}
                onChange={(e) => setField("subtitle", e.target.value)}
                placeholder="One-line pitch shown on the card"
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-[#e8a855]/60 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-zinc-200">
                Full Description / Story
              </label>
              <textarea
                rows={4}
                value={form.description}
                onChange={(e) => setField("description", e.target.value)}
                placeholder="Process, editing breakdown, outcome, or details..."
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#e8a855]/60 focus:outline-none"
              />
            </div>
          </div>

          {/* Publish Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/8 bg-white/[0.02] px-3.5 py-3 sm:px-4">
            <div className="flex items-center gap-2">
              <label className="text-xs text-zinc-400">Visibility:</label>
              <select
                value={form.status}
                onChange={(e) =>
                  setField("status", e.target.value as ItemStatus)
                }
                className="rounded-lg border border-white/12 bg-[#0b0b0f] px-2.5 py-1.5 text-xs text-white focus:border-[#e8a855]/60 focus:outline-none"
              >
                <option value="published">Published (Live)</option>
                <option value="draft">Draft (Hidden)</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setField("featured", !form.featured)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                form.featured
                  ? "border-[#e8a855]/50 bg-[#e8a855]/15 text-[#f5c98a]"
                  : "border-white/12 bg-black/30 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Star
                className={`h-3.5 w-3.5 ${
                  form.featured ? "fill-[#e8a855] text-[#e8a855]" : ""
                }`}
              />
              {form.featured ? "Featured" : "Mark Featured"}
            </button>
          </div>

          {/* Media Uploaders */}
          <div className="grid gap-5 md:grid-cols-2">
            <MediaUploader
              label={
                form.category === "video"
                  ? "Video Poster / Thumbnail Image"
                  : form.category === "achievement" ||
                    form.category === "certificate"
                    ? "Certificate / Proof Image (Optional)"
                    : "Cover Image"
              }
              value={form.coverUrl}
              onChange={(url) => setField("coverUrl", url)}
              kind="image"
              clientBlobEnabled={clientBlobEnabled}
            />

            <MediaUploader
              label={
                form.category === "video"
                  ? "Video File or Embed URL (YouTube / Vimeo / Reel / Drive)"
                  : "Optional Video Attachment / Demo"
              }
              value={form.videoUrl}
              onChange={(url) => setField("videoUrl", url)}
              kind="video"
              clientBlobEnabled={clientBlobEnabled}
            />
          </div>

          {/* Video Options + Live Preview */}
          {(form.category === "video" || form.videoUrl) && (
            <div className="space-y-4 rounded-xl border border-white/10 bg-white/[0.02] p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-zinc-300">
                    Video Aspect Ratio
                  </label>
                  <select
                    value={form.videoAspect}
                    onChange={(e) =>
                      setField("videoAspect", e.target.value as VideoAspect)
                    }
                    className="w-full rounded-lg border border-white/12 bg-[#0b0b0f] px-3 py-2 text-xs text-white focus:border-[#e8a855]/60 focus:outline-none"
                  >
                    <option value="16:9">16:9 Widescreen</option>
                    <option value="9:16">9:16 Vertical Reel / Short</option>
                    <option value="21:9">21:9 Anamorphic</option>
                    <option value="4:3">4:3 Classic</option>
                    <option value="1:1">1:1 Square</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-zinc-300">
                    Runtime / Duration
                  </label>
                  <input
                    type="text"
                    value={form.videoDuration}
                    onChange={(e) => setField("videoDuration", e.target.value)}
                    placeholder="01:42"
                    className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-xs font-mono text-white focus:border-[#e8a855]/60 focus:outline-none"
                  />
                </div>
              </div>

              {videoSource.kind !== "none" && (
                <div
                  className={
                    form.videoAspect === "9:16"
                      ? "max-w-[220px] sm:max-w-[260px] mx-auto"
                      : "max-w-lg"
                  }
                >
                  <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    Live Playback Preview ({videoSource.kind})
                  </p>
                  <MediaPlayer
                    videoUrl={form.videoUrl}
                    posterUrl={form.coverUrl}
                    title={form.title || "Video preview"}
                    aspect={form.videoAspect}
                  />
                </div>
              )}
            </div>
          )}

          {/* Category-Specific Metadata */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-200">
                Tags / Software / Tech Stack (comma-separated)
              </label>
              <input
                type="text"
                value={form.tagsText}
                onChange={(e) => setField("tagsText", e.target.value)}
                placeholder={
                  form.category === "video"
                    ? "DaVinci Resolve, Sound Design, 35mm"
                    : "Next.js, TypeScript, Art Direction"
                }
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-[#e8a855]/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-200">
                Role
              </label>
              <input
                type="text"
                value={form.role}
                onChange={(e) => setField("role", e.target.value)}
                placeholder="Lead Editor, Director, Full-Stack Dev"
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-[#e8a855]/60 focus:outline-none"
              />
            </div>

            {form.category === "achievement" ? (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-200">
                  Organizer / Hackathon Host
                </label>
                <input
                  type="text"
                  value={form.issuer}
                  onChange={(e) => setField("issuer", e.target.value)}
                  placeholder="e.g., ETHGlobal, MLH, University"
                  className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2 text-xs text-white focus:border-[#e8a855]/60 focus:outline-none"
                />
              </div>
            ) : form.category === "certificate" ? (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-200">
                  Issuing Organization
                </label>
                <input
                  type="text"
                  value={form.issuer}
                  onChange={(e) => setField("issuer", e.target.value)}
                  placeholder="e.g., Google Cloud, Meta, Microsoft"
                  className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2 text-xs text-white focus:border-[#e8a855]/60 focus:outline-none"
                />
              </div>
            ) : (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-200">
                  Client / Studio
                </label>
                <input
                  type="text"
                  value={form.client}
                  onChange={(e) => setField("client", e.target.value)}
                  placeholder="Client or self-initiated"
                  className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2 text-xs text-white focus:border-[#e8a855]/60 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-200">
                {form.category === "achievement"
                  ? "Placement / Result Badge"
                  : form.category === "certificate"
                    ? "Credential ID / Badge"
                    : "Key Metric / Highlight"}
              </label>
              <input
                type="text"
                value={form.metrics}
                onChange={(e) => setField("metrics", e.target.value)}
                placeholder={
                  form.category === "achievement"
                    ? "e.g., 1st Place, Winner, Best UI"
                    : form.category === "certificate"
                      ? "e.g., Credential ID, Badge URL"
                      : "e.g., 1.2K stars, 24h build"
                }
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2 text-xs text-white focus:border-[#e8a855]/60 focus:outline-none"
              />
            </div>

            {form.category === "project" && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-200">
                  Project Status
                </label>
                <select
                  value={form.projectStatus}
                  onChange={(e) =>
                    setField("projectStatus", e.target.value as ProjectStatus)
                  }
                  className="w-full rounded-lg border border-white/12 bg-[#0b0b0f] px-3 py-2 text-xs text-white focus:border-[#e8a855]/60 focus:outline-none"
                >
                  <option value="live">Live</option>
                  <option value="open_source">Open Source</option>
                  <option value="in_progress">In Progress</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-200">
                {form.category === "achievement"
                  ? "Verification / Certificate URL"
                  : form.category === "certificate"
                    ? "Certificate / Credential URL"
                    : "External / Live URL"}
              </label>
              <input
                type="text"
                value={form.externalUrl}
                onChange={(e) => setField("externalUrl", e.target.value)}
                placeholder="https://..."
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2 text-xs text-white focus:border-[#e8a855]/60 focus:outline-none"
              />
            </div>

            {form.category === "project" && (
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-medium text-zinc-200">
                  Source Code / GitHub URL
                </label>
                <input
                  type="text"
                  value={form.repoUrl}
                  onChange={(e) => setField("repoUrl", e.target.value)}
                  placeholder="https://github.com/..."
                  className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2 text-xs text-white focus:border-[#e8a855]/60 focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Gallery Images */}
          <div className="space-y-3 rounded-xl border border-white/8 bg-white/[0.02] p-4">
            <label className="block text-xs font-medium text-zinc-200">
              Additional Gallery Frames / Stills (Optional)
            </label>
            <div className="flex gap-2 min-w-0">
              <input
                type="text"
                value={galleryInput}
                onChange={(e) => {
                  setGalleryInput(e.target.value);
                  if (galleryError) setGalleryError("");
                }}
                placeholder="Paste direct image, Drive, or public Google Photos URL"
                className="min-w-0 flex-1 rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-xs text-white focus:border-[#e8a855]/60 focus:outline-none"
              />
              <button
                type="button"
                disabled={galleryAdding}
                onClick={handleAddGalleryUrl}
                className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs text-zinc-100 hover:border-white/30 disabled:opacity-50"
              >
                {galleryAdding ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                Add
              </button>
            </div>
            {galleryError && (
              <p className="text-[11px] leading-snug text-amber-200/90">
                {galleryError}
              </p>
            )}
            {form.gallery.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-1">
                {form.gallery.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="group relative aspect-video overflow-hidden rounded-lg border border-white/10 bg-black"
                  >
                    <img
                      src={normalizeImageUrl(url)}
                      alt={`Gallery ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setField(
                          "gallery",
                          form.gallery.filter((_, i) => i !== idx)
                        )
                      }
                      aria-label="Remove gallery image"
                      className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/80 text-white opacity-100 sm:opacity-0 transition sm:group-hover:opacity-100 hover:bg-red-500"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer actions */}
        <div className="shrink-0 grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2.5 sm:gap-3 border-t border-white/8 bg-[#0f0f14] px-4 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-4">
          <button
            type="button"
            onClick={requestClose}
            className="rounded-lg border border-white/12 px-4 py-2.5 sm:py-2 text-xs font-medium text-zinc-300 transition hover:text-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#e8a855] px-4 sm:px-5 py-2.5 sm:py-2 text-xs font-semibold text-[#070709] transition hover:bg-[#f5c98a] disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            {initialItem ? "Save Changes" : "Publish Entry"}
          </button>
        </div>
      </form>
    </div>
  );
}
