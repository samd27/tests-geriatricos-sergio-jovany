/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html",
  ],
  theme: {
    extend: {
      colors: {
        gob: {
          maroon: '#691C32',
          maroonDark: '#4A1222',
          gold: '#BC955C',
          goldLight: '#DDC9A3',
          green: '#10312B',
          gray: '#98989A',
          cream: '#FAF7F2',
          dark: '#1C1917',
        },
      },
      fontFamily: {
        sans: ['Montserrat', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

