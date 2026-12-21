/**
 * Types TypeScript du domaine juridique et sécurité LexBénin, alignés sur lexback.
 */

export type LegalStatus = "autorisé" | "interdit" | "à risque" | "zone grise";

export type UserRole = "super_admin" | "admin" | "partner_jurist" | "auditor";

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  full_name?: string | null;
  phone?: string | null;
  organization?: string | null;
  role: UserRole;
  is_active: boolean;
  email_verified_at?: string | null;
  two_factor_confirmed_at?: string | null;
  last_login_at?: string | null;
  created_at: string;
}

export interface LoginStepResponse {
  status: "2fa_enroll_required" | "2fa_required" | "authenticated";
  message: string;
  user: UserProfile;
  session_id?: string | null;
  csrf_token?: string | null;
  expires_at?: string | null;
  dev_otp_code?: string | null;
}

export interface TwoFactorEnrollConfirmResponse {
  status: "authenticated";
  message: string;
  user: UserProfile;
  session_id: string;
  csrf_token: string;
  expires_at: string;
  backup_codes: string[];
}

export interface UserSessionItem {
  id: string;
  user_id: string;
  user_email?: string | null;
  user_full_name?: string | null;
  session_state: string;
  remember_me: boolean;
  ip_address?: string | null;
  user_agent?: string | null;
  created_at: string;
  last_seen_at: string;
  expires_at: string;
  revoked_at?: string | null;
  revoked_reason?: string | null;
  is_current: boolean;
  is_active: boolean;
}

export interface InvitationVerifyData {
  valid: boolean;
  role: UserRole;
  organization?: string | null;
  expires_at: string;
  password_min_length: number;
}

export interface PasswordResetVerifyData {
  valid: boolean;
  expires_at: string;
  password_min_length: number;
}

export interface AdminUserItem extends UserProfile {
  failed_login_attempts: number;
  locked_until?: string | null;
  active_sessions_count: number;
  has_pending_invite: boolean;
}

export interface AdminUserInviteResult {
  user: AdminUserItem;
  invitation_sent: boolean;
  expires_at: string;
  message: string;
  dev_invitation_url?: string | null;
}

export interface SecuritySettingsData {
  session_cookie_name: string;
  pending_cookie_name: string;
  session_ttl_minutes: number;
  session_remember_ttl_minutes: number;
  pending_2fa_ttl_minutes: number;
  session_cookie_secure?: boolean | null;
  effective_cookie_secure: boolean;
  session_cookie_samesite: "lax" | "strict" | "none";
  session_cookie_domain?: string | null;
  password_min_length: number;
  max_failed_login_attempts: number;
  login_lockout_minutes: number;
  admin_invite_ttl_minutes: number;
  password_reset_ttl_minutes: number;
  otp_ttl_minutes: number;
  rate_limit_auth_per_min: number;
  rate_limit_invite_per_min: number;
  updated_at: string;
}

export interface AuditLogItem {
  id: string;
  event_type: string;
  actor_user_id?: string | null;
  actor_email?: string | null;
  target_user_id?: string | null;
  target_email?: string | null;
  ip_address?: string | null;
  user_agent?: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

export type InteractionKind =
  | "legal_analysis"
  | "conversational"
  | "clarification_needed"
  | "out_of_scope";

export interface ConversationHistoryMessage {
  role: "user" | "assistant";
  content: string;
  articles_cites?: string[];
}

export interface LegalQuestionRequest {
  question: string;
  user_id?: string;
  channel?: "WEB" | "WHATSAPP";
  history?: ConversationHistoryMessage[];
}

export interface LegalSourceCitation {
  article_number: string;
  structure_title?: string | null;
  content: string;
  relevance_score: number;
}

export interface LegalQuestionResponse {
  interaction_id: string;
  interaction_token?: string | null;
  response_kind?: InteractionKind;
  statut_legal: LegalStatus | null;
  articles_cites: string[];
  explication_vulgarisee: string;
  conseil_pratique: string;
  avertissement_legal: string;
  necessite_escalade: boolean;
  sources?: LegalSourceCitation[];
  suggestions?: string[];
  extracted_content?: string;
}

export interface SearchSuggestion {
  id: string;
  title: string;
  question: string;
  badge: string;
}

export interface FeaturePillar {
  id: string;
  title: string;
  description: string;
  linkText: string;
  linkHref: string;
}

export interface FAQItem {
  question: string;
  reponse: string;
  categorie: string;
  statut_legal?: LegalStatus;
  article?: string;
  resume?: string;
  actionLabel?: string;
  actionHref?: string;
}

export interface EscalationRequest {
  interaction_id?: string;
  interaction_token?: string;
  citizen_contact: string;
  question_summary: string;
  reason?: string;
}

export interface EscalationResponse {
  status: string;
  escalation_id: string;
  reference_number?: string;
  message: string;
}

export interface CitizenFeedbackRequest {
  interaction_id: string;
  feedback_token?: string;
  rating: number; // 1 pour utile, -1 pour insatisfaisant
  comment?: string;
}

export type SSEStreamEvent =
  | { type: "status"; stage: string; message: string }
  | { type: "sources"; articles: string[]; sources: unknown[] }
  | { type: "token"; token: string }
  | { type: "complete"; response: LegalQuestionResponse }
  | { type: "error"; message: string };

export interface MultimodalQuestionResponse extends LegalQuestionResponse {
  extracted_content?: string;
  detected_media_type?: "audio" | "image" | "text";
  confidence_score?: number;
}

export interface PartnerEscalationItem {
  id: string;
  interaction_id?: string | null;
  reference_number: string;
  citizen_contact: string;
  question_summary: string;
  reason: string;
  status: "PENDING" | "IN_REVIEW" | "RESOLVED" | "REJECTED";
  assigned_jurist?: string | null;
  assigned_jurist_id?: string | null;
  jurist_response?: string | null;
  created_at: string;
  resolved_at?: string | null;
  interaction_context?: {
    statut_legal?: LegalStatus;
    articles_cites?: string[];
    explication_vulgarisee?: string;
  } | null;
}

export interface PartnerMetrics {
  total_escalations: number;
  pending_escalations: number;
  in_review_escalations: number;
  resolved_escalations: number;
  average_sla_hours: number;
  accuracy_rate: number;
  zero_hallucination_rate: number;
  escalation_rate: number;
  active_jurists_count: number;
  total_indexed_articles?: number;
  active_law_reference?: string;
}

export interface CorpusArticlePreview {
  article_number: string;
  title?: string | null;
  excerpt: string;
  hierarchy_path: string;
}

export interface CorpusPreviewData {
  source_format: "pdf" | "json";
  detected_code_name: string;
  detected_official_reference: string;
  detected_promulgation_date?: string | null;
  page_count: number;
  used_ocr: boolean;
  total_articles: number;
  total_structures: number;
  warnings: string[];
  sample_articles: CorpusArticlePreview[];
}

export interface CorpusUploadOptions {
  code_name?: string;
  official_reference?: string;
  promulgation_date?: string;
  effective_date?: string;
  notes?: string;
  mode?: "new_version" | "amend_version";
  target_law_version_id?: string;
  replace_same_code?: boolean;
  activate?: boolean;
  compute_embeddings?: boolean;
}

export interface CorpusUploadResult {
  status: string;
  law_version_id?: string | null;
  code_name: string;
  official_reference: string;
  total_articles: number;
  created_articles: number;
  updated_articles: number;
  total_structures?: number;
  created_structures?: number;
  embeddings_status?: "queued" | "completed" | "skipped";
  embeddings_queued?: boolean;
  used_ocr?: boolean;
  warnings?: string[];
}

export interface LawVersionSummary {
  id: string;
  code_name: string;
  official_reference: string;
  promulgation_date?: string | null;
  effective_date?: string | null;
  is_active: boolean;
  notes?: string | null;
  created_at: string;
  articles_count: number;
  embeddings_count: number;
}
