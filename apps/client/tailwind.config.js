/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        palette: {
          primary: "#0070ff",
          "primary-dark": "#0070ff",
          "cyber-cyan": "#00f2ff",
          "neon-green": "#39ff14",
          "background-dark": "#020618",
          "background-deeper": "#020617",
          "surface-elevated": "#172554",
          "footer-bg": "#050b14", // Very dark for footer area
          "text-muted": "#bfdbfe",
          "accent-pink": "#ec4899",
          "accent-yellow": "#eab308",
          "accent-green": "#22c55e",
          "accent-blue": "#3b82f6",
          "brand-navy": "#020617",
          "brand-purple-deep": "#1e1b4b",
          "brand-purple-vibrant": "#4c1d95",
          "accent-purple": "#6d28d9",
          "accent-cyan": "#06b6d4",
          // deep: '#030312',
          // dark: '#0B0D19',
          // navy: '#121526',
          // panel: '#15192B',
          // white: '#FFFFFF',
          // purple: '#7F3AFF',
          // royal: '#3B1F6E',
          // pink: '#E90064',
          // green: '#27F500',
          // gold: '#FFCC00'
        },
      },
      animation: {
        "deal-card": "deal-card 0.6s linear forwards",
        loading: "loading-animation 1s ease infinite",
        "spin-slow": "spin-slow 20s linear infinite",
        "spin-medium": "spin-slow 8s linear infinite",
        "slide-up": "slide-up 0.5s ease-out both",
      },
      keyframes: {
        "deal-card": {
          "0%, 50%": { transform: "rotateY(-180deg)" },
          "100%": { transform: "rotateY(0deg)" },
        },
        "loading-animation": {
          "0%": { transform: "translateX(-100%)" },
          "50%": { transform: "translateX(100%)" },
          "100%": { transform: "translateX(100%)" },
        },
        "spin-slow": {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
        "slide-up": {
          "0%": { opacity: "0", transform: "translateY(20px)" },
          "100%": { opacity: "1", transform: "none" },
        },
      },
    },
  },
  plugins: [
    // Add plugin for arbitrary value support
    ({ addUtilities }) => {
      const newUtilities = {
        ".bg-surface-elevated": {
          backgroundColor: "rgba(21, 25, 43, 0.8)", // #15192B with opacity
        },
        ".bg-surface": {
          backgroundColor: "#15192B", // panel color
        },
        ".text-surface": {
          color: "#FFFFFF", // white text on surface
        },
        ".bg-card": {
          backgroundColor: "#15192B", // card background
        },
        ".text-primary": {
          color: "#FFFFFF", // primary text
        },
        ".text-secondary": {
          color: "#AAAAAA", // secondary text
        },
        ".gradient-green": {
          background: "linear-gradient(135deg, #27F500, #00C851)",
        },
        ".gradient-purple": {
          background: "linear-gradient(135deg, #7F3AFF, #5A1FCC)",
        },
        // Text colors
        ".text-text-secondary": {
          color: "#AAAAAA", // secondary text color
        },
        ".text-primary-main": {
          color: "#7F3AFF", // primary main color
        },
        ".text-secondary-grey": {
          color: "#888888", // grey secondary text
        },
        // Background colors
        ".bg-primary": {
          backgroundColor: "#7F3AFF", // primary background
        },
        ".bg-primary-dark": {
          backgroundColor: "#5A1FCC", // darker primary for hover
        },
        ".bg-primary-main": {
          backgroundColor: "#3B1F6E", // royal color for primary main
        },
        ".bg-background-layer3": {
          backgroundColor: "#15192B", // surface layer 3
        },
        ".bg-background-default": {
          backgroundColor: "#121526", // dark background
        },
        ".bg-surface-highlight": {
          backgroundColor: "rgba(31, 41, 55, 0.3)", // highlighted surface
        },
        ".bg-surface-steel": {
          backgroundColor: "#0B0D19", // steel surface
        },
        ".bg-accent-success": {
          backgroundColor: "#00C851", // success accent
        },
        // Border colors
        ".border-surface-highlight": {
          borderColor: "#7F3AFF", // surface highlight border
        },
        ".border-white/5": {
          borderColor: "rgba(255, 255, 255, 0.05)", // 5% white border
        },
        ".border-white/10": {
          borderColor: "rgba(255, 255, 255, 0.1)", // 10% white border
        },
        ".border-white/20": {
          borderColor: "rgba(255, 255, 255, 0.2)", // 20% white border
        },
        ".border-primary": {
          borderColor: "#7F3AFF", // primary border
        },
        ".border-primary-main": {
          borderColor: "#3B1F6E", // primary main border
        },
        ".border-primary/50": {
          borderColor: "rgba(127, 58, 255, 0.5)", // 50% primary border
        },
        ".border-surface": {
          borderColor: "#15192B", // surface border
        },
        ".border-divider": {
          borderColor: "#444444", // divider color
        },
        ".border-text-secondary": {
          borderColor: "#AAAAAA", // text secondary border
        },
        ".border-2": {
          borderWidth: "2px",
        },
        // Shadow utilities
        ".shadow-primary": {
          boxShadow: "0 4px 6px rgba(127, 58, 255, 0.3)", // primary shadow
        },
        ".shadow-primary-light": {
          boxShadow: "0 4px 6px rgba(127, 58, 255, 0.3)", // light primary shadow
        },
        ".shadow-accent-success": {
          boxShadow: "0 4px 6px rgba(0, 200, 81, 0.4)", // success shadow
        },
        ".shadow-xl": {
          boxShadow: "0 20px 25px rgba(0, 0, 0, 0.15)", // extra large shadow
        },
        ".shadow-lg": {
          boxShadow: "0 10px 15px rgba(0, 0, 0, 0.1)", // large shadow
        },
        ".shadow-[0_0_25px_rgba(127,58,255,0.4)]": {
          boxShadow: "0 0 25px rgba(127, 58, 255, 0.4)", // specific shadow
        },
        // Glow effects
        ".glow-primary": {
          boxShadow: "0 0 20px rgba(127, 58, 255, 0.3)", // primary glow
        },
        ".checkmark-glow": {
          boxShadow: "0 0 10px rgba(0, 255, 0, 0.5)", // green glow for checkmark
        },
        ".neon-card-pink": {
          boxShadow: "0 0 20px rgba(233, 0, 100, 0.4)", // pink neon glow
        },
      };
      addUtilities(newUtilities);
    },
  ],
};
