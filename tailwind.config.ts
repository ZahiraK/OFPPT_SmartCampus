import type { Config } from 'tailwindcss';
import forms from '@tailwindcss/forms';

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0fbfc',
          100: '#d0f2f5',
          200: '#a6e6ec',
          300: '#6dd4de',
          400: '#2BAABC',
          500: '#1e8fa0',
          600: '#177585',
          700: '#135f6c',
          800: '#124e59',
          900: '#0e3d47',
        },
        neutral: {
          50: '#f8f9f9',
          100: '#f0f2f2',
          200: '#e4e8e8',
          300: '#d0d6d6',
          400: '#9EA8A8',
          500: '#6b7878',
          600: '#4f5c5c',
          700: '#3d4848',
          800: '#2C2C2C',
          900: '#1a1f1f',
        },
        success: '#16a34a',
        warning: '#d97706',
        danger: '#dc2626',
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'sans-serif'],
        arabic: ['Noto Kufi Arabic', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(43,170,188,0.08), 0 1px 2px -1px rgba(43,170,188,0.06)',
        'card-hover': '0 4px 16px 0 rgba(43,170,188,0.15)',
        sidebar: '4px 0 24px 0 rgba(0,0,0,0.08)',
      },
      borderRadius: {
        DEFAULT: '10px',
        lg: '14px',
        xl: '18px',
        '2xl': '24px',
      },
    },
  },
  plugins: [forms],
} satisfies Config;
