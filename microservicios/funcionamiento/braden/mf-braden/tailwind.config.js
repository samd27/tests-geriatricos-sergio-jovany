const path = require('path');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    path.resolve(__dirname, 'src/**/*.{js,ts,jsx,tsx}'),
    path.resolve(__dirname, 'public/index.html')
  ],
  theme: {
    extend: {
      colors: {
        gob: {
          canvas: '#F5F1EB',
          card: '#FAF7F2',
          cardBorder: '#DDD0BF',
          cardBorderHover: '#8D5B36',
          text: '#2B1D14',
          textMuted: '#5C4331',
          textBronce: '#7B4D29',
          header: '#3C2415',
          headerHover: '#4F321F',
          headerGold: '#B38E5D',
          banner: '#EDE6DC',
          bannerBorder: '#DDD3C4',
          guinda: '#691C32',
          btnSecBg: '#FDFBF7',
          btnSecBorder: '#C4B5A0',
          chipBg: '#EFE8DC',
          chipBorder: '#CBBCA7',
        },
        braden: {
          alto: {
            bg: '#FEF2F2',
            border: '#FCA5A5',
            text: '#991B1B',
            badge: '#EF4444',
          },
          medio: {
            bg: '#FFFBEB',
            border: '#FCD34D',
            text: '#92400E',
            badge: '#F59E0B',
          },
          bajo: {
            bg: '#EFF6FF',
            border: '#BFDBFE',
            text: '#1E40AF',
            badge: '#3B82F6',
          },
          sinRiesgo: {
            bg: '#F0FDF4',
            border: '#86EFAC',
            text: '#166534',
            badge: '#22C55E',
          },
        },
      },
      minHeight: {
        touch: '48px',
      },
      minWidth: {
        touch: '48px',
      },
    },
  },
  plugins: [],
};
