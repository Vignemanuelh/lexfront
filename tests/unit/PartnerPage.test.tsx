import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import PartenairePage from "@/app/partenaire/page";
import { AuthProvider } from "@/lib/auth";
import type { UserProfile, UserRole } from "@/lib/types";

vi.mock("next/navigation", () => ({
  usePathname: vi.fn(() => "/partenaire"),
  useSearchParams: vi.fn(() => new URLSearchParams()),
  useRouter: vi.fn(() => ({ push: vi.fn() })),
}));

const previewCorpusFileMock = vi.fn();
const uploadCorpusFileMock = vi.fn();
const fetchCorpusVersionsMock = vi.fn();
const toggleCorpusVersionMock = vi.fn();
const reindexCorpusVersionMock = vi.fn();
const updatePartnerEscalationMock = vi.fn();

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    fetchPartnerEscalations: vi.fn(async () => [
      {
        id: "e0a1b2c3-d4e5-4a6b-8c7d-9e0f1a2b3c4d",
        reference_number: "#BEN-2026-0842",
        citizen_contact: "+229 97 00 12 34",
        question_summary:
          "Atteinte à l'image & Trucage IA (Deepfake WhatsApp) menaçant un élève.",
        reason: "ZONE_GRISE",
        status: "PENDING",
        assigned_jurist: null,
        jurist_response: null,
        created_at: "2026-11-09T14:15:00Z",
        resolved_at: null,
        interaction_context: {
          statut_legal: "à risque",
          articles_cites: ["Article 552", "Article 558"],
          explication_vulgarisee:
            "Le montage ou la diffusion d'images truquées sans consentement constitue un délit sévèrement puni.",
        },
      },
    ]),
    fetchPartnerMetrics: vi.fn(async () => ({
      total_escalations: 148,
      pending_escalations: 24,
      in_review_escalations: 18,
      resolved_escalations: 106,
      average_sla_hours: 3.4,
      accuracy_rate: 96.4,
      zero_hallucination_rate: 99.1,
      escalation_rate: 8.2,
      active_jurists_count: 7,
      total_indexed_articles: 646,
      active_law_reference: "Loi N° 2017-20 du 20 avril 2018",
    })),
    fetchAdminUsers: vi.fn(async () => []),
    fetchAuditLogs: vi.fn(async () => []),
    fetchSecuritySettings: vi.fn(async () => ({
      session_cookie_name: "lexbenin_session",
      pending_cookie_name: "lexbenin_pending_2fa",
      session_ttl_minutes: 480,
      session_remember_ttl_minutes: 43200,
      pending_2fa_ttl_minutes: 10,
      session_cookie_secure: null,
      effective_cookie_secure: false,
      session_cookie_samesite: "lax",
      session_cookie_domain: null,
      password_min_length: 12,
      max_failed_login_attempts: 5,
      login_lockout_minutes: 15,
      admin_invite_ttl_minutes: 60,
      password_reset_ttl_minutes: 15,
      otp_ttl_minutes: 10,
      rate_limit_auth_per_min: 10,
      rate_limit_invite_per_min: 10,
      updated_at: "2026-11-29T10:00:00Z",
    })),
    updatePartnerEscalation: (...args: unknown[]) => updatePartnerEscalationMock(...args),
    previewCorpusFile: (...args: unknown[]) => previewCorpusFileMock(...args),
    uploadCorpusFile: (...args: unknown[]) => uploadCorpusFileMock(...args),
    fetchCorpusVersions: (...args: unknown[]) => fetchCorpusVersionsMock(...args),
    toggleCorpusVersion: (...args: unknown[]) => toggleCorpusVersionMock(...args),
    reindexCorpusVersion: (...args: unknown[]) => reindexCorpusVersionMock(...args),
  };
});

function makeUser(role: UserRole): UserProfile {
  return {
    id: `user-${role}`,
    username: `compte.${role}`,
    email: `${role}@lexbenin.bj`,
    full_name: `Utilisateur ${role}`,
    organization: "Barreau du Bénin",
    role,
    is_active: true,
    created_at: "2026-11-01T00:00:00Z",
  };
}

describe("PartenairePage — RBAC 4 rôles et fonctionnalités temps réel", () => {
  beforeEach(() => {
    previewCorpusFileMock.mockReset();
    uploadCorpusFileMock.mockReset();
    fetchCorpusVersionsMock.mockReset();
    toggleCorpusVersionMock.mockReset();
    reindexCorpusVersionMock.mockReset();
    updatePartnerEscalationMock.mockReset();
    fetchCorpusVersionsMock.mockResolvedValue([]);
  });

  it("affiche les onglets juriste sans accès admin ni corpus pour partner_jurist", async () => {
    render(
      <AuthProvider initialUser={makeUser("partner_jurist")}>
        <PartenairePage />
      </AuthProvider>
    );

    expect(screen.getByTestId("partner-role-badge")).toHaveTextContent(/Juriste Partenaire/i);
    expect(screen.getByRole("tab", { name: /Dossiers & Escalades/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Audit & Métriques/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Mon Compte & Sessions/i })).toBeInTheDocument();

    expect(screen.queryByRole("tab", { name: /Corpus & Ingestion/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: /Comptes & Audit/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: /Sécurité & Paramètres/i })).not.toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getAllByText("#BEN-2026-0842").length).toBeGreaterThanOrEqual(1);
    });

    const juristInput = screen.getByLabelText(/Juriste assigné/i) as HTMLInputElement;
    expect(juristInput.value).toBe("Utilisateur partner_jurist");
  });

  it("applique le mode lecture seule strict pour le rôle auditor", async () => {
    render(
      <AuthProvider initialUser={makeUser("auditor")}>
        <PartenairePage />
      </AuthProvider>
    );

    expect(screen.getByTestId("auditor-readonly-banner")).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: /Corpus & Ingestion/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: /Comptes & Audit/i })).not.toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getAllByText("#BEN-2026-0842").length).toBeGreaterThanOrEqual(1);
    });

    expect(screen.queryByRole("button", { name: /Enregistrer la décision/i })).not.toBeInTheDocument();
    expect(screen.getByText(/Avis juridique \(lecture seule\)/i)).toBeInTheDocument();
  });

  it("affiche Audit & Métriques et masque Sécurité & Paramètres pour admin", async () => {
    render(
      <AuthProvider initialUser={makeUser("admin")}>
        <PartenairePage />
      </AuthProvider>
    );

    expect(screen.getByRole("tab", { name: /Corpus & Ingestion/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Comptes & Audit/i })).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: /Sécurité & Paramètres/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /Audit & Métriques/i }));

    await waitFor(() => {
      expect(screen.getByText("148")).toBeInTheDocument();
    });
    expect(screen.getByText("99.1%")).toBeInTheDocument();
    expect(screen.getByText("646")).toBeInTheDocument();
  });

  it("affiche tous les onglets pour super_admin et exécute l'upload corpus PDF après aperçu et confirmation", async () => {
    previewCorpusFileMock.mockResolvedValue({
      source_format: "pdf",
      detected_code_name: "Code du numérique",
      detected_official_reference: "Loi N° 2017-20",
      detected_promulgation_date: "2018-04-20",
      page_count: 618,
      used_ocr: false,
      total_articles: 647,
      total_structures: 42,
      warnings: [],
      sample_articles: [],
    });
    uploadCorpusFileMock.mockResolvedValue({
      status: "success",
      code_name: "Code du numérique",
      official_reference: "Loi N° 2017-20",
      total_articles: 647,
      created_articles: 1,
      updated_articles: 646,
      embeddings_queued: true,
    });

    render(
      <AuthProvider initialUser={makeUser("super_admin")}>
        <PartenairePage />
      </AuthProvider>
    );

    expect(screen.getByRole("tab", { name: /Sécurité & Paramètres/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /Corpus & Ingestion/i }));

    const fileInput = screen.getByLabelText(/Fichier PDF du corpus/i) as HTMLInputElement;
    const file = new File(["%PDF-1.4 dummy"], "code_numerique.pdf", {
      type: "application/pdf",
    });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => expect(previewCorpusFileMock).toHaveBeenCalledWith(file));
    const submitBtn = await screen.findByRole("button", { name: /Importer et indexer le PDF/i });
    fireEvent.click(submitBtn);

    expect(await screen.findByText(/Importer et ré-indexer le corpus législatif \?/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Lancer l'indexation/i }));

    await waitFor(() =>
      expect(uploadCorpusFileMock).toHaveBeenCalledWith(
        file,
        expect.objectContaining({
          code_name: "Code du numérique",
          official_reference: "Loi N° 2017-20",
        })
      )
    );
    expect(await screen.findByText(/Corpus indexé avec succès/i)).toBeInTheDocument();
  });
});
