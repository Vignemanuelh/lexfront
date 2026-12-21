"use client";

import React, { useState, useRef, useEffect, useMemo, useId, useCallback } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Check, Search, X } from "lucide-react";
import { cn } from "@/lib/cn";

export const FLOATING_OPEN_EVENT = "lexbenin:floating-open";

export function dispatchFloatingOpen(sourceId: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(FLOATING_OPEN_EVENT, { detail: sourceId }));
}

export interface CivicSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface CivicSelectProps {
  id?: string;
  name?: string;
  label: string;
  srOnlyLabel?: boolean;
  options: CivicSelectOption[];
  value: string;
  onChange: (value: string) => void;
  fieldSize?: "form" | "filter" | "mini";
  placeholder?: string;
  searchable?: boolean;
  disabled?: boolean;
  error?: string;
  inModal?: boolean;
  className?: string;
  containerClassName?: string;
}

const TRIGGER_SIZE_CLASSES: Record<NonNullable<CivicSelectProps["fieldSize"]>, string> = {
  form: "h-12 px-3.5 text-base sm:text-sm rounded-xl",
  filter: "h-10 px-3 text-sm sm:text-xs rounded-xl",
  mini: "h-8 px-2.5 text-xs rounded-lg",
};

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function isOtherOption(opt: CivicSelectOption): boolean {
  const val = opt.value.toUpperCase();
  const norm = normalizeText(opt.label).trim();
  return val === "AUTRE" || val === "OTHER" || norm.startsWith("autre");
}

/**
 * CivicSelect : composant Select custom unifié (zéro sélecteur natif visible, MC-09/MC-10/MC-13/MC-14).
 * - <label htmlFor> pointe toujours vers le <button> déclencheur.
 * - Menu téléporté dans document.body (position fixed, flipUp viewport-aware, exclusion mutuelle).
 * - Recherche sans accents/casse (NFD) dès > 7 options, option « Autre » forcée en dernier.
 * - Bottom-sheet responsive sur mobile (< 640px) et navigation clavier complète.
 */
export default function CivicSelect({
  id,
  name,
  label,
  srOnlyLabel = false,
  options,
  value,
  onChange,
  fieldSize = "form",
  placeholder = "Sélectionner...",
  searchable,
  disabled = false,
  error,
  inModal = false,
  className,
  containerClassName,
}: CivicSelectProps) {
  const generatedId = useId();
  const triggerId = id ?? generatedId;
  const listboxId = `${triggerId}-listbox`;
  const searchId = `${triggerId}-search`;

  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [portalStyle, setPortalStyle] = useState<React.CSSProperties>({});

  // Option « Autre » toujours placée en dernier (MC-09)
  const orderedOptions = useMemo(() => {
    const regular = options.filter((o) => !isOtherOption(o));
    const others = options.filter(isOtherOption);
    return [...regular, ...others];
  }, [options]);

  const showSearch = searchable ?? orderedOptions.length > 7;

  const filteredOptions = useMemo(() => {
    const q = normalizeText(query.trim());
    if (!q) return orderedOptions;
    return orderedOptions.filter((opt) => normalizeText(opt.label).includes(q));
  }, [orderedOptions, query]);

  const selectedOption = useMemo(
    () => orderedOptions.find((opt) => opt.value === value),
    [orderedOptions, value]
  );

  const updatePosition = useCallback(() => {
    if (typeof window === "undefined") return;
    const mobile = window.innerWidth < 640;
    setIsMobile(mobile);
    if (mobile || !triggerRef.current) return;

    const rect = triggerRef.current.getBoundingClientRect();
    const outOfView =
      rect.bottom < 0 || rect.top > window.innerHeight || rect.right < 0 || rect.left > window.innerWidth;
    if (outOfView) {
      setIsOpen(false);
      return;
    }

    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const shouldFlip = spaceBelow < 260 && spaceAbove > spaceBelow;
    const width = Math.max(rect.width, fieldSize === "mini" ? 120 : 180);
    const maxLeft = Math.max(8, window.innerWidth - width - 8);
    const left = Math.min(Math.max(8, rect.left), maxLeft);
    const maxHeight = Math.max(140, Math.min(300, shouldFlip ? spaceAbove : spaceBelow));

    setPortalStyle({
      position: "fixed",
      left: `${left}px`,
      width: `${width}px`,
      maxHeight: `${maxHeight}px`,
      ...(shouldFlip
        ? { bottom: `${window.innerHeight - rect.top + 6}px` }
        : { top: `${rect.bottom + 6}px` }),
    });
  }, [fieldSize]);

  // Fermer automatiquement si un autre overlay ou une modale s'ouvre
  useEffect(() => {
    const handleFloatingOpen = (e: Event) => {
      const custom = e as CustomEvent<string>;
      if (custom.detail !== triggerId) {
        setIsOpen(false);
      }
    };
    window.addEventListener(FLOATING_OPEN_EVENT, handleFloatingOpen);
    return () => window.removeEventListener(FLOATING_OPEN_EVENT, handleFloatingOpen);
  }, [triggerId]);

  useEffect(() => {
    if (!isOpen) return;

    updatePosition();
    const currentIdx = filteredOptions.findIndex((o) => o.value === value && !o.disabled);
    setHighlightedIndex(currentIdx >= 0 ? currentIdx : 0);

    if (showSearch) {
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }

    const handleScrollOrResize = () => updatePosition();
    const handlePointerDownOutside = (e: PointerEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) {
        return;
      }
      setIsOpen(false);
    };
    const handleKeyGlobal = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize, { passive: true });
    document.addEventListener("pointerdown", handlePointerDownOutside, true);
    document.addEventListener("keydown", handleKeyGlobal);

    return () => {
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
      document.removeEventListener("pointerdown", handlePointerDownOutside, true);
      document.removeEventListener("keydown", handleKeyGlobal);
    };
  }, [isOpen, updatePosition, showSearch, filteredOptions, value]);

  const openPanel = () => {
    if (disabled) return;
    dispatchFloatingOpen(triggerId);
    setQuery("");
    setIsOpen(true);
  };

  const togglePanel = () => {
    if (isOpen) {
      setIsOpen(false);
    } else {
      openPanel();
    }
  };

  const selectOption = (opt: CivicSelectOption) => {
    if (opt.disabled) return;
    onChange(opt.value);
    setIsOpen(false);
    setQuery("");
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (!isOpen) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openPanel();
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        filteredOptions.length === 0 ? 0 : (prev + 1) % filteredOptions.length
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        filteredOptions.length === 0
          ? 0
          : (prev - 1 + filteredOptions.length) % filteredOptions.length
      );
    } else if (e.key === "Home") {
      e.preventDefault();
      setHighlightedIndex(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setHighlightedIndex(Math.max(0, filteredOptions.length - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = filteredOptions[highlightedIndex];
      if (target) selectOption(target);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setIsOpen(false);
      triggerRef.current?.focus();
    }
  };

  const zClass = inModal ? "z-[110]" : "z-60";

  const panelContent = (
    <div
      ref={panelRef}
      style={isMobile ? undefined : portalStyle}
      onKeyDown={handleKeyDown}
      className={cn(
        "flex flex-col bg-card border border-line shadow-xl overflow-hidden text-ink lex-fade-in",
        zClass,
        isMobile
          ? "fixed inset-x-3 bottom-3 max-h-[70dvh] rounded-3xl shadow-2xl"
          : "rounded-2xl"
      )}
    >
      {isMobile && (
        <div className="flex items-center justify-between px-4 py-3 border-b border-line shrink-0">
          <span className="text-sm font-semibold text-ink">{label}</span>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Fermer la liste"
            className="min-w-11 min-h-11 -mr-2 rounded-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {showSearch && (
        <div className="p-2 border-b border-line shrink-0">
          <div className="relative flex items-center">
            <Search
              className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              id={searchId}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setHighlightedIndex(0);
              }}
              aria-label={`Rechercher dans ${label}`}
              placeholder="Rechercher..."
              className="w-full h-9 pl-8 pr-3 rounded-lg bg-card-elevated dark:bg-canvas border border-line text-xs text-ink placeholder:text-ink-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus/40"
            />
          </div>
        </div>
      )}

      <ul
        id={listboxId}
        role="listbox"
        aria-label={label}
        className="overflow-y-auto py-1.5 flex-1"
      >
        {filteredOptions.length === 0 ? (
          <li className="px-3.5 py-3 text-xs text-ink-muted text-center">
            Aucun résultat pour « {query} »
          </li>
        ) : (
          filteredOptions.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isHighlighted = idx === highlightedIndex;
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isSelected}
                aria-disabled={opt.disabled || undefined}
                onMouseEnter={() => setHighlightedIndex(idx)}
                onClick={() => selectOption(opt)}
                className={cn(
                  "flex items-center justify-between gap-2 px-3.5 text-left transition-colors cursor-pointer select-none",
                  isMobile ? "min-h-11 py-2.5 text-sm" : "py-2 text-xs sm:text-sm",
                  opt.disabled && "opacity-40 cursor-not-allowed",
                  isHighlighted && !opt.disabled && "bg-black/5 dark:bg-white/10",
                  isSelected && "font-semibold text-accent-link"
                )}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && <Check className="w-4 h-4 shrink-0 text-accent-link" aria-hidden="true" />}
              </li>
            );
          })
        )}
      </ul>
    </div>
  );

  return (
    <div className={cn("flex flex-col gap-1.5 w-full", containerClassName)}>
      <label
        htmlFor={triggerId}
        className={cn(
          srOnlyLabel
            ? "sr-only"
            : "block text-xs font-sans font-semibold text-ink leading-tight"
        )}
      >
        {label}
      </label>

      {name && (
        <select
          id={`${triggerId}_native`}
          name={name}
          value={value}
          onChange={() => {}}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
        >
          {orderedOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      )}

      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listboxId : undefined}
        disabled={disabled}
        onClick={togglePanel}
        onKeyDown={handleKeyDown}
        className={cn(
          "w-full flex items-center justify-between gap-2 bg-card-elevated dark:bg-canvas border border-black/15 dark:border-white/15 text-ink transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus/40 focus-visible:border-border-focus disabled:opacity-50 disabled:cursor-not-allowed text-left",
          TRIGGER_SIZE_CLASSES[fieldSize],
          error && "border-red-500/70 focus-visible:ring-red-500/30",
          className
        )}
      >
        <span className={cn("truncate", !selectedOption && "text-ink-subtle")}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={cn(
            "w-4 h-4 shrink-0 text-ink-muted transition-transform duration-150",
            isOpen && "rotate-180"
          )}
          aria-hidden="true"
        />
      </button>

      {error && (
        <p role="alert" className="text-[11px] font-medium text-red-700 dark:text-red-300 leading-snug">
          {error}
        </p>
      )}

      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <>
            {isMobile && (
              <div
                aria-hidden="true"
                onClick={() => setIsOpen(false)}
                className={cn("fixed inset-0 bg-black/40 backdrop-blur-[2px]", inModal ? "z-[109]" : "z-[59]")}
              />
            )}
            {panelContent}
          </>,
          document.body
        )}
    </div>
  );
}
