export type SubscriptionTier = "free" | "pro";

export interface Profile {
  id: string;
  display_name: string | null;
  business_name: string | null;
  logo_url: string | null;
  email: string | null;
  default_payment_terms_days: number;
  stripe_customer_id: string | null;
  signing_provider: "docusign" | null;
  signing_access_token: string | null;
  signing_refresh_token: string | null;
  address_line1: string | null;
  address_line2: string | null;
  country: string | null;
  phone: string | null;
  tax_id: string | null;
  late_fee_type: "flat" | "percentage";
  late_fee_value: number;
  late_fee_grace_days: number;
  late_payment_limit_days: number;
  subscription_tier: SubscriptionTier;
  tos_accepted_at: string | null;
  created_at: string;
}

export interface Client {
  id: string;
  user_id: string;
  name: string;
  email: string;
  company: string | null;
  phone: string | null;
  address_line1: string | null;
  address_line2: string | null;
  country: string | null;
  notes: string | null;
  created_at: string;
  // Phase 1 additions
  industry: string | null;
  company_size_range: '1-10' | '11-50' | '51-200' | '200+' | null;
  website: string | null;
  brief_quality_score: number | null;
}

export interface LineItem {
  description: string;
  quantity: number;
  rate: number;
  amount: number;
}

export type InvoiceStatus = "draft" | "sent" | "viewed" | "overdue" | "paid" | "cancelled";

export interface Invoice {
  id: string;
  user_id: string;
  client_id: string | null;
  invoice_number: string;
  status: InvoiceStatus;
  amount: number;
  currency: string;
  due_date: string;
  paid_date: string | null;
  line_items: LineItem[];
  notes: string | null;
  tax_rate: number;
  tax_amount: number;
  discount_amount: number;
  late_fee_amount: number;
  late_fee_applied_at: string | null;
  supply_date: string | null;
  pdf_url: string | null;
  content_html: string | null;
  view_count: number;
  first_viewed_at: string | null;
  last_viewed_at: string | null;
  contract_id: string | null;
  milestone_id: string | null;
  created_at: string;
  client?: Client;
  contract?: Contract;
  milestone?: Milestone;
}

export type ReminderStage = "reminder_friendly" | "reminder_firm" | "reminder_final" | "late_fee_warning" | "demand_letter";

export interface ReminderStageRecord {
  id: string;
  invoice_id: string;
  stage: ReminderStage;
  stage_number: number;
  scheduled_for: string;
  sent_at: string | null;
  channel: string;
  message_content: string | null;
  is_paused: boolean;
  is_skipped: boolean;
  created_at: string;
}

export type ContractStatus = "draft" | "sent" | "signing_pending" | "signed_by_client" | "signed_by_both" | "active" | "completed";

export interface ContractClause {
  type: string;       // e.g. 'kill_fee' | 'revision_cap' | 'scope_lock' | 'ip_transfer' | 'nda'
  label: string;
  text: string;
  parameters: Record<string, string | number>;
}

export interface ContractVersion {
  changed_at: string;
  changed_by: string;
  content_md: string;
  note: string | null;
}

export interface Contract {
  id: string;
  user_id: string;
  client_id: string | null;
  title: string;
  template_used: string | null;
  content_md: string;
  content_html: string | null;
  pdf_url: string | null;
  status: ContractStatus;
  sent_at: string | null;
  signing_provider: "docusign" | "external" | null;
  signing_envelope_id: string | null;
  signing_url: string | null;
  client_signed_at: string | null;
  user_signed_at: string | null;
  notes: string | null;
  created_at: string;
  client?: Client;
}

export interface Project {
  id: string;
  user_id: string;
  client_id: string | null;
  name: string;
  description: string | null;
  hourly_rate: number | null;
  rate_type: "hourly" | "fixed";
  budget: number | null;
  status: "active" | "completed" | "archived";
  created_at: string;
  // Phase 1 additions
  contract_id: string | null;
  portal_token: string | null;
  portal_enabled: boolean;
  // problem_embedding omitted - system-only
  client?: Client;
}

export interface TimeEntry {
  id: string;
  user_id: string;
  project_id: string;
  task_id: string | null;
  description: string | null;
  start_time: string;
  end_time: string | null;
  duration_minutes: number | null;
  duration_seconds: number | null;
  is_running: boolean;
  is_billable: boolean;
  created_at: string;
  project?: Project;
  task?: Task;
}

export interface Task {
  id: string;
  user_id: string;
  project_id: string;
  title: string;
  description: string | null;
  status: "todo" | "in_progress" | "done";
  priority: "low" | "medium" | "high";
  due_date: string | null;
  estimated_hours: number | null;
  status_changed_at: string | null;
  created_at: string;
  project?: Project;
}

export type ExpenseCategory = "software" | "travel" | "equipment" | "office" | "marketing" | "meals" | "other";

export interface Expense {
  id: string;
  user_id: string;
  project_id: string | null;
  client_id: string | null;
  amount: number;
  currency: string;
  category: ExpenseCategory;
  description: string;
  date: string;
  receipt_url: string | null;
  is_billable: boolean;
  created_at: string;
  project?: Project;
  client?: Client;
}

export type DemandLetterTemplate = "standard" | "firm" | "final_notice" | "contractor" | "international";

export interface DemandLetter {
  id: string;
  invoice_id: string;
  user_id: string;
  template_used: DemandLetterTemplate | string;
  content_html: string;
  sent_via: "pdf" | "clipboard" | "email" | null;
  sent_at: string | null;
  created_at: string;
}

export interface Promotion {
  id: string;
  label: string;
  label_color: "green" | "blue" | "purple";
  title: string;
  description: string;
  cta_text: string;
  cta_url: string;
  active: boolean;
  created_at: string;
}

// ─── Phase 1: Profile satellites ────────────────────────────────────────────

export interface ProfileDetails {
  user_id: string;
  bio: string | null;
  timezone: string | null;
  languages: string[];
  availability_status: 'open' | 'booked' | 'unavailable';
  available_until: string | null;
  rate_min: number | null;
  rate_max: number | null;
  show_rate: boolean;
  profile_url_slug: string | null;
}

export interface MatchPreferences {
  user_id: string;
  pref_industries: string[];
  pref_min_budget: number | null;
  pref_project_sizes: string[];
  pref_timezones: string[];
}

export interface ProfileEmbeddings {
  user_id: string;
  specialty_embedding: number[] | null;
  embedding_updated_at: string | null;
}

// ─── Phase 1: Specialty & Portfolio ─────────────────────────────────────────

export interface SpecialtyStack {
  id: string;
  user_id: string;
  tag: string;
  category: 'tech' | 'industry' | 'service-type';
  display_order: number;
  created_at: string;
}

export interface CaseStudy {
  id: string;
  user_id: string;
  title: string;
  problem: string;
  solution: string;
  result_metric: string | null;
  client_industry: string | null;
  is_client_verified: boolean;
  verified_at: string | null;
  testimonial_quote: string | null;
  is_public: boolean;
  display_order: number;
  embedding_updated_at: string | null;
  created_at: string;
}

export interface ProofOfWorkCard {
  id: string;
  user_id: string;
  case_study_id: string | null;
  project_id: string | null;
  project_type: string | null;
  outcome_metric: string | null;
  client_industry: string | null;
  shareable_slug: string | null;
  og_image_url: string | null;
  created_at: string;
  case_study?: CaseStudy;
}

// ─── Phase 1: Proposals ──────────────────────────────────────────────────────

export interface ProposalTemplate {
  id: string;
  user_id: string;
  name: string;
  intro_template: string | null;
  scope_template: string | null;
  pricing_notes_template: string | null;
  is_default: boolean;
  created_at: string;
}

export interface ProposalMilestone {
  title: string;
  deliverable: string;
  due_date: string | null;
  amount: number;
}

export type ProposalStatus = 'draft' | 'sent' | 'viewed' | 'accepted' | 'declined' | 'expired';

export interface Proposal {
  id: string;
  user_id: string;
  client_id: string | null;
  project_id: string | null;
  template_id: string | null;
  title: string;
  intro: string | null;
  scope: string | null;
  milestones: ProposalMilestone[];
  pricing_breakdown: { label: string; amount: number; notes?: string }[];
  case_study_refs: string[];
  timeline_weeks: number | null;
  status: ProposalStatus;
  viewed_at: string | null;
  time_spent_seconds: number | null;
  accepted_at: string | null;
  declined_at: string | null;
  auto_generated_contract_id: string | null;
  pdf_url: string | null;
  sent_at: string | null;
  expires_at: string | null;
  view_token: string;
  created_at: string;
  client?: Client;
}

// ─── Phase 1: Contract satellite ─────────────────────────────────────────────

export interface ContractDetails {
  contract_id: string;
  user_id: string;
  proposal_id: string | null;
  milestones: ProposalMilestone[];
  clauses: ContractClause[];
  revision_limit: number | null;
  kill_fee_percentage: number | null;
  ip_transfer_terms: 'on_delivery' | 'on_payment' | 'retained' | null;
  plain_language_summary: string | null;
  versions: ContractVersion[];
  late_payment_limit_days: number;
  demand_letter_offset_days: number;
}

// ─── Phase 1: Milestones & Change Orders ─────────────────────────────────────

export type MilestoneStatus =
  | 'not_started'
  | 'in_progress'
  | 'delivered'
  | 'under_review'
  | 'approved'
  | 'revision_requested';

export interface MilestoneDeliverableFile {
  url: string;
  filename: string;
  version: number;
  uploaded_at: string;
}

export interface MilestoneRevisionRequest {
  feedback_text: string;
  requested_at: string;
}

export interface Milestone {
  id: string;
  user_id: string;
  project_id: string;
  contract_id: string | null;
  title: string;
  description: string | null;
  deliverable_description: string | null;
  due_date: string | null;
  amount: number | null;
  status: MilestoneStatus;
  deliverable_files: MilestoneDeliverableFile[];
  revision_count: number;
  revision_limit: number | null;
  revision_requests: MilestoneRevisionRequest[];
  display_order: number;
  created_at: string;
  project?: Project;
}

export type ChangeOrderStatus = 'draft' | 'sent' | 'approved' | 'declined';

export interface ChangeOrder {
  id: string;
  user_id: string;
  project_id: string;
  milestone_id: string;
  description: string;
  additional_amount: number;
  timeline_impact_days: number;
  status: ChangeOrderStatus;
  sent_at: string | null;
  approved_at: string | null;
  created_at: string;
  milestone?: Milestone;
}

// ─── Phase 1: AI Matching ─────────────────────────────────────────────────────

export type MatchStatus = 'pending' | 'viewed' | 'accepted' | 'declined';

export interface Match {
  id: string;
  project_id: string;
  freelancer_id: string;
  vector_similarity: number | null;
  match_score: number | null;
  match_reasons: string[];
  matched_case_study_ids: string[];
  status: MatchStatus;
  created_at: string;
  project?: Project;
  freelancer?: Profile;
}

// ─── Feedback ────────────────────────────────────────────────────────────────

export type FeedbackCategory = "bug" | "feature";
export type FeedbackStatus = "new" | "reviewed" | "resolved";

export interface Feedback {
  id: string;
  user_id: string;
  category: FeedbackCategory;
  title: string;
  description: string;
  screenshot_url: string | null;
  page_url: string;
  status: FeedbackStatus;
  created_at: string;
}

// ─── AI Contract Editor ──────────────────────────────────────────────────────

export interface ChatMessage {
  id: string
  role: "user" | "assistant"
  content: string
  selectedText?: string
  selectedRange?: { from: number; to: number }
  suggestion?: string
  description?: string
  status?: "pending" | "accepted" | "rejected"
  timestamp: number
}
