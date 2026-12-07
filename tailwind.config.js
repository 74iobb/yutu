/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        zhihu: '#0066ff',
        ink: '#0f172a',
        muted: '#64748b',
        line: '#e2e8f0',
        surface: '#f8fafc',
      },
      boxShadow: {
        card: '0 1px 2px rgba(15,23,42,.04), 0 8px 24px -16px rgba(15,23,42,.18)',
      },
    },
  },
  plugins: [],
};
