"use client";

import React, { useState, useEffect } from "react";
import MultimodalPromptBar from "@/components/chat/MultimodalPromptBar";

interface StickyBottomSearchProps {
  onSearch: (query: string) => void;
  onMediaSearch?: (file: File | Blob, prompt: string) => void;
  mediaError?: string | null;
  onClearMediaError?: () => void;
  isLoading?: boolean;
  forceVisible?: boolean;
}

export default function StickyBottomSearch({
  onSearch,
  onMediaSearch,
  mediaError = null,
  onClearMediaError,
  isLoading = false,
  forceVisible = false,
}: StickyBottomSearchProps) {
  const [isVisible, setIsVisible] = useState(forceVisible);

  useEffect(() => {
    if (forceVisible) {
      setIsVisible(true);
      return;
    }

    const checkVisibility = () => {
      const heroForm =
        document.getElementById("hero-search-form") || document.getElementById("recherche");
      if (!heroForm) {
        setIsVisible(window.scrollY > 180);
        return;
      }

      const rect = heroForm.getBoundingClientRect();
      const isPastHero = rect.bottom <= 0 || window.scrollY > 180;
      setIsVisible(isPastHero);
    };

    checkVisibility();
    window.addEventListener("scroll", checkVisibility, { passive: true });
    window.addEventListener("resize", checkVisibility, { passive: true });

    return () => {
      window.removeEventListener("scroll", checkVisibility);
      window.removeEventListener("resize", checkVisibility);
    };
  }, [forceVisible]);

  return (
    <div
      data-testid="sticky-bottom-search"
      className={`fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] sm:bottom-6 left-1/2 -translate-x-1/2 w-[92%] sm:w-[88%] max-w-2xl z-40 transition-all duration-300 ease-out transform ${
        isVisible
          ? "translate-y-0 opacity-100 pointer-events-auto"
          : "translate-y-20 opacity-0 pointer-events-none"
      }`}
    >
      <MultimodalPromptBar
        inputId="sticky-search-input"
        inputName="sticky_query"
        fileInputId="sticky-file-input"
        fileInputName="sticky_media"
        placeholder="Posez votre question sur le Code du numérique..."
        inputAriaLabel="Posez votre question sur le Code du numérique"
        attachLabel="Joindre une capture"
        micLabel="Note vocale"
        submitLabel="Poser la question"
        showSearchIcon={true}
        immediateMediaSubmit={true}
        isLoading={isLoading}
        externalError={isVisible ? mediaError : null}
        onClearExternalError={onClearMediaError}
        onSubmitText={(text) => onSearch(text)}
        onSubmitMedia={onMediaSearch}
        alertPosition="top"
        formClassName="bg-card/95 shadow-[0_16px_45px_rgba(0,20,40,0.18)] dark:shadow-[0_16px_45px_rgba(0,0,0,0.7)] border-line hover:border-border-focus"
      />
    </div>
  );
}
