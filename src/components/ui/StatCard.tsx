import React from "react";
import { cn } from "@/lib/cn";

export interface StatCardProps {
  label: string;
  value: React.ReactNode;
  icon: React.ReactNode;
  subtitle?: string;
  tone?: "default" | "success" | "accent" | "warning";
  className?: string;
}

const TONE_CLASSES: Record<
  NonNullable<StatCardProps["tone"]>,
  { iconBg: string; valueText: string; hoverBorder: string }
> = {
  default: {
    iconBg: "bg-black/5 dark:bg-white/10 text-ink",
    valueText: "text-ink",
    hoverBorder: "hover:border-accent/40 dark:hover:border-white/30",
  },
  success: {
    iconBg: "bg-status-success-bg text-status-success",
    valueText: "text-status-success",
    hoverBorder: "hover:border-emerald-400/60 dark:hover:border-emerald-500/50",
  },
  accent: {
    iconBg: "bg-accent/10 text-accent-link",
    valueText: "text-accent-link",
    hoverBorder: "hover:border-accent-link/50",
  },
  warning: {
    iconBg: "bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300",
    valueText: "text-amber-800 dark:text-amber-300",
    hoverBorder: "hover:border-amber-400/60",
  },
};

/**
 * StatCard : carte KPI compacte et aérée (MC-25) avec valeur tabular-nums et icône alignées.
 */
export default function StatCard({
  label,
  value,
  icon,
  subtitle,
  tone = "default",
  className,
}: StatCardProps) {
  const styles = TONE_CLASSES[tone];

  return (
    <div
      className={cn(
        "rounded-2xl bg-card-elevated border border-line p-4 sm:p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md flex flex-col gap-2",
        styles.hoverBorder,
        className
      )}
    >
      <p className="text-xs font-sans font-medium text-ink-muted">{label}</p>
      <div className="flex items-center justify-between gap-3">
        <span
          className={cn(
            "font-editorial text-3xl sm:text-4xl font-bold tabular-nums leading-none tracking-tight",
            styles.valueText
          )}
        >
          {value}
        </span>
        <span
          className={cn(
            "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
            styles.iconBg
          )}
          aria-hidden="true"
        >
          {icon}
        </span>
      </div>
      {subtitle && (
        <p className="text-[11px] font-mono text-ink-subtle truncate" title={subtitle}>
          {subtitle}
        </p>
      )}
    </div>
  );
}
