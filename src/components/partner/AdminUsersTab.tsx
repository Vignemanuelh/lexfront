"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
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
import {
  AUDIT_EVENT_LABELS,
  formatBeninDateTime,
  formatUserAgent,
  getHumanLabel,
  REVOKED_REASON_LABELS,
  SESSION_STATE_LABELS,
} from "@/lib/formatters";
import type {
  AdminUserItem,
  AuditLogItem,
  UserProfile,
  UserRole,
  UserSessionItem,
} from "@/lib/types";
import {
  CivicCard,
  CivicInput,
  CivicSelect,
  ConfirmDialog,
  PaginationBar,
  PillButton,
  useToast,
} from "@/components/ui";

interface AdminUsersTabProps {
  currentUser: UserProfile;
}

type PendingAdminAction =
  | { kind: "role"; target: AdminUserItem; nextRole: UserRole }
  | { kind: "toggle-active"; target: AdminUserItem }
  | { kind: "reset-password"; target: AdminUserItem }
  | { kind: "revoke-session"; sessionId: string; userId: string; userLabel: string };

const AUDIT_FILTER_OPTIONS = [
  { value: "ALL", label: "Tous les événements" },
  { value: "user_invited", label: "Invitations envoyées" },
  { value: "invitation_accepted", label: "Activations de comptes" },
  { value: "2fa_enrolled", label: "Enrôlements 2FA" },
  { value: "login_success", label: "Connexions réussies" },
  { value: "login_failed", label: "Échecs de connexion" },
  { value: "session_revoked", label: "Révocations de session" },
  { value: "security_settings_updated", label: "Politique de sécurité" },
];

const ROLE_FILTER_OPTIONS = [
  { value: "ALL", label: "Tous les rôles" },
  { value: "super_admin", label: "Super Administrateur" },
  { value: "admin", label: "Administrateur" },
  { value: "partner_jurist", label: "Juriste Partenaire" },
  { value: "auditor", label: "Auditeur" },
];

export default function AdminUsersTab({ currentUser }: AdminUsersTabProps) {
  const { notify } = useToast();
  const isSuperAdmin = currentUser.role === "super_admin";

  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [usersPage, setUsersPage] = useState(1);
  const [usersPageSize, setUsersPageSize] = useState(10);

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteUsername, setInviteUsername] = useState("");
  const [inviteRole, setInviteRole] = useState<UserRole>("partner_jurist");
  const [inviteOrg, setInviteOrg] = useState("");
  const [inviteFullName, setInviteFullName] = useState("");
  const [inviting, setInviting] = useState(false);

  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [devLinkMsg, setDevLinkMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busyActionKey, setBusyActionKey] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAdminAction | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const [inspectedUserId, setInspectedUserId] = useState<string | null>(null);
  const [userSessions, setUserSessions] = useState<UserSessionItem[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);

  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [auditFilter, setAuditFilter] = useState("ALL");
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [logsError, setLogsError] = useState<string | null>(null);
  const [logsPage, setLogsPage] = useState(1);
  const [logsPageSize, setLogsPageSize] = useState(10);

  const loadUsers = useCallback(async () => {
    setLoadingUsers(true);
    setUsersError(null);
    try {
      const data = await fetchAdminUsers(roleFilter, searchQuery);
      setUsers(data);
      setUsersPage(1);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erreur de chargement des comptes.";
      setUsersError(msg);
      setErrorMsg(msg);
    } finally {
      setLoadingUsers(false);
    }
  }, [roleFilter, searchQuery]);

  const loadLogs = useCallback(async () => {
    setLoadingLogs(true);
    setLogsError(null);
    try {
      const logs = await fetchAuditLogs(auditFilter, 100);
      setAuditLogs(logs);
      setLogsPage(1);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erreur de chargement du journal d'audit.";
      setLogsError(msg);
      setErrorMsg(msg);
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

  const paginatedUsers = useMemo(() => {
    const start = (usersPage - 1) * usersPageSize;
    return users.slice(start, start + usersPageSize);
  }, [users, usersPage, usersPageSize]);

  const paginatedLogs = useMemo(() => {
    const start = (logsPage - 1) * logsPageSize;
    return auditLogs.slice(start, start + logsPageSize);
  }, [auditLogs, logsPage, logsPageSize]);

  const creatableRoles: UserRole[] = isSuperAdmin
    ? ["super_admin", "admin", "partner_jurist", "auditor"]
    : ["partner_jurist", "auditor"];

  const creatableRoleOptions = useMemo(
    () => creatableRoles.map((r) => ({ value: r, label: ROLE_LABELS[r] })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isSuperAdmin]
  );

  const canManageTarget = (target: AdminUserItem) => {
    if (isSuperAdmin) return true;
    return target.role === "partner_jurist" || target.role === "auditor";
  };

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
      notify(res.message, "success");
      await Promise.all([loadUsers(), loadLogs()]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Impossible de créer l'invitation.";
      setErrorMsg(msg);
      notify(msg, "error");
    } finally {
      setInviting(false);
    }
  };

  const handleResendInvite = async (target: AdminUserItem) => {
    const key = `invite-${target.id}`;
    setBusyActionKey(key);
    setErrorMsg(null);
    setFeedbackMsg(null);
    setDevLinkMsg(null);
    try {
      const res = await resendAdminUserInvite(target.id);
      setFeedbackMsg(res.message);
      setDevLinkMsg(res.dev_invitation_url ?? null);
      notify(res.message, "success");
      await Promise.all([loadUsers(), loadLogs()]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Impossible de renvoyer l'invitation.";
      setErrorMsg(msg);
      notify(msg, "error");
    } finally {
      setBusyActionKey(null);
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
      const msg = err instanceof Error ? err.message : "Erreur de lecture des sessions.";
      setErrorMsg(msg);
      notify(msg, "error");
    } finally {
      setLoadingSessions(false);
    }
  };

  const executePendingAction = async () => {
    if (!pendingAction) return;
    setConfirmBusy(true);
    setErrorMsg(null);
    setFeedbackMsg(null);
    setDevLinkMsg(null);

    try {
      if (pendingAction.kind === "role") {
        const { target, nextRole } = pendingAction;
        setBusyActionKey(`role-${target.id}`);
        await updateAdminUser(target.id, { role: nextRole });
        const msg = `Rôle de ${target.username} modifié vers ${ROLE_LABELS[nextRole]}.`;
        setFeedbackMsg(msg);
        notify(msg, "success");
        await Promise.all([loadUsers(), loadLogs()]);
      } else if (pendingAction.kind === "toggle-active") {
        const { target } = pendingAction;
        setBusyActionKey(`toggle-${target.id}`);
        await updateAdminUser(target.id, { is_active: !target.is_active });
        const msg = `Compte ${target.username} ${!target.is_active ? "réactivé" : "désactivé"}.`;
        setFeedbackMsg(msg);
        notify(msg, "success");
        await Promise.all([loadUsers(), loadLogs()]);
      } else if (pendingAction.kind === "reset-password") {
        const { target } = pendingAction;
        setBusyActionKey(`reset-${target.id}`);
        const res = await adminSendPasswordReset(target.id);
        setFeedbackMsg(res.message);
        setDevLinkMsg(res.dev_reset_url ?? null);
        notify(res.message, "success");
        await loadLogs();
      } else if (pendingAction.kind === "revoke-session") {
        const { sessionId, userId } = pendingAction;
        setBusyActionKey(`revoke-${sessionId}`);
        await forceRevokeAdminSession(sessionId);
        const msg = "Session révoquée immédiatement.";
        setFeedbackMsg(msg);
        notify(msg, "success");
        const data = await fetchAdminUserSessions(userId, true);
        setUserSessions(data);
        await Promise.all([loadUsers(), loadLogs()]);
      }
      setPendingAction(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Action refusée.";
      setErrorMsg(msg);
      setPendingAction(null);
      notify(msg, "error");
    } finally {
      setConfirmBusy(false);
      setBusyActionKey(null);
    }
  };

  const dialogCopy = useMemo(() => {
    if (!pendingAction) {
      return { title: "", description: "", confirmLabel: "Confirmer", danger: false };
    }
    if (pendingAction.kind === "role") {
      return {
        title: `Modifier le rôle de ${pendingAction.target.username} ?`,
        description: `Le compte passera de « ${ROLE_LABELS[pendingAction.target.role]} » à « ${ROLE_LABELS[pendingAction.nextRole]} ». Ses droits d'accès seront mis à jour immédiatement.`,
        confirmLabel: "Confirmer le changement",
        danger: pendingAction.nextRole === "super_admin" || pendingAction.target.role === "super_admin",
      };
    }
    if (pendingAction.kind === "toggle-active") {
      const disabling = pendingAction.target.is_active;
      return {
        title: disabling
          ? `Désactiver le compte ${pendingAction.target.username} ?`
          : `Réactiver le compte ${pendingAction.target.username} ?`,
        description: disabling
          ? "L'utilisateur ne pourra plus se connecter et ses sessions actives seront révoquées."
          : "L'utilisateur pourra de nouveau accéder au portail partenaire avec son authentification 2FA.",
        confirmLabel: disabling ? "Désactiver le compte" : "Réactiver le compte",
        danger: disabling,
      };
    }
    if (pendingAction.kind === "reset-password") {
      return {
        title: `Envoyer un lien de réinitialisation à ${pendingAction.target.username} ?`,
        description: `Un lien unique et temporaire sera envoyé à ${pendingAction.target.email} pour définir un nouveau mot de passe.`,
        confirmLabel: "Envoyer le lien",
        danger: false,
      };
    }
    return {
      title: `Révoquer la session de ${pendingAction.userLabel} ?`,
      description: "L'appareil associé sera immédiatement déconnecté et devra se réauthentifier.",
      confirmLabel: "Révoquer la session",
      danger: true,
    };
  }, [pendingAction]);

  return (
    <div className="flex flex-col gap-6 w-full">
      {errorMsg && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-300 flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {feedbackMsg && (
        <div
          role="status"
          className="p-3.5 rounded-xl bg-status-success-bg border border-emerald-500/25 text-xs text-status-success space-y-1.5"
        >
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{feedbackMsg}</span>
          </div>
          {devLinkMsg && (
            <p className="font-mono text-[11px] text-ink break-all">
              Lien dev SMTP : {devLinkMsg}
            </p>
          )}
        </div>
      )}

      {/* 1. Inviter un nouveau compte (zéro mot de passe saisi) */}
      <CivicCard elevated>
        <div className="flex items-center gap-2.5 mb-2">
          <UserPlus className="w-5 h-5 text-accent-link shrink-0" aria-hidden="true" />
          <h3 className="font-editorial text-2xl text-ink font-semibold">
            Inviter un collaborateur par e-mail
          </h3>
        </div>
        <p className="text-xs text-ink-muted mb-5">
          Aucun mot de passe n&apos;est créé par l&apos;administrateur. Le compte naît verrouillé
          et le destinataire définit ses coordonnées et son mot de passe via le lien unique envoyé
          par e-mail.
        </p>

        <form
          onSubmit={handleInviteSubmit}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-end"
        >
          <CivicInput
            id="invite-email"
            label="E-mail du nouvel utilisateur"
            type="email"
            required
            fieldSize="form"
            placeholder="prenom.nom@barreau.bj"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
          />
          <CivicInput
            id="invite-username"
            label="Nom d'utilisateur suggéré"
            type="text"
            required
            fieldSize="form"
            placeholder="me.kossi"
            value={inviteUsername}
            onChange={(e) => setInviteUsername(e.target.value)}
          />
          <CivicSelect
            id="invite-role"
            label="Rôle attribué"
            fieldSize="form"
            value={inviteRole}
            onChange={(val) => setInviteRole(val as UserRole)}
            options={creatableRoleOptions}
          />
          <CivicInput
            id="invite-fullname"
            label="Nom complet provisoire"
            type="text"
            fieldSize="form"
            placeholder="Optionnel"
            value={inviteFullName}
            onChange={(e) => setInviteFullName(e.target.value)}
          />
          <CivicInput
            id="invite-org"
            label="Organisation / Cabinet"
            type="text"
            fieldSize="form"
            placeholder="Optionnel"
            value={inviteOrg}
            onChange={(e) => setInviteOrg(e.target.value)}
          />
          <PillButton
            type="submit"
            variant="primary"
            size="md"
            loading={inviting}
            loadingLabel="Envoi..."
            className="w-full h-12"
          >
            <Mail className="w-4 h-4" aria-hidden="true" />
            <span>Créer &amp; Envoyer l&apos;invitation</span>
          </PillButton>
        </form>
      </CivicCard>

      {/* 2. Annuaire des comptes */}
      <CivicCard elevated>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-accent-link shrink-0" aria-hidden="true" />
            <h3 className="font-editorial text-2xl text-ink font-semibold">
              Comptes &amp; Rôles ({users.length})
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <CivicSelect
              label="Filtrer par rôle"
              srOnlyLabel
              fieldSize="filter"
              value={roleFilter}
              onChange={setRoleFilter}
              options={ROLE_FILTER_OPTIONS}
              containerClassName="w-full sm:w-48"
            />
            <CivicInput
              label="Rechercher un compte"
              srOnlyLabel
              type="search"
              fieldSize="filter"
              placeholder="Rechercher e-mail, nom..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              containerClassName="w-full sm:w-52"
            />
            <PillButton
              type="button"
              variant="secondary"
              size="sm"
              aria-label="Actualiser la liste des comptes"
              onClick={() => void loadUsers()}
              className="min-w-11 min-h-11 sm:min-w-10 sm:min-h-10 px-3"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingUsers ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
            </PillButton>
          </div>
        </div>

        {usersError && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-300 flex flex-wrap items-center justify-between gap-2"
          >
            <span>{usersError}</span>
            <PillButton type="button" variant="secondary" size="sm" onClick={() => void loadUsers()}>
              Réessayer
            </PillButton>
          </div>
        )}

        {loadingUsers ? (
          <div className="space-y-3 py-2" aria-busy="true">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-24 rounded-2xl bg-surface-subtle border border-line animate-pulse"
              />
            ))}
          </div>
        ) : paginatedUsers.length === 0 ? (
          <div className="py-8 text-center rounded-2xl bg-surface-subtle border border-line">
            <p className="text-sm text-ink-muted">Aucun compte trouvé pour ces critères.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {paginatedUsers.map((u) => {
              const manageable = canManageTarget(u);
              const rowBusy = busyActionKey?.endsWith(u.id) ?? false;
              return (
                <div
                  key={u.id}
                  data-testid={`admin-user-${u.username}`}
                  className="p-4 rounded-2xl bg-surface-subtle border border-line space-y-3"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-ink">
                          {u.full_name || u.username}
                        </span>
                        <span className="font-mono text-xs text-ink-muted">@{u.username}</span>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-accent/10 text-accent-link border border-accent/20">
                          {ROLE_LABELS[u.role]}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-mono ${
                            u.is_active
                              ? "bg-status-success-bg text-status-success"
                              : "bg-red-500/15 text-red-700 dark:text-red-300"
                          }`}
                        >
                          {u.is_active ? "Actif" : "Désactivé"}
                        </span>
                        {!u.email_verified_at && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-amber-500/15 text-amber-800 dark:text-amber-300">
                            Invitation en attente
                          </span>
                        )}
                        {u.two_factor_confirmed_at && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-status-success-bg text-status-success">
                            2FA activée
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-mono text-ink-muted mt-1 break-all">
                        {u.email}
                        {u.organization ? ` • ${u.organization}` : ""} • Sessions actives :{" "}
                        <span className="tabular-nums">{u.active_sessions_count}</span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {manageable && u.id !== currentUser.id && (
                        <>
                          <CivicSelect
                            label={`Changer le rôle de ${u.username}`}
                            srOnlyLabel
                            fieldSize="filter"
                            disabled={rowBusy}
                            value={u.role}
                            onChange={(next) => {
                              const nextRole = next as UserRole;
                              if (nextRole !== u.role) {
                                setPendingAction({ kind: "role", target: u, nextRole });
                              }
                            }}
                            options={creatableRoleOptions}
                            containerClassName="w-44"
                          />
                          <PillButton
                            type="button"
                            variant={u.is_active ? "danger" : "secondary"}
                            size="sm"
                            disabled={rowBusy}
                            className="min-h-11 sm:min-h-9"
                            onClick={() => setPendingAction({ kind: "toggle-active", target: u })}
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
                          loading={busyActionKey === `invite-${u.id}`}
                          loadingLabel="Envoi..."
                          disabled={rowBusy}
                          className="min-h-11 sm:min-h-9"
                          onClick={() => void handleResendInvite(u)}
                        >
                          <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Renvoyer invitation</span>
                        </PillButton>
                      )}

                      {manageable && u.email_verified_at && (
                        <PillButton
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={rowBusy}
                          className="min-h-11 sm:min-h-9"
                          onClick={() => setPendingAction({ kind: "reset-password", target: u })}
                        >
                          <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Lien reset MDP</span>
                        </PillButton>
                      )}

                      <PillButton
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="min-h-11 sm:min-h-9"
                        onClick={() => void handleInspectSessions(u.id)}
                      >
                        {inspectedUserId === u.id ? "Masquer sessions" : "Voir sessions"}
                      </PillButton>
                    </div>
                  </div>

                  {inspectedUserId === u.id && (
                    <div className="pt-3 border-t border-line space-y-2">
                      {loadingSessions ? (
                        <p className="text-xs text-ink-muted">Chargement des sessions...</p>
                      ) : userSessions.length === 0 ? (
                        <p className="text-xs text-ink-muted">
                          Aucune session enregistrée pour cet utilisateur.
                        </p>
                      ) : (
                        userSessions.map((sess) => {
                          const stateLabel = getHumanLabel(
                            SESSION_STATE_LABELS,
                            sess.session_state,
                            "Inconnu"
                          );
                          const reasonLabel = sess.revoked_reason
                            ? getHumanLabel(REVOKED_REASON_LABELS, sess.revoked_reason)
                            : null;
                          const ipLabel = sess.ip_address || "Adresse IP inconnue";
                          return (
                            <div
                              key={sess.id}
                              className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-card-elevated border border-line text-xs"
                            >
                              <div className="min-w-0 space-y-0.5">
                                <p className="font-medium text-ink" title={sess.user_agent || undefined}>
                                  {formatUserAgent(sess.user_agent)}
                                </p>
                                <p className="font-mono text-[11px] text-ink-muted tabular-nums">
                                  {ipLabel} • {stateLabel}
                                  {!sess.is_active && reasonLabel ? ` (${reasonLabel})` : ""}
                                  {sess.last_seen_at
                                    ? ` • ${formatBeninDateTime(sess.last_seen_at)}`
                                    : ""}
                                </p>
                              </div>
                              {sess.is_active && (
                                <button
                                  type="button"
                                  disabled={busyActionKey === `revoke-${sess.id}`}
                                  onClick={() =>
                                    setPendingAction({
                                      kind: "revoke-session",
                                      sessionId: sess.id,
                                      userId: u.id,
                                      userLabel: u.full_name || u.username,
                                    })
                                  }
                                  className="min-h-11 sm:min-h-9 px-3 rounded-lg inline-flex items-center gap-1.5 text-red-700 dark:text-red-300 hover:bg-red-500/10 font-medium transition-colors cursor-pointer disabled:opacity-50"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Révoquer</span>
                                </button>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {users.length > 0 && (
          <PaginationBar
            page={usersPage}
            pageSize={usersPageSize}
            totalItems={users.length}
            onPageChange={setUsersPage}
            onPageSizeChange={(size) => {
              setUsersPageSize(size);
              setUsersPage(1);
            }}
            label="Pagination des comptes"
            className="mt-4"
          />
        )}
      </CivicCard>

      {/* 3. Journal d'audit sécurité */}
      <CivicCard elevated>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-accent-link shrink-0" aria-hidden="true" />
            <h3 className="font-editorial text-2xl text-ink font-semibold">
              Journal d&apos;audit sécurité ({auditLogs.length})
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <CivicSelect
              label="Filtrer les événements d'audit"
              srOnlyLabel
              fieldSize="filter"
              value={auditFilter}
              onChange={setAuditFilter}
              options={AUDIT_FILTER_OPTIONS}
              containerClassName="w-full sm:w-56"
            />
            <PillButton
              type="button"
              variant="secondary"
              size="sm"
              aria-label="Actualiser le journal d'audit"
              onClick={() => void loadLogs()}
              className="min-w-11 min-h-11 sm:min-w-10 sm:min-h-10 px-3"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingLogs ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
            </PillButton>
          </div>
        </div>

        {logsError && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-300 flex flex-wrap items-center justify-between gap-2"
          >
            <span>{logsError}</span>
            <PillButton type="button" variant="secondary" size="sm" onClick={() => void loadLogs()}>
              Réessayer
            </PillButton>
          </div>
        )}

        {loadingLogs ? (
          <div className="space-y-2" aria-busy="true">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-12 rounded-xl bg-surface-subtle border border-line animate-pulse"
              />
            ))}
          </div>
        ) : paginatedLogs.length === 0 ? (
          <div className="py-8 text-center rounded-2xl bg-surface-subtle border border-line">
            <p className="text-sm text-ink-muted">Aucun événement enregistré pour ce filtre.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {paginatedLogs.map((log) => (
              <div
                key={log.id}
                className="px-3.5 py-2.5 rounded-xl bg-surface-subtle border border-line text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-accent/10 text-accent-link border border-accent/20 shrink-0">
                    {getHumanLabel(AUDIT_EVENT_LABELS, log.event_type)}
                  </span>
                  <span className="text-ink truncate">
                    {log.actor_email || "Automatisme plateforme"}
                    {log.target_email ? ` -> ${log.target_email}` : ""}
                  </span>
                </div>
                <span className="font-mono text-[11px] text-ink-muted tabular-nums shrink-0">
                  {log.ip_address ? `${log.ip_address} • ` : ""}
                  {formatBeninDateTime(log.created_at)}
                </span>
              </div>
            ))}
          </div>
        )}

        {auditLogs.length > 0 && (
          <PaginationBar
            page={logsPage}
            pageSize={logsPageSize}
            totalItems={auditLogs.length}
            onPageChange={setLogsPage}
            onPageSizeChange={(size) => {
              setLogsPageSize(size);
              setLogsPage(1);
            }}
            label="Pagination du journal d'audit"
            className="mt-4"
          />
        )}
      </CivicCard>

      <ConfirmDialog
        open={Boolean(pendingAction)}
        title={dialogCopy.title}
        description={dialogCopy.description}
        confirmLabel={dialogCopy.confirmLabel}
        cancelLabel="Annuler"
        danger={dialogCopy.danger}
        isSubmitting={confirmBusy}
        onConfirm={() => void executePendingAction()}
        onCancel={() => {
          if (!confirmBusy) setPendingAction(null);
        }}
      />
    </div>
  );
}
