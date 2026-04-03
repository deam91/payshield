export type SubscriptionTier = "free" | "pro";

export interface Profile {
  id: string;
  display_name: string | null;
  business_name: string | null;
  logo_url: string | null;
  email: string | null;
  default_payment_terms_days: number;
  stripe_customer_id: string | null;
  signing_provider: "docusign" | "dropbox_sign" | null;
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
  created_at: string;
  client?: Client;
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
  signing_provider: "docusign" | "dropbox_sign" | "external" | null;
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
