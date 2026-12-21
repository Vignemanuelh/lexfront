import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import AdminCorpusTab from "@/components/partner/AdminCorpusTab";
import { ToastProvider } from "@/components/ui";

const previewCorpusFileMock = vi.fn();
const uploadCorpusFileMock = vi.fn();
const fetchCorpusVersionsMock = vi.fn();
const toggleCorpusVersionMock = vi.fn();
const reindexCorpusVersionMock = vi.fn();

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    previewCorpusFile: (...args: unknown[]) => previewCorpusFileMock(...args),
    uploadCorpusFile: (...args: unknown[]) => uploadCorpusFileMock(...args),
    fetchCorpusVersions: (...args: unknown[]) => fetchCorpusVersionsMock(...args),
    toggleCorpusVersion: (...args: unknown[]) => toggleCorpusVersionMock(...args),
    reindexCorpusVersion: (...args: unknown[]) => reindexCorpusVersionMock(...args),
  };
});

const SAMPLE_PREVIEW = {
  source_format: "pdf" as const,
  detected_code_name: "Code du numérique",
  detected_official_reference: "Loi n° 2017-20 du 20 avril 2018",
  detected_promulgation_date: "2018-04-20",
  page_count: 618,
  used_ocr: false,
  total_articles: 645,
  total_structures: 42,
  warnings: [],
  sample_articles: [
    {
      article_number: "1",
      title: "Objet",
      excerpt: "Le présent Code régit les réseaux et services de communications électroniques.",
      hierarchy_path: "LIVRE PREMIER > TITRE I",
    },
  ],
};

const SAMPLE_VERSIONS = [
  {
    id: "v-1",
    code_name: "Code du numérique",
    official_reference: "Loi n° 2017-20 du 20 avril 2018",
    promulgation_date: "2018-04-20",
    effective_date: null,
    is_active: true,
    notes: null,
    created_at: "2026-12-01T10:00:00Z",
    articles_count: 645,
    embeddings_count: 500,
  },
];

function renderTab(onCorpusUpdated = vi.fn()) {
  return render(
    <ToastProvider>
      <AdminCorpusTab
        metrics={{
          total_escalations: 10,
          pending_escalations: 2,
          in_review_escalations: 1,
          resolved_escalations: 7,
          average_sla_hours: 2.5,
          accuracy_rate: 95,
          zero_hallucination_rate: 99,
          escalation_rate: 5,
          active_jurists_count: 3,
          total_indexed_articles: 645,
          active_law_reference: "Loi n° 2017-20 du 20 avril 2018",
        }}
        onCorpusUpdated={onCorpusUpdated}
      />
    </ToastProvider>
  );
}

describe("AdminCorpusTab — Import PDF, aperçu, amendements et versions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchCorpusVersionsMock.mockResolvedValue(SAMPLE_VERSIONS);
    previewCorpusFileMock.mockResolvedValue(SAMPLE_PREVIEW);
    uploadCorpusFileMock.mockResolvedValue({
      status: "success",
      law_version_id: "v-2",
      code_name: "Code du numérique",
      official_reference: "Loi n° 2017-20 du 20 avril 2018",
      total_articles: 645,
      created_articles: 645,
      updated_articles: 0,
      embeddings_status: "queued",
      embeddings_queued: true,
    });
    toggleCorpusVersionMock.mockResolvedValue({ ...SAMPLE_VERSIONS[0], is_active: false });
    reindexCorpusVersionMock.mockResolvedValue({
      status: "queued",
      law_version_id: "v-1",
      embeddings_queued: true,
    });
  });

  it("analyse automatiquement un PDF, pré-remplit les champs et lance l'import après confirmation", async () => {
    const onUpdated = vi.fn();
    renderTab(onUpdated);

    const fileInput = screen.getByLabelText(/Fichier PDF du corpus/i) as HTMLInputElement;
    const pdfFile = new File(["%PDF-1.4 content"], "code_numerique.pdf", {
      type: "application/pdf",
    });

    fireEvent.change(fileInput, { target: { files: [pdfFile] } });

    await waitFor(() => expect(previewCorpusFileMock).toHaveBeenCalledWith(pdfFile));

    expect(await screen.findByText(/618 pages/i)).toBeInTheDocument();
    expect(screen.getAllByText(/645 articles/i).length).toBeGreaterThanOrEqual(1);

    const codeInput = screen.getByLabelText(/Nom du code \/ texte/i) as HTMLInputElement;
    expect(codeInput.value).toBe("Code du numérique");

    fireEvent.click(screen.getByRole("button", { name: /Importer et indexer le PDF/i }));
    expect(await screen.findByText(/Importer et ré-indexer le corpus législatif \?/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Lancer l'indexation/i }));

    await waitFor(() =>
      expect(uploadCorpusFileMock).toHaveBeenCalledWith(
        pdfFile,
        expect.objectContaining({
          code_name: "Code du numérique",
          official_reference: "Loi n° 2017-20 du 20 avril 2018",
          mode: "new_version",
          replace_same_code: true,
          compute_embeddings: true,
        })
      )
    );
    expect(await screen.findByText(/Corpus indexé avec succès/i)).toBeInTheDocument();
    expect(onUpdated).toHaveBeenCalled();
  });

  it("permet de basculer vers le mode avancé JSON", async () => {
    renderTab();
    fireEvent.click(screen.getByRole("button", { name: /Mode avancé \(JSON\)/i }));
    expect(screen.getByLabelText(/Fichier JSON du corpus/i)).toBeInTheDocument();
  });

  it("affiche la progression des embeddings et permet de relancer ou archiver une version", async () => {
    renderTab();

    expect(await screen.findByText(/500 \/ 645 articles/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Compléter les embeddings/i }));
    await waitFor(() => expect(reindexCorpusVersionMock).toHaveBeenCalledWith("v-1"));

    fireEvent.click(screen.getByRole("button", { name: /^Archiver$/i }));
    expect(await screen.findByText(/Archiver cette version de loi \?/i)).toBeInTheDocument();

    const confirmButtons = screen.getAllByRole("button", { name: /^Archiver$/i });
    fireEvent.click(confirmButtons[confirmButtons.length - 1]);

    await waitFor(() => expect(toggleCorpusVersionMock).toHaveBeenCalledWith("v-1", false));
  });
});
