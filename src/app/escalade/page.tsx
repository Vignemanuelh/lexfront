"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  Scale,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Phone,
  MessageSquare,
  Mail,
  Loader2,
  Lock,
} from "lucide-react";
import {
  BeninFlag,
  CivicCard,
  CivicInput,
  CivicSelect,
  CivicTextarea,
  LegalDisclaimerBanner,
  PageContainer,
  PageHeader,
  PillButton,
  useToast,
} from "@/components/ui";
import { createEscalation } from "@/lib/api";
import { EscalationResponse } from "@/lib/types";

const ESCALATION_REASON_OPTIONS = [
  { value: "ZONE_GRISE", label: "Cas complexe / Zone grise non tranchée" },
  { value: "HARCELEMENT", label: "Atteinte à l'image & Chantage numérique (Deepfake)" },
  { value: "DIFFAMATION", label: "Diffamation & Rumeur préjudiciable en ligne" },
  { value: "USURPATION", label: "Usurpation d'identité & Faux profil sur réseaux" },
  { value: "ARNAQUE_FINANCIERE", label: "Arnaque Mobile Money / Faux transfert bancaire" },
  { value: "AUTRE", label: "Autre différend ou convocation reçue" },
];

const CHANNELS = [
  { id: "WHATSAPP" as const, label: "WhatsApp", icon: MessageSquare },
  { id: "CALL" as const, label: "Appel", icon: Phone },
  { id: "EMAIL" as const, label: "E-mail", icon: Mail },
];

function EscaladeFormContent() {
  const searchParams = useSearchParams();
  const { notify } = useToast();

  const [interactionId, setInteractionId] = useState<string>("");
  const [interactionToken, setInteractionToken] = useState<string>("");
  const [reason, setReason] = useState<string>("ZONE_GRISE");
  const [questionSummary, setQuestionSummary] = useState<string>("");
  const [citizenContact, setCitizenContact] = useState<string>("");
  const [channelPreference, setChannelPreference] = useState<"WHATSAPP" | "CALL" | "EMAIL">(
    "WHATSAPP"
  );
  const [consentApdp, setConsentApdp] = useState<boolean>(false);

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successResult, setSuccessResult] = useState<EscalationResponse | null>(null);

  useEffect(() => {
    const pInteractionId = searchParams.get("interaction_id");
    const pToken = searchParams.get("token");
    const pQ = searchParams.get("q");

    if (pInteractionId) setInteractionId(pInteractionId);
    if (pToken) setInteractionToken(pToken);
    if (pQ) setQuestionSummary(pQ);
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!citizenContact.trim()) {
      setErrorMessage(
        "Veuillez renseigner un moyen de contact (numéro WhatsApp, téléphone ou e-mail)."
      );
      return;
    }

    if (!questionSummary.trim()) {
      setErrorMessage("Veuillez résumer brièvement la situation juridique rencontrée.");
      return;
    }

    if (!consentApdp) {
      setErrorMessage(
        "Votre accord préalable sur la politique de confidentialité APDP est obligatoire."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await createEscalation({
        interaction_id: interactionId || undefined,
        interaction_token: interactionToken || undefined,
        citizen_contact: citizenContact.trim(),
        question_summary: `[Canal préféré : ${channelPreference}] ${questionSummary.trim()}`,
        reason,
      });
      setSuccessResult(result);
      notify("Votre demande d'assistance a bien été transmise.", "success");
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : "Une erreur est survenue lors de l'enregistrement de votre demande. Veuillez réessayer.";
      setErrorMessage(message);
      notify(message, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (successResult) {
    return (
      <CivicCard className="w-full max-w-2xl text-center flex flex-col items-center gap-6 lex-zoom-in">
        <div className="w-16 h-16 rounded-full bg-status-success-bg border border-emerald-300 dark:border-emerald-700 text-status-success flex items-center justify-center">
          <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
        </div>

        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-status-success-bg text-status-success border border-emerald-200 dark:border-emerald-800/60 mb-2">
            Dossier N° {successResult.reference_number || "#BEN-2026-SAISINE"}
          </span>
          <h2 className="font-editorial text-3xl sm:text-4xl text-ink font-semibold mt-2">
            Votre demande d&apos;assistance a bien été transmise.
          </h2>
          <p className="text-sm sm:text-base text-ink-muted max-w-md mx-auto mt-3 leading-relaxed">
            Un juriste référent conventionné du Barreau du Bénin ou de la Clinique Juridique UAC
            examinera votre dossier en toute confidentialité.
          </p>
        </div>

        <div className="w-full bg-surface-subtle border border-line rounded-2xl p-4 text-xs font-mono text-ink-muted flex flex-col sm:flex-row items-center justify-between gap-3 text-left">
          <div className="flex items-center gap-2">
            <BeninFlag className="h-3.5 w-5" />
            <span>Permanence civique UAC &amp; Barreau</span>
          </div>
          <span>Délai estimé : &lt; 24h ouvrées</span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 mt-2">
          <PillButton href="/" variant="primary">
            Retour à l&apos;accueil
          </PillButton>
          <PillButton href="/chat" variant="secondary">
            Poser une autre question
          </PillButton>
        </div>
      </CivicCard>
    );
  }

  return (
    <CivicCard className="w-full max-w-2xl">
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {interactionId && (
          <div className="flex items-center justify-between p-3 rounded-2xl bg-surface-subtle border border-line text-xs font-mono text-ink-muted">
            <div className="flex items-center gap-2">
              <Scale className="w-4 h-4 text-accent-link dark:text-amber-400 shrink-0" aria-hidden="true" />
              <span>Session de consultation #{interactionId.slice(0, 8)}</span>
            </div>
            <span className="text-status-success font-semibold">Pré-qualifié</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          <CivicSelect
            id="escalation-reason"
            label="Nature de la situation ou litige"
            fieldSize="form"
            value={reason}
            onChange={setReason}
            options={ESCALATION_REASON_OPTIONS}
          />

          <CivicInput
            id="escalation-contact"
            label="Vos coordonnées pour la réponse"
            type="text"
            fieldSize="form"
            value={citizenContact}
            onChange={(e) => setCitizenContact(e.target.value)}
            placeholder="WhatsApp (+229 97 00 00 00) ou e-mail"
          />
        </div>

        <CivicTextarea
          id="escalation-summary"
          label="Précisions sur les faits"
          rows={4}
          value={questionSummary}
          onChange={(e) => setQuestionSummary(e.target.value)}
          placeholder="Précisez les faits : contexte des messages ou publications, diffusion de photos sans accord, menaces formulées..."
        />

        <div className="flex flex-col gap-2">
          <span
            id="escalation-channel-label"
            className="text-xs font-sans font-semibold text-ink leading-tight"
          >
            Canal de contact privilégié
          </span>
          <div
            role="radiogroup"
            aria-labelledby="escalation-channel-label"
            className="grid grid-cols-3 gap-2"
          >
            {CHANNELS.map(({ id, label, icon: Icon }) => {
              const selected = channelPreference === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setChannelPreference(id)}
                  className={`min-h-11 p-2.5 rounded-xl border flex flex-col sm:flex-row items-center justify-center gap-1.5 text-xs font-medium transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                    selected
                      ? "bg-[#0F2942] text-white border-transparent dark:bg-[#0066C5]"
                      : "bg-card-elevated border-line text-ink-muted hover:text-ink hover:bg-black/5 dark:hover:bg-white/5"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <label className="flex items-start gap-3 p-3.5 rounded-xl bg-surface-subtle border border-line cursor-pointer">
          <input
            type="checkbox"
            checked={consentApdp}
            onChange={(e) => setConsentApdp(e.target.checked)}
            className="mt-0.5 w-4 h-4 rounded accent-accent shrink-0"
          />
          <span className="text-xs text-ink-muted leading-relaxed">
            J&apos;autorise la transmission confidentielle de ces éléments à la permanence juridique
            (Clinique Juridique UAC &amp; Barreau du Bénin) dans le cadre strict de
            l&apos;assistance citoyenne. Zéro revente ni exploitation commerciale (Loi N° 2017-20).
          </span>
        </label>

        {errorMessage && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/50 text-red-800 dark:text-red-300 text-xs flex items-center gap-2"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        <PillButton
          variant="primary"
          size="lg"
          type="submit"
          loading={isSubmitting}
          loadingLabel="Transmission de votre saisine..."
          className="w-full justify-center"
        >
          <span>Transmettre ma demande d&apos;assistance</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </PillButton>

        <LegalDisclaimerBanner compact />

        <p className="text-[11px] text-center text-ink-muted flex items-center justify-center gap-1.5">
          <Lock className="w-3.5 h-3.5 text-status-success shrink-0" aria-hidden="true" />
          <span>Transmission chiffrée de bout en bout • Convention N° 2024-08/MJL</span>
        </p>
      </form>
    </CivicCard>
  );
}

export default function EscaladePage() {
  return (
    <PageContainer maxWidth="max-w-4xl" className="pb-24 sm:pb-28">
      <PageHeader
        title="Orientation vers un juriste référent"
        subtitle="Lorsque votre situation relève d'une zone grise, d'une urgence pénale ou d'un litige en cours, nous vous orientons gratuitement vers le Barreau du Bénin et nos cliniques du droit partenaires."
        badge="Accès au droit & Assistance"
      />

      <Suspense
        fallback={
          <div className="w-full flex items-center justify-center min-h-[300px]">
            <Loader2 className="w-8 h-8 animate-spin text-accent-link" aria-hidden="true" />
          </div>
        }
      >
        <EscaladeFormContent />
      </Suspense>
    </PageContainer>
  );
}
