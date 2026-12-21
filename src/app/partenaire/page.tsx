"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  FileUp,
  Inbox,
  Lock,
  LogOut,
  BarChart3,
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
import {
  ESCALATION_REASON_LABELS,
  ESCALATION_STATUS_LABELS,
  formatBeninDateTime,
  getHumanLabel,
} from "@/lib/formatters";
import type { PartnerEscalationItem, PartnerMetrics } from "@/lib/types";
import {
  BeninFlag,
  CivicCard,
  CivicInput,
  CivicSelect,
  CivicTextarea,
  ConfirmDialog,
  PageContainer,
  PageHeader,
  PaginationBar,
  PillButton,
  StatCard,
  VerdictBadge,
  useToast,
} from "@/components/ui";
import SecurityProfileCard from "@/components/auth/SecurityProfileCard";
import SessionsManager from "@/components/auth/SessionsManager";
import AdminUsersTab from "@/components/partner/AdminUsersTab";
import AdminSecuritySettingsTab from "@/components/partner/AdminSecuritySettingsTab";
import PartnerMobileNav, { type PartnerNavTabItem } from "@/components/partner/PartnerMobileNav";

type PartnerTab =
  | "dossiers"
  | "audit"
  | "corpus"
  | "comptes"
  | "securite"
  | "mon-compte";

const STATUS_FILTER_OPTIONS = [
  { value: "ALL", label: "Tous les statuts" },
  { value: "PENDING", label: "En attente" },
  { value: "IN_REVIEW", label: "En cours d'analyse" },
  { value: "RESOLVED", label: "Résolu" },
  { value: "REJECTED", label: "Rejeté" },
];

const DOSSIER_STATUS_OPTIONS = [
  { value: "PENDING", label: "En attente" },
  { value: "IN_REVIEW", label: "En cours d'analyse" },
  { value: "RESOLVED", label: "Résolu" },
  { value: "REJECTED", label: "Rejeté" },
];

export default function PartenairePage() {
  const { notify } = useToast();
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
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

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
  const [confirmCorpusOpen, setConfirmCorpusOpen] = useState<boolean>(false);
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
      setPage(1);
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

  // Réinitialiser l'onglet actif si le rôle utilisateur change et retire l'accès à l'onglet courant
  useEffect(() => {
    if (!user) return;
    if (activeTab === "corpus" && !canManageCorpus(user.role)) setActiveTab("dossiers");
    else if (activeTab === "comptes" && !canManageUsers(user.role)) setActiveTab("dossiers");
    else if (activeTab === "securite" && !canManageSecuritySettings(user.role)) {
      setActiveTab("dossiers");
    }
  }, [user, activeTab]);

  const paginatedEscalations = useMemo(() => {
    const start = (page - 1) * pageSize;
    return escalations.slice(start, start + pageSize);
  }, [escalations, page, pageSize]);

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
      const msg = "Dossier mis à jour et journalisé avec succès.";
      setDossierFeedback(msg);
      notify(msg, "success");
      await loadMetrics();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Erreur lors de la mise à jour du dossier.";
      setEscalationsError(msg);
      notify(msg, "error");
    } finally {
      setSavingDossier(false);
    }
  };

  const handleRequestCorpusUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!corpusFile) return;
    setCorpusError(null);
    setConfirmCorpusOpen(true);
  };

  const executeCorpusUpload = async () => {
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
      setConfirmCorpusOpen(false);
      notify(`Corpus indexé : ${res.total_articles} articles.`, "success");
      await loadMetrics();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Échec de l'indexation du corpus JSON.";
      setCorpusError(msg);
      setConfirmCorpusOpen(false);
      notify(msg, "error");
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
        <CivicCard elevated className="w-full max-w-lg text-center space-y-3">
          <div className="h-4 w-48 mx-auto rounded bg-surface-subtle animate-pulse" />
          <p className="text-sm text-ink-muted">Chargement de votre espace sécurisé...</p>
        </CivicCard>
      </PageContainer>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <PageContainer maxWidth="max-w-4xl" className="pb-24 sm:pb-28">
        <PageHeader
          badge="Accès Restreint · RBAC & 2FA"
          title="Espace Partenaire & Juristes"
          subtitle="Connectez-vous avec votre compte personnel sécurisé par double authentification pour traiter les escalades citoyennes et consulter les indicateurs."
        />

        <CivicCard elevated className="w-full max-w-lg flex flex-col items-center text-center gap-5">
          <div className="w-12 h-12 rounded-2xl bg-accent/10 text-accent-link flex items-center justify-center">
            <Lock className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-editorial text-2xl text-ink font-semibold mb-2">
              Authentification requise
            </h2>
            <p className="text-sm text-ink-muted leading-relaxed">
              L&apos;accès par clé partagée statique a été remplacé par des comptes nominatifs
              (Super Admin, Admin, Juriste Partenaire, Auditeur) avec sessions chiffrées en base et
              vérification en deux étapes.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 w-full">
            <PillButton href="/login?next=/partenaire" variant="primary" size="lg">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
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

  const tabs: PartnerNavTabItem<PartnerTab>[] = [
    {
      id: "dossiers",
      label: "Dossiers & Escalades",
      shortLabel: "Dossiers",
      icon: <Inbox className="w-4 h-4" aria-hidden="true" />,
    },
    {
      id: "audit",
      label: "Audit & Métriques",
      shortLabel: "Audit",
      icon: <BarChart3 className="w-4 h-4" aria-hidden="true" />,
    },
    ...(showCorpusTab
      ? [
          {
            id: "corpus" as const,
            label: "Corpus & Ingestion",
            shortLabel: "Corpus",
            icon: <BookOpen className="w-4 h-4" aria-hidden="true" />,
          },
        ]
      : []),
    ...(showUsersTab
      ? [
          {
            id: "comptes" as const,
            label: "Comptes & Audit",
            shortLabel: "Comptes",
            icon: <Users className="w-4 h-4" aria-hidden="true" />,
          },
        ]
      : []),
    ...(showSecurityTab
      ? [
          {
            id: "securite" as const,
            label: "Sécurité & Paramètres",
            shortLabel: "Sécurité",
            icon: <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />,
          },
        ]
      : []),
    {
      id: "mon-compte",
      label: "Mon Compte & Sessions",
      shortLabel: "Compte",
      icon: <UserCog className="w-4 h-4" aria-hidden="true" />,
    },
  ];

  return (
    <PageContainer
      maxWidth="max-w-6xl"
      className="pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-28"
    >
      <PageHeader
        badge="Permanence Juridique & Gouvernance LexBénin"
        title="Espace Partenaire"
        subtitle="Traitement des zones grises du Code du numérique, audit en temps réel et gestion des habilitations."
      />

      {/* Bandeau d'identité et déconnexion */}
      <CivicCard
        elevated
        padding="sm"
        className="w-full mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3 min-w-0">
          <BeninFlag />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-sm text-ink truncate">
                {user.full_name || user.username}
              </span>
              <span
                data-testid="partner-role-badge"
                className="px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-accent/10 text-accent-link border border-accent/20"
              >
                {ROLE_LABELS[user.role]}
              </span>
            </div>
            <p className="text-xs font-mono text-ink-muted truncate">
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
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Déconnexion</span>
          </PillButton>
        </div>
      </CivicCard>

      {user.role === "auditor" && (
        <div
          data-testid="auditor-readonly-banner"
          className="w-full mb-6 px-4 py-3 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2"
        >
          <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            Mode Auditeur (lecture seule) : vous pouvez consulter les dossiers, les métriques et
            gérer vos propres sessions sans modifier les dossiers citoyens ni le corpus.
          </span>
        </div>
      )}

      {/* Navigation par onglets (bureau / tablette) */}
      <div
        role="tablist"
        aria-label="Sections espace partenaire"
        className="hidden md:flex w-full flex-wrap items-center gap-2 mb-6"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <PillButton
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`panel-${tab.id}`}
              id={`tab-${tab.id}`}
              variant={isActive ? "primary" : "secondary"}
              size="sm"
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </PillButton>
          );
        })}
      </div>

      {/* Navigation basse mobile RBAC */}
      <PartnerMobileNav
        tabs={tabs}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
      />

      {/* ONGLET 1 : DOSSIERS & ESCALADES */}
      {activeTab === "dossiers" && (
        <div
          id="panel-dossiers"
          role="tabpanel"
          aria-labelledby="tab-dossiers"
          className="w-full space-y-4"
        >
          <CivicCard
            elevated
            padding="sm"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 flex-1">
              <CivicSelect
                label="Filtrer par statut"
                srOnlyLabel
                fieldSize="filter"
                value={statusFilter}
                onChange={setStatusFilter}
                options={STATUS_FILTER_OPTIONS}
                containerClassName="w-full sm:w-52"
              />
              <CivicInput
                label="Rechercher un dossier"
                srOnlyLabel
                type="search"
                fieldSize="filter"
                placeholder="Rechercher référence, question, contact..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                containerClassName="flex-1 min-w-[200px]"
              />
            </div>
            <PillButton
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => void loadEscalations()}
              disabled={loadingEscalations}
              className="self-start sm:self-auto"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingEscalations ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>Actualiser</span>
            </PillButton>
          </CivicCard>

          {escalationsError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-300 flex flex-wrap items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{escalationsError}</span>
              </div>
              <PillButton
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => void loadEscalations()}
              >
                Réessayer
              </PillButton>
            </div>
          )}

          {loadingEscalations ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" aria-busy="true">
              <div className="lg:col-span-5 space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-24 rounded-2xl bg-card border border-line animate-pulse"
                  />
                ))}
              </div>
              <div className="hidden lg:block lg:col-span-7 h-72 rounded-2xl bg-card border border-line animate-pulse" />
            </div>
          ) : escalations.length === 0 ? (
            <CivicCard elevated className="text-center">
              <p className="text-sm text-ink-muted">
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
                {paginatedEscalations.map((item) => {
                  const isSelected = selectedEscalation?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(item.id);
                        setMobileShowDetail(true);
                      }}
                      className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                        isSelected
                          ? "bg-accent/10 border-accent/40 shadow-xs"
                          : "bg-card border-line hover:border-accent/30"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="font-mono text-xs font-semibold text-accent-link">
                          {item.reference_number}
                        </span>
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-surface-subtle text-ink border border-line">
                          {getHumanLabel(ESCALATION_STATUS_LABELS, item.status)}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-ink line-clamp-2 mb-1">
                        {item.question_summary}
                      </p>
                      <p className="text-[11px] font-mono text-ink-muted tabular-nums">
                        {item.citizen_contact} • {formatBeninDateTime(item.created_at)}
                      </p>
                    </button>
                  );
                })}

                <PaginationBar
                  page={page}
                  pageSize={pageSize}
                  totalItems={escalations.length}
                  onPageChange={setPage}
                  onPageSizeChange={(size) => {
                    setPageSize(size);
                    setPage(1);
                  }}
                  label="Pagination des dossiers"
                />
              </div>

              {selectedEscalation && (
                <CivicCard
                  elevated
                  className={`lg:col-span-7 lg:sticky lg:top-24 lg:self-start space-y-4 ${
                    mobileShowDetail ? "block" : "hidden lg:block"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setMobileShowDetail(false)}
                    className="lg:hidden inline-flex items-center gap-1.5 min-h-11 text-xs font-semibold text-accent-link hover:underline cursor-pointer"
                  >
                    ← Retour à la liste des dossiers
                  </button>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line">
                    <div>
                      <span className="font-mono text-xs text-accent-link">
                        {selectedEscalation.reference_number}
                      </span>
                      <h3 className="font-editorial text-2xl text-ink font-semibold">
                        Détail du dossier citoyen
                      </h3>
                    </div>
                    <span className="font-sans text-xs font-medium px-2.5 py-1 rounded-full bg-surface-subtle border border-line text-ink">
                      {getHumanLabel(ESCALATION_REASON_LABELS, selectedEscalation.reason)}
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <p className="text-ink-muted">
                      <strong className="text-ink">Contact citoyen :</strong>{" "}
                      <span className="font-mono">{selectedEscalation.citizen_contact}</span>
                    </p>
                    <p className="text-ink leading-relaxed p-3.5 rounded-xl bg-surface-subtle border border-line">
                      {selectedEscalation.question_summary}
                    </p>
                  </div>

                  {selectedEscalation.interaction_context && (
                    <div className="p-4 rounded-xl bg-surface-subtle border border-line space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-ink">
                          Analyse initiale de l&apos;assistant
                        </span>
                        {selectedEscalation.interaction_context.statut_legal && (
                          <VerdictBadge
                            status={selectedEscalation.interaction_context.statut_legal}
                            size="sm"
                          />
                        )}
                      </div>
                      {selectedEscalation.interaction_context.articles_cites && (
                        <p className="text-[11px] font-mono text-accent-link">
                          Articles :{" "}
                          {selectedEscalation.interaction_context.articles_cites.join(", ") ||
                            "Aucun"}
                        </p>
                      )}
                      {selectedEscalation.interaction_context.explication_vulgarisee && (
                        <p className="text-xs text-ink-muted leading-relaxed">
                          {selectedEscalation.interaction_context.explication_vulgarisee}
                        </p>
                      )}
                    </div>
                  )}

                  {dossierFeedback && (
                    <div
                      role="status"
                      className="p-3 rounded-xl bg-status-success-bg border border-emerald-500/25 text-xs text-status-success flex items-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{dossierFeedback}</span>
                    </div>
                  )}

                  {canWrite ? (
                    <form onSubmit={handleSaveEscalation} className="space-y-4 pt-2">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                        <CivicSelect
                          id="dossier-status"
                          label="Statut du dossier"
                          fieldSize="form"
                          value={draftStatus}
                          onChange={(val) =>
                            setDraftStatus(val as PartnerEscalationItem["status"])
                          }
                          options={DOSSIER_STATUS_OPTIONS}
                        />

                        <CivicInput
                          id="dossier-jurist"
                          label="Juriste assigné"
                          type="text"
                          fieldSize="form"
                          value={draftJurist}
                          onChange={(e) => setDraftJurist(e.target.value)}
                        />
                      </div>

                      <CivicTextarea
                        id="dossier-response"
                        label="Avis juridique / Recommandation"
                        rows={4}
                        value={draftResponse}
                        onChange={(e) => setDraftResponse(e.target.value)}
                        placeholder="Rédigez la qualification juridique et les démarches recommandées..."
                      />

                      <PillButton
                        type="submit"
                        variant="primary"
                        size="md"
                        loading={savingDossier}
                        loadingLabel="Enregistrement..."
                      >
                        <Send className="w-4 h-4" aria-hidden="true" />
                        <span>Enregistrer la décision</span>
                      </PillButton>
                    </form>
                  ) : (
                    <div className="p-3.5 rounded-xl bg-surface-subtle border border-line text-xs space-y-1">
                      <p className="font-semibold text-ink">Avis juridique (lecture seule)</p>
                      <p className="text-ink-muted">
                        Juriste assigné : {selectedEscalation.assigned_jurist || "Non assigné"}
                      </p>
                      <p className="text-ink-muted">
                        {selectedEscalation.jurist_response ||
                          "Aucune réponse rédigée pour le moment."}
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
        <div
          id="panel-audit"
          role="tabpanel"
          aria-labelledby="tab-audit"
          className="w-full space-y-4"
        >
          {metricsError && (
            <CivicCard
              elevated
              padding="sm"
              className="flex flex-wrap items-center justify-between gap-3 border-red-500/30"
            >
              <span className="text-xs text-red-700 dark:text-red-300">{metricsError}</span>
              <PillButton
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => void loadMetrics()}
              >
                Réessayer
              </PillButton>
            </CivicCard>
          )}

          {loadingMetrics && !metrics ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-busy="true">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-28 rounded-2xl bg-card border border-line animate-pulse" />
              ))}
            </div>
          ) : metrics ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                label="Total escalades"
                value={metrics.total_escalations}
                icon={<Inbox className="w-5 h-5" />}
                subtitle={`En attente : ${metrics.pending_escalations} • En cours : ${metrics.in_review_escalations}`}
              />
              <StatCard
                label="Dossiers résolus"
                value={metrics.resolved_escalations}
                tone="success"
                icon={<CheckCircle2 className="w-5 h-5" />}
                subtitle={`Délai moyen : ${metrics.average_sla_hours.toFixed(1)} h`}
              />
              <StatCard
                label="Vérification citations"
                value={`${metrics.zero_hallucination_rate.toFixed(1)}%`}
                tone="accent"
                icon={<ShieldCheck className="w-5 h-5" />}
                subtitle={`Taux zones grises : ${metrics.escalation_rate.toFixed(1)}%`}
              />
              <StatCard
                label="Articles indexés"
                value={metrics.total_indexed_articles ?? 0}
                icon={<BookOpen className="w-5 h-5" />}
                subtitle={metrics.active_law_reference || "Aucune loi active"}
              />
            </div>
          ) : null}
        </div>
      )}

      {/* ONGLET 3 : CORPUS & INGESTION (admin / super_admin uniquement) */}
      {activeTab === "corpus" && showCorpusTab && (
        <CivicCard
          elevated
          id="panel-corpus"
          role="tabpanel"
          aria-labelledby="tab-corpus"
          className="w-full space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <FileUp className="w-5 h-5 text-accent-link shrink-0" aria-hidden="true" />
            <h3 className="font-editorial text-2xl text-ink font-semibold">
              Ingestion &amp; Mise à jour du Corpus Législatif
            </h3>
          </div>
          <p className="text-xs text-ink-muted leading-relaxed">
            Importez le fichier JSON structuré du Code du numérique du Bénin pour mettre à jour
            les articles et leur indexation sémantique. Référence active :{" "}
            <strong className="font-mono text-ink">
              {metrics?.active_law_reference || "Non chargée"}
            </strong>{" "}
            (<span className="tabular-nums">{metrics?.total_indexed_articles ?? 0}</span> articles).
          </p>

          {corpusError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-300"
            >
              {corpusError}
            </div>
          )}

          {corpusResult && (
            <div
              role="status"
              className="p-4 rounded-xl bg-status-success-bg border border-emerald-500/25 text-xs text-ink space-y-1"
            >
              <p className="font-semibold text-status-success">
                Corpus indexé avec succès : {corpusResult.code_name}
              </p>
              <p className="font-mono tabular-nums">
                Référence : {corpusResult.official_reference} • Total : {corpusResult.total_articles}{" "}
                articles (créés : {corpusResult.created_articles}, mis à jour :{" "}
                {corpusResult.updated_articles})
              </p>
            </div>
          )}

          <form
            onSubmit={handleRequestCorpusUpload}
            className="flex flex-col sm:flex-row items-start sm:items-center gap-3"
          >
            <input
              type="file"
              accept=".json,application/json"
              aria-label="Fichier JSON du corpus"
              onChange={(e) => setCorpusFile(e.target.files?.[0] || null)}
              className="text-xs text-ink file:mr-3 file:min-h-11 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-accent/10 file:text-accent-link file:cursor-pointer"
            />
            <PillButton
              type="submit"
              variant="primary"
              size="md"
              disabled={!corpusFile}
              loading={uploadingCorpus}
              loadingLabel="Indexation..."
            >
              <FileUp className="w-4 h-4" aria-hidden="true" />
              <span>Importer et indexer le JSON</span>
            </PillButton>
          </form>

          <ConfirmDialog
            open={confirmCorpusOpen}
            title="Importer et ré-indexer le corpus législatif ?"
            description={
              corpusFile
                ? `Le fichier « ${corpusFile.name} » va mettre à jour les articles officiels en vigueur et leur recherche sémantique.`
                : "Confirmez la mise à jour du corpus législatif."
            }
            confirmLabel="Lancer l'indexation"
            cancelLabel="Annuler"
            isSubmitting={uploadingCorpus}
            onConfirm={() => void executeCorpusUpload()}
            onCancel={() => {
              if (!uploadingCorpus) setConfirmCorpusOpen(false);
            }}
          />
        </CivicCard>
      )}

      {/* ONGLET 4 : COMPTES & AUDIT (admin / super_admin) */}
      {activeTab === "comptes" && showUsersTab && (
        <div id="panel-comptes" role="tabpanel" aria-labelledby="tab-comptes" className="w-full">
          <AdminUsersTab currentUser={user} />
        </div>
      )}

      {/* ONGLET 5 : SÉCURITÉ & PARAMÈTRES (super_admin uniquement) */}
      {activeTab === "securite" && showSecurityTab && (
        <div id="panel-securite" role="tabpanel" aria-labelledby="tab-securite" className="w-full">
          <AdminSecuritySettingsTab />
        </div>
      )}

      {/* ONGLET 6 : MON COMPTE & SESSIONS (tous les rôles) */}
      {activeTab === "mon-compte" && (
        <div
          id="panel-mon-compte"
          role="tabpanel"
          aria-labelledby="tab-mon-compte"
          className="w-full space-y-6"
        >
          <SecurityProfileCard user={user} onUserUpdated={updateLocalUser} />
          <SessionsManager />
        </div>
      )}
    </PageContainer>
  );
}
