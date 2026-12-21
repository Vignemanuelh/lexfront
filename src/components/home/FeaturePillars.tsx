import React from "react";
import Link from "next/link";
import { Lock, Scale, Globe, MessageSquare, ArrowRight, Shield } from "lucide-react";
import { getWhatsAppUrl } from "@/lib/constants";

export default function FeaturePillars() {
  const whatsappUrl = getWhatsAppUrl("Bonjour LexBénin");

  return (
    <section className="w-full max-w-5xl mx-auto px-6 py-12 flex flex-col gap-24 sm:gap-32">
      {/* Bloc 1 : 646 articles condensés en un seul endroit */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-center">
        <div className="relative w-full aspect-square max-w-[380px] mx-auto rounded-3xl overflow-clip bg-card border border-line p-6 shadow-sm flex flex-col justify-between group">
          <div className="grid grid-cols-2 gap-3 h-full">
            <div className="rounded-2xl bg-surface-subtle p-3 border border-line flex flex-col justify-between transform transition-transform group-hover:-translate-y-1">
              <span className="text-[11px] font-mono text-ink-muted uppercase">
                Livre V · Art. 560
              </span>
              <p className="text-[11px] font-mono leading-snug line-clamp-3 text-ink">
                Cybersécurité &amp; Infractions numériques au Bénin...
              </p>
              <span className="text-[11px] text-status-success font-semibold">En vigueur</span>
            </div>
            <div className="rounded-2xl bg-[#0F2942] dark:bg-[#0B0D12] text-white border border-white/10 p-3 flex flex-col justify-between transform transition-transform group-hover:translate-y-1">
              <span className="text-[11px] font-mono text-white/75 uppercase">
                Livre VI · Art. 384
              </span>
              <p className="text-[11px] font-mono leading-snug line-clamp-3 text-white/95">
                Protection des données personnelles (APDP)...
              </p>
              <span className="text-[11px] text-white/70 font-mono">Modifié 2020</span>
            </div>
            <div className="rounded-2xl bg-surface-subtle p-3 border border-line flex flex-col justify-between transform transition-transform group-hover:translate-y-1">
              <span className="text-[11px] font-mono text-ink-muted uppercase">
                Livre III · Art. 122
              </span>
              <p className="text-[11px] font-mono leading-snug line-clamp-3 text-ink">
                Commerce électronique &amp; contrats dématérialisés...
              </p>
              <span className="text-[11px] text-accent-link dark:text-amber-400 font-semibold">
                Validité légale
              </span>
            </div>
            <div className="rounded-2xl bg-card border border-dashed border-black/20 dark:border-white/20 p-3 flex flex-col items-center justify-center text-center">
              <span className="font-editorial text-3xl font-semibold tabular-nums text-ink">
                646
              </span>
              <span className="text-[11px] text-ink-muted leading-tight mt-1">
                Articles complets indexés
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-start text-left max-w-md">
          <h2 className="font-editorial text-3xl sm:text-4xl text-ink tracking-tight font-semibold mb-3">
            646 articles condensés en un seul endroit.
          </h2>
          <p className="text-ink-muted text-sm sm:text-base leading-relaxed mb-6 font-normal">
            Plus besoin de chercher dans des centaines de pages du Journal Officiel. LexBénin
            centralise et indexe tout le droit du numérique pour chaque citoyen.
          </p>
          <Link
            href="/a-propos"
            className="text-xs sm:text-sm font-semibold text-ink hover:text-accent-link underline underline-offset-4 inline-flex items-center gap-1 min-h-11 transition-colors"
          >
            <span>Comment ça marche</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Bloc 2 : Confidentialité totale */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-center">
        <div className="relative w-full aspect-square max-w-[380px] mx-auto rounded-3xl overflow-clip bg-[#0F2942] dark:bg-[#0B0D12] border border-white/10 p-8 shadow-md flex items-center justify-center order-first md:order-last">
          <div className="w-24 h-24 rounded-full bg-white/10 border border-white/20 backdrop-blur-md flex items-center justify-center shadow-inner relative z-10">
            <Lock className="w-10 h-10 text-white" aria-hidden="true" />
          </div>
        </div>

        <div className="flex flex-col items-start text-left max-w-md">
          <h2 className="font-editorial text-3xl sm:text-4xl text-ink tracking-tight font-semibold mb-3">
            LexBénin protège votre vie privée.
          </h2>
          <p className="text-ink-muted text-sm sm:text-base leading-relaxed mb-6 font-normal">
            Vos questions et fichiers ne sont ni enregistrés ni revendus. Vos échanges s&apos;effacent
            dès votre départ, en stricte conformité avec les directives de l&apos;APDP.
          </p>
          <Link
            href="/a-propos#confidentialite"
            className="text-xs sm:text-sm font-semibold text-ink hover:text-accent-link underline underline-offset-4 inline-flex items-center gap-1 min-h-11 transition-colors"
          >
            <span>En savoir plus sur la confidentialité</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Bloc 3 : Sceau officiel & sources officielles */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-center">
        <div className="relative w-full aspect-square max-w-[380px] mx-auto rounded-3xl overflow-clip bg-card border border-line p-6 shadow-sm flex items-center justify-center">
          <div className="relative w-72 h-72 flex items-center justify-center">
            <div className="w-36 h-36 rounded-full border-2 border-dashed border-black/20 dark:border-white/20 flex flex-col items-center justify-center p-3 text-center bg-surface-subtle shadow-sm z-10">
              <Scale className="w-6 h-6 text-accent-link dark:text-amber-400 mb-1" aria-hidden="true" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-ink leading-tight">
                Bénin
              </span>
              <span className="text-[11px] text-ink-muted leading-tight">Journal Officiel</span>
            </div>

            <div className="absolute -top-1 w-20 h-20 rounded-full border border-line bg-card-elevated shadow-xs flex flex-col items-center justify-center p-1 text-center">
              <span className="text-[11px] font-bold text-ink">APDP</span>
              <span className="text-[11px] text-ink-muted">Données</span>
            </div>
            <div className="absolute -left-2 w-20 h-20 rounded-full border border-line bg-card-elevated shadow-xs flex flex-col items-center justify-center p-1 text-center">
              <span className="text-[11px] font-bold text-status-success">Barreau</span>
              <span className="text-[11px] text-ink-muted">Avocats</span>
            </div>
            <div className="absolute -right-2 w-20 h-20 rounded-full border border-line bg-card-elevated shadow-xs flex flex-col items-center justify-center p-1 text-center">
              <span className="text-[11px] font-bold text-red-700 dark:text-red-400">OCRC</span>
              <span className="text-[11px] text-ink-muted">Police</span>
            </div>
            <div className="absolute -bottom-1 w-20 h-20 rounded-full border border-line bg-card-elevated shadow-xs flex flex-col items-center justify-center p-1 text-center">
              <span className="text-[11px] font-bold text-ink">MNTD</span>
              <span className="text-[11px] text-ink-muted">Ministère</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-start text-left max-w-md">
          <h2 className="font-editorial text-3xl sm:text-4xl text-ink tracking-tight font-semibold mb-3">
            Réponses claires. Sources officielles.
          </h2>
          <p className="text-ink-muted text-sm sm:text-base leading-relaxed mb-6 font-normal">
            Chaque explication est sourcée exclusivement sur les articles en vigueur de la Loi n°
            2017-20 modifiée du Code du numérique béninois.
          </p>
          <Link
            href="/faq"
            className="text-xs sm:text-sm font-semibold text-ink hover:text-accent-link underline underline-offset-4 inline-flex items-center gap-1 min-h-11 transition-colors"
          >
            <span>Consulter les textes officiels &amp; FAQ</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Bloc 4 : Aucune application à installer */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-center">
        <div className="relative w-full aspect-square max-w-[380px] mx-auto rounded-3xl overflow-clip bg-card border border-line p-8 shadow-sm flex items-center justify-center order-first md:order-last">
          <div className="flex items-center gap-4 bg-surface-subtle p-5 rounded-2xl border border-line">
            <div className="w-14 h-14 rounded-2xl bg-card border border-line flex items-center justify-center shadow-xs">
              <Globe className="w-7 h-7 text-accent-link" aria-hidden="true" />
            </div>
            <div className="w-14 h-14 rounded-2xl bg-card border border-line flex items-center justify-center shadow-xs">
              <Shield className="w-7 h-7 text-status-success" aria-hidden="true" />
            </div>
            <div className="w-14 h-14 rounded-2xl bg-emerald-700 text-white flex items-center justify-center shadow-xs">
              <MessageSquare className="w-7 h-7" aria-hidden="true" />
            </div>
          </div>
        </div>

        <div className="flex flex-col items-start text-left max-w-md">
          <h2 className="font-editorial text-3xl sm:text-4xl text-ink tracking-tight font-semibold mb-3">
            Aucune application à installer.
          </h2>
          <p className="text-ink-muted text-sm sm:text-base leading-relaxed mb-6 font-normal">
            Ouvrez simplement LexBénin dans votre navigateur web sur smartphone, tablette ou
            ordinateur, ou échangez directement sur WhatsApp au quotidien.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/chat"
              className="text-xs sm:text-sm font-semibold text-ink hover:text-accent-link underline underline-offset-4 inline-flex items-center gap-1 min-h-11 transition-colors"
            >
              <span>Poser une question en ligne</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs sm:text-sm font-semibold text-status-success hover:underline inline-flex items-center gap-1 min-h-11 transition-colors"
              >
                <span>Ouvrir sur WhatsApp</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
