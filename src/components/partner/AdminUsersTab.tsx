"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  History,
  KeyRound,
  Mail,
  RefreshCw,
  Shield,
  Trash2,
  UserPlus,
} from "lucide-react";
import {
  adminSendPasswordReset,
  createAdminUserAndInvite,
  fetchAdminUsers,
  fetchAdminUserSessions,
  fetchAuditLogs,
  forceRevokeAdminSession,
  resendAdminUserInvite,
  updateAdminUser,
} from "@/lib/api";
import { ROLE_LABELS } from "@/lib/auth";
import type {
  AdminUserItem,
  AuditLogItem,
  UserProfile,
  UserRole,
  UserSessionItem,
} from "@/lib/types";
import { CivicCard, PillButton } from "@/components/ui";

interface AdminUsersTabProps {
  currentUser: UserProfile;
}

export default function AdminUsersTab({ currentUser }: AdminUsersTabProps) {
  const isSuperAdmin = currentUser.role === "super_admin";

  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [loadingUsers, setLoadingUsers] = useState(true);

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteUsername, setInviteUsername] = useState("");
  const [inviteRole, setInviteRole] = useState<UserRole>("partner_jurist");
  const [inviteOrg, setInviteOrg] = useState("");
  const [inviteFullName, setInviteFullName] = useState("");
  const [inviting, setInviting] = useState(false);

  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [devLinkMsg, setDevLinkMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [inspectedUserId, setInspectedUserId] = useState<string | null>(null);
  const [userSessions, setUserSessions] = useState<UserSessionItem[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);

  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [auditFilter, setAuditFilter] = useState("ALL");
  const [loadingLogs, setLoadingLogs] = useState(true);

  const loadUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const data = await fetchAdminUsers(roleFilter, searchQuery);
      setUsers(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erreur de chargement des comptes.");
    } finally {
      setLoadingUsers(false);
    }
  }, [roleFilter, searchQuery]);

  const loadLogs = useCallback(async () => {
    setLoadingLogs(true);
    try {
      const logs = await fetchAuditLogs(auditFilter, 40);
      setAuditLogs(logs);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erreur de chargement des logs d'audit.");
    } finally {
      setLoadingLogs(false);
    }
  }, [auditFilter]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviting(true);
    setErrorMsg(null);
    setFeedbackMsg(null);
    setDevLinkMsg(null);
    try {
      const res = await createAdminUserAndInvite({
        email: inviteEmail.trim(),
        username: inviteUsername.trim(),
        role: inviteRole,
        organization: inviteOrg.trim() || undefined,
        full_name: inviteFullName.trim() || undefined,
      });
      setFeedbackMsg(res.message);
      setDevLinkMsg(res.dev_invitation_url ?? null);
      setInviteEmail("");
      setInviteUsername("");
      setInviteOrg("");
      setInviteFullName("");
      await Promise.all([loadUsers(), loadLogs()]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Impossible de créer l'invitation.");
    } finally {
      setInviting(false);
    }
  };

  const canManageTarget = (target: AdminUserItem) => {
    if (isSuperAdmin) return true;
    return target.role === "partner_jurist" || target.role === "auditor";
  };

  const handleToggleActive = async (target: AdminUserItem) => {
    setErrorMsg(null);
    setFeedbackMsg(null);
    try {
      await updateAdminUser(target.id, { is_active: !target.is_active });
      setFeedbackMsg(
        `Compte ${target.username} ${!target.is_active ? "réactivé" : "désactivé"}.`
      );
      await Promise.all([loadUsers(), loadLogs()]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Action refusée.");
    }
  };

  const handleChangeRole = async (target: AdminUserItem, nextRole: UserRole) => {
    setErrorMsg(null);
    setFeedbackMsg(null);
    try {
      await updateAdminUser(target.id, { role: nextRole });
      setFeedbackMsg(`Rôle de ${target.username} modifié vers ${ROLE_LABELS[nextRole]}.`);
      await Promise.all([loadUsers(), loadLogs()]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Changement de rôle refusé.");
    }
  };

  const handleResendInvite = async (target: AdminUserItem) => {
    setErrorMsg(null);
    setFeedbackMsg(null);
    setDevLinkMsg(null);
    try {
      const res = await resendAdminUserInvite(target.id);
      setFeedbackMsg(res.message);
      setDevLinkMsg(res.dev_invitation_url ?? null);
      await Promise.all([loadUsers(), loadLogs()]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Impossible de renvoyer l'invitation.");
    }
  };

  const handleSendReset = async (target: AdminUserItem) => {
    setErrorMsg(null);
    setFeedbackMsg(null);
    setDevLinkMsg(null);
    try {
      const res = await adminSendPasswordReset(target.id);
      setFeedbackMsg(res.message);
      setDevLinkMsg(res.dev_reset_url ?? null);
      await loadLogs();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Impossible d'envoyer le lien de réinitialisation."
      );
    }
  };

  const handleInspectSessions = async (userId: string) => {
    if (inspectedUserId === userId) {
      setInspectedUserId(null);
      setUserSessions([]);
      return;
    }
    setInspectedUserId(userId);
    setLoadingSessions(true);
    try {
      const data = await fetchAdminUserSessions(userId, true);
      setUserSessions(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erreur de lecture des sessions.");
    } finally {
      setLoadingSessions(false);
    }
  };

  const handleForceRevokeSession = async (sessionId: string, userId: string) => {
    setErrorMsg(null);
    try {
      await forceRevokeAdminSession(sessionId);
      setFeedbackMsg("Session révoquée immédiatement.");
      const data = await fetchAdminUserSessions(userId, true);
      setUserSessions(data);
      await Promise.all([loadUsers(), loadLogs()]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Impossible de révoquer la session.");
    }
  };

  const creatableRoles: UserRole[] = isSuperAdmin
    ? ["super_admin", "admin", "partner_jurist", "auditor"]
    : ["partner_jurist", "auditor"];

  return (
    <div className="flex flex-col gap-6 w-full">
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {feedbackMsg && (
        <div className="p-3.5 rounded-xl bg-[#10B981]/10 border border-[#10B981]/25 text-xs text-[#10B981] space-y-1.5">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedbackMsg}</span>
          </div>
          {devLinkMsg && (
            <p className="font-mono text-[11px] text-[#0A0D14] dark:text-white break-all">
              Lien dev SMTP : {devLinkMsg}
            </p>
          )}
        </div>
      )}

      {/* 1. Inviter un nouveau compte (zéro mot de passe saisi) */}
      <CivicCard elevated className="p-6">
        <div className="flex items-center gap-2.5 mb-2">
          <UserPlus className="w-5 h-5 text-[#0066C5] dark:text-[#4EA3FF]" />
          <h3 className="font-editorial text-2xl text-[#0A0D14] dark:text-white">
            Inviter un collaborateur par e-mail
          </h3>
        </div>
        <p className="text-xs text-[#525866] dark:text-white/70 mb-4">
          Aucun mot de passe n&apos;est créé par l&apos;administrateur. Le compte naît verrouillé
          et le destinataire définit ses coordonnées et son mot de passe via le lien unique envoyé
          par e-mail.
        </p>

        <form onSubmit={handleInviteSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <input
            type="email"
            required
            aria-label="E-mail du nouvel utilisateur"
            placeholder="E-mail professionnel *"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            className="px-3.5 py-2 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
          />
          <input
            type="text"
            required
            aria-label="Nom d'utilisateur suggéré"
            placeholder="Identifiant (ex: me.kossi) *"
            value={inviteUsername}
            onChange={(e) => setInviteUsername(e.target.value)}
            className="px-3.5 py-2 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
          />
          <select
            aria-label="Rôle attribué"
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value as UserRole)}
            className="px-3.5 py-2 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
          >
            {creatableRoles.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
          <input
            type="text"
            aria-label="Nom complet provisoire"
            placeholder="Nom complet (optionnel)"
            value={inviteFullName}
            onChange={(e) => setInviteFullName(e.target.value)}
            className="px-3.5 py-2 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
          />
          <input
            type="text"
            aria-label="Organisation"
            placeholder="Organisation / Cabinet (optionnel)"
            value={inviteOrg}
            onChange={(e) => setInviteOrg(e.target.value)}
            className="px-3.5 py-2 text-sm rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
          />
          <PillButton type="submit" variant="primary" size="md" disabled={inviting}>
            <Mail className="w-4 h-4" />
            <span>{inviting ? "Envoi..." : "Créer & Envoyer l'invitation"}</span>
          </PillButton>
        </form>
      </CivicCard>

      {/* 2. Annuaire des comptes */}
      <CivicCard elevated className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#0066C5] dark:text-[#4EA3FF]" />
            <h3 className="font-editorial text-2xl text-[#0A0D14] dark:text-white">
              Comptes &amp; Rôles ({users.length})
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filtrer par rôle"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
            >
              <option value="ALL">Tous les rôles</option>
              <option value="super_admin">Super Administrateur</option>
              <option value="admin">Administrateur</option>
              <option value="partner_jurist">Juriste Partenaire</option>
              <option value="auditor">Auditeur</option>
            </select>
            <input
              type="search"
              placeholder="Rechercher e-mail, nom..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
            />
            <PillButton
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => void loadUsers()}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingUsers ? "animate-spin" : ""}`} />
            </PillButton>
          </div>
        </div>

        {loadingUsers ? (
          <p className="text-xs text-[#525866] dark:text-white/60 py-4">Chargement des comptes...</p>
        ) : (
          <div className="space-y-3">
            {users.map((u) => {
              const manageable = canManageTarget(u);
              return (
                <div
                  key={u.id}
                  data-testid={`admin-user-${u.username}`}
                  className="p-4 rounded-2xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/10 dark:border-white/10 space-y-3"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-[#0A0D14] dark:text-white">
                          {u.full_name || u.username}
                        </span>
                        <span className="font-mono text-xs text-[#525866] dark:text-white/60">
                          @{u.username}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-[#0066C5]/10 text-[#0066C5] dark:text-[#4EA3FF]">
                          {ROLE_LABELS[u.role]}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-mono ${
                            u.is_active
                              ? "bg-[#10B981]/15 text-[#10B981]"
                              : "bg-red-500/15 text-red-600 dark:text-red-400"
                          }`}
                        >
                          {u.is_active ? "Actif" : "Désactivé"}
                        </span>
                        {!u.email_verified_at && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-amber-500/15 text-amber-700 dark:text-amber-300">
                            Invitation en attente
                          </span>
                        )}
                        {u.two_factor_confirmed_at && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-[#10B981]/10 text-[#10B981]">
                            2FA OK
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-mono text-[#525866] dark:text-white/65 mt-1">
                        {u.email}
                        {u.organization ? ` • ${u.organization}` : ""} • Sessions actives :{" "}
                        {u.active_sessions_count}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {manageable && u.id !== currentUser.id && (
                        <>
                          <select
                            aria-label={`Changer le rôle de ${u.username}`}
                            value={u.role}
                            onChange={(e) => void handleChangeRole(u, e.target.value as UserRole)}
                            className="px-2.5 py-1 text-xs rounded-lg bg-white dark:bg-[#14171D] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
                          >
                            {creatableRoles.map((r) => (
                              <option key={r} value={r}>
                                {ROLE_LABELS[r]}
                              </option>
                            ))}
                          </select>
                          <PillButton
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => void handleToggleActive(u)}
                          >
                            {u.is_active ? "Désactiver" : "Réactiver"}
                          </PillButton>
                        </>
                      )}

                      {manageable && !u.email_verified_at && (
                        <PillButton
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => void handleResendInvite(u)}
                        >
                          <Mail className="w-3.5 h-3.5" />
                          <span>Renvoyer invitation</span>
                        </PillButton>
                      )}

                      {manageable && u.email_verified_at && (
                        <PillButton
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleSendReset(u)}
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>Lien reset MDP</span>
                        </PillButton>
                      )}

                      <PillButton
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => void handleInspectSessions(u.id)}
                      >
                        {inspectedUserId === u.id ? "Masquer sessions" : "Voir sessions"}
                      </PillButton>
                    </div>
                  </div>

                  {inspectedUserId === u.id && (
                    <div className="pt-3 border-t border-black/10 dark:border-white/10 space-y-2">
                      {loadingSessions ? (
                        <p className="text-xs text-[#525866] dark:text-white/60">
                          Chargement des sessions...
                        </p>
                      ) : userSessions.length === 0 ? (
                        <p className="text-xs text-[#525866] dark:text-white/60">
                          Aucune session enregistrée pour cet utilisateur.
                        </p>
                      ) : (
                        userSessions.map((sess) => (
                          <div
                            key={sess.id}
                            className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white dark:bg-[#14171D] border border-black/10 dark:border-white/10 text-xs font-mono"
                          >
                            <span className="text-[#0A0D14] dark:text-white">
                              {sess.ip_address || "IP ?"} • {sess.session_state} •{" "}
                              {sess.is_active ? "ACTIVE" : `RÉVOQUÉE (${sess.revoked_reason || "-"})`}
                            </span>
                            {sess.is_active && (
                              <button
                                type="button"
                                onClick={() => void handleForceRevokeSession(sess.id, u.id)}
                                className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 hover:underline"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Révoquer</span>
                              </button>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CivicCard>

      {/* 3. Journal d'audit sécurité */}
      <CivicCard elevated className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-[#0066C5] dark:text-[#4EA3FF]" />
            <h3 className="font-editorial text-2xl text-[#0A0D14] dark:text-white">
              Journal d&apos;audit sécurité
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <select
              aria-label="Filtrer les événements d'audit"
              value={auditFilter}
              onChange={(e) => setAuditFilter(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
            >
              <option value="ALL">Tous les événements</option>
              <option value="user_invited">Invitations</option>
              <option value="invitation_accepted">Activations de comptes</option>
              <option value="2fa_enrolled">Enrôlements 2FA</option>
              <option value="login_success">Connexions réussies</option>
              <option value="login_failed">Échecs de connexion</option>
              <option value="session_revoked">Révocations de session</option>
              <option value="security_settings_updated">Paramètres sécurité</option>
            </select>
            <PillButton type="button" variant="secondary" size="sm" onClick={() => void loadLogs()}>
              <RefreshCw className={`w-3.5 h-3.5 ${loadingLogs ? "animate-spin" : ""}`} />
            </PillButton>
          </div>
        </div>

        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
          {auditLogs.map((log) => (
            <div
              key={log.id}
              className="px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/10 dark:border-white/10 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div>
                <span className="font-mono font-semibold text-[#0066C5] dark:text-[#4EA3FF] mr-2">
                  [{log.event_type}]
                </span>
                <span className="text-[#0A0D14] dark:text-white">
                  {log.actor_email || "Système"}
                  {log.target_email ? ` → ${log.target_email}` : ""}
                </span>
              </div>
              <span className="font-mono text-[11px] text-[#525866] dark:text-white/55">
                {log.ip_address || "-"} • {new Date(log.created_at).toLocaleString("fr-FR")}
              </span>
            </div>
          ))}
        </div>
      </CivicCard>
    </div>
  );
}
