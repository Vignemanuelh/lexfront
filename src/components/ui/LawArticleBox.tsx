"use client";

import React, { useState } from "react";
import { CheckCircle2, BookOpen, ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

export interface LawArticleBoxProps {
  articleNumber: string | number;
  lawTitle?: string;
  articleText: string;
  sourceUrl?: string;
  collapsible?: boolean;
  defaultExpanded?: boolean;
  testId?: string;
  className?: string;
}

/**
 * LawArticleBox : encadré pliable/dépliable de citation d'article officiel du Code du numérique.
 * Utilise la sémantique native <details>/<summary> et la police JetBrains Mono (RG-DESIGN2).
 */
export default function LawArticleBox({
  articleNumber,
  lawTitle = "Code du numérique (Loi N° 2017-20 modifiée)",
  articleText,
  sourceUrl,
  collapsible = true,
  defaultExpanded = false,
  testId = "law-article-box",
  className = "",
}: LawArticleBoxProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const openState = collapsible ? isExpanded : true;

  const formattedArticle =
    typeof articleNumber === "string" && articleNumber.toLowerCase().startsWith("article")
      ? articleNumber
      : `Article ${articleNumber}`;

  const handleToggleClick = (e: React.MouseEvent<HTMLElement>) => {
    e.preventDefault();
    if (!collapsible) return;
    setIsExpanded((prev) => !prev);
  };

  return (
    <details
      open={openState}
      data-testid={testId}
      className={cn(
        "group/article lex-article-details w-full rounded-2xl bg-card-elevated border border-line transition-all overflow-hidden",
        className
      )}
    >
      <summary
        onClick={handleToggleClick}
        className={cn(
          "list-none [&::-webkit-details-marker]:hidden flex flex-wrap items-center justify-between gap-2.5 px-4 py-3.5 sm:px-5 sm:py-4 select-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus",
          collapsible && "cursor-pointer hover:bg-black/[0.03] dark:hover:bg-white/[0.03]"
        )}
      >
        <div className="flex items-center gap-2 min-w-0">
          <BookOpen className="w-4 h-4 text-accent-link shrink-0" aria-hidden="true" />
          <span className="font-mono text-xs sm:text-sm font-semibold text-accent dark:text-white">
            {formattedArticle}
          </span>
          {lawTitle && (
            <span className="text-xs text-ink-muted hidden sm:inline truncate">
              • {lawTitle}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0 ml-auto">
          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-status-success bg-status-success-bg px-2 py-0.5 rounded-full border border-status-success-border">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Texte officiel en vigueur</span>
          </span>

          {collapsible && (
            <span className="inline-flex items-center gap-1 text-xs font-sans font-semibold text-accent-link pl-1">
              <span className="hidden sm:inline">
                {openState ? "Masquer" : "Lire l'article"}
              </span>
              <ChevronDown
                className={cn(
                  "w-4 h-4 transition-transform duration-200",
                  openState ? "rotate-180" : "rotate-0"
                )}
                aria-hidden="true"
              />
            </span>
          )}
        </div>
      </summary>

      <div className="px-4 pb-4 pt-3 sm:px-5 sm:pb-5 sm:pt-3.5 border-t border-line">
        <blockquote
          cite={sourceUrl}
          className="font-mono text-xs sm:text-sm leading-relaxed text-ink pl-3 border-l-2 border-accent/40 dark:border-white/30"
        >
          « {articleText} »
        </blockquote>

        {sourceUrl && (
          <div className="mt-3 text-right">
            <a
              href={sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-sans font-medium text-accent-link hover:underline"
            >
              Consulter au Journal Officiel →
            </a>
          </div>
        )}
      </div>
    </details>
  );
}
