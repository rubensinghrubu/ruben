"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Award,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Film,
  FolderGit2,
  Layers,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Menu,
  Pencil,
  Plus,
  Search,
  Settings,
  Shield,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react";
import type {
  BackendInfo,
  ItemCategory,
  PortfolioItem,
  SiteProfile,
} from "@/lib/types";
import { categoryLabel } from "@/lib/video";
import { ItemEditorModal } from "./ItemEditorModal";
import { ProfileEditor } from "./ProfileEditor";
import { SecurityAndCloudPanel } from "./SecurityAndCloudPanel";

type AdminTab =
  | "overview"
  | "all"
  | "work"
  | "video"
  | "project"
  | "achievement"
  | "certificate"
  | "profile"
  | "security";

interface ToastMessage {
  id: number;
  text: string;
  tone: "success" | "error";
}

export function AdminDashboard() {
  const [authLoading, setAuthLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [username, setUsername] = useState("");
  const [backend, setBackend] = useState<BackendInfo | null>(null);

  // Login form state
  const [loginUser, setLoginUser] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPass, setShowPass] = useState(false);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState("");

  // Dashboard state
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profile, setProfile] = useState<SiteProfile | null>(null);
  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  // Filters & modals
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">(
    "all"
  );
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PortfolioItem | null>(null);
  const [editorDefaultCat, setEditorDefaultCat] = useState<ItemCategory>("work");
  const [deleteTarget, setDeleteTarget] = useState<PortfolioItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback(
    (text: string, tone: "success" | "error" = "success") => {
      const id = Date.now();
      setToast({ id, text, tone });
      setTimeout(() => {
        setToast((curr) => (curr?.id === id ? null : curr));
      }, 3600);
    },
    []
  );

  const loadDashboardData = useCallback(async () => {
    setDataLoading(true);
    try {
      const res = await fetch("/api/admin/items", { cache: "no-store" });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Failed to load content.", "error");
        return;
      }
      setProfile(data.profile);
      setItems(data.items || []);
      if (data.backend) setBackend(data.backend);
    } catch {
      notify("Unable to reach server API.", "error");
    } finally {
      setDataLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/admin/auth", { cache: "no-store" });
        const data = await res.json();
        setBackend(data.backend || null);
        if (data.authenticated) {
          setAuthenticated(true);
          setUsername(data.username || "");
          await loadDashboardData();
        }
      } catch {
        setLoginError("Could not connect to authentication service.");
      } finally {
        setAuthLoading(false);
      }
    })();
  }, [loadDashboardData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoginBusy(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: loginUser.trim(),
          password: loginPass,
          rememberMe,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Sign in failed.");
        return;
      }
      setAuthenticated(true);
      setUsername(data.username || loginUser.trim());
      setBackend(data.backend || null);
      setLoginPass("");
      await loadDashboardData();
      notify("Signed in to Studio Admin.");
    } catch {
      setLoginError("Network error while signing in.");
    } finally {
      setLoginBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
    setUsername("");
    setProfile(null);
    setItems([]);
  };

  const openCreateModal = (cat: ItemCategory = "work") => {
    setEditingItem(null);
    setEditorDefaultCat(cat);
    setEditorOpen(true);
  };

  const openEditModal = (item: PortfolioItem) => {
    setEditingItem(item);
    setEditorDefaultCat(item.category);
    setEditorOpen(true);
  };

  const handleSaveItem = async (
    payload: Record<string, unknown>,
    id?: string
  ) => {
    const res = await fetch(
      id ? `/api/admin/items/${id}` : "/api/admin/items",
      {
        method: id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Failed to save item.");
    }
    await loadDashboardData();
    notify(id ? "Entry updated." : "New entry added to your portfolio.");
  };

  const handleQuickPatch = async (
    item: PortfolioItem,
    patch: Partial<PortfolioItem>,
    message: string
  ) => {
    try {
      const res = await fetch(`/api/admin/items/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Update failed.", "error");
        return;
      }
      setItems((prev) =>
        prev.map((curr) => (curr.id === item.id ? data.item : curr))
      );
      notify(message);
    } catch {
      notify("Network error updating item.", "error");
    }
  };

  const handleDuplicate = async (item: PortfolioItem) => {
    try {
      await handleSaveItem({
        category: item.category,
        title: `${item.title} (Copy)`,
        slug: `${item.slug}-copy`,
        subtitle: item.subtitle,
        description: item.description,
        coverUrl: item.coverUrl,
        videoUrl: item.videoUrl,
        videoAspect: item.videoAspect,
        videoDuration: item.videoDuration,
        gallery: item.gallery,
        tags: item.tags,
        year: item.year,
        dateLabel: item.dateLabel,
        featured: false,
        status: "draft",
        externalUrl: item.externalUrl,
        repoUrl: item.repoUrl,
        client: item.client,
        role: item.role,
        issuer: item.issuer,
        projectStatus: item.projectStatus,
        metrics: item.metrics,
      });
    } catch (err) {
      notify(err instanceof Error ? err.message : "Duplicate failed.", "error");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/items/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        notify(data.error || "Failed to delete entry.", "error");
        return;
      }
      setItems((prev) => prev.filter((i) => i.id !== deleteTarget.id));
      notify("Entry deleted.");
      setDeleteTarget(null);
    } catch {
      notify("Network error deleting item.", "error");
    } finally {
      setDeleting(false);
    }
  };

  const handleMoveItem = async (
    list: PortfolioItem[],
    index: number,
    direction: -1 | 1
  ) => {
    const swapIdx = index + direction;
    if (swapIdx < 0 || swapIdx >= list.length) return;

    const a = list[index];
    const b = list[swapIdx];
    const fullIds = items.map((i) => i.id);
    const fullIdxA = fullIds.indexOf(a.id);
    const fullIdxB = fullIds.indexOf(b.id);
    if (fullIdxA === -1 || fullIdxB === -1) return;

    const nextIds = [...fullIds];
    [nextIds[fullIdxA], nextIds[fullIdxB]] = [
      nextIds[fullIdxB],
      nextIds[fullIdxA],
    ];

    try {
      const res = await fetch("/api/admin/items", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: nextIds }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Reorder failed.", "error");
        return;
      }
      setItems(data.items || []);
      notify("Order updated.");
    } catch {
      notify("Network error reordering items.", "error");
    }
  };

  const handleSaveProfile = async (next: Omit<SiteProfile, "updatedAt">) => {
    const res = await fetch("/api/admin/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(next),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Failed to save profile.", "error");
      return;
    }
    setProfile(data.profile);
    notify("Profile & site settings saved.");
  };

  const counts = useMemo(
    () => ({
      total: items.length,
      work: items.filter((i) => i.category === "work").length,
      video: items.filter((i) => i.category === "video").length,
      project: items.filter((i) => i.category === "project").length,
      achievement: items.filter((i) => i.category === "achievement").length,
      certificate: items.filter((i) => i.category === "certificate").length,
      featured: items.filter((i) => i.featured).length,
      drafts: items.filter((i) => i.status === "draft").length,
    }),
    [items]
  );

  const visibleItems = useMemo(() => {
    const catFilter: ItemCategory | null =
      activeTab === "work" ||
      activeTab === "video" ||
      activeTab === "project" ||
      activeTab === "achievement" ||
      activeTab === "certificate"
        ? activeTab
        : null;

    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (catFilter && item.category !== catFilter) return false;
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (q) {
        const hay = `${item.title} ${item.subtitle} ${item.tags.join(" ")} ${item.client} ${item.issuer}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, activeTab, searchQuery, statusFilter]);

  // Loading state
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#070709] text-zinc-300">
        <div className="flex items-center gap-3 text-sm">
          <Loader2 className="h-5 w-5 animate-spin text-[#e8a855]" />
          Loading Studio Admin…
        </div>
      </div>
    );
  }

  // Unauthenticated Login View
  if (!authenticated) {
    return (
      <div className="min-h-[100svh] flex flex-col items-center justify-center bg-[#070709] px-4 py-10 sm:py-12 hero-glow">
        <div className="w-full max-w-md space-y-5 sm:space-y-6">
          <div className="text-center space-y-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#e8a855]/35 bg-[#e8a855]/10 text-[#e8a855]">
              <Lock className="h-5 w-5" />
            </div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-white">
              Studio Admin
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400">
              Sign in to upload and manage your works, projects, video edits,
              and achievements.
            </p>
          </div>

          {backend && !backend.authConfigured && (
            <div className="rounded-xl border border-amber-400/35 bg-amber-400/10 p-4 text-xs text-amber-100 space-y-1">
              <p className="font-semibold flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 text-amber-300" />
                Setup Required
              </p>
              <p className="text-amber-200/90 leading-relaxed">
                Configure <code>ADMIN_USERNAME</code>,{" "}
                <code>ADMIN_PASSWORD</code>, and <code>SESSION_SECRET</code> in{" "}
                <code>.env.local</code> (or Vercel Environment Variables), then
                restart the server.
              </p>
            </div>
          )}

          <form
            onSubmit={handleLogin}
            className="rounded-2xl border border-white/12 bg-[#0d0d11]/90 p-5 sm:p-7 shadow-[0_32px_90px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl space-y-4 sm:space-y-5"
          >
            {loginError && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-200">
                {loginError}
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="admin-username"
                className="block text-xs font-medium text-zinc-200"
              >
                Username
              </label>
              <input
                id="admin-username"
                type="text"
                required
                autoFocus
                autoComplete="username"
                value={loginUser}
                onChange={(e) => setLoginUser(e.target.value)}
                placeholder="Enter username"
                className="w-full rounded-xl border border-white/12 bg-black/50 px-3.5 py-2.5 text-base sm:text-sm text-white placeholder:text-zinc-500 focus:border-[#e8a855]/70 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-password"
                className="block text-xs font-medium text-zinc-200"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPass ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  placeholder="Enter password"
                  className="w-full rounded-xl border border-white/12 bg-black/50 px-3.5 py-2.5 pr-11 text-base sm:text-sm text-white placeholder:text-zinc-500 focus:border-[#e8a855]/70 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200"
                >
                  {showPass ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#e8a855]"
              />
              Keep me signed in for 7 days
            </label>

            <button
              type="submit"
              disabled={loginBusy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#e8a855] px-4 py-3 text-sm font-semibold text-[#070709] transition hover:bg-[#f5c98a] disabled:opacity-60"
            >
              {loginBusy && <Loader2 className="h-4 w-4 animate-spin" />}
              Sign In to Admin
            </button>
          </form>

          <div className="text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-mono text-xs text-zinc-400 transition hover:text-[#e8a855]"
            >
              ← Back to Live Portfolio
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const navItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "all", label: "All Items", icon: Layers, count: counts.total },
    { id: "project", label: "Projects", icon: FolderGit2, count: counts.project },
    {
      id: "achievement",
      label: "Achievements",
      icon: Award,
      count: counts.achievement,
    },
    {
      id: "certificate",
      label: "Certificates",
      icon: FileText,
      count: counts.certificate,
    },
    { id: "work", label: "Works", icon: Sparkles, count: counts.work },
    { id: "video", label: "Side Quests", icon: Film, count: counts.video },
    { id: "profile", label: "Profile & Site", icon: Settings },
    { id: "security", label: "Security & Cloud", icon: Shield },
  ];

  const isItemsView =
    activeTab === "all" ||
    activeTab === "work" ||
    activeTab === "video" ||
    activeTab === "project" ||
    activeTab === "achievement" ||
    activeTab === "certificate";

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between gap-6 overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <div>
            <p className="font-display text-base font-bold tracking-[0.14em] text-white flex items-center gap-1.5">
              {profile?.brandName || "STUDIO"}
              <span className="h-1.5 w-1.5 rounded-full bg-[#e8a855]" />
            </p>
            <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              CMS Console
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close menu"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="space-y-1">
          {navItems.map((nav) => {
            const Icon = nav.icon;
            const active = activeTab === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => {
                  setActiveTab(nav.id);
                  setMobileNavOpen(false);
                }}
                className={`w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-medium transition ${
                  active
                    ? "bg-[#e8a855]/15 text-[#f5c98a] border border-[#e8a855]/30"
                    : "text-zinc-400 border border-transparent hover:bg-white/[0.04] hover:text-zinc-100"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  {nav.label}
                </span>
                {typeof nav.count === "number" && (
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] ${
                      active
                        ? "bg-[#e8a855]/20 text-[#f5c98a]"
                        : "bg-white/[0.06] text-zinc-400"
                    }`}
                  >
                    {nav.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-white/8 pt-4">
        <div className="rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5">
          <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
            Signed in as
          </p>
          <p className="mt-0.5 text-xs font-medium text-zinc-200 truncate">
            {username}
          </p>
          {backend && (
            <p className="mt-1 font-mono text-[10px] text-[#e8a855]">
              {backend.database} · {backend.storage}
            </p>
          )}
        </div>

        <Link
          href="/"
          target="_blank"
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.03] px-3 py-2 text-xs font-medium text-zinc-200 transition hover:border-white/25 hover:text-white"
        >
          View Live Site
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/8 px-3 py-2 text-xs text-zinc-400 transition hover:border-red-400/35 hover:text-red-300"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#070709] text-[#f4f3ef] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-white/8 bg-[#0a0a0e] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            className="h-full w-[min(18rem,84vw)] border-r border-white/10 bg-[#0a0a0e] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-white/8 bg-[#070709]/92 px-4 py-3 backdrop-blur-md sm:px-8 sm:py-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open menu"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/12 text-zinc-200 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <h2 className="font-display text-base sm:text-xl font-semibold text-white truncate">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {dataLoading && (
              <Loader2 className="h-4 w-4 animate-spin text-zinc-400" />
            )}
            <button
              type="button"
              onClick={() =>
                openCreateModal(
                  activeTab === "work" ||
                    activeTab === "video" ||
                    activeTab === "project" ||
                    activeTab === "achievement" ||
                    activeTab === "certificate"
                    ? activeTab
                    : "project"
                )
              }
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#e8a855] px-3 py-2 sm:px-4 text-xs font-semibold text-[#070709] transition hover:bg-[#f5c98a]"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>Add Entry</span>
            </button>
          </div>
        </header>

        <main className="flex-1 min-w-0 p-4 sm:p-8 pb-[max(2rem,env(safe-area-inset-bottom))] space-y-5 sm:space-y-6">
          {/* Ephemeral Serverless Warning */}
          {backend?.ephemeralWarning && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-400/35 bg-amber-400/10 px-4 py-3.5 text-xs text-amber-100">
              <AlertTriangle className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  Running on ephemeral serverless storage
                </p>
                <p className="mt-0.5 text-amber-200/85">
                  Changes saved to local files on Vercel will reset on redeploy.
                  Connect Supabase &amp; Vercel Blob in{" "}
                  <button
                    type="button"
                    onClick={() => setActiveTab("security")}
                    className="underline font-medium"
                  >
                    Security &amp; Cloud
                  </button>{" "}
                  for permanent cloud persistence.
                </p>
              </div>
            </div>
          )}

          {/* Overview Tab */}
          {activeTab === "overview" && (
            <div className="space-y-5 sm:space-y-8 max-w-5xl">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
                {[
                  {
                    label: "Projects",
                    value: counts.project,
                    icon: FolderGit2,
                    tab: "project" as AdminTab,
                  },
                  {
                    label: "Achievements",
                    value: counts.achievement,
                    icon: Award,
                    tab: "achievement" as AdminTab,
                  },
                  {
                    label: "Certificates",
                    value: counts.certificate,
                    icon: FileText,
                    tab: "certificate" as AdminTab,
                  },
                  {
                    label: "Works",
                    value: counts.work,
                    icon: Sparkles,
                    tab: "work" as AdminTab,
                  },
                  {
                    label: "Side Quests",
                    value: counts.video,
                    icon: Film,
                    tab: "video" as AdminTab,
                  },
                ].map((card, idx) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.label}
                      type="button"
                      onClick={() => setActiveTab(card.tab)}
                      className={`text-left rounded-2xl border border-white/10 bg-[#0d0d11] p-4 sm:p-5 transition hover:border-[#e8a855]/40 hover:bg-[#121218] ${
                        idx === 4 ? "col-span-2 sm:col-span-1" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-zinc-400">
                        <span className="font-mono text-[10px] uppercase tracking-wider truncate">
                          {card.label}
                        </span>
                        <Icon className="h-4 w-4 shrink-0 text-[#e8a855]" />
                      </div>
                      <p className="mt-2.5 sm:mt-3 font-display text-2xl sm:text-3xl font-semibold text-white">
                        {card.value}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Quick Actions */}
              <div className="rounded-2xl border border-white/10 bg-[#0d0d11] p-4 sm:p-6 space-y-3.5 sm:space-y-4">
                <h3 className="font-display text-base font-semibold text-white">
                  Quick Upload Shortcuts
                </h3>
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-5">
                  {(
                    [
                      ["project", "Add Project", FolderGit2],
                      ["achievement", "Add Win", Award],
                      ["certificate", "Add Certificate", FileText],
                      ["work", "Add Work", Sparkles],
                      ["video", "Add Side Edit", Film],
                    ] as const
                  ).map(([cat, label, Icon], idx) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => openCreateModal(cat)}
                      className={`flex items-center justify-start gap-2 rounded-xl border border-white/12 bg-white/[0.03] px-3 py-2.5 sm:px-4 sm:py-3 text-left text-xs font-medium text-zinc-100 transition hover:border-[#e8a855]/45 hover:bg-[#e8a855]/10 hover:text-[#f5c98a] ${
                        idx === 4 ? "col-span-2 lg:col-span-1" : ""
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0 text-[#e8a855]" />
                      <span className="truncate">{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Recent Entries */}
              <div className="rounded-2xl border border-white/10 bg-[#0d0d11] p-4 sm:p-6 space-y-3.5 sm:space-y-4">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                  <h3 className="font-display text-base font-semibold text-white">
                    Portfolio Summary
                  </h3>
                  <span className="font-mono text-[10px] sm:text-[11px] text-zinc-400">
                    {counts.featured} featured · {counts.drafts} drafts
                  </span>
                </div>
                <div className="divide-y divide-white/8">
                  {items.slice(0, 6).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-10 w-14 sm:w-16 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-black">
                          {item.coverUrl && (
                            <img
                              src={item.coverUrl}
                              alt={item.title}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-zinc-100">
                            {item.title}
                          </p>
                          <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                            {categoryLabel(item.category)} ·{" "}
                            {item.status === "published" ? "Live" : "Draft"}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="shrink-0 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-zinc-300 hover:border-[#e8a855]/45 hover:text-[#f5c98a]"
                      >
                        Edit
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Items Management View */}
          {isItemsView && (
            <div className="space-y-5 max-w-6xl">
              {/* Filter Bar */}
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search title, tags, client, or issuer…"
                    className="w-full rounded-xl border border-white/12 bg-[#0d0d11] pl-10 pr-4 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:border-[#e8a855]/60 focus:outline-none"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(
                      e.target.value as "all" | "published" | "draft"
                    )
                  }
                  className="rounded-xl border border-white/12 bg-[#0d0d11] px-3.5 py-2.5 text-xs text-zinc-200 focus:border-[#e8a855]/60 focus:outline-none"
                >
                  <option value="all">All Statuses</option>
                  <option value="published">Published Only</option>
                  <option value="draft">Drafts Only</option>
                </select>
              </div>

              {visibleItems.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 bg-[#0d0d11]/60 p-12 text-center space-y-3">
                  <p className="text-sm text-zinc-300">No entries found.</p>
                  <button
                    type="button"
                    onClick={() =>
                      openCreateModal(
                        activeTab === "all" ? "work" : (activeTab as ItemCategory)
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#e8a855] px-4 py-2 text-xs font-semibold text-[#070709]"
                  >
                    <Plus className="h-4 w-4" />
                    Add First Entry
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {visibleItems.map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex flex-col md:flex-row md:items-center gap-3 md:gap-4 rounded-2xl border border-white/10 bg-[#0d0d11] p-3.5 sm:p-4 transition hover:border-white/20"
                    >
                      {/* Thumbnail + Info row (compact side-by-side on mobile!) */}
                      <div className="flex items-start md:items-center gap-3.5 flex-1 min-w-0">
                        <div className="h-16 w-24 sm:h-20 sm:w-32 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-black relative">
                          {item.coverUrl ? (
                            <img
                              src={item.coverUrl}
                              alt={item.title}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-zinc-600">
                              <Film className="h-5 w-5 sm:h-6 sm:w-6" />
                            </div>
                          )}
                          {item.category === "video" && item.videoDuration && (
                            <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[9px] text-[#f5c98a]">
                              {item.videoDuration}
                            </span>
                          )}
                        </div>

                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                            <span className="rounded-full border border-[#e8a855]/30 bg-[#e8a855]/10 px-2 py-0.5 font-mono text-[9px] sm:text-[10px] uppercase tracking-wider text-[#f5c98a]">
                              {categoryLabel(item.category)}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 font-mono text-[9px] sm:text-[10px] uppercase tracking-wider ${
                                item.status === "published"
                                  ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
                                  : "border-white/15 bg-white/5 text-zinc-400"
                              }`}
                            >
                              {item.status === "published" ? "Live" : "Draft"}
                            </span>
                            {item.year && (
                              <span className="font-mono text-[10px] text-zinc-500">
                                {item.dateLabel || item.year}
                              </span>
                            )}
                          </div>
                          <h3 className="font-display text-sm sm:text-base font-semibold text-white truncate">
                            {item.title}
                          </h3>
                          {item.subtitle && (
                            <p className="text-[11px] sm:text-xs text-zinc-400 line-clamp-1">
                              {item.subtitle}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Actions — aligned single row on mobile */}
                      <div className="flex items-center justify-between gap-2 border-t border-white/8 pt-2.5 md:justify-end md:border-t-0 md:pt-0 shrink-0">
                        <div className="flex items-center gap-1 sm:gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleMoveItem(visibleItems, idx, -1)}
                            disabled={idx === 0}
                            title="Move up"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-400 transition hover:text-white disabled:opacity-25"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveItem(visibleItems, idx, 1)}
                            disabled={idx === visibleItems.length - 1}
                            title="Move down"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-400 transition hover:text-white disabled:opacity-25"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleQuickPatch(
                                item,
                                { featured: !item.featured },
                                item.featured
                                  ? "Removed from featured."
                                  : "Marked as featured."
                              )
                            }
                            title="Toggle Featured"
                            className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                              item.featured
                                ? "border-[#e8a855]/45 bg-[#e8a855]/15 text-[#e8a855]"
                                : "border-white/10 text-zinc-400 hover:text-white"
                            }`}
                          >
                            <Star
                              className={`h-3.5 w-3.5 ${
                                item.featured ? "fill-current" : ""
                              }`}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleQuickPatch(
                                item,
                                {
                                  status:
                                    item.status === "published"
                                      ? "draft"
                                      : "published",
                                },
                                item.status === "published"
                                  ? "Moved to drafts."
                                  : "Published live."
                              )
                            }
                            title={
                              item.status === "published"
                                ? "Unpublish to Draft"
                                : "Publish Live"
                            }
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-400 transition hover:text-white"
                          >
                            {item.status === "published" ? (
                              <Eye className="h-3.5 w-3.5" />
                            ) : (
                              <EyeOff className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicate(item)}
                            title="Duplicate"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-400 transition hover:text-white"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3 text-xs font-medium text-zinc-100 transition hover:border-[#e8a855]/45 hover:text-[#f5c98a]"
                          >
                            <Pencil className="h-3 w-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            title="Delete"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-400 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Profile Tab */}
          {activeTab === "profile" && profile && (
            <ProfileEditor
              profile={profile}
              clientBlobEnabled={Boolean(backend?.clientBlobUpload)}
              onSave={handleSaveProfile}
            />
          )}

          {/* Security & Cloud Tab */}
          {activeTab === "security" && (
            <SecurityAndCloudPanel
              username={username}
              backend={backend}
              onCredentialsUpdated={(u) => setUsername(u)}
              onBackupImported={loadDashboardData}
              notify={notify}
            />
          )}
        </main>
      </div>

      {/* Add / Edit Item Modal */}
      <ItemEditorModal
        open={editorOpen}
        initialItem={editingItem}
        defaultCategory={editorDefaultCat}
        clientBlobEnabled={Boolean(backend?.clientBlobUpload)}
        onClose={() => setEditorOpen(false)}
        onSave={handleSaveItem}
      />

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-white/12 bg-[#0d0d11] p-5 sm:p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1.5">
              <h3 className="font-display text-lg font-semibold text-white">
                Delete &ldquo;{deleteTarget.title}&rdquo;?
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                This will permanently remove the entry from your portfolio. You
                can hide it as a Draft instead if you want to keep it.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:flex sm:justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-white/12 px-4 py-2.5 sm:py-2 text-xs text-zinc-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-500 px-4 py-2.5 sm:py-2 text-xs font-semibold text-white hover:bg-red-400 disabled:opacity-60"
              >
                {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Delete Entry
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-[max(1rem,env(safe-area-inset-bottom))] inset-x-4 sm:inset-x-auto sm:bottom-5 sm:right-5 sm:max-w-sm z-50 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium shadow-2xl backdrop-blur-md ${
            toast.tone === "error"
              ? "border-red-500/40 bg-[#1a0d10]/95 text-red-200"
              : "border-emerald-500/35 bg-[#0c1612]/95 text-emerald-100"
          }`}
        >
          {toast.tone === "error" ? (
            <AlertTriangle className="h-4 w-4 text-red-400" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          )}
          {toast.text}
        </div>
      )}
    </div>
  );
}
