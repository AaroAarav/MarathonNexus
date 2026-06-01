/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        primary: "#4F46E5",
        secondary: "#10B981",
        dark: "#111827",
        elevated: "#FFFFFF",
        light: "#F9FAFB",
        muted: "#6B7280",
        accent: "#4F46E5",
        success: "#10B981",
        brand: {
          50:  '#EEF2FF',
          50: '#EEF2FF',
          100: '#E0E7FF',
          200: '#C7D2FE',
          300: '#A5B4FC',
          400: '#818CF8',
          500: '#6366F1',
          600: '#4F46E5',
          700: '#4338CA',
          800: '#3730A3',
          900: '#312E81',
        },
        neutral: {
          50:  '#F9FAFB',
          100: '#F3F4F6',
          200: '#E5E7EB',
          300: '#D1D5DB',
          400: '#9CA3AF',
          500: '#6B7280',
          600: '#4B5563',
          700: '#374151',
          800: '#1F2937',
          900: '#111827',
        },
        apple: {
          bg:      '#F9FAFB',
          surface: '#FFFFFF',
          hover:   '#F3F4F6',
          border:  '#E5E7EB',
          text:    '#111827',
          subtext: '#6B7280',
          indigo:  '#4F46E5',
          green:   '#10B981',
          orange:  '#F59E0B',
          red:     '#EF4444',
        }
      },
      boxShadow: {
        'apple-sm':   '0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)',
        'apple-md':   '0 4px 12px rgba(0,0,0,0.07), 0 2px 4px rgba(0,0,0,0.04)',
        'apple-lg':   '0 10px 30px rgba(0,0,0,0.10), 0 4px 8px rgba(0,0,0,0.05)',
        'apple-glow': '0 4px 14px rgba(79,70,229,0.25)',
      },
    },
  },
  plugins: [],
}
