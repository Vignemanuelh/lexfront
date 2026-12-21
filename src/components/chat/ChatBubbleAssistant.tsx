"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ThumbsUp,
  ThumbsDown,
  Copy,
  Check,
  Volume2,
  VolumeX,
  ArrowRight,
  Scale,
  RotateCcw,
  AlertCircle,
} from "lucide-react";
import Link from "next/link";
import { LegalQuestionResponse } from "@/lib/types";
import { submitFeedback } from "@/lib/api";
import { formatBeninTime } from "@/lib/formatters";
import VerdictBadge from "@/components/ui/VerdictBadge";
import LawArticleBox from "@/components/ui/LawArticleBox";
import PillButton from "@/components/ui/PillButton";

export interface ChatBubbleAssistantProps {
  content: string;
  userQuestion?: string;
  legalResponse?: LegalQuestionResponse;
  createdAt?: string;
  isError?: boolean;
  onRetry?: () => void;
  onSelectSuggestion?: (question: string) => void;
}

/**
 * ChatBubbleAssistant : réponse textuelle épurée conforme à DESIGN.md
 * avec les enrichissements juridiques LexBénin et nettoyage propre au démontage.
 */
export default function ChatBubbleAssistant({
  content,
  userQuestion,
  legalResponse,
  createdAt,
  isError = false,
  onRetry,
  onSelectSuggestion,
}: ChatBubbleAssistantProps) {
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<"up" | "down" | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const formattedTime = createdAt ? formatBeninTime(createdAt) : "";

  if (isError) {
    return (
      <div
        data-testid="chat-bubble-assistant"
        role="alert"
        className="w-full max-w-2xl mb-6 p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-red-800 dark:text-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 lex-slide-up"
      >
        <div className="flex items-start gap-2.5 text-sm leading-relaxed">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span className="whitespace-pre-line">{content}</span>
        </div>
        {onRetry && (
          <PillButton
            type="button"
            variant="secondary"
            size="sm"
            onClick={onRetry}
            className="shrink-0 self-start sm:self-center"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Réessayer</span>
          </PillButton>
        )}
      </div>
    );
  }

  const isLegalAnalysis = Boolean(
    legalResponse &&
      (legalResponse.response_kind ?? "legal_analysis") === "legal_analysis" &&
      legalResponse.statut_legal
  );

  const handleFeedback = async (type: "up" | "down") => {
    if (feedback === type) {
      setFeedback(null);
      setFeedbackMessage(null);
      return;
    }
    setFeedback(type);
    setFeedbackMessage(type === "up" ? "Merci pour votre évaluation !" : "Signalement pris en compte.");
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = setTimeout(() => setFeedbackMessage(null), 3000);

    if (legalResponse?.interaction_id) {
      try {
        await submitFeedback({
          interaction_id: legalResponse.interaction_id,
          feedback_token: legalResponse.interaction_token || undefined,
          rating: type === "up" ? 1 : -1,
        });
      } catch {
        // Ignorer silencieusement
      }
    }
  };

  const handleCopy = async () => {
    try {
      const textToCopy =
        isLegalAnalysis && legalResponse
          ? `${legalResponse.explication_vulgarisee}\n\nArticles cités : ${legalResponse.articles_cites.join(", ")}\n\nConseil pratique : ${legalResponse.conseil_pratique}`
          : legalResponse?.explication_vulgarisee || content;
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const toggleSpeech = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    if (isPlayingAudio) {
      window.speechSynthesis.cancel();
      setIsPlayingAudio(false);
    } else {
      window.speechSynthesis.cancel();
      const textToRead = legalResponse?.explication_vulgarisee || content;
      const utterance = new SpeechSynthesisUtterance(textToRead);
      utterance.lang = "fr-FR";
      utterance.rate = 1.0;
      utterance.onend = () => setIsPlayingAudio(false);
      utterance.onerror = () => setIsPlayingAudio(false);
      window.speechSynthesis.speak(utterance);
      setIsPlayingAudio(true);
    }
  };

  const cleanedExtracted =
    legalResponse?.extracted_content &&
    legalResponse.extracted_content.trim().length > 5 &&
    !/^\d{2}:\d{2}$/.test(legalResponse.extracted_content.trim())
      ? legalResponse.extracted_content.trim()
      : "";

  const escalationQuery = (
    userQuestion?.trim() ||
    cleanedExtracted ||
    "Demande d'assistance juridique depuis le chat LexBénin"
  ).slice(0, 140);

  const normalizeRef = (val: string) => val.toLowerCase().replace(/[^a-z0-9]/g, "");
  const findSourceForArticle = (articleRef: string, sources = legalResponse?.sources) => {
    if (!sources || sources.length === 0) return undefined;
    const target = normalizeRef(articleRef);
    return sources.find((src) => {
      const candidate = normalizeRef(src.article_number);
      return candidate.includes(target) || target.includes(candidate);
    });
  };

  const citedArticles = legalResponse?.articles_cites || [];
  const primaryArticle = citedArticles[0];
  const primaryMatchedSource = primaryArticle
    ? findSourceForArticle(primaryArticle) || legalResponse?.sources?.[0]
    : undefined;

  const secondaryExpandableArticles = citedArticles
    .slice(1)
    .map((art) => ({ art, source: findSourceForArticle(art) }))
    .filter(
      (entry): entry is { art: string; source: NonNullable<typeof entry.source> } =>
        Boolean(entry.source?.content)
    );

  const unmatchedExtraArticles = citedArticles
    .slice(1)
    .filter((art) => !findSourceForArticle(art)?.content);

  return (
    <div
      data-testid="chat-bubble-assistant"
      className="w-full flex flex-col items-start mb-8 lex-slide-up"
    >
      {/* 1. Badge de qualification juridique uniquement pour une analyse juridique */}
      {isLegalAnalysis && legalResponse?.statut_legal && (
        <div className="mb-3">
          <VerdictBadge status={legalResponse.statut_legal} />
        </div>
      )}

      {/* 2. Texte de vulgarisation ou réponse conversationnelle épurée */}
      <div className="text-ink text-base sm:text-lg leading-relaxed max-w-2xl text-left whitespace-pre-line">
        {content}
      </div>

      {/* 2.bis Suggestions cliquables après un accueil ou message hors-sujet */}
      {!isLegalAnalysis &&
        legalResponse?.suggestions &&
        legalResponse.suggestions.length > 0 && (
          <div
            data-testid="conversational-suggestions"
            className="w-full max-w-2xl mt-4 flex flex-wrap gap-2"
          >
            {legalResponse.suggestions.slice(0, 3).map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => onSelectSuggestion?.(suggestion)}
                className="text-left text-xs sm:text-sm font-sans min-h-11 px-4 py-2 rounded-full bg-card-elevated hover:bg-black/5 dark:hover:bg-white/10 text-ink border border-line shadow-xs transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                « {suggestion} »
              </button>
            ))}
          </div>
        )}

      {/* 3. Encadrés d'articles officiels pliables et dépliables */}
      {isLegalAnalysis && legalResponse && citedArticles.length > 0 && (
        <div className="w-full max-w-2xl mt-4 flex flex-col gap-2">
          <LawArticleBox
            testId="law-article-box"
            collapsible
            defaultExpanded={false}
            articleNumber={citedArticles[0]}
            lawTitle={primaryMatchedSource?.structure_title || undefined}
            articleText={
              primaryMatchedSource?.content ||
              "Dispositions officielles applicables du Code du numérique (Loi N° 2017-20 modifiée)."
            }
          />
          {secondaryExpandableArticles.map(({ art, source }, idx) => (
            <LawArticleBox
              key={art}
              testId={`law-article-box-extra-${idx + 1}`}
              collapsible
              defaultExpanded={false}
              articleNumber={art}
              lawTitle={source.structure_title || undefined}
              articleText={source.content}
            />
          ))}
          {unmatchedExtraArticles.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-xs text-ink-muted">Autres articles cités :</span>
              {unmatchedExtraArticles.map((art) => (
                <span
                  key={art}
                  className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-surface-subtle border border-line text-ink"
                >
                  {art}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3.bis Conseil pratique explicite */}
      {isLegalAnalysis && legalResponse?.conseil_pratique && (
        <div
          data-testid="practical-advice"
          className="w-full max-w-2xl mt-3 px-4 py-3 rounded-2xl bg-surface-subtle border border-line text-xs sm:text-sm text-ink leading-relaxed text-left"
        >
          <span className="font-semibold text-accent-link mr-1.5">Conseil pratique :</span>
          <span>{legalResponse.conseil_pratique}</span>
        </div>
      )}

      {/* 4. Orientation vers juriste si escalade nécessaire */}
      {isLegalAnalysis && legalResponse?.necessite_escalade && (
        <div className="w-full max-w-2xl mt-4 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 text-amber-900 dark:text-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" aria-hidden="true" />
            <span>
              Cette question relève d&apos;une zone d&apos;ambiguïté juridique nécessitant un avis
              d&apos;avocat.
            </span>
          </div>
          <Link
            href={`/escalade?interaction_id=${encodeURIComponent(legalResponse?.interaction_id || "")}${
              legalResponse?.interaction_token
                ? `&token=${encodeURIComponent(legalResponse.interaction_token)}`
                : ""
            }&q=${encodeURIComponent(escalationQuery)}`}
            className="inline-flex items-center gap-1.5 min-h-11 font-semibold text-accent-link dark:text-amber-300 hover:underline shrink-0"
          >
            <span>Parler à un juriste</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      {/* 5. Avertissement légal obligatoire (RG-JUR6) */}
      {isLegalAnalysis && legalResponse?.avertissement_legal && (
        <p
          data-testid="legal-disclaimer"
          className="mt-3 text-xs text-ink-muted max-w-2xl text-left border-l-2 border-line pl-3"
        >
          {legalResponse.avertissement_legal}
        </p>
      )}

      {/* 6. Barre d'actions sous la réponse (cibles >= 44x44px) */}
      <div className="flex flex-wrap items-center gap-2 mt-4 select-none">
        {isLegalAnalysis && (
          <>
            <button
              type="button"
              onClick={() => handleFeedback("up")}
              title="Réponse utile"
              aria-label="Réponse utile"
              aria-pressed={feedback === "up"}
              className={`min-w-11 min-h-11 rounded-full border flex items-center justify-center transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                feedback === "up"
                  ? "bg-[#0F2942] text-white dark:bg-[#0066C5] border-transparent"
                  : "bg-card/80 text-ink-muted border-line hover:bg-black/5 dark:hover:bg-white/10 hover:text-ink"
              }`}
            >
              <ThumbsUp className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => handleFeedback("down")}
              title="Réponse peu claire ou inexacte"
              aria-label="Réponse peu claire"
              aria-pressed={feedback === "down"}
              className={`min-w-11 min-h-11 rounded-full border flex items-center justify-center transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                feedback === "down"
                  ? "bg-red-700 text-white border-transparent"
                  : "bg-card/80 text-ink-muted border-line hover:bg-black/5 dark:hover:bg-white/10 hover:text-ink"
              }`}
            >
              <ThumbsDown className="w-4 h-4" aria-hidden="true" />
            </button>

            {feedbackMessage && (
              <span
                role="status"
                className="text-xs font-sans text-ink-muted lex-fade-in pl-1"
              >
                {feedbackMessage}
              </span>
            )}
          </>
        )}

        <button
          type="button"
          onClick={handleCopy}
          title="Copier la réponse"
          aria-label="Copier la réponse"
          className="min-w-11 min-h-11 rounded-full border flex items-center justify-center bg-card/80 text-ink-muted border-line hover:bg-black/5 dark:hover:bg-white/10 hover:text-ink transition-colors cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        >
          {copied ? (
            <Check className="w-4 h-4 text-status-success" aria-hidden="true" />
          ) : (
            <Copy className="w-4 h-4" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={toggleSpeech}
          title={isPlayingAudio ? "Arrêter la lecture" : "Écouter la réponse"}
          aria-label={isPlayingAudio ? "Arrêter la lecture" : "Écouter la réponse"}
          aria-pressed={isPlayingAudio}
          className={`min-w-11 min-h-11 rounded-full border flex items-center justify-center transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
            isPlayingAudio
              ? "bg-[#0F2942] text-white dark:bg-[#0066C5] border-transparent animate-pulse"
              : "bg-card/80 text-ink-muted border-line hover:bg-black/5 dark:hover:bg-white/10 hover:text-ink"
          }`}
        >
          {isPlayingAudio ? (
            <VolumeX className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Volume2 className="w-4 h-4" aria-hidden="true" />
          )}
        </button>

        {formattedTime && (
          <span className="text-[11px] font-mono tabular-nums text-ink-subtle ml-1">
            {formattedTime}
          </span>
        )}
      </div>
    </div>
  );
}
