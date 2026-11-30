import { render, screen, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import PartenairePage from "@/app/partenaire/page";
import { AuthProvider } from "@/lib/auth";
import { PartnerAuthError } from "@/lib/api";

vi.mock("next/navigation", () => ({
  usePathname: vi.fn(() => "/partenaire"),
  useSearchParams: vi.fn(() => new URLSearchParams()),
  useRouter: vi.fn(() => ({ push: vi.fn(), replace: vi.fn() })),
}));

const fetchCurrentAuthMock = vi.fn();
const fetchEscMock = vi.fn();
const fetchMetricsMock = vi.fn();

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    fetchCurrentAuth: (...args: unknown[]) => fetchCurrentAuthMock(...args),
    fetchPartnerEscalations: (...args: unknown[]) => fetchEscMock(...args),
    fetchPartnerMetrics: (...args: unknown[]) => fetchMetricsMock(...args),
  };
});

describe("Espace partenaire protégé par session DB et 2FA", () => {
  beforeEach(() => {
    fetchCurrentAuthMock.mockReset();
    fetchEscMock.mockReset();
    fetchMetricsMock.mockReset();
  });

  it("affiche l'invite de connexion vers /login quand aucune session active n'existe", async () => {
    fetchCurrentAuthMock.mockResolvedValue(null);

    render(
      <AuthProvider>
        <PartenairePage />
      </AuthProvider>
    );

    expect(await screen.findByText(/Authentification requise/i)).toBeInTheDocument();
    const loginLink = screen.getByRole("link", { name: /Se connecter/i });
    expect(loginLink).toHaveAttribute("href", "/login?next=/partenaire");
    expect(fetchEscMock).not.toHaveBeenCalled();
    expect(screen.queryByText(/#BEN-2026-0842/i)).not.toBeInTheDocument();
  });

  it("bascule automatiquement sur l'invite de connexion si l'API répond 401", async () => {
    fetchCurrentAuthMock
      .mockResolvedValueOnce({
        status: "authenticated",
        message: "OK",
        csrf_token: "csrf-1",
        user: {
          id: "u-1",
          username: "juriste.cotonou",
          email: "juriste@lexbenin.bj",
          full_name: "Me Aïcha Dossou",
          role: "partner_jurist",
          is_active: true,
          created_at: "2026-11-01T10:00:00Z",
        },
      })
      .mockResolvedValueOnce(null);

    fetchEscMock.mockRejectedValueOnce(new PartnerAuthError("Session expirée", 401));
    fetchMetricsMock.mockRejectedValueOnce(new PartnerAuthError("Session expirée", 401));

    render(
      <AuthProvider>
        <PartenairePage />
      </AuthProvider>
    );

    await waitFor(() => expect(fetchEscMock).toHaveBeenCalledTimes(1));
    expect(await screen.findByText(/Authentification requise/i)).toBeInTheDocument();
  });
});
