"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import MultimodalPromptBar from "@/components/chat/MultimodalPromptBar";

interface HeroScenario {
  id: string;
  topic: string;
  question: string;
  location: string;
  lawRef: string;
  imageUrl: string;
  credit: string;
}

const HERO_SCENARIOS: HeroScenario[] = [
  {
    id: "whatsapp-photo",
    topic: "Droit à l'image & WhatsApp",
    question: "Puis-je partager la photo d'une personne dans un groupe WhatsApp sans son accord ?",
    location: "Cotonou • Littoral",
    lawRef: "Loi N° 2017-20 • Art. 567",
    imageUrl: "/images/cotonou-amazone-real.jpg",
    credit: "Photo : Fawaz.tairou (CC BY-SA 4.0)",
  },
  {
    id: "phone-recording",
    topic: "Écoutes & Enregistrement d'appel",
    question: "Est-il légal d'enregistrer une conversation téléphonique à l'insu de mon interlocuteur ?",
    location: "Porto-Novo • Ouémé",
    lawRef: "Loi N° 2017-20 • Art. 566",
    imageUrl: "/images/portonovo-mosquee-real.jpg",
    credit: "Photo : Joseph Hervé Ahissou (CC BY-SA 4.0)",
  },
  {
    id: "mobile-money",
    topic: "Escroquerie Mobile Money",
    question: "Comment réagir face à une arnaque de faux message de transfert d'argent en ligne ?",
    location: "Parakou • Borgou",
    lawRef: "Loi N° 2017-20 • Art. 560",
    imageUrl: "/images/parakou-bioguera-real.jpg",
    credit: "Photo : Fawaz.tairou (CC BY-SA 4.0)",
  },
  {
    id: "cyberbullying",
    topic: "Cyberharcèlement & Diffamation",
    question: "Quelles sont les sanctions pour diffamation et injure publique sur les réseaux sociaux ?",
    location: "Abomey-Calavi • Atlantique",
    lawRef: "Loi N° 2017-20 • Art. 550",
    imageUrl: "/images/calavi-uac-real.jpg",
    credit: "Photo : Adoscam (CC BY-SA 4.0)",
  },
  {
    id: "privacy-apdp",
    topic: "Protection des données personnelles",
    question: "Comment faire supprimer mes données personnelles collectées par une entreprise selon l'APDP ?",
    location: "Ouidah • Atlantique",
    lawRef: "Loi N° 2017-20 • Art. 384",
    imageUrl: "/images/ouidah-porte-real.jpg",
    credit: "Photo : Kulttuurinavigaattori (CC BY-SA 4.0)",
  },
];

interface HeroSectionProps {
  onSearch: (query: string) => void;
  onMediaSearch?: (file: File | Blob, prompt: string) => void;
  mediaError?: string | null;
  onClearMediaError?: () => void;
  isLoading?: boolean;
}

export default function HeroSection({
  onSearch,
  onMediaSearch,
  mediaError = null,
  onClearMediaError,
  isLoading = false,
}: HeroSectionProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [isInputFocused, setIsInputFocused] = useState(false);

  const activeScenario = HERO_SCENARIOS[currentIndex];

  // Respecter prefers-reduced-motion au chargement
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      setIsPlaying(false);
    }
    const handleChange = (e: MediaQueryListEvent) => {
      if (e.matches) setIsPlaying(false);
    };
    mq.addEventListener("change", handleChange);
    return () => mq.removeEventListener("change", handleChange);
  }, []);

  // Rotation automatique du carrousel toutes les 4 secondes (en pause au survol ou focus)
  useEffect(() => {
    if (!isPlaying || isHovered || isInputFocused) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % HERO_SCENARIOS.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [isPlaying, isHovered, isInputFocused]);

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev === 0 ? HERO_SCENARIOS.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % HERO_SCENARIOS.length);
  };

  const handleApplyScenario = (scenario: HeroScenario) => {
    onClearMediaError?.();
    onSearch(scenario.question);
  };

  return (
    <section className="w-full max-w-4xl mx-auto px-4 pt-10 pb-16 flex flex-col items-center text-center">
      {/* 1. Titre monumental en Plus Jakarta Sans */}
      <h1 className="font-editorial text-5xl sm:text-7xl md:text-8xl font-bold text-ink tracking-[-0.03em] leading-[1.05] mb-4">
        Bonjour, Bénin.
      </h1>

      <p className="text-base sm:text-lg md:text-xl text-ink-muted font-normal max-w-xl mx-auto mb-10 text-balance">
        Tout ce dont vous avez besoin pour le Code du numérique, commencez ici.
      </p>

      {/* 2. Cadre Fenêtre Média Carrousel avec Barre de Recherche Flottante */}
      <div
        id="recherche"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className="w-full relative rounded-3xl overflow-clip shadow-[0_20px_60px_-15px_rgba(0,20,40,0.14)] dark:shadow-[0_20px_60px_-15px_rgba(0,0,0,0.7)] border border-line bg-surface-subtle dark:bg-card"
      >
        <div className="relative h-[360px] sm:h-[430px] md:h-[480px] w-full overflow-clip transition-all duration-700">
          <Image
            src={activeScenario.imageUrl}
            alt={`${activeScenario.topic} : ${activeScenario.location}`}
            fill
            sizes="(max-width: 896px) 100vw, 896px"
            priority
            className="object-cover object-center filter saturate-[0.92] contrast-[1.02] transition-opacity duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/30 pointer-events-none" />

          {/* Barre de recherche pilule flottante intégrée au sommet de la carte */}
          <div className="absolute top-5 sm:top-6 left-1/2 -translate-x-1/2 w-[92%] sm:w-[88%] max-w-2xl z-20">
            <MultimodalPromptBar
              formId="hero-search-form"
              inputId="hero-search-input"
              inputName="hero_query"
              fileInputId="hero-file-input"
              fileInputName="hero_media"
              placeholder={`Essayez : « ${activeScenario.question} »`}
              inputAriaLabel="Posez votre question sur le Code du numérique"
              attachLabel="Joindre une capture"
              micLabel="Note vocale"
              submitLabel="Poser la question"
              showSearchIcon={true}
              immediateMediaSubmit={true}
              isLoading={isLoading}
              externalError={mediaError}
              onClearExternalError={onClearMediaError}
              onSubmitText={(text) => onSearch(text)}
              onSubmitMedia={onMediaSearch}
              onFocusChange={setIsInputFocused}
              alertPosition="bottom"
              formClassName="bg-card/95 shadow-[0_12px_35px_rgba(0,0,0,0.22)] dark:shadow-[0_12px_35px_rgba(0,0,0,0.7)] border-white/80 dark:border-white/20"
            />
          </div>

          {/* Bandeau inférieur sur l'image avec sujet et question cliquable */}
          <div className="absolute bottom-5 left-5 right-5 sm:left-6 sm:right-6 flex flex-col sm:flex-row items-start sm:items-center justify-between text-white text-xs gap-2">
            <div className="text-left">
              <span className="inline-block bg-white/20 backdrop-blur-md px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-white mb-1.5 border border-white/20">
                {activeScenario.topic}
              </span>
              <button
                type="button"
                onClick={() => handleApplyScenario(activeScenario)}
                className="block text-left text-sm font-medium hover:underline text-white/95 line-clamp-1 cursor-pointer"
              >
                « {activeScenario.question} »
              </button>
            </div>

            <div className="flex flex-col sm:items-end gap-1 shrink-0">
              <div className="flex items-center gap-2 text-white/85">
                <span className="font-medium drop-shadow">{activeScenario.location}</span>
                <span className="hidden sm:inline bg-black/40 backdrop-blur-md px-3 py-1 rounded-full text-[11px] border border-white/10 font-mono">
                  {activeScenario.lawRef}
                </span>
              </div>
              <span className="text-[11px] text-white/75 drop-shadow">
                {activeScenario.credit}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Contrôles carrousel minimaux (< || >) et pill d'annonce */}
      <div className="flex flex-col sm:flex-row items-center justify-between w-full max-w-3xl mt-5 px-2 gap-4">
        <Link
          href="/escalade"
          className="inline-flex items-center gap-2 min-h-11 px-4 py-1.5 rounded-full bg-card border border-line hover:border-border-focus shadow-sm text-xs text-ink transition-all hover:scale-[1.01] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        >
          <span className="px-1.5 py-0.5 rounded text-[11px] font-semibold bg-[#0F2942] dark:bg-[#0066C5] text-white">
            Nouveau
          </span>
          <span>Signaler une arnaque, diffamation ou usurpation →</span>
        </Link>

        {/* Contrôles carrousel (>= 44x44px) */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrev}
            className="w-11 h-11 rounded-full bg-card border border-line flex items-center justify-center text-ink-muted hover:text-ink hover:border-border-focus transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            title="Exemple précédent"
            aria-label="Exemple précédent"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setIsPlaying(!isPlaying)}
            className="w-11 h-11 rounded-full bg-card border border-line flex items-center justify-center text-ink-muted hover:text-ink hover:border-border-focus transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            title={isPlaying ? "Mettre en pause les exemples" : "Reprendre la rotation"}
            aria-label={isPlaying ? "Mettre en pause" : "Reprendre"}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Play className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="w-11 h-11 rounded-full bg-card border border-line flex items-center justify-center text-ink-muted hover:text-ink hover:border-border-focus transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            title="Exemple suivant"
            aria-label="Exemple suivant"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>

          <span className="text-xs font-mono tabular-nums text-ink-muted ml-1">
            {currentIndex + 1}/5
          </span>
        </div>
      </div>
    </section>
  );
}
