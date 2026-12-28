"use client";

import { useRef, useState } from "react";
import {
  Cloud,
  Database,
  Download,
  KeyRound,
  Loader2,
  ShieldCheck,
  Upload,
} from "lucide-react";
import type { BackendInfo } from "@/lib/types";

interface SecurityAndCloudPanelProps {
  username: string;
  backend: BackendInfo | null;
  onCredentialsUpdated: (newUsername: string) => void;
  onBackupImported: () => Promise<void>;
  notify: (message: string, tone?: "success" | "error") => void;
}

export function SecurityAndCloudPanel({
  username,
  backend,
  onCredentialsUpdated,
  onBackupImported,
  notify,
}: SecurityAndCloudPanelProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newUsername, setNewUsername] = useState(username);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingCreds, setSavingCreds] = useState(false);
  const [importing, setImporting] = useState(false);

  const handleUpdateCreds = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      notify("Enter your current password to confirm changes.", "error");
      return;
    }
    if (newPassword && newPassword.length < 8) {
      notify("New password must be at least 8 characters.", "error");
      return;
    }
    if (newPassword && newPassword !== confirmPassword) {
      notify("New passwords do not match.", "error");
      return;
    }

    setSavingCreds(true);
    try {
      const res = await fetch("/api/admin/security", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newUsername: newUsername.trim() || undefined,
          newPassword: newPassword || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Failed to update credentials.", "error");
        return;
      }
      onCredentialsUpdated(data.username || newUsername);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      notify("Admin credentials updated. Previous sessions revoked.");
    } catch {
      notify("Network error updating credentials.", "error");
    } finally {
      setSavingCreds(false);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await fetch("/api/admin/backup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: parsed.profile,
          items: parsed.items,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Failed to import backup.", "error");
        return;
      }
      await onBackupImported();
      notify(`Imported ${data.count} portfolio items successfully.`);
    } catch {
      notify("Invalid backup JSON file.", "error");
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="space-y-5 sm:space-y-8 max-w-4xl min-w-0">
      {/* Credentials */}
      <form
        onSubmit={handleUpdateCreds}
        className="rounded-2xl border border-white/10 bg-[#0d0d11] p-4 sm:p-6 space-y-4 sm:space-y-5"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#e8a855]/30 bg-[#e8a855]/10 text-[#e8a855]">
            <KeyRound className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-base sm:text-lg font-semibold text-white">
              Admin Login Credentials
            </h3>
            <p className="text-xs text-zinc-400">
              Passwords are stored with salted scrypt hashing. Updating revokes
              all other active sessions.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs text-zinc-300">
              Current Password *
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2.5 text-sm text-white focus:border-[#e8a855]/60 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-zinc-300">
              New Username
            </label>
            <input
              type="text"
              autoComplete="username"
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2.5 text-sm text-white focus:border-[#e8a855]/60 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-zinc-300">
              New Password (min 8 chars)
            </label>
            <input
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Leave blank to keep current"
              className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#e8a855]/60 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-zinc-300">
              Confirm New Password
            </label>
            <input
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2.5 text-sm text-white focus:border-[#e8a855]/60 focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={savingCreds}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#e8a855] px-5 py-2.5 text-xs font-semibold text-[#070709] transition hover:bg-[#f5c98a] disabled:opacity-60"
        >
          {savingCreds ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <ShieldCheck className="h-4 w-4" />
          )}
          Update Credentials
        </button>
      </form>

      {/* Active Backend & Cloud Deployment */}
      <section className="rounded-2xl border border-white/10 bg-[#0d0d11] p-4 sm:p-6 space-y-4 sm:space-y-5 min-w-0">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-zinc-200">
            <Cloud className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-base sm:text-lg font-semibold text-white">
              Storage &amp; Cloud Deployment
            </h3>
            <p className="text-xs text-zinc-400">
              Runs locally with zero setup, and auto-switches to Supabase /
              Vercel Blob when env vars are set.
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-white/8 bg-black/35 p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Database Adapter
            </p>
            <p className="mt-1.5 flex items-center gap-2 text-sm font-medium text-white">
              <Database className="h-4 w-4 text-[#e8a855]" />
              {backend?.database === "supabase"
                ? "Supabase Postgres"
                : "Local JSON File"}
            </p>
          </div>
          <div className="rounded-xl border border-white/8 bg-black/35 p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Media Storage
            </p>
            <p className="mt-1.5 text-sm font-medium text-white">
              {backend?.storage === "vercel-blob"
                ? "Vercel Blob (Direct)"
                : backend?.storage === "supabase-storage"
                  ? "Supabase Storage"
                  : "Local Disk (data/uploads)"}
            </p>
          </div>
          <div className="rounded-xl border border-white/8 bg-black/35 p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Auth Source
            </p>
            <p className="mt-1.5 text-sm font-medium text-white capitalize">
              {backend?.authSource || "Unknown"}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-white/8 bg-black/45 p-3.5 sm:p-4 space-y-2 min-w-0 overflow-hidden">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#e8a855]">
            Vercel Production Env Vars
          </p>
          <pre className="max-w-full overflow-x-auto font-mono text-[10px] sm:text-[11px] leading-relaxed text-zinc-300">{`ADMIN_USERNAME=your-username
ADMIN_PASSWORD=a-strong-password
SESSION_SECRET=random-32-plus-char-secret

# Persistent DB (run supabase/schema.sql first)
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Large video edit uploads (> 4.5 MB)
BLOB_READ_WRITE_TOKEN=vercel_blob_rw_...`}</pre>
        </div>
      </section>

      {/* Backup Export / Import */}
      <section className="rounded-2xl border border-white/10 bg-[#0d0d11] p-4 sm:p-6 space-y-4">
        <h3 className="font-display text-base sm:text-lg font-semibold text-white">
          Export &amp; Restore Backup
        </h3>
        <p className="text-xs text-zinc-400">
          Download your full profile and items as JSON before migrating to
          Supabase or making major edits. (Password hashes are never included.)
        </p>

        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2.5 sm:gap-3">
          <a
            href="/api/admin/backup"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-zinc-100 transition hover:border-[#e8a855]/45 hover:text-[#f5c98a]"
          >
            <Download className="h-4 w-4" />
            Download JSON Backup
          </a>
          <button
            type="button"
            disabled={importing}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-zinc-100 transition hover:border-white/30 disabled:opacity-50"
          >
            {importing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            Import JSON Backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>
      </section>
    </div>
  );
}
