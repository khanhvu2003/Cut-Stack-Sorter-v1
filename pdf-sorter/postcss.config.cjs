let tailwindPlugin = null
let autoprefixer = null
try { tailwindPlugin = require('@tailwindcss/postcss') } catch (e) { /* not installed */ }
try { autoprefixer = require('autoprefixer') } catch (e) { /* not installed */ }

module.exports = {
  plugins: [
    tailwindPlugin ? tailwindPlugin('./tailwind.config.js') : null,
    autoprefixer ? autoprefixer() : null
  ].filter(Boolean)
}