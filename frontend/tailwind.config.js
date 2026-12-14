/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    container: { center: true, padding: { DEFAULT: '1rem', sm: '1.5rem', lg: '2rem' }, screens: { '2xl': '1320px' } },
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Playfair Display"', 'Georgia', 'serif'],
      },
      colors: {
        brand: {
          50: '#fdf4f5', 100: '#fbe8eb', 200: '#f6d0d7', 300: '#eeaab7', 400: '#e37b91',
          500: '#d4546f', 600: '#be3a57', 700: '#9f2d47', 800: '#85283f', 900: '#71253a', 950: '#3f0f1c',
        },
        ink: { DEFAULT: '#111318', soft: '#1b1e25', muted: '#272b34' },
      },
      boxShadow: {
        soft: '0 1px 2px rgba(16,24,40,.04), 0 4px 16px -4px rgba(16,24,40,.08)',
        lift: '0 12px 32px -8px rgba(16,24,40,.18)',
      },
      keyframes: {
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        marquee: { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-50%)' } },
      },
      animation: { shimmer: 'shimmer 1.5s infinite', marquee: 'marquee 30s linear infinite' },
    },
  },
  plugins: [],
};
