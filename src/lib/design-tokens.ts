/**
 * LexBénin Design Tokens
 * Spécification programmable et centralisée du Design System (America.gov + République du Bénin).
 * Consulter DESIGN.md pour la documentation complète.
 */

export const DESIGN_TOKENS = {
  colors: {
    canvas: {
      light: "#F7F7F5",
      dark: "#0B0D12",
      className: "bg-canvas",
    },
    card: {
      light: "#FFFFFF",
      dark: "#0F1217",
      className: "bg-card",
    },
    cardElevated: {
      light: "#F7F7F5",
      dark: "#14171D",
      className: "bg-card-elevated",
    },
    surfaceSubtle: {
      light: "#EFECE6",
      dark: "#1A202C",
      className: "bg-surface-subtle",
    },
    text: {
      primary: {
        light: "#0A0D14",
        dark: "#FFFFFF",
        className: "text-ink",
      },
      muted: {
        light: "#525866",
        dark: "rgba(255, 255, 255, 0.72)",
        className: "text-ink-muted",
      },
      subtle: {
        light: "#667085",
        dark: "rgba(255, 255, 255, 0.52)",
        className: "text-ink-subtle",
      },
    },
    border: {
      subtle: "border-line",
      medium: "border-black/15 dark:border-white/20",
    },
    accent: {
      navy: "#0F2942",
      blue: {
        light: "#0F2942",
        dark: "#0066C5",
        darkHover: "#1A75D0",
      },
      selection: {
        light: "#0F2942",
        dark: "#1B51FF",
      },
    },
    beninFlag: {
      green: "#008751",
      gold: "#FCD116",
      red: "#E8112D",
    },
    verdict: {
      autorisé: {
        bg: "bg-emerald-50 dark:bg-emerald-950/40",
        border: "border-emerald-300 dark:border-emerald-700/50",
        text: "text-emerald-800 dark:text-emerald-300",
        dot: "#10B981",
        label: "Autorisé",
      },
      "à risque": {
        bg: "bg-amber-50 dark:bg-amber-950/40",
        border: "border-amber-300 dark:border-amber-700/50",
        text: "text-amber-800 dark:text-amber-300",
        dot: "#F59E0B",
        label: "À risque",
      },
      "zone grise": {
        bg: "bg-indigo-50 dark:bg-indigo-950/40",
        border: "border-indigo-300 dark:border-indigo-700/50",
        text: "text-indigo-800 dark:text-indigo-300",
        dot: "#6366F1",
        label: "Zone grise",
      },
      interdit: {
        bg: "bg-red-50 dark:bg-red-950/40",
        border: "border-red-300 dark:border-red-700/50",
        text: "text-red-800 dark:text-red-300",
        dot: "#EF4444",
        label: "Interdit",
      },
    },
  },
  typography: {
    editorial: "font-editorial tracking-[-0.025em]",
    sans: "font-sans",
    mono: "font-mono",
  },
  spacing: {
    containerMaxWidth: "max-w-4xl",
    containerPadding: "px-4 sm:px-6",
    dockSafeBottomPadding: "pb-24 sm:pb-28",
  },
  fieldHeights: {
    form: "h-12",
    filter: "h-10",
    mini: "h-8",
  },
  zIndex: {
    header: "z-30",
    dock: "z-40",
    drawer: "z-50",
    dropdown: "z-60",
    modal: "z-[100]",
    toast: "z-[110]",
  },
} as const;

export type LegalStatusType = "autorisé" | "interdit" | "à risque" | "zone grise";

/**
 * Retourne la configuration de styles pour un statut juridique donné.
 */
export function getVerdictConfig(status: LegalStatusType | string) {
  const normalized = (status || "").toLowerCase().trim();
  if (normalized.includes("autoris")) {
    return DESIGN_TOKENS.colors.verdict["autorisé"];
  }
  if (normalized.includes("interdit") || normalized.includes("infraction")) {
    return DESIGN_TOKENS.colors.verdict["interdit"];
  }
  if (normalized.includes("zone grise")) {
    return DESIGN_TOKENS.colors.verdict["zone grise"];
  }
  return DESIGN_TOKENS.colors.verdict["à risque"];
}
