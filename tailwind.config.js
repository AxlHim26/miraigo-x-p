/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./src/features/web/**/*.{ts,tsx}",
    "./src/app/**/*.web.tsx",
    "./src/components/**/*.web.tsx",
  ],
  theme: {
    extend: {
      animation: {
        "kanji-drop": "kanjiDrop linear infinite",
        "float-card": "floatCard 6s ease-in-out infinite",
        "pulse-slow": "pulseSlow 8s ease-in-out infinite",
      },
      keyframes: {
        kanjiDrop: {
          "0%": { transform: "translateY(-10%)", opacity: "0" },
          "10%": { opacity: "1" },
          "90%": { opacity: "1" },
          "100%": { transform: "translateY(110vh)", opacity: "0" },
        },
        floatCard: {
          "0%, 100%": { transform: "translateY(0) rotate(0deg)" },
          "50%": { transform: "translateY(-20px) rotate(2deg)" },
        },
        pulseSlow: {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: ".8", transform: "scale(1.05)" },
        },
      },
      colors: {
        brand: {
          50: "#eff6ff",
          100: "#dbeafe",
          200: "#bfdbfe",
          300: "#93c5fd",
          400: "#60a5fa",
          500: "#3b82f6",
          600: "#2563eb",
          700: "#1d4ed8",
          800: "#1e40af",
          900: "#1e3a8a",
        },
        // Muted rose used by the learner shell (brand #B4585C); the landing page uses it too.
        mirai: {
          50: "#FBF3F2",
          100: "#F6E5E4",
          200: "#EDCBC9",
          300: "#DFA6A4",
          400: "#CC7F81",
          500: "#B4585C",
          600: "#9E4A4E",
          700: "#8E3B40",
          800: "#6E2E32",
          900: "#4A2022",
          950: "#2E1415",
        },
        app: {
          bg: "var(--app-bg)",
          fg: "var(--app-fg)",
          card: "var(--app-card)",
          border: "var(--app-border)",
          muted: "var(--app-muted)",
        },
        surface: {
          light: "#ffffff",
          dark: "#0f172a",
        },
      },
      fontFamily: {
        sans: ["var(--font-roboto)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      boxShadow: {
        soft: "0 12px 32px rgba(15, 23, 42, 0.08)",
      },
    },
  },
  corePlugins: {
    preflight: false,
  },
  plugins: [],
};
