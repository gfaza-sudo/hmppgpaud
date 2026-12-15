import { useCallback, useEffect, useState } from 'react';
import {
  type AppSettings,
  type AppView,
  type Department,
  type DepartmentEvaluation,
  type Member,
  type MemberAccessRecord,
  type PersonalEvaluation,
  type SupabaseConnectionStatus,
  type WizardStep,
} from './types';
import { diagnoseSupabaseError, supabase } from './lib/supabase';
import {
  fetchMemberAccessList,
  fetchResponderEvaluatedDeptIds,
  isResponderTrackingColumnMissingError,
} from './lib/memberAuth';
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
  const [responderMember, setResponderMember] = useState<Member | null>(null);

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
  const [memberAccessRecords, setMemberAccessRecords] = useState<MemberAccessRecord[]>([]);
  const [deptEvaluations, setDeptEvaluations] = useState<DepartmentEvaluation[]>([]);
  const [personalEvaluations, setPersonalEvaluations] = useState<PersonalEvaluation[]>([]);
  const [attributionColumnMissing, setAttributionColumnMissing] = useState(false);

  // Responder wizard state
  const [wizardStep, setWizardStep] = useState<WizardStep>('landing');
  const [selectedDept, setSelectedDept] = useState<Department | null>(null);
  const [evaluatedMemberIds, setEvaluatedMemberIds] = useState<string[]>([]);
  const [evaluatedDeptIds, setEvaluatedDeptIds] = useState<string[]>([]);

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
      const [deptRes, memRes, deptEvalRes, persEvalRes, accessRes, loadedSettings] =
        await Promise.all([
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
              'id, department_id, responder_member_id, score_proker, score_coordination, score_communication, score_innovation, score_impact, feedback'
            ),
          supabase
            .from('personal_evaluations')
            .select(
              'id, member_id, department_id, responder_member_id, score_responsibility, score_activity, score_attitude, score_teamwork, score_initiative, feedback'
            ),
          fetchMemberAccessList(),
          loadAppSettings(),
        ]);

      setSettings(loadedSettings);
      setMemberAccessRecords(accessRes.records);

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

      // Graceful fallback if responder_member_id column hasn't been added yet in live Supabase
      if (
        (deptEvalRes.error && isResponderTrackingColumnMissingError(deptEvalRes.error)) ||
        (persEvalRes.error && isResponderTrackingColumnMissingError(persEvalRes.error))
      ) {
        setAttributionColumnMissing(true);
        const [fallbackDeptEvalRes, fallbackPersEvalRes] = await Promise.all([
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
        ]);

        const fallbackErr = fallbackDeptEvalRes.error || fallbackPersEvalRes.error;
        if (fallbackErr) {
          setConnection(diagnoseSupabaseError(fallbackErr));
          return;
        }

        setDeptEvaluations(fallbackDeptEvalRes.data || []);
        setPersonalEvaluations(fallbackPersEvalRes.data || []);
        setConnection({ status: 'connected', message: 'Terhubung ke Supabase.' });
        return;
      }

      const evalError = deptEvalRes.error || persEvalRes.error;
      if (evalError) {
        setConnection(diagnoseSupabaseError(evalError));
        return;
      }

      setAttributionColumnMissing(false);
      setDeptEvaluations(deptEvalRes.data || []);
      setPersonalEvaluations(persEvalRes.data || []);
      setConnection({ status: 'connected', message: 'Terhubung ke Supabase.' });
    } catch (err) {
      setConnection(diagnoseSupabaseError(err));
    } finally {
      setLoadingData(false);
    }
  }, []);

  // IMPORTANT: Never fetch responder_member_id for Member Results Portal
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
      setMemberAccessRecords([]);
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
    setMemberAccessRecords([]);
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
    setMemberAccessRecords([]);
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
    setMemberAccessRecords([]);
    setSelectedDept(null);
    setEvaluatedMemberIds([]);
    setWizardStep('landing');
    setAppView('responder');
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
    setMemberAccessRecords([]);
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

  const handleResponderLoginSuccess = async (member: Member) => {
    setResponderMember(member);
    setSelectedDept(null);
    setEvaluatedMemberIds([]);
    setWizardStep('landing');
    const doneDeptIds = await fetchResponderEvaluatedDeptIds(member.id);
    setEvaluatedDeptIds(doneDeptIds);
  };

  const handleResponderLogout = () => {
    setResponderMember(null);
    setEvaluatedDeptIds([]);
    setSelectedDept(null);
    setEvaluatedMemberIds([]);
    setWizardStep('landing');
  };

  const handleSelectDepartment = (dept: Department) => {
    if (!responderMember) return;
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
    if (!responderMember) {
      throw new Error('Silakan masuk menggunakan akun anggota himpunan terlebih dahulu.');
    }

    const basePayload = {
      department_id: selectedDept.id,
      score_proker: scores.score_proker,
      score_coordination: scores.score_coordination,
      score_communication: scores.score_communication,
      score_innovation: scores.score_innovation,
      score_impact: scores.score_impact,
      feedback,
    };

    let { error } = await supabase.from('department_evaluations').insert({
      ...basePayload,
      responder_member_id: responderMember.id,
    });

    if (error && isResponderTrackingColumnMissingError(error)) {
      const retry = await supabase.from('department_evaluations').insert(basePayload);
      error = retry.error;
    }

    if (error) {
      const diag = diagnoseSupabaseError(error);
      throw new Error(diag.detail || diag.message);
    }

    setWizardStep('personal-eval');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitPersonalEval = async (member: Member, feedback: string) => {
    if (!responderMember) {
      throw new Error('Silakan masuk menggunakan akun anggota himpunan terlebih dahulu.');
    }

    const isLegacyScoreConstraintError = (err: { code?: string; message?: string } | null) => {
      if (!err) return false;
      const msg = (err.message || '').toLowerCase();
      return (
        err.code === '23502' ||
        err.code === '23514' ||
        msg.includes('null value') ||
        msg.includes('not-null') ||
        msg.includes('score_')
      );
    };

    const insertPersonalPayload = async (
      scores: {
        score_responsibility: number | null;
        score_activity: number | null;
        score_attitude: number | null;
        score_teamwork: number | null;
        score_initiative: number | null;
      }
    ) => {
      const basePayload = {
        member_id: member.id,
        department_id: member.department_id,
        ...scores,
        feedback,
      };

      const res = await supabase.from('personal_evaluations').insert({
        ...basePayload,
        responder_member_id: responderMember.id,
      });

      if (res.error && isResponderTrackingColumnMissingError(res.error)) {
        return await supabase.from('personal_evaluations').insert(basePayload);
      }

      return res;
    };

    let { error } = await insertPersonalPayload({
      score_responsibility: null,
      score_activity: null,
      score_attitude: null,
      score_teamwork: null,
      score_initiative: null,
    });

    if (error && isLegacyScoreConstraintError(error)) {
      const legacyRetry = await insertPersonalPayload({
        score_responsibility: 5,
        score_activity: 5,
        score_attitude: 5,
        score_teamwork: 5,
        score_initiative: 5,
      });
      error = legacyRetry.error;
    }

    if (error) {
      const diag = diagnoseSupabaseError(error);
      throw new Error(diag.detail || diag.message);
    }

    setEvaluatedMemberIds((prev) => (prev.includes(member.id) ? prev : [...prev, member.id]));
  };

  const handleFinishWizard = () => {
    if (selectedDept) {
      setEvaluatedDeptIds((prev) =>
        prev.includes(selectedDept.id) ? prev : [...prev, selectedDept.id]
      );
    }
    setWizardStep('thank-you');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToMainDashboard = () => {
    setSelectedDept(null);
    setEvaluatedMemberIds([]);
    setWizardStep('landing');
    fetchPublicMasterData();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRestartWizard = () => {
    setSelectedDept(null);
    setEvaluatedMemberIds([]);
    setWizardStep('landing');
    fetchPublicMasterData();
    window.setTimeout(() => {
      const el = document.getElementById('pilih-departemen');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 60);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9FA] text-[#2D1A22] overflow-x-hidden">
      <Header
        appView={appView}
        settings={settings}
        onNavigateAdmin={navigateToAdmin}
        onNavigateMember={navigateToMember}
        onNavigateHome={navigateToHome}
      />

      <main className="flex-1 w-full min-w-0 max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {appView === 'responder' && (
          <>
            {wizardStep !== 'landing' && <WizardProgress currentStep={wizardStep} />}

            {wizardStep === 'landing' && (
              <LandingStep
                settings={settings}
                departments={departments}
                members={members}
                responderMember={responderMember}
                evaluatedDeptIds={evaluatedDeptIds}
                loading={loadingData}
                connection={connection}
                onRetryConnection={fetchPublicMasterData}
                onResponderLoginSuccess={handleResponderLoginSuccess}
                onResponderLogout={handleResponderLogout}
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
                evaluatedDeptCount={
                  departments.filter((d) => evaluatedDeptIds.includes(d.id)).length
                }
                totalDeptCount={departments.length}
                onBackToMainDashboard={handleBackToMainDashboard}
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
            memberAccessRecords={memberAccessRecords}
            deptEvaluations={deptEvaluations}
            personalEvaluations={personalEvaluations}
            attributionColumnMissing={attributionColumnMissing}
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
          <span>Sistem Evaluasi Kinerja Organisasi &amp; Personal</span>
        </div>
      </footer>
    </div>
  );
}
