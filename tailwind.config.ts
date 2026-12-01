import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#f5f3ff",
          100: "#ede9fe",
          200: "#ddd6fe",
          300: "#c4b5fd",
          400: "#a78bfa",
          500: "#8b5cf6",
          600: "#6a01fc", // Electric Violet from logo
          700: "#5b00dc",
          800: "#4c00b8",
          900: "#3d0094",
          950: "#220054",
        },
        dark: {
          bg: "#09090b",
          surface: "#121217",
          card: "#181822",
          border: "#272733",
          muted: "#71717a",
        },
      },
      fontFamily: {
        cairo: ["var(--font-cairo)", "sans-serif"],
        sans: ["var(--font-cairo)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        glow: "0 0 25px -5px rgba(106, 1, 252, 0.4)",
        "glow-lg": "0 0 45px -10px rgba(106, 1, 252, 0.55)",
        "glow-emerald": "0 0 25px -5px rgba(16, 185, 129, 0.4)",
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "brand-mesh": "radial-gradient(circle at 50% 0%, rgba(106, 1, 252, 0.15) 0%, transparent 70%)",
        "brand-mesh-dark": "radial-gradient(circle at 50% 0%, rgba(106, 1, 252, 0.25) 0%, transparent 60%)",
      },
      animation: {
        "pulse-subtle": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        float: "float 6s ease-in-out infinite",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
