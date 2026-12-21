"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MessageSquare, ShieldCheck, Sun, Moon } from "lucide-react";
import MenuDrawer from "./MenuDrawer";
import LexBeninLogo from "@/components/ui/LexBeninLogo";
import BeninFlag from "@/components/ui/BeninFlag";
import PillButton from "@/components/ui/PillButton";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import { getWhatsAppUrl } from "@/lib/constants";

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user, isAuthenticated } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const whatsappUrl = getWhatsAppUrl("Bonjour LexBénin");
  const displayName = user ? user.full_name || user.username : "";

  const handleToggleTheme = () => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  };

  return (
    <>
      <div className="sticky top-0 z-30 w-full flex flex-col bg-canvas/90 backdrop-blur-md border-b border-black/[0.04] dark:border-white/[0.06]">
        <header className="w-full py-3 px-4 sm:px-6 md:px-12 flex items-center justify-between max-w-6xl mx-auto gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <Link
              href="/"
              aria-label="LexBénin, accueil"
              className="flex items-center gap-2 group shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded-lg"
            >
              <LexBeninLogo size="md" />
              <BeninFlag className="h-3.5 w-5 hidden xs:inline-block sm:inline-block" />
            </Link>
            <span className="text-xs text-ink-muted font-normal hidden lg:inline pl-1 truncate">
              Guide citoyen du Code du numérique
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <Link
              href="/partenaire"
              className="hidden md:inline-flex items-center gap-1.5 font-medium rounded-full h-11 px-4 text-xs font-sans text-ink-muted hover:text-ink border border-line hover:border-border-focus transition-all"
            >
              <span>Espace Partenaire</span>
            </Link>

            {isAuthenticated && user ? (
              <Link
                href="/partenaire"
                title={displayName}
                className="hidden lg:inline-flex items-center gap-1.5 font-sans font-medium rounded-full h-11 px-3.5 text-xs bg-accent/10 text-accent-link border border-accent-link/25 transition-all max-w-[180px]"
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{displayName}</span>
              </Link>
            ) : (
              <Link
                href="/login"
                className="hidden lg:inline-flex items-center gap-1.5 font-medium rounded-full h-11 px-4 text-xs font-sans text-accent-link border border-accent-link/25 hover:bg-accent/10 transition-all"
              >
                <span>Connexion</span>
              </Link>
            )}

            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Consulter LexBénin sur WhatsApp"
                className="hidden sm:inline-flex items-center gap-1.5 font-medium rounded-full h-11 px-4 text-xs font-sans bg-status-success-bg hover:opacity-90 text-status-success border border-status-success-border transition-all"
              >
                <MessageSquare className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            )}

            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={resolvedTheme === "dark" ? "Activer le thème clair" : "Activer le thème sombre"}
              title={resolvedTheme === "dark" ? "Passer en mode clair" : "Passer en mode sombre"}
              className="min-w-11 min-h-11 rounded-full border border-line bg-card text-ink-muted hover:text-ink hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              {resolvedTheme === "dark" ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <PillButton
              type="button"
              variant="primary"
              size="md"
              onClick={() => setIsMenuOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={isMenuOpen}
              className="h-11 px-5 text-sm"
            >
              Menu
            </PillButton>
          </div>
        </header>
      </div>

      <MenuDrawer isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />
    </>
  );
}
