/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",                 // your main HTML
    "./src/**/*.{vue,js,ts,jsx,tsx}", // all Vue/JS/TS files
    "./node_modules/flowbite/**/*.js"
  ],
  theme: {
    extend: {},
  },
  plugins: [
    require('flowbite/plugin')      // Flowbite plugin

  ],
}

