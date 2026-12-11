import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        depor: {
          // Valores en app/globals.css (claro en :root, oscuro en .dark)
          naranja: "rgb(var(--c-naranja) / <alpha-value>)",
          azul: "rgb(var(--c-tinta) / <alpha-value>)",
          celeste: "rgb(var(--c-celeste) / <alpha-value>)",
          marino: "rgb(var(--c-marino) / <alpha-value>)",
          panel: "rgb(var(--c-panel) / <alpha-value>)",
          superficie: "rgb(var(--c-superficie) / <alpha-value>)",
          tinta: "rgb(var(--c-tinta) / <alpha-value>)",
          suave: "rgb(var(--c-suave) / <alpha-value>)",
          error: "rgb(var(--c-error) / <alpha-value>)",
          ok: "rgb(var(--c-ok) / <alpha-value>)",
          aviso: "rgb(var(--c-aviso) / <alpha-value>)",
        },
        estado: {
          voy: "#16A34A",
          parcial: "#F59E0B",
          baja: "#DC2626",
        },
        background: "var(--background)",
        foreground: "var(--foreground)",
      },
    },
  },
  plugins: [],
};
export default config;

