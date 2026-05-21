/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./views/**/*.{html,js,ejs}"],
  theme: {
    extend: {
        colors: {
            surface: '#121317',
            'surface-container-low': '#1a1b1f',
            'surface-container': '#1e1f23',
            'surface-container-high': '#292a2e',
            'surface-container-highest': '#343539',
            'on-surface': '#e3e2e7',
            'on-surface-variant': '#c1c6d7',
            primary: '#adc6ff',
            'on-primary': '#002e69',
            'primary-container': '#4b8eff',
            'error': '#ffb4ab',
            'error-container': '#93000a',
            tertiary: '#ffb595'
        },
        fontFamily: {
            sans: ['Inter', 'sans-serif'],
        },
        spacing: {
            xs: '4px',
            sm: '12px',
            md: '24px',
            lg: '40px',
            'margin-desktop': '48px',
            gutter: '24px'
        }
    }
  },
  plugins: [],
}
