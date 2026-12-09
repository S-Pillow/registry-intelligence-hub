import type { ReactNode } from "react";
import { HubAppChrome } from "@/components/registry/hub-app-chrome";
import type { HubPrimaryNavLabel } from "@/lib/hub-primary-nav";
import type { ProductPresentation } from "@/lib/presentation-mode";

/**
 * ForgeForward header + Hub primary nav for route-owned surfaces outside CommandCenter
 * (Forecast, applicant/org profiles, etc.). Delegates to the shared HubAppChrome.
 */
export function HubStandaloneChrome({
  active,
  breadcrumb,
  presentation,
}: {
  active?: HubPrimaryNavLabel | "";
  /** Optional trailing crumb (e.g. current extension on Forecast detail). */
  breadcrumb?: ReactNode;
  presentation?: ProductPresentation;
}) {
  return (
    <HubAppChrome active={active} breadcrumb={breadcrumb} presentation={presentation} />
  );
}
