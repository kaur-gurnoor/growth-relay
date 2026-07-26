import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        chalk: "#EDE8DD",
        ink: "#2B2E3A",
        pine: "#2F5233",
        marigold: "#E8A33D",
        berry: "#C1435C",
        graphite: "#6B6F76",
        paper: "#F7F4EC",
      },
      fontFamily: {
        display: ["var(--font-display)"],
        body: ["var(--font-body)"],
        mono: ["var(--font-mono)"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(43,46,58,0.06), 0 4px 16px rgba(43,46,58,0.06)",
        "card-hover": "0 2px 4px rgba(43,46,58,0.08), 0 10px 28px rgba(43,46,58,0.10)",
      },
      borderRadius: {
        xl2: "1.25rem",
      },
      keyframes: {
        "draw-ruler": {
          to: { strokeDashoffset: "0" },
        },
        "fade-up": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "scale-in": {
          from: { opacity: "0", transform: "scale(0.96)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
      },
      animation: {
        "draw-ruler": "draw-ruler 1.8s ease-out forwards",
        "fade-up": "fade-up 0.6s ease-out forwards",
        "fade-in": "fade-in 0.4s ease-out forwards",
        "scale-in": "scale-in 0.25s ease-out forwards",
      },
    },
  },
  plugins: [],
};

export default config;
