"use client";

import React, { useId } from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/cn";

export interface CivicNumberStepperProps {
  id?: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  required?: boolean;
  disabled?: boolean;
  hint?: string;
  containerClassName?: string;
}

/**
 * CivicNumberStepper : champ numérique à boutons − / + (hauteur 48px),
 * sans flèches HTML5 natives (.no-spinner) et avec bornage sécurisé (MC-12).
 */
export default function CivicNumberStepper({
  id,
  label,
  value,
  onChange,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  step = 1,
  unit,
  required,
  disabled = false,
  hint,
  containerClassName,
}: CivicNumberStepperProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;

  const clamp = (raw: number): number => {
    if (!Number.isFinite(raw)) return min;
    return Math.min(max, Math.max(min, Math.trunc(raw)));
  };

  const handleDecrement = () => {
    if (disabled) return;
    onChange(clamp(value - step));
  };

  const handleIncrement = () => {
    if (disabled) return;
    onChange(clamp(value + step));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const parsed = parseInt(e.target.value, 10);
    if (Number.isNaN(parsed)) {
      onChange(min);
      return;
    }
    onChange(Math.min(max, Math.max(0, parsed)));
  };

  const handleBlur = () => {
    onChange(clamp(value));
  };

  return (
    <div className={cn("flex flex-col gap-1.5 w-full", containerClassName)}>
      <label
        htmlFor={inputId}
        className="block text-xs font-sans font-semibold text-ink leading-tight"
      >
        {label}
        {unit && <span className="text-ink-muted font-normal ml-1">({unit})</span>}
        {required && (
          <span className="text-red-600 dark:text-red-400 ml-0.5" aria-hidden="true">
            *
          </span>
        )}
      </label>

      <div className="flex items-center h-12 rounded-xl bg-card-elevated dark:bg-canvas border border-black/15 dark:border-white/15 overflow-hidden focus-within:ring-2 focus-within:ring-border-focus/40 focus-within:border-border-focus">
        <button
          type="button"
          onClick={handleDecrement}
          disabled={disabled || value <= min}
          aria-label={`Diminuer ${label}`}
          className="min-w-11 h-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed transition-colors border-r border-line cursor-pointer shrink-0"
        >
          <Minus className="w-4 h-4" aria-hidden="true" />
        </button>

        <input
          id={inputId}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          step={step}
          required={required}
          disabled={disabled}
          aria-describedby={hintId}
          value={value}
          onChange={handleInputChange}
          onBlur={handleBlur}
          className="no-spinner flex-1 min-w-0 h-full px-2 text-center font-mono tabular-nums text-base sm:text-sm bg-transparent text-ink focus:outline-none"
        />

        <button
          type="button"
          onClick={handleIncrement}
          disabled={disabled || value >= max}
          aria-label={`Augmenter ${label}`}
          className="min-w-11 h-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed transition-colors border-l border-line cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {hint && (
        <p id={hintId} className="text-[11px] text-ink-muted leading-snug">
          {hint}
        </p>
      )}
    </div>
  );
}
