/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: { sans: ['"IBM Plex Sans Arabic"', 'system-ui', 'sans-serif'], display: ['"Readex Pro"', '"IBM Plex Sans Arabic"', 'sans-serif'] },
      colors: {
        ink: { 950: '#060b14', 900: '#0b1220', 800: '#121b2e', 700: '#1b2740', 600: '#2a3858' },
        volt: { 300: '#fde68a', 400: '#fcd34d', 500: '#f5b81f', 600: '#d99a07' },
        mint: { 300: '#6ee7c8', 400: '#34d3a6', 500: '#10b88a', 600: '#0a946f' },
      },
      boxShadow: { glow: '0 0 40px -8px rgba(52,211,166,.55)', volt: '0 0 40px -8px rgba(245,184,31,.6)' },
      keyframes: {
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-12px)' } },
        shimmer: { '0%': { backgroundPosition: '200% 0' }, '100%': { backgroundPosition: '-200% 0' } },
      },
      animation: { float: 'float 6s ease-in-out infinite', shimmer: 'shimmer 3s linear infinite' },
    },
  },
  plugins: [],
};
