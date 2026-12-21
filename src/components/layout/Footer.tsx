"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import BeninFlag from "@/components/ui/BeninFlag";

export default function Footer() {
  const pathname = usePathname();

  // Sur la page de chat, le footer est masqué pour laisser place au flux de messages et au dock
  if (pathname?.startsWith("/chat")) {
    return null;
  }

  return (
    <footer className="w-full border-t border-line/70 pt-16 pb-24 sm:pb-28 px-6 flex flex-col items-center">
      <div className="w-full max-w-4xl mx-auto flex flex-col items-center text-center">
        {/* Navigation éditoriale monumentale */}
        <nav className="flex flex-col items-center gap-3 sm:gap-4 mb-16" aria-label="Navigation secondaire">
          <Link
            href="/chat"
            className="font-editorial font-medium text-3xl sm:text-4xl md:text-5xl text-ink hover:text-ink-muted transition-colors"
          >
            Consulter l&apos;assistant
          </Link>
          <Link
            href="/faq"
            className="font-editorial font-medium text-3xl sm:text-4xl md:text-5xl text-ink hover:text-ink-muted transition-colors"
          >
            Foire aux questions (FAQ)
          </Link>
          <Link
            href="/a-propos"
            className="font-editorial font-medium text-3xl sm:text-4xl md:text-5xl text-ink hover:text-ink-muted transition-colors"
          >
            À propos &amp; Déontologie
          </Link>
          <Link
            href="/a-propos#confidentialite"
            className="font-editorial font-medium text-3xl sm:text-4xl md:text-5xl text-ink hover:text-ink-muted transition-colors"
          >
            Confidentialité (APDP)
          </Link>
          <Link
            href="/escalade"
            className="font-editorial font-medium text-3xl sm:text-4xl md:text-5xl text-ink hover:text-ink-muted transition-colors"
          >
            Parler à un juriste
          </Link>
          <Link
            href="/partenaire"
            className="font-editorial font-medium text-3xl sm:text-4xl md:text-5xl text-ink hover:text-ink-muted transition-colors"
          >
            Espace Partenaire
          </Link>
        </nav>

        {/* Immense lettrage mot-symbole décoratif "LexBénin" */}
        <div className="w-full text-center my-6 select-none">
          <p
            aria-hidden="true"
            className="font-editorial text-5xl sm:text-8xl md:text-[140px] lg:text-[170px] leading-none text-ink tracking-[-0.04em] font-bold"
          >
            LexBénin
          </p>
        </div>

        {/* Mentions républicaines tripartites encadrées */}
        <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-6 items-center pt-8 pb-10 border-t border-b border-line text-xs text-ink-muted">
          <div className="flex items-center justify-center md:justify-start gap-2.5">
            <BeninFlag className="h-4 w-6" />
            <span className="text-left font-normal">
              Service d&apos;intérêt général pour les citoyens béninois
            </span>
          </div>
          <div className="text-center font-normal">
            En partenariat avec le Barreau du Bénin &amp; l&apos;Université d&apos;Abomey-Calavi
          </div>
          <div className="text-center md:text-right font-mono text-[11px] text-ink-muted">
            Conforme Loi N° 2017-20 modifiée
          </div>
        </div>

        {/* Liens légaux (ancres réelles vers /a-propos) */}
        <div className="pt-6 pb-1 flex flex-wrap items-center justify-center gap-6 text-xs text-ink-muted">
          <Link href="/a-propos#mentions" className="hover:underline hover:text-ink transition-colors">
            Mentions légales
          </Link>
          <Link href="/a-propos#confidentialite" className="hover:underline hover:text-ink transition-colors">
            Protection des données
          </Link>
          <Link href="/a-propos#deontologie" className="hover:underline hover:text-ink transition-colors">
            Conditions d&apos;utilisation
          </Link>
          <span>Français (Bénin)</span>
        </div>
      </div>
    </footer>
  );
}
