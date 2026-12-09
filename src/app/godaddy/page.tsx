import type { Metadata } from "next";
import {
  GodaddyPortfolioContent,
  GodaddyPortfolioUnavailable,
} from "@/components/registry/godaddy-portfolio-content";
import { loadGodaddyPortfolioViewModel } from "@/lib/godaddy-portfolio-intelligence-server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "GoDaddy Portfolio Intelligence",
  description:
    "Public-source portfolio intelligence brief for Registry Services, LLC — applications, contention, and experimental registration scenarios.",
};

export default async function GodaddyPortfolioPage() {
  const loaded = await loadGodaddyPortfolioViewModel();
  if (loaded.status !== "ok") {
    return <GodaddyPortfolioUnavailable reason={loaded.reason} />;
  }
  return <GodaddyPortfolioContent model={loaded.model} />;
}
