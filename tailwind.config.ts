import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'league-accent': 'var(--league-accent)',
      },
    },
  },
  plugins: [],
};

export default config;
