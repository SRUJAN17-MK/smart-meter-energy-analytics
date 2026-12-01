/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#06101E',
          900: '#0B1F3A',
          850: '#0E2749',
          800: '#14335E',
          700: '#1C437A',
        },
        electric: {
          500: '#2F80ED',
          600: '#1E6FE0',
          400: '#5296F3',
        },
        amber: {
          500: '#F5A623',
        },
        fault: {
          500: '#E5484D',
        },
        healthy: {
          500: '#2EB67D',
        }
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
