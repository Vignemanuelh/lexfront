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
    <footer className="w-full border-t border-[#E5E7EB]/60 dark:border-white/10 pt-16 pb-24 sm:pb-28 px-6 flex flex-col items-center">
      <div className="w-full max-w-4xl mx-auto flex flex-col items-center text-center">
        {/* Navigation éditoriale monumentale */}
        <nav className="flex flex-col items-center gap-3 sm:gap-4 mb-16" aria-label="Navigation secondaire">
          <Link
            href="/chat"
            className="font-editorial font-medium text-3xl sm:text-4xl md:text-5xl text-[#0A0D14] dark:text-white hover:text-[#525866] dark:hover:text-white/70 transition-colors"
          >
            Consulter l&apos;assistant
          </Link>
          <Link
            href="/faq"
            className="font-editorial font-medium text-3xl sm:text-4xl md:text-5xl text-[#0A0D14] dark:text-white hover:text-[#525866] dark:hover:text-white/70 transition-colors"
          >
            Foire aux questions (FAQ)
          </Link>
          <Link
            href="/a-propos"
            className="font-editorial font-medium text-3xl sm:text-4xl md:text-5xl text-[#0A0D14] dark:text-white hover:text-[#525866] dark:hover:text-white/70 transition-colors"
          >
            À propos &amp; Déontologie
          </Link>
          <Link
            href="/a-propos#confidentialite"
            className="font-editorial font-medium text-3xl sm:text-4xl md:text-5xl text-[#0A0D14] dark:text-white hover:text-[#525866] dark:hover:text-white/70 transition-colors"
          >
            Confidentialité (APDP)
          </Link>
          <Link
            href="/escalade"
            className="font-editorial font-medium text-3xl sm:text-4xl md:text-5xl text-[#0A0D14] dark:text-white hover:text-[#525866] dark:hover:text-white/70 transition-colors"
          >
            Parler à un juriste
          </Link>
          <Link
            href="/partenaire"
            className="font-editorial font-medium text-3xl sm:text-4xl md:text-5xl text-[#0A0D14] dark:text-white hover:text-[#525866] dark:hover:text-white/70 transition-colors"
          >
            Espace Partenaire
          </Link>
        </nav>

        {/* Immense lettrage mot-symbole "LexBénin" */}
        <div className="w-full text-center my-6 select-none">
          <h2 className="font-editorial text-5xl sm:text-8xl md:text-[140px] lg:text-[170px] leading-none text-[#0A0D14] dark:text-white tracking-[-0.04em] font-bold">
            LexBénin
          </h2>
        </div>

        {/* Mentions républicaines tripartites encadrées */}
        <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-6 items-center pt-8 pb-10 border-t border-b border-[#E5E7EB]/70 dark:border-white/10 text-xs text-[#525866] dark:text-white/60">
          <div className="flex items-center justify-center md:justify-start gap-2.5">
            <BeninFlag className="h-4 w-6" />
            <span className="text-left font-normal">Service d&apos;intérêt général pour les citoyens béninois</span>
          </div>
          <div className="text-center font-normal">
            En partenariat avec le Barreau du Bénin & l&apos;Université d&apos;Abomey-Calavi
          </div>
          <div className="text-center md:text-right font-mono text-[11px] text-[#525866] dark:text-white/60">
            Conforme Loi N° 2017-20 modifiée
          </div>
        </div>

        {/* Liens légaux */}
        <div className="pt-6 pb-1 flex flex-wrap items-center justify-center gap-6 text-xs text-[#525866] dark:text-white/60">
          <Link href="#mentions" className="hover:underline hover:text-[#0A0D14] dark:hover:text-white transition-colors">Mentions légales</Link>
          <Link href="#donnees" className="hover:underline hover:text-[#0A0D14] dark:hover:text-white transition-colors">Protection des données</Link>
          <Link href="#cgu" className="hover:underline hover:text-[#0A0D14] dark:hover:text-white transition-colors">Conditions d&apos;utilisation</Link>
          <span className="text-[#525866] dark:text-white/60">Français (Bénin)</span>
        </div>
      </div>
    </footer>
  );
}
