export interface Department {
  id: string;
  name: string;
  description: string | null;
  created_at?: string;
}

export interface Member {
  id: string;
  department_id: string;
  name: string;
  position: string;
  created_at?: string;
}

export interface DepartmentEvaluation {
  id: string;
  department_id: string;
  score_proker: number;
  score_coordination: number;
  score_communication: number;
  score_innovation: number;
  score_impact: number;
  feedback: string | null;
  created_at?: string;
}

export interface PersonalEvaluation {
  id: string;
  member_id: string;
  department_id: string;
  score_responsibility: number;
  score_activity: number;
  score_attitude: number;
  score_teamwork: number;
  score_initiative: number;
  feedback: string | null;
  created_at?: string;
}

export type WizardStep = 'landing' | 'department-eval' | 'personal-eval' | 'thank-you';

export type AppView =
  | 'responder'
  | 'admin-login'
  | 'admin-dashboard'
  | 'member-login'
  | 'member-dashboard';

export type AdminTab = 'data' | 'recap' | 'form-editor' | 'member-access' | 'settings';

export interface MemberAccessRecord {
  member_id: string;
  is_active: boolean;
  updated_at?: string;
}

export type SupabaseStatusType = 'checking' | 'connected' | 'missing_tables' | 'rls_error' | 'error';

export interface SupabaseConnectionStatus {
  status: SupabaseStatusType;
  message: string;
  detail?: string;
}

export interface CsvImportRow {
  nama_departemen: string;
  nama_anggota: string;
  jabatan: string;
  valid: boolean;
  error?: string;
}

export interface MemberAccessCsvRow {
  nama_departemen: string;
  nama_anggota: string;
  password: string;
  is_active: boolean;
  member_id?: string;
  matched_dept_name?: string;
  already_registered?: boolean;
  valid: boolean;
  error?: string;
}

export interface IndicatorMeta {
  key: string;
  label: string;
  shortLabel: string;
  description: string;
}

export interface AppSettings {
  org_name: string;
  period: string;
  logo_url: string;
  hero_image_url: string;
  thankyou_image_url: string;
  department_indicators: IndicatorMeta[];
  personal_indicators: IndicatorMeta[];
  score_labels: Record<number, string>;
}
