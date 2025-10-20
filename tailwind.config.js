/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./*.{js,ts,jsx,tsx}", // Scan all files in root (including TradingApp.jsx)
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}

