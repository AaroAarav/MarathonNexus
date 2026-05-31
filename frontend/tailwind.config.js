/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#5856D6",
        secondary: "#34C759",
        dark: "#1D1D1F",
        elevated: "#FFFFFF",
        light: "#F5F5F7",
        muted: "#86868B",
        accent: "#5856D6",
        success: "#34C759",
        apple: {
          bg: '#F5F5F7',
          surface: '#FFFFFF',
          hover: '#E8E8ED',
          border: '#D2D2D7',
          text: '#1D1D1F',
          subtext: '#86868B',
          indigo: '#5856D6',
          green: '#34C759',
          orange: '#FF9F0A',
          red: '#FF3B30',
        }
      },
      boxShadow: {
        'apple-sm': '0px 2px 8px rgba(0, 0, 0, 0.04), 0px 1px 2px rgba(0, 0, 0, 0.06)',
        'apple-md': '0px 8px 24px rgba(0, 0, 0, 0.08), 0px 2px 8px rgba(0, 0, 0, 0.04)',
        'apple-lg': '0px 20px 50px rgba(0, 0, 0, 0.12), 0px 4px 12px rgba(0, 0, 0, 0.08)',
        'apple-glow': '0px 4px 14px rgba(88, 86, 214, 0.35)',
      },
      backdropBlur: {
        apple: '20px',
      }
    },
  },
  plugins: [],
}
