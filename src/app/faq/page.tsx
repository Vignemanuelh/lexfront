"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Search,
  ChevronDown,
  ArrowRight,
  HelpCircle,
  MessageSquare,
  X,
  AlertCircle,
} from "lucide-react";
import PageContainer from "@/components/ui/PageContainer";
import PageHeader from "@/components/ui/PageHeader";
import CivicCard from "@/components/ui/CivicCard";
import PillButton from "@/components/ui/PillButton";
import { fetchFAQ } from "@/lib/api";
import { FAQItem } from "@/lib/types";

export default function FAQPage() {
  const [faqItems, setFaqItems] = useState<FAQItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadFAQ = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const items = await fetchFAQ();
      setFaqItems(items);
    } catch {
      setLoadError("Impossible de charger la foire aux questions pour le moment.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFAQ();
  }, [loadFAQ]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    faqItems.forEach((item) => {
      if (item.categorie) set.add(item.categorie);
    });
    return ["all", ...Array.from(set)];
  }, [faqItems]);

  const filteredItems = useMemo(() => {
    return faqItems.filter((item) => {
      const matchesCategory =
        selectedCategory === "all" || item.categorie === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const contentToSearch = `${item.question} ${item.reponse || item.resume || ""} ${
        item.categorie || ""
      }`.toLowerCase();
      const matchesSearch = !q || contentToSearch.includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [faqItems, searchQuery, selectedCategory]);

  const toggleAccordion = (idx: number) => {
    setExpandedIndex(expandedIndex === idx ? null : idx);
  };

  return (
    <PageContainer maxWidth="max-w-4xl" className="pb-24 sm:pb-28">
      <PageHeader
        title="Foire aux questions sur LexBénin"
        subtitle="Tout ce que vous devez savoir sur le fonctionnement, la confidentialité et l'utilisation de la plateforme citoyenne."
        badge="Centre d'aide & Transparence"
      />

      {/* Barre de recherche instantanée */}
      <div className="w-full mb-6">
        <div className="relative w-full max-w-2xl mx-auto">
          <Search
            className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Rechercher dans la foire aux questions"
            placeholder="Rechercher une question d'utilisation (ex: gratuit, WhatsApp, confidentialité, vocal, avocat)..."
            className="w-full h-12 pl-11 pr-12 rounded-full bg-card border border-line text-base sm:text-sm text-ink placeholder:text-ink-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus/40 focus-visible:border-border-focus transition-all shadow-xs"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Effacer la recherche"
              className="absolute right-1 top-1/2 -translate-y-1/2 min-w-11 min-h-11 rounded-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Filtres par thématique (wrap complet mobile, zéro troncature à 375px) */}
      {categories.length > 1 && (
        <div
          role="group"
          aria-label="Filtrer par thématique"
          className="w-full flex flex-wrap items-center justify-center gap-2 mb-10 select-none"
        >
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat;
            const label = cat === "all" ? "Toutes les questions" : cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  setSelectedCategory(cat);
                  setExpandedIndex(null);
                }}
                className={`min-h-11 px-4 py-2 rounded-full text-xs font-sans font-medium transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                  isSelected
                    ? "bg-[#0F2942] dark:bg-[#0066C5] text-white shadow-xs border border-transparent"
                    : "bg-card border border-line text-ink-muted hover:text-ink hover:bg-black/5 dark:hover:bg-white/5"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}

      {/* État d'erreur */}
      {loadError && (
        <CivicCard
          role="alert"
          className="w-full mb-8 border-red-500/30 flex flex-col sm:flex-row items-center justify-between gap-4"
        >
          <div className="flex items-center gap-2 text-sm text-red-700 dark:text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{loadError}</span>
          </div>
          <PillButton type="button" variant="secondary" size="sm" onClick={() => void loadFAQ()}>
            Réessayer
          </PillButton>
        </CivicCard>
      )}

      {/* Liste des cartes d'accordéon FAQ */}
      <div className="w-full flex flex-col gap-4 mb-16">
        {isLoading ? (
          <div className="space-y-4" aria-busy="true">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-20 rounded-3xl bg-card border border-line animate-pulse"
              />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <CivicCard className="text-center flex flex-col items-center justify-center">
            <HelpCircle className="w-8 h-8 text-ink-muted mb-3" aria-hidden="true" />
            <h3 className="font-editorial text-xl text-ink font-semibold mb-2">
              Aucune question ne correspond à votre recherche.
            </h3>
            <p className="text-xs sm:text-sm text-ink-muted mb-6 max-w-md">
              Vous avez une question juridique spécifique sur le Code du numérique ou vous souhaitez
              tester l&apos;assistant en direct ?
            </p>
            <PillButton
              href={`/chat?q=${encodeURIComponent(searchQuery)}`}
              variant="primary"
            >
              <MessageSquare className="w-4 h-4" aria-hidden="true" />
              <span>Interroger l&apos;assistant en direct</span>
            </PillButton>
          </CivicCard>
        ) : (
          filteredItems.map((item, idx) => {
            const isExpanded = expandedIndex === idx;
            const answerText = item.reponse || item.resume || "";
            return (
              <CivicCard
                key={item.question}
                padding="none"
                className="overflow-clip transition-all duration-200"
              >
                <button
                  type="button"
                  onClick={() => toggleAccordion(idx)}
                  className="w-full p-5 sm:p-6 text-left flex items-start sm:items-center justify-between gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus active:bg-black/[0.02] dark:active:bg-white/[0.02] transition-colors"
                  aria-expanded={isExpanded}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 flex-1 min-w-0">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-sans font-medium bg-surface-subtle border border-line text-ink-muted shrink-0 self-start sm:self-auto">
                      {item.categorie}
                    </span>
                    <span className="font-sans font-medium text-base sm:text-lg text-ink leading-snug">
                      {item.question}
                    </span>
                  </div>
                  <div className="p-1 rounded-full text-ink-muted shrink-0 mt-1 sm:mt-0">
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-200 ${
                        isExpanded ? "rotate-180 text-accent-link" : "rotate-0"
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-5 pb-6 sm:px-6 sm:pb-6 pt-3 border-t border-line lex-fade-in">
                    <p className="text-sm sm:text-base text-ink-muted leading-relaxed mb-4 whitespace-pre-line">
                      {answerText}
                    </p>

                    {item.actionLabel && item.actionHref && (
                      <div className="pt-2 flex items-center justify-between flex-wrap gap-3">
                        <PillButton
                          href={item.actionHref}
                          variant={item.actionHref.startsWith("http") ? "primary" : "secondary"}
                          size="sm"
                        >
                          <span>{item.actionLabel}</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </PillButton>

                        <span className="text-[11px] font-mono text-ink-muted">
                          {item.article || "LexBénin Citoyen"}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </CivicCard>
            );
          })
        )}
      </div>

      {/* Appel bas : orientation vers juriste en cas de litige */}
      <CivicCard
        elevated
        className="w-full flex flex-col sm:flex-row items-center justify-between gap-6"
      >
        <div>
          <h3 className="font-editorial text-2xl text-ink font-semibold mb-1">
            Une question juridique complexe ou un litige en cours ?
          </h3>
          <p className="text-xs sm:text-sm text-ink-muted">
            Une orientation gratuite et confidentielle vers la Clinique Juridique UAC et le Barreau
            du Bénin est disponible.
          </p>
        </div>
        <PillButton href="/escalade" variant="secondary" className="shrink-0">
          <span>Parler à un juriste</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </PillButton>
      </CivicCard>
    </PageContainer>
  );
}
