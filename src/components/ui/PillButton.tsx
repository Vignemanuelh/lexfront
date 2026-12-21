import React from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

export interface PillButtonProps {
  children: React.ReactNode;
  id?: string;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  href?: string;
  onClick?: (e: React.MouseEvent) => void;
  disabled?: boolean;
  loading?: boolean;
  loadingLabel?: string;
  type?: "button" | "submit" | "reset";
  form?: string;
  role?: string;
  "aria-selected"?: boolean;
  "aria-controls"?: string;
  "aria-expanded"?: boolean;
  "aria-haspopup"?: boolean | "dialog" | "menu" | "listbox" | "tree" | "grid";
  "aria-pressed"?: boolean;
  autoFocus?: boolean;
  className?: string;
  title?: string;
  "aria-label"?: string;
  target?: string;
  rel?: string;
}

const SIZE_CLASSES: Record<NonNullable<PillButtonProps["size"]>, string> = {
  sm: "min-h-10 sm:min-h-9 px-3.5 py-1.5 text-xs sm:text-sm gap-1.5",
  md: "min-h-11 px-5 py-2.5 text-sm sm:text-base gap-2",
  lg: "min-h-12 px-7 py-3 text-base sm:text-lg gap-2.5",
};

const VARIANT_CLASSES: Record<NonNullable<PillButtonProps["variant"]>, string> = {
  primary:
    "bg-[#0F2942] hover:bg-[#001428] text-white dark:bg-[#0066C5] dark:hover:bg-[#1A75D0] dark:text-white shadow-sm",
  secondary:
    "bg-white dark:bg-[#14171D] hover:bg-black/5 dark:hover:bg-white/10 text-[#0A0D14] dark:text-white border border-[#E5E7EB] dark:border-white/10 shadow-xs",
  ghost:
    "bg-transparent hover:bg-black/5 dark:hover:bg-white/10 text-[#0A0D14] dark:text-white",
  danger:
    "bg-red-700 hover:bg-red-800 text-white shadow-sm",
};

/**
 * PillButton : primitif officiel de bouton pilule arrondi (rounded-full).
 * Maintient sa largeur figée en état loading via inline-grid (MC-16) et respecte les tokens DESIGN.md.
 */
export default function PillButton({
  children,
  id,
  variant = "primary",
  size = "md",
  href,
  onClick,
  disabled = false,
  loading = false,
  loadingLabel,
  type = "button",
  form,
  role,
  "aria-selected": ariaSelected,
  "aria-controls": ariaControls,
  "aria-expanded": ariaExpanded,
  "aria-haspopup": ariaHasPopup,
  "aria-pressed": ariaPressed,
  autoFocus,
  className = "",
  title,
  "aria-label": ariaLabel,
  target,
  rel,
}: PillButtonProps) {
  const isDisabled = disabled || loading;

  const combinedClasses = cn(
    "inline-flex items-center justify-center font-sans font-medium rounded-full transition-all duration-150 active:scale-95 disabled:opacity-50 disabled:pointer-events-none select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-border-focus",
    SIZE_CLASSES[size],
    VARIANT_CLASSES[variant],
    className
  );

  if (href) {
    const isExternal = href.startsWith("http");
    if (isExternal) {
      return (
        <a
          id={id}
          href={href}
          target={target ?? "_blank"}
          rel={rel ?? "noopener noreferrer"}
          className={combinedClasses}
          title={title}
          aria-label={ariaLabel}
          onClick={onClick}
        >
          {children}
        </a>
      );
    }

    return (
      <Link
        id={id}
        href={href}
        className={combinedClasses}
        title={title}
        aria-label={ariaLabel}
        onClick={onClick}
      >
        {children}
      </Link>
    );
  }

  return (
    <button
      id={id}
      type={type}
      form={form}
      role={role}
      aria-selected={ariaSelected}
      aria-controls={ariaControls}
      aria-expanded={ariaExpanded}
      aria-haspopup={ariaHasPopup}
      aria-pressed={ariaPressed}
      aria-busy={loading || undefined}
      autoFocus={autoFocus}
      onClick={onClick}
      disabled={isDisabled}
      className={combinedClasses}
      title={title}
      aria-label={ariaLabel}
    >
      {loading ? (
        <span className="inline-grid place-items-center">
          <span className="invisible col-start-1 row-start-1 inline-flex items-center justify-center gap-2">
            {children}
          </span>
          <span className="col-start-1 row-start-1 inline-flex items-center justify-center gap-2 whitespace-nowrap">
            <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
            {loadingLabel ? <span>{loadingLabel}</span> : null}
          </span>
        </span>
      ) : (
        children
      )}
    </button>
  );
}
