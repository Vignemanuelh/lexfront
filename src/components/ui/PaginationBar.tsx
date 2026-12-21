"use client";

import React from "react";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import CivicSelect from "./CivicSelect";
import { cn } from "@/lib/cn";

export interface PaginationBarProps {
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
  label?: string;
  className?: string;
}

/**
 * PaginationBar : pagination complète (première / précédente / pages / suivante / dernière)
 * avec sélecteur mini de lignes par page (MC-26) et chiffres tabulaires (MC-03).
 */
export default function PaginationBar({
  page,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50],
  label = "Navigation de pagination",
  className,
}: PaginationBarProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const end = Math.min(totalItems, safePage * pageSize);

  const visiblePages: number[] = [];
  const startPage = Math.max(1, safePage - 1);
  const endPage = Math.min(totalPages, safePage + 1);
  for (let p = startPage; p <= endPage; p++) {
    visiblePages.push(p);
  }

  const navBtnClass =
    "min-w-11 min-h-11 sm:min-w-8 sm:min-h-8 rounded-lg border border-line bg-card text-ink-muted hover:text-ink hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer";

  return (
    <nav
      aria-label={label}
      className={cn(
        "w-full flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-line",
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-xs font-mono tabular-nums text-ink-muted">
          {start}-{end} sur {totalItems}
        </span>
        {onPageSizeChange && (
          <div className="flex items-center gap-2">
            <CivicSelect
              label="Lignes par page"
              srOnlyLabel
              fieldSize="mini"
              value={String(pageSize)}
              onChange={(val) => onPageSizeChange(Number(val))}
              options={pageSizeOptions.map((n) => ({
                value: String(n),
                label: `${n} / page`,
              }))}
              containerClassName="w-28"
            />
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            className={navBtnClass}
            disabled={safePage <= 1}
            onClick={() => onPageChange(1)}
            aria-label="Première page"
          >
            <ChevronsLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={navBtnClass}
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
            aria-label="Page précédente"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>

          {visiblePages.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              aria-current={p === safePage ? "page" : undefined}
              className={cn(
                "min-w-11 min-h-11 sm:min-w-8 sm:min-h-8 px-2 rounded-lg text-xs font-mono tabular-nums font-medium border transition-colors cursor-pointer",
                p === safePage
                  ? "bg-accent text-white border-transparent"
                  : "bg-card text-ink-muted border-line hover:text-ink hover:bg-black/5 dark:hover:bg-white/10"
              )}
            >
              {p}
            </button>
          ))}

          <button
            type="button"
            className={navBtnClass}
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
            aria-label="Page suivante"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={navBtnClass}
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(totalPages)}
            aria-label="Dernière page"
          >
            <ChevronsRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </nav>
  );
}
