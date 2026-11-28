import type { Config } from "tailwindcss";
export default {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: {
    colors: { brand: { DEFAULT: "#7C3AED", lav: "#C4B5FD", sky: "#7DD3FC", mint: "#6EE7B7", navy: "#0B1020", soft: "#F8F7FF" } },
    fontFamily: { sans: ["'Plus Jakarta Sans'", "system-ui", "-apple-system", "BlinkMacSystemFont", "'Segoe UI'", "Roboto", "sans-serif"] },
    borderRadius: { "3xl": "1.75rem" },
  } },
  plugins: [],
} satisfies Config;
