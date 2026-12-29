import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#17241f",
        pine: "#294b36",
        sage: "#8eae69",
        canvas: "#f7f8f5"
      }
    }
  },
  plugins: []
};

export default config;
