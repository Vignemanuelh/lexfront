"use client";

import React, { useState, useId } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/cn";

export interface PasswordInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "size"> {
  label: string;
  labelRightSlot?: React.ReactNode;
  hint?: string;
  error?: string;
  preventAutofill?: boolean;
  containerClassName?: string;
}

/**
 * PasswordInput : champ mot de passe unifié (48px), bouton afficher/masquer >= 44×44px (aria-pressed),
 * et protection anti-autofill optionnelle (readOnly retiré uniquement sur geste utilisateur réel, MC-15).
 */
export default function PasswordInput({
  id,
  label,
  labelRightSlot,
  hint,
  error,
  preventAutofill = false,
  autoComplete,
  required,
  className,
  containerClassName,
  onPointerDown,
  onTouchStart,
  onKeyDown,
  onPaste,
  ...props
}: PasswordInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [errorId, hintId, props["aria-describedby"]]
    .filter(Boolean)
    .join(" ") || undefined;

  const [visible, setVisible] = useState(false);
  const [locked, setLocked] = useState(preventAutofill);

  const unlockOnRealGesture = () => {
    if (locked) setLocked(false);
  };

  return (
    <div className={cn("flex flex-col gap-1.5 w-full", containerClassName)}>
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="block text-xs font-sans font-semibold text-ink leading-tight"
        >
          {label}
          {required && (
            <span className="text-red-600 dark:text-red-400 ml-0.5" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {labelRightSlot}
      </div>

      <div className="relative flex items-center w-full">
        <input
          id={inputId}
          type={visible ? "text" : "password"}
          autoComplete={preventAutofill ? "new-password" : (autoComplete ?? "current-password")}
          readOnly={locked}
          required={required}
          aria-invalid={error ? true : props["aria-invalid"]}
          aria-describedby={describedBy}
          onPointerDown={(e) => {
            unlockOnRealGesture();
            onPointerDown?.(e);
          }}
          onTouchStart={(e) => {
            unlockOnRealGesture();
            onTouchStart?.(e);
          }}
          onKeyDown={(e) => {
            unlockOnRealGesture();
            onKeyDown?.(e);
          }}
          onPaste={(e) => {
            unlockOnRealGesture();
            onPaste?.(e);
          }}
          className={cn(
            "w-full h-12 pl-3.5 pr-12 rounded-xl text-base sm:text-sm bg-card-elevated dark:bg-canvas border border-black/15 dark:border-white/15 text-ink placeholder:text-ink-subtle transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus/40 focus-visible:border-border-focus disabled:opacity-50",
            error && "border-red-500/70 focus-visible:ring-red-500/30 focus-visible:border-red-500",
            className
          )}
          {...props}
        />

        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-pressed={visible}
          aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          className="absolute right-0.5 min-w-11 min-h-11 rounded-lg flex items-center justify-center text-ink-muted hover:text-ink hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        >
          {visible ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
        </button>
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
