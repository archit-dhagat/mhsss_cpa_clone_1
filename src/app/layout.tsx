import type { Metadata, Viewport } from "next";
import { Fraunces, IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import { Providers } from "@/components/Providers";
import { getBrandAssets } from "@/components/brand/assets";
import { BRAND } from "@/components/brand/brand";
import "./globals.css";

// Display: Fraunces (soft, humane serif) for h1 / h2 and the wordmark.
const display = Fraunces({
  subsets: ["latin"],
  axes: ["opsz", "SOFT"],
  variable: "--font-display",
  display: "swap",
});

// Text and UI: IBM Plex Sans. Reference numbers: IBM Plex Mono.
const sans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

const brand = getBrandAssets();

export const metadata: Metadata = {
  ...(brand.favicon ? { icons: { icon: brand.favicon } } : {}),
  title: {
    default: `${BRAND.product} · ${BRAND.agency}, ${BRAND.country}`,
    template: `%s · ${BRAND.product}`,
  },
  description:
    "Find a licensed day care centre, apply to register and licence a centre, and apply for the working-parent childcare subsidy. A service of the Childcare and Protection Agency, Ministry of Human Services and Social Security, Guyana.",
  applicationName: BRAND.product,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0B3929" },
    { media: "(prefers-color-scheme: dark)", color: "#081A13" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GY" className={`${display.variable} ${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <body>
        <Providers brand={brand}>{children}</Providers>
      </body>
    </html>
  );
}
