/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx}", "./components/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#141312",
        panel: "#1C1B19",
        panelBorder: "#2A2825",
        line: "#26241F",
        ink: "#EDE6D6",
        inkDim: "#9AA5AD",
        inkFaint: "#6B6457",
        amber: "#D9A441",
        sage: "#5FAF8A",
        rust: "#E0593E",
        slate: "#5C7A8A",
      },
      fontFamily: {
        display: ["Fraunces", "serif"],
        sans: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
