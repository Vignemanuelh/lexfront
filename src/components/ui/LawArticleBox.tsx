"use client";

import React, { useState } from "react";
import { CheckCircle2, BookOpen, ChevronDown } from "lucide-react";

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
 * LawArticleBox — Encadré pliable et dépliable de citation d'article officiel du Code du numérique béninois.
 * Utilise la sémantique native <details>/<summary> (RG-DESIGN1 & accessibilité) avec la police JetBrains Mono.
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
    if (!collapsible) {
      e.preventDefault();
      return;
    }
    e.preventDefault();
    setIsExpanded((prev) => !prev);
  };

  return (
    <details
      open={openState}
      data-testid={testId}
      className={`group/article lex-article-details w-full rounded-2xl bg-[#F7F7F5] dark:bg-[#14171D] border border-[#E5E7EB] dark:border-white/10 transition-all overflow-hidden ${className}`}
    >
      <summary
        onClick={handleToggleClick}
        aria-expanded={openState}
        className={`list-none [&::-webkit-details-marker]:hidden flex flex-wrap items-center justify-between gap-2.5 px-4 py-3.5 sm:px-5 sm:py-4 select-none transition-colors ${
          collapsible ? "cursor-pointer hover:bg-black/[0.03] dark:hover:bg-white/[0.03]" : ""
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <BookOpen
            className="w-4 h-4 text-[#0F2942] dark:text-amber-400 shrink-0"
            aria-hidden="true"
          />
          <span className="font-mono text-xs sm:text-sm font-semibold text-[#0F2942] dark:text-white">
            {formattedArticle}
          </span>
          {lawTitle && (
            <span className="text-xs text-[#525866] dark:text-white/60 hidden sm:inline truncate">
              • {lawTitle}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0 ml-auto">
          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-800 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800/40">
            <CheckCircle2
              className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
              aria-hidden="true"
            />
            <span>Texte officiel en vigueur</span>
          </span>

          {collapsible && (
            <span className="inline-flex items-center gap-1 text-xs font-sans font-semibold text-[#0F2942] dark:text-[#58A6FF] pl-1">
              <span className="hidden xs:inline sm:inline">
                {openState ? "Masquer" : "Lire l'article"}
              </span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${
                  openState ? "rotate-180" : "rotate-0"
                }`}
                aria-hidden="true"
              />
            </span>
          )}
        </div>
      </summary>

      <div className="px-4 pb-4 pt-3 sm:px-5 sm:pb-5 sm:pt-3.5 border-t border-[#E5E7EB] dark:border-white/10">
        <blockquote
          cite={sourceUrl}
          className="font-serif italic text-sm sm:text-base leading-relaxed text-[#0A0D14] dark:text-white/90 pl-3 border-l-2 border-[#0F2942]/40 dark:border-white/30"
        >
          « {articleText} »
        </blockquote>

        {sourceUrl && (
          <div className="mt-3 text-right">
            <a
              href={sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-sans text-[#0F2942] dark:text-[#58A6FF] hover:underline"
            >
              Consulter au Journal Officiel →
            </a>
          </div>
        )}
      </div>
    </details>
  );
}
