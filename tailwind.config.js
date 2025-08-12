/** @type {import('tailwindcss').Config} */
const plugin = require('tailwindcss/plugin');

module.exports = {
  darkMode: 'class',
  content: [
    './pages/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      // Oraicle Design Tokens
      colors: {
        oraicle: {
          primary: '#2563eb',    // Blue-600
          secondary: '#7c3aed',  // Purple-600
          accent: '#10b981',     // Emerald-500
          gray: {
            50: '#f9fafb',
            100: '#f3f4f6',
            900: '#111827',
            950: '#030712',
          },
          dark: {
            bg: '#0f172a',       // Slate-900
            card: '#1e293b',     // Slate-800
            border: '#334155',   // Slate-700
          }
        }
      },
      fontFamily: {
        'sans': ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      fontSize: {
        'hero': ['3.5rem', { lineHeight: '1.1', letterSpacing: '-0.025em' }],
        'display': ['2.5rem', { lineHeight: '1.2', letterSpacing: '-0.025em' }],
        'title': ['2rem', { lineHeight: '1.3', letterSpacing: '-0.025em' }],
        'subtitle': ['1.5rem', { lineHeight: '1.4', letterSpacing: '-0.025em' }],
        'body': ['1rem', { lineHeight: '1.6' }],
        'caption': ['0.875rem', { lineHeight: '1.5' }],
      },
      spacing: {
        '18': '4.5rem',
        '88': '22rem',
        '128': '32rem',
      },
      animation: {
        'spin-slow': 'spin 2.5s linear infinite',
        'float': 'float 6s ease-in-out infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
        'slide-up': 'slideUp 0.5s ease-out',
        'fade-in': 'fadeIn 0.3s ease-out',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        glow: {
          '0%': { boxShadow: '0 0 20px rgba(37, 99, 235, 0.3)' },
          '100%': { boxShadow: '0 0 30px rgba(37, 99, 235, 0.6)' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
      boxShadow: {
        'oraicle': '0 25px 50px -12px rgba(0, 0, 0, 0.15)',
        'oraicle-lg': '0 35px 60px -12px rgba(0, 0, 0, 0.25)',
        'oraicle-xl': '0 50px 100px -20px rgba(0, 0, 0, 0.35)',
        'glow': '0 0 20px rgba(37, 99, 235, 0.3)',
        'glow-lg': '0 0 40px rgba(37, 99, 235, 0.4)',
      },
      typography: (theme) => ({
        dark: {
          css: {
            color: theme('colors.gray.300'),
            h1: { color: theme('colors.gray.100') },
            h2: { color: theme('colors.gray.100') },
            h3: { color: theme('colors.gray.100') },
            h4: { color: theme('colors.gray.100') },
            h5: { color: theme('colors.gray.100') },
            h6: { color: theme('colors.gray.100') },
            strong: { color: theme('colors.gray.100') },
            code: { color: theme('colors.gray.300') },
            figcaption: { color: theme('colors.gray.500') },
            blockquote: {
              color: theme('colors.gray.300'),
              borderLeftColor: theme('colors.gray.700'),
            },
            a: { color: theme('colors.blue.400') },
          },
        },
      }),
    },
  },
  plugins: [
    require('@tailwindcss/typography'),
    plugin(function({ addBase, theme }) {
      addBase({
        '.tw-progress': {
          WebkitAppearance: 'none',
          appearance: 'none',
          border: 'none',
          borderRadius: '9999px',
          backgroundColor: theme('colors.gray.200'),
          overflow: 'hidden',
        },
        '.tw-progress::-webkit-progress-bar': {
          backgroundColor: theme('colors.gray.200'),
          borderRadius: '9999px',
        },
        '.tw-progress::-webkit-progress-value': {
          backgroundColor: theme('colors.blue.500'),
          borderRadius: '9999px',
          transition: 'width 150ms ease-in-out',
        },
        '.tw-progress::-moz-progress-bar': {
          backgroundColor: theme('colors.blue.500'),
          borderRadius: '9999px',
          transition: 'width 150ms ease-in-out',
        },
        '.dark .tw-progress': {
          backgroundColor: theme('colors.gray.700'),
        },
        '.dark .tw-progress::-webkit-progress-bar': {
          backgroundColor: theme('colors.gray.700'),
        },
      });
    }),
  ],
} 