"use client";

import React, { useEffect, useRef, useId } from "react";
import { AlertTriangle, ShieldAlert } from "lucide-react";
import PillButton from "./PillButton";
import { dispatchFloatingOpen } from "./CivicSelect";

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  isSubmitting?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

/**
 * ConfirmDialog : modale de confirmation bloquante basée sur <dialog> natif Top Layer (MC-17).
 * - Ferme tout menu flottant ouvert avant affichage (MC-14).
 * - Place autofocus sur le bouton sûr « Annuler ».
 * - Gère Esc et clic hors boîte (pointerdown/pointerup pour Safari).
 */
export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirmer",
  cancelLabel = "Annuler",
  danger = false,
  isSubmitting = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      dispatchFloatingOpen(titleId);
      if (!dialog.hasAttribute("open")) {
        dialog.showModal();
      }
    } else if (dialog.hasAttribute("open")) {
      dialog.close();
    }
  }, [open, titleId]);

  const isOutside = (e: React.PointerEvent<HTMLDialogElement>, dialog: HTMLDialogElement) => {
    const rect = dialog.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descId}
      onCancel={(e) => {
        e.preventDefault();
        if (!isSubmitting) onCancel();
      }}
      onPointerDown={(e) => {
        if (dialogRef.current) {
          pressedOutsideRef.current = isOutside(e, dialogRef.current);
        }
      }}
      onPointerUp={(e) => {
        if (
          !isSubmitting &&
          pressedOutsideRef.current &&
          dialogRef.current &&
          isOutside(e, dialogRef.current)
        ) {
          onCancel();
        }
        pressedOutsideRef.current = false;
      }}
      className="m-auto w-[min(92vw,440px)] rounded-3xl p-6 bg-card text-ink border border-line shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-xs lex-zoom-in"
    >
      <div className="flex items-start gap-3.5">
        <div
          className={
            danger
              ? "w-11 h-11 rounded-2xl bg-red-500/12 text-red-700 dark:text-red-400 flex items-center justify-center shrink-0"
              : "w-11 h-11 rounded-2xl bg-accent/10 text-accent-link flex items-center justify-center shrink-0"
          }
          aria-hidden="true"
        >
          {danger ? <ShieldAlert className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
        </div>

        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="font-editorial text-xl font-semibold text-ink leading-snug">
            {title}
          </h2>
          <p id={descId} className="mt-2 text-sm text-ink-muted leading-relaxed">
            {description}
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
        <PillButton
          type="button"
          variant="secondary"
          size="md"
          autoFocus
          disabled={isSubmitting}
          onClick={onCancel}
        >
          {cancelLabel}
        </PillButton>
        <PillButton
          type="button"
          variant={danger ? "danger" : "primary"}
          size="md"
          loading={isSubmitting}
          loadingLabel="Traitement..."
          onClick={() => void onConfirm()}
        >
          {confirmLabel}
        </PillButton>
      </div>
    </dialog>
  );
}
