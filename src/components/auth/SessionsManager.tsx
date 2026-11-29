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
import type { UserSessionItem } from "@/lib/types";
import { CivicCard, PillButton } from "@/components/ui";

export default function SessionsManager() {
  const { logout, logoutAllOthers } = useAuth();
  const [sessions, setSessions] = useState<UserSessionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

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

  const handleRevoke = async (session: UserSessionItem) => {
    setBusyId(session.id);
    setErrorMsg(null);
    setFeedbackMsg(null);
    try {
      if (session.is_current) {
        await logout();
        return;
      }
      await revokeMySession(session.id);
      setFeedbackMsg("La session sélectionnée a été révoquée.");
      await loadSessions();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Échec de révocation de la session.");
    } finally {
      setBusyId(null);
    }
  };

  const handleLogoutAllOthers = async () => {
    setBusyId("ALL_OTHERS");
    setErrorMsg(null);
    setFeedbackMsg(null);
    try {
      const count = await logoutAllOthers(true);
      setFeedbackMsg(`${count} autre(s) session(s) fermée(s) avec succès.`);
      await loadSessions();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Impossible de révoquer les autres sessions.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <CivicCard elevated className="w-full p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h3 className="font-editorial text-2xl text-[#0A0D14] dark:text-white">
            Sessions actives &amp; Appareils
          </h3>
          <p className="text-xs text-[#525866] dark:text-white/70">
            Surveillez et révoquez à distance vos connexions ouvertes.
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
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Actualiser</span>
          </PillButton>
          <PillButton
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void handleLogoutAllOthers()}
            disabled={busyId === "ALL_OTHERS"}
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Déconnecter les autres appareils</span>
          </PillButton>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {feedbackMsg && (
        <div className="mb-4 p-3 rounded-xl bg-[#10B981]/10 border border-[#10B981]/25 text-xs text-[#10B981] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {loading ? (
        <p className="text-xs text-[#525866] dark:text-white/60 py-4">
          Chargement des sessions en base...
        </p>
      ) : sessions.length === 0 ? (
        <p className="text-xs text-[#525866] dark:text-white/60 py-4">
          Aucune session enregistrée.
        </p>
      ) : (
        <div className="space-y-3">
          {sessions.map((s) => (
            <div
              key={s.id}
              data-testid={`session-row-${s.id}`}
              className="p-4 rounded-2xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/10 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Laptop className="w-4 h-4 text-[#0066C5] dark:text-[#4EA3FF] shrink-0" />
                  <span className="font-mono text-xs font-semibold text-[#0A0D14] dark:text-white">
                    {s.ip_address || "IP inconnue"}
                  </span>
                  {s.is_current && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30">
                      <ShieldCheck className="w-3 h-3" />
                      Session actuelle
                    </span>
                  )}
                  {s.remember_me && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-[#0066C5]/10 text-[#0066C5] dark:text-[#4EA3FF]">
                      Mémorisée
                    </span>
                  )}
                  {!s.is_active && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-red-500/10 text-red-600 dark:text-red-400">
                      Révoquée {s.revoked_reason ? `(${s.revoked_reason})` : ""}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#525866] dark:text-white/70 truncate">
                  {s.user_agent || "Navigateur non renseigné"}
                </p>
                <p className="text-[11px] font-mono text-[#525866] dark:text-white/55">
                  Dernière activité : {new Date(s.last_seen_at).toLocaleString("fr-FR")} • Expire le{" "}
                  {new Date(s.expires_at).toLocaleString("fr-FR")}
                </p>
              </div>

              {s.is_active && (
                <PillButton
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={busyId === s.id}
                  onClick={() => void handleRevoke(s)}
                >
                  <Trash2 className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                  <span>{s.is_current ? "Me déconnecter" : "Révoquer"}</span>
                </PillButton>
              )}
            </div>
          ))}
        </div>
      )}
    </CivicCard>
  );
}
