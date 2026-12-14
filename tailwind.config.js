/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { void: '#05060a', gold: '#d9b25f', cyan: '#4fd8e8' },
      fontFamily: { display: ['Cinzel', 'serif'], body: ['Inter', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
};
