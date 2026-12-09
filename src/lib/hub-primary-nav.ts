/**
 * Canonical Hub primary business navigation (VI-02).
 * Changes remains route-addressable and linked from Command Center / Data & methodology.
 * Compare / Saved / Briefings stay outside this list.
 */
export const HUB_TOOLS_URL = "https://forgeforward.app/tools" as const;

export const HUB_CHANGES_HREF = "/changes" as const;

export const HUB_PRIMARY_NAV_ITEMS = [
  { label: "Command Center", href: "/" },
  { label: "Explore", href: "/explore" },
  { label: "Competitive Landscape", href: "/competitive-landscape" },
  { label: "Registry Market", href: "/market" },
  { label: "Contention", href: "/contention" },
  { label: "Forecast", href: "/forecast" },
] as const;

export type HubPrimaryNavLabel = (typeof HUB_PRIMARY_NAV_ITEMS)[number]["label"];

export const HUB_DATA_METHODOLOGY_HREF = "/data-health";
