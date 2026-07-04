import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: 'class',
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
      },
    },
  },
  plugins: [require("daisyui")],
  daisyui: {
    themes: [
      {
        light: {
          primary: "#FF005E",        // Brand pink
          "primary-content": "#ffffff",
          secondary: "#6b7280",      // Gray
          "secondary-content": "#ffffff",
          accent: "#FF1E8D",         // Lighter pink accent
          "accent-content": "#ffffff",
          neutral: "#1f2937",
          "neutral-content": "#ffffff",
          "base-100": "#ffffff",
          "base-200": "#f9fafb",
          "base-300": "#e5e7eb",
          "base-content": "#1f2937",
          info: "#3b82f6",
          "info-content": "#ffffff",
          success: "#22c55e",
          "success-content": "#ffffff",
          warning: "#f59e0b",
          "warning-content": "#ffffff",
          error: "#ef4444",
          "error-content": "#ffffff",
        },
      },
      {
        dark: {
          primary: "#FF005E",        // Brand pink (consistent across themes)
          "primary-content": "#ffffff",
          secondary: "#9ca3af",      // Lighter gray for dark mode
          "secondary-content": "#ffffff",
          accent: "#FF1E8D",
          "accent-content": "#ffffff",
          neutral: "#374151",
          "neutral-content": "#e5e7eb",
          "base-100": "#1f2937",     // Dark background
          "base-200": "#111827",     // Darker background
          "base-300": "#4b5563",     // Dark borders
          "base-content": "#e5e7eb", // Light text
          info: "#60a5fa",
          "info-content": "#ffffff",
          success: "#34d399",
          "success-content": "#ffffff",
          warning: "#fbbf24",
          "warning-content": "#ffffff",
          error: "#f87171",
          "error-content": "#ffffff",
        },
      },
    ],
    base: true,
    styled: true,
    utils: true,
  },
};

export default config;
