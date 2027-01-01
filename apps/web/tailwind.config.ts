import type { Config } from "tailwindcss";

/**
 * TACTICA White theme.
 * Token names are kept stable (canvas/surface/ink/...) so every page flips
 * to the light palette without touching component markup.
 */
const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#FFFFFF",
        charcoal: "#F7F8FA",
        surface: "#FFFFFF",
        surfaceAlt: "#F1F4F8",
        border: "#E3E8EF",
        ink: "#0B0F14",
        muted: "#5B6675",
        // Legacy "primary text" token from the dark theme. Must stay dark on white.
        parchment: "#0B0F14",
        brass: "#B98A00",
        gold: "#B98A00",
        goldBright: "#FCD116",
        goldDeep: "#8F6A00",
        pitch: "#006B3F",
        emeraldAccent: "#07652B",
        cobalt: "#1D4ED8",
        amberWarn: "#8F4E00",
        crimson: "#BD0F22",
        scarlet: "#E11D37",
      },
      fontFamily: {
        serif: ["var(--font-playfair)", "Georgia", "serif"],
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        soft: "0 1px 2px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.06)",
        lift: "0 2px 4px rgba(15,23,42,0.05), 0 24px 48px rgba(15,23,42,0.10)",
      },
      keyframes: {
        "fade-up": { "0%": { opacity: "0", transform: "translateY(18px)" }, "100%": { opacity: "1", transform: "none" } },
        "fade-in": { "0%": { opacity: "0" }, "100%": { opacity: "1" } },
        "scale-in": { "0%": { opacity: "0", transform: "scale(.94)" }, "100%": { opacity: "1", transform: "none" } },
        float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-8px)" } },
        "spin-slow": { to: { transform: "rotate(360deg)" } },
        marquee: { from: { transform: "translateX(0)" }, to: { transform: "translateX(-50%)" } },
      },
      animation: {
        "fade-up": "fade-up .7s cubic-bezier(.22,1,.36,1) both",
        "fade-in": "fade-in .6s ease both",
        "scale-in": "scale-in .5s cubic-bezier(.22,1,.36,1) both",
        float: "float 5s ease-in-out infinite",
        "spin-slow": "spin-slow 14s linear infinite",
        marquee: "marquee 28s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
