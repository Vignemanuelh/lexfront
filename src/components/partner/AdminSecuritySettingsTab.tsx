"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, RefreshCw, Save, SlidersHorizontal } from "lucide-react";
import { fetchSecuritySettings, updateSecuritySettings } from "@/lib/api";
import type { SecuritySettingsData } from "@/lib/types";
import { CivicCard, PillButton } from "@/components/ui";

export default function AdminSecuritySettingsTab() {
  const [settings, setSettings] = useState<SecuritySettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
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
      setSuccessMsg("Politique de sécurité enregistrée et appliquée immédiatement.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Échec de sauvegarde des paramètres.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <CivicCard elevated className="p-8 text-center">
        <p className="text-xs text-[#525866] dark:text-white/70">
          Chargement des paramètres globaux de sécurité...
        </p>
      </CivicCard>
    );
  }

  return (
    <CivicCard elevated className="w-full p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-[#0066C5] dark:text-[#4EA3FF]" />
            <h3 className="font-editorial text-2xl text-[#0A0D14] dark:text-white">
              Politique de sécurité globale (Super Admin)
            </h3>
          </div>
          <p className="text-xs text-[#525866] dark:text-white/70 mt-1">
            Modifie dynamiquement les durées de session, cookies, verrouillage anti-bruteforce et
            TTL des jetons sans redéploiement.
          </p>
        </div>

        <PillButton type="button" variant="secondary" size="sm" onClick={() => void loadSettings()}>
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Recharger</span>
        </PillButton>
      </div>

      {errorMsg && (
        <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="mb-4 p-3 rounded-xl bg-[#10B981]/10 border border-[#10B981]/25 text-xs text-[#10B981] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="sec-cookie-name"
              className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1"
            >
              Nom du cookie de session
            </label>
            <input
              id="sec-cookie-name"
              type="text"
              required
              value={cookieName}
              onChange={(e) => setCookieName(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="sec-pending-cookie"
              className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1"
            >
              Nom du cookie pending 2FA
            </label>
            <input
              id="sec-pending-cookie"
              type="text"
              required
              value={pendingCookieName}
              onChange={(e) => setPendingCookieName(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="sec-samesite"
              className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1"
            >
              Politique SameSite
            </label>
            <select
              id="sec-samesite"
              value={sameSite}
              onChange={(e) => setSameSite(e.target.value as "lax" | "strict" | "none")}
              className="w-full px-3 py-2 text-sm font-mono rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
            >
              <option value="lax">lax</option>
              <option value="strict">strict</option>
              <option value="none">none</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="sec-session-ttl"
              className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1"
            >
              TTL session standard (minutes)
            </label>
            <input
              id="sec-session-ttl"
              type="number"
              min={5}
              required
              value={sessionTtl}
              onChange={(e) => setSessionTtl(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="sec-remember-ttl"
              className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1"
            >
              TTL Remember Me (minutes)
            </label>
            <input
              id="sec-remember-ttl"
              type="number"
              min={60}
              required
              value={rememberTtl}
              onChange={(e) => setRememberTtl(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="sec-pending-ttl"
              className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1"
            >
              TTL session pending 2FA (minutes)
            </label>
            <input
              id="sec-pending-ttl"
              type="number"
              min={2}
              required
              value={pending2faTtl}
              onChange={(e) => setPending2faTtl(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="sec-cookie-secure"
              className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1"
            >
              Cookie Secure (effectif : {settings?.effective_cookie_secure ? "HTTPS" : "HTTP"})
            </label>
            <select
              id="sec-cookie-secure"
              value={cookieSecureMode}
              onChange={(e) => setCookieSecureMode(e.target.value as "auto" | "true" | "false")}
              className="w-full px-3 py-2 text-sm font-mono rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
            >
              <option value="auto">Automatique (selon environnement)</option>
              <option value="true">Forcé à True (HTTPS requis)</option>
              <option value="false">Forcé à False</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="sec-cookie-domain"
              className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1"
            >
              Cookie Domain (optionnel)
            </label>
            <input
              id="sec-cookie-domain"
              type="text"
              placeholder=".lexbenin.bj"
              value={cookieDomain}
              onChange={(e) => setCookieDomain(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="sec-pw-min"
              className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1"
            >
              Longueur min. mot de passe
            </label>
            <input
              id="sec-pw-min"
              type="number"
              min={8}
              max={128}
              required
              value={passwordMinLen}
              onChange={(e) => setPasswordMinLen(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="sec-max-attempts"
              className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1"
            >
              Essais login avant verrouillage
            </label>
            <input
              id="sec-max-attempts"
              type="number"
              min={3}
              required
              value={maxAttempts}
              onChange={(e) => setMaxAttempts(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="sec-lockout-mins"
              className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1"
            >
              Durée verrouillage (minutes)
            </label>
            <input
              id="sec-lockout-mins"
              type="number"
              min={1}
              required
              value={lockoutMins}
              onChange={(e) => setLockoutMins(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="sec-invite-ttl"
              className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1"
            >
              TTL lien invitation (minutes)
            </label>
            <input
              id="sec-invite-ttl"
              type="number"
              min={5}
              required
              value={inviteTtl}
              onChange={(e) => setInviteTtl(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="sec-reset-ttl"
              className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1"
            >
              TTL reset mot de passe (minutes)
            </label>
            <input
              id="sec-reset-ttl"
              type="number"
              min={2}
              required
              value={resetTtl}
              onChange={(e) => setResetTtl(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="sec-otp-ttl"
              className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1"
            >
              TTL code OTP 2FA (minutes)
            </label>
            <input
              id="sec-otp-ttl"
              type="number"
              min={2}
              required
              value={otpTtl}
              onChange={(e) => setOtpTtl(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="sec-rate-auth"
              className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1"
            >
              Rate-limit login / 2FA (req/min)
            </label>
            <input
              id="sec-rate-auth"
              type="number"
              min={3}
              required
              value={rateAuth}
              onChange={(e) => setRateAuth(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="sec-rate-invite"
              className="block text-xs font-semibold text-[#0A0D14] dark:text-white mb-1"
            >
              Rate-limit invitation (req/min)
            </label>
            <input
              id="sec-rate-invite"
              type="number"
              min={3}
              required
              value={rateInvite}
              onChange={(e) => setRateInvite(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono rounded-xl bg-[#FAF9F6] dark:bg-[#0B0D12] border border-black/15 dark:border-white/15 text-[#0A0D14] dark:text-white"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-black/10 dark:border-white/10">
          <span className="text-xs font-mono text-[#525866] dark:text-white/55">
            Dernière modification :{" "}
            {settings?.updated_at ? new Date(settings.updated_at).toLocaleString("fr-FR") : "-"}
          </span>
          <PillButton type="submit" variant="primary" size="lg" disabled={saving}>
            <Save className="w-4 h-4" />
            <span>{saving ? "Application..." : "Appliquer la politique de sécurité"}</span>
          </PillButton>
        </div>
      </form>
    </CivicCard>
  );
}
