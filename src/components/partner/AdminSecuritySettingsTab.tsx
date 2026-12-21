"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, RefreshCw, Save, SlidersHorizontal } from "lucide-react";
import { fetchSecuritySettings, updateSecuritySettings } from "@/lib/api";
import { formatBeninDateTime } from "@/lib/formatters";
import type { SecuritySettingsData } from "@/lib/types";
import {
  CivicCard,
  CivicInput,
  CivicNumberStepper,
  CivicSelect,
  ConfirmDialog,
  PillButton,
  useToast,
} from "@/components/ui";

const SAMESITE_OPTIONS = [
  { value: "lax", label: "Lax (recommandé : équilibre sécurité / navigation)" },
  { value: "strict", label: "Strict (isolation maximale, bloque les redirections externes)" },
  { value: "none", label: "None (inter-domaines, HTTPS obligatoire)" },
];

const COOKIE_SECURE_OPTIONS = [
  { value: "auto", label: "Automatique (selon environnement)" },
  { value: "true", label: "Forcé à True (HTTPS requis)" },
  { value: "false", label: "Forcé à False (HTTP local)" },
];

export default function AdminSecuritySettingsTab() {
  const { notify } = useToast();
  const [settings, setSettings] = useState<SecuritySettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [cookieName, setCookieName] = useState("");
  const [pendingCookieName, setPendingCookieName] = useState("");
  const [sessionTtl, setSessionTtl] = useState(480);
  const [rememberTtl, setRememberTtl] = useState(43200);
  const [pending2faTtl, setPending2faTtl] = useState(10);
  const [sameSite, setSameSite] = useState<"lax" | "strict" | "none">("lax");
  const [cookieDomain, setCookieDomain] = useState("");
  const [cookieSecureMode, setCookieSecureMode] = useState<"auto" | "true" | "false">("auto");
  const [passwordMinLen, setPasswordMinLen] = useState(12);
  const [maxAttempts, setMaxAttempts] = useState(5);
  const [lockoutMins, setLockoutMins] = useState(15);
  const [inviteTtl, setInviteTtl] = useState(60);
  const [resetTtl, setResetTtl] = useState(15);
  const [otpTtl, setOtpTtl] = useState(10);
  const [rateAuth, setRateAuth] = useState(10);
  const [rateInvite, setRateInvite] = useState(10);

  const hydrateForm = (data: SecuritySettingsData) => {
    setSettings(data);
    setCookieName(data.session_cookie_name);
    setPendingCookieName(data.pending_cookie_name);
    setSessionTtl(data.session_ttl_minutes);
    setRememberTtl(data.session_remember_ttl_minutes);
    setPending2faTtl(data.pending_2fa_ttl_minutes);
    setSameSite(data.session_cookie_samesite);
    setCookieDomain(data.session_cookie_domain || "");
    if (data.session_cookie_secure === null || data.session_cookie_secure === undefined) {
      setCookieSecureMode("auto");
    } else {
      setCookieSecureMode(data.session_cookie_secure ? "true" : "false");
    }
    setPasswordMinLen(data.password_min_length);
    setMaxAttempts(data.max_failed_login_attempts);
    setLockoutMins(data.login_lockout_minutes);
    setInviteTtl(data.admin_invite_ttl_minutes);
    setResetTtl(data.password_reset_ttl_minutes);
    setOtpTtl(data.otp_ttl_minutes);
    setRateAuth(data.rate_limit_auth_per_min);
    setRateInvite(data.rate_limit_invite_per_min);
  };

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchSecuritySettings();
      hydrateForm(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erreur de lecture des paramètres.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleRequestSave = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setConfirmSaveOpen(true);
  };

  const executeSave = async () => {
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const updated = await updateSecuritySettings({
        session_cookie_name: cookieName.trim(),
        pending_cookie_name: pendingCookieName.trim(),
        session_ttl_minutes: Number(sessionTtl),
        session_remember_ttl_minutes: Number(rememberTtl),
        pending_2fa_ttl_minutes: Number(pending2faTtl),
        session_cookie_samesite: sameSite,
        session_cookie_domain: cookieDomain.trim() || null,
        session_cookie_secure:
          cookieSecureMode === "auto" ? null : cookieSecureMode === "true",
        clear_cookie_secure: cookieSecureMode === "auto",
        password_min_length: Number(passwordMinLen),
        max_failed_login_attempts: Number(maxAttempts),
        login_lockout_minutes: Number(lockoutMins),
        admin_invite_ttl_minutes: Number(inviteTtl),
        password_reset_ttl_minutes: Number(resetTtl),
        otp_ttl_minutes: Number(otpTtl),
        rate_limit_auth_per_min: Number(rateAuth),
        rate_limit_invite_per_min: Number(rateInvite),
      });
      hydrateForm(updated);
      setConfirmSaveOpen(false);
      const message = "Politique de sécurité enregistrée et appliquée immédiatement.";
      setSuccessMsg(message);
      notify(message, "success");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Échec de sauvegarde des paramètres.";
      setErrorMsg(message);
      setConfirmSaveOpen(false);
      notify(message, "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <CivicCard elevated className="p-6 space-y-4">
        <div className="h-6 w-64 rounded-lg bg-surface-subtle animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="h-3 w-32 rounded bg-surface-subtle animate-pulse" />
              <div className="h-12 w-full rounded-xl bg-surface-subtle animate-pulse" />
            </div>
          ))}
        </div>
      </CivicCard>
    );
  }

  return (
    <CivicCard elevated className="w-full">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div>
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-accent-link shrink-0" aria-hidden="true" />
            <h3 className="font-editorial text-2xl text-ink font-semibold">
              Politique de sécurité globale (Super Admin)
            </h3>
          </div>
          <p className="text-xs text-ink-muted mt-1">
            Modifie dynamiquement les durées de session, cookies, verrouillage anti-force brute et
            durées de vie des jetons sans redéploiement.
          </p>
        </div>

        <PillButton
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => void loadSettings()}
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Recharger</span>
        </PillButton>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-300 flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="mb-4 p-3 rounded-xl bg-status-success-bg border border-emerald-500/25 text-xs text-status-success flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleRequestSave} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
          <CivicInput
            id="sec-cookie-name"
            label="Nom du cookie de session"
            type="text"
            required
            fieldSize="form"
            value={cookieName}
            onChange={(e) => setCookieName(e.target.value)}
            className="font-mono"
          />

          <CivicInput
            id="sec-pending-cookie"
            label="Nom du cookie pending 2FA"
            type="text"
            required
            fieldSize="form"
            value={pendingCookieName}
            onChange={(e) => setPendingCookieName(e.target.value)}
            className="font-mono"
          />

          <CivicSelect
            id="sec-samesite"
            label="Politique SameSite"
            fieldSize="form"
            value={sameSite}
            onChange={(val) => setSameSite(val as "lax" | "strict" | "none")}
            options={SAMESITE_OPTIONS}
          />

          <CivicNumberStepper
            id="sec-session-ttl"
            label="Durée session standard"
            unit="minutes"
            min={15}
            max={43200}
            step={15}
            required
            value={sessionTtl}
            onChange={setSessionTtl}
          />

          <CivicNumberStepper
            id="sec-remember-ttl"
            label="Durée session mémorisée"
            unit="minutes"
            min={60}
            max={129600}
            step={60}
            required
            value={rememberTtl}
            onChange={setRememberTtl}
          />

          <CivicNumberStepper
            id="sec-pending-ttl"
            label="Durée session attente 2FA"
            unit="minutes"
            min={3}
            max={60}
            step={1}
            required
            value={pending2faTtl}
            onChange={setPending2faTtl}
          />

          <CivicSelect
            id="sec-cookie-secure"
            label={`Cookie Secure (effectif : ${settings?.effective_cookie_secure ? "HTTPS" : "HTTP"})`}
            fieldSize="form"
            value={cookieSecureMode}
            onChange={(val) => setCookieSecureMode(val as "auto" | "true" | "false")}
            options={COOKIE_SECURE_OPTIONS}
          />

          <CivicInput
            id="sec-cookie-domain"
            label="Domaine du cookie (optionnel)"
            type="text"
            fieldSize="form"
            placeholder=".lexbenin.bj"
            value={cookieDomain}
            onChange={(e) => setCookieDomain(e.target.value)}
            className="font-mono"
          />

          <CivicNumberStepper
            id="sec-pw-min"
            label="Longueur min. mot de passe"
            unit="caractères"
            min={8}
            max={128}
            step={1}
            required
            value={passwordMinLen}
            onChange={setPasswordMinLen}
          />

          <CivicNumberStepper
            id="sec-max-attempts"
            label="Essais login avant verrouillage"
            min={3}
            max={20}
            step={1}
            required
            value={maxAttempts}
            onChange={setMaxAttempts}
          />

          <CivicNumberStepper
            id="sec-lockout-mins"
            label="Durée de verrouillage"
            unit="minutes"
            min={1}
            max={1440}
            step={1}
            required
            value={lockoutMins}
            onChange={setLockoutMins}
          />

          <CivicNumberStepper
            id="sec-invite-ttl"
            label="Validité lien d'invitation"
            unit="minutes"
            min={10}
            max={10080}
            step={10}
            required
            value={inviteTtl}
            onChange={setInviteTtl}
          />

          <CivicNumberStepper
            id="sec-reset-ttl"
            label="Validité reset mot de passe"
            unit="minutes"
            min={2}
            max={120}
            step={1}
            required
            value={resetTtl}
            onChange={setResetTtl}
          />

          <CivicNumberStepper
            id="sec-otp-ttl"
            label="Validité code OTP 2FA"
            unit="minutes"
            min={2}
            max={60}
            step={1}
            required
            value={otpTtl}
            onChange={setOtpTtl}
          />

          <CivicNumberStepper
            id="sec-rate-auth"
            label="Limite requêtes login / 2FA"
            unit="req/min"
            min={3}
            max={120}
            step={1}
            required
            value={rateAuth}
            onChange={setRateAuth}
          />

          <CivicNumberStepper
            id="sec-rate-invite"
            label="Limite requêtes invitation"
            unit="req/min"
            min={3}
            max={120}
            step={1}
            required
            value={rateInvite}
            onChange={setRateInvite}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-line">
          <span className="text-xs font-mono text-ink-muted tabular-nums">
            Dernière modification :{" "}
            {settings?.updated_at ? formatBeninDateTime(settings.updated_at) : "Non modifiée"}
          </span>
          <PillButton
            type="submit"
            variant="primary"
            size="lg"
            loading={saving}
            loadingLabel="Application..."
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>Appliquer la politique de sécurité</span>
          </PillButton>
        </div>
      </form>

      <ConfirmDialog
        open={confirmSaveOpen}
        title="Appliquer la nouvelle politique de sécurité ?"
        description="Ces paramètres (durées de session, cookies, verrouillage et limites de requêtes) s'appliquent immédiatement à l'ensemble de la plateforme sans redéploiement."
        confirmLabel="Confirmer et appliquer"
        cancelLabel="Annuler"
        isSubmitting={saving}
        onConfirm={() => void executeSave()}
        onCancel={() => {
          if (!saving) setConfirmSaveOpen(false);
        }}
      />
    </CivicCard>
  );
}
