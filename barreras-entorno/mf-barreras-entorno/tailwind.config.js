/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx}', './public/index.html'],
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
        barrier: {
          danger: {
            bg: '#FEF2F2',
            border: '#FECACA',
            text: '#991B1B',
            icon: '#DC2626',
          },
          warning: {
            bg: '#FFFBEB',
            border: '#FDE68A',
            text: '#92400E',
            icon: '#D97706',
          },
          safe: {
            bg: '#F0FDF4',
            border: '#BBF7D0',
            text: '#166534',
            icon: '#16A34A',
          },
        },
      },
      minHeight: {
        touch: '48px',
      },
      minWidth: {
        touch: '48px',
      }
    },
  },
  plugins: [],
};
