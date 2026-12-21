import React from "react";
import BeninFlag from "@/components/ui/BeninFlag";

export interface ChatEmptyStateProps {
  onSelectPrompt: (prompt: string) => void;
}

const STARTER_PROMPTS = [
  "Est-ce légal d'enregistrer une conversation téléphonique au Bénin ?",
  "Puis-je diffuser la photo d'un ami sans son accord préalable ?",
  "Quels sont mes droits de suppression de mes données selon l'APDP ?",
  "L'utilisation d'outils de chiffrement est-elle libre en droit béninois ?",
];

/**
 * ChatEmptyState : écran d'accueil de la conversation portant le titre h1 sémantique.
 */
export default function ChatEmptyState({ onSelectPrompt }: ChatEmptyStateProps) {
  return (
    <div
      data-testid="chat-empty-state"
      className="w-full max-w-2xl my-auto py-4 flex flex-col items-center text-center lex-fade-in"
    >
      <div className="flex items-center gap-2 mb-4">
        <BeninFlag className="h-4 w-6 shadow-xs" />
        <span className="font-mono text-xs uppercase tracking-wider text-ink-muted">
          République du Bénin • Loi N° 2017-20
        </span>
      </div>

      <h1 className="font-editorial text-4xl sm:text-5xl font-semibold text-ink tracking-[-0.03em] mb-3">
        Bonjour. Je suis LexBénin.
      </h1>

      <p className="font-sans text-base sm:text-lg text-ink-muted max-w-lg mb-6 text-balance">
        Comment puis-je vous éclairer sur le Code du numérique ou la conformité de vos démarches ?
      </p>

      <div className="w-full flex flex-col sm:flex-row flex-wrap items-center justify-center gap-2.5">
        {STARTER_PROMPTS.map((prompt, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => onSelectPrompt(prompt)}
            className="text-left text-xs sm:text-sm font-sans min-h-11 px-4 py-2 rounded-full bg-card hover:bg-black/5 dark:hover:bg-white/10 text-ink border border-line shadow-xs transition-all hover:scale-[1.01] active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            « {prompt} »
          </button>
        ))}
      </div>
    </div>
  );
}
