import type { Config } from "tailwindcss";

// Muted rose brand shared with the MiraiGo x-p web app (#B4585C).
const mirai = {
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
  950: "#2E1415"
};

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        primary: mirai,
        mirai,
        blue: mirai
      },
      fontFamily: {
        sans: ["var(--font-roboto)", "ui-sans-serif", "system-ui", "sans-serif"]
      }
    }
  },
  plugins: []
};

export default config;
