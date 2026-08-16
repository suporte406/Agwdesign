/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      spacing: {
        // usado em vários ícones (h-4.5 / w-4.5). Sem isto a classe é
        // inválida e o ícone cai no tamanho padrão do lucide (24px).
        4.5: "1.125rem",
        5.5: "1.375rem",
      },
      colors: {
        blood: {
          DEFAULT: "#C30D23",
          // usado como bg-blood-deep na tela de login (não existia no tema,
          // então o blob de fundo simplesmente não aparecia)
          deep: "#7A0816",
          50: "#FCE9EC",
          100: "#F8C9D0",
          200: "#EF8C99",
          300: "#E55063",
          400: "#D6263F",
          500: "#C30D23",
          600: "#9E0A1C",
          700: "#7A0816",
          800: "#560510",
          900: "#33030A",
        },
        ink: {
          DEFAULT: "#0A0A0A",
          soft: "#141414",
          muted: "#1E1E1E",
        },
        paper: {
          DEFAULT: "#FAFAFA",
          dim: "#F1F1F1",
        },
      },
      fontFamily: {
        sans: ["var(--font-poppins)", "system-ui", "sans-serif"],
        display: ["var(--font-poppins)", "system-ui", "sans-serif"],
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "pulse-slow": {
          "0%, 100%": { opacity: "0.4" },
          "50%": { opacity: "0.8" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.6s ease-out forwards",
        shimmer: "shimmer 2.5s linear infinite",
        "pulse-slow": "pulse-slow 6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
