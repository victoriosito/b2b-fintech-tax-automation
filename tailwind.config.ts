import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      colors: {
        canvas: "hsl(var(--bg-canvas))",
        surface: "hsl(var(--bg-surface))",
        subtle: "hsl(var(--bg-subtle))",
        elevated: "hsl(var(--bg-elevated))",
        sidebar: {
          DEFAULT: "hsl(var(--bg-sidebar))",
          hover: "hsl(var(--bg-sidebar-hover))",
        },
        border: {
          subtle: "hsl(var(--border-subtle))",
          DEFAULT: "hsl(var(--border-default))",
          strong: "hsl(var(--border-strong))",
          sidebar: "hsl(var(--border-sidebar))",
        },
        ink: {
          DEFAULT: "hsl(var(--text-primary))",
          secondary: "hsl(var(--text-secondary))",
          muted: "hsl(var(--text-muted))",
        },
        "on-dark": {
          DEFAULT: "hsl(var(--text-on-dark))",
          muted: "hsl(var(--text-on-dark-muted))",
        },
        brand: {
          ink: "hsl(var(--brand-ink))",
          "ink-hover": "hsl(var(--brand-ink-hover))",
          accent: "hsl(var(--brand-accent))",
          "accent-hover": "hsl(var(--brand-accent-hover))",
          "accent-subtle": "hsl(var(--brand-accent-subtle))",
        },
        status: {
          reconciled: {
            bg: "hsl(var(--status-reconciled-bg))",
            fg: "hsl(var(--status-reconciled-fg))",
            bd: "hsl(var(--status-reconciled-bd))",
          },
          pending: {
            bg: "hsl(var(--status-pending-bg))",
            fg: "hsl(var(--status-pending-fg))",
            bd: "hsl(var(--status-pending-bd))",
          },
          error: {
            bg: "hsl(var(--status-error-bg))",
            fg: "hsl(var(--status-error-fg))",
            bd: "hsl(var(--status-error-bd))",
          },
        },
      },
      borderRadius: {
        sm: "var(--radius-sm)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
      },
    },
  },
  plugins: [],
};

export default config;
