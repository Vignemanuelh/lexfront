import React from "react";
import {
  ShieldCheck,
  Scale,
  Lock,
  BookOpen,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Users,
  FileText,
  Wallet,
} from "lucide-react";
import {
  BeninFlag,
  CivicCard,
  PageContainer,
  PageHeader,
  PillButton,
  StatCard,
} from "@/components/ui";

export const metadata = {
  title: "À propos & Déontologie | LexBénin",
  description:
    "Mission citoyenne, cadre déontologique républicain et garanties de fiabilité juridique de LexBénin sur le Code du numérique du Bénin.",
};

export default function AProposPage() {
  return (
    <PageContainer maxWidth="max-w-4xl" className="pb-24 sm:pb-28">
      <PageHeader
        title="Comprendre la loi numérique avant d'agir, simplement et gratuitement."
        subtitle="Mission d'intérêt public civique pour éclairer chaque publication, story ou partage en amont, avec une information juridique rigoureuse, accessible et sans jargon."
        badge="Cadre républicain & Déontologie"
      />

      {/* 1. Métriques clés d'impact */}
      <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-4 mb-16">
        <StatCard
          label="Gratuité intégrale"
          value="0 F CFA"
          tone="accent"
          icon={<Wallet className="w-5 h-5" />}
          subtitle="Accès universel garanti à tout citoyen béninois sans aucun frais."
        />
        <StatCard
          label="Corpus légal vérifié"
          value="100%"
          tone="success"
          icon={<BookOpen className="w-5 h-5" />}
          subtitle="Réponses adossées au mot près sur la Loi N° 2017-20 modifiée par la Loi N° 2020-35."
        />
        <StatCard
          label="Stockage souverain"
          value="0 Donnée"
          tone="warning"
          icon={<Lock className="w-5 h-5" />}
          subtitle="Conformité intégrale APDP Bénin, sans traçage ni revente des identités citoyennes."
        />
      </div>

      {/* 2. Pourquoi LexBénin ? */}
      <CivicCard className="w-full mb-16 flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center text-accent-link shrink-0">
            <Scale className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-editorial text-2xl sm:text-3xl text-ink font-semibold">
              L&apos;urgence de la vulgarisation
            </h2>
            <p className="text-xs font-mono text-ink-muted">
              Loi N° 2017-20 • Code du numérique du Bénin
            </p>
          </div>
        </div>

        <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
          Avec l&apos;expansion des réseaux sociaux, des milliers de citoyens, d&apos;étudiants, de
          créateurs de contenu et d&apos;entrepreneurs béninois s&apos;exposent quotidiennement à
          des infractions pénales involontaires (diffamation en ligne, diffusion non consentie de
          photos privées, propos injurieux ou escroqueries Mobile Money) par simple méconnaissance
          des textes officiels.
        </p>

        <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
          LexBénin a été pensé comme un bouclier civique préventif : traduire la rigueur du Journal
          Officiel en conseils clairs, précis et opérationnels avant qu&apos;une infraction ne soit
          commise.
        </p>
      </CivicCard>

      {/* 3. Les 3 Piliers Architecturaux */}
      <div className="w-full mb-16">
        <div className="text-center mb-8">
          <span className="text-xs font-mono text-ink-muted uppercase tracking-wider">
            Architecture de précision
          </span>
          <h2 className="font-editorial text-3xl sm:text-4xl text-ink font-semibold mt-1">
            Un moteur de recherche souverain conçu pour éliminer l&apos;approximation juridique.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <CivicCard elevated className="flex flex-col justify-between">
            <div>
              <div className="w-8 h-8 rounded-full bg-[#0F2942] dark:bg-[#0066C5] text-white flex items-center justify-center mb-4 text-xs font-mono font-bold">
                01
              </div>
              <h3 className="font-sans font-semibold text-base text-ink mb-2 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-accent-link shrink-0" aria-hidden="true" />
                Source unique de vérité
              </h3>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                Le système n&apos;invente rien et n&apos;utilise pas de connaissances générales
                approximatives. Il s&apos;appuie exclusivement sur les 646 articles officiels du
                Code du numérique béninois.
              </p>
            </div>
            <div className="mt-6 pt-3 border-t border-line text-[11px] font-mono text-ink-subtle">
              Recueil officiel certifié
            </div>
          </CivicCard>

          <CivicCard elevated className="flex flex-col justify-between">
            <div>
              <div className="w-8 h-8 rounded-full bg-[#0F2942] dark:bg-[#0066C5] text-white flex items-center justify-center mb-4 text-xs font-mono font-bold">
                02
              </div>
              <h3 className="font-sans font-semibold text-base text-ink mb-2 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-status-success shrink-0" aria-hidden="true" />
                Zéro invention d&apos;article
              </h3>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                Chaque réponse subit un contrôle automatique strict : tout article cité doit
                obligatoirement figurer parmi les extraits officiels consultés, sans quoi la
                réponse est bloquée.
              </p>
            </div>
            <div className="mt-6 pt-3 border-t border-line text-[11px] font-mono text-ink-subtle">
              Contrôle automatique des citations
            </div>
          </CivicCard>

          <CivicCard elevated className="flex flex-col justify-between">
            <div>
              <div className="w-8 h-8 rounded-full bg-[#0F2942] dark:bg-[#0066C5] text-white flex items-center justify-center mb-4 text-xs font-mono font-bold">
                03
              </div>
              <h3 className="font-sans font-semibold text-base text-ink mb-2 flex items-center gap-2">
                <Users className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" aria-hidden="true" />
                Orientation humaine garantie
              </h3>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                Face à une situation ambiguë, un litige engagé ou une zone grise du droit, LexBénin
                refuse de spéculer et oriente le citoyen vers le Barreau du Bénin ou les cliniques
                juridiques universitaires.
              </p>
            </div>
            <div className="mt-6 pt-3 border-t border-line text-[11px] font-mono text-ink-subtle">
              Escalade vers avocat agréé
            </div>
          </CivicCard>
        </div>
      </div>

      {/* 4. Charte Déontologique */}
      <div id="deontologie" className="w-full mb-16 scroll-mt-24">
        <div className="text-center mb-8">
          <span className="text-xs font-mono text-ink-muted uppercase tracking-wider">
            Responsabilité &amp; Limites
          </span>
          <h2 className="font-editorial text-3xl sm:text-4xl text-ink font-semibold mt-1">
            Charte déontologique citoyenne
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <CivicCard className="border-l-4 border-l-emerald-600 dark:border-l-emerald-500">
            <div className="flex items-center gap-2 mb-4 text-status-success font-semibold text-base">
              <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Ce que LexBénin garantit</span>
            </div>
            <ul className="flex flex-col gap-3 text-xs sm:text-sm text-ink-muted">
              <li className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400 mt-2 shrink-0" />
                <span>
                  <strong className="text-ink">Vulgarisation en langage clair :</strong> explication
                  intelligible des notions juridiques pour tout citoyen.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400 mt-2 shrink-0" />
                <span>
                  <strong className="text-ink">Analyse préventive :</strong> qualification du statut
                  légal (autorisé, interdit, à risque, zone grise) avant publication.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400 mt-2 shrink-0" />
                <span>
                  <strong className="text-ink">Citation stricte :</strong> référence vérifiée de
                  l&apos;article du Code du numérique applicable.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400 mt-2 shrink-0" />
                <span>
                  <strong className="text-ink">Éphémérité des données :</strong> suppression
                  immédiate des notes vocales et captures après analyse.
                </span>
              </li>
            </ul>
          </CivicCard>

          <CivicCard className="border-l-4 border-l-red-600 dark:border-l-red-500">
            <div className="flex items-center gap-2 mb-4 text-red-700 dark:text-red-400 font-semibold text-base">
              <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Ce que LexBénin ne fait pas</span>
            </div>
            <ul className="flex flex-col gap-3 text-xs sm:text-sm text-ink-muted">
              <li className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-red-600 dark:bg-red-400 mt-2 shrink-0" />
                <span>
                  <strong className="text-ink">Pas de conseil d&apos;avocat :</strong> l&apos;outil
                  informe mais ne remplace pas une consultation formelle au Barreau.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-red-600 dark:bg-red-400 mt-2 shrink-0" />
                <span>
                  <strong className="text-ink">Aucune représentation judiciaire :</strong>{" "}
                  l&apos;outil ne rédige pas de conclusions ni d&apos;actes de procédure.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-red-600 dark:bg-red-400 mt-2 shrink-0" />
                <span>
                  <strong className="text-ink">Zéro spéculation sur les litiges :</strong> en cas de
                  doute, obligation d&apos;escalade vers un praticien du droit.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-red-600 dark:bg-red-400 mt-2 shrink-0" />
                <span>
                  <strong className="text-ink">Pas de traçage commercial :</strong> zéro revente
                  d&apos;historique de requêtes à des tiers.
                </span>
              </li>
            </ul>
          </CivicCard>
        </div>
      </div>

      {/* 5. Section Confidentialité & APDP Bénin (variant="inverted" lisible clair & sombre) */}
      <div id="confidentialite" className="w-full mb-16 scroll-mt-24">
        <CivicCard
          variant="inverted"
          className="flex flex-col md:flex-row items-center gap-8"
        >
          <div className="w-16 h-16 rounded-full bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
            <Lock className="w-8 h-8 text-white" aria-hidden="true" />
          </div>
          <div className="flex flex-col items-center md:items-start text-center md:text-left gap-2">
            <div className="flex items-center gap-2">
              <BeninFlag className="h-3.5 w-5" />
              <span className="text-xs font-mono text-emerald-300 uppercase tracking-wide">
                Conformité APDP Bénin
              </span>
            </div>
            <h3 className="font-editorial text-2xl sm:text-3xl font-semibold text-white">
              Protection absolue de votre vie privée numérique
            </h3>
            <p className="text-xs sm:text-sm text-white/80 leading-relaxed max-w-xl">
              Aucun numéro de téléphone n&apos;est conservé en clair : chaque identifiant usager est
              transformé en empreinte cryptographique anonyme. Les notes vocales et captures
              d&apos;écran transmises pour analyse sont supprimées immédiatement après traitement,
              conformément aux exigences de l&apos;Autorité de Protection des Données Personnelles
              du Bénin.
            </p>
          </div>
        </CivicCard>
      </div>

      {/* 6. Mentions légales */}
      <div id="mentions" className="w-full mb-16 scroll-mt-24">
        <CivicCard className="flex flex-col gap-3">
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-accent-link shrink-0" aria-hidden="true" />
            <h2 className="font-editorial text-2xl text-ink font-semibold">Mentions légales</h2>
          </div>
          <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
            LexBénin est un service civique de vulgarisation juridique dédié au Code du numérique de
            la République du Bénin (Loi N° 2017-20 du 20 avril 2018 modifiée par la Loi N° 2020-35).
            Les informations publiées sont fournies à titre purement informatif et préventif et ne
            constituent ni un avis juridique opposable, ni un acte de conseil réservé aux avocats
            inscrits au Barreau du Bénin.
          </p>
        </CivicCard>
      </div>

      {/* 7. Appel à l'action civique */}
      <div className="w-full flex flex-col items-center text-center gap-6 py-6 border-t border-line">
        <p className="font-editorial text-2xl sm:text-3xl text-ink max-w-lg">
          Une question sur une publication, un contrat ou un partage en ligne ?
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <PillButton href="/chat" variant="primary">
            <span>Consulter l&apos;assistant</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </PillButton>
          <PillButton href="/faq" variant="secondary">
            Consulter la FAQ
          </PillButton>
        </div>
      </div>
    </PageContainer>
  );
}
