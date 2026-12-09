import { CommandCenter } from "@/components/registry/command-center";
import { loadChangeIntelPresentationFeed } from "@/change-intel/load-feed-server";
import {
  buildCommandCenterMarketCatalogView,
  buildCommandCenterOrgConcentrationView,
} from "@/lib/command-center-catalog-views";
import { loadRegistryMarketOverview } from "@/lib/market-baseline-ui-server";
import { loadOrganizationConcentrationModel } from "@/lib/organization-concentration-server";
import { presentationFromSearchParam } from "@/lib/presentation-mode";

const allowedStates = new Set(["ready", "loading", "empty", "error"]);

export default async function RegistryIntelligenceHubPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string; presentation?: string }>;
}) {
  const { state = "ready", presentation } = await searchParams;
  const safeState = allowedStates.has(state) ? state : "ready";

  // Independent loads — market / org failures must not block Change Intel or the page.
  const [changeFeed, marketOverviewRaw, organizationConcentrationRaw] = await Promise.all([
    loadChangeIntelPresentationFeed(),
    loadRegistryMarketOverview().catch(() => null),
    loadOrganizationConcentrationModel().catch(() => null),
  ]);

  // Compact views only on the Command Center home route — avoids serializing full
  // Market overview rows and the complete Organization concentration model.
  const marketCatalog = buildCommandCenterMarketCatalogView(marketOverviewRaw);
  const organizationConcentrationView = buildCommandCenterOrgConcentrationView(
    organizationConcentrationRaw,
  );

  return (
    <CommandCenter
      state={safeState as "ready" | "loading" | "empty" | "error"}
      changeFeed={changeFeed}
      marketCatalog={marketCatalog}
      organizationConcentrationView={organizationConcentrationView}
      presentation={presentationFromSearchParam(presentation)}
    />
  );
}
