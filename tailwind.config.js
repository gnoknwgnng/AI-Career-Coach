/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["Space Grotesk", "sans-serif"],
        body: ["Source Sans 3", "sans-serif"]
      },
      colors: {
        brand: {
          50: "#effefb",
          100: "#c9f7ef",
          200: "#95eedf",
          300: "#59e1ca",
          400: "#2bcfb3",
          500: "#11b59a",
          600: "#0a9380",
          700: "#0d7668",
          800: "#0f5f55",
          900: "#104f47"
        },
        accent: {
          50: "#fff8eb",
          100: "#ffebc6",
          200: "#ffd98d",
          300: "#ffc056",
          400: "#ffab2e",
          500: "#f98b10",
          600: "#dd6810",
          700: "#b74a11",
          800: "#943b16",
          900: "#783217"
        }
      },
      boxShadow: {
        glass: "0 10px 30px rgba(16, 79, 71, 0.12)"
      },
      backgroundImage: {
        "hero-grid":
          "linear-gradient(rgba(17,181,154,0.08) 1px, transparent 1px), linear-gradient(to right, rgba(17,181,154,0.08) 1px, transparent 1px)"
      }
    }
  },
  plugins: []
};
