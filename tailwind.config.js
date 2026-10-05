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
          navy: '#1a1449',      // Azul Noche oscuro característico
          blue: '#28466d',      // Azul tradicional
          dark: '#032642',      // Azul profundo
          cyan: '#0076ce',      // Azul vivo / resalte
          red: '#b11025',       // Rojo oficial
          crimson: '#bd1218',   // Rojo vivo base
          light: '#ebeff6',     // Fondo gris azulado oficial
          card: '#f8fafd',
          gray: '#5f6b82',      // Gris intermedio
          border: 'rgba(26, 20, 73, 0.12)',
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
