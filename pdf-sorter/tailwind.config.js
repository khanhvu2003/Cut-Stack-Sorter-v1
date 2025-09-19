/** @type {import('tailwindcss').Config} */
module.exports = {
content: ['./src/**/*.{ts,tsx,html}'],
theme: {
extend: {
boxShadow: { soft: '0 10px 25px rgba(0,0,0,0.06)' },
borderRadius: { '2xl': '1rem' }
}
},
plugins: []
}