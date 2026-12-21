"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { acceptInvitation, verifyInvitationToken } from "@/lib/api";
import { ROLE_LABELS } from "@/lib/auth";
import { formatBeninDateTime } from "@/lib/formatters";
import type { InvitationVerifyData } from "@/lib/types";
import {
  CivicCard,
  CivicInput,
  PageContainer,
  PageHeader,
  PasswordInput,
  PillButton,
  useToast,
} from "@/components/ui";

function InvitationContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const { notify } = useToast();

  const [verifying, setVerifying] = useState(true);
  const [inviteInfo, setInviteInfo] = useState<InvitationVerifyData | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [organization, setOrganization] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [activatedData, setActivatedData] = useState<{
    username: string;
    email: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    if (!token) {
      setVerifyError("Aucun jeton d'invitation trouvé dans l'URL.");
      setVerifying(false);
      return;
    }

    const checkToken = async () => {
      setVerifying(true);
      setVerifyError(null);
      try {
        const info = await verifyInvitationToken(token);
        if (!active) return;
        setInviteInfo(info);
        if (info.organization) {
          setOrganization(info.organization);
        }
      } catch (err) {
        if (!active) return;
        setVerifyError(
          err instanceof Error
            ? err.message
            : "Ce lien d'invitation est invalide ou expiré. Demandez un nouvel envoi à un administrateur."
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

  const minLen = inviteInfo?.password_min_length ?? 12;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (password.length < minLen) {
      setSubmitError(`Le mot de passe doit contenir au moins ${minLen} caractères.`);
      return;
    }
    if (password !== confirmPassword) {
      setSubmitError("Les deux mots de passe ne correspondent pas.");
      return;
    }

    setSubmitting(true);
    try {
      const resp = await acceptInvitation({
        token,
        email: email.trim(),
        username: username.trim(),
        full_name: fullName.trim(),
        phone: phone.trim() || undefined,
        organization: organization.trim() || undefined,
        password,
      });
      setActivatedData({
        username: resp.username,
        email: resp.email,
        message: resp.message,
      });
      notify("Compte activé avec succès.", "success");
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Impossible d'activer votre compte. Vérifiez l'adresse e-mail exacte."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageContainer maxWidth="max-w-3xl" className="pb-24 sm:pb-28">
      <PageHeader
        badge="Activation de compte | Zéro mot de passe par défaut"
        title="Finaliser votre invitation"
        subtitle="Renseignez vos coordonnées et définissez votre mot de passe personnel pour activer votre accès LexBénin."
      />

      <CivicCard elevated className="w-full max-w-xl p-6 sm:p-8">
        {verifying ? (
          <div className="py-6 text-center space-y-3" aria-busy="true">
            <div className="h-4 w-56 mx-auto rounded-full bg-black/10 dark:bg-white/10 animate-pulse" />
            <p className="text-sm text-ink-muted">
              Vérification cryptographique de votre lien d&apos;invitation...
            </p>
          </div>
        ) : verifyError ? (
          <div className="flex flex-col items-center text-center gap-4 py-4">
            <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-red-700 dark:text-red-400 flex items-center justify-center">
              <AlertCircle className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-editorial text-2xl text-ink mb-1">
                Invitation invalide ou expirée
              </h2>
              <p className="text-sm text-ink-muted">{verifyError}</p>
            </div>
            <PillButton href="/login" variant="secondary" size="md">
              Retour à la connexion
            </PillButton>
          </div>
        ) : activatedData ? (
          <div className="flex flex-col items-center text-center gap-4 py-4">
            <div className="w-12 h-12 rounded-2xl bg-status-success-bg text-status-success flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-editorial text-2xl text-ink mb-2">
                Compte activé avec succès
              </h2>
              <p className="text-sm text-ink-muted mb-2">{activatedData.message}</p>
              <p className="text-xs font-mono text-ink-muted">
                Identifiant : {activatedData.username} • E-mail vérifié : {activatedData.email}
              </p>
            </div>
            <div className="w-full p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-800 dark:text-amber-300">
              Lors de votre première connexion, un code OTP par e-mail activera votre 2FA et
              générera vos 8 codes de secours.
            </div>
            <PillButton href="/login" variant="primary" size="lg">
              <span>Se connecter maintenant</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </PillButton>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {inviteInfo && (
              <div className="p-4 rounded-2xl bg-card-elevated dark:bg-canvas border border-line flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                  <ShieldCheck className="w-4 h-4 text-accent-link shrink-0" aria-hidden="true" />
                  <span>Rôle attribué : {ROLE_LABELS[inviteInfo.role]}</span>
                </div>
                <span className="text-[11px] font-mono tabular-nums text-ink-muted">
                  Expire le {formatBeninDateTime(inviteInfo.expires_at)}
                </span>
              </div>
            )}

            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-300"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            )}

            <CivicInput
              id="invite-email"
              name="email"
              type="email"
              label="Adresse e-mail invitée (preuve de possession)"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Saisissez exactement l'e-mail qui a reçu ce lien"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <CivicInput
                id="invite-fullname"
                name="full_name"
                type="text"
                label="Nom complet"
                autoComplete="name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Me Aïcha Dossou"
              />

              <CivicInput
                id="invite-username"
                name="username"
                type="text"
                label="Nom d'utilisateur"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="aicha.dossou"
              />

              <CivicInput
                id="invite-phone"
                name="phone"
                type="tel"
                label="Téléphone professionnel (optionnel)"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+229 01 97 00 00 00"
              />

              <CivicInput
                id="invite-org"
                name="organization"
                type="text"
                label="Organisation / Cabinet (optionnel)"
                autoComplete="organization"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="Barreau du Bénin"
              />
            </div>

            <PasswordInput
              id="invite-password"
              name="password"
              label={`Mot de passe (${minLen} caractères minimum, majuscule, minuscule, chiffre)`}
              preventAutofill
              required
              minLength={minLen}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Choisissez un mot de passe robuste"
            />

            <PasswordInput
              id="invite-password-confirm"
              name="confirm_password"
              label="Confirmer le mot de passe"
              preventAutofill
              required
              minLength={minLen}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirmez votre mot de passe"
            />

            <PillButton
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              loadingLabel="Activation en cours..."
              className="w-full mt-2"
            >
              <UserPlus className="w-4 h-4" aria-hidden="true" />
              <span>Activer mon compte</span>
            </PillButton>
          </form>
        )}
      </CivicCard>
    </PageContainer>
  );
}

export default function InvitationPage() {
  return (
    <Suspense
      fallback={
        <PageContainer maxWidth="max-w-3xl" className="pb-24 sm:pb-28">
          <PageHeader title="Invitation LexBénin" subtitle="Chargement..." />
        </PageContainer>
      }
    >
      <InvitationContent />
    </Suspense>
  );
}
