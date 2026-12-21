"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, ArrowLeft, CheckCircle2, KeyRound, Mail } from "lucide-react";
import {
  confirmPasswordReset,
  requestPasswordReset,
  verifyPasswordResetToken,
} from "@/lib/api";
import { formatBeninDateTime } from "@/lib/formatters";
import type { PasswordResetVerifyData } from "@/lib/types";
import {
  CivicCard,
  CivicInput,
  PageContainer,
  PageHeader,
  PasswordInput,
  PillButton,
  useToast,
} from "@/components/ui";

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const { notify } = useToast();

  const [verifying, setVerifying] = useState(Boolean(token));
  const [verifyInfo, setVerifyInfo] = useState<PasswordResetVerifyData | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);

  // Pré-validation GET du jeton avant d'afficher le formulaire (MC-18)
  useEffect(() => {
    if (!token) {
      setVerifying(false);
      setVerifyInfo(null);
      setVerifyError(null);
      return;
    }

    let active = true;
    const checkToken = async () => {
      setVerifying(true);
      setVerifyError(null);
      try {
        const info = await verifyPasswordResetToken(token);
        if (!active) return;
        setVerifyInfo(info);
      } catch (err) {
        if (!active) return;
        setVerifyError(
          err instanceof Error
            ? err.message
            : "Ce lien de réinitialisation est invalide ou expiré. Veuillez effectuer une nouvelle demande."
        );
      } finally {
        if (active) setVerifying(false);
      }
    };

    void checkToken();
    return () => {
      active = false;
    };
  }, [token]);

  const minLen = verifyInfo?.password_min_length ?? 12;

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const resp = await requestPasswordReset(email.trim());
      setSuccessMsg(resp.message);
      setDevResetUrl(resp.dev_reset_url ?? null);
      notify("Demande de réinitialisation envoyée.", "success");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erreur lors de la demande de réinitialisation."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (newPassword.length < minLen) {
      setErrorMsg(`Le mot de passe doit contenir au moins ${minLen} caractères.`);
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("Les deux mots de passe ne correspondent pas.");
      return;
    }
    setSubmitting(true);
    try {
      const resp = await confirmPasswordReset({
        token,
        email: email.trim(),
        new_password: newPassword,
      });
      setSuccessMsg(resp.message);
      notify("Mot de passe réinitialisé avec succès.", "success");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Lien invalide, expiré ou adresse e-mail incorrecte."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const devResetPath =
    devResetUrl && devResetUrl.includes("/reset-password")
      ? devResetUrl.slice(devResetUrl.indexOf("/reset-password"))
      : devResetUrl;

  return (
    <PageContainer maxWidth="max-w-3xl" className="pb-24 sm:pb-28">
      <PageHeader
        badge="Sécurité des comptes"
        title={token ? "Nouveau mot de passe" : "Mot de passe oublié"}
        subtitle={
          token
            ? "Définissez un nouveau mot de passe personnel. Toutes vos sessions actives seront révoquées."
            : "Saisissez votre e-mail institutionnel pour recevoir un lien de réinitialisation à durée limitée."
        }
      />

      <CivicCard elevated className="w-full max-w-lg p-6 sm:p-8">
        {errorMsg && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {token && verifying ? (
          <div className="py-6 text-center space-y-3" aria-busy="true">
            <div className="h-4 w-56 mx-auto rounded-full bg-black/10 dark:bg-white/10 animate-pulse" />
            <p className="text-sm text-ink-muted">
              Vérification de votre lien de réinitialisation...
            </p>
          </div>
        ) : token && verifyError ? (
          <div className="flex flex-col items-center text-center gap-4 py-4">
            <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-red-700 dark:text-red-400 flex items-center justify-center">
              <AlertCircle className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-editorial text-2xl text-ink mb-1">
                Lien invalide ou expiré
              </h2>
              <p className="text-sm text-ink-muted">{verifyError}</p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <PillButton href="/reset-password" variant="primary" size="md">
                Demander un nouveau lien
              </PillButton>
              <PillButton href="/login" variant="secondary" size="md">
                Retour à la connexion
              </PillButton>
            </div>
          </div>
        ) : successMsg ? (
          <div className="flex flex-col gap-4">
            <div className="p-4 rounded-2xl bg-status-success-bg border border-status-success-border text-xs text-ink flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-status-success shrink-0 mt-0.5" aria-hidden="true" />
              <span>{successMsg}</span>
            </div>

            {devResetPath && (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs">
                <p className="font-mono text-amber-800 dark:text-amber-300 mb-1.5">
                  Lien dev local :
                </p>
                <Link
                  href={devResetPath}
                  className="font-mono underline text-accent-link break-all"
                >
                  {devResetPath}
                </Link>
              </div>
            )}

            <PillButton href="/login" variant="primary" size="md">
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Retour à la connexion</span>
            </PillButton>
          </div>
        ) : token ? (
          <form onSubmit={handleConfirmSubmit} className="flex flex-col gap-4">
            {verifyInfo && (
              <div className="p-3.5 rounded-2xl bg-card-elevated dark:bg-canvas border border-line text-xs font-mono text-ink-muted flex flex-wrap items-center justify-between gap-2">
                <span className="text-status-success font-semibold">Lien vérifié</span>
                <span className="tabular-nums">
                  Expire le {formatBeninDateTime(verifyInfo.expires_at)}
                </span>
              </div>
            )}

            <CivicInput
              id="reset-email"
              name="email"
              type="email"
              label="Adresse e-mail de votre compte"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="juriste@justice.bj"
            />

            <PasswordInput
              id="reset-new-pw"
              name="new_password"
              label={`Nouveau mot de passe (${minLen}+ caractères, majuscule, minuscule, chiffre)`}
              preventAutofill
              required
              minLength={minLen}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />

            <PasswordInput
              id="reset-confirm-pw"
              name="confirm_password"
              label="Confirmer le nouveau mot de passe"
              preventAutofill
              required
              minLength={minLen}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />

            <PillButton
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              loadingLabel="Enregistrement..."
              className="w-full mt-2"
            >
              <KeyRound className="w-4 h-4" aria-hidden="true" />
              <span>Réinitialiser le mot de passe</span>
            </PillButton>
          </form>
        ) : (
          <form onSubmit={handleRequestSubmit} className="flex flex-col gap-4">
            <CivicInput
              id="request-reset-email"
              name="email"
              type="email"
              label="Adresse e-mail associée à votre compte"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="juriste@justice.bj"
            />

            <PillButton
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              loadingLabel="Envoi..."
              disabled={!email.trim()}
              className="w-full mt-2"
            >
              <Mail className="w-4 h-4" aria-hidden="true" />
              <span>Envoyer le lien de réinitialisation</span>
            </PillButton>

            <div className="text-center pt-2">
              <Link
                href="/login"
                className="text-xs font-medium text-ink-muted hover:text-accent-link hover:underline"
              >
                Retour à la connexion
              </Link>
            </div>
          </form>
        )}
      </CivicCard>
    </PageContainer>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <PageContainer maxWidth="max-w-3xl" className="pb-24 sm:pb-28">
          <PageHeader title="Réinitialisation" subtitle="Chargement..." />
        </PageContainer>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
