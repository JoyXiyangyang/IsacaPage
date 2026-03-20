import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#0b1020",
        mist: "#f5f1e8",
        signal: "#8cf5c8",
        ember: "#ff8e5a",
        aurora: "#77b3ff",
      },
      backgroundImage: {
        "grid-fade":
          "linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)",
      },
      boxShadow: {
        halo: "0 0 80px rgba(119, 179, 255, 0.22)",
      },
    },
  },
  plugins: [],
};

export default config;
