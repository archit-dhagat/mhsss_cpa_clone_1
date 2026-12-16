import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          50: "#f0f4f9",
          100: "#dbe5ef",
          200: "#b8cbdf",
          300: "#8babc8",
          400: "#5b86ad",
          500: "#3b6993",
          600: "#2d537a",
          700: "#244364",
          800: "#1c3450",
          900: "#0a2a4e",
          950: "#061a33",
        },
        accent: {
          DEFAULT: "#c85a17",
          50: "#fdf3ec",
          100: "#fbe2cf",
          500: "#c85a17",
          600: "#a8480f",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
      boxShadow: {
        soft: "0 1px 2px 0 rgba(0,0,0,0.04), 0 1px 3px 0 rgba(0,0,0,0.06)",
        card: "0 1px 3px 0 rgba(0,0,0,0.06), 0 1px 2px -1px rgba(0,0,0,0.04)",
      },
    },
  },
  plugins: [],
};

export default config;
