import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-geist-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-geist-mono)', 'monospace'],
        display: ['var(--font-display)', 'system-ui'],
      },
      colors: {
        bg: {
          DEFAULT: '#0a0a0f',
          secondary: '#12121a',
          tertiary: '#1a1a26',
          card: '#14141e',
        },
        accent: {
          DEFAULT: '#6c63ff',
          hover: '#7c74ff',
          muted: '#6c63ff22',
        },
        emerald: {
          finance: '#00d4aa',
        },
        border: {
          DEFAULT: '#ffffff12',
          focus: '#6c63ff66',
        },
        text: {
          primary: '#f0f0fa',
          secondary: '#8888aa',
          muted: '#55556a',
        },
        success: '#00d4aa',
        warning: '#f59e0b',
        danger: '#ef4444',
        info: '#3b82f6',
      },
      boxShadow: {
        'glow': '0 0 20px #6c63ff33',
        'glow-sm': '0 0 10px #6c63ff22',
        'card': '0 4px 24px #00000066',
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease forwards',
        'slide-up': 'slideUp 0.4s ease forwards',
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
        'count-up': 'countUp 0.6s ease forwards',
      },
      keyframes: {
        fadeIn: { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp: { from: { opacity: '0', transform: 'translateY(16px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        pulseGlow: { '0%, 100%': { boxShadow: '0 0 10px #6c63ff33' }, '50%': { boxShadow: '0 0 30px #6c63ff66' } },
        countUp: { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
      },
    },
  },
  plugins: [],
}
export default config
