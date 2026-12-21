import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import LoginPage from "@/app/login/page";
import InvitationPage from "@/app/invitation/page";
import ResetPasswordPage from "@/app/reset-password/page";
import { AuthProvider } from "@/lib/auth";

const pushMock = vi.fn();
let currentSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  usePathname: vi.fn(() => "/login"),
  useSearchParams: () => currentSearchParams,
  useRouter: () => ({ push: pushMock, replace: vi.fn() }),
}));

const loginStepMock = vi.fn();
const confirm2faEnrollmentMock = vi.fn();
const verify2faChallengeMock = vi.fn();
const resend2faOtpMock = vi.fn();
const fetchCurrentAuthMock = vi.fn();
const verifyInvitationTokenMock = vi.fn();
const acceptInvitationMock = vi.fn();
const requestPasswordResetMock = vi.fn();
const verifyPasswordResetTokenMock = vi.fn();
const confirmPasswordResetMock = vi.fn();

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    fetchCurrentAuth: (...args: unknown[]) => fetchCurrentAuthMock(...args),
    loginStep: (...args: unknown[]) => loginStepMock(...args),
    confirm2faEnrollment: (...args: unknown[]) => confirm2faEnrollmentMock(...args),
    verify2faChallenge: (...args: unknown[]) => verify2faChallengeMock(...args),
    resend2faOtp: (...args: unknown[]) => resend2faOtpMock(...args),
    verifyInvitationToken: (...args: unknown[]) => verifyInvitationTokenMock(...args),
    acceptInvitation: (...args: unknown[]) => acceptInvitationMock(...args),
    requestPasswordReset: (...args: unknown[]) => requestPasswordResetMock(...args),
    verifyPasswordResetToken: (...args: unknown[]) => verifyPasswordResetTokenMock(...args),
    confirmPasswordReset: (...args: unknown[]) => confirmPasswordResetMock(...args),
  };
});

describe("Flux d'authentification complet (/login, /invitation, /reset-password)", () => {
  beforeEach(() => {
    currentSearchParams = new URLSearchParams();
    pushMock.mockReset();
    loginStepMock.mockReset();
    confirm2faEnrollmentMock.mockReset();
    verify2faChallengeMock.mockReset();
    resend2faOtpMock.mockReset();
    fetchCurrentAuthMock.mockReset();
    verifyInvitationTokenMock.mockReset();
    acceptInvitationMock.mockReset();
    requestPasswordResetMock.mockReset();
    verifyPasswordResetTokenMock.mockReset();
    confirmPasswordResetMock.mockReset();
    fetchCurrentAuthMock.mockResolvedValue(null);
  });

  it("gère la 1ère connexion avec enrôlement 2FA et affichage des 8 codes de secours", async () => {
    const user = {
      id: "u1",
      username: "admin.benin",
      email: "admin@lexbenin.bj",
      full_name: "Super Admin",
      role: "super_admin" as const,
      is_active: true,
      created_at: "2026-11-29T00:00:00Z",
    };

    loginStepMock.mockResolvedValue({
      status: "2fa_enroll_required",
      message: "Un code OTP a été envoyé.",
      user,
      dev_otp_code: "654321",
    });
    confirm2faEnrollmentMock.mockResolvedValue({
      status: "authenticated",
      message: "2FA activée.",
      user,
      session_id: "sess-1",
      csrf_token: "csrf-1",
      expires_at: "2026-11-30T00:00:00Z",
      backup_codes: [
        "AAAA-1111",
        "BBBB-2222",
        "CCCC-3333",
        "DDDD-4444",
        "EEEE-5555",
        "FFFF-6666",
        "GGGG-7777",
        "HHHH-8888",
      ],
    });

    render(
      <AuthProvider>
        <LoginPage />
      </AuthProvider>
    );

    const idInput = await screen.findByLabelText(/E-mail professionnel ou nom d'utilisateur/i);
    fireEvent.change(idInput, { target: { value: "admin.benin" } });
    fireEvent.change(screen.getByLabelText(/^Mot de passe(\s*\*)?$/i), {
      target: { value: "StrongPass1234" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Continuer/i }));

    expect(await screen.findByText(/Première connexion : enrôlement 2FA requis/i)).toBeInTheDocument();
    expect(screen.getByText("654321")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Remplir/i }));
    fireEvent.click(
      screen.getByRole("button", { name: /Activer la 2FA et générer mes codes/i })
    );

    expect(await screen.findByTestId("backup-codes-grid")).toBeInTheDocument();
    expect(screen.getByText("AAAA-1111")).toBeInTheDocument();
    expect(screen.getByText("HHHH-8888")).toBeInTheDocument();

    const continueBtn = screen.getByRole("button", { name: /Accéder à l'espace partenaire/i });
    expect(continueBtn).toBeDisabled();

    fireEvent.click(screen.getByLabelText(/J'ai sauvegardé ces codes/i));
    expect(continueBtn).toBeEnabled();
    fireEvent.click(continueBtn);

    expect(pushMock).toHaveBeenCalledWith("/partenaire");
  });

  it("gère le challenge 2FA pour un utilisateur déjà enrôlé", async () => {
    const user = {
      id: "u2",
      username: "juriste",
      email: "juriste@lexbenin.bj",
      role: "partner_jurist" as const,
      is_active: true,
      created_at: "2026-11-29T00:00:00Z",
    };

    loginStepMock.mockResolvedValue({
      status: "2fa_required",
      message: "Entrez votre code 2FA.",
      user,
    });
    resend2faOtpMock.mockResolvedValue({ message: "Nouveau code envoyé.", dev_otp_code: "998877" });
    verify2faChallengeMock.mockResolvedValue({
      status: "authenticated",
      message: "OK",
      user,
      csrf_token: "csrf-2",
    });

    render(
      <AuthProvider>
        <LoginPage />
      </AuthProvider>
    );

    fireEvent.change(await screen.findByLabelText(/E-mail professionnel/i), {
      target: { value: "juriste" },
    });
    fireEvent.change(screen.getByLabelText(/^Mot de passe(\s*\*)?$/i), {
      target: { value: "StrongPass1234" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Continuer/i }));

    expect(await screen.findByText(/Vérification en deux étapes/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Renvoyer un code par e-mail/i }));
    await waitFor(() => expect(resend2faOtpMock).toHaveBeenCalledTimes(1));
    expect(await screen.findByRole("button", { name: /Renvoyer dans 01:00|Renvoyer dans 00:5/i })).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/Code à 6 chiffres ou code de secours/i), {
      target: { value: "998877" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Valider la connexion/i }));

    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/partenaire"));
  });

  it("valide le token d'invitation et laisse l'invité saisir ses coordonnées", async () => {
    currentSearchParams = new URLSearchParams("token=invite-tok-123");
    verifyInvitationTokenMock.mockResolvedValue({
      valid: true,
      role: "partner_jurist",
      organization: "Barreau",
      expires_at: "2026-11-30T12:00:00Z",
      password_min_length: 12,
    });
    acceptInvitationMock.mockResolvedValue({
      status: "activated",
      message: "Compte activé et e-mail vérifié.",
      username: "me.dossou",
      email: "dossou@justice.bj",
    });

    render(<InvitationPage />);

    expect(await screen.findByText(/Rôle attribué : Juriste Partenaire/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Adresse e-mail invitée/i), {
      target: { value: "dossou@justice.bj" },
    });
    fireEvent.change(screen.getByLabelText(/Nom complet/i), {
      target: { value: "Me Aïcha Dossou" },
    });
    fireEvent.change(screen.getByLabelText(/Nom d'utilisateur/i), {
      target: { value: "me.dossou" },
    });
    fireEvent.change(screen.getByLabelText(/^Mot de passe \(/i), {
      target: { value: "StrongSecret123!" },
    });
    fireEvent.change(screen.getByLabelText(/Confirmer le mot de passe/i), {
      target: { value: "StrongSecret123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Activer mon compte/i }));

    await waitFor(() =>
      expect(acceptInvitationMock).toHaveBeenCalledWith(
        expect.objectContaining({
          token: "invite-tok-123",
          email: "dossou@justice.bj",
          username: "me.dossou",
          full_name: "Me Aïcha Dossou",
        })
      )
    );
    expect(await screen.findByText(/Compte activé avec succès/i)).toBeInTheDocument();
  });

  it("gère la demande puis la confirmation de réinitialisation de mot de passe", async () => {
    requestPasswordResetMock.mockResolvedValue({
      message: "Si ce compte existe, un lien a été envoyé.",
      dev_reset_url: "http://localhost:3000/reset-password?token=rst-999",
    });

    const { unmount } = render(<ResetPasswordPage />);
    fireEvent.change(screen.getByLabelText(/Adresse e-mail associée/i), {
      target: { value: "juriste@lexbenin.bj" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Envoyer le lien de réinitialisation/i }));

    expect(await screen.findByText(/Si ce compte existe/i)).toBeInTheDocument();
    expect(screen.getByText("/reset-password?token=rst-999")).toBeInTheDocument();
    unmount();

    currentSearchParams = new URLSearchParams("token=rst-999");
    verifyPasswordResetTokenMock.mockResolvedValue({
      valid: true,
      expires_at: "2026-11-30T12:00:00Z",
      password_min_length: 12,
    });
    confirmPasswordResetMock.mockResolvedValue({
      message: "Mot de passe réinitialisé avec succès.",
    });

    render(<ResetPasswordPage />);
    expect(await screen.findByText(/Lien vérifié/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Adresse e-mail de votre compte/i), {
      target: { value: "juriste@lexbenin.bj" },
    });
    fireEvent.change(screen.getByLabelText(/^Nouveau mot de passe/i), {
      target: { value: "NewStrongPass99!" },
    });
    fireEvent.change(screen.getByLabelText(/Confirmer le nouveau mot de passe/i), {
      target: { value: "NewStrongPass99!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Réinitialiser le mot de passe/i }));

    expect(await screen.findByText(/Mot de passe réinitialisé avec succès/i)).toBeInTheDocument();
  });

  it("bloque immédiatement le formulaire /reset-password si le jeton est expiré ou invalide (MC-18)", async () => {
    currentSearchParams = new URLSearchParams("token=expired-tok-000000");
    verifyPasswordResetTokenMock.mockRejectedValue(
      new Error("Lien de réinitialisation invalide ou expiré.")
    );

    render(<ResetPasswordPage />);
    expect(await screen.findByText(/Lien invalide ou expiré/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Nouveau mot de passe/i)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Demander un nouveau lien/i })).toHaveAttribute(
      "href",
      "/reset-password"
    );
  });
});
