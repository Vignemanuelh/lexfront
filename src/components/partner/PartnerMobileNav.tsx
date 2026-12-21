"use client";

import React, { useEffect, useRef, useState } from "react";
import { MoreHorizontal, X } from "lucide-react";
import { cn } from "@/lib/cn";

export interface PartnerNavTabItem<T extends string = string> {
  id: T;
  label: string;
  shortLabel?: string;
  icon: React.ReactNode;
}

export interface PartnerMobileNavProps<T extends string = string> {
  tabs: PartnerNavTabItem<T>[];
  activeTab: T;
  onSelectTab: (tabId: T) => void;
}

function isOutsideRect(e: React.PointerEvent<HTMLDialogElement>, el: HTMLDialogElement): boolean {
  const rect = el.getBoundingClientRect();
  return (
    e.clientX < rect.left ||
    e.clientX > rect.right ||
    e.clientY < rect.top ||
    e.clientY > rect.bottom
  );
}

/**
 * PartnerMobileNav : barre de navigation mobile basse (md:hidden, z-40)
 * affichant jusqu'à 4 raccourcis RBAC + bouton « Plus » ouvrant une feuille modale native.
 */
export default function PartnerMobileNav<T extends string>({
  tabs,
  activeTab,
  onSelectTab,
}: PartnerMobileNavProps<T>) {
  const [moreOpen, setMoreOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);

  const hasOverflow = tabs.length > 4;
  const visibleTabs = hasOverflow ? tabs.slice(0, 3) : tabs;
  const overflowTabs = hasOverflow ? tabs.slice(3) : [];
  const isOverflowActive = overflowTabs.some((t) => t.id === activeTab);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (moreOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [moreOpen]);

  const handleSelect = (tabId: T) => {
    onSelectTab(tabId);
    setMoreOpen(false);
  };

  return (
    <>
      <nav
        aria-label="Navigation mobile partenaire"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur-md border-t border-line px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(0,0,0,0.08)] dark:shadow-[0_-8px_24px_rgba(0,0,0,0.45)]"
      >
        <div className="flex items-stretch justify-around gap-1 max-w-lg mx-auto">
          {visibleTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => handleSelect(tab.id)}
                className={cn(
                  "flex-1 min-w-11 min-h-11 px-1.5 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-sans font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
                  isActive
                    ? "bg-accent/10 text-accent-link font-semibold"
                    : "text-ink-muted hover:text-ink hover:bg-black/5 dark:hover:bg-white/5"
                )}
              >
                <span className="shrink-0" aria-hidden="true">
                  {tab.icon}
                </span>
                <span className="truncate max-w-full leading-tight">
                  {tab.shortLabel ?? tab.label}
                </span>
              </button>
            );
          })}

          {hasOverflow && (
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen(true)}
              className={cn(
                "flex-1 min-w-11 min-h-11 px-1.5 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-sans font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
                isOverflowActive
                  ? "bg-accent/10 text-accent-link font-semibold"
                  : "text-ink-muted hover:text-ink hover:bg-black/5 dark:hover:bg-white/5"
              )}
            >
              <MoreHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate max-w-full leading-tight">Plus</span>
            </button>
          )}
        </div>
      </nav>

      {hasOverflow && (
        <dialog
          ref={dialogRef}
          aria-labelledby="partner-mobile-more-title"
          onCancel={(e) => {
            e.preventDefault();
            setMoreOpen(false);
          }}
          onPointerDown={(e) => {
            if (dialogRef.current) {
              pressedOutsideRef.current = isOutsideRect(e, dialogRef.current);
            }
          }}
          onPointerUp={(e) => {
            if (pressedOutsideRef.current && dialogRef.current && isOutsideRect(e, dialogRef.current)) {
              setMoreOpen(false);
            }
            pressedOutsideRef.current = false;
          }}
          className="fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none rounded-t-3xl bg-card-elevated text-ink border-t border-line shadow-2xl p-0 backdrop:bg-black/45 dark:backdrop:bg-black/65 backdrop:backdrop-blur-xs"
        >
          <div className="p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] flex flex-col gap-3 lex-slide-up">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-line">
              <h2
                id="partner-mobile-more-title"
                className="font-sans text-sm font-semibold text-ink"
              >
                Autres sections
              </h2>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Fermer le menu des sections"
                className="min-w-11 min-h-11 rounded-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-col gap-1.5">
              {overflowTabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => handleSelect(tab.id)}
                    className={cn(
                      "w-full min-h-12 px-4 rounded-xl flex items-center gap-3 text-sm font-sans font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
                      isActive
                        ? "bg-accent/10 text-accent-link font-semibold border border-accent/25"
                        : "bg-surface-subtle text-ink hover:bg-black/5 dark:hover:bg-white/10 border border-line"
                    )}
                  >
                    <span className="shrink-0" aria-hidden="true">
                      {tab.icon}
                    </span>
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}
