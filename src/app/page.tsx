import type { Metadata } from "next";
import { PortfolioClient } from "@/components/PortfolioClient";
import { getPublicSiteData } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  try {
    const { profile } = await getPublicSiteData();
    return {
      title: `${profile.displayName}`,
      description:
        profile.heroSubheadline ||
        "Websites, prototypes, competition wins, certificates, and creative side quests.",
    };
  } catch {
    return {
      title: "Portfolio — Software Engineer & Builder",
      description:
        "Websites, prototypes, competition wins, certificates, and creative side quests.",
    };
  }
}

export default async function HomePage() {
  const { profile, items } = await getPublicSiteData();
  return <PortfolioClient profile={profile} items={items} />;
}
