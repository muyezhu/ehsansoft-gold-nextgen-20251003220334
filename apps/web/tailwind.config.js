/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    screens: {
      'xs': '320px',
      'sm': '480px',
      'md': '768px',
      'lg': '1024px',
      'xl': '1280px',
      '2xl': '1536px',
    },
    container: {
      center: true,
      padding: {
        DEFAULT: '1rem',
        sm: '1.5rem',
        md: '2rem',
      },
      screens: {
        sm: '640px',
        md: '768px',
        lg: '1024px',
        xl: '1280px',
        '2xl': '1400px',
      },
    },
    extend: {
      fontFamily: {
        sans: ['var(--font-inter)'],
        heading: ['var(--font-poppins)'],
        yekan: "var(--font-yekan)",
        inter: "var(--font-inter)",
      },
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: "#E69D00",
          light: "#FFD580",
          dark: "#B87000",
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        success: {
          DEFAULT: "#0D9A6D",
          light: "#D1FAE5",
          foreground: 'hsl(var(--success-foreground))',
        },
        warning: {
          DEFAULT: "#E0A800",
          light: "#FEF3C7",
          foreground: 'hsl(var(--warning-foreground))',
        },
        error: {
          DEFAULT: "#D32F2F",
          light: "#FEE2E2",
        },
        info: {
          DEFAULT: "#2563EB",
          light: "#DBEAFE",
          foreground: 'hsl(var(--info-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: "#333333",
          light: "#666666",
          dark: "#1A1A1A",
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        gold: {
          '100': 'hsl(var(--gold-100))',
          '200': 'hsl(var(--gold-200))',
          '300': 'hsl(var(--gold-300))',
          '400': 'hsl(var(--gold-400))',
          '500': 'hsl(var(--gold-500))',
          '600': 'hsl(var(--gold-600))',
          '700': 'hsl(var(--gold-700))',
          '800': 'hsl(var(--gold-800))',
          '900': 'hsl(var(--gold-900))',
        },
        dark: {
          DEFAULT: "#333333",
          200: "#4D4D4D",
          300: "#666666",
          400: "#808080",
          500: "#8A8A8A",
          900: "#E6E6E6",
        },
      },
      textColor: {
        dark: {
          DEFAULT: "#F2F2F2",
          muted: "#A3A3A3",
        },
      },
      backgroundColor: {
        card: "rgba(255, 255, 255, 0.6)",
        dark: {
          DEFAULT: "#1A1A1A",
          card: "#2A2A2A",
          hover: "#333333",
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      keyframes: {
        'accordion-down': {
          from: { height: 0 },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: 0 },
        },
        'fade-in': {
          from: { opacity: 0 },
          to: { opacity: 1 },
        },
        'fade-out': {
          from: { opacity: 1 },
          to: { opacity: 0 },
        },
        'slide-in-right': {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        'slide-out-right': {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(100%)' },
        },
        'slide-in-left': {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        'slide-out-left': {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-100%)' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        'fade-in': 'fade-in 0.2s ease-out',
        'fade-out': 'fade-out 0.2s ease-out',
        'slide-in-right': 'slide-in-right 0.3s ease-out',
        'slide-out-right': 'slide-out-right 0.3s ease-out',
        'slide-in-left': 'slide-in-left 0.3s ease-out',
        'slide-out-left': 'slide-out-left 0.3s ease-out',
      },
      transitionProperty: {
        'height': 'height',
        'spacing': 'margin, padding',
      },
      transitionDuration: {
        '250': '250ms',
        '350': '350ms',
      },
      boxShadow: {
        card: "0px 2px 4px 0px rgba(0, 0, 0, 0.05)",
        "card-hover": "0px 4px 8px 0px rgba(0, 0, 0, 0.1)",
        "dark-card": "0px 2px 4px 0px rgba(0, 0, 0, 0.2)",
        "dark-card-hover": "0px 4px 8px 0px rgba(0, 0, 0, 0.3)",
      },
      backdropFilter: {
        card: "blur(20px)",
      },
    },
  },
  plugins: [
    require('tailwindcss-animate'),
    require('tailwindcss-rtl')(),
  ],
} 