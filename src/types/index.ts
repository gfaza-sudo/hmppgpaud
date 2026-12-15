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
  responder_member_id?: string | null;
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
  responder_member_id?: string | null;
  score_responsibility: number | null;
  score_activity: number | null;
  score_attitude: number | null;
  score_teamwork: number | null;
  score_initiative: number | null;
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

export type AdminTab =
  | 'recap'
  | 'tracking'
  | 'data'
  | 'form-editor'
  | 'member-access'
  | 'settings';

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
  jabatan: string;
  password: string;
  is_active: boolean;
  member_id?: string;
  dept_exists?: boolean;
  member_exists?: boolean;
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

export type LogoOrder = 'himpunan-first' | 'cabinet-first';
export type LogoPlacement = 'left' | 'right' | 'split';
export type LogoSize = 'sm' | 'md' | 'lg';
export type ImageLayoutPosition = 'right' | 'left' | 'top';
export type ImageFocusPosition = 'center' | 'top' | 'bottom' | 'left' | 'right';
export type ImageFitMode = 'cover' | 'contain';

export interface LayoutSettings {
  logo_order: LogoOrder;
  logo_placement: LogoPlacement;
  logo_size: LogoSize;
  hero_image_layout: ImageLayoutPosition;
  hero_image_focus: ImageFocusPosition;
  hero_image_fit: ImageFitMode;
  thankyou_image_layout: ImageLayoutPosition;
  thankyou_image_focus: ImageFocusPosition;
  thankyou_image_fit: ImageFitMode;
}

export interface AppSettings {
  org_name: string;
  cabinet_name: string;
  period: string;
  logo_url: string;
  cabinet_logo_url: string;
  hero_image_url: string;
  thankyou_image_url: string;
  layout_settings: LayoutSettings;
  department_indicators: IndicatorMeta[];
  personal_indicators: IndicatorMeta[];
  score_labels: Record<number, string>;
}
