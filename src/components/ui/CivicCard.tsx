import React from "react";
import { cn } from "@/lib/cn";

export interface CivicCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  elevated?: boolean;
  variant?: "surface" | "elevated" | "inverted";
  padding?: "none" | "sm" | "md";
  className?: string;
}

const VARIANT_CLASSES: Record<NonNullable<CivicCardProps["variant"]>, string> = {
  surface: "bg-white dark:bg-[#0F1217] border-[#E5E7EB] dark:border-white/10 shadow-sm",
  elevated: "bg-[#F7F7F5] dark:bg-[#14171D] border-[#E5E7EB] dark:border-white/10 shadow-md",
  inverted: "bg-[#0F2942] dark:bg-[#0B0D12] text-white border-white/10 shadow-md",
};

const PADDING_CLASSES: Record<NonNullable<CivicCardProps["padding"]>, string> = {
  none: "p-0",
  sm: "p-4 sm:p-5",
  md: "p-6 sm:p-8",
};

/**
 * CivicCard : primitif de carte officielle LexBénin.
 * Utilise twMerge via cn() pour empêcher tout conflit bg-white / texte inversé entre modes clair et sombre.
 */
export default function CivicCard({
  children,
  elevated = false,
  variant,
  padding = "md",
  className = "",
  ...props
}: CivicCardProps) {
  const resolvedVariant = variant ?? (elevated ? "elevated" : "surface");

  return (
    <div
      className={cn(
        "w-full rounded-3xl transition-all duration-200 border",
        PADDING_CLASSES[padding],
        VARIANT_CLASSES[resolvedVariant],
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
