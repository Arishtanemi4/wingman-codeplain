/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./frontend/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        slate: {
          900: '#0f172a',
          800: '#1e293b',
        },
        purple: {
          600: '#7c3aed',
          500: '#8b5cf6',
        }
      }
    },
  },
  plugins: [],
}