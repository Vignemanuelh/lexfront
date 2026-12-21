"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { X, Laptop, Sun, Moon, LogOut, MessageSquare } from "lucide-react";
import BeninFlag from "@/components/ui/BeninFlag";
import { useTheme } from "@/lib/theme";
import { useAuth } from "@/lib/auth";
import { getWhatsAppUrl } from "@/lib/constants";
import { dispatchFloatingOpen } from "@/components/ui/CivicSelect";

interface MenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function MenuDrawer({ isOpen, onClose }: MenuDrawerProps) {
  const { theme, setTheme } = useTheme();
  const { user, isAuthenticated, logout } = useAuth();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);
  const whatsappUrl = getWhatsAppUrl("Bonjour LexBénin");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      dispatchFloatingOpen("menu-drawer");
      if (!dialog.hasAttribute("open")) {
        dialog.showModal();
      }
    } else if (dialog.hasAttribute("open")) {
      dialog.close();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isOutside = (e: React.PointerEvent<HTMLDialogElement>, dialog: HTMLDialogElement) => {
    const panel = dialog.firstElementChild;
    if (!panel) return false;
    const rect = panel.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label="Menu principal"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onPointerDown={(e) => {
        if (dialogRef.current) {
          pressedOutsideRef.current = isOutside(e, dialogRef.current);
        }
      }}
      onPointerUp={(e) => {
        if (pressedOutsideRef.current && dialogRef.current && isOutside(e, dialogRef.current)) {
          onClose();
        }
        pressedOutsideRef.current = false;
      }}
      className="fixed inset-0 m-0 ml-auto p-3 sm:p-6 bg-transparent max-w-none max-h-none w-full h-dvh flex justify-end items-center sm:items-stretch backdrop:bg-black/45 dark:backdrop:bg-black/65 backdrop:backdrop-blur-md"
    >
      <div className="relative w-full max-w-[340px] sm:max-w-[360px] bg-white dark:bg-[#0B0D12] text-ink rounded-[32px] sm:rounded-[38px] border border-line shadow-2xl p-5 sm:p-6 flex flex-col gap-4 my-auto max-h-[min(94dvh,760px)] overflow-hidden lex-drawer-in select-none">
        {/* 1. En-tête : sélecteur de thème (cibles 44px) et fermeture */}
        <div className="flex items-center justify-between gap-2 w-full shrink-0">
          <div className="inline-flex items-center gap-0.5 bg-surface-subtle rounded-full p-1 border border-line text-ink-muted">
            <button
              type="button"
              onClick={() => setTheme("system")}
              className={`min-w-11 min-h-11 sm:min-w-9 sm:min-h-9 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                theme === "system"
                  ? "bg-white dark:bg-[#0F1217] text-ink shadow-xs"
                  : "hover:text-ink"
              }`}
              title="Thème automatique (système)"
              aria-label="Thème système"
              aria-pressed={theme === "system"}
            >
              <Laptop className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setTheme("light")}
              className={`min-w-11 min-h-11 sm:min-w-9 sm:min-h-9 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                theme === "light"
                  ? "bg-white dark:bg-[#0F1217] text-ink shadow-xs"
                  : "hover:text-ink"
              }`}
              title="Thème clair"
              aria-label="Thème clair"
              aria-pressed={theme === "light"}
            >
              <Sun className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setTheme("dark")}
              className={`min-w-11 min-h-11 sm:min-w-9 sm:min-h-9 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                theme === "dark"
                  ? "bg-accent text-white shadow-xs"
                  : "hover:text-ink"
              }`}
              title="Thème sombre"
              aria-label="Thème sombre"
              aria-pressed={theme === "dark"}
            >
              <Moon className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="w-px h-4 bg-black/15 dark:bg-white/20 mx-1" aria-hidden="true" />
            <span className="text-[11px] font-semibold text-ink pr-2">FR</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            autoFocus
            className="min-w-11 min-h-11 rounded-full bg-black/5 hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/20 active:scale-95 text-ink flex items-center justify-center transition-all cursor-pointer border border-line"
            aria-label="Fermer le menu"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* 2. Liens de navigation (scrollable si écran court < 620px) */}
        <nav
          className="flex-1 min-h-0 overflow-y-auto flex flex-col items-center justify-center gap-2.5 sm:gap-3 py-2"
          aria-label="Navigation du menu"
        >
          <Link
            href="/"
            onClick={onClose}
            className="font-sans text-lg sm:text-xl font-medium text-ink hover:opacity-80 transition-opacity py-1"
          >
            Accueil
          </Link>
          <Link
            href="/chat"
            onClick={onClose}
            className="font-sans text-lg sm:text-xl font-medium text-ink/90 hover:text-ink transition-colors text-center py-1"
          >
            Consulter l&apos;assistant
          </Link>
          <Link
            href="/faq"
            onClick={onClose}
            className="font-sans text-lg sm:text-xl font-medium text-ink/90 hover:text-ink transition-colors text-center py-1"
          >
            Foire aux questions (FAQ)
          </Link>
          <Link
            href="/a-propos"
            onClick={onClose}
            className="font-sans text-lg sm:text-xl font-medium text-ink/90 hover:text-ink transition-colors text-center py-1"
          >
            À propos &amp; Déontologie
          </Link>
          <Link
            href="/a-propos#confidentialite"
            onClick={onClose}
            className="font-sans text-lg sm:text-xl font-medium text-ink/90 hover:text-ink transition-colors text-center py-1"
          >
            Protection de la vie privée (APDP)
          </Link>
          <Link
            href="/escalade"
            onClick={onClose}
            className="font-sans text-lg sm:text-xl font-medium text-ink/90 hover:text-ink transition-colors text-center py-1"
          >
            Parler à un juriste
          </Link>
          <Link
            href="/partenaire"
            onClick={onClose}
            className="font-sans text-lg sm:text-xl font-medium text-accent-link hover:opacity-80 transition-opacity text-center py-1"
          >
            Espace Partenaire &amp; Audit
          </Link>

          {isAuthenticated && user ? (
            <div className="mt-1 flex flex-col items-center gap-2 pt-2 border-t border-line w-full max-w-[260px]">
              <span className="text-xs font-medium text-ink-muted truncate max-w-full">
                Connecté : <strong className="text-ink">{user.full_name || user.username}</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  void logout();
                }}
                className="min-h-11 inline-flex items-center gap-2 px-4 rounded-full text-xs font-semibold border border-line text-red-700 dark:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Se déconnecter</span>
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              onClick={onClose}
              className="font-sans text-sm sm:text-base font-medium text-ink-muted hover:text-accent-link transition-colors text-center py-1"
            >
              Connexion Partenaire / Admin
            </Link>
          )}

          {whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
              className="mt-2 min-h-11 inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-sans font-semibold bg-status-success-bg text-status-success border border-status-success-border hover:opacity-90 shadow-xs transition-transform active:scale-95"
            >
              <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Ouvrir sur WhatsApp</span>
            </a>
          ) : (
            <Link
              href="/chat"
              onClick={onClose}
              className="mt-2 min-h-11 inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-sans font-semibold bg-status-success-bg text-status-success border border-status-success-border hover:opacity-90 shadow-xs transition-transform active:scale-95"
            >
              <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Ouvrir sur WhatsApp</span>
            </Link>
          )}
        </nav>

        {/* 3. Carte inférieure de réassurance */}
        <div className="shrink-0 rounded-2xl bg-black/[0.04] dark:bg-white/[0.05] border border-line p-3 text-center flex flex-col items-center gap-1.5 w-full max-w-[260px] mx-auto">
          <BeninFlag className="h-3 w-4.5" />
          <div className="text-[11px] text-ink-muted leading-tight">
            <span className="font-semibold text-ink block text-xs">LexBénin</span>
            Guide citoyen indépendant
            <br />
            Code du numérique du Bénin
          </div>
        </div>
      </div>
    </dialog>
  );
}
