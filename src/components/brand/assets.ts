import fs from "node:fs";
import path from "node:path";
import type { BrandAssets } from "./brand";

const EXTENSIONS = ["svg", "png", "webp"] as const;

function find(base: string, extensions: readonly string[] = EXTENSIONS): string | null {
  for (const ext of extensions) {
    try {
      if (fs.existsSync(path.join(process.cwd(), "public", "brand", `${base}.${ext}`))) {
        return `/brand/${base}.${ext}`;
      }
    } catch {
      /* unreadable folder: fall back to the text wordmark */
    }
  }
  return null;
}

/**
 * Server-only. Looks in `public/brand/` for supplied logo files so the UI can
 * switch from the interim text wordmark to the official artwork with no code
 * change. See `public/brand/README.md`.
 */
export function getBrandAssets(): BrandAssets {
  return {
    logo: find("logo"),
    logoReversed: find("logo-reversed"),
    favicon: find("favicon", ["svg", "png", "ico"]),
    ministryLogo: find("ministry-logo"),
  };
}
