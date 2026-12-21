"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Laptop,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { fetchMySessions, revokeMySession } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import {
  formatBeninDateTime,
  formatUserAgent,
  getHumanLabel,
  REVOKED_REASON_LABELS,
} from "@/lib/formatters";
import type { UserSessionItem } from "@/lib/types";
import { CivicCard, ConfirmDialog, PillButton, useToast } from "@/components/ui";

export default function SessionsManager() {
  const { logout, logoutAllOthers } = useAuth();
  const { notify } = useToast();

  const [sessions, setSessions] = useState<UserSessionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [pendingSession, setPendingSession] = useState<UserSessionItem | null>(null);
  const [confirmAllOthers, setConfirmAllOthers] = useState(false);

  const loadSessions = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const items = await fetchMySessions();
      setSessions(items);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Impossible de charger vos sessions.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const handleConfirmRevoke = async () => {
    if (!pendingSession) return;
    setBusyId(pendingSession.id);
    setErrorMsg(null);
    setFeedbackMsg(null);
    try {
      if (pendingSession.is_current) {
        setPendingSession(null);
        await logout();
        return;
      }
      await revokeMySession(pendingSession.id);
      const msg = "La session sélectionnée a été révoquée.";
      setFeedbackMsg(msg);
      notify(msg, "success");
      setPendingSession(null);
      await loadSessions();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Échec de révocation de la session.");
      setPendingSession(null);
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmLogoutAllOthers = async () => {
    setBusyId("ALL_OTHERS");
    setErrorMsg(null);
    setFeedbackMsg(null);
    try {
      const count = await logoutAllOthers(true);
      const msg = `${count} autre(s) session(s) fermée(s) avec succès.`;
      setFeedbackMsg(msg);
      notify(msg, "success");
      setConfirmAllOthers(false);
      await loadSessions();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Impossible de révoquer les autres sessions.");
      setConfirmAllOthers(false);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <CivicCard elevated padding="sm" className="w-full p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h3 className="font-editorial text-2xl text-ink">
            Sessions actives &amp; Appareils
          </h3>
          <p className="text-xs text-ink-muted">
            Surveillez et révoquez à distance vos connexions ouvertes (heures du Bénin).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <PillButton
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void loadSessions()}
            disabled={loading}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            <span>Actualiser</span>
          </PillButton>
          <PillButton
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setConfirmAllOthers(true)}
            disabled={busyId === "ALL_OTHERS"}
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Déconnecter les autres appareils</span>
          </PillButton>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-300 flex flex-wrap items-center justify-between gap-2"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </span>
          <PillButton type="button" variant="secondary" size="sm" onClick={() => void loadSessions()}>
            Réessayer
          </PillButton>
        </div>
      )}

      {feedbackMsg && (
        <div className="mb-4 p-3 rounded-xl bg-status-success-bg border border-status-success-border text-xs text-status-success flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="space-y-3" aria-busy="true">
          {[1, 2].map((i) => (
            <div key={i} className="h-20 rounded-2xl bg-black/5 dark:bg-white/5 animate-pulse" />
          ))}
        </div>
      ) : sessions.length === 0 ? (
        <p className="text-xs text-ink-muted py-4 text-center">Aucune session enregistrée.</p>
      ) : (
        <div className="space-y-3">
          {sessions.map((s) => (
            <div
              key={s.id}
              data-testid={`session-row-${s.id}`}
              className="p-4 rounded-2xl bg-card dark:bg-canvas border border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Laptop className="w-4 h-4 text-accent-link shrink-0" aria-hidden="true" />
                  <span className="font-mono tabular-nums text-xs font-semibold text-ink">
                    {s.ip_address || "Adresse IP inconnue"}
                  </span>
                  {s.is_current && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono bg-status-success-bg text-status-success border border-status-success-border">
                      <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                      Session actuelle
                    </span>
                  )}
                  {s.remember_me && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-accent/10 text-accent-link">
                      Mémorisée
                    </span>
                  )}
                  {!s.is_active && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-red-500/10 text-red-700 dark:text-red-400">
                      Révoquée
                      {s.revoked_reason
                        ? ` (${getHumanLabel(REVOKED_REASON_LABELS, s.revoked_reason)})`
                        : ""}
                    </span>
                  )}
                </div>
                <p
                  className="text-xs text-ink-muted truncate"
                  title={s.user_agent || undefined}
                >
                  {formatUserAgent(s.user_agent)}
                </p>
                <p className="text-[11px] font-mono tabular-nums text-ink-subtle">
                  Dernière activité : {formatBeninDateTime(s.last_seen_at)} • Expire le{" "}
                  {formatBeninDateTime(s.expires_at)}
                </p>
              </div>

              {s.is_active && (
                <PillButton
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={busyId === s.id}
                  onClick={() => setPendingSession(s)}
                >
                  <Trash2 className="w-3.5 h-3.5 text-red-700 dark:text-red-400" aria-hidden="true" />
                  <span>{s.is_current ? "Me déconnecter" : "Révoquer"}</span>
                </PillButton>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingSession)}
        danger
        isSubmitting={Boolean(pendingSession && busyId === pendingSession.id)}
        title={pendingSession?.is_current ? "Fermer votre session actuelle ?" : "Révoquer cette session ?"}
        description={
          pendingSession?.is_current
            ? "Vous serez déconnecté de cet appareil et devrez vous reconnecter avec votre code 2FA."
            : `La session ouverte depuis ${pendingSession?.ip_address || "cet appareil"} (${formatUserAgent(pendingSession?.user_agent)}) sera immédiatement fermée.`
        }
        confirmLabel={pendingSession?.is_current ? "Me déconnecter" : "Révoquer"}
        onConfirm={handleConfirmRevoke}
        onCancel={() => setPendingSession(null)}
      />

      <ConfirmDialog
        open={confirmAllOthers}
        danger
        isSubmitting={busyId === "ALL_OTHERS"}
        title="Déconnecter tous les autres appareils ?"
        description="Toutes vos autres sessions actives seront immédiatement fermées. Seule votre session actuelle restera ouverte."
        confirmLabel="Tout déconnecter"
        onConfirm={handleConfirmLogoutAllOthers}
        onCancel={() => setConfirmAllOthers(false)}
      />
    </CivicCard>
  );
}
