/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        republicano: {
          logoBlue: '#2b456d',  // Azul exacto del logo SVG
          logoRed: '#ad0e24',   // Rojo exacto del logo SVG
          navy: '#1a1449',      // Azul Noche oscuro
          blue: '#2b456d',      // Azul oficial del partido
          dark: '#032642',      // Azul profundo
          cyan: '#0076ce',      // Azul vivo / resalte
          red: '#ad0e24',       // Rojo oficial
          crimson: '#bd1218',   // Rojo vivo base
          light: '#ebeff6',     // Fondo gris azulado oficial
          card: '#f8fafd',
          gray: '#5f6b82',      // Gris intermedio
          border: 'rgba(43, 69, 109, 0.15)',
        },
      },
      fontFamily: {
        sans: ['Manrope', 'system-ui', 'sans-serif'],
        condensed: ['"Barlow Condensed"', 'sans-serif'],
        display: ['"Baloo Bhai 2"', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
