/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'uniputumayo-orange': '#F5A51D',
        'uniputumayo-blue': '#18668F',
        'uniputumayo-green': '#2E7D32',
        'uniputumayo-gray': '#B2B6B9',
      },
      fontFamily: {
        heading: ['Raleway', 'sans-serif'],
        body: ['Raleway', 'sans-serif'],
        support: ['Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
}