/**
 * VI-03 Command Center Observatory — visual acceptance captures.
 * Requires a running hub on HUB_URL (isolated preview recommended).
 */
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const baseUrl =
  process.env.HUB_URL ?? "http://127.0.0.1:43142/tools/registry-intelligence-hub";
const outDir =
  process.env.VI03_SCREENSHOT_DIR ??
  path.join(process.cwd(), ".data/visual-acceptance/vi-03-command-center");

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch({ headless: true });
const manifest = [];

async function shot(page, name, options = {}) {
  const file = path.join(outDir, `${name}.png`);
  await page.screenshot({ path: file, fullPage: Boolean(options.fullPage) });
  manifest.push({ name, file, viewport: options.viewport ?? null, fullPage: Boolean(options.fullPage) });
  return file;
}

async function capturePublished(viewport, tag) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  await page.goto(`${baseUrl}/`, { waitUntil: "networkidle", timeout: 180_000 });
  await page.getByTestId("cc-obs-hero").waitFor({ timeout: 90_000 });
  await page.getByTestId("command-center-orientation-v2").waitFor({ timeout: 60_000 });
  await page.getByTestId("cc-obs-namespace-graphic").waitFor({ timeout: 30_000 });
  await page.waitForTimeout(1100); // allow settle for motion capture frame

  await shot(page, `${tag}-first-viewport`, { viewport });
  await shot(page, `${tag}-full-page`, { viewport, fullPage: true });

  // Measure mobile search control height when applicable
  if (viewport.width <= 430) {
    const box = await page.getByTestId("cc-obs-gtld-input").boundingBox();
    if (!box || box.height < 40) {
      throw new Error(`${tag} search input height too small: ${box?.height}`);
    }
  }

  await page.getByTestId("cc-obs-competitive-workspace").scrollIntoViewIfNeeded();
  await shot(page, `${tag}-competitive-workspace`, { viewport });
  const orgAvail = await page.getByTestId("cc-obs-org-concentration").innerText();
  manifest.push({ name: `${tag}-org-panel-text`, sample: orgAvail.slice(0, 240) });

  await page.getByTestId("cc-obs-research-destinations").scrollIntoViewIfNeeded();
  await shot(page, `${tag}-research-destinations`, { viewport });

  const input = page.getByTestId("cc-obs-gtld-input");
  await input.click();
  await input.fill("zzzz-not-a-real-gtld-vi03");
  await page.getByTestId("cc-obs-gtld-submit").click();
  await page
    .locator('[data-testid="cc-obs-gtld-absent"], [data-testid="cc-obs-gtld-unavailable"]')
    .first()
    .waitFor({ timeout: 15_000 });
  await shot(page, `${tag}-search-no-match`, { viewport });

  // Existing market match — live status (avoid auto-navigation on submit)
  await input.fill("com");
  await page.waitForTimeout(300);
  await page.getByTestId("cc-obs-gtld-status").waitFor({ timeout: 10_000 });
  await shot(page, `${tag}-search-existing-live`, { viewport });

  // Dual-context candidate if present in both catalogs (app is common)
  await input.fill("app");
  await page.waitForTimeout(300);
  await shot(page, `${tag}-search-dual-or-single`, { viewport });

  // Reload for motion settle frame
  await page.goto(`${baseUrl}/`, { waitUntil: "networkidle", timeout: 180_000 });
  await page.getByTestId("cc-obs-hero").waitFor({ timeout: 90_000 });
  await page.waitForTimeout(1200);
  await shot(page, `${tag}-motion-settled`, { viewport });
  await context.close();

  // Reduced-motion equivalent
  const rmContext = await browser.newContext({
    viewport,
    reducedMotion: "reduce",
  });
  const rmPage = await rmContext.newPage();
  await rmPage.goto(`${baseUrl}/`, { waitUntil: "networkidle", timeout: 180_000 });
  await rmPage.getByTestId("cc-obs-hero").waitFor({ timeout: 90_000 });
  await shot(rmPage, `${tag}-reduced-motion`, { viewport });
  await rmContext.close();
}

async function recordMotion() {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    recordVideo: { dir: outDir, size: { width: 1440, height: 900 } },
  });
  const page = await context.newPage();
  await page.goto(`${baseUrl}/`, { waitUntil: "networkidle", timeout: 180_000 });
  await page.getByTestId("cc-obs-hero").waitFor({ timeout: 90_000 });
  await page.waitForTimeout(1800);
  await context.close();
  manifest.push({ name: "desktop-motion-recording", note: "webm in outDir from Playwright" });
}

try {
  await capturePublished({ width: 1440, height: 900 }, "desktop");
  await capturePublished({ width: 390, height: 844 }, "mobile");
  await recordMotion();

  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(`${baseUrl}/`, { waitUntil: "networkidle", timeout: 180_000 });
    await page.getByTestId("cc-obs-applicant-bars").scrollIntoViewIfNeeded();
    await page.getByTestId("cc-obs-applicant-hhi").waitFor({ timeout: 30_000 });
    await shot(page, "desktop-applicant-hhi-focus", { viewport: { width: 1440, height: 900 } });
    await page.close();
  }

  await writeFile(
    path.join(outDir, "manifest.json"),
    JSON.stringify({ baseUrl, capturedAt: new Date().toISOString(), manifest }, null, 2),
  );
  console.log(`VI-03 captures written to ${outDir}`);
  console.log(JSON.stringify(manifest.map((m) => m.name), null, 2));
} finally {
  await browser.close();
}
