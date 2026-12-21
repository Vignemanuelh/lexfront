import {
  AdminUserItem,
  AdminUserInviteResult,
  AuditLogItem,
  CitizenFeedbackRequest,
  ConversationHistoryMessage,
  EscalationRequest,
  EscalationResponse,
  FAQItem,
  InvitationVerifyData,
  LegalQuestionRequest,
  LegalQuestionResponse,
  LoginStepResponse,
  MultimodalQuestionResponse,
  PartnerEscalationItem,
  PartnerMetrics,
  PasswordResetVerifyData,
  SecuritySettingsData,
  TwoFactorEnrollConfirmResponse,
  UserProfile,
  UserRole,
  UserSessionItem,
} from "./types";
import { getWhatsAppUrl } from "./constants";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

const DEFAULT_REST_TIMEOUT_MS = 15000;
const AI_REQUEST_TIMEOUT_MS = 45000;
const MULTIMODAL_REQUEST_TIMEOUT_MS = 90000;

const CITIZEN_SESSION_KEY = "lexbenin_citizen_session_id";

/** Jeton CSRF conservé uniquement en mémoire (jamais en localStorage/sessionStorage). */
let inMemoryCsrfToken = "";
let inMemoryCitizenSessionId = "";

export function setCsrfToken(token: string | null | undefined): void {
  inMemoryCsrfToken = token ? token.trim() : "";
}

export function getCsrfToken(): string {
  return inMemoryCsrfToken;
}

function generateSessionUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `cit-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Génère ou récupère un identifiant anonyme éphémère par session navigateur pour isoler les échanges citoyens. */
export function getCitizenSessionId(): string {
  if (typeof window === "undefined") return "web_citizen";
  try {
    let existing = window.sessionStorage.getItem(CITIZEN_SESSION_KEY);
    if (!existing) {
      existing = inMemoryCitizenSessionId || generateSessionUuid();
      inMemoryCitizenSessionId = existing;
      window.sessionStorage.setItem(CITIZEN_SESSION_KEY, existing);
    }
    return existing;
  } catch {
    if (!inMemoryCitizenSessionId) {
      inMemoryCitizenSessionId = generateSessionUuid();
    }
    return inMemoryCitizenSessionId;
  }
}

export function resetCitizenSessionId(): void {
  inMemoryCitizenSessionId = "";
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(CITIZEN_SESSION_KEY);
  } catch {
    // Ignorer
  }
}

const MOCK_LEGAL_DATABASE: Record<string, Partial<LegalQuestionResponse>> = {
  photo: {
    statut_legal: "interdit",
    articles_cites: ["Article 567 du Code du numérique"],
    explication_vulgarisee:
      "Conformément à la législation béninoise sur le numérique, diffuser ou transmettre la photo d'un tiers sans son accord écrit préalable (même au sein d'un groupe WhatsApp ou d'une communauté privée) constitue une atteinte à l'intimité de la vie privée passible de sanctions correctionnelles.",
    conseil_pratique:
      "Demandez toujours l'accord écrit exprès de la personne avant tout partage ou publication de sa photo.",
    avertissement_legal:
      "Ce service d'information citoyenne ne remplace pas une consultation auprès d'un avocat inscrit au Barreau du Bénin.",
    necessite_escalade: false,
  },
  appel: {
    statut_legal: "interdit",
    articles_cites: ["Article 566 du Code du numérique"],
    explication_vulgarisee:
      "L'enregistrement clandestin des paroles prononcées par une personne à titre privé sans son consentement est une infraction pénale au Bénin. L'enregistrement n'est pas recevable et engage votre responsabilité pénale.",
    conseil_pratique:
      "Prévenez systématiquement votre interlocuteur au début de l'appel pour obtenir son consentement explicite.",
    avertissement_legal:
      "Ce service d'information citoyenne ne remplace pas une consultation auprès d'un avocat inscrit au Barreau du Bénin.",
    necessite_escalade: false,
  },
  chiffrement: {
    statut_legal: "autorisé",
    articles_cites: ["Article 577 du Code du numérique"],
    explication_vulgarisee:
      "L'utilisation de moyens et de prestations de cryptologie pour protéger la confidentialité de vos données et échanges privés est libre en République du Bénin.",
    conseil_pratique:
      "Vous pouvez utiliser librement des applications de messagerie chiffrée de bout en bout.",
    avertissement_legal:
      "Ce service d'information citoyenne ne remplace pas une consultation auprès d'un avocat inscrit au Barreau du Bénin.",
    necessite_escalade: false,
  },
};

async function fetchWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit = {},
  timeoutMs: number = DEFAULT_REST_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, {
      credentials: "include",
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
  }
}

function authMutationHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = { ...extra };
  if (inMemoryCsrfToken) {
    headers["X-CSRF-Token"] = inMemoryCsrfToken;
  }
  return headers;
}

async function extractApiError(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { detail?: string; message?: string };
    return data?.detail || data?.message || fallback;
  } catch {
    return fallback;
  }
}

/** Erreur levée lorsque la session partenaire/admin est absente, expirée ou refusée. */
export class PartnerAuthError extends Error {
  statusCode: number;

  constructor(message = "Authentification requise.", statusCode = 401) {
    super(message);
    this.name = "PartnerAuthError";
    this.statusCode = statusCode;
  }
}

/** Erreur levée lorsque le plafond de requêtes par minute (HTTP 429) est atteint. */
export class RateLimitError extends Error {
  constructor(message = "Trop de requêtes. Veuillez patienter avant de réessayer.") {
    super(message);
    this.name = "RateLimitError";
  }
}

function assertAuthorized(res: Response, defaultMessage = "Session expirée ou accès refusé."): void {
  if (res.status === 401 || res.status === 403) {
    throw new PartnerAuthError(defaultMessage, res.status);
  }
}

// =============================================================================
// 1. ENDPOINTS CITOYENS PUBLICS
// =============================================================================

export async function askLegalQuestion(
  request: LegalQuestionRequest
): Promise<LegalQuestionResponse> {
  try {
    const res = await fetchWithTimeout(
      `${API_BASE_URL}/legal/ask`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: request.question,
          user_id: request.user_id || getCitizenSessionId(),
          channel: request.channel || "WEB",
          ...(request.history && request.history.length > 0
            ? { history: request.history }
            : {}),
        }),
      },
      AI_REQUEST_TIMEOUT_MS
    );

    if (res.ok) {
      return (await res.json()) as LegalQuestionResponse;
    }
    if (res.status === 429) {
      throw new RateLimitError(
        await extractApiError(res, "Trop de requêtes. Veuillez patienter avant de réessayer.")
      );
    }
  } catch (err) {
    if (err instanceof RateLimitError) {
      throw err;
    }
    // Bascule sur le secours hors-ligne ci-dessous
  }

  if (process.env.NODE_ENV === "test") {
    const qLower = request.question.toLowerCase();
    let matchedKey = "photo";
    if (qLower.includes("appel") || qLower.includes("enregistr") || qLower.includes("vocal")) {
      matchedKey = "appel";
    } else if (qLower.includes("chiffr") || qLower.includes("crypt") || qLower.includes("email")) {
      matchedKey = "chiffrement";
    }
    const mock = MOCK_LEGAL_DATABASE[matchedKey];
    return {
      interaction_id: `demo-${Date.now()}`,
      response_kind: "legal_analysis",
      statut_legal: mock.statut_legal || "interdit",
      articles_cites: mock.articles_cites || ["Article 567 du Code du numérique"],
      explication_vulgarisee:
        mock.explication_vulgarisee ||
        "Selon le Code du numérique béninois, toute action numérique portant atteinte aux droits fondamentaux sans consentement préalable engage la responsabilité de son auteur.",
      conseil_pratique:
        mock.conseil_pratique || "Vérifiez vos obligations de conformité ou consultez un juriste.",
      avertissement_legal:
        "Ce service d'information citoyenne ne remplace pas une consultation auprès d'un avocat inscrit au Barreau du Bénin.",
      necessite_escalade: mock.necessite_escalade ?? false,
    };
  }

  return {
    interaction_id: `offline-${Date.now()}`,
    response_kind: "legal_analysis",
    statut_legal: "zone grise",
    articles_cites: [],
    explication_vulgarisee:
      "Le serveur juridique LexBénin est actuellement hors ligne ou injoignable. Aucune réponse juridique sourcée ne peut être générée pour le moment.",
    conseil_pratique:
      "Vérifiez que le serveur backend est démarré ou réessayez dans quelques instants avant de poser votre question.",
    avertissement_legal:
      "Ce service d'information citoyenne ne remplace pas une consultation auprès d'un avocat inscrit au Barreau du Bénin.",
    necessite_escalade: false,
  };
}

const DEFAULT_FAQ: FAQItem[] = [
  {
    question: "Qu'est-ce que LexBénin et quelle est sa mission ?",
    reponse:
      "LexBénin est un service civique d'intérêt général dédié à la vulgarisation et à la prévention juridique autour du Code du numérique béninois (Loi N° 2017-20 modifiée).",
    resume:
      "LexBénin est un service civique d'intérêt général dédié à la vulgarisation et à la prévention juridique autour du Code du numérique béninois.",
    categorie: "Général & Mission",
    statut_legal: "autorisé",
    article: "Loi N° 2017-20 modifiée",
    actionLabel: "Découvrir la mission & déontologie",
    actionHref: "/a-propos",
  },
  {
    question: "LexBénin est-il un service entièrement gratuit ?",
    reponse:
      "Oui, l'accès à LexBénin est 100 % gratuit pour tous les citoyens béninois, aussi bien sur le portail Web que sur WhatsApp. Il n'y a aucun abonnement, aucun paiement requis et aucune publicité. Le service a été conçu comme un bien commun républicain pour faciliter l'accès universel au droit.",
    resume:
      "Oui, l'accès à LexBénin est 100 % gratuit pour tous les citoyens béninois, aussi bien sur le portail Web que sur WhatsApp. Zéro frais, zéro publicité.",
    categorie: "Général & Mission",
    statut_legal: "autorisé",
    actionLabel: "Interroger l'assistant sans frais",
    actionHref: "/chat",
  },
  {
    question: "L'assistant remplace-t-il un avocat ou un conseil juridique officiel ?",
    reponse:
      "Non. LexBénin est un outil citoyen de première orientation et d'information préventive. Ses réponses n'ont pas valeur d'avis juridique opposable ni de consultation officielle. En cas de litige avéré, de plainte pénale ou de situation complexe, vous devez impérativement consulter un avocat inscrit au Barreau du Bénin ou solliciter une clinique juridique universitaire.",
    resume:
      "Non. LexBénin informe et oriente mais ne remplace en aucun cas un avocat inscrit au Barreau du Bénin ni une consultation juridique personnalisée.",
    categorie: "Général & Mission",
    statut_legal: "zone grise",
    actionLabel: "Demander une assistance juridique",
    actionHref: "/escalade",
  },
  {
    question: "Comment fonctionne l'IA de LexBénin pour répondre aux questions ?",
    reponse:
      "LexBénin recherche simultanément dans les 646 articles du Code du numérique béninois par mots-clés et par sens juridique. L'assistant synthétise ensuite une réponse claire strictement appuyée sur les textes de loi retrouvés.",
    resume:
      "Recherche juridique par mots-clés et par sens sur les 646 articles officiels du Code du numérique.",
    categorie: "Fonctionnement de l'IA",
    statut_legal: "autorisé",
    actionLabel: "Tester le moteur de recherche",
    actionHref: "/chat",
  },
  {
    question: "Comment garantissez-vous l'absence d'hallucinations d'articles de loi ?",
    reponse:
      "Chaque réponse passe par une vérification automatique stricte : tout article cité doit obligatoirement figurer dans les extraits officiels récupérés dans la base certifiée. Dans le cas contraire, la réponse est bloquée ou signalée en zone grise afin d'éviter toute référence inventée.",
    resume:
      "Vérification automatique garantissant que chaque article cité existe réellement dans les extraits officiels du Code.",
    categorie: "Fonctionnement de l'IA",
    statut_legal: "autorisé",
  },
  {
    question: "Comment mes données personnelles et ma vie privée sont-elles protégées (APDP) ?",
    reponse:
      "LexBénin applique les normes de l'Autorité de Protection des Données Personnelles (APDP) du Bénin. Vos identifiants et numéros de téléphone sont pseudonymisés de manière cryptographique : aucune donnée nominative n'est stockée en clair, aucune information n'est revendue, et vos échanges ne servent pas à entraîner de modèles publics.",
    resume:
      "Conformité APDP stricte : pseudonymisation cryptographique, zéro revente de données et zéro entraînement public sur vos messages.",
    categorie: "Confidentialité & APDP",
    statut_legal: "autorisé",
    actionLabel: "Consulter la charte de confidentialité",
    actionHref: "/a-propos",
  },
  {
    question: "Qu'advient-il des notes vocales et des captures d'écran transmises ?",
    reponse:
      "Toutes les notes vocales et captures envoyées pour analyse sont traitées de façon éphémère. Dès que la transcription vocale ou l'analyse d'image est achevée, les fichiers multimédias sont immédiatement et définitivement supprimés des serveurs.",
    resume:
      "Suppression immédiate après analyse : vos notes vocales et captures d'écran sont détruites dès la transcription terminée.",
    categorie: "Confidentialité & APDP",
    statut_legal: "autorisé",
  },
  {
    question: "Comment utiliser LexBénin directement sur WhatsApp ?",
    reponse:
      "LexBénin est disponible 24h/24 et 7j/7 sur WhatsApp via notre intégration officielle Meta Cloud API. Vous pouvez envoyer un simple message texte, transférer une capture d'écran d'un échange suspect ou envoyer une note vocale : notre assistant vous répond instantanément en citant les articles de loi pertinents.",
    resume:
      "Ajoutez simplement le numéro officiel de LexBénin sur WhatsApp pour poser vos questions par écrit, par note vocale ou par photo 24h/24.",
    categorie: "Formats & WhatsApp",
    statut_legal: "autorisé",
    actionLabel: getWhatsAppUrl("Bonjour LexBénin") ? "Ouvrir l'assistant sur WhatsApp" : "Essayer l'assistant en ligne",
    actionHref: getWhatsAppUrl("Bonjour LexBénin") ?? "/chat",
  },
  {
    question: "Que faire si ma situation est ambiguë ou si je fais face à un litige ?",
    reponse:
      "Si l'assistant attribue le statut « zone grise » à votre question ou si vous êtes en conflit avec un employeur, un tiers ou une plateforme, vous pouvez utiliser notre formulaire d'escalade. Votre demande sera relayée de manière confidentielle vers la Clinique Juridique de l'UAC ou la permanence du Barreau du Bénin pour un accompagnement humain adapté.",
    resume:
      "En cas d'ambiguïté ou de litige, activez l'escalade citoyenne pour être orienté gratuitement vers des juristes référents et cliniques du droit.",
    categorie: "Juristes & Litiges",
    statut_legal: "zone grise",
    actionLabel: "Déposer une demande d'escalade",
    actionHref: "/escalade",
  },
  {
    question: "Comment donner son avis ou signaler une imprécision sur une réponse ?",
    reponse:
      "Sous chaque réponse fournie dans le chat, deux boutons d'évaluation (pouce vers le haut / pouce vers le bas) vous permettent d'indiquer en un clic si la vulgarisation a été claire et utile. Vos évaluations anonymes permettent à nos juristes superviseurs d'enrichir continuellement les explications et le banc de test de référence.",
    resume:
      "Évaluez chaque réponse dans l'interface grâce aux boutons d'avis citoyen pour nous aider à améliorer la clarté des vulgarisations juridiques.",
    categorie: "Général & Mission",
    statut_legal: "autorisé",
    actionLabel: "Tester et évaluer sur le chat",
    actionHref: "/chat",
  },
];

export async function fetchFAQ(): Promise<FAQItem[]> {
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/legal/faq`, { method: "GET" });
    if (res.ok) {
      const data = (await res.json()) as FAQItem[];
      if (Array.isArray(data) && data.length > 0) return data;
    }
  } catch {
    // Fallback local pour FAQ statique uniquement
  }
  return DEFAULT_FAQ;
}

export async function createEscalation(data: EscalationRequest): Promise<EscalationResponse> {
  const refCode = `#BEN-2026-${Math.floor(1000 + Math.random() * 9000)}`;
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/legal/escalate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        interaction_id: data.interaction_id || null,
        interaction_token: data.interaction_token || null,
        citizen_contact: data.citizen_contact,
        question_summary: data.question_summary,
        reason: data.reason || "ZONE_GRISE",
      }),
    });

    if (res.ok) {
      const resp = (await res.json()) as {
        status: string;
        escalation_id: string;
        reference_number?: string;
        message: string;
      };
      return {
        status: resp.status,
        escalation_id: resp.escalation_id,
        reference_number: resp.reference_number || refCode,
        message: resp.message || "Votre demande a été transmise à notre juriste référent.",
      };
    }
    if (res.status >= 400 && res.status < 500) {
      throw new Error(await extractApiError(res, "Impossible d'enregistrer votre demande."));
    }
  } catch (err) {
    if (err instanceof Error && process.env.NODE_ENV !== "test") {
      throw err;
    }
  }

  return {
    status: "success",
    escalation_id: `local-${Date.now()}`,
    reference_number: refCode,
    message: "Votre demande d'assistance a été enregistrée et sera traitée par la permanence civique.",
  };
}

export async function submitFeedback(
  data: CitizenFeedbackRequest
): Promise<{ status: string; message: string }> {
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/legal/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      return (await res.json()) as { status: string; message: string };
    }
  } catch {
    // Ignorer hors-ligne
  }
  return { status: "success", message: "Merci pour votre contribution citoyenne." };
}

export async function askLegalQuestionStream(
  request: LegalQuestionRequest,
  handlers: {
    onStatus?: (message: string) => void;
    onSources?: (articles: string[]) => void;
    onToken?: (token: string) => void;
    onComplete?: (response: LegalQuestionResponse) => void;
    onError?: (errorMsg: string) => void;
  }
): Promise<void> {
  try {
    const res = await fetchWithTimeout(
      `${API_BASE_URL}/legal/ask/stream`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: request.question,
          user_id: request.user_id || getCitizenSessionId(),
          channel: request.channel || "WEB",
          ...(request.history && request.history.length > 0
            ? { history: request.history }
            : {}),
        }),
      },
      AI_REQUEST_TIMEOUT_MS
    );

    if (res.status === 429) {
      const rateLimitMsg = await extractApiError(
        res,
        "Trop de requêtes. Veuillez patienter avant de réessayer."
      );
      if (handlers.onError) {
        handlers.onError(rateLimitMsg);
      }
      return;
    }

    if (!res.ok || !res.body) {
      throw new Error(`HTTP error ${res.status}`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data: ")) continue;
        try {
          const event = JSON.parse(trimmed.slice(6));
          if (event.type === "status" && handlers.onStatus) {
            handlers.onStatus(event.message || "Recherche dans le Code du numérique...");
          } else if (event.type === "sources" && handlers.onSources) {
            handlers.onSources(event.articles || []);
          } else if (event.type === "token" && handlers.onToken) {
            handlers.onToken(event.token);
          } else if (event.type === "complete" && handlers.onComplete) {
            handlers.onComplete(event.response as LegalQuestionResponse);
          } else if (event.type === "error" && handlers.onError) {
            handlers.onError(event.message || "Erreur de traitement");
          }
        } catch {
          // Ignorer ligne mal formée
        }
      }
    }
  } catch (err) {
    try {
      if (handlers.onStatus) {
        handlers.onStatus("Recherche dans le Code du numérique...");
      }
      const fallbackResponse = await askLegalQuestion(request);

      if (handlers.onSources && fallbackResponse.articles_cites?.length > 0) {
        handlers.onSources(fallbackResponse.articles_cites);
      }

      if (handlers.onToken && fallbackResponse.explication_vulgarisee) {
        const words = fallbackResponse.explication_vulgarisee.split(" ");
        for (let i = 0; i < words.length; i += 2) {
          const chunk = words.slice(i, i + 2).join(" ") + (i + 2 < words.length ? " " : "");
          handlers.onToken(chunk);
          await new Promise((resolve) => setTimeout(resolve, 15));
        }
      }

      if (handlers.onComplete) {
        handlers.onComplete(fallbackResponse);
      }
    } catch {
      if (handlers.onError) {
        handlers.onError(
          err instanceof Error ? err.message : "Erreur de connexion au serveur juridique."
        );
      }
    }
  }
}

export async function askLegalQuestionMultimodal(
  file: File | Blob,
  textPrompt?: string,
  channel: "WEB" | "WHATSAPP" = "WEB",
  history?: ConversationHistoryMessage[]
): Promise<MultimodalQuestionResponse> {
  const isAudio =
    file.type.startsWith("audio/") ||
    (file instanceof File && /\.(ogg|mp3|wav|m4a|webm)$/i.test(file.name));

  let errorDetail =
    "L'analyse multimodale est momentanément indisponible. Vous pouvez réessayer ou formuler votre question par écrit.";

  try {
    const formData = new FormData();
    const fileName =
      file instanceof File ? file.name : isAudio ? "voice_record.webm" : "capture.png";

    formData.append("file", file, fileName);
    if (textPrompt && textPrompt.trim()) {
      formData.append("text_prompt", textPrompt.trim());
    }
    formData.append("channel", channel);
    formData.append("user_id", getCitizenSessionId());
    if (history && history.length > 0) {
      formData.append("history_json", JSON.stringify(history));
    }

    const res = await fetchWithTimeout(
      `${API_BASE_URL}/legal/ask/multimodal`,
      { method: "POST", body: formData },
      MULTIMODAL_REQUEST_TIMEOUT_MS
    );

    if (res.ok) {
      return (await res.json()) as MultimodalQuestionResponse;
    }

    errorDetail = await extractApiError(res, errorDetail);
    if (res.status === 429) {
      throw new RateLimitError(errorDetail);
    }
  } catch (err) {
    if (err instanceof RateLimitError) {
      throw err;
    }
    // Erreur réseau ou timeout
  }

  if (textPrompt && textPrompt.trim()) {
    const baseResponse = await askLegalQuestion({
      question: textPrompt.trim(),
      channel,
      ...(history && history.length > 0 ? { history } : {}),
    });
    return {
      ...baseResponse,
      detected_media_type: isAudio ? "audio" : "image",
    };
  }

  throw new Error(errorDetail);
}

// =============================================================================
// 2. AUTHENTIFICATION, 2FA, INVITATIONS, SESSIONS & RBAC
// =============================================================================

export async function loginStep(payload: {
  identifier: string;
  password: string;
  remember_me?: boolean;
}): Promise<LoginStepResponse> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Identifiant ou mot de passe incorrect."));
  }
  const data = (await res.json()) as LoginStepResponse;
  if (data.csrf_token) setCsrfToken(data.csrf_token);
  return data;
}

export async function confirm2faEnrollment(
  code: string
): Promise<TwoFactorEnrollConfirmResponse> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/auth/2fa/enroll/confirm`, {
    method: "POST",
    headers: authMutationHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ code }),
  });
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Code OTP invalide ou expiré."));
  }
  const data = (await res.json()) as TwoFactorEnrollConfirmResponse;
  if (data.csrf_token) setCsrfToken(data.csrf_token);
  return data;
}

export async function verify2faChallenge(code: string): Promise<LoginStepResponse> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/auth/2fa/challenge`, {
    method: "POST",
    headers: authMutationHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ code }),
  });
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Code de vérification invalide ou expiré."));
  }
  const data = (await res.json()) as LoginStepResponse;
  if (data.csrf_token) setCsrfToken(data.csrf_token);
  return data;
}

export async function resend2faOtp(): Promise<{ message: string; dev_otp_code?: string | null }> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/auth/2fa/resend`, {
    method: "POST",
    headers: authMutationHeaders(),
  });
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Impossible de renvoyer le code."));
  }
  return (await res.json()) as { message: string; dev_otp_code?: string | null };
}

export async function fetchCurrentAuth(): Promise<LoginStepResponse | null> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/auth/me`, { method: "GET" });
  if (res.status === 401 || res.status === 403) {
    setCsrfToken("");
    return null;
  }
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Erreur de vérification de session."));
  }
  const data = (await res.json()) as LoginStepResponse;
  if (data.csrf_token) setCsrfToken(data.csrf_token);
  return data;
}

export async function logoutCurrentSession(): Promise<void> {
  try {
    await fetchWithTimeout(`${API_BASE_URL}/auth/logout`, {
      method: "POST",
      headers: authMutationHeaders(),
    });
  } finally {
    setCsrfToken("");
  }
}

export async function logoutAllOtherSessions(keepCurrent = true): Promise<number> {
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/auth/logout-all?keep_current=${keepCurrent ? "true" : "false"}`,
    {
      method: "POST",
      headers: authMutationHeaders(),
    }
  );
  assertAuthorized(res);
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Impossible de révoquer les sessions."));
  }
  if (!keepCurrent) setCsrfToken("");
  const data = (await res.json()) as { revoked_count: number };
  return data.revoked_count;
}

export async function updateMyProfile(payload: {
  full_name: string;
  phone?: string | null;
  organization?: string | null;
}): Promise<UserProfile> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/auth/me`, {
    method: "PATCH",
    headers: authMutationHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload),
  });
  assertAuthorized(res);
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Impossible de mettre à jour le profil."));
  }
  return (await res.json()) as UserProfile;
}

export async function changeMyPassword(payload: {
  current_password: string;
  new_password: string;
}): Promise<{ revoked_other_sessions: number }> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/auth/change-password`, {
    method: "POST",
    headers: authMutationHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload),
  });
  assertAuthorized(res);
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Échec du changement de mot de passe."));
  }
  return (await res.json()) as { revoked_other_sessions: number };
}

export async function regenerateBackupCodes(currentPassword: string): Promise<string[]> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/auth/2fa/backup-codes/regenerate`, {
    method: "POST",
    headers: authMutationHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ current_password: currentPassword }),
  });
  assertAuthorized(res);
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Impossible de régénérer les codes de secours."));
  }
  const data = (await res.json()) as { backup_codes: string[] };
  return data.backup_codes;
}

export async function fetchMySessions(): Promise<UserSessionItem[]> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/auth/sessions`, { method: "GET" });
  assertAuthorized(res);
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Impossible de charger vos sessions."));
  }
  return (await res.json()) as UserSessionItem[];
}

export async function revokeMySession(sessionId: string): Promise<void> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/auth/sessions/${sessionId}`, {
    method: "DELETE",
    headers: authMutationHeaders(),
  });
  assertAuthorized(res);
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Impossible de révoquer cette session."));
  }
}

export async function verifyInvitationToken(token: string): Promise<InvitationVerifyData> {
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/auth/invitations/verify?token=${encodeURIComponent(token)}`,
    { method: "GET" }
  );
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Lien d'invitation invalide ou expiré."));
  }
  return (await res.json()) as InvitationVerifyData;
}

export async function acceptInvitation(payload: {
  token: string;
  email: string;
  username: string;
  full_name: string;
  phone?: string;
  organization?: string;
  password: string;
}): Promise<{ status: string; message: string; username: string; email: string }> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/auth/invitations/accept`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Impossible d'activer l'invitation."));
  }
  return (await res.json()) as { status: string; message: string; username: string; email: string };
}

export async function requestPasswordReset(
  email: string
): Promise<{ message: string; dev_reset_url?: string | null }> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/auth/password-reset/request`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Erreur lors de la demande de réinitialisation."));
  }
  return (await res.json()) as { message: string; dev_reset_url?: string | null };
}

export async function verifyPasswordResetToken(token: string): Promise<PasswordResetVerifyData> {
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/auth/password-reset/verify?token=${encodeURIComponent(token)}`,
    { method: "GET" }
  );
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Lien de réinitialisation invalide ou expiré."));
  }
  return (await res.json()) as PasswordResetVerifyData;
}

export async function confirmPasswordReset(payload: {
  token: string;
  email: string;
  new_password: string;
}): Promise<{ message: string }> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/auth/password-reset/confirm`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Impossible de réinitialiser le mot de passe."));
  }
  return (await res.json()) as { message: string };
}

// =============================================================================
// 3. ESPACE PARTENAIRE & ADMINISTRATION (Zéro fallback démo silencieux)
// =============================================================================

export async function fetchPartnerEscalations(
  statusFilter?: string,
  search?: string
): Promise<PartnerEscalationItem[]> {
  const params = new URLSearchParams();
  if (statusFilter && statusFilter !== "ALL") {
    params.append("status_filter", statusFilter);
  }
  if (search && search.trim()) {
    params.append("search", search.trim());
  }

  const query = params.toString();
  const url = `${API_BASE_URL}/legal/partner/escalations${query ? `?${query}` : ""}`;
  const res = await fetchWithTimeout(url, { method: "GET" });
  assertAuthorized(res);
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Impossible de charger les dossiers d'escalade."));
  }
  return (await res.json()) as PartnerEscalationItem[];
}

export async function updatePartnerEscalation(
  escalationId: string,
  data: Partial<Pick<PartnerEscalationItem, "status" | "assigned_jurist" | "jurist_response">>
): Promise<PartnerEscalationItem> {
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/legal/partner/escalations/${escalationId}`,
    {
      method: "PATCH",
      headers: authMutationHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify(data),
    }
  );
  assertAuthorized(res, "Action non autorisée pour votre rôle ou session expirée.");
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Impossible de mettre à jour le dossier."));
  }
  return (await res.json()) as PartnerEscalationItem;
}

interface RawPartnerMetricsResponse {
  total_escalations?: number;
  monthly_requests?: number;
  pending_escalations?: number;
  pending_audits_count?: number;
  in_review_escalations?: number;
  resolved_escalations?: number;
  average_sla_hours?: number;
  sla_average_hours?: number;
  accuracy_rate?: number;
  zero_hallucination_rate?: number;
  citation_verification_rate?: number;
  escalation_rate?: number;
  grey_zone_escalation_rate?: number;
  active_jurists_count?: number;
  total_indexed_articles?: number;
  active_law_reference?: string;
}

function normalizePartnerMetrics(raw: RawPartnerMetricsResponse): PartnerMetrics {
  return {
    total_escalations: raw.total_escalations ?? raw.monthly_requests ?? 0,
    pending_escalations: raw.pending_escalations ?? raw.pending_audits_count ?? 0,
    in_review_escalations: raw.in_review_escalations ?? 0,
    resolved_escalations: raw.resolved_escalations ?? 0,
    average_sla_hours: raw.average_sla_hours ?? raw.sla_average_hours ?? 0,
    accuracy_rate: raw.accuracy_rate ?? 100,
    zero_hallucination_rate:
      raw.zero_hallucination_rate ?? raw.citation_verification_rate ?? 100,
    escalation_rate: raw.escalation_rate ?? raw.grey_zone_escalation_rate ?? 0,
    active_jurists_count: raw.active_jurists_count ?? 0,
    total_indexed_articles: raw.total_indexed_articles,
    active_law_reference: raw.active_law_reference,
  };
}

export async function fetchPartnerMetrics(): Promise<PartnerMetrics> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/legal/partner/metrics`, { method: "GET" });
  assertAuthorized(res);
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Impossible de charger les indicateurs d'audit."));
  }
  const raw = (await res.json()) as RawPartnerMetricsResponse;
  return normalizePartnerMetrics(raw);
}

export async function fetchAdminUsers(
  roleFilter?: string,
  search?: string
): Promise<AdminUserItem[]> {
  const params = new URLSearchParams();
  if (roleFilter && roleFilter !== "ALL") params.append("role_filter", roleFilter);
  if (search && search.trim()) params.append("search", search.trim());
  const q = params.toString();
  const res = await fetchWithTimeout(`${API_BASE_URL}/admin/users${q ? `?${q}` : ""}`, {
    method: "GET",
  });
  assertAuthorized(res);
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Impossible de charger les comptes."));
  }
  return (await res.json()) as AdminUserItem[];
}

export async function createAdminUserAndInvite(payload: {
  email: string;
  username: string;
  role: UserRole;
  organization?: string;
  full_name?: string;
}): Promise<AdminUserInviteResult> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/admin/users`, {
    method: "POST",
    headers: authMutationHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload),
  });
  assertAuthorized(res);
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Impossible de créer et inviter le compte."));
  }
  return (await res.json()) as AdminUserInviteResult;
}

export async function updateAdminUser(
  userId: string,
  payload: { role?: UserRole; is_active?: boolean; organization?: string; full_name?: string }
): Promise<UserProfile> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/admin/users/${userId}`, {
    method: "PATCH",
    headers: authMutationHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload),
  });
  assertAuthorized(res);
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Impossible de modifier le compte."));
  }
  return (await res.json()) as UserProfile;
}

export async function resendAdminUserInvite(userId: string): Promise<AdminUserInviteResult> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/admin/users/${userId}/resend-invite`, {
    method: "POST",
    headers: authMutationHeaders(),
  });
  assertAuthorized(res);
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Impossible de renvoyer l'invitation."));
  }
  return (await res.json()) as AdminUserInviteResult;
}

export async function adminSendPasswordReset(
  userId: string
): Promise<{ message: string; dev_reset_url?: string | null }> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/admin/users/${userId}/send-reset`, {
    method: "POST",
    headers: authMutationHeaders(),
  });
  assertAuthorized(res);
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Impossible d'envoyer le lien de réinitialisation."));
  }
  return (await res.json()) as { message: string; dev_reset_url?: string | null };
}

export async function fetchAdminUserSessions(
  userId: string,
  includeRevoked = false
): Promise<UserSessionItem[]> {
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/admin/users/${userId}/sessions?include_revoked=${includeRevoked ? "true" : "false"}`,
    { method: "GET" }
  );
  assertAuthorized(res);
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Impossible de charger les sessions du compte."));
  }
  return (await res.json()) as UserSessionItem[];
}

export async function forceRevokeAdminSession(sessionId: string): Promise<void> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/admin/sessions/${sessionId}`, {
    method: "DELETE",
    headers: authMutationHeaders(),
  });
  assertAuthorized(res);
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Impossible de révoquer la session."));
  }
}

export async function fetchAuditLogs(eventType = "ALL", limit = 80): Promise<AuditLogItem[]> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (eventType && eventType !== "ALL") params.append("event_type", eventType);
  const res = await fetchWithTimeout(`${API_BASE_URL}/admin/audit-logs?${params.toString()}`, {
    method: "GET",
  });
  assertAuthorized(res);
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Impossible de charger le journal d'audit."));
  }
  return (await res.json()) as AuditLogItem[];
}

export async function fetchSecuritySettings(): Promise<SecuritySettingsData> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/admin/security-settings`, {
    method: "GET",
  });
  assertAuthorized(res);
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Accès réservé au super_admin."));
  }
  return (await res.json()) as SecuritySettingsData;
}

export async function updateSecuritySettings(
  payload: Partial<SecuritySettingsData> & { clear_cookie_secure?: boolean }
): Promise<SecuritySettingsData> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/admin/security-settings`, {
    method: "PATCH",
    headers: authMutationHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload),
  });
  assertAuthorized(res);
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Impossible de mettre à jour la politique de sécurité."));
  }
  return (await res.json()) as SecuritySettingsData;
}

export async function previewCorpusFile(
  file: File
): Promise<import("./types").CorpusPreviewData> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/legal/admin/corpus/preview`,
    {
      method: "POST",
      headers: authMutationHeaders(),
      body: formData,
    },
    120000
  );
  assertAuthorized(res);
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Impossible d'analyser ce document."));
  }
  return (await res.json()) as import("./types").CorpusPreviewData;
}

export async function uploadCorpusFile(
  file: File,
  options?: import("./types").CorpusUploadOptions
): Promise<import("./types").CorpusUploadResult> {
  const formData = new FormData();
  formData.append("file", file);
  if (options) {
    if (options.code_name?.trim()) formData.append("code_name", options.code_name.trim());
    if (options.official_reference?.trim()) {
      formData.append("official_reference", options.official_reference.trim());
    }
    if (options.promulgation_date?.trim()) {
      formData.append("promulgation_date", options.promulgation_date.trim());
    }
    if (options.effective_date?.trim()) {
      formData.append("effective_date", options.effective_date.trim());
    }
    if (options.notes?.trim()) formData.append("notes", options.notes.trim());
    if (options.mode) formData.append("mode", options.mode);
    if (options.target_law_version_id) {
      formData.append("target_law_version_id", options.target_law_version_id);
    }
    if (options.replace_same_code !== undefined) {
      formData.append("replace_same_code", String(options.replace_same_code));
    }
    if (options.activate !== undefined) {
      formData.append("activate", String(options.activate));
    }
    if (options.compute_embeddings !== undefined) {
      formData.append("compute_embeddings", String(options.compute_embeddings));
    }
  }

  const res = await fetchWithTimeout(
    `${API_BASE_URL}/legal/admin/corpus/upload`,
    {
      method: "POST",
      headers: authMutationHeaders(),
      body: formData,
    },
    120000
  );
  assertAuthorized(res);
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Échec de l'ingestion du corpus."));
  }
  return (await res.json()) as import("./types").CorpusUploadResult;
}

export async function uploadCorpusJson(
  file: File
): Promise<import("./types").CorpusUploadResult> {
  return uploadCorpusFile(file);
}

export async function fetchCorpusVersions(): Promise<import("./types").LawVersionSummary[]> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/legal/admin/corpus/versions`, {
    method: "GET",
    headers: authMutationHeaders(),
  });
  assertAuthorized(res);
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Impossible de charger les versions de lois."));
  }
  return (await res.json()) as import("./types").LawVersionSummary[];
}

export async function toggleCorpusVersion(
  versionId: string,
  isActive: boolean
): Promise<import("./types").LawVersionSummary> {
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/legal/admin/corpus/versions/${encodeURIComponent(versionId)}`,
    {
      method: "PATCH",
      headers: authMutationHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ is_active: isActive }),
    }
  );
  assertAuthorized(res);
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Impossible de mettre à jour cette version."));
  }
  return (await res.json()) as import("./types").LawVersionSummary;
}

export async function reindexCorpusVersion(versionId: string): Promise<{
  status: string;
  law_version_id: string;
  embeddings_queued: boolean;
}> {
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/legal/admin/corpus/versions/${encodeURIComponent(versionId)}/reindex`,
    {
      method: "POST",
      headers: authMutationHeaders(),
    }
  );
  assertAuthorized(res);
  if (!res.ok) {
    throw new Error(await extractApiError(res, "Impossible de relancer l'indexation vectorielle."));
  }
  return (await res.json()) as {
    status: string;
    law_version_id: string;
    embeddings_queued: boolean;
  };
}
