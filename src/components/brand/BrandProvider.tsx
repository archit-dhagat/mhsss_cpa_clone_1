"use client";

import { createContext, useContext } from "react";
import type { BrandAssets } from "./brand";

const BrandContext = createContext<BrandAssets>({ logo: null, logoReversed: null, favicon: null, ministryLogo: null });

export function BrandProvider({ assets, children }: { assets: BrandAssets; children: React.ReactNode }) {
  return <BrandContext.Provider value={assets}>{children}</BrandContext.Provider>;
}

export function useBrandAssets(): BrandAssets {
  return useContext(BrandContext);
}
