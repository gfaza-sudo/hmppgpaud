import { useState } from 'react';
import {
  Database,
  BarChart3,
  Settings,
  RefreshCw,
  LogOut,
  FileEdit,
  KeyRound,
  ClipboardCheck,
} from 'lucide-react';
import type {
  AdminTab,
  AppSettings,
  Department,
  DepartmentEvaluation,
  Member,
  MemberAccessRecord,
  PersonalEvaluation,
  SupabaseConnectionStatus,
} from '../types';
import { SupabaseStatusBanner } from './SupabaseStatusBanner';
import { DataManagementTab } from './admin/DataManagementTab';
import { FormCustomizationTab } from './admin/FormCustomizationTab';
import { MemberAccessTab } from './admin/MemberAccessTab';
import { RecapTab } from './admin/RecapTab';
import { ResponderTrackingTab } from './admin/ResponderTrackingTab';
import { SettingsTab } from './admin/SettingsTab';

interface AdminDashboardProps {
  connection: SupabaseConnectionStatus;
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  departments: Department[];
  members: Member[];
  memberAccessRecords: MemberAccessRecord[];
  deptEvaluations: DepartmentEvaluation[];
  personalEvaluations: PersonalEvaluation[];
  attributionColumnMissing: boolean;
  loading: boolean;
  onSyncMasterData: (nextDepartments: Department[], nextMembers: Member[]) => void;
  onRefresh: () => Promise<void>;
  onLogout: () => void;
}

export function AdminDashboard({
  connection,
  settings,
  onUpdateSettings,
  departments,
  members,
  memberAccessRecords,
  deptEvaluations,
  personalEvaluations,
  attributionColumnMissing,
  loading,
  onSyncMasterData,
  onRefresh,
  onLogout,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('recap');

  return (
    <div className="space-y-6">
      <SupabaseStatusBanner connection={connection} onRetry={onRefresh} />

      {/* Admin Top Header Card */}
      <div className="bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-rose-700">
            Dashboard Pengurus · {settings.org_name} ({settings.period})
          </div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#2D1A22] mt-0.5">
            Pusat Data &amp; Rekap Evaluasi
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-medium text-[#2D1A22] bg-[#FFF9FA] hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Segarkan Data</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-medium text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Keluar Admin</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Navigasi Dashboard Admin"
        className="flex flex-wrap items-center gap-1.5 p-1.5 bg-rose-100/70 border border-rose-200/70 rounded-2xl max-w-full min-w-0"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'recap'}
          onClick={() => setActiveTab('recap')}
          className={`inline-flex items-center gap-2 w-full sm:w-auto max-w-full px-4 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-normal sm:whitespace-nowrap text-left ${
            activeTab === 'recap'
              ? 'bg-white text-rose-900 shadow-sm'
              : 'text-[#6B4A57] hover:text-[#2D1A22]'
          }`}
        >
          <BarChart3 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Rekap &amp; Detail Isi Respon</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'tracking'}
          onClick={() => setActiveTab('tracking')}
          className={`inline-flex items-center gap-2 w-full sm:w-auto max-w-full px-4 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-normal sm:whitespace-nowrap text-left ${
            activeTab === 'tracking'
              ? 'bg-white text-rose-900 shadow-sm'
              : 'text-[#6B4A57] hover:text-[#2D1A22]'
          }`}
        >
          <ClipboardCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Monitoring Pengisian</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'data'}
          onClick={() => setActiveTab('data')}
          className={`inline-flex items-center gap-2 w-full sm:w-auto max-w-full px-4 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-normal sm:whitespace-nowrap text-left ${
            activeTab === 'data'
              ? 'bg-white text-rose-900 shadow-sm'
              : 'text-[#6B4A57] hover:text-[#2D1A22]'
          }`}
        >
          <Database className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Manajemen Departemen &amp; Anggota</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'form-editor'}
          onClick={() => setActiveTab('form-editor')}
          className={`inline-flex items-center gap-2 w-full sm:w-auto max-w-full px-4 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-normal sm:whitespace-nowrap text-left ${
            activeTab === 'form-editor'
              ? 'bg-white text-rose-900 shadow-sm'
              : 'text-[#6B4A57] hover:text-[#2D1A22]'
          }`}
        >
          <FileEdit className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Kustomisasi Form Evaluasi</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'member-access'}
          onClick={() => setActiveTab('member-access')}
          className={`inline-flex items-center gap-2 w-full sm:w-auto max-w-full px-4 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-normal sm:whitespace-nowrap text-left ${
            activeTab === 'member-access'
              ? 'bg-white text-rose-900 shadow-sm'
              : 'text-[#6B4A57] hover:text-[#2D1A22]'
          }`}
        >
          <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Anggota &amp; Password Akses</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'settings'}
          onClick={() => setActiveTab('settings')}
          className={`inline-flex items-center gap-2 w-full sm:w-auto max-w-full px-4 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-normal sm:whitespace-nowrap text-left ${
            activeTab === 'settings'
              ? 'bg-white text-rose-900 shadow-sm'
              : 'text-[#6B4A57] hover:text-[#2D1A22]'
          }`}
        >
          <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Pengaturan &amp; Reset Data</span>
        </button>
      </div>

      {/* Active Tab Content */}
      {activeTab === 'tracking' && (
        <ResponderTrackingTab
          departments={departments}
          members={members}
          memberAccessRecords={memberAccessRecords}
          deptEvaluations={deptEvaluations}
          personalEvaluations={personalEvaluations}
          departmentIndicators={settings.department_indicators}
          personalIndicators={settings.personal_indicators}
          attributionColumnMissing={attributionColumnMissing}
          onRefresh={onRefresh}
        />
      )}

      {activeTab === 'data' && (
        <DataManagementTab
          connection={connection}
          departments={departments}
          members={members}
          onSyncMasterData={onSyncMasterData}
          onRefresh={onRefresh}
        />
      )}

      {activeTab === 'form-editor' && (
        <FormCustomizationTab
          settings={settings}
          onUpdateSettings={onUpdateSettings}
        />
      )}

      {activeTab === 'member-access' && (
        <MemberAccessTab
          departments={departments}
          members={members}
          onSyncMasterData={onSyncMasterData}
          onRefresh={onRefresh}
        />
      )}

      {activeTab === 'recap' && (
        <RecapTab
          departments={departments}
          members={members}
          deptEvaluations={deptEvaluations}
          personalEvaluations={personalEvaluations}
          departmentIndicators={settings.department_indicators}
          personalIndicators={settings.personal_indicators}
        />
      )}

      {activeTab === 'settings' && (
        <SettingsTab
          connection={connection}
          settings={settings}
          onUpdateSettings={onUpdateSettings}
          departments={departments}
          members={members}
          deptEvalCount={deptEvaluations.length}
          personalEvalCount={personalEvaluations.length}
          onRefresh={onRefresh}
        />
      )}
    </div>
  );
}
