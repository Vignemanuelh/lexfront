"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  KeyRound,
  Lock,
  Save,
  ShieldAlert,
  User as UserIcon,
} from "lucide-react";
import {
  changeMyPassword,
  regenerateBackupCodes,
  updateMyProfile,
} from "@/lib/api";
import { ROLE_LABELS } from "@/lib/auth";
import type { UserProfile } from "@/lib/types";
import {
  CivicCard,
  CivicInput,
  ConfirmDialog,
  PasswordInput,
  PillButton,
  useToast,
} from "@/components/ui";

interface SecurityProfileCardProps {
  user: UserProfile;
  onUserUpdated: (nextUser: UserProfile) => void;
}

export default function SecurityProfileCard({
  user,
  onUserUpdated,
}: SecurityProfileCardProps) {
  const { notify } = useToast();

  const [fullName, setFullName] = useState(user.full_name || "");
  const [phone, setPhone] = useState(user.phone || "");
  const [organization, setOrganization] = useState(user.organization || "");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwErr, setPwErr] = useState<string | null>(null);

  const [codesPassword, setCodesPassword] = useState("");
  const [codesSaving, setCodesSaving] = useState(false);
  const [codesErr, setCodesErr] = useState<string | null>(null);
  const [confirmRegenOpen, setConfirmRegenOpen] = useState(false);
  const [regeneratedCodes, setRegeneratedCodes] = useState<string[]>([]);
  const [codesCopied, setCodesCopied] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMsg(null);
    setProfileErr(null);
    try {
      const updated = await updateMyProfile({
        full_name: fullName.trim(),
        phone: phone.trim() || null,
        organization: organization.trim() || null,
      });
      onUserUpdated(updated);
      setProfileMsg("Vos coordonnées ont été mises à jour.");
      notify("Coordonnées professionnelles mises à jour.", "success");
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : "Erreur de mise à jour du profil.");
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    setPwErr(null);
    if (newPassword !== confirmPassword) {
      setPwErr("Les deux nouveaux mots de passe ne correspondent pas.");
      return;
    }
    setPwSaving(true);
    try {
      const resp = await changeMyPassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      const msg = `Mot de passe modifié. ${resp.revoked_other_sessions} autre(s) session(s) ont été déconnectée(s).`;
      setPwMsg(msg);
      notify(msg, "success");
    } catch (err) {
      setPwErr(err instanceof Error ? err.message : "Échec de modification du mot de passe.");
    } finally {
      setPwSaving(false);
    }
  };

  const handleRequestRegenerateCodes = (e: React.FormEvent) => {
    e.preventDefault();
    if (!codesPassword) return;
    setCodesErr(null);
    setConfirmRegenOpen(true);
  };

  const handleConfirmRegenerateCodes = async () => {
    setCodesSaving(true);
    setCodesErr(null);
    setCodesCopied(false);
    try {
      const codes = await regenerateBackupCodes(codesPassword);
      setRegeneratedCodes(codes);
      setCodesPassword("");
      setConfirmRegenOpen(false);
      notify("8 nouveaux codes de secours générés.", "success");
    } catch (err) {
      setCodesErr(err instanceof Error ? err.message : "Impossible de régénérer les codes.");
      setConfirmRegenOpen(false);
    } finally {
      setCodesSaving(false);
    }
  };

  const handleCopyCodes = async () => {
    try {
      await navigator.clipboard.writeText(regeneratedCodes.join("\n"));
      setCodesCopied(true);
      notify("Codes de secours copiés.", "success");
    } catch {
      setCodesCopied(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full">
      <CivicCard elevated padding="sm" className="p-5 sm:p-6">
        <div className="flex items-center gap-2.5 mb-4">
          <UserIcon className="w-5 h-5 text-accent-link shrink-0" aria-hidden="true" />
          <h3 className="font-editorial text-2xl text-ink">Mon profil professionnel</h3>
        </div>

        <div className="mb-4 p-3.5 rounded-xl bg-card dark:bg-canvas border border-line text-xs font-mono space-y-1 text-ink-muted">
          <div>
            Identifiant : <strong className="text-ink">{user.username}</strong>
          </div>
          <div>
            E-mail vérifié : <strong className="text-ink">{user.email}</strong>
          </div>
          <div>
            Rôle : <strong className="text-accent-link">{ROLE_LABELS[user.role]}</strong>
          </div>
        </div>

        {profileErr && (
          <div
            role="alert"
            className="mb-3 p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-300 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{profileErr}</span>
          </div>
        )}
        {profileMsg && (
          <div className="mb-3 p-3 rounded-xl bg-status-success-bg border border-status-success-border text-xs text-status-success flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{profileMsg}</span>
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <CivicInput
            id="profile-fullname"
            type="text"
            label="Nom complet"
            autoComplete="name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            containerClassName="md:col-span-2"
          />
          <CivicInput
            id="profile-phone"
            type="tel"
            label="Téléphone professionnel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <CivicInput
            id="profile-org"
            type="text"
            label="Cabinet / Institution"
            autoComplete="organization"
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
          />
          <div className="md:col-span-2 pt-1">
            <PillButton
              type="submit"
              variant="primary"
              size="md"
              loading={profileSaving}
              loadingLabel="Enregistrement..."
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>Mettre à jour mes coordonnées</span>
            </PillButton>
          </div>
        </form>
      </CivicCard>

      <div className="flex flex-col gap-6">
        <CivicCard elevated padding="sm" className="p-5 sm:p-6">
          <div className="flex items-center gap-2.5 mb-4">
            <Lock className="w-5 h-5 text-accent-link shrink-0" aria-hidden="true" />
            <h3 className="font-editorial text-2xl text-ink">Mot de passe</h3>
          </div>

          {pwErr && (
            <div
              role="alert"
              className="mb-3 p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-300"
            >
              {pwErr}
            </div>
          )}
          {pwMsg && (
            <div className="mb-3 p-3 rounded-xl bg-status-success-bg border border-status-success-border text-xs text-status-success">
              {pwMsg}
            </div>
          )}

          <form onSubmit={handleChangePassword} className="flex flex-col gap-3.5">
            <PasswordInput
              id="profile-current-pw"
              label="Mot de passe actuel"
              preventAutofill
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Saisissez votre mot de passe actuel"
            />
            <PasswordInput
              id="profile-new-pw"
              label="Nouveau mot de passe (12+ car., maj, min, chiffre)"
              preventAutofill
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Nouveau mot de passe robuste"
            />
            <PasswordInput
              id="profile-confirm-pw"
              label="Confirmer le nouveau mot de passe"
              preventAutofill
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirmez le nouveau mot de passe"
            />
            <div>
              <PillButton
                type="submit"
                variant="secondary"
                size="md"
                loading={pwSaving}
                loadingLabel="Modification..."
              >
                <KeyRound className="w-4 h-4" aria-hidden="true" />
                <span>Changer mon mot de passe</span>
              </PillButton>
            </div>
          </form>
        </CivicCard>

        <CivicCard elevated padding="sm" className="p-5 sm:p-6">
          <div className="flex items-center gap-2.5 mb-2">
            <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
            <h3 className="font-editorial text-2xl text-ink">Codes de secours 2FA</h3>
          </div>
          <p className="text-xs text-ink-muted mb-4">
            Régénérez 8 nouveaux codes à usage unique (invalide immédiatement les anciens codes).
          </p>

          {codesErr && (
            <div
              role="alert"
              className="mb-3 p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-300"
            >
              {codesErr}
            </div>
          )}

          {regeneratedCodes.length > 0 && (
            <div className="mb-4 p-4 rounded-xl bg-card dark:bg-canvas border border-status-success-border">
              <div className="grid grid-cols-2 gap-2 mb-3">
                {regeneratedCodes.map((c) => (
                  <div
                    key={c}
                    className="px-2.5 py-1.5 rounded-lg bg-card-elevated border border-line font-mono tabular-nums text-xs text-center text-ink"
                  >
                    {c}
                  </div>
                ))}
              </div>
              <PillButton
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => void handleCopyCodes()}
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{codesCopied ? "Copiés !" : "Copier les codes"}</span>
              </PillButton>
            </div>
          )}

          <form
            onSubmit={handleRequestRegenerateCodes}
            className="flex flex-col sm:flex-row sm:items-end gap-3"
          >
            <PasswordInput
              id="regen-codes-password"
              label="Mot de passe actuel pour régénération"
              preventAutofill
              required
              placeholder="Confirmez votre mot de passe"
              value={codesPassword}
              onChange={(e) => setCodesPassword(e.target.value)}
              containerClassName="flex-1"
            />
            <PillButton
              type="submit"
              variant="secondary"
              size="md"
              disabled={!codesPassword || codesSaving}
              className="h-12 shrink-0"
            >
              Régénérer 8 codes
            </PillButton>
          </form>
        </CivicCard>
      </div>

      <ConfirmDialog
        open={confirmRegenOpen}
        danger
        isSubmitting={codesSaving}
        title="Régénérer les 8 codes de secours 2FA ?"
        description="Tous vos anciens codes de secours seront immédiatement invalidés. Conservez les nouveaux codes hors ligne en lieu sûr."
        confirmLabel="Oui, régénérer"
        onConfirm={handleConfirmRegenerateCodes}
        onCancel={() => setConfirmRegenOpen(false)}
      />
    </div>
  );
}
