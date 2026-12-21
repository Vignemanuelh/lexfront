import React from "react";
import { Compass } from "lucide-react";
import { CivicCard, PageContainer, PageHeader, PillButton } from "@/components/ui";

export default function NotFound() {
  return (
    <PageContainer maxWidth="max-w-3xl" className="pb-24 sm:pb-28">
      <PageHeader
        title="Page non trouvée"
        subtitle="La page ou la ressource juridique que vous recherchez n'existe pas ou a été déplacée."
        badge="Erreur 404"
      />
      <CivicCard elevated className="w-full max-w-lg flex flex-col items-center text-center gap-5">
        <div className="w-12 h-12 rounded-2xl bg-accent/10 text-accent-link flex items-center justify-center">
          <Compass className="w-6 h-6" aria-hidden="true" />
        </div>
        <p className="text-sm text-ink-muted leading-relaxed">
          Vérifiez l&apos;adresse saisie ou utilisez les raccourcis ci-dessous pour consulter le
          Code du numérique du Bénin.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <PillButton href="/" variant="primary">
            Retour à l&apos;accueil
          </PillButton>
          <PillButton href="/chat" variant="secondary">
            Consulter l&apos;assistant
          </PillButton>
        </div>
      </CivicCard>
    </PageContainer>
  );
}
