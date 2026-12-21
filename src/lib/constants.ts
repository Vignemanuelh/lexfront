/**
 * Constantes métier et liens externes centralisés de LexBénin.
 */

export const LAW_REFERENCE_LABEL = "Loi N° 2017-20 modifiée";

export const LEGAL_DISCLAIMER_TEXT =
  "LexBénin est un outil citoyen d'information préventive et ne remplace pas une consultation auprès d'un avocat inscrit au Barreau du Bénin.";

/**
 * Retourne le numéro WhatsApp officiel nettoyé (chiffres uniquement) s'il est configuré.
 */
export function getConfiguredWhatsAppNumber(): string {
  const raw = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "";
  return raw.replace(/[^\d]/g, "");
}

/**
 * Construit l'URL officielle WhatsApp vers LexBénin.
 * Retourne null si aucun numéro valide n'est configuré en production.
 */
export function getWhatsAppUrl(prefill = "Bonjour LexBénin"): string | null {
  const digits = getConfiguredWhatsAppNumber();
  if (!digits || /^2290{8,}$/.test(digits)) {
    return null;
  }
  const query = prefill.trim() ? `?text=${encodeURIComponent(prefill.trim())}` : "";
  return `https://wa.me/${digits}${query}`;
}
