"use client";

import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { CivicCard, PageContainer, PageHeader, PillButton } from "@/components/ui";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <PageContainer maxWidth="max-w-3xl" className="pb-24 sm:pb-28">
      <PageHeader
        badge="Incident technique"
        title="Une erreur inattendue est survenue"
        subtitle="La page n'a pas pu s'afficher correctement. Vous pouvez réessayer ou revenir à l'accueil."
      />
      <CivicCard elevated className="w-full max-w-lg flex flex-col items-center text-center gap-5">
        <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-red-700 dark:text-red-300 flex items-center justify-center">
          <AlertTriangle className="w-6 h-6" aria-hidden="true" />
        </div>
        <p className="text-sm text-ink-muted leading-relaxed">
          Vos échanges récents restent préservés en local lorsque cela est possible. Aucune donnée
          personnelle n&apos;a été transmise par cette erreur.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <PillButton type="button" variant="primary" onClick={() => reset()}>
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Réessayer</span>
          </PillButton>
          <PillButton href="/" variant="secondary">
            Retour à l&apos;accueil
          </PillButton>
        </div>
      </CivicCard>
    </PageContainer>
  );
}
