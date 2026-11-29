"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { acceptInvitation, verifyInvitationToken } from "@/lib/api";
import { ROLE_LABELS } from "@/lib/auth";
import type { InvitationVerifyData } from "@/lib/types";
import { CivicCard, PageContainer, PageHeader, PillButton } from "@/components/ui";

function InvitationContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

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
  const [showPassword, setShowPassword] = useState(false);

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
        badge="Activation de compte — Zéro mot de passe par défaut"
        title="Finaliser votre invitation"
        subtitle="Renseignez vos coordonnées et définissez votre mot de passe personnel pour activer votre accès LexBénin."
      />

      <CivicCard elevated className="w-full max-w-xl p-6 sm:p-8">
        {verifying ? (
          <p className="text-sm text-center text-[#525866] dark:text-white/70 py-6">
            Vérification cryptographique de votre lien d&apos;invitation...
          </p>
        ) : verifyError ? (
          <div className="flex flex-col items-center text-center gap-4 py-4">
            <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-editorial text-2xl text-[#0A0D14] dark:text-white mb-1">
                Invitation invalide ou expirée
              </h2>
              <p className="text-sm text-[#525866] dark:text-white/70">{verifyError}</p>
            </div>
            <PillButton href="/login" variant="secondary" size="md">
              Retour à la connexion
            </PillButton>
          </div>
        ) : activatedData ? (
          <div className="flex flex-col items-center text-center gap-4 py-4">
            <div className="w-12 h-12 rounded-2xl bg-[#10B981]/15 text-[#10B981] flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-editorial text-2xl text-[#0A0D14] dark:text-white mb-2">
                Compte activé avec succès
              </h2>
              <p className="text-sm text-[#525866] dark:text-white/75 mb-2">
                {activatedData.message}
              </p>
              <p className="text-xs font-mono text-[#525866] dark:text-white/60">
                Identifiant : {activatedData.username} • E-mail vérifié : {activatedData.email}
              </p>
            </div>
            <div className="w-full p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-800 dark:text-amber-300">
              Lors de votre première connexion, un code OTP par e-mail activera votre 2FA et
              générera vos 8 codes de secours.
            </div>
            <PillButton href="/login" variant="primary" size="lg">
              <span>Se connecter maintenant</span>
              <ArrowRight className="w-4 h-4" />
            </PillButton>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {inviteInfo && (
              <div className="p-4 rounded-2xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0F2942] dark:text-white">
                  <ShieldCheck className="w-4 h-4 text-[#0066C5] dark:text-[#4EA3FF]" />
                  <span>Rôle attribué : {ROLE_LABELS[inviteInfo.role]}</span>
                </div>
                <span className="text-[11px] font-mono text-[#525866] dark:text-white/60">
                  Expire le {new Date(inviteInfo.expires_at).toLocaleString("fr-FR")}
                </span>
              </div>
            )}

            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-300"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="invite-email"
                className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1.5"
              >
                Adresse e-mail invitée (preuve de possession) *
              </label>
              <input
                id="invite-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Saisissez exactement l'e-mail qui a reçu ce lien"
                className="w-full px-4 py-2.5 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0066C5]/40"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="invite-fullname"
                  className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1.5"
                >
                  Nom complet *
                </label>
                <input
                  id="invite-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Me Aïcha Dossou"
                  className="w-full px-4 py-2.5 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0066C5]/40"
                />
              </div>

              <div>
                <label
                  htmlFor="invite-username"
                  className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1.5"
                >
                  Nom d&apos;utilisateur *
                </label>
                <input
                  id="invite-username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="aicha.dossou"
                  className="w-full px-4 py-2.5 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0066C5]/40"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="invite-phone"
                  className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1.5"
                >
                  Téléphone professionnel (optionnel)
                </label>
                <input
                  id="invite-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+229 01 97 00 00 00"
                  className="w-full px-4 py-2.5 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0066C5]/40"
                />
              </div>

              <div>
                <label
                  htmlFor="invite-org"
                  className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1.5"
                >
                  Organisation / Cabinet (optionnel)
                </label>
                <input
                  id="invite-org"
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="Barreau du Bénin"
                  className="w-full px-4 py-2.5 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0066C5]/40"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="invite-password"
                className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1.5"
              >
                Mot de passe ({minLen} caractères minimum, majuscule, minuscule, chiffre) *
              </label>
              <div className="relative">
                <input
                  id="invite-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={minLen}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Choisissez un mot de passe robuste"
                  className="w-full px-4 py-2.5 pr-11 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0066C5]/40"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Masquer" : "Afficher"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#525866] dark:text-white/60"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="invite-password-confirm"
                className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1.5"
              >
                Confirmer le mot de passe *
              </label>
              <input
                id="invite-password-confirm"
                type={showPassword ? "text" : "password"}
                required
                minLength={minLen}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirmez votre mot de passe"
                className="w-full px-4 py-2.5 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0066C5]/40"
              />
            </div>

            <PillButton
              type="submit"
              variant="primary"
              size="lg"
              disabled={submitting}
              className="w-full mt-2"
            >
              <UserPlus className="w-4 h-4" />
              <span>{submitting ? "Activation en cours..." : "Activer mon compte"}</span>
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
