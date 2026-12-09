import { CommandCenter } from "@/components/registry/command-center";
import { loadChangeIntelFeedWithFreshness } from "@/change-intel/load-feed-server";
import { presentationFromSearchParam } from "@/lib/presentation-mode";

const allowedStates = new Set(["ready", "loading", "empty", "error"]);

export default async function DataHealthPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const stateValue = typeof params.state === "string" ? params.state : "ready";
  const state = allowedStates.has(stateValue) ? stateValue : "ready";
  const { feed, freshness } = await loadChangeIntelFeedWithFreshness();
  const changeFeed = feed.initialized
    ? { ...feed, freshness }
    : { initialized: false as const, freshness };

  return (
    <CommandCenter
      state={state as "ready" | "loading" | "empty" | "error"}
      view="data-health"
      changeFeed={changeFeed}
      presentation={presentationFromSearchParam(
        typeof params.presentation === "string" ? params.presentation : undefined,
      )}
    />
  );
}
