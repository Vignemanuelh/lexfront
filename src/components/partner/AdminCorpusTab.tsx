"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  ChevronDown,
  FileJson,
  FileText,
  FileUp,
  Layers,
  RefreshCw,
  ScanText,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import {
  fetchCorpusVersions,
  previewCorpusFile,
  reindexCorpusVersion,
  toggleCorpusVersion,
  uploadCorpusFile,
} from "@/lib/api";
import { formatBeninDateTime } from "@/lib/formatters";
import type {
  CorpusPreviewData,
  CorpusUploadResult,
  LawVersionSummary,
  PartnerMetrics,
} from "@/lib/types";
import {
  CivicCard,
  CivicInput,
  CivicSelect,
  ConfirmDialog,
  PillButton,
  useToast,
} from "@/components/ui";

const MAX_PDF_BYTES = 20 * 1024 * 1024;
const POLL_INTERVAL_MS = 5000;

const INGEST_MODE_OPTIONS = [
  { value: "new_version", label: "Nouvelle loi / Nouvelle version complète" },
  { value: "amend_version", label: "Loi modificative (amender une loi existante)" },
];

export interface AdminCorpusTabProps {
  metrics: PartnerMetrics | null;
  onCorpusUpdated: () => Promise<void> | void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} Mo`;
}

export default function AdminCorpusTab({
  metrics,
  onCorpusUpdated,
}: AdminCorpusTabProps) {
  const { notify } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [advancedJsonMode, setAdvancedJsonMode] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<CorpusPreviewData | null>(null);

  // Métadonnées éditables pré-remplies depuis l'aperçu
  const [mode, setMode] = useState<"new_version" | "amend_version">("new_version");
  const [targetVersionId, setTargetVersionId] = useState("");
  const [codeName, setCodeName] = useState("");
  const [officialReference, setOfficialReference] = useState("");
  const [promulgationDate, setPromulgationDate] = useState("");
  const [effectiveDate, setEffectiveDate] = useState("");
  const [notes, setNotes] = useState("");
  const [replaceSameCode, setReplaceSameCode] = useState(true);
  const [computeEmbeddings, setComputeEmbeddings] = useState(true);

  // Confirmation & upload
  const [confirmUploadOpen, setConfirmUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadResult, setUploadResult] = useState<CorpusUploadResult | null>(null);

  // Versions de lois existantes
  const [versions, setVersions] = useState<LawVersionSummary[]>([]);
  const [loadingVersions, setLoadingVersions] = useState(false);
  const [versionsError, setVersionsError] = useState<string | null>(null);
  const [toggleTarget, setToggleTarget] = useState<LawVersionSummary | null>(null);
  const [togglingVersion, setTogglingVersion] = useState(false);
  const [reindexingId, setReindexingId] = useState<string | null>(null);

  const loadVersions = useCallback(async (silent = false) => {
    if (!silent) {
      setLoadingVersions(true);
      setVersionsError(null);
    }
    try {
      const data = await fetchCorpusVersions();
      setVersions(data);
    } catch (err) {
      if (!silent) {
        setVersionsError(
          err instanceof Error ? err.message : "Impossible de charger les versions de lois."
        );
      }
    } finally {
      if (!silent) {
        setLoadingVersions(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadVersions();
  }, [loadVersions]);

  // Rafraîchissement automatique tant qu'une version active a des embeddings en cours
  const hasPendingEmbeddings = useMemo(
    () =>
      versions.some(
        (v) => v.is_active && v.articles_count > 0 && v.embeddings_count < v.articles_count
      ),
    [versions]
  );

  useEffect(() => {
    if (!hasPendingEmbeddings) return;
    const timer = window.setInterval(() => {
      void loadVersions(true);
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [hasPendingEmbeddings, loadVersions]);

  const versionOptions = useMemo(
    () =>
      versions.map((v) => ({
        value: v.id,
        label: `${v.code_name} (${v.official_reference})`,
      })),
    [versions]
  );

  useEffect(() => {
    if (mode === "amend_version" && !targetVersionId && versions.length > 0) {
      const active = versions.find((v) => v.is_active) ?? versions[0];
      setTargetVersionId(active.id);
    }
  }, [mode, targetVersionId, versions]);

  const resetFileSelection = () => {
    setSelectedFile(null);
    setPreviewData(null);
    setPreviewError(null);
    setUploadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleToggleFormatMode = () => {
    setAdvancedJsonMode((prev) => !prev);
    resetFileSelection();
  };

  const processSelectedFile = async (file: File) => {
    setUploadError(null);
    setUploadResult(null);
    setPreviewError(null);
    setPreviewData(null);

    const lowerName = file.name.toLowerCase();
    if (advancedJsonMode) {
      if (!lowerName.endsWith(".json")) {
        setPreviewError("En mode avancé, veuillez sélectionner un fichier .json.");
        return;
      }
    } else {
      if (!lowerName.endsWith(".pdf")) {
        setPreviewError("Veuillez sélectionner un fichier PDF officiel (.pdf).");
        return;
      }
      if (file.size > MAX_PDF_BYTES) {
        setPreviewError("Le fichier PDF dépasse la taille maximale autorisée de 20 Mo.");
        return;
      }
    }

    setSelectedFile(file);
    setPreviewLoading(true);

    try {
      const preview = await previewCorpusFile(file);
      setPreviewData(preview);
      setCodeName(preview.detected_code_name || "");
      setOfficialReference(preview.detected_official_reference || "");
      setPromulgationDate(preview.detected_promulgation_date || "");
      if (preview.total_articles === 0) {
        setPreviewError(
          "Aucun article structuré n'a été détecté dans ce document. Vérifiez le fichier ou utilisez un PDF officiel."
        );
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Impossible d'analyser ce document. Vérifiez qu'il s'agit d'un fichier valide.";
      setPreviewError(msg);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processSelectedFile(file);
    }
  };

  const handleRequestUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;
    if (mode === "amend_version" && !targetVersionId) {
      setUploadError("Veuillez sélectionner la loi existante à amender.");
      return;
    }
    setUploadError(null);
    setConfirmUploadOpen(true);
  };

  const executeUpload = async () => {
    if (!selectedFile) return;
    setUploading(true);
    setUploadError(null);
    setUploadResult(null);
    try {
      const result = await uploadCorpusFile(selectedFile, {
        code_name: codeName.trim() || undefined,
        official_reference: officialReference.trim() || undefined,
        promulgation_date: promulgationDate.trim() || undefined,
        effective_date: effectiveDate.trim() || undefined,
        notes: notes.trim() || undefined,
        mode,
        target_law_version_id: mode === "amend_version" ? targetVersionId : undefined,
        replace_same_code: mode === "new_version" ? replaceSameCode : false,
        activate: true,
        compute_embeddings: computeEmbeddings,
      });
      setUploadResult(result);
      setConfirmUploadOpen(false);
      resetFileSelection();
      notify(
        result.embeddings_queued
          ? `Corpus indexé : ${result.total_articles} articles. Embeddings lancés en arrière-plan.`
          : `Corpus indexé avec succès : ${result.total_articles} articles.`,
        "success"
      );
      await Promise.all([loadVersions(), Promise.resolve(onCorpusUpdated())]);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Échec de l'importation du corpus législatif.";
      setUploadError(msg);
      setConfirmUploadOpen(false);
      notify(msg, "error");
    } finally {
      setUploading(false);
    }
  };

  const executeToggleVersion = async () => {
    if (!toggleTarget) return;
    setTogglingVersion(true);
    try {
      const nextActive = !toggleTarget.is_active;
      await toggleCorpusVersion(toggleTarget.id, nextActive);
      notify(
        nextActive
          ? `Version « ${toggleTarget.official_reference} » activée.`
          : `Version « ${toggleTarget.official_reference} » archivée.`,
        "success"
      );
      setToggleTarget(null);
      await Promise.all([loadVersions(), Promise.resolve(onCorpusUpdated())]);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Impossible de modifier le statut de cette version.",
        "error"
      );
    } finally {
      setTogglingVersion(false);
    }
  };

  const handleReindex = async (version: LawVersionSummary) => {
    setReindexingId(version.id);
    try {
      await reindexCorpusVersion(version.id);
      notify(
        `Calcul des embeddings relancé pour « ${version.official_reference} ».`,
        "success"
      );
      await loadVersions(true);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Impossible de relancer l'indexation vectorielle.",
        "error"
      );
    } finally {
      setReindexingId(null);
    }
  };

  const acceptAttribute = advancedJsonMode
    ? ".json,application/json"
    : ".pdf,application/pdf";

  return (
    <div id="panel-corpus" role="tabpanel" aria-labelledby="tab-corpus" className="w-full space-y-6">
      {/* CARTE PRINCIPALE : IMPORT & APERÇU */}
      <CivicCard elevated className="w-full space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <FileUp className="w-5 h-5 text-accent-link shrink-0" aria-hidden="true" />
              <h3 className="font-editorial text-2xl text-ink font-semibold">
                Ingestion &amp; Mise à jour du Corpus Législatif
              </h3>
            </div>
            <p className="text-xs text-ink-muted leading-relaxed">
              Déposez simplement le PDF officiel d&apos;une loi : le texte, la structure et les
              articles complets sont extraits automatiquement avant indexation. Référence active :{" "}
              <strong className="font-mono text-ink">
                {metrics?.active_law_reference || "Non chargée"}
              </strong>{" "}
              (<span className="tabular-nums">{metrics?.total_indexed_articles ?? 0}</span>{" "}
              articles).
            </p>
          </div>

          <button
            type="button"
            onClick={handleToggleFormatMode}
            className="inline-flex items-center gap-1.5 self-start shrink-0 min-h-9 px-3 rounded-full border border-line bg-surface-subtle text-xs font-medium text-ink-muted hover:text-ink transition-colors cursor-pointer"
          >
            {advancedJsonMode ? (
              <>
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Revenir au mode PDF</span>
              </>
            ) : (
              <>
                <FileJson className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Mode avancé (JSON)</span>
              </>
            )}
          </button>
        </div>

        {/* ZONE DE DÉPÔT */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-2xl border-2 border-dashed p-6 transition-colors ${
            isDragging
              ? "border-border-focus bg-accent/5"
              : "border-line bg-surface-subtle/60 hover:border-border-focus/60"
          }`}
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-accent/10 text-accent-link flex items-center justify-center shrink-0">
                <UploadCloud className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-ink">
                  {selectedFile
                    ? selectedFile.name
                    : advancedJsonMode
                      ? "Déposez votre fichier JSON structuré ici"
                      : "Glissez-déposez le PDF officiel de la loi ici"}
                </p>
                <p className="text-xs text-ink-muted">
                  {selectedFile
                    ? `Taille : ${formatFileSize(selectedFile.size)} • Format ${
                        advancedJsonMode ? "JSON" : "PDF"
                      }`
                    : advancedJsonMode
                      ? "Format accepté : .json (structure officielle LexBénin)."
                      : "Format accepté : .pdf uniquement (20 Mo max). Détection OCR automatique si le PDF est scanné."}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <input
                ref={fileInputRef}
                id="corpus-file-input"
                type="file"
                accept={acceptAttribute}
                aria-label={
                  advancedJsonMode ? "Fichier JSON du corpus" : "Fichier PDF du corpus"
                }
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void processSelectedFile(file);
                }}
                className="sr-only"
              />
              <PillButton
                type="button"
                variant="secondary"
                size="md"
                onClick={() => fileInputRef.current?.click()}
                disabled={previewLoading || uploading}
              >
                <FileUp className="w-4 h-4" aria-hidden="true" />
                <span>{selectedFile ? "Changer de fichier" : "Choisir un fichier"}</span>
              </PillButton>
            </div>
          </div>
        </div>

        {/* CHARGEMENT APERÇU */}
        {previewLoading && (
          <div
            role="status"
            aria-busy="true"
            className="flex items-center gap-3 p-4 rounded-xl bg-surface-subtle border border-line text-xs text-ink"
          >
            <RefreshCw className="w-4 h-4 text-accent-link animate-spin shrink-0" aria-hidden="true" />
            <span>
              Lecture et analyse du document... Extraction de la structure et des articles complets
              en cours.
            </span>
          </div>
        )}

        {/* ERREUR APERÇU */}
        {previewError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-300"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{previewError}</span>
          </div>
        )}

        {/* ERREUR UPLOAD */}
        {uploadError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-300"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{uploadError}</span>
          </div>
        )}

        {/* RÉSULTAT SUCCÈS */}
        {uploadResult && (
          <div
            role="status"
            className="p-4 rounded-xl bg-status-success-bg border border-emerald-500/25 text-xs text-ink space-y-1.5"
          >
            <p className="font-semibold text-status-success flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Corpus indexé avec succès : {uploadResult.code_name}</span>
            </p>
            <p className="font-mono tabular-nums text-ink-muted">
              Référence : {uploadResult.official_reference} • Total : {uploadResult.total_articles}{" "}
              articles (créés : {uploadResult.created_articles}, mis à jour :{" "}
              {uploadResult.updated_articles})
            </p>
            {uploadResult.embeddings_queued && (
              <p className="text-ink-muted flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-accent-link shrink-0" aria-hidden="true" />
                <span>
                  Le calcul des embeddings vectoriels est lancé en arrière-plan. Suivez sa
                  progression ci-dessous.
                </span>
              </p>
            )}
          </div>
        )}

        {/* APERÇU + FORMULAIRE DE MÉTADONNÉES */}
        {previewData && (
          <form onSubmit={handleRequestUpload} className="space-y-5 pt-1">
            {/* RÉSUMÉ D'ANALYSE */}
            <div className="rounded-2xl border border-line bg-surface-subtle/60 p-4 space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-card border border-line text-xs font-mono font-semibold text-ink tabular-nums">
                  <FileText className="w-3.5 h-3.5 text-accent-link" aria-hidden="true" />
                  {previewData.page_count} page{previewData.page_count > 1 ? "s" : ""}
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-card border border-line text-xs font-mono font-semibold text-ink tabular-nums">
                  <Layers className="w-3.5 h-3.5 text-accent-link" aria-hidden="true" />
                  {previewData.total_articles} article{previewData.total_articles > 1 ? "s" : ""}
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-card border border-line text-xs font-mono font-semibold text-ink tabular-nums">
                  {previewData.total_structures} structure
                  {previewData.total_structures > 1 ? "s" : ""}
                </span>
                {previewData.used_ocr && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-xs font-semibold text-amber-800 dark:text-amber-200">
                    <ScanText className="w-3.5 h-3.5" aria-hidden="true" />
                    OCR activé automatiquement
                  </span>
                )}
              </div>

              {previewData.warnings.length > 0 && (
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3 space-y-1">
                  <p className="text-xs font-semibold text-amber-800 dark:text-amber-200 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Avertissements d&apos;extraction</span>
                  </p>
                  <ul className="list-disc pl-5 text-xs text-amber-800/90 dark:text-amber-200/90 space-y-0.5">
                    {previewData.warnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              {previewData.sample_articles.length > 0 && (
                <details className="group rounded-xl border border-line bg-card p-3">
                  <summary className="flex items-center justify-between gap-2 text-xs font-semibold text-ink cursor-pointer list-none">
                    <span>
                      Aperçu des premiers articles détectés ({previewData.sample_articles.length})
                    </span>
                    <ChevronDown
                      className="w-4 h-4 text-ink-muted transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <div className="mt-3 space-y-2.5 divide-y divide-line">
                    {previewData.sample_articles.map((art) => (
                      <div key={art.article_number} className="pt-2.5 first:pt-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-accent-link">
                            Article {art.article_number}
                          </span>
                          {art.title && (
                            <span className="text-xs font-medium text-ink">{art.title}</span>
                          )}
                        </div>
                        {art.hierarchy_path && (
                          <p className="text-[11px] font-mono text-ink-muted">
                            {art.hierarchy_path}
                          </p>
                        )}
                        <p className="text-xs text-ink-muted leading-relaxed">{art.excerpt}</p>
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </div>

            {/* MÉTADONNÉES ÉDITABLES */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <CivicSelect
                id="corpus-ingest-mode"
                label="Type d'opération"
                options={INGEST_MODE_OPTIONS}
                value={mode}
                onChange={(val) => setMode(val as "new_version" | "amend_version")}
              />

              {mode === "amend_version" ? (
                <CivicSelect
                  id="corpus-target-version"
                  label="Loi existante à amender"
                  options={versionOptions}
                  value={targetVersionId}
                  onChange={setTargetVersionId}
                  placeholder="Choisir une version existante..."
                />
              ) : (
                <CivicInput
                  id="corpus-code-name"
                  label="Nom du code / texte"
                  value={codeName}
                  onChange={(e) => setCodeName(e.target.value)}
                  placeholder="Ex : Code du numérique"
                  required
                />
              )}

              {mode === "amend_version" && (
                <CivicInput
                  id="corpus-code-name-amend"
                  label="Nom du texte modificatif"
                  value={codeName}
                  onChange={(e) => setCodeName(e.target.value)}
                  placeholder="Ex : Loi modificative"
                />
              )}

              <CivicInput
                id="corpus-official-ref"
                label="Référence officielle"
                value={officialReference}
                onChange={(e) => setOfficialReference(e.target.value)}
                placeholder="Ex : Loi n° 2017-20 du 20 avril 2018"
                required
              />

              <CivicInput
                id="corpus-promulgation-date"
                type="date"
                label="Date de promulgation"
                value={promulgationDate}
                onChange={(e) => setPromulgationDate(e.target.value)}
              />

              <CivicInput
                id="corpus-effective-date"
                type="date"
                label="Date d'entrée en vigueur"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
              />

              <CivicInput
                id="corpus-notes"
                label="Notes internes (optionnel)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Source, Journal Officiel, observations..."
                containerClassName="md:col-span-2"
              />
            </div>

            {/* OPTIONS */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 text-xs text-ink">
              {mode === "new_version" && (
                <label className="inline-flex items-center gap-2 cursor-pointer min-h-9">
                  <input
                    type="checkbox"
                    checked={replaceSameCode}
                    onChange={(e) => setReplaceSameCode(e.target.checked)}
                    className="w-4 h-4 rounded accent-accent"
                  />
                  <span>Archiver l&apos;ancienne version du même code</span>
                </label>
              )}
              <label className="inline-flex items-center gap-2 cursor-pointer min-h-9">
                <input
                  type="checkbox"
                  checked={computeEmbeddings}
                  onChange={(e) => setComputeEmbeddings(e.target.checked)}
                  className="w-4 h-4 rounded accent-accent"
                />
                <span>Lancer l&apos;indexation vectorielle automatiquement (recommandé)</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <PillButton
                type="submit"
                variant="primary"
                size="md"
                disabled={!selectedFile || previewData.total_articles === 0 || previewLoading}
                loading={uploading}
                loadingLabel="Importation en cours..."
              >
                <FileUp className="w-4 h-4" aria-hidden="true" />
                <span>
                  {advancedJsonMode ? "Importer et indexer le JSON" : "Importer et indexer le PDF"}
                </span>
              </PillButton>
              <PillButton
                type="button"
                variant="ghost"
                size="md"
                onClick={resetFileSelection}
                disabled={uploading}
              >
                Annuler la sélection
              </PillButton>
            </div>
          </form>
        )}
      </CivicCard>

      {/* VERSIONS DE LOIS & SUIVI EMBEDDINGS */}
      <CivicCard elevated className="w-full space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h4 className="font-editorial text-xl text-ink font-semibold">
              Versions de lois &amp; Indexation vectorielle
            </h4>
            <p className="text-xs text-ink-muted">
              Suivez les versions actives et la couverture des embeddings utilisés par le moteur RAG.
              {hasPendingEmbeddings ? " Actualisation automatique toutes les 5 secondes." : ""}
            </p>
          </div>
          <PillButton
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void loadVersions()}
            loading={loadingVersions}
            loadingLabel="Actualisation..."
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Actualiser</span>
          </PillButton>
        </div>

        {versionsError && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-300"
          >
            {versionsError}
          </div>
        )}

        {loadingVersions && versions.length === 0 ? (
          <div className="space-y-3" aria-busy="true">
            <div className="h-20 rounded-xl bg-surface-subtle animate-pulse" />
            <div className="h-20 rounded-xl bg-surface-subtle animate-pulse" />
          </div>
        ) : versions.length === 0 ? (
          <p className="text-xs text-ink-muted py-4">
            Aucune version de loi enregistrée pour le moment.
          </p>
        ) : (
          <div className="space-y-3">
            {versions.map((version) => {
              const pct =
                version.articles_count > 0
                  ? Math.min(100, Math.round((version.embeddings_count / version.articles_count) * 100))
                  : 0;
              const isIncomplete =
                version.articles_count > 0 && version.embeddings_count < version.articles_count;

              return (
                <div
                  key={version.id}
                  className="rounded-2xl border border-line bg-surface-subtle/50 p-4 space-y-3"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-ink">{version.code_name}</span>
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            version.is_active
                              ? "bg-status-success-bg text-status-success border border-emerald-500/30"
                              : "bg-card text-ink-muted border border-line"
                          }`}
                        >
                          {version.is_active ? "Active" : "Archivée"}
                        </span>
                      </div>
                      <p className="text-xs font-mono text-ink-muted">
                        {version.official_reference}
                        {version.created_at
                          ? ` • Importée le ${formatBeninDateTime(version.created_at)}`
                          : ""}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isIncomplete && (
                        <PillButton
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => void handleReindex(version)}
                          loading={reindexingId === version.id}
                          loadingLabel="Lancement..."
                          className="min-h-11"
                        >
                          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Compléter les embeddings</span>
                        </PillButton>
                      )}
                      <PillButton
                        type="button"
                        variant={version.is_active ? "ghost" : "secondary"}
                        size="sm"
                        onClick={() => setToggleTarget(version)}
                        className="min-h-11"
                      >
                        <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{version.is_active ? "Archiver" : "Activer"}</span>
                      </PillButton>
                    </div>
                  </div>

                  {/* BARRE DE PROGRESSION EMBEDDINGS */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-ink-muted">Indexation sémantique (embeddings)</span>
                      <span className="font-mono font-semibold text-ink tabular-nums">
                        {version.embeddings_count} / {version.articles_count} articles ({pct}%)
                      </span>
                    </div>
                    <div
                      className="h-2 w-full rounded-full bg-card border border-line overflow-hidden"
                      role="progressbar"
                      aria-valuenow={pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Progression des embeddings pour ${version.official_reference}`}
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          pct === 100 ? "bg-status-success" : "bg-accent"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CivicCard>

      {/* CONFIRMATION IMPORT */}
      <ConfirmDialog
        open={confirmUploadOpen}
        title="Importer et ré-indexer le corpus législatif ?"
        description={
          selectedFile
            ? `Le fichier « ${selectedFile.name} » (${
                previewData?.total_articles ?? 0
              } articles détectés) va être intégré au corpus officiel${
                computeEmbeddings ? " avec calcul automatique des embeddings" : ""
              }.`
            : "Confirmez la mise à jour du corpus législatif."
        }
        confirmLabel="Lancer l'indexation"
        cancelLabel="Annuler"
        isSubmitting={uploading}
        onConfirm={() => void executeUpload()}
        onCancel={() => {
          if (!uploading) setConfirmUploadOpen(false);
        }}
      />

      {/* CONFIRMATION ARCHIVAGE / ACTIVATION */}
      <ConfirmDialog
        open={toggleTarget !== null}
        title={
          toggleTarget?.is_active
            ? "Archiver cette version de loi ?"
            : "Activer cette version de loi ?"
        }
        description={
          toggleTarget
            ? toggleTarget.is_active
              ? `La référence « ${toggleTarget.official_reference} » ne sera plus utilisée pour répondre aux questions des citoyens.`
              : `La référence « ${toggleTarget.official_reference} » sera immédiatement prise en compte dans le moteur de recherche juridique.`
            : ""
        }
        confirmLabel={toggleTarget?.is_active ? "Archiver" : "Activer"}
        cancelLabel="Annuler"
        danger={toggleTarget?.is_active ?? false}
        isSubmitting={togglingVersion}
        onConfirm={() => void executeToggleVersion()}
        onCancel={() => {
          if (!togglingVersion) setToggleTarget(null);
        }}
      />
    </div>
  );
}
