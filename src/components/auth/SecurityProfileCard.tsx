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
import { CivicCard, PillButton } from "@/components/ui";

interface SecurityProfileCardProps {
  user: UserProfile;
  onUserUpdated: (nextUser: UserProfile) => void;
}

export default function SecurityProfileCard({
  user,
  onUserUpdated,
}: SecurityProfileCardProps) {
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
      setPwMsg(
        `Mot de passe modifié. ${resp.revoked_other_sessions} autre(s) session(s) ont été déconnectée(s).`
      );
    } catch (err) {
      setPwErr(err instanceof Error ? err.message : "Échec de modification du mot de passe.");
    } finally {
      setPwSaving(false);
    }
  };

  const handleRegenerateCodes = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!codesPassword) return;
    setCodesSaving(true);
    setCodesErr(null);
    setCodesCopied(false);
    try {
      const codes = await regenerateBackupCodes(codesPassword);
      setRegeneratedCodes(codes);
      setCodesPassword("");
    } catch (err) {
      setCodesErr(err instanceof Error ? err.message : "Impossible de régénérer les codes.");
    } finally {
      setCodesSaving(false);
    }
  };

  const handleCopyCodes = async () => {
    try {
      await navigator.clipboard.writeText(regeneratedCodes.join("\n"));
      setCodesCopied(true);
    } catch {
      setCodesCopied(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full">
      <CivicCard elevated className="p-6">
        <div className="flex items-center gap-2.5 mb-4">
          <UserIcon className="w-5 h-5 text-[#0066C5] dark:text-[#4EA3FF]" />
          <h3 className="font-editorial text-2xl text-[#0A0D14] dark:text-white">
            Mon profil professionnel
          </h3>
        </div>

        <div className="mb-4 p-3.5 rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/10 dark:border-white/10 text-xs font-mono space-y-1 text-[#525866] dark:text-white/70">
          <div>
            Identifiant : <strong className="text-[#0A0D14] dark:text-white">{user.username}</strong>
          </div>
          <div>
            E-mail vérifié : <strong className="text-[#0A0D14] dark:text-white">{user.email}</strong>
          </div>
          <div>
            Rôle : <strong className="text-[#0066C5] dark:text-[#4EA3FF]">{ROLE_LABELS[user.role]}</strong>
          </div>
        </div>

        {profileErr && (
          <div className="mb-3 p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{profileErr}</span>
          </div>
        )}
        {profileMsg && (
          <div className="mb-3 p-3 rounded-xl bg-[#10B981]/10 border border-[#10B981]/25 text-xs text-[#10B981] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{profileMsg}</span>
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="flex flex-col gap-3.5">
          <div>
            <label
              htmlFor="profile-fullname"
              className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1"
            >
              Nom complet
            </label>
            <input
              id="profile-fullname"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0066C5]/40"
            />
          </div>
          <div>
            <label
              htmlFor="profile-phone"
              className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1"
            >
              Téléphone professionnel
            </label>
            <input
              id="profile-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0066C5]/40"
            />
          </div>
          <div>
            <label
              htmlFor="profile-org"
              className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1"
            >
              Cabinet / Institution
            </label>
            <input
              id="profile-org"
              type="text"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0066C5]/40"
            />
          </div>
          <PillButton type="submit" variant="primary" size="md" disabled={profileSaving} className="mt-1">
            <Save className="w-4 h-4" />
            <span>{profileSaving ? "Enregistrement..." : "Mettre à jour mes coordonnées"}</span>
          </PillButton>
        </form>
      </CivicCard>

      <div className="flex flex-col gap-6">
        <CivicCard elevated className="p-6">
          <div className="flex items-center gap-2.5 mb-4">
            <Lock className="w-5 h-5 text-[#0066C5] dark:text-[#4EA3FF]" />
            <h3 className="font-editorial text-2xl text-[#0A0D14] dark:text-white">
              Mot de passe
            </h3>
          </div>

          {pwErr && (
            <div className="mb-3 p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-300">
              {pwErr}
            </div>
          )}
          {pwMsg && (
            <div className="mb-3 p-3 rounded-xl bg-[#10B981]/10 border border-[#10B981]/25 text-xs text-[#10B981]">
              {pwMsg}
            </div>
          )}

          <form onSubmit={handleChangePassword} className="flex flex-col gap-3">
            <input
              type="password"
              required
              aria-label="Mot de passe actuel"
              placeholder="Mot de passe actuel"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
            />
            <input
              type="password"
              required
              aria-label="Nouveau mot de passe"
              placeholder="Nouveau mot de passe (12+ car., maj, min, chiffre)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
            />
            <input
              type="password"
              required
              aria-label="Confirmer le nouveau mot de passe"
              placeholder="Confirmer le nouveau mot de passe"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
            />
            <PillButton type="submit" variant="secondary" size="md" disabled={pwSaving}>
              <KeyRound className="w-4 h-4" />
              <span>{pwSaving ? "Modification..." : "Changer mon mot de passe"}</span>
            </PillButton>
          </form>
        </CivicCard>

        <CivicCard elevated className="p-6">
          <div className="flex items-center gap-2.5 mb-2">
            <ShieldAlert className="w-5 h-5 text-amber-500" />
            <h3 className="font-editorial text-2xl text-[#0A0D14] dark:text-white">
              Codes de secours 2FA
            </h3>
          </div>
          <p className="text-xs text-[#525866] dark:text-white/70 mb-4">
            Régénérez 8 nouveaux codes à usage unique (invalide immédiatement les anciens codes).
          </p>

          {codesErr && (
            <div className="mb-3 p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-300">
              {codesErr}
            </div>
          )}

          {regeneratedCodes.length > 0 && (
            <div className="mb-4 p-4 rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-[#10B981]/30">
              <div className="grid grid-cols-2 gap-2 mb-3">
                {regeneratedCodes.map((c) => (
                  <div
                    key={c}
                    className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#14171D] border border-black/10 dark:border-white/10 font-mono text-xs text-center text-[#0A0D14] dark:text-white"
                  >
                    {c}
                  </div>
                ))}
              </div>
              <PillButton type="button" variant="secondary" size="sm" onClick={handleCopyCodes}>
                <Copy className="w-3.5 h-3.5" />
                <span>{codesCopied ? "Copiés !" : "Copier les codes"}</span>
              </PillButton>
            </div>
          )}

          <form onSubmit={handleRegenerateCodes} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="password"
              required
              aria-label="Mot de passe actuel pour régénération"
              placeholder="Confirmez votre mot de passe"
              value={codesPassword}
              onChange={(e) => setCodesPassword(e.target.value)}
              className="flex-1 px-3.5 py-2 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
            />
            <PillButton type="submit" variant="secondary" size="md" disabled={codesSaving}>
              {codesSaving ? "Génération..." : "Régénérer 8 codes"}
            </PillButton>
          </form>
        </CivicCard>
      </div>
    </div>
  );
}
