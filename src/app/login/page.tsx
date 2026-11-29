"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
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
import type { UserProfile } from "@/lib/types";
import {
  BeninFlag,
  CivicCard,
  PageContainer,
  PageHeader,
  PillButton,
} from "@/components/ui";

type LoginStage = "credentials" | "2fa_enroll" | "2fa_challenge" | "backup_codes";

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

  const { user, isAuthenticated, isLoading, setAuthenticatedSession, logout } = useAuth();

  const [stage, setStage] = useState<LoginStage>("credentials");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
        router.push(safeNextPath);
        return;
      }

      setPendingUser(resp.user);
      setStatusMessage(resp.message);
      setDevOtpCode(resp.dev_otp_code ?? null);
      setOtpCode("");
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
      router.push(safeNextPath);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Code 2FA ou code de secours invalide.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    setResending(true);
    setErrorMsg(null);
    try {
      const resp = await resend2faOtp();
      setStatusMessage(resp.message);
      setDevOtpCode(resp.dev_otp_code ?? null);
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
    } catch {
      setCodesCopied(false);
    }
  };

  if (isLoading) {
    return (
      <PageContainer maxWidth="max-w-3xl" className="pb-24 sm:pb-28">
        <PageHeader
          badge="Accès Sécurisé — Espace Institutionnel"
          title="Connexion LexBénin"
          subtitle="Vérification de votre session en cours..."
        />
        <CivicCard elevated className="w-full max-w-lg p-8 text-center">
          <p className="text-sm text-[#525866] dark:text-white/70">
            Contrôle de session chiffrée en cours...
          </p>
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
            <div className="w-11 h-11 rounded-2xl bg-[#10B981]/15 text-[#10B981] flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-editorial text-2xl text-[#0A0D14] dark:text-white truncate">
                {user.full_name || user.username}
              </h2>
              <p className="text-xs font-mono text-[#525866] dark:text-white/60 truncate">
                {user.email} • {ROLE_LABELS[user.role]}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <PillButton href={safeNextPath} variant="primary" size="md">
              <span>Accéder à l&apos;espace partenaire</span>
              <ArrowRight className="w-4 h-4" />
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
        badge="Accès Institutionnel — Double Authentification"
        title="Connexion sécurisée"
        subtitle="Accès réservé aux administrateurs, juristes partenaires et auditeurs habilités."
      />

      <CivicCard elevated className="w-full max-w-lg p-6 sm:p-8">
        <div className="flex items-center justify-between gap-3 pb-5 mb-6 border-b border-black/10 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <BeninFlag />
            <span className="text-xs font-mono uppercase tracking-wider text-[#525866] dark:text-white/60">
              Portail Partenaires &amp; Admin
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[#0066C5] dark:text-[#4EA3FF]">
            <ShieldCheck className="w-4 h-4" />
            2FA obligatoire
          </span>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {stage === "credentials" && (
          <form onSubmit={handleCredentialsSubmit} className="flex flex-col gap-4">
            <div>
              <label
                htmlFor="login-identifier"
                className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1.5"
              >
                E-mail professionnel ou nom d&apos;utilisateur
              </label>
              <input
                id="login-identifier"
                type="text"
                autoComplete="username"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="ex: juriste.cotonou@justice.bj"
                className="w-full px-4 py-2.5 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0066C5]/40"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="login-password"
                  className="text-xs font-semibold text-[#0A0D14] dark:text-white"
                >
                  Mot de passe
                </label>
                <Link
                  href="/reset-password"
                  className="text-xs font-medium text-[#0066C5] dark:text-[#4EA3FF] hover:underline"
                >
                  Mot de passe oublié ?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full px-4 py-2.5 pr-11 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0066C5]/40"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#525866] dark:text-white/60 hover:text-[#0A0D14] dark:hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-xs text-[#525866] dark:text-white/75 cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-black/20 dark:border-white/25 text-[#0066C5] focus:ring-[#0066C5]"
              />
              <span>Maintenir ma session ouverte (appareil de confiance)</span>
            </label>

            <PillButton
              type="submit"
              variant="primary"
              size="lg"
              disabled={submitting || !identifier.trim() || !password}
              className="w-full mt-2"
            >
              <Lock className="w-4 h-4" />
              <span>{submitting ? "Vérification..." : "Continuer"}</span>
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
            <div className="p-4 rounded-2xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/10 dark:border-white/10">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0F2942] dark:text-white mb-1">
                <Mail className="w-4 h-4 text-[#0066C5] dark:text-[#4EA3FF]" />
                <span>
                  {stage === "2fa_enroll"
                    ? "Première connexion — Enrôlement 2FA requis"
                    : "Vérification en deux étapes"}
                </span>
              </div>
              <p className="text-xs text-[#525866] dark:text-white/70 leading-relaxed">
                {statusMessage ||
                  `Un code à 6 chiffres a été envoyé à ${pendingUser?.email || "votre adresse e-mail"}.`}
              </p>
              {devOtpCode && (
                <div className="mt-3 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/25">
                  <span className="text-[11px] font-mono text-amber-800 dark:text-amber-300">
                    Code dev SMTP : <strong>{devOtpCode}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setOtpCode(devOtpCode)}
                    className="text-[11px] font-semibold text-[#0066C5] dark:text-[#4EA3FF] hover:underline"
                  >
                    Remplir
                  </button>
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="login-otp"
                className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1.5"
              >
                {stage === "2fa_enroll"
                  ? "Code de vérification à 6 chiffres (e-mail)"
                  : "Code à 6 chiffres ou code de secours (XXXX-XXXX)"}
              </label>
              <input
                id="login-otp"
                type="text"
                autoComplete="one-time-code"
                required
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder={stage === "2fa_enroll" ? "123456" : "123456 ou XXXX-XXXX"}
                className="w-full px-4 py-3 text-center text-lg font-mono tracking-widest rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0066C5]/40"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={resending}
                className="inline-flex items-center gap-1.5 font-medium text-[#0066C5] dark:text-[#4EA3FF] hover:underline disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${resending ? "animate-spin" : ""}`} />
                <span>Renvoyer un code par e-mail</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setStage("credentials");
                  setOtpCode("");
                  setErrorMsg(null);
                }}
                className="text-[#525866] dark:text-white/60 hover:underline"
              >
                Changer de compte
              </button>
            </div>

            <PillButton
              type="submit"
              variant="primary"
              size="lg"
              disabled={submitting || !otpCode.trim()}
              className="w-full mt-1"
            >
              <KeyRound className="w-4 h-4" />
              <span>
                {submitting
                  ? "Validation..."
                  : stage === "2fa_enroll"
                  ? "Activer la 2FA et générer mes codes"
                  : "Valider la connexion"}
              </span>
            </PillButton>
          </form>
        )}

        {stage === "backup_codes" && (
          <div className="flex flex-col gap-5">
            <div className="p-4 rounded-2xl bg-[#10B981]/10 border border-[#10B981]/25">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#10B981] mb-1">
                <CheckCircle2 className="w-4 h-4" />
                <span>2FA activée — Sauvegardez vos 8 codes de secours</span>
              </div>
              <p className="text-xs text-[#525866] dark:text-white/75 leading-relaxed">
                Ces codes à usage unique ne seront affichés qu&apos;une seule fois. Conservez-les hors
                ligne pour accéder à votre compte si vous perdez temporairement l&apos;accès à votre
                boîte e-mail.
              </p>
            </div>

            <div
              data-testid="backup-codes-grid"
              className="grid grid-cols-2 gap-2.5 p-4 rounded-2xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/10 dark:border-white/10"
            >
              {backupCodes.map((code) => (
                <div
                  key={code}
                  className="px-3 py-2 rounded-lg bg-white dark:bg-[#14171D] border border-black/10 dark:border-white/10 font-mono text-xs text-center font-semibold text-[#0A0D14] dark:text-white"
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
                onClick={handleCopyBackupCodes}
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{codesCopied ? "Codes copiés !" : "Copier tous les codes"}</span>
              </PillButton>
              <label className="flex items-center gap-2 text-xs text-[#0A0D14] dark:text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={codesConfirmed}
                  onChange={(e) => setCodesConfirmed(e.target.checked)}
                  className="rounded border-black/20 dark:border-white/25 text-[#0066C5]"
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
              <ArrowRight className="w-4 h-4" />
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
