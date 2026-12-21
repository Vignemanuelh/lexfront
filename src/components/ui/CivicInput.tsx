"use client";

import React, { useId } from "react";
import { cn } from "@/lib/cn";

export interface CivicInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  label: string;
  srOnlyLabel?: boolean;
  fieldSize?: "form" | "filter";
  hint?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightSlot?: React.ReactNode;
  containerClassName?: string;
}

const INPUT_SIZE_CLASSES: Record<NonNullable<CivicInputProps["fieldSize"]>, string> = {
  form: "h-12 text-base sm:text-sm",
  filter: "h-10 text-base sm:text-xs",
};

/**
 * CivicInput : champ texte unifié LexBénin (hauteur 48px en formulaire, 40px en filtre, rayon rounded-xl).
 */
export const CivicInput = React.forwardRef<HTMLInputElement, CivicInputProps>(
  function CivicInput(
    {
      id,
      label,
      srOnlyLabel = false,
      fieldSize = "form",
      hint,
      error,
      leftIcon,
      rightSlot,
      className,
      containerClassName,
      required,
      ...props
    },
    ref
  ) {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const hintId = hint ? `${inputId}-hint` : undefined;
    const errorId = error ? `${inputId}-error` : undefined;
    const describedBy = [errorId, hintId, props["aria-describedby"]]
      .filter(Boolean)
      .join(" ") || undefined;

    return (
      <div className={cn("flex flex-col gap-1.5 w-full", containerClassName)}>
        <label
          htmlFor={inputId}
          className={cn(
            srOnlyLabel
              ? "sr-only"
              : "block text-xs font-sans font-semibold text-ink leading-tight"
          )}
        >
          {label}
          {required && !srOnlyLabel && (
            <span className="text-red-600 dark:text-red-400 ml-0.5" aria-hidden="true">
              *
            </span>
          )}
        </label>

        <div className="relative flex items-center w-full">
          {leftIcon && (
            <span
              className="absolute left-3.5 text-ink-muted pointer-events-none flex items-center"
              aria-hidden="true"
            >
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            required={required}
            aria-invalid={error ? true : props["aria-invalid"]}
            aria-describedby={describedBy}
            className={cn(
              "w-full rounded-xl bg-card-elevated dark:bg-canvas border border-black/15 dark:border-white/15 text-ink placeholder:text-ink-subtle transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus/40 focus-visible:border-border-focus disabled:opacity-50 disabled:cursor-not-allowed",
              INPUT_SIZE_CLASSES[fieldSize],
              leftIcon ? "pl-10" : "px-3.5",
              rightSlot ? "pr-12" : "pr-3.5",
              error && "border-red-500/70 focus-visible:ring-red-500/30 focus-visible:border-red-500",
              className
            )}
            {...props}
          />
          {rightSlot && (
            <div className="absolute right-0.5 inset-y-0 flex items-center">{rightSlot}</div>
          )}
        </div>

        {hint && !error && (
          <p id={hintId} className="text-[11px] text-ink-muted leading-snug">
            {hint}
          </p>
        )}
        {error && (
          <p
            id={errorId}
            role="alert"
            className="text-[11px] font-medium text-red-700 dark:text-red-300 leading-snug"
          >
            {error}
          </p>
        )}
      </div>
    );
  }
);

export interface CivicTextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  srOnlyLabel?: boolean;
  hint?: string;
  error?: string;
  containerClassName?: string;
}

/**
 * CivicTextarea : zone de saisie multi-lignes unifiée LexBénin.
 */
export const CivicTextarea = React.forwardRef<HTMLTextAreaElement, CivicTextareaProps>(
  function CivicTextarea(
    {
      id,
      label,
      srOnlyLabel = false,
      hint,
      error,
      className,
      containerClassName,
      required,
      rows = 4,
      ...props
    },
    ref
  ) {
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    const hintId = hint ? `${fieldId}-hint` : undefined;
    const errorId = error ? `${fieldId}-error` : undefined;
    const describedBy = [errorId, hintId, props["aria-describedby"]]
      .filter(Boolean)
      .join(" ") || undefined;

    return (
      <div className={cn("flex flex-col gap-1.5 w-full", containerClassName)}>
        <label
          htmlFor={fieldId}
          className={cn(
            srOnlyLabel
              ? "sr-only"
              : "block text-xs font-sans font-semibold text-ink leading-tight"
          )}
        >
          {label}
          {required && !srOnlyLabel && (
            <span className="text-red-600 dark:text-red-400 ml-0.5" aria-hidden="true">
              *
            </span>
          )}
        </label>

        <textarea
          ref={ref}
          id={fieldId}
          rows={rows}
          required={required}
          aria-invalid={error ? true : props["aria-invalid"]}
          aria-describedby={describedBy}
          className={cn(
            "w-full rounded-xl p-3.5 text-base sm:text-sm bg-card-elevated dark:bg-canvas border border-black/15 dark:border-white/15 text-ink placeholder:text-ink-subtle transition-colors resize-y focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus/40 focus-visible:border-border-focus disabled:opacity-50 disabled:cursor-not-allowed",
            error && "border-red-500/70 focus-visible:ring-red-500/30 focus-visible:border-red-500",
            className
          )}
          {...props}
        />

        {hint && !error && (
          <p id={hintId} className="text-[11px] text-ink-muted leading-snug">
            {hint}
          </p>
        )}
        {error && (
          <p
            id={errorId}
            role="alert"
            className="text-[11px] font-medium text-red-700 dark:text-red-300 leading-snug"
          >
            {error}
          </p>
        )}
      </div>
    );
  }
);

export default CivicInput;
