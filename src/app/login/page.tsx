"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Copy,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import {
  confirm2faEnrollment,
  loginStep,
  resend2faOtp,
  verify2faChallenge,
} from "@/lib/api";
import { ROLE_LABELS, useAuth } from "@/lib/auth";
import { formatCountdown } from "@/lib/formatters";
import type { UserProfile } from "@/lib/types";
import {
  BeninFlag,
  CivicCard,
  CivicInput,
  PageContainer,
  PageHeader,
  PasswordInput,
  PillButton,
  useToast,
} from "@/components/ui";

type LoginStage = "credentials" | "2fa_enroll" | "2fa_challenge" | "backup_codes";

const OTP_RESEND_COOLDOWN_MS = 60_000;

function sanitizeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/partenaire";
  }
  return raw;
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const safeNextPath = useMemo(() => sanitizeNextPath(searchParams.get("next")), [searchParams]);
  const { notify } = useToast();

  const { user, isAuthenticated, isLoading, setAuthenticatedSession, logout } = useAuth();

  const [stage, setStage] = useState<LoginStage>("credentials");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);

  const [otpCode, setOtpCode] = useState("");
  const [pendingUser, setPendingUser] = useState<UserProfile | null>(null);
  const [devOtpCode, setDevOtpCode] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [codesCopied, setCodesCopied] = useState(false);
  const [codesConfirmed, setCodesConfirmed] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Cooldown temps réel sans dérive basé sur expiresAt - Date.now() (MC-19)
  const [resendAvailableAt, setResendAvailableAt] = useState<number>(0);
  const [otpExpiresAt, setOtpExpiresAt] = useState<number>(0);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const resendRemainingSec = resendAvailableAt > nowMs
    ? Math.ceil((resendAvailableAt - nowMs) / 1000)
    : 0;
  const otpRemainingSec = otpExpiresAt > nowMs
    ? Math.ceil((otpExpiresAt - nowMs) / 1000)
    : 0;

  useEffect(() => {
    if (resendAvailableAt <= Date.now() && otpExpiresAt <= Date.now()) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 250);
    return () => window.clearInterval(timer);
  }, [resendAvailableAt, otpExpiresAt]);

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const resp = await loginStep({
        identifier: identifier.trim(),
        password,
        remember_me: rememberMe,
      });

      if (resp.status === "authenticated") {
        setAuthenticatedSession(resp);
        notify("Connexion réussie.", "success");
        router.push(safeNextPath);
        return;
      }

      setPendingUser(resp.user);
      setStatusMessage(resp.message);
      setDevOtpCode(resp.dev_otp_code ?? null);
      setOtpCode("");
      const parsedExp = resp.expires_at ? new Date(resp.expires_at).getTime() : 0;
      setOtpExpiresAt(Number.isFinite(parsedExp) && parsedExp > Date.now() ? parsedExp : 0);
      setNowMs(Date.now());
      setStage(resp.status === "2fa_enroll_required" ? "2fa_enroll" : "2fa_challenge");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Échec de l'authentification.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirm2faEnrollment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode.trim()) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const resp = await confirm2faEnrollment(otpCode.trim());
      setAuthenticatedSession(resp);
      setBackupCodes(resp.backup_codes || []);
      setCodesCopied(false);
      setCodesConfirmed(false);
      setStage("backup_codes");
      notify("Double authentification activée. Sauvegardez vos codes de secours.", "success");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Code OTP invalide ou expiré.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerify2faChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode.trim()) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const resp = await verify2faChallenge(otpCode.trim());
      setAuthenticatedSession(resp);
      notify("Connexion sécurisée confirmée.", "success");
      router.push(safeNextPath);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Code 2FA ou code de secours invalide.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendRemainingSec > 0 || resending) return;
    setResending(true);
    setErrorMsg(null);
    try {
      const resp = await resend2faOtp();
      setStatusMessage(resp.message);
      setDevOtpCode(resp.dev_otp_code ?? null);
      const nextNow = Date.now();
      setNowMs(nextNow);
      setResendAvailableAt(nextNow + OTP_RESEND_COOLDOWN_MS);
      notify("Un nouveau code de vérification a été envoyé par e-mail.", "success");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Impossible de renvoyer le code.");
    } finally {
      setResending(false);
    }
  };

  const handleCopyBackupCodes = async () => {
    try {
      await navigator.clipboard.writeText(backupCodes.join("\n"));
      setCodesCopied(true);
      notify("Les 8 codes de secours ont été copiés.", "success");
    } catch {
      setCodesCopied(false);
      notify("Impossible de copier automatiquement les codes.", "error");
    }
  };

  if (isLoading) {
    return (
      <PageContainer maxWidth="max-w-3xl" className="pb-24 sm:pb-28">
        <PageHeader
          badge="Accès Sécurisé | Espace Institutionnel"
          title="Connexion LexBénin"
          subtitle="Vérification de votre session en cours..."
        />
        <CivicCard elevated className="w-full max-w-lg p-8 text-center">
          <div className="h-4 w-48 mx-auto rounded-full bg-black/10 dark:bg-white/10 animate-pulse mb-3" />
          <p className="text-sm text-ink-muted">Contrôle de session chiffrée en cours...</p>
        </CivicCard>
      </PageContainer>
    );
  }

  if (isAuthenticated && user && stage !== "backup_codes") {
    return (
      <PageContainer maxWidth="max-w-3xl" className="pb-24 sm:pb-28">
        <PageHeader
          badge="Session Active"
          title="Vous êtes connecté"
          subtitle="Votre session sécurisée avec double authentification est active."
        />
        <CivicCard elevated className="w-full max-w-lg p-6 sm:p-8 flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-status-success-bg text-status-success flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-editorial text-2xl text-ink truncate">
                {user.full_name || user.username}
              </h2>
              <p className="text-xs font-mono text-ink-muted truncate">
                {user.email} • {ROLE_LABELS[user.role]}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <PillButton href={safeNextPath} variant="primary" size="md">
              <span>Accéder à l&apos;espace partenaire</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </PillButton>
            <PillButton
              variant="secondary"
              size="md"
              onClick={() => {
                void logout();
              }}
            >
              Se déconnecter
            </PillButton>
          </div>
        </CivicCard>
      </PageContainer>
    );
  }

  return (
    <PageContainer maxWidth="max-w-3xl" className="pb-24 sm:pb-28">
      <PageHeader
        badge="Accès Institutionnel | Double Authentification"
        title="Connexion sécurisée"
        subtitle="Accès réservé aux administrateurs, juristes partenaires et auditeurs habilités."
      />

      <CivicCard elevated className="w-full max-w-lg p-6 sm:p-8">
        <div className="flex items-center justify-between gap-3 pb-5 mb-6 border-b border-line">
          <div className="flex items-center gap-2.5">
            <BeninFlag />
            <span className="text-xs font-mono uppercase tracking-wider text-ink-muted">
              Portail Partenaires &amp; Admin
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-mono text-accent-link shrink-0">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            2FA obligatoire
          </span>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {stage === "credentials" && (
          <form onSubmit={handleCredentialsSubmit} className="flex flex-col gap-4">
            <CivicInput
              id="login-identifier"
              name="identifier"
              type="text"
              label="E-mail professionnel ou nom d'utilisateur"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="next"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="ex: juriste.cotonou@justice.bj"
            />

            <PasswordInput
              id="login-password"
              name="password"
              label="Mot de passe"
              autoComplete="current-password"
              enterKeyHint="done"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              labelRightSlot={
                <Link
                  href="/reset-password"
                  className="text-xs font-medium text-accent-link hover:underline"
                >
                  Mot de passe oublié ?
                </Link>
              }
            />

            <label className="flex items-center gap-2.5 text-xs text-ink-muted cursor-pointer select-none pt-1 min-h-11">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-black/20 dark:border-white/25 accent-accent"
              />
              <span>Maintenir ma session ouverte (appareil de confiance)</span>
            </label>

            <PillButton
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              loadingLabel="Vérification..."
              disabled={!identifier.trim() || !password}
              className="w-full mt-1"
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>Continuer</span>
            </PillButton>
          </form>
        )}

        {(stage === "2fa_enroll" || stage === "2fa_challenge") && (
          <form
            onSubmit={
              stage === "2fa_enroll" ? handleConfirm2faEnrollment : handleVerify2faChallenge
            }
            className="flex flex-col gap-4"
          >
            <div className="p-4 rounded-2xl bg-card-elevated dark:bg-canvas border border-line">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-ink mb-1">
                <span className="inline-flex items-center gap-2">
                  <Mail className="w-4 h-4 text-accent-link shrink-0" aria-hidden="true" />
                  <span>
                    {stage === "2fa_enroll"
                      ? "Première connexion : enrôlement 2FA requis"
                      : "Vérification en deux étapes"}
                  </span>
                </span>
                {otpRemainingSec > 0 && (
                  <span className="font-mono text-[11px] tabular-nums text-ink-muted">
                    Expire dans {formatCountdown(otpRemainingSec)}
                  </span>
                )}
              </div>
              <p className="text-xs text-ink-muted leading-relaxed">
                {statusMessage ||
                  `Un code à 6 chiffres a été envoyé à ${pendingUser?.email || "votre adresse e-mail"}.`}
              </p>
              {devOtpCode && (
                <div className="mt-3 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/25">
                  <span className="text-[11px] font-mono tabular-nums text-amber-800 dark:text-amber-300">
                    Code dev local : <strong>{devOtpCode}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setOtpCode(devOtpCode)}
                    className="min-h-8 px-2 text-[11px] font-semibold text-accent-link hover:underline cursor-pointer"
                  >
                    Remplir
                  </button>
                </div>
              )}
            </div>

            <CivicInput
              id="login-otp"
              name="otp_code"
              type="text"
              label={
                stage === "2fa_enroll"
                  ? "Code de vérification à 6 chiffres (e-mail)"
                  : "Code à 6 chiffres ou code de secours (XXXX-XXXX)"
              }
              autoComplete="one-time-code"
              inputMode={stage === "2fa_enroll" ? "numeric" : "text"}
              enterKeyHint="done"
              required
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              placeholder={stage === "2fa_enroll" ? "123456" : "123456 ou XXXX-XXXX"}
              className="text-center text-lg font-mono tabular-nums tracking-widest"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => void handleResendOtp()}
                disabled={resending || resendRemainingSec > 0}
                className="min-h-10 inline-flex items-center gap-1.5 font-medium text-accent-link hover:underline disabled:opacity-55 disabled:no-underline disabled:cursor-not-allowed cursor-pointer tabular-nums"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${resending ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                <span>
                  {resendRemainingSec > 0
                    ? `Renvoyer dans ${formatCountdown(resendRemainingSec)}`
                    : "Renvoyer un code par e-mail"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setStage("credentials");
                  setOtpCode("");
                  setErrorMsg(null);
                  setResendAvailableAt(0);
                  setOtpExpiresAt(0);
                }}
                className="min-h-10 text-ink-muted hover:text-ink hover:underline cursor-pointer"
              >
                Changer de compte
              </button>
            </div>

            <PillButton
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              loadingLabel="Validation..."
              disabled={!otpCode.trim()}
              className="w-full mt-1"
            >
              <KeyRound className="w-4 h-4" aria-hidden="true" />
              <span>
                {stage === "2fa_enroll"
                  ? "Activer la 2FA et générer mes codes"
                  : "Valider la connexion"}
              </span>
            </PillButton>
          </form>
        )}

        {stage === "backup_codes" && (
          <div className="flex flex-col gap-5">
            <div className="p-4 rounded-2xl bg-status-success-bg border border-status-success-border">
              <div className="flex items-center gap-2 text-sm font-semibold text-status-success mb-1">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>2FA activée : sauvegardez vos 8 codes de secours</span>
              </div>
              <p className="text-xs text-ink-muted leading-relaxed">
                Ces codes à usage unique ne seront affichés qu&apos;une seule fois. Conservez-les hors
                ligne pour accéder à votre compte si vous perdez temporairement l&apos;accès à votre
                boîte e-mail.
              </p>
            </div>

            <div
              data-testid="backup-codes-grid"
              className="grid grid-cols-2 gap-2.5 p-4 rounded-2xl bg-card-elevated dark:bg-canvas border border-line"
            >
              {backupCodes.map((code) => (
                <div
                  key={code}
                  className="px-3 py-2 rounded-lg bg-card border border-line font-mono tabular-nums text-xs text-center font-semibold text-ink"
                >
                  {code}
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <PillButton
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => void handleCopyBackupCodes()}
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{codesCopied ? "Codes copiés !" : "Copier tous les codes"}</span>
              </PillButton>
              <label className="flex items-center gap-2 text-xs text-ink cursor-pointer min-h-11">
                <input
                  type="checkbox"
                  checked={codesConfirmed}
                  onChange={(e) => setCodesConfirmed(e.target.checked)}
                  className="w-4 h-4 rounded border-black/20 dark:border-white/25 accent-accent"
                />
                <span>J&apos;ai sauvegardé ces codes</span>
              </label>
            </div>

            <PillButton
              type="button"
              variant="primary"
              size="lg"
              disabled={!codesConfirmed}
              onClick={() => router.push(safeNextPath)}
              className="w-full"
            >
              <span>Accéder à l&apos;espace partenaire</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </PillButton>
          </div>
        )}
      </CivicCard>
    </PageContainer>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <PageContainer maxWidth="max-w-3xl" className="pb-24 sm:pb-28">
          <PageHeader title="Connexion LexBénin" subtitle="Chargement..." />
        </PageContainer>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
