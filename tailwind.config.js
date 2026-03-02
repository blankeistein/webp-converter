/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Space Grotesk"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        neo: {
          main: '#FFF4DA',
          pink: '#FF90E8',
          yellow: '#FFC900',
          lime: '#A3E635',
          sky: '#E0F2FE',
          'sky-dark': '#BAE6FD',
          cyan: '#22D3EE',
          'cyan-dark': '#06B6D4',
        }
      },
      boxShadow: {
        'neo': '5px 5px 0px 0px rgba(0,0,0,1)',
        'neo-lg': '8px 8px 0px 0px rgba(0,0,0,1)',
        'neo-none': '0px 0px 0px 0px rgba(0,0,0,1)',
      },
      backgroundImage: {
        'grid-pattern': 'radial-gradient(#000 1px, transparent 1px)',
      },
      backgroundSize: {
        '20': '20px 20px',
      }
    },
  },
  plugins: [],
}
