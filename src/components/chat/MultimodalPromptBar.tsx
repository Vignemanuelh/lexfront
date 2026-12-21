"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Search,
  Paperclip,
  Mic,
  ArrowRight,
  Square,
  X,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { useAudioRecorder } from "@/lib/useAudioRecorder";
import { isSupportedImageFile, MAX_RAW_UPLOAD_BYTES } from "@/lib/mediaUtils";
import { cn } from "@/lib/cn";

export interface MultimodalPromptBarProps {
  formId?: string;
  inputId: string;
  inputName: string;
  fileInputId: string;
  fileInputName: string;
  placeholder: string;
  inputAriaLabel?: string;
  attachLabel?: string;
  micLabel?: string;
  submitLabel?: string;
  showSearchIcon?: boolean;
  immediateMediaSubmit?: boolean;
  disableSubmitWhenEmpty?: boolean;
  onSubmitText: (text: string) => void;
  onSubmitMedia?: (file: File | Blob, prompt: string) => void;
  externalError?: string | null;
  onClearExternalError?: () => void;
  isLoading?: boolean;
  alertPosition?: "top" | "bottom";
  className?: string;
  formClassName?: string;
  onFocusChange?: (focused: boolean) => void;
}

/**
 * MultimodalPromptBar : barre de saisie pilule unifiée (texte, capture d'écran, note vocale)
 * partagée par HeroSection, StickyBottomSearch et ChatInputBar.
 * - Cibles tactiles >= 44x44px (min-w-11 min-h-11)
 * - Garde isComposing sur Enter (claviers mobiles / IME)
 * - Chronomètre vocal sans dérive avec chiffres tabulaires
 * - Palette strictement alignée sur DESIGN.md (zéro hex dérivé)
 */
export default function MultimodalPromptBar({
  formId,
  inputId,
  inputName,
  fileInputId,
  fileInputName,
  placeholder,
  inputAriaLabel = "Posez votre question sur le Code du numérique",
  attachLabel = "Joindre une capture",
  micLabel = "Note vocale",
  submitLabel = "Poser la question",
  showSearchIcon = false,
  immediateMediaSubmit = true,
  disableSubmitWhenEmpty = false,
  onSubmitText,
  onSubmitMedia,
  externalError = null,
  onClearExternalError,
  isLoading = false,
  alertPosition = "bottom",
  className,
  formClassName,
  onFocusChange,
}: MultimodalPromptBarProps) {
  const [query, setQuery] = useState("");
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [localMediaError, setLocalMediaError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const clearSelectedImage = useCallback(() => {
    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
    }
    setSelectedImage(null);
    setImagePreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, [imagePreviewUrl]);

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) {
        URL.revokeObjectURL(imagePreviewUrl);
      }
    };
  }, [imagePreviewUrl]);

  const handleAudioReady = useCallback(
    (audioBlob: Blob) => {
      const promptText = query.trim();
      if (!immediateMediaSubmit) {
        setQuery("");
        clearSelectedImage();
      }
      onSubmitMedia?.(audioBlob, promptText);
    },
    [immediateMediaSubmit, query, clearSelectedImage, onSubmitMedia]
  );

  const {
    isRecording,
    isRequestingMic,
    recordingSeconds,
    audioError,
    clearAudioError,
    startRecording,
    stopRecording,
    cancelRecording,
    formatTimer,
  } = useAudioRecorder({ onAudioReady: handleAudioReady });

  const activeError = externalError || localMediaError || audioError;

  const clearErrors = useCallback(() => {
    clearAudioError();
    setLocalMediaError(null);
    onClearExternalError?.();
  }, [clearAudioError, onClearExternalError]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    clearErrors();

    if (immediateMediaSubmit) {
      if (onSubmitMedia) {
        onSubmitMedia(file, query.trim());
        e.target.value = "";
        return;
      }
      const promptFromImage = `Capture d'écran analysée : ${file.name}. Est-ce conforme au Code du numérique ?`;
      setQuery(promptFromImage);
      onSubmitText(promptFromImage);
      e.target.value = "";
      return;
    }

    if (!isSupportedImageFile(file)) {
      setLocalMediaError(
        "Format non supporté. Veuillez joindre une capture d'écran (PNG, JPEG ou WebP)."
      );
      e.target.value = "";
      return;
    }

    if (file.size > MAX_RAW_UPLOAD_BYTES) {
      setLocalMediaError("Le fichier dépasse la taille maximale autorisée (20 Mo).");
      e.target.value = "";
      return;
    }

    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
    }
    setSelectedImage(file);
    setImagePreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    if (isRecording) {
      stopRecording();
      return;
    }

    const trimmed = query.trim();
    if (!trimmed && !selectedImage) return;

    clearErrors();

    if (selectedImage && onSubmitMedia) {
      const imageToSend = selectedImage;
      setQuery("");
      clearSelectedImage();
      onSubmitMedia(imageToSend, trimmed);
      return;
    }

    if (!immediateMediaSubmit) {
      setQuery("");
    }
    onSubmitText(trimmed);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && e.nativeEvent.isComposing) {
      e.preventDefault();
    }
  };

  const alertNode = activeError ? (
    <div
      role="alert"
      className={cn(
        "w-full max-w-xl flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-red-50/95 dark:bg-red-950/85 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300 shadow-md backdrop-blur-md text-left",
        alertPosition === "top" ? "mb-2" : "mt-2"
      )}
    >
      <div className="flex items-center gap-2 min-w-0">
        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{activeError}</span>
      </div>
      <button
        type="button"
        onClick={clearErrors}
        aria-label="Fermer l'alerte"
        className="min-w-8 min-h-8 rounded-full flex items-center justify-center hover:bg-red-100 dark:hover:bg-red-900/40 shrink-0 cursor-pointer"
      >
        <X className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  ) : null;

  const previewNode =
    !immediateMediaSubmit && selectedImage && imagePreviewUrl ? (
      <div className="mb-2 flex items-center gap-2.5 px-3 py-1.5 bg-card border border-line rounded-xl shadow-xs w-fit max-w-full lex-slide-up">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imagePreviewUrl}
          alt="Prévisualisation de la capture"
          className="w-9 h-9 rounded-lg object-cover border border-line"
        />
        <div className="flex flex-col min-w-0 pr-1">
          <span className="text-xs font-medium text-ink truncate max-w-[180px] sm:max-w-[260px]">
            {selectedImage.name}
          </span>
          <span className="text-[11px] font-mono tabular-nums text-ink-muted">
            {(selectedImage.size / 1024).toFixed(0)} Ko • Prête pour analyse
          </span>
        </div>
        <button
          type="button"
          onClick={clearSelectedImage}
          title="Supprimer la capture"
          aria-label="Supprimer la capture"
          className="min-w-9 min-h-9 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 text-ink-muted hover:text-ink transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    ) : null;

  return (
    <div
      className={cn("w-full flex flex-col items-center", className)}
      onFocusCapture={() => onFocusChange?.(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          onFocusChange?.(false);
        }
      }}
    >
      {alertPosition === "top" && alertNode}
      {previewNode}

      <form
        id={formId}
        onSubmit={handleSubmit}
        className={cn(
          "w-full relative flex items-center bg-card/95 backdrop-blur-md rounded-full px-3.5 sm:px-5 py-1.5 sm:py-2 border border-black/10 dark:border-white/20 transition-all focus-within:border-border-focus",
          formClassName
        )}
      >
        {isRecording ? (
          <div className="w-full min-h-11 flex items-center justify-between gap-2 py-0.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="relative flex h-3 w-3 shrink-0" aria-hidden="true">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-600 opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-700" />
              </span>
              <span className="text-xs sm:text-sm font-medium text-ink tabular-nums truncate">
                Enregistrement vocal : {formatTimer(recordingSeconds)}
              </span>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={cancelRecording}
                className="min-h-11 px-3 text-xs font-medium text-ink-muted hover:text-ink rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={stopRecording}
                className="inline-flex items-center gap-1.5 min-h-11 px-3.5 bg-red-700 hover:bg-red-800 text-white text-xs font-semibold rounded-full shadow-xs transition-colors cursor-pointer active:scale-95"
              >
                <Square className="w-3 h-3 fill-current shrink-0" aria-hidden="true" />
                <span>Envoyer l&apos;audio</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {showSearchIcon && (
              <Search
                className="w-5 h-5 text-ink-muted mr-2.5 hidden sm:inline shrink-0"
                aria-hidden="true"
              />
            )}

            <input
              id={inputId}
              name={inputName}
              type="text"
              value={query}
              onKeyDown={handleKeyDown}
              onChange={(e) => {
                setQuery(e.target.value);
                if (activeError) clearErrors();
              }}
              aria-label={inputAriaLabel}
              placeholder={
                selectedImage
                  ? "Ajoutez une question sur cette capture (optionnel)..."
                  : placeholder
              }
              className="w-full min-h-11 bg-transparent text-base sm:text-sm text-ink placeholder:text-ink-subtle focus:outline-none border-none p-0 pr-2"
            />

            <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
              <input
                id={fileInputId}
                name={fileInputName}
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                aria-label="Sélectionner une capture d'écran"
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title={attachLabel}
                aria-label={attachLabel}
                className={cn(
                  "min-w-11 min-h-11 flex items-center justify-center rounded-full transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
                  selectedImage
                    ? "text-accent-link bg-accent/10"
                    : "text-ink-muted hover:text-ink hover:bg-black/5 dark:hover:bg-white/10"
                )}
              >
                <Paperclip className="w-5 h-5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={startRecording}
                disabled={isRequestingMic}
                title={
                  isRequestingMic
                    ? "Autorisez l'accès au microphone dans votre navigateur..."
                    : micLabel
                }
                aria-label={micLabel}
                className={cn(
                  "min-w-11 min-h-11 flex items-center justify-center rounded-full transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
                  isRequestingMic
                    ? "text-accent-link bg-accent/10 animate-pulse"
                    : "text-ink-muted hover:text-ink hover:bg-black/5 dark:hover:bg-white/10"
                )}
              >
                <Mic className="w-5 h-5" aria-hidden="true" />
              </button>

              <button
                type="submit"
                disabled={
                  isLoading || (disableSubmitWhenEmpty && !query.trim() && !selectedImage)
                }
                title={submitLabel}
                aria-label={submitLabel}
                className="min-w-11 min-h-11 w-11 h-11 rounded-full bg-[#0F2942] hover:bg-[#001428] dark:bg-[#0066C5] dark:hover:bg-[#1A75D0] text-white flex items-center justify-center transition-all hover:scale-105 active:scale-95 shadow-sm ml-1 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-border-focus"
              >
                {isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                ) : (
                  <ArrowRight className="w-5 h-5" aria-hidden="true" />
                )}
              </button>
            </div>
          </>
        )}
      </form>

      {alertPosition === "bottom" && alertNode}
    </div>
  );
}
