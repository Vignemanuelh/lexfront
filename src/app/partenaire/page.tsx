"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  BarChart3,
  BookOpen,
  CheckCircle2,
  FileUp,
  Inbox,
  Lock,
  LogOut,
  RefreshCw,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  UserCog,
  Users,
} from "lucide-react";
import {
  fetchPartnerEscalations,
  fetchPartnerMetrics,
  PartnerAuthError,
  updatePartnerEscalation,
  uploadCorpusJson,
} from "@/lib/api";
import {
  canManageCorpus,
  canManageSecuritySettings,
  canManageUsers,
  canWriteEscalations,
  ROLE_LABELS,
  useAuth,
} from "@/lib/auth";
import type { PartnerEscalationItem, PartnerMetrics } from "@/lib/types";
import {
  BeninFlag,
  CivicCard,
  PageContainer,
  PageHeader,
  PillButton,
  VerdictBadge,
} from "@/components/ui";
import SecurityProfileCard from "@/components/auth/SecurityProfileCard";
import SessionsManager from "@/components/auth/SessionsManager";
import AdminUsersTab from "@/components/partner/AdminUsersTab";
import AdminSecuritySettingsTab from "@/components/partner/AdminSecuritySettingsTab";

type PartnerTab =
  | "dossiers"
  | "audit"
  | "corpus"
  | "comptes"
  | "securite"
  | "mon-compte";

const ESCALATION_STATUS_LABELS: Record<PartnerEscalationItem["status"], string> = {
  PENDING: "En attente",
  IN_REVIEW: "En cours d'analyse",
  RESOLVED: "Résolu",
  REJECTED: "Rejeté",
};

export default function PartenairePage() {
  const {
    user,
    isAuthenticated,
    isLoading: authLoading,
    logout,
    refreshSession,
    updateLocalUser,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<PartnerTab>("dossiers");

  // Dossiers d'escalade
  const [escalations, setEscalations] = useState<PartnerEscalationItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [loadingEscalations, setLoadingEscalations] = useState<boolean>(false);
  const [escalationsError, setEscalationsError] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileShowDetail, setMobileShowDetail] = useState<boolean>(false);
  const [draftStatus, setDraftStatus] =
    useState<PartnerEscalationItem["status"]>("IN_REVIEW");
  const [draftJurist, setDraftJurist] = useState<string>("");
  const [draftResponse, setDraftResponse] = useState<string>("");
  const [savingDossier, setSavingDossier] = useState<boolean>(false);
  const [dossierFeedback, setDossierFeedback] = useState<string | null>(null);

  // Métriques d'audit réelles
  const [metrics, setMetrics] = useState<PartnerMetrics | null>(null);
  const [loadingMetrics, setLoadingMetrics] = useState<boolean>(false);
  const [metricsError, setMetricsError] = useState<string | null>(null);

  // Ingestion Corpus réelle
  const [corpusFile, setCorpusFile] = useState<File | null>(null);
  const [uploadingCorpus, setUploadingCorpus] = useState<boolean>(false);
  const [corpusError, setCorpusError] = useState<string | null>(null);
  const [corpusResult, setCorpusResult] = useState<{
    code_name: string;
    official_reference: string;
    total_articles: number;
    created_articles: number;
    updated_articles: number;
  } | null>(null);

  const loadEscalations = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoadingEscalations(true);
    setEscalationsError(null);
    try {
      const items = await fetchPartnerEscalations(statusFilter, searchQuery);
      setEscalations(items);
      if (items.length > 0 && user) {
        const current = items[0];
        setDraftStatus(current.status);
        setDraftJurist(current.assigned_jurist || user.full_name || user.username);
        setDraftResponse(current.jurist_response || "");
      }
    } catch (err) {
      if (err instanceof PartnerAuthError && err.statusCode === 401) {
        await refreshSession();
        return;
      }
      setEscalationsError(
        err instanceof Error ? err.message : "Impossible de charger les dossiers."
      );
    } finally {
      setLoadingEscalations(false);
    }
  }, [isAuthenticated, statusFilter, searchQuery, refreshSession, user]);

  const loadMetrics = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoadingMetrics(true);
    setMetricsError(null);
    try {
      const data = await fetchPartnerMetrics();
      setMetrics(data);
    } catch (err) {
      if (err instanceof PartnerAuthError && err.statusCode === 401) {
        await refreshSession();
        return;
      }
      setMetricsError(
        err instanceof Error ? err.message : "Impossible de charger les indicateurs d'audit."
      );
    } finally {
      setLoadingMetrics(false);
    }
  }, [isAuthenticated, refreshSession]);

  useEffect(() => {
    if (isAuthenticated && user) {
      void loadEscalations();
      void loadMetrics();
    }
  }, [isAuthenticated, user, loadEscalations, loadMetrics]);

  const selectedEscalation =
    escalations.find((e) => e.id === selectedId) || escalations[0] || null;

  useEffect(() => {
    if (selectedEscalation && user) {
      setDraftStatus(selectedEscalation.status);
      setDraftJurist(
        selectedEscalation.assigned_jurist || user.full_name || user.username
      );
      setDraftResponse(selectedEscalation.jurist_response || "");
      setDossierFeedback(null);
    }
  }, [selectedEscalation, user]);

  const handleSaveEscalation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEscalation || !user || !canWriteEscalations(user.role)) return;
    setSavingDossier(true);
    setDossierFeedback(null);
    setEscalationsError(null);
    try {
      const updated = await updatePartnerEscalation(selectedEscalation.id, {
        status: draftStatus,
        assigned_jurist: draftJurist.trim() || user.full_name || user.username,
        jurist_response: draftResponse.trim() || null,
      });
      setEscalations((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setDossierFeedback("Dossier mis à jour et journalisé avec succès.");
      await loadMetrics();
    } catch (err) {
      setEscalationsError(
        err instanceof Error ? err.message : "Erreur lors de la mise à jour du dossier."
      );
    } finally {
      setSavingDossier(false);
    }
  };

  const handleCorpusUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!corpusFile) return;
    setUploadingCorpus(true);
    setCorpusError(null);
    setCorpusResult(null);
    try {
      const res = await uploadCorpusJson(corpusFile);
      setCorpusResult({
        code_name: res.code_name,
        official_reference: res.official_reference,
        total_articles: res.total_articles,
        created_articles: res.created_articles,
        updated_articles: res.updated_articles,
      });
      setCorpusFile(null);
      await loadMetrics();
    } catch (err) {
      setCorpusError(
        err instanceof Error ? err.message : "Échec de l'indexation du corpus JSON."
      );
    } finally {
      setUploadingCorpus(false);
    }
  };

  if (authLoading) {
    return (
      <PageContainer maxWidth="max-w-5xl" className="pb-24 sm:pb-28">
        <PageHeader
          badge="Espace Institutionnel"
          title="Portail Partenaires & Administration"
          subtitle="Vérification de votre session chiffrée en cours..."
        />
        <CivicCard elevated className="w-full max-w-lg p-8 text-center">
          <p className="text-sm text-[#525866] dark:text-white/70">
            Chargement de votre espace sécurisé...
          </p>
        </CivicCard>
      </PageContainer>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <PageContainer maxWidth="max-w-4xl" className="pb-24 sm:pb-28">
        <PageHeader
          badge="Accès Restreint — RBAC & 2FA"
          title="Espace Partenaire & Juristes"
          subtitle="Connectez-vous avec votre compte personnel sécurisé par double authentification pour traiter les escalades citoyennes et consulter les indicateurs."
        />

        <CivicCard elevated className="w-full max-w-lg p-6 sm:p-8 flex flex-col items-center text-center gap-5">
          <div className="w-12 h-12 rounded-2xl bg-[#0066C5]/10 text-[#0066C5] dark:text-[#4EA3FF] flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-editorial text-2xl text-[#0A0D14] dark:text-white mb-2">
              Authentification requise
            </h2>
            <p className="text-sm text-[#525866] dark:text-white/70 leading-relaxed">
              L&apos;accès par clé partagée statique a été remplacé par des comptes nominatifs
              (Super Admin, Admin, Juriste Partenaire, Auditeur) avec sessions chiffrées en base et
              vérification en deux étapes.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 w-full">
            <PillButton href="/login?next=/partenaire" variant="primary" size="lg">
              <ShieldCheck className="w-4 h-4" />
              <span>Se connecter</span>
            </PillButton>
            <PillButton href="/reset-password" variant="secondary" size="md">
              Mot de passe oublié ?
            </PillButton>
          </div>
        </CivicCard>
      </PageContainer>
    );
  }

  const canWrite = canWriteEscalations(user.role);
  const showCorpusTab = canManageCorpus(user.role);
  const showUsersTab = canManageUsers(user.role);
  const showSecurityTab = canManageSecuritySettings(user.role);

  const tabs: { id: PartnerTab; label: string; icon: React.ReactNode }[] = [
    { id: "dossiers", label: "Dossiers & Escalades", icon: <Inbox className="w-4 h-4" /> },
    { id: "audit", label: "Audit & Métriques", icon: <BarChart3 className="w-4 h-4" /> },
    ...(showCorpusTab
      ? [{ id: "corpus" as const, label: "Corpus & Ingestion", icon: <BookOpen className="w-4 h-4" /> }]
      : []),
    ...(showUsersTab
      ? [{ id: "comptes" as const, label: "Comptes & Audit", icon: <Users className="w-4 h-4" /> }]
      : []),
    ...(showSecurityTab
      ? [
          {
            id: "securite" as const,
            label: "Sécurité & Paramètres",
            icon: <SlidersHorizontal className="w-4 h-4" />,
          },
        ]
      : []),
    { id: "mon-compte", label: "Mon Compte & Sessions", icon: <UserCog className="w-4 h-4" /> },
  ];

  return (
    <PageContainer maxWidth="max-w-6xl" className="pb-24 sm:pb-28">
      <PageHeader
        badge="Permanence Juridique & Gouvernance LexBénin"
        title="Espace Partenaire"
        subtitle="Traitement des zones grises du Code du numérique, audit RAG en temps réel et gestion des habilitations."
      />

      {/* Bandeau d'identité et déconnexion */}
      <CivicCard elevated className="w-full p-4 sm:p-5 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <BeninFlag />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-sm text-[#0A0D14] dark:text-white truncate">
                {user.full_name || user.username}
              </span>
              <span
                data-testid="partner-role-badge"
                className="px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-[#0066C5]/10 text-[#0066C5] dark:text-[#4EA3FF] border border-[#0066C5]/20"
              >
                {ROLE_LABELS[user.role]}
              </span>
            </div>
            <p className="text-xs font-mono text-[#525866] dark:text-white/65 truncate">
              {user.email}
              {user.organization ? ` • ${user.organization}` : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <PillButton
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void logout()}
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Déconnexion</span>
          </PillButton>
        </div>
      </CivicCard>

      {user.role === "auditor" && (
        <div
          data-testid="auditor-readonly-banner"
          className="w-full mb-6 px-4 py-3 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2"
        >
          <Lock className="w-4 h-4 shrink-0" />
          <span>
            Mode Auditeur (lecture seule) : vous pouvez consulter les dossiers, les métriques et
            gérer vos propres sessions sans modifier les dossiers citoyens ni le corpus.
          </span>
        </div>
      )}

      {/* Navigation par onglets */}
      <nav
        aria-label="Sections espace partenaire"
        className="w-full flex flex-wrap items-center gap-2 mb-6"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <PillButton
              key={tab.id}
              type="button"
              variant={isActive ? "primary" : "secondary"}
              size="sm"
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </PillButton>
          );
        })}
      </nav>

      {/* ONGLET 1 : DOSSIERS & ESCALADES */}
      {activeTab === "dossiers" && (
        <div className="w-full space-y-4">
          <CivicCard elevated className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <select
                aria-label="Filtrer par statut"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
              >
                <option value="ALL">Tous les statuts</option>
                <option value="PENDING">En attente</option>
                <option value="IN_REVIEW">En cours d&apos;analyse</option>
                <option value="RESOLVED">Résolu</option>
                <option value="REJECTED">Rejeté</option>
              </select>
              <input
                type="search"
                placeholder="Rechercher référence, question, contact..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 min-w-[200px] px-3.5 py-2 text-xs rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
              />
            </div>
            <PillButton
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => void loadEscalations()}
              disabled={loadingEscalations}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingEscalations ? "animate-spin" : ""}`} />
              <span>Actualiser</span>
            </PillButton>
          </CivicCard>

          {escalationsError && (
            <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{escalationsError}</span>
            </div>
          )}

          {loadingEscalations ? (
            <CivicCard elevated className="p-8 text-center">
              <p className="text-xs text-[#525866] dark:text-white/70">
                Chargement des dossiers d&apos;escalade...
              </p>
            </CivicCard>
          ) : escalations.length === 0 ? (
            <CivicCard elevated className="p-8 text-center">
              <p className="text-sm text-[#525866] dark:text-white/70">
                Aucun dossier d&apos;escalade pour ces critères.
              </p>
            </CivicCard>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div
                className={`lg:col-span-5 space-y-3 ${
                  mobileShowDetail ? "hidden lg:block" : "block"
                }`}
              >
                {escalations.map((item) => {
                  const isSelected = selectedEscalation?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(item.id);
                        setMobileShowDetail(true);
                      }}
                      className={`w-full text-left p-4 rounded-2xl border transition-all ${
                        isSelected
                          ? "bg-[#0066C5]/10 border-[#0066C5]/40"
                          : "bg-white dark:bg-[#0F1217] border-black/10 dark:border-white/10 hover:border-[#0066C5]/30"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="font-mono text-xs font-semibold text-[#0066C5] dark:text-[#4EA3FF]">
                          {item.reference_number}
                        </span>
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-[#0A0D14] dark:text-white">
                          {ESCALATION_STATUS_LABELS[item.status]}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-[#0A0D14] dark:text-white line-clamp-2 mb-1">
                        {item.question_summary}
                      </p>
                      <p className="text-[11px] font-mono text-[#525866] dark:text-white/60">
                        {item.citizen_contact} •{" "}
                        {new Date(item.created_at).toLocaleDateString("fr-FR")}
                      </p>
                    </button>
                  );
                })}
              </div>

              {selectedEscalation && (
                <CivicCard
                  elevated
                  className={`lg:col-span-7 p-6 space-y-4 ${
                    mobileShowDetail ? "block" : "hidden lg:block"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setMobileShowDetail(false)}
                    className="lg:hidden inline-flex items-center gap-1.5 text-xs font-semibold text-[#0066C5] dark:text-[#4EA3FF] hover:underline"
                  >
                    ← Retour à la liste des dossiers
                  </button>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-black/10 dark:border-white/10">
                    <div>
                      <span className="font-mono text-xs text-[#0066C5] dark:text-[#4EA3FF]">
                        {selectedEscalation.reference_number}
                      </span>
                      <h3 className="font-editorial text-2xl text-[#0A0D14] dark:text-white">
                        Détail du dossier citoyen
                      </h3>
                    </div>
                    <span className="font-mono text-xs px-2.5 py-1 rounded-full bg-black/5 dark:bg-white/10 text-[#0A0D14] dark:text-white">
                      Motif : {selectedEscalation.reason}
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <p className="text-[#525866] dark:text-white/70">
                      <strong className="text-[#0A0D14] dark:text-white">Contact citoyen :</strong>{" "}
                      <span className="font-mono">{selectedEscalation.citizen_contact}</span>
                    </p>
                    <p className="text-[#0A0D14] dark:text-white leading-relaxed p-3.5 rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/10 dark:border-white/10">
                      {selectedEscalation.question_summary}
                    </p>
                  </div>

                  {selectedEscalation.interaction_context && (
                    <div className="p-4 rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/10 dark:border-white/10 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#0A0D14] dark:text-white">
                          Analyse RAG initiale
                        </span>
                        {selectedEscalation.interaction_context.statut_legal && (
                          <VerdictBadge
                            status={selectedEscalation.interaction_context.statut_legal}
                            size="sm"
                          />
                        )}
                      </div>
                      {selectedEscalation.interaction_context.articles_cites && (
                        <p className="text-[11px] font-mono text-[#0066C5] dark:text-[#4EA3FF]">
                          Articles :{" "}
                          {selectedEscalation.interaction_context.articles_cites.join(", ") ||
                            "Aucun"}
                        </p>
                      )}
                      {selectedEscalation.interaction_context.explication_vulgarisee && (
                        <p className="text-xs text-[#525866] dark:text-white/75 leading-relaxed">
                          {selectedEscalation.interaction_context.explication_vulgarisee}
                        </p>
                      )}
                    </div>
                  )}

                  {dossierFeedback && (
                    <div className="p-3 rounded-xl bg-[#10B981]/10 border border-[#10B981]/25 text-xs text-[#10B981] flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{dossierFeedback}</span>
                    </div>
                  )}

                  {canWrite ? (
                    <form onSubmit={handleSaveEscalation} className="space-y-3 pt-2">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor="dossier-status"
                            className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1"
                          >
                            Statut du dossier
                          </label>
                          <select
                            id="dossier-status"
                            value={draftStatus}
                            onChange={(e) =>
                              setDraftStatus(e.target.value as PartnerEscalationItem["status"])
                            }
                            className="w-full px-3 py-2 text-xs rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
                          >
                            <option value="PENDING">En attente</option>
                            <option value="IN_REVIEW">En cours d&apos;analyse</option>
                            <option value="RESOLVED">Résolu</option>
                            <option value="REJECTED">Rejeté</option>
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor="dossier-jurist"
                            className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1"
                          >
                            Juriste assigné
                          </label>
                          <input
                            id="dossier-jurist"
                            type="text"
                            value={draftJurist}
                            onChange={(e) => setDraftJurist(e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="dossier-response"
                          className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1"
                        >
                          Avis juridique / Recommandation
                        </label>
                        <textarea
                          id="dossier-response"
                          rows={4}
                          value={draftResponse}
                          onChange={(e) => setDraftResponse(e.target.value)}
                          placeholder="Rédigez la qualification juridique et les démarches recommandées..."
                          className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
                        />
                      </div>

                      <PillButton type="submit" variant="primary" size="md" disabled={savingDossier}>
                        <Send className="w-4 h-4" />
                        <span>{savingDossier ? "Enregistrement..." : "Enregistrer la décision"}</span>
                      </PillButton>
                    </form>
                  ) : (
                    <div className="p-3.5 rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/10 dark:border-white/10 text-xs space-y-1">
                      <p className="font-semibold text-[#0A0D14] dark:text-white">
                        Avis juridique (lecture seule)
                      </p>
                      <p className="text-[#525866] dark:text-white/70">
                        Juriste assigné : {selectedEscalation.assigned_jurist || "Non assigné"}
                      </p>
                      <p className="text-[#525866] dark:text-white/75">
                        {selectedEscalation.jurist_response || "Aucune réponse rédigée pour le moment."}
                      </p>
                    </div>
                  )}
                </CivicCard>
              )}
            </div>
          )}
        </div>
      )}

      {/* ONGLET 2 : AUDIT & MÉTRIQUES */}
      {activeTab === "audit" && (
        <div className="w-full space-y-4">
          {metricsError && (
            <CivicCard elevated className="p-4 flex items-center justify-between gap-3 border-red-500/30">
              <span className="text-xs text-red-700 dark:text-red-300">{metricsError}</span>
              <PillButton type="button" variant="secondary" size="sm" onClick={() => void loadMetrics()}>
                Réessayer
              </PillButton>
            </CivicCard>
          )}

          {loadingMetrics && !metrics ? (
            <CivicCard elevated className="p-8 text-center">
              <p className="text-xs text-[#525866] dark:text-white/70">
                Calcul des indicateurs depuis la base PostgreSQL...
              </p>
            </CivicCard>
          ) : metrics ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <CivicCard elevated className="p-5">
                <p className="text-xs text-[#525866] dark:text-white/65">Total escalades</p>
                <p className="font-editorial text-4xl text-[#0A0D14] dark:text-white mt-1">
                  {metrics.total_escalations}
                </p>
                <p className="text-[11px] font-mono text-[#525866] dark:text-white/60 mt-1">
                  En attente : {metrics.pending_escalations} • En cours : {metrics.in_review_escalations}
                </p>
              </CivicCard>

              <CivicCard elevated className="p-5">
                <p className="text-xs text-[#525866] dark:text-white/65">Dossiers résolus</p>
                <p className="font-editorial text-4xl text-[#10B981] mt-1">
                  {metrics.resolved_escalations}
                </p>
                <p className="text-[11px] font-mono text-[#525866] dark:text-white/60 mt-1">
                  SLA moyen : {metrics.average_sla_hours.toFixed(1)} h
                </p>
              </CivicCard>

              <CivicCard elevated className="p-5">
                <p className="text-xs text-[#525866] dark:text-white/65">Vérification citations</p>
                <p className="font-editorial text-4xl text-[#0066C5] dark:text-[#4EA3FF] mt-1">
                  {metrics.zero_hallucination_rate.toFixed(1)}%
                </p>
                <p className="text-[11px] font-mono text-[#525866] dark:text-white/60 mt-1">
                  Taux zones grises : {metrics.escalation_rate.toFixed(1)}%
                </p>
              </CivicCard>

              <CivicCard elevated className="p-5">
                <p className="text-xs text-[#525866] dark:text-white/65">Articles indexés</p>
                <p className="font-editorial text-4xl text-[#0A0D14] dark:text-white mt-1">
                  {metrics.total_indexed_articles ?? 0}
                </p>
                <p className="text-[11px] font-mono text-[#525866] dark:text-white/60 mt-1 truncate">
                  {metrics.active_law_reference || "Aucune loi active"}
                </p>
              </CivicCard>
            </div>
          ) : null}
        </div>
      )}

      {/* ONGLET 3 : CORPUS & INGESTION (admin / super_admin uniquement) */}
      {activeTab === "corpus" && showCorpusTab && (
        <CivicCard elevated className="w-full p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <FileUp className="w-5 h-5 text-[#0066C5] dark:text-[#4EA3FF]" />
            <h3 className="font-editorial text-2xl text-[#0A0D14] dark:text-white">
              Ingestion &amp; Mise à jour du Corpus Législatif
            </h3>
          </div>
          <p className="text-xs text-[#525866] dark:text-white/70">
            Importez le fichier JSON structuré du Code du numérique du Bénin pour mettre à jour
            les articles et leurs embeddings vectoriels. Référence active :{" "}
            <strong className="font-mono text-[#0A0D14] dark:text-white">
              {metrics?.active_law_reference || "Non chargée"}
            </strong>{" "}
            ({metrics?.total_indexed_articles ?? 0} articles).
          </p>

          {corpusError && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-300">
              {corpusError}
            </div>
          )}

          {corpusResult && (
            <div className="p-4 rounded-xl bg-[#10B981]/10 border border-[#10B981]/25 text-xs text-[#0A0D14] dark:text-white space-y-1">
              <p className="font-semibold text-[#10B981]">
                Corpus indexé avec succès : {corpusResult.code_name}
              </p>
              <p className="font-mono">
                Référence : {corpusResult.official_reference} • Total : {corpusResult.total_articles}{" "}
                articles (créés : {corpusResult.created_articles}, mis à jour :{" "}
                {corpusResult.updated_articles})
              </p>
            </div>
          )}

          <form onSubmit={handleCorpusUpload} className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <input
              type="file"
              accept=".json,application/json"
              aria-label="Fichier JSON du corpus"
              onChange={(e) => setCorpusFile(e.target.files?.[0] || null)}
              className="text-xs text-[#0A0D14] dark:text-white file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-[#0066C5]/10 file:text-[#0066C5] dark:file:text-[#4EA3FF]"
            />
            <PillButton
              type="submit"
              variant="primary"
              size="md"
              disabled={!corpusFile || uploadingCorpus}
            >
              <FileUp className="w-4 h-4" />
              <span>{uploadingCorpus ? "Indexation..." : "Importer et indexer le JSON"}</span>
            </PillButton>
          </form>
        </CivicCard>
      )}

      {/* ONGLET 4 : COMPTES & AUDIT (admin / super_admin) */}
      {activeTab === "comptes" && showUsersTab && <AdminUsersTab currentUser={user} />}

      {/* ONGLET 5 : SÉCURITÉ & PARAMÈTRES (super_admin uniquement) */}
      {activeTab === "securite" && showSecurityTab && <AdminSecuritySettingsTab />}

      {/* ONGLET 6 : MON COMPTE & SESSIONS (tous les rôles) */}
      {activeTab === "mon-compte" && (
        <div className="w-full space-y-6">
          <SecurityProfileCard user={user} onUserUpdated={updateLocalUser} />
          <SessionsManager />
        </div>
      )}
    </PageContainer>
  );
}
