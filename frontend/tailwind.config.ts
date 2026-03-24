import type { Config } from 'tailwindcss'

// ─── Precision Noir Design System ─────────────────────────────────────────────
// Source: DESIGN.md — The Kinetic Exchange
const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // ─── Surfaces (du plus sombre au plus clair) ───────────────────────
        'surface-lowest':   '#0B0E11',  // Le sol infini
        'surface-dim':      '#111417',
        'surface':          '#111417',
        'surface-low':      '#191C1F',
        'surface-base':     '#1D2023',  // Workspace haute priorité
        'surface-high':     '#272A2E',
        'surface-highest':  '#323538',  // Profondeur interactive

        // ─── Accents ───────────────────────────────────────────────────────
        'gold':             '#F0B90B',  // Action principale
        'gold-light':       '#FFD87F',  // Primary text
        'gold-dim':         '#F6BE16',  // Icons actifs
        'gold-fixed':       '#FFDF99',  // Fixed states

        // ─── Sémantique ────────────────────────────────────────────────────
        'success':          '#3FE397',  // Profit / Succès
        'danger':           '#FFABAE',  // Perte / Erreur
        'warning':          '#FFD166',  // Avertissement

        // ─── Texte ─────────────────────────────────────────────────────────
        'text-primary':     '#E1E2E7',  // Jamais #FFFFFF (bleed sur fond sombre)
        'text-secondary':   '#D3C5AC',  // Données secondaires
        'text-muted':       '#9B8F79',  // Outline, placeholders

        // ─── Outline ───────────────────────────────────────────────────────
        'border-subtle':    '#4F4633',  // Outline variant (utilisé rarement)
      },

      fontFamily: {
        'headline': ['var(--font-geist-sans)', 'sans-serif'],
        'body':     ['var(--font-geist-sans)', 'sans-serif'],
        'label':    ['var(--font-geist-sans)', 'sans-serif'],
        'mono':     ['var(--font-geist-mono)', 'monospace'],
      },

      fontSize: {
        // ─── Override Tailwind defaults (scale Stripe/Linear) ──────────────
        'xs':   ['0.8125rem', { lineHeight: '1.5' }],   // 13px  (was 12px)
        'sm':   ['0.9375rem', { lineHeight: '1.5' }],   // 15px  (was 14px)
        'base': ['1rem',      { lineHeight: '1.6' }],   // 16px

        // ─── Custom scale ──────────────────────────────────────────────────
        'display':  ['clamp(1.875rem, 4vw, 2.375rem)', { lineHeight: '1.1', fontWeight: '800' }],
        'heading':  ['clamp(1.375rem, 3vw, 1.625rem)', { lineHeight: '1.2', fontWeight: '700' }],
        'balance':  ['clamp(1.625rem, 3.5vw, 2.125rem)', { lineHeight: '1.1', fontWeight: '700' }],
        'amount':   ['clamp(1.0625rem, 2.5vw, 1.3125rem)', { lineHeight: '1.2', fontWeight: '600' }],
        'label-xs': ['0.71875rem', { lineHeight: '1.5', fontWeight: '600', letterSpacing: '0.08em' }], // 11.5px (was 10px)
        'label-sm': ['0.8125rem',  { lineHeight: '1.5', fontWeight: '500' }],                         // 13px   (was 12px)
      },

      borderRadius: {
        // Sharp industrial — pas de gros arrondis
        'DEFAULT': '0.125rem',   // 2px  — boutons, inputs
        'sm':      '0.125rem',   // 2px
        'md':      '0.25rem',    // 4px
        'lg':      '0.25rem',    // 4px
        'xl':      '0.5rem',     // 8px  — cards
        'full':    '0.75rem',    // 12px — pills/badges
      },

      spacing: {
        // Scale 4px
        'micro':  '0.2rem',   // 3.2px  — padding interne composant
        'xs':     '0.4rem',   // 6.4px
        'sm':     '0.8rem',   // 12.8px
        'md':     '1.1rem',   // 17.6px — gap entre cards
        'lg':     '1.3rem',   // 20.8px
        'xl':     '2.75rem',  // 44px   — zone entre sections
        '2xl':    '4.5rem',   // 72px   — zone éditoriale
      },

      boxShadow: {
        // Ombres "Deep Space" — jamais grises, toujours sombres
        'card':    '0px 8px 24px rgba(0, 0, 0, 0.4)',
        'modal':   '0px 24px 48px rgba(0, 0, 0, 0.5)',
        'elevated':'0px 4px 12px rgba(0, 0, 0, 0.6)',
      },

      backgroundImage: {
        // Gradient "machined metal" pour les CTAs primaires
        'gold-gradient': 'linear-gradient(135deg, #FFD87F 0%, #F0B90B 100%)',
        'glass':         'linear-gradient(135deg, rgba(50,53,56,0.8) 0%, rgba(29,32,35,0.8) 100%)',
      },

      backdropBlur: {
        'glass': '20px',
      },

      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in':    'fadeIn 0.2s ease-out',
        'slide-up':   'slideUp 0.3s ease-out',
      },

      keyframes: {
        fadeIn: {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%':   { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
}

export default config
