/**
 * Defensible general-availability (public launch) anchors for the Historic cohort.
 *
 * First ICANN MRR reporting month is NOT treated as launch. Members without a
 * cited GA period are excluded from the year-four cohort.
 */

export type ForecastHistoricLaunchAnchor = {
  tldAsciiLabel: string;
  /** Calendar month of general availability (YYYY-MM). */
  generalAvailabilityPeriod: `${number}-${number}`;
  /** ISO date when known; otherwise the first day of the GA month. */
  generalAvailabilityDate: string;
  sourceUrl: string;
  sourceLabel: string;
  notes?: string;
};

/**
 * Curated GA anchors for the DATA-02 seed list.
 * Prefer registry/contemporaneous launch notices; use ICANNWiki/Instra when consistent.
 */
export const FORECAST_HISTORIC_LAUNCH_ANCHORS: readonly ForecastHistoricLaunchAnchor[] = [
  {
    tldAsciiLabel: "xyz",
    generalAvailabilityPeriod: "2014-06",
    generalAvailabilityDate: "2014-06-01",
    sourceUrl: "https://icannwiki.org/New_gTLD_Launch_Schedules",
    sourceLabel: "ICANNWiki New gTLD Launch Schedules",
  },
  {
    tldAsciiLabel: "club",
    generalAvailabilityPeriod: "2014-05",
    generalAvailabilityDate: "2014-05-07",
    sourceUrl: "https://icannwiki.org/New_gTLD_Launch_Schedules",
    sourceLabel: "ICANNWiki New gTLD Launch Schedules",
  },
  {
    tldAsciiLabel: "online",
    generalAvailabilityPeriod: "2015-08",
    generalAvailabilityDate: "2015-08-26",
    sourceUrl: "https://icannwiki.org/New_gTLD_Launch_Schedules",
    sourceLabel: "ICANNWiki New gTLD Launch Schedules",
  },
  {
    tldAsciiLabel: "site",
    generalAvailabilityPeriod: "2015-07",
    generalAvailabilityDate: "2015-07-15",
    sourceUrl: "https://icannwiki.org/New_gTLD_Launch_Schedules",
    sourceLabel: "ICANNWiki New gTLD Launch Schedules",
  },
  {
    tldAsciiLabel: "store",
    generalAvailabilityPeriod: "2016-06",
    generalAvailabilityDate: "2016-06-15",
    sourceUrl: "https://www.instra.com/en/new-gtlds/launch-diary?dir=asc&sort=ga_date",
    sourceLabel: "Instra new gTLD launch diary",
  },
  {
    tldAsciiLabel: "tech",
    generalAvailabilityPeriod: "2015-07",
    generalAvailabilityDate: "2015-07-29",
    sourceUrl: "https://icannwiki.org/New_gTLD_Launch_Schedules",
    sourceLabel: "ICANNWiki New gTLD Launch Schedules",
    notes: "Landrush listed 29 Jul 2015; Instra retail GA 3 Aug 2015 — same month.",
  },
  {
    tldAsciiLabel: "space",
    generalAvailabilityPeriod: "2015-01",
    generalAvailabilityDate: "2015-01-28",
    sourceUrl: "https://icannwiki.org/New_gTLD_Launch_Schedules",
    sourceLabel: "ICANNWiki New gTLD Launch Schedules",
  },
  {
    tldAsciiLabel: "website",
    generalAvailabilityPeriod: "2014-09",
    generalAvailabilityDate: "2014-09-17",
    sourceUrl: "https://icannwiki.org/New_gTLD_Launch_Schedules",
    sourceLabel: "ICANNWiki New gTLD Launch Schedules",
  },
  {
    tldAsciiLabel: "fun",
    generalAvailabilityPeriod: "2017-04",
    generalAvailabilityDate: "2017-04-06",
    sourceUrl: "https://www.instra.com/en/new-gtlds/general-availability",
    sourceLabel: "Instra general-availability diary",
  },
  {
    tldAsciiLabel: "top",
    generalAvailabilityPeriod: "2014-11",
    generalAvailabilityDate: "2014-11-17",
    sourceUrl: "https://icannwiki.org/New_gTLD_Launch_Schedules",
    sourceLabel: "ICANNWiki New gTLD Launch Schedules",
  },
  {
    tldAsciiLabel: "win",
    generalAvailabilityPeriod: "2015-08",
    generalAvailabilityDate: "2015-08-05",
    sourceUrl: "https://icannwiki.org/New_gTLD_Launch_Schedules",
    sourceLabel: "ICANNWiki New gTLD Launch Schedules",
  },
  {
    tldAsciiLabel: "wang",
    generalAvailabilityPeriod: "2014-06",
    generalAvailabilityDate: "2014-06-29",
    sourceUrl: "https://icannwiki.org/New_gTLD_Launch_Schedules",
    sourceLabel: "ICANNWiki New gTLD Launch Schedules",
  },
  {
    tldAsciiLabel: "link",
    generalAvailabilityPeriod: "2014-04",
    generalAvailabilityDate: "2014-04-15",
    sourceUrl: "https://uniregistry.link/launch-schedule/",
    sourceLabel: "Uniregistry launch schedule",
  },
  {
    tldAsciiLabel: "click",
    generalAvailabilityPeriod: "2014-11",
    generalAvailabilityDate: "2014-11-25",
    sourceUrl: "https://uniregistry.link/launch-schedule/",
    sourceLabel: "Uniregistry launch schedule",
    notes:
      "ICANNWiki table lists 25 Nov 2015 (year error). Uniregistry schedule + contemporaneous launch coverage use 25 Nov 2014; ICANN claims start 25 Nov 2014.",
  },
  {
    tldAsciiLabel: "loan",
    generalAvailabilityPeriod: "2015-08",
    generalAvailabilityDate: "2015-08-05",
    sourceUrl: "https://icannwiki.org/New_gTLD_Launch_Schedules",
    sourceLabel: "ICANNWiki New gTLD Launch Schedules",
  },
  {
    tldAsciiLabel: "party",
    generalAvailabilityPeriod: "2015-02",
    generalAvailabilityDate: "2015-02-17",
    sourceUrl: "https://www.whtop.com/news/22521-its.party-time-the-new.party-domain-ending-launches-today",
    sourceLabel: "Famous Four / WHTop launch notice (17 Feb 2015)",
    notes:
      "ICANNWiki aggregate table lists 17 Feb 2014 (inconsistent with its own sunrise window). Contemporaneous launch notice and ICANN claims use Feb 2015.",
  },
  {
    tldAsciiLabel: "science",
    generalAvailabilityPeriod: "2015-02",
    generalAvailabilityDate: "2015-02-24",
    sourceUrl: "https://icannwiki.org/New_gTLD_Launch_Schedules",
    sourceLabel: "ICANNWiki New gTLD Launch Schedules",
  },
  {
    tldAsciiLabel: "date",
    generalAvailabilityPeriod: "2015-07",
    generalAvailabilityDate: "2015-07-01",
    sourceUrl: "https://icannwiki.org/New_gTLD_Launch_Schedules",
    sourceLabel: "ICANNWiki New gTLD Launch Schedules",
  },
  {
    tldAsciiLabel: "download",
    generalAvailabilityPeriod: "2015-08",
    generalAvailabilityDate: "2015-08-05",
    sourceUrl: "https://icannwiki.org/New_gTLD_Launch_Schedules",
    sourceLabel: "ICANNWiki New gTLD Launch Schedules",
  },
  {
    tldAsciiLabel: "review",
    generalAvailabilityPeriod: "2015-07",
    generalAvailabilityDate: "2015-07-01",
    sourceUrl: "https://icannwiki.org/New_gTLD_Launch_Schedules",
    sourceLabel: "ICANNWiki New gTLD Launch Schedules",
  },
  {
    tldAsciiLabel: "global",
    generalAvailabilityPeriod: "2014-09",
    generalAvailabilityDate: "2014-09-09",
    sourceUrl: "https://icannwiki.org/New_gTLD_Launch_Schedules",
    sourceLabel: "ICANNWiki New gTLD Launch Schedules",
  },
  {
    tldAsciiLabel: "email",
    generalAvailabilityPeriod: "2014-03",
    generalAvailabilityDate: "2014-03-19",
    sourceUrl: "https://icannwiki.org/New_gTLD_Launch_Schedules",
    sourceLabel: "ICANNWiki New gTLD Launch Schedules",
  },
  {
    tldAsciiLabel: "cloud",
    generalAvailabilityPeriod: "2016-02",
    generalAvailabilityDate: "2016-02-16",
    sourceUrl: "https://icannwiki.org/New_gTLD_Launch_Schedules",
    sourceLabel: "ICANNWiki New gTLD Launch Schedules",
  },
  {
    tldAsciiLabel: "blog",
    generalAvailabilityPeriod: "2016-11",
    generalAvailabilityDate: "2016-11-21",
    sourceUrl: "https://icannwiki.org/New_gTLD_Launch_Schedules",
    sourceLabel: "ICANNWiki New gTLD Launch Schedules",
  },
  {
    tldAsciiLabel: "shop",
    generalAvailabilityPeriod: "2016-09",
    generalAvailabilityDate: "2016-09-27",
    sourceUrl: "https://www.instra.com/en/new-gtlds/general-availability",
    sourceLabel: "Instra general-availability diary",
  },
  {
    tldAsciiLabel: "app",
    generalAvailabilityPeriod: "2018-05",
    generalAvailabilityDate: "2018-05-08",
    sourceUrl: "https://www.registry.google/announcements/launch-details-for-app/",
    sourceLabel: "Google Registry launch details for .app",
    notes:
      "Confirmed counterexample: first MRR period is 2015-07 (pre-GA); public GA is 2018-05-08.",
  },
  {
    tldAsciiLabel: "art",
    generalAvailabilityPeriod: "2017-05",
    generalAvailabilityDate: "2017-05-10",
    sourceUrl: "https://www.instra.com/en/new-gtlds/general-availability",
    sourceLabel: "Instra general-availability diary",
  },
  {
    tldAsciiLabel: "design",
    generalAvailabilityPeriod: "2015-05",
    generalAvailabilityDate: "2015-05-12",
    sourceUrl: "https://icannwiki.org/New_gTLD_Launch_Schedules",
    sourceLabel: "ICANNWiki New gTLD Launch Schedules",
  },
  {
    tldAsciiLabel: "news",
    generalAvailabilityPeriod: "2015-07",
    generalAvailabilityDate: "2015-07-08",
    sourceUrl: "https://icannwiki.org/New_gTLD_Launch_Schedules",
    sourceLabel: "ICANNWiki New gTLD Launch Schedules",
  },
  {
    tldAsciiLabel: "live",
    generalAvailabilityPeriod: "2015-10",
    generalAvailabilityDate: "2015-10-21",
    sourceUrl: "https://icannwiki.org/New_gTLD_Launch_Schedules",
    sourceLabel: "ICANNWiki New gTLD Launch Schedules",
  },
  {
    tldAsciiLabel: "vip",
    generalAvailabilityPeriod: "2017-05",
    generalAvailabilityDate: "2017-05-17",
    sourceUrl: "https://www.instra.com/en/new-gtlds/general-availability",
    sourceLabel: "Instra general-availability diary",
  },
  {
    tldAsciiLabel: "work",
    generalAvailabilityPeriod: "2015-02",
    generalAvailabilityDate: "2015-02-10",
    sourceUrl: "https://icannwiki.org/New_gTLD_Launch_Schedules",
    sourceLabel: "ICANNWiki New gTLD Launch Schedules",
  },
  {
    tldAsciiLabel: "world",
    generalAvailabilityPeriod: "2015-01",
    generalAvailabilityDate: "2015-01-14",
    sourceUrl: "https://www.instra.com/en/new-gtlds/general-availability",
    sourceLabel: "Instra general-availability diary",
    notes: "ICANNWiki lists 7 Jan 2015 (EAP-style); Instra retail GA 14 Jan 2015 — same month.",
  },
  {
    tldAsciiLabel: "today",
    generalAvailabilityPeriod: "2014-02",
    generalAvailabilityDate: "2014-02-19",
    sourceUrl: "https://www.instra.com/en/new-gtlds/general-availability",
    sourceLabel: "Instra general-availability diary",
    notes: "ICANNWiki lists 12 Feb 2014 (Donuts EAP start); Instra retail GA 19 Feb 2014 — same month.",
  },
  {
    tldAsciiLabel: "digital",
    generalAvailabilityPeriod: "2014-09",
    generalAvailabilityDate: "2014-09-03",
    sourceUrl: "https://icannwiki.org/New_gTLD_Launch_Schedules",
    sourceLabel: "ICANNWiki New gTLD Launch Schedules",
  },
  {
    tldAsciiLabel: "company",
    generalAvailabilityPeriod: "2014-03",
    generalAvailabilityDate: "2014-03-12",
    sourceUrl: "https://icannwiki.org/New_gTLD_Launch_Schedules",
    sourceLabel: "ICANNWiki New gTLD Launch Schedules",
    notes: "Donuts EAP-start convention on ICANNWiki; Instra retail 19 Mar 2014 — same month.",
  },
  {
    tldAsciiLabel: "network",
    generalAvailabilityPeriod: "2014-12",
    generalAvailabilityDate: "2014-12-10",
    sourceUrl: "https://icannwiki.org/New_gTLD_Launch_Schedules",
    sourceLabel: "ICANNWiki New gTLD Launch Schedules",
  },
  {
    tldAsciiLabel: "group",
    generalAvailabilityPeriod: "2016-06",
    generalAvailabilityDate: "2016-06-08",
    sourceUrl: "https://www.instra.com/en/new-gtlds/general-availability",
    sourceLabel: "Instra general-availability diary",
  },
  {
    tldAsciiLabel: "ltd",
    generalAvailabilityPeriod: "2016-06",
    generalAvailabilityDate: "2016-06-22",
    sourceUrl: "https://www.instra.com/en/new-gtlds/general-availability",
    sourceLabel: "Instra general-availability diary",
  },
  {
    tldAsciiLabel: "icu",
    generalAvailabilityPeriod: "2018-05",
    generalAvailabilityDate: "2018-05-29",
    sourceUrl: "https://www.dnjournal.com/archive/lowdown/2018/dailyposts/20180529.htm",
    sourceLabel: "DN Journal ShortDot .icu GA notice",
    notes:
      "First MRR appears years earlier under prior operator; ShortDot public GA is 2018-05-29.",
  },
] as const;

export function launchAnchorByLabel(
  label: string,
): ForecastHistoricLaunchAnchor | null {
  const key = label.trim().toLowerCase().replace(/^\.+/, "");
  return FORECAST_HISTORIC_LAUNCH_ANCHORS.find((a) => a.tldAsciiLabel === key) ?? null;
}
