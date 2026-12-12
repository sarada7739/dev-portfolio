import { defineTheme } from "@astryxdesign/core/theme";

export const portfolioTheme = defineTheme({
  name: "portfolio",
  tokens: {
    "--color-accent": "var(--color-action, #bca6ff)",
    "--color-on-accent": "#160e29",
    "--color-neutral": "var(--color-background-surface)",
    "--color-icon-accent": "var(--color-accent)",
    "--color-icon-primary": "var(--color-text-primary)",
    "--color-text-error": "var(--color-coral-text, #ffabb3)",
    "--color-border-control": "#656375",
    "--color-background-body": "var(--color-canvas, black)",
    "--color-background-surface": "var(--color-card, #111117)",
    "--color-text-primary": "var(--color-ink, white)",
    "--color-text-secondary": "var(--color-ink-soft, #c3c2ce)",
    "--color-border": "var(--color-line, #303039)",
    "--font-family-body": "var(--font-sans, sans-serif)",
    "--font-family-heading": "var(--font-family-body)",
    "--radius-element": "var(--radius-pill, 9999px)",
    "--radius-container": "var(--radius-panel, 1.5rem)",
    "--focus-outline-color": "var(--color-focus, #c8b5ff)",
  },
});
