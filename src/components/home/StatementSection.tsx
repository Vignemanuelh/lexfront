"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, ShieldCheck, Scale, Siren, Check } from "lucide-react";
import BeninFlag from "@/components/ui/BeninFlag";

const AGENCY_SEALS = [
  { id: "barreau", name: "Barreau du Bénin", label: "Barreau" },
  { id: "apdp", name: "APDP Données Personnelles", label: "APDP" },
  { id: "ocrc", name: "OCRC Cybercriminalité", label: "OCRC" },
] as const;

export default function StatementSection() {
  const [sealIndex, setSealIndex] = useState(0);
  const [isPrivacyClicked, setIsPrivacyClicked] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const cycleSeal = () => {
    setSealIndex((prev) => (prev + 1) % AGENCY_SEALS.length);
  };

  const handlePrivacyClick = () => {
    setIsPrivacyClicked(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setIsPrivacyClicked(false), 2000);
  };

  const currentSeal = AGENCY_SEALS[sealIndex];

  const renderSealIcon = () => {
    if (currentSeal.id === "apdp") {
      return <ShieldCheck className="w-4 h-4 text-accent-link shrink-0" aria-hidden="true" />;
    }
    if (currentSeal.id === "ocrc") {
      return <Siren className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" aria-hidden="true" />;
    }
    return <Scale className="w-4 h-4 text-accent-link dark:text-amber-400 shrink-0" aria-hidden="true" />;
  };

  return (
    <section className="w-full max-w-4xl mx-auto px-6 py-20 text-center">
      <p className="font-editorial font-medium text-3xl sm:text-5xl md:text-[54px] leading-[1.22] tracking-[-0.025em] text-ink text-balance">
        LexBénin{" "}
        <button
          type="button"
          onClick={() => {
            const el = document.getElementById("recherche");
            if (el) el.scrollIntoView({ behavior: "smooth" });
          }}
          title="Poser une question"
          aria-label="Aller à la barre de recherche"
          className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#0F2942] hover:bg-[#001428] dark:bg-[#0066C5] dark:hover:bg-[#1A75D0] text-white align-middle mx-1 -mt-1 shadow-sm transition-transform hover:scale-110 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        >
          <ArrowRight className="w-5 h-5" aria-hidden="true" />
        </button>{" "}
        utilise l&apos;IA pour apporter des réponses simples issues uniquement des{" "}
        <button
          type="button"
          onClick={cycleSeal}
          title="Cliquez pour changer d'organisme officiel"
          className="inline-flex items-center gap-1.5 align-middle mx-1 min-h-11 px-3.5 py-1 rounded-full bg-card border border-line hover:border-border-focus text-sm sm:text-base font-sans font-medium text-ink shadow-xs transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        >
          <BeninFlag className="h-3.5 w-5" />
          {renderSealIcon()}
          <span className="font-semibold text-ink">{currentSeal.label}</span>
        </button>{" "}
        de la République du Bénin. C&apos;est gratuit, sans publicité, et{" "}
        <button
          type="button"
          onClick={handlePrivacyClick}
          title="En savoir plus sur la protection de la vie privée"
          className={`inline-flex items-center gap-1.5 align-middle mx-1 min-h-11 px-3.5 py-1 rounded-full border text-sm sm:text-base font-sans font-medium transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
            isPrivacyClicked
              ? "bg-emerald-100 dark:bg-emerald-900/60 border-emerald-400 dark:border-emerald-600 text-emerald-900 dark:text-emerald-100"
              : "bg-status-success-bg border-emerald-300 dark:border-emerald-700/50 text-status-success hover:bg-emerald-100/70 dark:hover:bg-emerald-900/40"
          }`}
        >
          {isPrivacyClicked ? (
            <>
              <Check className="w-4 h-4 text-status-success lex-zoom-in" aria-hidden="true" />
              <span>Conforme APDP vérifié</span>
            </>
          ) : (
            <>
              <ShieldCheck className="w-4 h-4 text-status-success" aria-hidden="true" />
              <span>Vie privée protégée</span>
            </>
          )}
        </button>
        .
      </p>
    </section>
  );
}
