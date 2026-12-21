"use client";

import React from "react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="fr">
      <body className="min-h-dvh flex items-center justify-center bg-canvas text-ink px-4 py-12 font-sans antialiased">
        <main className="w-full max-w-md rounded-3xl bg-card border border-line p-8 text-center shadow-sm space-y-4">
          <p className="text-xs font-mono uppercase tracking-wider text-ink-muted">
            LexBénin · Erreur critique
          </p>
          <h1 className="text-2xl font-bold text-ink">
            Impossible de charger l&apos;application
          </h1>
          <p className="text-sm text-ink-muted leading-relaxed">
            Un incident technique temporaire empêche l&apos;affichage de cette page. Veuillez
            recharger l&apos;application.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => reset()}
              className="min-h-11 px-6 rounded-full bg-[#0F2942] dark:bg-[#0066C5] text-white text-sm font-medium cursor-pointer"
            >
              Réessayer
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              className="min-h-11 px-6 rounded-full border border-line text-sm font-medium inline-flex items-center justify-center text-ink"
            >
              Accueil
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
