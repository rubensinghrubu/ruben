import crypto from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  AdminAuthRecord,
  BackendInfo,
  PortfolioDatabase,
  PortfolioItem,
  SiteProfile,
} from "./types";
import { DEFAULT_SEED_DATA } from "./seed";
import { slugify } from "./validation";

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "portfolio.json");

let writeQueue: Promise<unknown> = Promise.resolve();

function isSupabaseConfigured(): boolean {
  const forced = process.env.DATA_BACKEND?.toLowerCase();
  if (forced === "local") return false;
  return Boolean(
    process.env.SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

function getSupabaseClient(): SupabaseClient {
  const url = process.env.SUPABASE_URL!.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!.trim();
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function isVercelBlobConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
}

export function isSupabaseStorageConfigured(): boolean {
  return isSupabaseConfigured();
}

export async function getBackendInfo(): Promise<BackendInfo> {
  const database = isSupabaseConfigured() ? "supabase" : "local";
  const storage = isVercelBlobConfigured()
    ? "vercel-blob"
    : isSupabaseStorageConfigured()
      ? "supabase-storage"
      : "local";
  const onVercel = process.env.VERCEL === "1";
  const ephemeralWarning = onVercel && (database === "local" || storage === "local");

  const stored = await getStoredAdminAuth();
  const hasEnvUser = Boolean(process.env.ADMIN_USERNAME?.trim());
  const hasEnvPass = Boolean(
    process.env.ADMIN_PASSWORD_HASH?.trim() || process.env.ADMIN_PASSWORD?.trim()
  );
  const forceEnv = process.env.ADMIN_FORCE_ENV_AUTH === "true";

  let authSource: BackendInfo["authSource"] = "unconfigured";
  if (!forceEnv && stored?.username && stored?.passwordHash) {
    authSource = "database";
  } else if (hasEnvUser && hasEnvPass) {
    authSource = "env";
  }

  return {
    database,
    storage,
    clientBlobUpload: isVercelBlobConfigured(),
    ephemeralWarning,
    authConfigured: authSource !== "unconfigured",
    authSource,
  };
}

// ---------- Local JSON file helpers ----------

async function readLocalDb(): Promise<PortfolioDatabase> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<PortfolioDatabase>;
    return {
      profile: {
        ...DEFAULT_SEED_DATA.profile,
        ...(parsed.profile || {}),
        sections: {
          ...DEFAULT_SEED_DATA.profile.sections,
          ...(parsed.profile?.sections || {}),
        },
      },
      items: Array.isArray(parsed.items) ? parsed.items : DEFAULT_SEED_DATA.items,
      admin: parsed.admin,
    };
  } catch (error) {
    const err = error as NodeJS.ErrnoException;
    if (err.code === "ENOENT") {
      const fresh: PortfolioDatabase = structuredClone(DEFAULT_SEED_DATA);
      try {
        await writeLocalDb(fresh);
      } catch {
        // Read-only filesystem fallback (e.g., Vercel preview without Supabase)
      }
      return fresh;
    }
    throw error;
  }
}

async function writeLocalDb(db: PortfolioDatabase): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpFile = `${DATA_FILE}.${crypto.randomBytes(6).toString("hex")}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(db, null, 2), "utf8");
  await fs.rename(tmpFile, DATA_FILE);
}

function withLocalLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(fn, fn);
  writeQueue = next.catch(() => undefined);
  return next;
}

// ---------- Supabase mappers ----------

interface DbItemRow {
  id: string;
  slug: string;
  category: PortfolioItem["category"];
  title: string;
  subtitle: string;
  description: string;
  cover_url: string;
  video_url: string;
  video_aspect: PortfolioItem["videoAspect"];
  video_duration: string;
  gallery: string[];
  tags: string[];
  year: string;
  date_label: string;
  featured: boolean;
  status: PortfolioItem["status"];
  sort_order: number;
  external_url: string;
  repo_url: string;
  client: string;
  role: string;
  issuer: string;
  project_status: PortfolioItem["projectStatus"];
  metrics: string;
  created_at: string;
  updated_at: string;
}

function rowToItem(row: DbItemRow): PortfolioItem {
  return {
    id: row.id,
    slug: row.slug,
    category: row.category,
    title: row.title,
    subtitle: row.subtitle || "",
    description: row.description || "",
    coverUrl: row.cover_url || "",
    videoUrl: row.video_url || "",
    videoAspect: row.video_aspect || "16:9",
    videoDuration: row.video_duration || "",
    gallery: Array.isArray(row.gallery) ? row.gallery : [],
    tags: Array.isArray(row.tags) ? row.tags : [],
    year: row.year || "",
    dateLabel: row.date_label || "",
    featured: Boolean(row.featured),
    status: row.status || "published",
    sortOrder: typeof row.sort_order === "number" ? row.sort_order : 0,
    externalUrl: row.external_url || "",
    repoUrl: row.repo_url || "",
    client: row.client || "",
    role: row.role || "",
    issuer: row.issuer || "",
    projectStatus: row.project_status || "live",
    metrics: row.metrics || "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function itemToRow(item: PortfolioItem): DbItemRow {
  return {
    id: item.id,
    slug: item.slug,
    category: item.category,
    title: item.title,
    subtitle: item.subtitle,
    description: item.description,
    cover_url: item.coverUrl,
    video_url: item.videoUrl,
    video_aspect: item.videoAspect,
    video_duration: item.videoDuration,
    gallery: item.gallery,
    tags: item.tags,
    year: item.year,
    date_label: item.dateLabel,
    featured: item.featured,
    status: item.status,
    sort_order: item.sortOrder,
    external_url: item.externalUrl,
    repo_url: item.repoUrl,
    client: item.client,
    role: item.role,
    issuer: item.issuer,
    project_status: item.projectStatus,
    metrics: item.metrics,
    created_at: item.createdAt,
    updated_at: item.updatedAt,
  };
}

function sortItems(items: PortfolioItem[]): PortfolioItem[] {
  return [...items].sort((a, b) => {
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

function makeUniqueSlug(
  desired: string,
  title: string,
  existing: PortfolioItem[],
  excludeId?: string
): string {
  const base = slugify(desired || title);
  const taken = new Set(
    existing.filter((i) => i.id !== excludeId).map((i) => i.slug.toLowerCase())
  );
  if (!taken.has(base)) return base;
  let counter = 2;
  while (taken.has(`${base}-${counter}`)) counter += 1;
  return `${base}-${counter}`;
}

// ---------- Public & Admin API ----------

export async function getAllSiteData(): Promise<{
  profile: SiteProfile;
  items: PortfolioItem[];
}> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const [profileRes, itemsRes] = await Promise.all([
      supabase
        .from("portfolio_profile")
        .select("data")
        .eq("id", 1)
        .maybeSingle(),
      supabase
        .from("portfolio_items")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false }),
    ]);

    if (profileRes.error) throw new Error(profileRes.error.message);
    if (itemsRes.error) throw new Error(itemsRes.error.message);

    const profile: SiteProfile = profileRes.data?.data
      ? {
          ...DEFAULT_SEED_DATA.profile,
          ...(profileRes.data.data as Partial<SiteProfile>),
          sections: {
            ...DEFAULT_SEED_DATA.profile.sections,
            ...((profileRes.data.data as Partial<SiteProfile>).sections || {}),
          },
        }
      : DEFAULT_SEED_DATA.profile;

    let items = (itemsRes.data as DbItemRow[] | null)?.map(rowToItem) ?? [];

    if (!profileRes.data) {
      await supabase.from("portfolio_profile").upsert({
        id: 1,
        data: profile,
        updated_at: profile.updatedAt,
      });

      if (items.length === 0 && DEFAULT_SEED_DATA.items.length > 0) {
        const seedRows = DEFAULT_SEED_DATA.items.map(itemToRow);
        const { error: seedErr } = await supabase
          .from("portfolio_items")
          .upsert(seedRows, { onConflict: "id" });
        if (!seedErr) {
          items = DEFAULT_SEED_DATA.items;
        }
      }
    }

    return { profile, items: sortItems(items) };
  }

  const db = await readLocalDb();
  return { profile: db.profile, items: sortItems(db.items) };
}

export async function getPublicSiteData(): Promise<{
  profile: SiteProfile;
  items: PortfolioItem[];
}> {
  const data = await getAllSiteData();
  return {
    profile: data.profile,
    items: data.items.filter((item) => item.status === "published"),
  };
}

export async function getItemById(id: string): Promise<PortfolioItem | null> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("portfolio_items")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? rowToItem(data as DbItemRow) : null;
  }
  const db = await readLocalDb();
  return db.items.find((i) => i.id === id) ?? null;
}

export async function getItemBySlug(
  slug: string,
  includeDrafts = false
): Promise<PortfolioItem | null> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    let query = supabase.from("portfolio_items").select("*").eq("slug", slug);
    if (!includeDrafts) query = query.eq("status", "published");
    const { data, error } = await query.maybeSingle();
    if (error) throw new Error(error.message);
    return data ? rowToItem(data as DbItemRow) : null;
  }
  const db = await readLocalDb();
  return (
    db.items.find(
      (i) => i.slug === slug && (includeDrafts || i.status === "published")
    ) ?? null
  );
}

export async function updateProfile(
  profile: Omit<SiteProfile, "updatedAt">
): Promise<SiteProfile> {
  const updated: SiteProfile = {
    ...profile,
    updatedAt: new Date().toISOString(),
  };

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from("portfolio_profile").upsert({
      id: 1,
      data: updated,
      updated_at: updated.updatedAt,
    });
    if (error) throw new Error(error.message);
    return updated;
  }

  return withLocalLock(async () => {
    const db = await readLocalDb();
    db.profile = updated;
    await writeLocalDb(db);
    return updated;
  });
}

export type NewPortfolioItemInput = Omit<
  PortfolioItem,
  "id" | "slug" | "sortOrder" | "createdAt" | "updatedAt"
> & {
  slug?: string;
  sortOrder?: number;
};

export async function createItem(
  input: NewPortfolioItemInput
): Promise<PortfolioItem> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const { data: existingRows, error: listErr } = await supabase
      .from("portfolio_items")
      .select("id, slug, sort_order");
    if (listErr) throw new Error(listErr.message);

    const existing = (existingRows || []).map((r) => ({
      id: r.id as string,
      slug: r.slug as string,
      sortOrder: (r.sort_order as number) ?? 0,
    })) as PortfolioItem[];

    const minSort = existing.reduce(
      (min, i) => Math.min(min, i.sortOrder),
      1
    );
    const item: PortfolioItem = {
      ...input,
      id: `item-${crypto.randomUUID()}`,
      slug: makeUniqueSlug(input.slug || "", input.title, existing),
      sortOrder:
        typeof input.sortOrder === "number" ? input.sortOrder : minSort - 1,
      createdAt: now,
      updatedAt: now,
    };

    const { error } = await supabase
      .from("portfolio_items")
      .insert(itemToRow(item));
    if (error) throw new Error(error.message);
    return item;
  }

  return withLocalLock(async () => {
    const db = await readLocalDb();
    const minSort = db.items.reduce(
      (min, i) => Math.min(min, i.sortOrder),
      1
    );
    const item: PortfolioItem = {
      ...input,
      id: `item-${crypto.randomUUID()}`,
      slug: makeUniqueSlug(input.slug || "", input.title, db.items),
      sortOrder:
        typeof input.sortOrder === "number" ? input.sortOrder : minSort - 1,
      createdAt: now,
      updatedAt: now,
    };
    db.items.push(item);
    await writeLocalDb(db);
    return item;
  });
}

export async function updateItem(
  id: string,
  patch: Partial<Omit<PortfolioItem, "id" | "createdAt" | "updatedAt">>
): Promise<PortfolioItem | null> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const current = await getItemById(id);
    if (!current) return null;

    const { data: slugRows } = await supabase
      .from("portfolio_items")
      .select("id, slug");
    const existing = (slugRows || []).map((r) => ({
      id: r.id as string,
      slug: r.slug as string,
    })) as PortfolioItem[];

    const nextSlug =
      patch.slug !== undefined
        ? makeUniqueSlug(
            patch.slug,
            patch.title ?? current.title,
            existing,
            id
          )
        : current.slug;

    const updated: PortfolioItem = {
      ...current,
      ...patch,
      id: current.id,
      slug: nextSlug,
      createdAt: current.createdAt,
      updatedAt: now,
    };

    const { error } = await supabase
      .from("portfolio_items")
      .update(itemToRow(updated))
      .eq("id", id);
    if (error) throw new Error(error.message);
    return updated;
  }

  return withLocalLock(async () => {
    const db = await readLocalDb();
    const idx = db.items.findIndex((i) => i.id === id);
    if (idx === -1) return null;
    const current = db.items[idx];
    const nextSlug =
      patch.slug !== undefined
        ? makeUniqueSlug(
            patch.slug,
            patch.title ?? current.title,
            db.items,
            id
          )
        : current.slug;

    const updated: PortfolioItem = {
      ...current,
      ...patch,
      id: current.id,
      slug: nextSlug,
      createdAt: current.createdAt,
      updatedAt: now,
    };
    db.items[idx] = updated;
    await writeLocalDb(db);
    return updated;
  });
}

export async function deleteItem(id: string): Promise<PortfolioItem | null> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const current = await getItemById(id);
    if (!current) return null;
    const { error } = await supabase
      .from("portfolio_items")
      .delete()
      .eq("id", id);
    if (error) throw new Error(error.message);
    return current;
  }

  return withLocalLock(async () => {
    const db = await readLocalDb();
    const idx = db.items.findIndex((i) => i.id === id);
    if (idx === -1) return null;
    const [removed] = db.items.splice(idx, 1);
    await writeLocalDb(db);
    return removed;
  });
}

export async function reorderItems(orderedIds: string[]): Promise<PortfolioItem[]> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const now = new Date().toISOString();
    await Promise.all(
      orderedIds.map((id, idx) =>
        supabase
          .from("portfolio_items")
          .update({ sort_order: idx + 1, updated_at: now })
          .eq("id", id)
      )
    );
    const { items } = await getAllSiteData();
    return items;
  }

  return withLocalLock(async () => {
    const db = await readLocalDb();
    const orderMap = new Map<string, number>();
    orderedIds.forEach((id, idx) => orderMap.set(id, idx + 1));
    let tail = orderedIds.length + 1;
    const now = new Date().toISOString();

    db.items = sortItems(db.items).map((item) => {
      const assigned = orderMap.get(item.id);
      return {
        ...item,
        sortOrder: assigned ?? tail++,
        updatedAt: assigned ? now : item.updatedAt,
      };
    });
    await writeLocalDb(db);
    return sortItems(db.items);
  });
}

export async function replaceAllData(
  profile: Omit<SiteProfile, "updatedAt">,
  items: Array<NewPortfolioItemInput & { id?: string; createdAt?: string; updatedAt?: string }>
): Promise<{ profile: SiteProfile; items: PortfolioItem[] }> {
  const now = new Date().toISOString();
  const nextProfile: SiteProfile = { ...profile, updatedAt: now };
  const built: PortfolioItem[] = [];

  items.forEach((raw, idx) => {
    built.push({
      id: raw.id?.trim() || `item-${crypto.randomUUID()}`,
      slug: makeUniqueSlug(raw.slug || "", raw.title, built),
      category: raw.category,
      title: raw.title,
      subtitle: raw.subtitle || "",
      description: raw.description || "",
      coverUrl: raw.coverUrl || "",
      videoUrl: raw.videoUrl || "",
      videoAspect: raw.videoAspect || "16:9",
      videoDuration: raw.videoDuration || "",
      gallery: Array.isArray(raw.gallery) ? raw.gallery : [],
      tags: Array.isArray(raw.tags) ? raw.tags : [],
      year: raw.year || "",
      dateLabel: raw.dateLabel || "",
      featured: Boolean(raw.featured),
      status: raw.status || "published",
      sortOrder: typeof raw.sortOrder === "number" ? raw.sortOrder : idx + 1,
      externalUrl: raw.externalUrl || "",
      repoUrl: raw.repoUrl || "",
      client: raw.client || "",
      role: raw.role || "",
      issuer: raw.issuer || "",
      projectStatus: raw.projectStatus || "live",
      metrics: raw.metrics || "",
      createdAt: raw.createdAt || now,
      updatedAt: now,
    });
  });

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const { error: pErr } = await supabase.from("portfolio_profile").upsert({
      id: 1,
      data: nextProfile,
      updated_at: now,
    });
    if (pErr) throw new Error(pErr.message);

    const { error: delErr } = await supabase
      .from("portfolio_items")
      .delete()
      .neq("id", "__never__");
    if (delErr) throw new Error(delErr.message);

    if (built.length > 0) {
      const { error: insErr } = await supabase
        .from("portfolio_items")
        .insert(built.map(itemToRow));
      if (insErr) throw new Error(insErr.message);
    }

    return { profile: nextProfile, items: sortItems(built) };
  }

  return withLocalLock(async () => {
    const db = await readLocalDb();
    db.profile = nextProfile;
    db.items = built;
    await writeLocalDb(db);
    return { profile: nextProfile, items: sortItems(built) };
  });
}

// ---------- Admin Auth persistence ----------

export async function getStoredAdminAuth(): Promise<AdminAuthRecord | null> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("portfolio_admin")
      .select("username, password_hash, session_version, updated_at")
      .eq("id", 1)
      .maybeSingle();
    if (error || !data) return null;
    return {
      username: data.username as string,
      passwordHash: data.password_hash as string,
      sessionVersion: Number(data.session_version) || 1,
      updatedAt: (data.updated_at as string) || new Date().toISOString(),
    };
  }

  const db = await readLocalDb();
  return db.admin ?? null;
}

export async function updateStoredAdminAuth(
  record: AdminAuthRecord
): Promise<AdminAuthRecord> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from("portfolio_admin").upsert({
      id: 1,
      username: record.username,
      password_hash: record.passwordHash,
      session_version: record.sessionVersion,
      updated_at: record.updatedAt,
    });
    if (error) throw new Error(error.message);
    return record;
  }

  return withLocalLock(async () => {
    const db = await readLocalDb();
    db.admin = record;
    await writeLocalDb(db);
    return record;
  });
}
