import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        primary: "#7C3AED",
        "primary-light": "#EDE9FE",
        accent: "#0D9488",
      },
    },
  },
  plugins: [],
};
export default config;
