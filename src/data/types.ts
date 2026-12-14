export type Role = 'admin' | 'manager' | 'member';

export interface Profile {
  id: string; full_name: string; email: string; role: Role; title: string;
  color: string; active: boolean; created_at: string;
}
export interface Contact {
  id: string; first_name: string; last_name: string; email: string; phone: string;
  company: string; source: string; service: string; tags: string[]; owner_id: string | null;
  custom: Record<string, string>; dnd: boolean; created_at: string; updated_at: string;
}
export type FieldType = 'text' | 'number' | 'date' | 'select' | 'url' | 'textarea';
export interface FieldDef {
  id: string; key: string; label: string; type: FieldType; options: string[]; position: number; created_at: string;
}
export interface Note { id: string; contact_id: string; body: string; author_id: string | null; created_at: string }
export interface Activity {
  id: string; contact_id: string | null; opportunity_id: string | null; type: string;
  summary: string; actor_id: string | null; created_at: string;
}
export interface Pipeline { id: string; name: string; position: number; created_at: string }
export interface Stage { id: string; pipeline_id: string; name: string; position: number; color: string; created_at: string }
export type OppStatus = 'open' | 'won' | 'lost';
export interface Opportunity {
  id: string; title: string; contact_id: string | null; pipeline_id: string; stage_id: string;
  value: number; status: OppStatus; owner_id: string | null; service: string; close_date: string | null;
  position: number; created_at: string; updated_at: string; stage_changed_at: string;
}
export type Priority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type Recurrence = 'none' | 'daily' | 'weekly' | 'monthly';
export interface CheckItem { id: string; text: string; done: boolean }
export interface Task {
  id: string; title: string; description: string; due_at: string | null; priority: Priority;
  status: TaskStatus; assignee_id: string | null; contact_id: string | null; opportunity_id: string | null;
  recurrence: Recurrence; checklist: CheckItem[]; created_by: string | null; created_at: string; completed_at: string | null;
}
export interface Settings {
  id: string; company_name: string; currency: string; intake_pipeline_id: string | null; created_at: string;
  sender_name?: string; sender_email?: string; address?: string; tax_rate?: number; invoice_prefix?: string; payment_details?: string; timezone?: string;
}

/* ---------- phase 2 & 3 ---------- */
export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
export interface TimeRange { start: string; end: string }
export type LocationType = 'google_meet' | 'zoom' | 'phone' | 'in_person' | 'custom';
export interface Question { id: string; label: string; required: boolean }
export interface Calendar {
  id: string; name: string; slug: string; description: string; owner_id: string | null; color: string; active: boolean;
  duration: number; buffer: number; min_notice_hours: number; max_days_ahead: number; slot_step: number;
  availability: Record<Weekday, TimeRange[]>; timezone: string;
  location_type: LocationType; location_value: string; questions: Question[];
  pipeline_id: string | null; stage_id: string | null; confirmation_template_id: string | null; created_at: string;
}
export type ApptStatus = 'booked' | 'confirmed' | 'completed' | 'no_show' | 'cancelled';
export interface Appointment {
  id: string; calendar_id: string; contact_id: string | null; assignee_id: string | null; title: string;
  start_at: string; end_at: string; status: ApptStatus; location: string; notes: string; answers: Record<string, string>;
  source: 'booking_page' | 'manual'; created_at: string;
}
export type Channel = 'email' | 'whatsapp' | 'sms' | 'call' ;
export interface Message {
  id: string; contact_id: string; direction: 'out' | 'in'; channel: Channel; subject: string; body: string; html: string;
  status: 'queued' | 'sent' | 'delivered' | 'opened' | 'failed' | 'received'; template_id: string | null; automation_id: string | null;
  sent_by: string | null; read: boolean; created_at: string;
}
export interface EmailBlock { id: string; type: string; props: Record<string, any> }
export interface EmailRow { id: string; cols: number[]; cells: EmailBlock[][]; bg?: string; bgImage?: string; py?: number; px?: number; gap?: number; stack?: boolean; radius?: number; valign?: string; hideMobile?: boolean; name?: string }
export interface EmailDesign { bg: string; content_bg: string; width: number; font: string; text: string; accent: string; blocks: EmailBlock[]; rows?: EmailRow[]; link?: string; radius?: number; heading_font?: string }
export interface EmailTemplate { id: string; name: string; subject: string; preheader: string; design: EmailDesign; category: string; created_by: string | null; created_at: string; updated_at: string }
export type TriggerType = 'contact_created' | 'lead_form' | 'tag_added' | 'stage_changed' | 'opportunity_won' | 'appointment_booked' | 'message_received' | 'manual';
export interface Step { id: string; type: string; config: Record<string, any>; yes?: Step[]; no?: Step[] }
export interface Automation { id: string; name: string; active: boolean; trigger: { type: TriggerType; config: Record<string, any> }; steps: Step[]; created_by: string | null; created_at: string; updated_at: string }
export interface RunLog { at: string; text: string; kind?: 'ok' | 'wait' | 'err' | 'branch' }
export interface AutomationRun {
  id: string; automation_id: string; contact_id: string | null; opportunity_id: string | null;
  status: 'running' | 'waiting' | 'done' | 'failed' | 'stopped'; queue: string[]; wake_at: string | null; wait_for?: string | null;
  context: Record<string, any>; log: RunLog[]; created_at: string; updated_at: string;
}
export interface LineItem { id: string; description: string; qty: number; price: number }
export type DocKind = 'proposal' | 'invoice';
export type DocStatus = 'draft' | 'sent' | 'viewed' | 'accepted' | 'declined' | 'paid' | 'void';
export interface Doc {
  id: string; kind: DocKind; number: string; title: string; contact_id: string | null; opportunity_id: string | null;
  intro: string; items: LineItem[]; tax_rate: number; discount: number; currency: string; terms: string;
  status: DocStatus; issue_date: string; due_date: string | null; token: string; accepted_name: string; accepted_at: string | null;
  paid_at: string | null; created_by: string | null; created_at: string; updated_at: string;
}
export interface Media { id: string; name: string; folder: string; path: string; url: string; mime: string; size: number; width: number; height: number; created_by: string | null; created_at: string }
export interface Notification { id: string; user_id: string; text: string; link: string; read: boolean; created_at: string }

export interface Tables {
  profiles: Profile; contacts: Contact; field_defs: FieldDef; notes: Note; activities: Activity;
  pipelines: Pipeline; stages: Stage; opportunities: Opportunity; tasks: Task; settings: Settings;
  calendars: Calendar; appointments: Appointment; messages: Message; email_templates: EmailTemplate;
  automations: Automation; automation_runs: AutomationRun; documents: Doc; notifications: Notification; media: Media;
}
export type TableName = keyof Tables;
export type DB = { [K in TableName]: Tables[K][] };
export const TABLES: TableName[] = ['profiles', 'settings', 'field_defs', 'pipelines', 'stages', 'contacts', 'opportunities', 'tasks', 'notes', 'activities', 'calendars', 'appointments', 'messages', 'email_templates', 'automations', 'automation_runs', 'documents', 'notifications', 'media'];

export const SERVICES = ['Websites & SEO', 'Mobile & Web Apps', 'CRM & Systems', 'AI & Automation', 'Social & Advertising'];
export const SOURCES = ['Website form', 'WhatsApp', 'Referral', 'Instagram', 'LinkedIn', 'Upwork', 'Fiverr', 'Cold outreach', 'Manual'];
export const STAGE_COLORS = ['#ec7a22', '#f2a65a', '#e8c547', '#5fb88c', '#4aa3df', '#8b7cf6', '#e0607e', '#9aa0a6'];
