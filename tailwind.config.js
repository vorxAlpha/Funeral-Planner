/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx}',
    './components/**/*.{js,jsx}',
    './lib/**/*.{js,jsx}'
  ],
  theme: {
    extend: {
      colors: {
        surface: '#f6f7f9',
        card: '#ffffff',
        border: '#dfe3ea',
        accent: '#4c6fa8',
        accentSoft: '#e8eef8',
        textMain: '#1f2937',
        textSubtle: '#6b7280'
      },
      boxShadow: {
        calm: '0 8px 24px rgba(17, 24, 39, 0.06)'
      }
    }
  },
  plugins: []
};
