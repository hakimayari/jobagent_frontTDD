/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      animation: {
        reveal: 'reveal 180ms ease-out',
      },
      colors: {
        bg: '#e9edf0',
        applied: '#eaf1f5',
        surface: '#ffffff',
        ink: '#12202b',
        muted: '#5b6b78',
        line: '#cfd8de',
        rhone: '#1b4965',
        soie: '#f0b429',
        err: '#b3261e',
      },
      fontFamily: {
        sans: ['Bricolage Grotesque', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      keyframes: {
        reveal: {
          from: { opacity: '0', transform: 'translateY(-4px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
