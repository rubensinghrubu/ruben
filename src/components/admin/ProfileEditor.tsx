"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import type { SiteProfile } from "@/lib/types";
import { MediaUploader } from "./MediaUploader";

interface ProfileEditorProps {
  profile: SiteProfile;
  clientBlobEnabled: boolean;
  onSave: (next: Omit<SiteProfile, "updatedAt">) => Promise<void>;
}

export function ProfileEditor({
  profile,
  clientBlobEnabled,
  onSave,
}: ProfileEditorProps) {
  const [form, setForm] = useState<Omit<SiteProfile, "updatedAt">>(() => ({
    ...profile,
  }));
  const [skillsText, setSkillsText] = useState(profile.skills.join(", "));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm({ ...profile });
    setSkillsText(profile.skills.join(", "));
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const skills = skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 32);
      await onSave({
        ...form,
        skills,
        stats: form.stats.filter((s) => s.label.trim() && s.value.trim()),
        socials: form.socials.filter((s) => s.label.trim() && s.url.trim()),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 sm:space-y-8 max-w-4xl">
      {/* Identity & Hero */}
      <section className="rounded-2xl border border-white/10 bg-[#0d0d11] p-4 sm:p-6 space-y-4 sm:space-y-5">
        <div>
          <h3 className="font-display text-lg font-semibold text-white">
            Hero &amp; Identity
          </h3>
          <p className="text-xs text-zinc-400">
            Customize your wordmark, headline, intro copy, and availability.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs text-zinc-300">
              Brand Wordmark
            </label>
            <input
              type="text"
              required
              value={form.brandName}
              onChange={(e) => setForm({ ...form, brandName: e.target.value })}
              className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2 text-sm text-white focus:border-[#e8a855]/60 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-zinc-300">
              Display Name
            </label>
            <input
              type="text"
              required
              value={form.displayName}
              onChange={(e) =>
                setForm({ ...form, displayName: e.target.value })
              }
              className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2 text-sm text-white focus:border-[#e8a855]/60 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs text-zinc-300">
              Eyebrow Roles
            </label>
            <input
              type="text"
              value={form.eyebrow}
              onChange={(e) => setForm({ ...form, eyebrow: e.target.value })}
              className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2 text-sm text-white focus:border-[#e8a855]/60 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-zinc-300">
              Hero Headline
            </label>
            <input
              type="text"
              required
              value={form.heroHeadline}
              onChange={(e) =>
                setForm({ ...form, heroHeadline: e.target.value })
              }
              className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2 text-sm text-white focus:border-[#e8a855]/60 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-zinc-300">
              Italic Accent Word
            </label>
            <input
              type="text"
              value={form.heroAccent}
              onChange={(e) => setForm({ ...form, heroAccent: e.target.value })}
              className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2 text-sm font-serif italic text-[#f5c98a] focus:border-[#e8a855]/60 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs text-zinc-300">
              Hero Subheadline
            </label>
            <textarea
              rows={2}
              value={form.heroSubheadline}
              onChange={(e) =>
                setForm({ ...form, heroSubheadline: e.target.value })
              }
              className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2 text-sm text-white focus:border-[#e8a855]/60 focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-3">
            <input
              id="avail-toggle"
              type="checkbox"
              checked={form.availabilityEnabled}
              onChange={(e) =>
                setForm({ ...form, availabilityEnabled: e.target.checked })
              }
              className="h-4 w-4 accent-[#e8a855]"
            />
            <label htmlFor="avail-toggle" className="text-xs text-zinc-200">
              Show availability pill
            </label>
          </div>
          <div>
            <input
              type="text"
              value={form.availabilityText}
              onChange={(e) =>
                setForm({ ...form, availabilityText: e.target.value })
              }
              placeholder="Available for collaborations"
              className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-xs text-white focus:border-[#e8a855]/60 focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Showreel & Portrait */}
      <section className="rounded-2xl border border-white/10 bg-[#0d0d11] p-4 sm:p-6 space-y-4 sm:space-y-5">
        <div>
          <h3 className="font-display text-lg font-semibold text-white">
            Showreel &amp; Portrait Media
          </h3>
          <p className="text-xs text-zinc-400">
            Upload your main hero showreel MP4/WebM or link YouTube / Vimeo.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs text-zinc-300">
              Showreel Title
            </label>
            <input
              type="text"
              value={form.showreelTitle}
              onChange={(e) =>
                setForm({ ...form, showreelTitle: e.target.value })
              }
              className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2 text-xs text-white focus:border-[#e8a855]/60 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-zinc-300">
              Showreel Duration
            </label>
            <input
              type="text"
              value={form.showreelDuration}
              onChange={(e) =>
                setForm({ ...form, showreelDuration: e.target.value })
              }
              placeholder="01:48"
              className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2 text-xs font-mono text-white focus:border-[#e8a855]/60 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <MediaUploader
            label="Showreel Video / URL"
            value={form.showreelUrl}
            onChange={(url) => setForm({ ...form, showreelUrl: url })}
            kind="video"
            clientBlobEnabled={clientBlobEnabled}
          />
          <MediaUploader
            label="Showreel Poster Image"
            value={form.showreelPosterUrl}
            onChange={(url) => setForm({ ...form, showreelPosterUrl: url })}
            kind="image"
            clientBlobEnabled={clientBlobEnabled}
          />
          <MediaUploader
            label="Hero Portrait (Blended on Homepage)"
            value={form.portraitUrl}
            onChange={(url) => setForm({ ...form, portraitUrl: url })}
            kind="image"
            clientBlobEnabled={clientBlobEnabled}
            helperText="Dark-background portrait blends seamlessly into the hero."
          />
        </div>
      </section>

      {/* Loading Screen */}
      <section className="rounded-2xl border border-white/10 bg-[#0d0d11] p-4 sm:p-6 space-y-4 sm:space-y-5">
        <div>
          <h3 className="font-display text-lg font-semibold text-white">
            Loading Screen
          </h3>
          <p className="text-xs text-zinc-400">
            Customize the intro animation visitors see on first load.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <input
            id="loading-toggle"
            type="checkbox"
            checked={form.loadingScreenEnabled}
            onChange={(e) =>
              setForm({ ...form, loadingScreenEnabled: e.target.checked })
            }
            className="h-4 w-4 accent-[#e8a855]"
          />
          <label htmlFor="loading-toggle" className="text-xs text-zinc-200">
            Enable loading screen
          </label>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <MediaUploader
            label="Loading Screen Image"
            value={form.loadingScreenImageUrl}
            onChange={(url) => setForm({ ...form, loadingScreenImageUrl: url })}
            kind="image"
            clientBlobEnabled={clientBlobEnabled}
            helperText="Leave blank to show the initial letter of the text below."
          />
          <div>
            <label className="mb-1.5 block text-xs text-zinc-300">
              Loading Screen Text
            </label>
            <input
              type="text"
              value={form.loadingScreenText}
              onChange={(e) =>
                setForm({ ...form, loadingScreenText: e.target.value })
              }
              placeholder="Ruben"
              className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2 text-sm text-white focus:border-[#e8a855]/60 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-zinc-300">
              Duration (seconds)
            </label>
            <input
              type="number"
              min="0.5"
              max="10"
              step="0.1"
              value={form.loadingScreenDuration}
              onChange={(e) =>
                setForm({
                  ...form,
                  loadingScreenDuration: parseFloat(e.target.value) || 2,
                })
              }
              placeholder="2.2"
              className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2 text-xs font-mono text-white focus:border-[#e8a855]/60 focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* About, Contact & Section Visibility */}
      <section className="rounded-2xl border border-white/10 bg-[#0d0d11] p-4 sm:p-6 space-y-4 sm:space-y-5">
        <h3 className="font-display text-lg font-semibold text-white">
          About, Contact &amp; Sections
        </h3>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs text-zinc-300">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2 text-sm text-white focus:border-[#e8a855]/60 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-zinc-300">
              Location
            </label>
            <input
              type="text"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2 text-sm text-white focus:border-[#e8a855]/60 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs text-zinc-300">Bio</label>
            <textarea
              rows={4}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2.5 text-sm text-white focus:border-[#e8a855]/60 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs text-zinc-300">
              Skills / Tools (comma-separated)
            </label>
            <input
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2 text-xs text-white focus:border-[#e8a855]/60 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs text-zinc-300">
              Footer Note
            </label>
            <input
              type="text"
              value={form.footerNote}
              onChange={(e) => setForm({ ...form, footerNote: e.target.value })}
              className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2 text-xs text-white focus:border-[#e8a855]/60 focus:outline-none"
            />
          </div>
        </div>

        {/* Section Visibility Toggles */}
        <div className="pt-2">
          <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
            Visible Portfolio Sections
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {(
              [
                ["projects", "Projects (Websites & Apps)"],
                ["achievements", "Achievements (Hackathons)"],
                ["certificates", "Certificates (Credentials)"],
                ["works", "Works"],
                ["videos", "Side Quests (Video Edits)"],
                ["about", "About"],
                ["contact", "Contact"],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-2.5 text-xs text-zinc-200 hover:border-white/25"
              >
                <input
                  type="checkbox"
                  checked={form.sections[key]}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      sections: { ...form.sections, [key]: e.target.checked },
                    })
                  }
                  className="h-3.5 w-3.5 shrink-0 accent-[#e8a855]"
                />
                {label}
              </label>
            ))}
          </div>
        </div>
      </section>

      {/* Stats & Socials */}
      <div className="grid gap-5 sm:gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-white/10 bg-[#0d0d11] p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-semibold text-white">
              Hero Stats
            </h3>
            <button
              type="button"
              disabled={form.stats.length >= 6}
              onClick={() =>
                setForm({
                  ...form,
                  stats: [
                    ...form.stats,
                    { id: `st-${Date.now()}`, value: "10+", label: "New Stat" },
                  ],
                })
              }
              className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-white/12 px-2.5 py-1 text-[11px] text-zinc-200 hover:border-white/25 disabled:opacity-40"
            >
              <Plus className="h-3 w-3" />
              Add
            </button>
          </div>
          <div className="space-y-2.5">
            {form.stats.map((stat, idx) => (
              <div key={stat.id} className="flex items-center gap-2 min-w-0">
                <input
                  type="text"
                  value={stat.value}
                  onChange={(e) => {
                    const next = [...form.stats];
                    next[idx] = { ...stat, value: e.target.value };
                    setForm({ ...form, stats: next });
                  }}
                  placeholder="24+"
                  className="w-20 shrink-0 rounded-lg border border-white/12 bg-black/40 px-2.5 py-2 text-xs text-white focus:border-[#e8a855]/60 focus:outline-none"
                />
                <input
                  type="text"
                  value={stat.label}
                  onChange={(e) => {
                    const next = [...form.stats];
                    next[idx] = { ...stat, label: e.target.value };
                    setForm({ ...form, stats: next });
                  }}
                  placeholder="Label"
                  className="min-w-0 flex-1 rounded-lg border border-white/12 bg-black/40 px-2.5 py-2 text-xs text-white focus:border-[#e8a855]/60 focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Remove stat"
                  onClick={() =>
                    setForm({
                      ...form,
                      stats: form.stats.filter((s) => s.id !== stat.id),
                    })
                  }
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#0d0d11] p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-semibold text-white">
              Social Links
            </h3>
            <button
              type="button"
              disabled={form.socials.length >= 12}
              onClick={() =>
                setForm({
                  ...form,
                  socials: [
                    ...form.socials,
                    {
                      id: `soc-${Date.now()}`,
                      label: "X",
                      url: "https://x.com",
                    },
                  ],
                })
              }
              className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-white/12 px-2.5 py-1 text-[11px] text-zinc-200 hover:border-white/25 disabled:opacity-40"
            >
              <Plus className="h-3 w-3" />
              Add
            </button>
          </div>
          <div className="space-y-2.5">
            {form.socials.map((soc, idx) => (
              <div
                key={soc.id}
                className="flex flex-col gap-2 rounded-xl border border-white/8 bg-white/[0.02] p-2.5 sm:flex-row sm:items-center sm:border-0 sm:bg-transparent sm:p-0 min-w-0"
              >
                <div className="flex items-center gap-2 sm:w-28 sm:shrink-0">
                  <input
                    type="text"
                    value={soc.label}
                    onChange={(e) => {
                      const next = [...form.socials];
                      next[idx] = { ...soc, label: e.target.value };
                      setForm({ ...form, socials: next });
                    }}
                    placeholder="YouTube"
                    className="min-w-0 flex-1 sm:w-full rounded-lg border border-white/12 bg-black/40 px-2.5 py-2 text-xs text-white focus:border-[#e8a855]/60 focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Remove social link"
                    onClick={() =>
                      setForm({
                        ...form,
                        socials: form.socials.filter((s) => s.id !== soc.id),
                      })
                    }
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:text-red-400 sm:hidden"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <input
                  type="text"
                  value={soc.url}
                  onChange={(e) => {
                    const next = [...form.socials];
                    next[idx] = { ...soc, url: e.target.value };
                    setForm({ ...form, socials: next });
                  }}
                  placeholder="https://..."
                  className="min-w-0 flex-1 rounded-lg border border-white/12 bg-black/40 px-2.5 py-2 text-xs text-white focus:border-[#e8a855]/60 focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Remove social link"
                  onClick={() =>
                    setForm({
                      ...form,
                      socials: form.socials.filter((s) => s.id !== soc.id),
                    })
                  }
                  className="hidden sm:flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="flex justify-end pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <button
          type="submit"
          disabled={saving}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#e8a855] px-6 py-3 text-sm font-semibold text-[#070709] transition hover:bg-[#f5c98a] disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Save Profile &amp; Site Settings
        </button>
      </div>
    </form>
  );
}
