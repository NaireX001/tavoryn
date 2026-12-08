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
export interface Settings { id: string; company_name: string; currency: string; intake_pipeline_id: string | null; created_at: string }

export interface Tables {
  profiles: Profile; contacts: Contact; field_defs: FieldDef; notes: Note; activities: Activity;
  pipelines: Pipeline; stages: Stage; opportunities: Opportunity; tasks: Task; settings: Settings;
}
export type TableName = keyof Tables;
export type DB = { [K in TableName]: Tables[K][] };
export const TABLES: TableName[] = ['profiles', 'settings', 'field_defs', 'pipelines', 'stages', 'contacts', 'opportunities', 'tasks', 'notes', 'activities'];

export const SERVICES = ['Websites & SEO', 'Mobile & Web Apps', 'CRM & Systems', 'AI & Automation', 'Social & Advertising'];
export const SOURCES = ['Website form', 'WhatsApp', 'Referral', 'Instagram', 'LinkedIn', 'Upwork', 'Fiverr', 'Cold outreach', 'Manual'];
export const STAGE_COLORS = ['#ec7a22', '#f2a65a', '#e8c547', '#5fb88c', '#4aa3df', '#8b7cf6', '#e0607e', '#9aa0a6'];
