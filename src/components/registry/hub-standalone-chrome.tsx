import Link from "next/link";
import type { ReactNode } from "react";
import {
  HUB_DATA_METHODOLOGY_HREF,
  HUB_PRIMARY_NAV_ITEMS,
  type HubPrimaryNavLabel,
} from "@/lib/hub-primary-nav";

/**
 * ForgeForward header + Hub primary nav for route-owned surfaces outside CommandCenter
 * (Forecast, applicant/org profiles, etc.). Matches HubNav wrap behavior for narrow widths.
 */
export function HubStandaloneChrome({
  active,
  breadcrumb,
}: {
  active?: HubPrimaryNavLabel | "";
  /** Optional trailing crumb (e.g. current extension on Forecast detail). */
  breadcrumb?: ReactNode;
}) {
  return (
    <>
      <header className="border-b border-white/10 bg-[#101923] text-white">
        <div className="mx-auto flex h-14 max-w-[1480px] items-center px-4 sm:px-6">
          <Link href="/" className="font-mono text-sm font-semibold tracking-[0.2em]">
            FORGE<span className="text-[#72dfb4]">/</span>FORWARD
          </Link>
        </div>
      </header>
      <div className="border-b bg-white" data-testid="hub-primary-nav">
        <div className="mx-auto flex max-w-[1480px] flex-wrap items-end justify-between gap-2 px-2 sm:px-6">
          <nav
            aria-label="Hub business navigation"
            className="grid flex-1 grid-cols-2 gap-x-0 sm:flex sm:items-center sm:gap-1 sm:overflow-x-auto md:grid-cols-3 lg:flex"
          >
            {HUB_PRIMARY_NAV_ITEMS.map((item) => {
              const isActive = active === item.label;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`border-b-2 px-2 py-2.5 text-center text-xs font-semibold leading-tight sm:shrink-0 sm:px-3 sm:py-3 sm:text-left sm:text-sm ${
                    isActive
                      ? "border-[#007d65] text-[#006a56]"
                      : "border-transparent text-slate-600 hover:text-slate-950"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            {breadcrumb}
          </nav>
          <Link
            href={HUB_DATA_METHODOLOGY_HREF}
            className="mb-2 shrink-0 px-2 text-xs font-medium text-slate-500 underline-offset-2 hover:text-slate-800 hover:underline sm:mb-2.5 sm:px-1"
            data-testid="data-methodology-link"
          >
            Data &amp; methodology
          </Link>
        </div>
      </div>
    </>
  );
}
