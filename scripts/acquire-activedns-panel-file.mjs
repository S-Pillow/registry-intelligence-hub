#!/usr/bin/env node
/**
 * Bounded ActiveDNS public domain-list acquisition (RIH-FCAST-DATA-02).
 * Solves hashcash PoW, requests a 12h link, downloads one file, verifies SHA-256.
 * Usage: node scripts/acquire-activedns-panel-file.mjs --tld com --out-dir .data/suffix-demand/activedns-2026-11
 */
import { createHash } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir, rename, stat } from "node:fs/promises";
import { pipeline } from "node:stream/promises";
import path from "node:path";

const API = "https://activedns.net/api/public";
const UA = "RIH-Forecast-DATA-02/1.0 (+https://forgeforward.app; registry-intelligence-hub)";

function parseArgs(argv) {
  const out = { tld: null, outDir: null };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--tld") out.tld = argv[++i];
    else if (a === "--out-dir") out.outDir = argv[++i];
  }
  if (!out.tld || !out.outDir) {
    throw new Error("Usage: --tld <label> --out-dir <dir>");
  }
  return out;
}

function leadingZeroBits(buf) {
  let bits = 0;
  for (const byte of buf) {
    if (byte === 0) {
      bits += 8;
      continue;
    }
    for (let i = 7; i >= 0; i--) {
      if ((byte >> i) & 1) return bits;
      bits += 1;
    }
  }
  return bits;
}

function solvePow(salt, bits) {
  const prefix = `${salt}:`;
  let nonce = 0;
  for (;;) {
    const n = nonce.toString(16);
    const digest = createHash("sha256").update(prefix + n).digest();
    if (leadingZeroBits(digest) >= bits) return n;
    nonce += 1;
  }
}

async function fetchJson(url, headers = {}) {
  const res = await fetch(url, { headers: { "user-agent": UA, ...headers } });
  const text = await res.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }
  return { res, body, text };
}

async function main() {
  const { tld, outDir } = parseArgs(process.argv);
  const label = tld.toLowerCase().replace(/^\./, "");

  const index = await fetchJson(`${API}/domain-lists`);
  if (!index.res.ok || !index.body?.files) {
    throw new Error(`domain-lists index failed: HTTP ${index.res.status}`);
  }
  const file = index.body.files.find(
    (f) => f.name === label || (f.path && f.path.includes(`dot-${label}.txt.gz`)),
  );
  if (!file) throw new Error(`No ActiveDNS list entry for .${label}`);

  const challenge = await fetchJson(`${API}/challenge`);
  if (!challenge.res.ok || !challenge.body?.salt) {
    throw new Error(`challenge failed: HTTP ${challenge.res.status}`);
  }
  const { salt, bits, expires, signature } = challenge.body;
  const nonce = solvePow(salt, bits);
  const token = `${salt}.${expires}.${bits}.${signature}.${nonce}`;

  const linkUrl = `${API}/domain-lists/link?path=${encodeURIComponent(file.path)}`;
  let link = await fetchJson(linkUrl, { "X-PoW": token });
  if (link.res.status === 428) {
    const c2 = await fetchJson(`${API}/challenge`);
    const n2 = solvePow(c2.body.salt, c2.body.bits);
    const t2 = `${c2.body.salt}.${c2.body.expires}.${c2.body.bits}.${c2.body.signature}.${n2}`;
    link = await fetchJson(linkUrl, { "X-PoW": t2 });
  }
  if (!link.res.ok || !link.body?.url) {
    throw new Error(
      `link failed: HTTP ${link.res.status} ${JSON.stringify(link.body ?? link.text)}`,
    );
  }

  await mkdir(outDir, { recursive: true });
  const filename = path.basename(file.path);
  const dest = path.join(outDir, filename);
  const partial = `${dest}.partial`;

  const dl = await fetch(link.body.url, { headers: { "user-agent": UA } });
  if (!dl.ok || !dl.body) {
    throw new Error(`download failed: HTTP ${dl.status}`);
  }
  const hash = createHash("sha256");
  const out = createWriteStream(partial);
  const { Readable } = await import("node:stream");
  const nodeBody = Readable.fromWeb(dl.body);
  nodeBody.on("data", (chunk) => hash.update(chunk));
  await pipeline(nodeBody, out);
  const sha256 = hash.digest("hex");
  if (sha256 !== String(file.sha256).toLowerCase()) {
    throw new Error(`SHA-256 mismatch for ${filename}: got ${sha256}, expected ${file.sha256}`);
  }
  await rename(partial, dest);
  const st = await stat(dest);
  console.log(
    JSON.stringify(
      {
        ok: true,
        tld: label,
        filename,
        path: dest,
        bytes: st.size,
        sha256,
        declaredDomains: file.domains,
        indexGenerated: index.body.generated,
        linkExpires: link.body.expires,
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
