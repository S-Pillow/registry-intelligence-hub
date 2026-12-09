"use client";

import Link from "next/link";
import { Menu } from "lucide-react";
import type { ReactNode } from "react";
import {
  HUB_DATA_METHODOLOGY_HREF,
  HUB_PRIMARY_NAV_ITEMS,
  HUB_TOOLS_URL,
  type HubPrimaryNavLabel,
} from "@/lib/hub-primary-nav";
import {
  withRehearsalPresentation,
  type ProductPresentation,
} from "@/lib/presentation-mode";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

function presentationHref(href: string, presentation?: ProductPresentation) {
  if (!presentation) return href;
  return withRehearsalPresentation(href, presentation);
}

/**
 * Unified Forge/Forward + RIH chrome for Command Center and all route-owned surfaces.
 * Shared Tools destination, primary destinations, Data & methodology, and compact mobile nav.
 */
export function HubAppChrome({
  active,
  breadcrumb,
  presentation,
  showBrandHomeLink = true,
}: {
  active?: HubPrimaryNavLabel | "";
  breadcrumb?: ReactNode;
  presentation?: ProductPresentation;
  /** When false, brand mark is plain text (rare). Default links home. */
  showBrandHomeLink?: boolean;
}) {
  const homeHref = presentationHref("/", presentation);

  return (
    <>
      <header
        className="border-b border-white/10 bg-[#101923] text-white"
        data-testid="hub-forge-header"
      >
        <div className="mx-auto flex h-14 max-w-[1480px] items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
          <div className="flex min-w-0 items-center gap-6 sm:gap-8">
            {showBrandHomeLink ? (
              <Link
                href={homeHref}
                className="font-mono text-sm font-semibold tracking-[0.2em] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#72dfb4]"
              >
                FORGE<span className="text-[#72dfb4]">/</span>FORWARD
              </Link>
            ) : (
              <span className="font-mono text-sm font-semibold tracking-[0.2em]">
                FORGE<span className="text-[#72dfb4]">/</span>FORWARD
              </span>
            )}
            <nav
              aria-label="ForgeForward destinations"
              className="hidden items-center gap-6 text-sm text-slate-300 md:flex"
            >
              <Link
                href={homeHref}
                className="hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#72dfb4]"
              >
                Home
              </Link>
              <a
                href={HUB_TOOLS_URL}
                className="border-b border-[#72dfb4] py-5 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#72dfb4]"
                data-testid="hub-tools-link"
              >
                Tools
              </a>
            </nav>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Sheet>
              <SheetTrigger
                className="inline-flex size-9 items-center justify-center rounded-lg text-slate-200 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#72dfb4] md:hidden"
                aria-label="Open navigation"
                data-testid="hub-mobile-nav-trigger"
              >
                <Menu aria-hidden className="size-5" />
              </SheetTrigger>
              <SheetContent side="right" className="w-[85%] bg-white">
                <SheetHeader className="border-b">
                  <SheetTitle>Registry Intelligence Hub</SheetTitle>
                  <SheetDescription>
                    Forge/Forward tools and Hub research destinations
                  </SheetDescription>
                </SheetHeader>
                <nav
                  aria-label="Mobile navigation"
                  className="space-y-1 px-4 pb-6"
                  data-testid="hub-mobile-nav"
                >
                  <Link
                    href={homeHref}
                    className="block rounded-lg px-3 py-3 text-sm font-medium hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007d65]"
                  >
                    Home
                  </Link>
                  <a
                    href={HUB_TOOLS_URL}
                    className="block rounded-lg px-3 py-3 text-sm font-medium hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007d65]"
                    data-testid="hub-mobile-tools-link"
                  >
                    Tools
                  </a>
                  <div className="my-3 border-t" />
                  {HUB_PRIMARY_NAV_ITEMS.map((item) => {
                    const isActive = active === item.label;
                    return (
                      <Link
                        key={item.label}
                        href={presentationHref(item.href, presentation)}
                        aria-current={isActive ? "page" : undefined}
                        className={`flex items-center justify-between rounded-lg px-3 py-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007d65] ${
                          isActive
                            ? "bg-emerald-50 text-[#006a56]"
                            : "text-slate-700 hover:bg-emerald-50 hover:text-[#006a56]"
                        }`}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                  <Link
                    href={presentationHref(HUB_DATA_METHODOLOGY_HREF, presentation)}
                    className="block rounded-lg px-3 py-3 text-sm font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007d65]"
                  >
                    Data &amp; methodology
                  </Link>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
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
                  href={presentationHref(item.href, presentation)}
                  aria-current={isActive ? "page" : undefined}
                  className={`border-b-2 px-2 py-2.5 text-center text-xs font-semibold leading-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#007d65] sm:shrink-0 sm:px-3 sm:py-3 sm:text-left sm:text-sm ${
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
            href={presentationHref(HUB_DATA_METHODOLOGY_HREF, presentation)}
            className="mb-2 shrink-0 px-2 text-xs font-medium text-slate-500 underline-offset-2 hover:text-slate-800 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007d65] sm:mb-2.5 sm:px-1"
            data-testid="data-methodology-link"
          >
            Data &amp; methodology
          </Link>
        </div>
      </div>
    </>
  );
}
