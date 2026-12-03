/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-jakarta)", "sans-serif"],
        heading: ["var(--font-sora)", "sans-serif"],
        mono: ["var(--font-plex-mono)", "monospace"],
      },
      colors: {
        // CREVANTA — Modern Creative Workspace Palette
        plum: {
          DEFAULT: "#302735",
          dark: "#231C27",
          light: "#43374A",
        },
        mauve: {
          DEFAULT: "#826C7B",
          light: "#EAE4E8",
          dark: "#685562",
        },
        clay: {
          DEFAULT: "#CE755D",
          light: "#F6E3DD",
          dark: "#B5614A",
        },
        ivory: {
          DEFAULT: "#FAF6F0",
          hover: "#F2EBE5",
          border: "#E9E2DC",
        },
        ink: {
          DEFAULT: "#292631",
          muted: "#77717A",
        },
        sage: {
          DEFAULT: "#557D65",
          light: "#EAF2EB",
          border: "#C9DEC9",
        },
        gold: {
          DEFAULT: "#C18D40",
          light: "#FFF3DC",
          border: "#F0D9AA",
        },
        crimson: {
          DEFAULT: "#BA5559",
          light: "#FAEAEA",
          border: "#EBCACA",
        },
      },
    },
  },
  plugins: [],
};
