/**
 * Isolated local visual/API verification for DATA-04 release modes.
 * Does not touch production PM2 or install the December artifact into publication/.
 */
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";
import { killListenersOnPort } from "./smoke-process-utils.mjs";

const port = process.env.DATA04_VERIFY_PORT ?? "43204";
const host = "127.0.0.1";
const base = `http://${host}:${port}/tools/registry-intelligence-hub`;
const cwd = process.cwd();

function startServer(release) {
  const env = {
    ...process.env,
    NODE_ENV: "production",
    RIH_FORECAST_PUBLICATION_ENABLED: "1",
    RIH_FORECAST_LOCAL_PREVIEW: "0",
    RIH_FORECAST_PRIMARY_EXPERIENCE: "adjusted-v2",
    RIH_FORECAST_PUBLICATION_RELEASE: release,
    ...(release === "real-data-v2"
      ? {
          RIH_FORECAST_PUBLICATION_PATH:
            "src/lib/fixtures/forecast-real-data-04/experimental-registration-forecast-real-data-v2.json",
        }
      : {}),
  };
  return spawn("npx", ["next", "start", "-H", host, "-p", port], {
    cwd,
    env,
    stdio: ["ignore", "pipe", "pipe"],
  });
}

async function waitReady(child, timeoutMs = 30000) {
  const started = Date.now();
  let buf = "";
  child.stdout.on("data", (d) => {
    buf += d.toString();
  });
  child.stderr.on("data", (d) => {
    buf += d.toString();
  });
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(`${base}/forecast`);
      if (res.status === 200 || res.status === 404 || res.status === 503) return buf;
    } catch {
      // retry
    }
    await delay(500);
  }
  throw new Error(`Server not ready. Output:\n${buf}`);
}

async function checkMode(release) {
  killListenersOnPort(port);
  await delay(500);
  const child = startServer(release);
  try {
    await waitReady(child);
    const browser = await chromium.launch({ headless: true });
    const results = [];
    for (const viewport of [
      { name: "desktop", width: 1280, height: 800 },
      { name: "mobile", width: 390, height: 844 },
    ]) {
      const page = await browser.newPage({ viewport });
      await page.goto(`${base}/forecast`, { waitUntil: "networkidle" });
      const body = await page.locator("main").innerText();
      const hasDecCoverage = body.includes("Source coverage update — December 2026");
      const hasDecSnapshot = body.includes("December 7, 2026");
      const hasNovSnapshot = body.includes("November 7, 2026");
      await page.goto(`${base}/forecast/legacy`, { waitUntil: "networkidle" });
      const legacy = await page.locator("main").innerText();
      const legacyIsNov =
        legacy.includes("November 7, 2026") || legacy.includes("2026-11-07");
      results.push({
        viewport: viewport.name,
        release,
        hasDecCoverage,
        hasDecSnapshot,
        hasNovSnapshot,
        legacyIsNov,
        primaryOk: release === "real-data-v2" ? hasDecCoverage && hasDecSnapshot : !hasDecCoverage,
      });
      await page.close();
    }
    await browser.close();
    return results;
  } finally {
    child.kill("SIGTERM");
    await delay(1000);
    killListenersOnPort(port);
  }
}

const all = [];
all.push(...(await checkMode("real-data-v1")));
all.push(...(await checkMode("real-data-v2")));
console.log(JSON.stringify(all, null, 2));
const failed = all.filter((r) => !r.primaryOk || !r.legacyIsNov);
if (failed.length) {
  console.error("Verification failures", failed);
  process.exit(1);
}
console.log("DATA-04 local desktop/mobile verification passed for both release modes.");
