/**
 * Formatage localisé (fuseau Africa/Porto-Novo) et dictionnaires humains
 * empêchant toute fuite d'enum technique brute ou de snake_case dans l'UI (MC-24).
 */

export const BENIN_TIMEZONE = "Africa/Porto-Novo";

function parseDateSafe(input: string | Date | null | undefined): Date | null {
  if (!input) return null;
  if (input instanceof Date) return Number.isNaN(input.getTime()) ? null : input;
  const raw = input.trim();
  if (!raw) return null;
  // Les dates ISO naïves issues du backend Python sont en UTC : ajouter Z si aucun offset n'est présent
  const normalized =
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(raw) && !/(Z|[+-]\d{2}:\d{2})$/i.test(raw)
      ? `${raw}Z`
      : raw;
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Formate une date et heure réelle dans le fuseau horaire du Bénin (Africa/Porto-Novo).
 */
export function formatBeninDateTime(input: string | Date | null | undefined): string {
  const date = parseDateSafe(input);
  if (!date) return "Date indisponible";
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: BENIN_TIMEZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

/**
 * Formate une date seule dans le fuseau horaire du Bénin.
 */
export function formatBeninDate(input: string | Date | null | undefined): string {
  const date = parseDateSafe(input);
  if (!date) return "Date indisponible";
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: BENIN_TIMEZONE,
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

/**
 * Retourne une clé jour AAAA-MM-JJ dans le fuseau Africa/Porto-Novo.
 */
export function getBeninDayKey(input: string | Date | null | undefined): string {
  const date = parseDateSafe(input);
  if (!date) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: BENIN_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/**
 * Libellé relatif de séparateur de jour pour le chat (« Aujourd'hui », « Hier », ou date complète).
 */
export function formatBeninRelativeDay(input: string | Date | null | undefined): string {
  const date = parseDateSafe(input);
  if (!date) return "";
  const key = getBeninDayKey(date);
  const todayKey = getBeninDayKey(new Date());
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const yesterdayKey = getBeninDayKey(yesterday);
  if (key === todayKey) return "Aujourd'hui";
  if (key === yesterdayKey) return "Hier";
  return formatBeninDate(date);
}

/**
 * Formate un temps court HH:mm dans le fuseau horaire du Bénin.
 */
export function formatBeninTime(input: string | Date | null | undefined): string {
  const date = parseDateSafe(input);
  if (!date) return "";
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: BENIN_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

/**
 * Formate un nombre de secondes en MM:SS.
 */
export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export const ESCALATION_STATUS_LABELS: Record<string, string> = {
  PENDING: "En attente",
  IN_REVIEW: "En cours d'analyse",
  RESOLVED: "Résolu",
  REJECTED: "Rejeté",
};

export const ESCALATION_REASON_LABELS: Record<string, string> = {
  ZONE_GRISE: "Zone grise / Cas complexe",
  HARCELEMENT: "Atteinte à l'image / Harcèlement",
  DIFFAMATION: "Diffamation en ligne",
  USURPATION: "Usurpation d'identité",
  ARNAQUE_FINANCIERE: "Arnaque Mobile Money",
  AUTRE: "Autre différend",
};

export const AUDIT_EVENT_LABELS: Record<string, string> = {
  user_created: "Création de compte",
  user_invited: "Invitation envoyée",
  invitation_sent: "Invitation envoyée",
  invitation_accepted: "Compte activé",
  password_defined: "Mot de passe défini",
  "2fa_enrolled": "Double authentification activée",
  "2fa_verified": "Vérification 2FA réussie",
  "2fa_backup_regenerated": "Codes de secours régénérés",
  login_success: "Connexion réussie",
  login_failed: "Échec de connexion",
  logout: "Déconnexion",
  session_revoked: "Session révoquée",
  user_updated: "Compte modifié",
  user_role_changed: "Rôle modifié",
  user_disabled: "Compte désactivé",
  user_enabled: "Compte réactivé",
  password_reset_requested: "Demande de réinitialisation",
  security_settings_updated: "Politique de sécurité mise à jour",
  corpus_uploaded: "Corpus législatif mis à jour",
};

export const SESSION_STATE_LABELS: Record<string, string> = {
  active: "Active",
  pending_2fa: "En attente 2FA",
  pending_2fa_enroll: "Enrôlement 2FA requis",
  revoked: "Révoquée",
};

export const REVOKED_REASON_LABELS: Record<string, string> = {
  user_logout: "Déconnexion manuelle",
  logout_all: "Déconnexion des autres appareils",
  password_changed: "Mot de passe modifié",
  password_reset: "Mot de passe réinitialisé",
  admin_revoked: "Révoquée par un administrateur",
  user_disabled: "Compte désactivé",
  expired: "Session expirée",
};

export function getHumanLabel(
  map: Record<string, string>,
  rawKey: string | null | undefined,
  fallback = "Non renseigné"
): string {
  if (!rawKey) return fallback;
  const trimmed = rawKey.trim();
  if (!trimmed) return fallback;
  if (map[trimmed]) return map[trimmed];
  return trimmed.replace(/[_-]+/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}

/**
 * Transforme un User-Agent brut en libellé lisible (navigateur + système).
 */
export function formatUserAgent(ua: string | null | undefined): string {
  if (!ua || !ua.trim()) return "Appareil non identifié";
  const text = ua.trim();
  // Si déjà court et lisible (ex. "Firefox Linux", "Chrome Android")
  if (text.length <= 40 && !text.includes("Mozilla/")) {
    return text;
  }

  let browser = "Navigateur web";
  if (/Edg\//i.test(text)) browser = "Microsoft Edge";
  else if (/OPR\/|Opera/i.test(text)) browser = "Opera";
  else if (/Chrome\//i.test(text)) browser = "Google Chrome";
  else if (/Firefox\//i.test(text)) browser = "Mozilla Firefox";
  else if (/Safari\//i.test(text)) browser = "Safari";

  let os = "";
  if (/Android/i.test(text)) os = "Android";
  else if (/iPhone|iPad|iOS/i.test(text)) os = "iOS";
  else if (/Windows/i.test(text)) os = "Windows";
  else if (/Mac OS X|Macintosh/i.test(text)) os = "macOS";
  else if (/Linux/i.test(text)) os = "Linux";

  return os ? `${browser} sur ${os}` : browser;
}
