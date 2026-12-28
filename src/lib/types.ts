export type ItemCategory = "work" | "project" | "video" | "achievement" | "certificate";

export type ItemStatus = "published" | "draft";

export type ProjectStatus = "live" | "in_progress" | "open_source" | "archived";

export type VideoAspect = "16:9" | "9:16" | "4:3" | "1:1" | "21:9";

export interface SocialLink {
  id: string;
  label: string;
  url: string;
}

export interface StatItem {
  id: string;
  label: string;
  value: string;
}

export interface SectionVisibility {
  works: boolean;
  projects: boolean;
  videos: boolean;
  achievements: boolean;
  certificates: boolean;
  about: boolean;
  contact: boolean;
}

export interface SiteProfile {
  brandName: string;
  displayName: string;
  eyebrow: string;
  heroHeadline: string;
  heroAccent: string;
  heroSubheadline: string;
  availabilityEnabled: boolean;
  availabilityText: string;
  location: string;
  email: string;
  bio: string;
  portraitUrl: string;
  showreelUrl: string;
  showreelPosterUrl: string;
  showreelTitle: string;
  showreelDuration: string;
  skills: string[];
  stats: StatItem[];
  socials: SocialLink[];
  sections: SectionVisibility;
  footerNote: string;
  loadingScreenEnabled: boolean;
  loadingScreenImageUrl: string;
  loadingScreenText: string;
  loadingScreenDuration: number;
  updatedAt: string;
}

export interface PortfolioItem {
  id: string;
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
  tags: string[];
  year: string;
  dateLabel: string;
  featured: boolean;
  status: ItemStatus;
  sortOrder: number;
  externalUrl: string;
  repoUrl: string;
  client: string;
  role: string;
  issuer: string;
  projectStatus: ProjectStatus;
  metrics: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminAuthRecord {
  username: string;
  passwordHash: string;
  sessionVersion: number;
  updatedAt: string;
}

export interface PortfolioDatabase {
  profile: SiteProfile;
  items: PortfolioItem[];
  admin?: AdminAuthRecord;
}

export interface BackendInfo {
  database: "supabase" | "local";
  storage: "vercel-blob" | "supabase-storage" | "local";
  clientBlobUpload: boolean;
  ephemeralWarning: boolean;
  authConfigured: boolean;
  authSource: "database" | "env" | "unconfigured";
}

export interface AdminSession {
  username: string;
  sessionVersion: number;
  exp: number;
}
