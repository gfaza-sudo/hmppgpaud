import { useCallback, useEffect, useState } from 'react';
import {
  type AppSettings,
  type AppView,
  type Department,
  type DepartmentEvaluation,
  type Member,
  type PersonalEvaluation,
  type SupabaseConnectionStatus,
  type WizardStep,
} from './types';
import { diagnoseSupabaseError, supabase } from './lib/supabase';
import { DEFAULT_APP_SETTINGS, loadAppSettings } from './lib/settings';
import { Header } from './components/Header';
import { WizardProgress } from './components/WizardProgress';
import { LandingStep } from './components/LandingStep';
import { DepartmentEvalStep } from './components/DepartmentEvalStep';
import { PersonalEvalStep } from './components/PersonalEvalStep';
import { ThankYouStep } from './components/ThankYouStep';
import { AdminLogin } from './components/AdminLogin';
import { AdminDashboard } from './components/AdminDashboard';
import { MemberLogin } from './components/MemberLogin';
import { MemberDashboard } from './components/MemberDashboard';

export default function App() {
  const [appView, setAppView] = useState<AppView>(() => {
    if (typeof window !== 'undefined') {
      if (window.location.pathname.startsWith('/admin')) return 'admin-login';
      if (window.location.pathname.startsWith('/anggota')) return 'member-login';
    }
    return 'responder';
  });
  const [isAdminAuth, setIsAdminAuth] = useState(false);
  const [loggedInMember, setLoggedInMember] = useState<Member | null>(null);

  // Organization Settings (Logo, Name, Period)
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);

  // Supabase data states
  const [connection, setConnection] = useState<SupabaseConnectionStatus>({
    status: 'checking',
    message: 'Memeriksa koneksi database Supabase...',
  });
  const [loadingData, setLoadingData] = useState(true);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [deptEvaluations, setDeptEvaluations] = useState<DepartmentEvaluation[]>([]);
  const [personalEvaluations, setPersonalEvaluations] = useState<PersonalEvaluation[]>([]);

  // Responder wizard state (in-memory + session-only department badge, zero identity tracking)
  const [wizardStep, setWizardStep] = useState<WizardStep>('landing');
  const [selectedDept, setSelectedDept] = useState<Department | null>(null);
  const [evaluatedMemberIds, setEvaluatedMemberIds] = useState<string[]>([]);
  const [evaluatedDeptIds, setEvaluatedDeptIds] = useState<string[]>(() => {
    try {
      const raw = window.sessionStorage.getItem('hmp_pgpaud_evaluated_depts');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter((id): id is string => typeof id === 'string');
        }
      }
    } catch {
      // Ignore storage issues
    }
    return [];
  });

  useEffect(() => {
    document.title = `Evaluasi Kinerja ${settings.org_name} ${settings.period}`;
  }, [settings]);

  const fetchPublicMasterData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [deptRes, memRes, loadedSettings] = await Promise.all([
        supabase
          .from('departments')
          .select('id, name, description, created_at')
          .order('name', { ascending: true }),
        supabase
          .from('members')
          .select('id, department_id, name, position, created_at')
          .order('name', { ascending: true }),
        loadAppSettings(),
      ]);

      setSettings(loadedSettings);

      if (deptRes.error) {
        setConnection(diagnoseSupabaseError(deptRes.error));
        return;
      }
      if (memRes.error) {
        setConnection(diagnoseSupabaseError(memRes.error));
        return;
      }

      setDepartments(deptRes.data || []);
      setMembers(memRes.data || []);
      setConnection({ status: 'connected', message: 'Terhubung ke Supabase.' });
    } catch (err) {
      setConnection(diagnoseSupabaseError(err));
    } finally {
      setLoadingData(false);
    }
  }, []);

  const fetchAdminAllData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [deptRes, memRes, deptEvalRes, persEvalRes, loadedSettings] = await Promise.all([
        supabase
          .from('departments')
          .select('id, name, description, created_at')
          .order('name', { ascending: true }),
        supabase
          .from('members')
          .select('id, department_id, name, position, created_at')
          .order('name', { ascending: true }),
        supabase
          .from('department_evaluations')
          .select(
            'id, department_id, score_proker, score_coordination, score_communication, score_innovation, score_impact, feedback'
          ),
        supabase
          .from('personal_evaluations')
          .select(
            'id, member_id, department_id, score_responsibility, score_activity, score_attitude, score_teamwork, score_initiative, feedback'
          ),
        loadAppSettings(),
      ]);

      setSettings(loadedSettings);

      const firstError =
        deptRes.error || memRes.error || deptEvalRes.error || persEvalRes.error;
      if (firstError) {
        setConnection(diagnoseSupabaseError(firstError));
        return;
      }

      setDepartments(deptRes.data || []);
      setMembers(memRes.data || []);
      setDeptEvaluations(deptEvalRes.data || []);
      setPersonalEvaluations(persEvalRes.data || []);
      setConnection({ status: 'connected', message: 'Terhubung ke Supabase.' });
    } catch (err) {
      setConnection(diagnoseSupabaseError(err));
    } finally {
      setLoadingData(false);
    }
  }, []);

  const fetchMemberPortalData = useCallback(async (memberId: string) => {
    setLoadingData(true);
    try {
      const [deptRes, memRes, deptEvalRes, persEvalRes, loadedSettings] = await Promise.all([
        supabase
          .from('departments')
          .select('id, name, description, created_at')
          .order('name', { ascending: true }),
        supabase
          .from('members')
          .select('id, department_id, name, position, created_at')
          .order('name', { ascending: true }),
        supabase
          .from('department_evaluations')
          .select(
            'id, department_id, score_proker, score_coordination, score_communication, score_innovation, score_impact, feedback'
          ),
        supabase
          .from('personal_evaluations')
          .select(
            'id, member_id, department_id, score_responsibility, score_activity, score_attitude, score_teamwork, score_initiative, feedback'
          )
          .eq('member_id', memberId),
        loadAppSettings(),
      ]);

      setSettings(loadedSettings);

      const firstError =
        deptRes.error || memRes.error || deptEvalRes.error || persEvalRes.error;
      if (firstError) {
        setConnection(diagnoseSupabaseError(firstError));
        return;
      }

      setDepartments(deptRes.data || []);
      setMembers(memRes.data || []);
      setDeptEvaluations(deptEvalRes.data || []);
      setPersonalEvaluations(persEvalRes.data || []);
      setConnection({ status: 'connected', message: 'Terhubung ke Supabase.' });
    } catch (err) {
      setConnection(diagnoseSupabaseError(err));
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    fetchPublicMasterData();
  }, [fetchPublicMasterData]);

  useEffect(() => {
    const handlePopState = () => {
      setIsAdminAuth(false);
      setLoggedInMember(null);
      setDeptEvaluations([]);
      setPersonalEvaluations([]);
      if (window.location.pathname.startsWith('/admin')) {
        setAppView('admin-login');
      } else if (window.location.pathname.startsWith('/anggota')) {
        setAppView('member-login');
      } else {
        setAppView('responder');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateToAdmin = () => {
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/admin')) {
      window.history.pushState({}, '', '/admin');
    }
    setIsAdminAuth(false);
    setLoggedInMember(null);
    setDeptEvaluations([]);
    setPersonalEvaluations([]);
    setAppView('admin-login');
  };

  const navigateToMember = () => {
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/anggota')) {
      window.history.pushState({}, '', '/anggota');
    }
    setIsAdminAuth(false);
    setLoggedInMember(null);
    setDeptEvaluations([]);
    setPersonalEvaluations([]);
    setAppView('member-login');
  };

  const navigateToHome = () => {
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    setIsAdminAuth(false);
    setLoggedInMember(null);
    setDeptEvaluations([]);
    setPersonalEvaluations([]);
    setAppView('responder');
  };

  const handleAdminLoginSuccess = () => {
    setIsAdminAuth(true);
    setLoggedInMember(null);
    setAppView('admin-dashboard');
    fetchAdminAllData();
  };

  const handleAdminLogout = () => {
    setIsAdminAuth(false);
    setDeptEvaluations([]);
    setPersonalEvaluations([]);
    navigateToHome();
  };

  const handleMemberLoginSuccess = (member: Member) => {
    setIsAdminAuth(false);
    setLoggedInMember(member);
    setAppView('member-dashboard');
    fetchMemberPortalData(member.id);
  };

  const handleMemberLogout = () => {
    setLoggedInMember(null);
    setDeptEvaluations([]);
    setPersonalEvaluations([]);
    navigateToHome();
  };

  const handleSelectDepartment = (dept: Department) => {
    setSelectedDept(dept);
    setEvaluatedMemberIds([]);
    setWizardStep('department-eval');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitDepartmentEval = async (
    scores: Record<string, number>,
    feedback: string
  ) => {
    if (!selectedDept) return;

    const { error } = await supabase.from('department_evaluations').insert({
      department_id: selectedDept.id,
      score_proker: scores.score_proker,
      score_coordination: scores.score_coordination,
      score_communication: scores.score_communication,
      score_innovation: scores.score_innovation,
      score_impact: scores.score_impact,
      feedback,
    });

    if (error) {
      const diag = diagnoseSupabaseError(error);
      throw new Error(diag.detail || diag.message);
    }

    setWizardStep('personal-eval');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitPersonalEval = async (
    member: Member,
    scores: Record<string, number>,
    feedback: string
  ) => {
    const { error } = await supabase.from('personal_evaluations').insert({
      member_id: member.id,
      department_id: member.department_id,
      score_responsibility: scores.score_responsibility,
      score_activity: scores.score_activity,
      score_attitude: scores.score_attitude,
      score_teamwork: scores.score_teamwork,
      score_initiative: scores.score_initiative,
      feedback,
    });

    if (error) {
      const diag = diagnoseSupabaseError(error);
      throw new Error(diag.detail || diag.message);
    }

    setEvaluatedMemberIds((prev) => (prev.includes(member.id) ? prev : [...prev, member.id]));
  };

  const handleFinishWizard = () => {
    if (selectedDept) {
      setEvaluatedDeptIds((prev) => {
        if (prev.includes(selectedDept.id)) return prev;
        const next = [...prev, selectedDept.id];
        try {
          window.sessionStorage.setItem('hmp_pgpaud_evaluated_depts', JSON.stringify(next));
        } catch {
          // Ignore storage issues
        }
        return next;
      });
    }
    setWizardStep('thank-you');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRestartWizard = () => {
    setSelectedDept(null);
    setEvaluatedMemberIds([]);
    setWizardStep('landing');
    fetchPublicMasterData();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9FA] text-[#2D1A22]">
      <Header
        appView={appView}
        settings={settings}
        onNavigateAdmin={navigateToAdmin}
        onNavigateMember={navigateToMember}
        onNavigateHome={navigateToHome}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {appView === 'responder' && (
          <>
            {wizardStep !== 'landing' && <WizardProgress currentStep={wizardStep} />}

            {wizardStep === 'landing' && (
              <LandingStep
                settings={settings}
                departments={departments}
                members={members}
                evaluatedDeptIds={evaluatedDeptIds}
                loading={loadingData}
                connection={connection}
                onRetryConnection={fetchPublicMasterData}
                onSelectDepartment={handleSelectDepartment}
                onOpenAdmin={navigateToAdmin}
                onOpenMemberPortal={navigateToMember}
              />
            )}

            {wizardStep === 'department-eval' && selectedDept && (
              <DepartmentEvalStep
                department={selectedDept}
                indicators={settings.department_indicators}
                scoreLabels={settings.score_labels}
                onBack={() => {
                  setWizardStep('landing');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onSubmitSuccess={handleSubmitDepartmentEval}
              />
            )}

            {wizardStep === 'personal-eval' && selectedDept && (
              <PersonalEvalStep
                primaryDepartment={selectedDept}
                departments={departments}
                members={members}
                indicators={settings.personal_indicators}
                scoreLabels={settings.score_labels}
                evaluatedMemberIds={evaluatedMemberIds}
                onSubmitMemberEval={handleSubmitPersonalEval}
                onFinish={handleFinishWizard}
              />
            )}

            {wizardStep === 'thank-you' && selectedDept && (
              <ThankYouStep
                settings={settings}
                departmentName={selectedDept.name}
                personalCount={evaluatedMemberIds.length}
                onEvaluateAnother={handleRestartWizard}
              />
            )}
          </>
        )}

        {appView === 'admin-login' && (
          <AdminLogin onSuccess={handleAdminLoginSuccess} onCancel={navigateToHome} />
        )}

        {appView === 'member-login' && (
          <MemberLogin
            departments={departments}
            members={members}
            onSuccess={handleMemberLoginSuccess}
            onCancel={navigateToHome}
          />
        )}

        {appView === 'member-dashboard' && loggedInMember && (
          <MemberDashboard
            member={loggedInMember}
            settings={settings}
            departments={departments}
            deptEvaluations={deptEvaluations}
            personalEvaluations={personalEvaluations}
            loading={loadingData}
            onRefresh={() => fetchMemberPortalData(loggedInMember.id)}
            onLogout={handleMemberLogout}
          />
        )}

        {appView === 'admin-dashboard' && isAdminAuth && (
          <AdminDashboard
            connection={connection}
            settings={settings}
            onUpdateSettings={setSettings}
            departments={departments}
            members={members}
            deptEvaluations={deptEvaluations}
            personalEvaluations={personalEvaluations}
            loading={loadingData}
            onSyncMasterData={(nextDepts, nextMems) => {
              setDepartments(nextDepts);
              setMembers(nextMems);
            }}
            onRefresh={fetchAdminAllData}
            onLogout={handleAdminLogout}
          />
        )}
      </main>

      <footer className="border-t border-rose-100 bg-white/70 py-5 px-4 sm:px-6 mt-8">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#7E5A68]">
          <span>
            {settings.org_name} · Periode {settings.period}
          </span>
          <span>Sistem Evaluasi Kinerja Organisasi & Personal · 100% Anonim</span>
        </div>
      </footer>
    </div>
  );
}
