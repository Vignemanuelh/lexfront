"use client";

import React from "react";
import { Lock, HelpCircle } from "lucide-react";
import Link from "next/link";
import MultimodalPromptBar from "./MultimodalPromptBar";

export interface ChatInputBarProps {
  onSend: (message: string, file?: File | Blob) => void;
  isLoading?: boolean;
}

/**
 * ChatInputBar : barre de saisie inférieure du chat utilisant MultimodalPromptBar.
 * Présente les micro-liens APDP vérifiés et une zone de saisie avec prévisualisation d'image.
 */
export default function ChatInputBar({ onSend, isLoading = false }: ChatInputBarProps) {
  return (
    <div
      data-testid="chat-input-bar-dock"
      className="sticky bottom-0 z-30 w-full flex flex-col items-center shrink-0 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-6 bg-canvas/95 backdrop-blur-md border-t border-line"
    >
      {/* 1. Micro-mentions déontologiques avec liens fonctionnels vers /a-propos et /faq */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] sm:text-xs text-ink-muted mb-3 select-none">
        <Link
          href="/a-propos#confidentialite"
          className="inline-flex items-center gap-1 hover:text-ink transition-colors"
        >
          <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>Vie privée protégée (APDP)</span>
        </Link>
        <span aria-hidden="true">·</span>
        <Link
          href="/faq"
          className="inline-flex items-center gap-1 hover:text-ink transition-colors"
        >
          <HelpCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>Comment ça fonctionne</span>
        </Link>
      </div>

      {/* 2. Dock pilule flottant unifié */}
      <MultimodalPromptBar
        inputId="chat-text-input"
        inputName="chat_query"
        fileInputId="chat-file-input"
        fileInputName="chat_media"
        placeholder="Posez votre question sur le Code du numérique..."
        inputAriaLabel="Posez votre question sur le Code du numérique"
        attachLabel="Joindre une capture d'écran"
        micLabel="Enregistrer une note vocale"
        submitLabel="Envoyer"
        immediateMediaSubmit={false}
        disableSubmitWhenEmpty={true}
        alertPosition="top"
        isLoading={isLoading}
        onSubmitText={(text) => onSend(text)}
        onSubmitMedia={(file, prompt) => onSend(prompt, file)}
        className="max-w-2xl"
        formClassName="bg-card/95 shadow-[0_12px_35px_rgba(0,0,0,0.12)] dark:shadow-[0_12px_35px_rgba(0,0,0,0.7)] border-line focus-within:border-border-focus"
      />
    </div>
  );
}
