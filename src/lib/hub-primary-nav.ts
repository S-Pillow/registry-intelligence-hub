/**
 * Canonical Hub primary business navigation.
 * Compare / Saved / Briefings / Data Health stay route-addressable outside this list.
 */
export const HUB_PRIMARY_NAV_ITEMS = [
  { label: "Command Center", href: "/" },
  { label: "Explore", href: "/explore" },
  { label: "Competitive Landscape", href: "/competitive-landscape" },
  { label: "Registry Market", href: "/market" },
  { label: "Contention", href: "/contention" },
  { label: "Changes", href: "/changes" },
  { label: "Forecast", href: "/forecast" },
] as const;

export type HubPrimaryNavLabel = (typeof HUB_PRIMARY_NAV_ITEMS)[number]["label"];

export const HUB_DATA_METHODOLOGY_HREF = "/data-health";
