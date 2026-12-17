import type { Config } from "tailwindcss";

/**
 * Childcare Portal design tokens.
 *
 * Every colour resolves to a CSS variable declared in `src/app/globals.css`
 * (RGB triplets, so `/opacity` modifiers work). Nothing here is a literal hex.
 *
 * Two variable sets exist per family:
 *   --<family>-<shade>      "fill" values  -> bg, border, ring, divide, gradient
 *   --<family>-t-<shade>    "text" values  -> text, placeholder, fill, stroke
 * In the light theme they are identical. In the dark theme they diverge so
 * that legacy markup written light-only (`bg-emerald-50 text-emerald-700`,
 * `bg-white`, `text-navy-900` ...) stays legible without `dark:` classes.
 *
 * Legacy palette names used across the existing pages are aliased:
 *   slate -> ink (neutral)     navy -> brand (green)    accent -> gold (CPA orange)
 *   emerald -> success         amber -> warning         red -> danger
 *   sky / indigo -> info
 */

const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;

type Scale = Record<string, string>;

const fill = (family: string): Scale =>
  Object.fromEntries(
    SHADES.map((s) => [String(s), `rgb(var(--${family}-${s}) / <alpha-value>)`])
  );

const text = (family: string): Scale =>
  Object.fromEntries(
    SHADES.map((s) => [
      String(s),
      `rgb(var(--${family}-t-${s}, var(--${family}-${s})) / <alpha-value>)`,
    ])
  );

const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const families = (make: (family: string) => Scale) => ({
  // design-system names
  ink: make("ink"),
  brand: make("brand"),
  gold: make("gold"),
  success: make("success"),
  warning: make("warning"),
  danger: make("danger"),
  info: make("info"),
  // legacy aliases (existing pages)
  slate: make("ink"),
  navy: make("brand"),
  accent: { ...make("gold"), DEFAULT: make("gold")["500"] },
  emerald: make("success"),
  amber: make("warning"),
  red: make("danger"),
  sky: make("info"),
  indigo: make("info"),
});

const textFamilies = families(text);

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ...families(fill),
        background: v("background"),
        foreground: v("foreground"),
        surface: v("surface"),
        raised: v("raised"),
        sunken: v("sunken"),
        muted: v("muted-fg"),
        line: { DEFAULT: v("line"), strong: v("line-strong") },
        primary: { DEFAULT: v("primary"), hover: v("primary-hover"), fg: v("primary-fg") },
        masthead: { DEFAULT: v("masthead"), fg: v("masthead-fg"), line: v("masthead-line") },
        focus: v("ring"),
        // literal white that never flips (text on the deep green footer, logo plates)
        paper: "rgb(255 255 255 / <alpha-value>)",
      },
      // `bg-white` means "card surface" throughout the legacy pages.
      backgroundColor: { white: v("surface") },
      borderColor: { DEFAULT: v("line") },
      ringColor: { DEFAULT: v("ring") },
      ringOffsetColor: { DEFAULT: v("background") },
      textColor: textFamilies,
      placeholderColor: textFamilies,
      caretColor: textFamilies,
      textDecorationColor: textFamilies,
      fill: textFamilies,
      stroke: textFamilies,
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "Cambria", "Times New Roman", "serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Consolas", "Liberation Mono", "monospace"],
      },
      fontSize: {
        "2xs": ["0.6875rem", { lineHeight: "1rem" }],
        "display-sm": ["clamp(1.875rem, 1.4rem + 2vw, 2.5rem)", { lineHeight: "1.1", letterSpacing: "-0.02em" }],
        display: ["clamp(2.25rem, 1.35rem + 3.9vw, 4rem)", { lineHeight: "1.04", letterSpacing: "-0.025em" }],
      },
      borderRadius: {
        sm: "calc(var(--radius) - 5px)",
        DEFAULT: "calc(var(--radius) - 4px)",
        md: "calc(var(--radius) - 2px)",
        lg: "var(--radius)",
        xl: "calc(var(--radius) + 4px)",
        "2xl": "calc(var(--radius) + 10px)",
      },
      boxShadow: {
        xs: "var(--shadow-xs)",
        soft: "var(--shadow-xs)",
        card: "var(--shadow-sm)",
        sm: "var(--shadow-sm)",
        md: "var(--shadow-md)",
        lg: "var(--shadow-lg)",
        xl: "var(--shadow-lg)",
        pop: "var(--shadow-md)",
        overlay: "var(--shadow-lg)",
      },
      spacing: {
        4.5: "1.125rem",
        13: "3.25rem",
        15: "3.75rem",
        18: "4.5rem",
      },
      maxWidth: { page: "87.5rem" },
      transitionTimingFunction: {
        out: "cubic-bezier(0.16, 1, 0.3, 1)",
      },
      keyframes: {
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "fade-out": { from: { opacity: "1" }, to: { opacity: "0" } },
        "pop-in": {
          from: { opacity: "0", transform: "translateY(4px) scale(0.98)" },
          to: { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "pop-out": {
          from: { opacity: "1", transform: "translateY(0) scale(1)" },
          to: { opacity: "0", transform: "translateY(4px) scale(0.98)" },
        },
        "dialog-in": {
          from: { opacity: "0", transform: "translate(-50%, -48%) scale(0.97)" },
          to: { opacity: "1", transform: "translate(-50%, -50%) scale(1)" },
        },
        "dialog-out": {
          from: { opacity: "1", transform: "translate(-50%, -50%) scale(1)" },
          to: { opacity: "0", transform: "translate(-50%, -48%) scale(0.97)" },
        },
        "slide-in-left": { from: { transform: "translateX(-100%)" }, to: { transform: "translateX(0)" } },
        "slide-out-left": { from: { transform: "translateX(0)" }, to: { transform: "translateX(-100%)" } },
        "slide-in-right": { from: { transform: "translateX(100%)" }, to: { transform: "translateX(0)" } },
        "slide-out-right": { from: { transform: "translateX(0)" }, to: { transform: "translateX(100%)" } },
        "slide-in-bottom": { from: { transform: "translateY(100%)" }, to: { transform: "translateY(0)" } },
        "slide-out-bottom": { from: { transform: "translateY(0)" }, to: { transform: "translateY(100%)" } },
        "rise-in": {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: { from: { backgroundPosition: "200% 0" }, to: { backgroundPosition: "-200% 0" } },
        // Page loader (src/components/ui/PageLoader.tsx). Each loop ends on its first frame.
        heartbeat: {
          "0%, 40%, 100%": { transform: "scale(1)" },
          "12%": { transform: "scale(1.05)" },
          "26%": { transform: "scale(1.03)" },
        },
        ripple: {
          "0%": { transform: "scale(0.95)", opacity: "0" },
          "15%": { opacity: "0.5" },
          "100%": { transform: "scale(1.3)", opacity: "0" },
        },
      },
      animation: {
        "fade-in": "fade-in 160ms ease-out both",
        "fade-out": "fade-out 120ms ease-in both",
        "pop-in": "pop-in 140ms cubic-bezier(0.16, 1, 0.3, 1) both",
        "pop-out": "pop-out 100ms ease-in both",
        "dialog-in": "dialog-in 180ms cubic-bezier(0.16, 1, 0.3, 1) both",
        "dialog-out": "dialog-out 120ms ease-in both",
        "slide-in-left": "slide-in-left 240ms cubic-bezier(0.16, 1, 0.3, 1) both",
        "slide-out-left": "slide-out-left 180ms ease-in both",
        "slide-in-right": "slide-in-right 240ms cubic-bezier(0.16, 1, 0.3, 1) both",
        "slide-out-right": "slide-out-right 180ms ease-in both",
        "slide-in-bottom": "slide-in-bottom 240ms cubic-bezier(0.16, 1, 0.3, 1) both",
        "slide-out-bottom": "slide-out-bottom 180ms ease-in both",
        "rise-in": "rise-in 500ms cubic-bezier(0.16, 1, 0.3, 1) both",
        shimmer: "shimmer 1.8s linear infinite",
        heartbeat: "heartbeat 1.4s ease-in-out infinite",
        ripple: "ripple 1.4s ease-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
