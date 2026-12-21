import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import SessionsManager from "@/components/auth/SessionsManager";
import SecurityProfileCard from "@/components/auth/SecurityProfileCard";
import AdminUsersTab from "@/components/partner/AdminUsersTab";
import AdminSecuritySettingsTab from "@/components/partner/AdminSecuritySettingsTab";
import { AuthProvider } from "@/lib/auth";
import type { UserProfile } from "@/lib/types";

const fetchMySessionsMock = vi.fn();
const revokeMySessionMock = vi.fn();
const logoutAllOtherSessionsMock = vi.fn();
const updateMyProfileMock = vi.fn();
const regenerateBackupCodesMock = vi.fn();
const fetchAdminUsersMock = vi.fn();
const createAdminUserAndInviteMock = vi.fn();
const updateAdminUserMock = vi.fn();
const fetchAuditLogsMock = vi.fn();
const fetchSecuritySettingsMock = vi.fn();
const updateSecuritySettingsMock = vi.fn();

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    fetchMySessions: (...args: unknown[]) => fetchMySessionsMock(...args),
    revokeMySession: (...args: unknown[]) => revokeMySessionMock(...args),
    logoutAllOtherSessions: (...args: unknown[]) => logoutAllOtherSessionsMock(...args),
    updateMyProfile: (...args: unknown[]) => updateMyProfileMock(...args),
    regenerateBackupCodes: (...args: unknown[]) => regenerateBackupCodesMock(...args),
    fetchAdminUsers: (...args: unknown[]) => fetchAdminUsersMock(...args),
    createAdminUserAndInvite: (...args: unknown[]) => createAdminUserAndInviteMock(...args),
    updateAdminUser: (...args: unknown[]) => updateAdminUserMock(...args),
    fetchAuditLogs: (...args: unknown[]) => fetchAuditLogsMock(...args),
    fetchSecuritySettings: (...args: unknown[]) => fetchSecuritySettingsMock(...args),
    updateSecuritySettings: (...args: unknown[]) => updateSecuritySettingsMock(...args),
  };
});

const superAdmin: UserProfile = {
  id: "u-sa",
  username: "super.admin",
  email: "sa@lexbenin.bj",
  full_name: "Super Admin",
  role: "super_admin",
  is_active: true,
  created_at: "2026-11-01T00:00:00Z",
};

const regularAdmin: UserProfile = {
  ...superAdmin,
  id: "u-adm",
  username: "admin.benin",
  email: "admin@lexbenin.bj",
  role: "admin",
};

describe("Gestion des sessions, profil, administration des comptes et politique sécurité", () => {
  beforeEach(() => {
    fetchMySessionsMock.mockReset();
    revokeMySessionMock.mockReset();
    logoutAllOtherSessionsMock.mockReset();
    updateMyProfileMock.mockReset();
    regenerateBackupCodesMock.mockReset();
    fetchAdminUsersMock.mockReset();
    createAdminUserAndInviteMock.mockReset();
    updateAdminUserMock.mockReset();
    fetchAuditLogsMock.mockReset();
    fetchSecuritySettingsMock.mockReset();
    updateSecuritySettingsMock.mockReset();
  });

  it("liste les sessions DB et permet de révoquer une autre session ou toutes les autres", async () => {
    fetchMySessionsMock.mockResolvedValue([
      {
        id: "sess-curr",
        user_id: "u-sa",
        session_state: "active",
        remember_me: false,
        ip_address: "41.85.160.1",
        user_agent: "Firefox Linux",
        created_at: "2026-11-29T08:00:00Z",
        last_seen_at: "2026-11-29T10:00:00Z",
        expires_at: "2026-11-29T18:00:00Z",
        is_current: true,
        is_active: true,
      },
      {
        id: "sess-mobile",
        user_id: "u-sa",
        session_state: "active",
        remember_me: true,
        ip_address: "197.234.220.2",
        user_agent: "Chrome Android",
        created_at: "2026-11-28T08:00:00Z",
        last_seen_at: "2026-11-29T09:00:00Z",
        expires_at: "2026-12-28T08:00:00Z",
        is_current: false,
        is_active: true,
      },
    ]);
    revokeMySessionMock.mockResolvedValue(undefined);
    logoutAllOtherSessionsMock.mockResolvedValue(1);

    render(
      <AuthProvider initialUser={superAdmin}>
        <SessionsManager />
      </AuthProvider>
    );

    expect(await screen.findByTestId("session-row-sess-curr")).toBeInTheDocument();
    expect(screen.getByTestId("session-row-sess-mobile")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^Révoquer$/i }));
    expect(await screen.findByText(/Révoquer cette session \?/i)).toBeInTheDocument();
    const confirmRevokeBtns = screen.getAllByRole("button", { name: /^Révoquer$/i });
    fireEvent.click(confirmRevokeBtns[confirmRevokeBtns.length - 1]);
    await waitFor(() => expect(revokeMySessionMock).toHaveBeenCalledWith("sess-mobile"));

    fireEvent.click(screen.getByRole("button", { name: /Déconnecter les autres appareils/i }));
    expect(await screen.findByText(/Déconnecter tous les autres appareils \?/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Tout déconnecter/i }));
    await waitFor(() => expect(logoutAllOtherSessionsMock).toHaveBeenCalledWith(true));
  });

  it("permet de mettre à jour ses coordonnées et de régénérer les codes de secours", async () => {
    const updatedUser = { ...superAdmin, full_name: "Me Emmanuel" };
    updateMyProfileMock.mockResolvedValue(updatedUser);
    regenerateBackupCodesMock.mockResolvedValue(["XXXX-1111", "YYYY-2222"]);
    const onUpdated = vi.fn();

    render(<SecurityProfileCard user={superAdmin} onUserUpdated={onUpdated} />);

    fireEvent.change(screen.getByLabelText(/Nom complet/i), {
      target: { value: "Me Emmanuel" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Mettre à jour mes coordonnées/i }));

    await waitFor(() => expect(onUpdated).toHaveBeenCalledWith(updatedUser));

    fireEvent.change(screen.getByLabelText(/Mot de passe actuel pour régénération/i), {
      target: { value: "Pass1234!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Régénérer 8 codes/i }));
    expect(await screen.findByText(/Régénérer les 8 codes de secours 2FA \?/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Oui, régénérer/i }));

    expect(await screen.findByText("XXXX-1111")).toBeInTheDocument();
  });

  it("restreint les rôles créables pour un admin et envoie une invitation sans mot de passe", async () => {
    fetchAdminUsersMock.mockResolvedValue([
      {
        ...regularAdmin,
        id: "u-jur",
        username: "me.kossi",
        email: "kossi@barreau.bj",
        role: "partner_jurist",
        failed_login_attempts: 0,
        active_sessions_count: 1,
        has_pending_invite: false,
        email_verified_at: "2026-11-10T00:00:00Z",
        two_factor_confirmed_at: "2026-11-10T01:00:00Z",
      },
    ]);
    fetchAuditLogsMock.mockResolvedValue([
      {
        id: "log-1",
        event_type: "user_invited",
        actor_email: "admin@lexbenin.bj",
        target_email: "kossi@barreau.bj",
        ip_address: "127.0.0.1",
        details: {},
        created_at: "2026-11-29T09:00:00Z",
      },
    ]);
    createAdminUserAndInviteMock.mockResolvedValue({
      user: {
        ...regularAdmin,
        id: "u-new",
        username: "audit.apdp",
        email: "audit@apdp.bj",
        role: "auditor",
        failed_login_attempts: 0,
        active_sessions_count: 0,
        has_pending_invite: true,
      },
      invitation_sent: true,
      expires_at: "2026-11-29T12:00:00Z",
      message: "Invitation envoyée à audit@apdp.bj.",
    });

    render(<AdminUsersTab currentUser={regularAdmin} />);

    const roleTrigger = await screen.findByLabelText(/Rôle attribué/i);
    fireEvent.click(roleTrigger);
    const options = await screen.findAllByRole("option");
    expect(options.map((o) => o.textContent)).toEqual([
      "Juriste Partenaire",
      "Auditeur (Lecture seule)",
    ]);
    fireEvent.click(screen.getByRole("option", { name: /Auditeur/i }));

    fireEvent.change(screen.getByLabelText(/E-mail du nouvel utilisateur/i), {
      target: { value: "audit@apdp.bj" },
    });
    fireEvent.change(screen.getByLabelText(/Nom d'utilisateur suggéré/i), {
      target: { value: "audit.apdp" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Créer & Envoyer l'invitation/i }));

    await waitFor(() =>
      expect(createAdminUserAndInviteMock).toHaveBeenCalledWith(
        expect.objectContaining({
          email: "audit@apdp.bj",
          username: "audit.apdp",
          role: "auditor",
        })
      )
    );
    expect(await screen.findByText(/Invitation envoyée à audit@apdp.bj/i)).toBeInTheDocument();
  });

  it("permet au super_admin de consulter et modifier les paramètres globaux de sécurité", async () => {
    const initialSettings = {
      session_cookie_name: "lexbenin_session",
      pending_cookie_name: "lexbenin_pending_2fa",
      session_ttl_minutes: 480,
      session_remember_ttl_minutes: 43200,
      pending_2fa_ttl_minutes: 10,
      session_cookie_secure: null,
      effective_cookie_secure: false,
      session_cookie_samesite: "lax" as const,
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
    };

    fetchSecuritySettingsMock.mockResolvedValue(initialSettings);
    updateSecuritySettingsMock.mockResolvedValue({
      ...initialSettings,
      password_min_length: 14,
    });

    render(<AdminSecuritySettingsTab />);

    const minLenInput = (await screen.findByLabelText(/Longueur min\. mot de passe/i, {
      selector: "input",
    })) as HTMLInputElement;
    expect(minLenInput.value).toBe("12");

    fireEvent.change(minLenInput, { target: { value: "14" } });
    fireEvent.click(
      screen.getByRole("button", { name: /Appliquer la politique de sécurité/i })
    );
    expect(
      await screen.findByText(/Appliquer la nouvelle politique de sécurité \?/i)
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Confirmer et appliquer/i }));

    await waitFor(() =>
      expect(updateSecuritySettingsMock).toHaveBeenCalledWith(
        expect.objectContaining({ password_min_length: 14 })
      )
    );
    expect(
      await screen.findByText(/Politique de sécurité enregistrée et appliquée/i)
    ).toBeInTheDocument();
  });
});
