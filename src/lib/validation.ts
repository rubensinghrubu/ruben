import { z } from "zod";

export function isSafeUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/['"`]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base.slice(0, 72) || "item";
}

const safeUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .refine(isSafeUrl, "URL must start with https://, http://, or /");

export const itemCategorySchema = z.enum([
  "work",
  "project",
  "video",
  "achievement",
  "certificate",
]);

export const itemStatusSchema = z.enum(["published", "draft"]);

export const projectStatusSchema = z.enum([
  "live",
  "in_progress",
  "open_source",
  "archived",
]);

export const videoAspectSchema = z.enum([
  "16:9",
  "9:16",
  "4:3",
  "1:1",
  "21:9",
]);

export const itemInputSchema = z.object({
  slug: z.string().trim().max(96).optional().default(""),
  category: itemCategorySchema,
  title: z.string().trim().min(1, "Title is required").max(160),
  subtitle: z.string().trim().max(260).optional().default(""),
  description: z.string().trim().max(8000).optional().default(""),
  coverUrl: safeUrlSchema.optional().default(""),
  videoUrl: safeUrlSchema.optional().default(""),
  videoAspect: videoAspectSchema.optional().default("16:9"),
  videoDuration: z.string().trim().max(32).optional().default(""),
  gallery: z.array(safeUrlSchema).max(24).optional().default([]),
  tags: z
    .array(z.string().trim().min(1).max(40))
    .max(20)
    .optional()
    .default([]),
  year: z.string().trim().max(16).optional().default(""),
  dateLabel: z.string().trim().max(64).optional().default(""),
  featured: z.boolean().optional().default(false),
  status: itemStatusSchema.optional().default("published"),
  sortOrder: z.number().int().min(-10000).max(100000).optional(),
  externalUrl: safeUrlSchema.optional().default(""),
  repoUrl: safeUrlSchema.optional().default(""),
  client: z.string().trim().max(120).optional().default(""),
  role: z.string().trim().max(120).optional().default(""),
  issuer: z.string().trim().max(160).optional().default(""),
  projectStatus: projectStatusSchema.optional().default("live"),
  metrics: z.string().trim().max(160).optional().default(""),
});

export const itemPatchSchema = itemInputSchema.partial();

export const socialLinkSchema = z.object({
  id: z.string().trim().min(1).max(64),
  label: z.string().trim().min(1).max(40),
  url: safeUrlSchema.refine((v) => v.length > 0, "Social URL is required"),
});

export const statItemSchema = z.object({
  id: z.string().trim().min(1).max(64),
  label: z.string().trim().min(1).max(48),
  value: z.string().trim().min(1).max(24),
});

export const sectionsSchema = z.object({
  works: z.boolean(),
  projects: z.boolean(),
  videos: z.boolean(),
  achievements: z.boolean(),
  certificates: z.boolean().default(true),
  about: z.boolean(),
  contact: z.boolean(),
});

export const profileSchema = z.object({
  brandName: z.string().trim().min(1, "Brand name is required").max(40),
  displayName: z.string().trim().min(1, "Display name is required").max(80),
  eyebrow: z.string().trim().max(120).default(""),
  heroHeadline: z.string().trim().min(1, "Headline is required").max(160),
  heroAccent: z.string().trim().max(80).default(""),
  heroSubheadline: z.string().trim().max(420).default(""),
  availabilityEnabled: z.boolean().default(true),
  availabilityText: z.string().trim().max(80).default(""),
  location: z.string().trim().max(80).default(""),
  email: z
    .string()
    .trim()
    .max(160)
    .refine(
      (v) => v === "" || z.string().email().safeParse(v).success,
      "Please enter a valid email address"
    )
    .default(""),
  bio: z.string().trim().max(4000).default(""),
  portraitUrl: safeUrlSchema.default(""),
  showreelUrl: safeUrlSchema.default(""),
  showreelPosterUrl: safeUrlSchema.default(""),
  showreelTitle: z.string().trim().max(120).default(""),
  showreelDuration: z.string().trim().max(32).default(""),
  skills: z.array(z.string().trim().min(1).max(40)).max(32).default([]),
  stats: z.array(statItemSchema).max(6).default([]),
  socials: z.array(socialLinkSchema).max(12).default([]),
  sections: sectionsSchema,
  footerNote: z.string().trim().max(200).default(""),
  loadingScreenEnabled: z.boolean().default(true),
  loadingScreenImageUrl: safeUrlSchema.default(""),
  loadingScreenText: z.string().trim().max(80).default(""),
  loadingScreenDuration: z.number().min(0.5).max(10).default(2.2),
});

export const loginSchema = z.object({
  username: z.string().trim().min(1, "Username is required").max(80),
  password: z.string().min(1, "Password is required").max(256),
  rememberMe: z.boolean().optional().default(false),
});

export const changeCredentialsSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required").max(256),
  newUsername: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters")
    .max(64)
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Username can only contain letters, numbers, dots, underscores, and hyphens"
    )
    .optional(),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters")
    .max(256)
    .optional(),
});

export const reorderSchema = z.object({
  orderedIds: z.array(z.string().trim().min(1).max(80)).min(1).max(500),
});

export const backupImportSchema = z.object({
  profile: profileSchema,
  items: z.array(
    itemInputSchema.extend({
      id: z.string().trim().min(1).max(80).optional(),
      createdAt: z.string().optional(),
      updatedAt: z.string().optional(),
    })
  ),
});
