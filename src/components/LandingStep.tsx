import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ShieldCheck,
  ArrowRight,
  Building2,
  Users,
  Sparkles,
  CheckCircle2,
  KeyRound,
  Eye,
  EyeOff,
  AlertCircle,
  Lock,
  LogOut,
  UserCheck,
} from 'lucide-react';
import type {
  AppSettings,
  Department,
  ImageFitMode,
  ImageFocusPosition,
  Member,
  MemberAccessRecord,
  SupabaseConnectionStatus,
} from '../types';
import { fetchMemberAccessList, verifyMemberLogin } from '../lib/memberAuth';
import { DEFAULT_HERO_IMAGE_URL } from '../lib/settings';
import { SupabaseStatusBanner } from './SupabaseStatusBanner';
import { WizardProgress } from './WizardProgress';

const IMAGE_FIT_CLASSES: Record<ImageFitMode, string> = {
  cover: 'object-cover',
  contain: 'object-contain bg-white/80',
};

const IMAGE_FOCUS_CLASSES: Record<ImageFocusPosition, string> = {
  center: 'object-center',
  top: 'object-top',
  bottom: 'object-bottom',
  left: 'object-left',
  right: 'object-right',
};

interface LandingStepProps {
  settings: AppSettings;
  departments: Department[];
  members: Member[];
  responderMember: Member | null;
  evaluatedDeptIds: string[];
  loading: boolean;
  connection: SupabaseConnectionStatus;
  onRetryConnection: () => void;
  onResponderLoginSuccess: (member: Member) => Promise<void> | void;
  onResponderLogout: () => void;
  onSelectDepartment: (dept: Department) => void;
  onOpenAdmin: () => void;
  onOpenMemberPortal: () => void;
}

export function LandingStep({
  settings,
  departments,
  members,
  responderMember,
  evaluatedDeptIds,
  loading,
  connection,
  onRetryConnection,
  onResponderLoginSuccess,
  onResponderLogout,
  onSelectDepartment,
  onOpenAdmin,
  onOpenMemberPortal,
}: LandingStepProps) {
  const [imgError, setImgError] = useState(false);

  // Responder login state
  const [accessRecords, setAccessRecords] = useState<MemberAccessRecord[]>([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [tableMissing, setTableMissing] = useState(false);
  const [loginDeptFilter, setLoginDeptFilter] = useState<string>('all');
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [checkingLogin, setCheckingLogin] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const heroImageSrc = settings.hero_image_url || DEFAULT_HERO_IMAGE_URL;

  useEffect(() => {
    setImgError(false);
  }, [heroImageSrc]);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoadingAccounts(true);
      try {
        const res = await fetchMemberAccessList();
        if (!active) return;
        setAccessRecords(res.records);
        setTableMissing(res.tableMissing);
      } finally {
        if (active) setLoadingAccounts(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [members]);

  const deptMap = useMemo(() => {
    const map: Record<string, Department> = {};
    departments.forEach((d) => {
      map[d.id] = d;
    });
    return map;
  }, [departments]);

  const activeLoginMembers = useMemo(() => {
    const activeIds = new Set(accessRecords.filter((r) => r.is_active).map((r) => r.member_id));
    return members
      .filter((m) => activeIds.has(m.id))
      .filter((m) => loginDeptFilter === 'all' || m.department_id === loginDeptFilter)
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [members, accessRecords, loginDeptFilter]);

  useEffect(() => {
    if (activeLoginMembers.length === 0) {
      setSelectedMemberId('');
    } else if (!activeLoginMembers.some((m) => m.id === selectedMemberId)) {
      setSelectedMemberId(activeLoginMembers[0].id);
    }
  }, [activeLoginMembers, selectedMemberId]);

  const handleResponderSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedMemberId) {
      setLoginError('Pilih nama anggota Anda terlebih dahulu.');
      return;
    }
    if (!password.trim()) {
      setLoginError('Masukkan password Anda terlebih dahulu.');
      return;
    }

    setCheckingLogin(true);
    setLoginError(null);
    try {
      const res = await verifyMemberLogin(selectedMemberId, password);
      if (res.ok) {
        const matchedMember = members.find((m) => m.id === selectedMemberId);
        if (matchedMember) {
          setPassword('');
          setShowPassword(false);
          await onResponderLoginSuccess(matchedMember);
        } else {
          setLoginError('Data anggota tidak ditemukan.');
        }
      } else {
        setLoginError(res.reason || 'Login gagal. Periksa kembali nama dan password Anda.');
      }
    } finally {
      setCheckingLogin(false);
    }
  };

  const memberCountByDept = members.reduce<Record<string, number>>((acc, m) => {
    acc[m.department_id] = (acc[m.department_id] || 0) + 1;
    return acc;
  }, {});

  const evaluatedDeptCount = departments.filter((d) =>
    evaluatedDeptIds.includes(d.id)
  ).length;

  const activeAccountCount = accessRecords.filter((r) => r.is_active).length;
  const { hero_image_layout, hero_image_focus, hero_image_fit } = settings.layout_settings;
  const heroFitClass = IMAGE_FIT_CLASSES[hero_image_fit] || IMAGE_FIT_CLASSES.cover;
  const heroFocusClass = IMAGE_FOCUS_CLASSES[hero_image_focus] || IMAGE_FOCUS_CLASSES.center;

  return (
    <div className="space-y-8">
      <SupabaseStatusBanner connection={connection} onRetry={onRetryConnection} />

      {/* Hero Section */}
      <section className="bg-white rounded-2xl border border-rose-100 shadow-[0_10px_36px_-12px_rgba(225,29,72,0.12)] overflow-hidden">
        <div
          className={`grid items-stretch ${
            hero_image_layout === 'top' ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
          }`}
        >
          <div
            className={`p-6 sm:p-8 lg:p-10 flex flex-col justify-center space-y-5 ${
              hero_image_layout === 'top'
                ? 'order-2'
                : hero_image_layout === 'left'
                  ? 'lg:col-span-7 lg:order-2'
                  : 'lg:col-span-7 lg:order-1'
            }`}
          >
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-medium text-rose-700">
              <span>{settings.org_name}</span>
              <span aria-hidden="true" className="text-rose-300">·</span>
              <span>Periode {settings.period}</span>
            </div>

            <h1 className="font-display font-extrabold text-2xl sm:text-3xl lg:text-[2.35rem] leading-[1.18] tracking-tight text-[#2D1A22] text-balance">
              Evaluasi Kinerja Organisasi &amp; Personal Pengurus
            </h1>

            <p className="text-[#5C3D49] text-base leading-relaxed max-w-2xl">
              Suara dan masukan Anda membantu {settings.org_name} tumbuh lebih hangat, kreatif, dan
              berdampak. Masuk menggunakan akun anggota himpunan untuk memulai penilaian departemen
              dan pengurus secara bertahap.
            </p>

            {/* Privacy & Ethics Callout */}
            <div className="bg-rose-50/80 border border-rose-200/80 rounded-2xl p-4 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-rose-950">
                  Etika Penilaian &amp; Kerahasiaan Portal
                </p>
                <p className="text-xs sm:text-sm text-rose-900 leading-relaxed">
                  Berikan evaluasi yang objektif dan membangun. Pada Portal Perolehan Evaluasi
                  anggota, seluruh nilai dan pesan ditampilkan secara anonim tanpa identitas
                  pengirim.
                </p>
              </div>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={onOpenMemberPortal}
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-rose-700 hover:text-rose-900 underline underline-offset-4 decoration-rose-300 cursor-pointer"
              >
                <span>Anggota Himpunan? Lihat Perolehan Evaluasi Anda</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div
            className={`bg-rose-50/70 relative flex items-center justify-center p-5 sm:p-6 ${
              hero_image_layout === 'top'
                ? 'order-1 min-h-[220px] sm:min-h-[280px]'
                : hero_image_layout === 'left'
                  ? 'lg:col-span-5 lg:order-1 min-h-[240px] lg:min-h-full'
                  : 'lg:col-span-5 lg:order-2 min-h-[240px] lg:min-h-full'
            }`}
          >
            {!imgError ? (
              <img
                src={heroImageSrc}
                alt={`Ilustrasi kolaborasi ${settings.org_name}`}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className={`w-full rounded-2xl shadow-sm ${
                  hero_image_layout === 'top' ? 'max-h-[340px]' : 'h-full max-h-[340px] lg:max-h-full'
                } ${heroFitClass} ${heroFocusClass}`}
              />
            ) : (
              <div className="w-full h-full min-h-[220px] rounded-2xl bg-gradient-to-br from-rose-100 via-pink-50 to-orange-50 flex flex-col items-center justify-center p-6 text-center gap-3">
                <Sparkles className="w-10 h-10 text-rose-500" aria-hidden="true" />
                <p className="font-display font-bold text-rose-950 text-lg">
                  Bersama Membangun {settings.org_name}
                </p>
                <p className="text-sm text-rose-800">
                  Evaluasi objektif, hangat, dan konstruktif untuk periode {settings.period}.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {!responderMember ? (
        /* Responder Login Gate */
        <section className="bg-white rounded-2xl border border-rose-200 shadow-[0_8px_28px_-10px_rgba(225,29,72,0.12)] p-6 sm:p-8">
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <KeyRound className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2 className="font-display font-bold text-xl sm:text-2xl text-[#2D1A22]">
                  Masuk Anggota untuk Mengisi Evaluasi
                </h2>
                <p className="text-sm text-[#6B4A57]">
                  Pilih nama Anda dan masukkan password anggota himpunan sebelum mengisi formulir
                  penilaian departemen dan personal.
                </p>
              </div>
            </div>

            {loading || loadingAccounts ? (
              <div className="py-8 text-center text-sm text-[#7E5A68]">
                Memuat daftar akun anggota himpunan...
              </div>
            ) : tableMissing || activeAccountCount === 0 ? (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs sm:text-sm text-amber-950 flex items-start gap-2.5">
                <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-2">
                  <p>
                    {tableMissing
                      ? 'Akses login anggota belum disiapkan di database Supabase.'
                      : 'Belum ada anggota himpunan yang didaftarkan passwordnya. Hubungi Admin untuk mendaftarkan daftar anggota dan password.'}
                  </p>
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-900 underline underline-offset-4 cursor-pointer"
                  >
                    <span>Masuk sebagai Admin untuk Mengatur Akun</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleResponderSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <label
                      htmlFor="responder-login-dept"
                      className="block text-xs font-semibold text-[#5C3D49]"
                    >
                      Filter Departemen (Opsional)
                    </label>
                    <select
                      id="responder-login-dept"
                      value={loginDeptFilter}
                      onChange={(e) => setLoginDeptFilter(e.target.value)}
                      className="w-full max-w-full min-w-0 min-h-[44px] rounded-xl border border-rose-200 bg-[#FFF9FA] px-3 py-2 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                    >
                      <option value="all">Semua Departemen</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5 min-w-0">
                    <label
                      htmlFor="responder-login-member"
                      className="block text-xs font-semibold text-[#5C3D49]"
                    >
                      Nama Anggota Himpunan
                    </label>
                    <select
                      id="responder-login-member"
                      value={selectedMemberId}
                      onChange={(e) => {
                        setSelectedMemberId(e.target.value);
                        if (loginError) setLoginError(null);
                      }}
                      className="w-full max-w-full min-w-0 min-h-[44px] rounded-xl border border-rose-200 bg-[#FFF9FA] px-3 py-2 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                    >
                      {activeLoginMembers.length === 0 ? (
                        <option value="">Tidak ada anggota terdaftar pada departemen ini</option>
                      ) : (
                        activeLoginMembers.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} — {m.position} ({deptMap[m.department_id]?.name || '—'})
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="responder-login-password"
                    className="block text-xs font-semibold text-[#5C3D49]"
                  >
                    Password Anggota
                  </label>
                  <div className="relative">
                    <input
                      id="responder-login-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (loginError) setLoginError(null);
                      }}
                      placeholder="Masukkan password anggota Anda"
                      autoComplete="current-password"
                      className="w-full min-h-[44px] rounded-xl border border-rose-200 bg-[#FFF9FA] pl-4 pr-11 py-2.5 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#7E5A68] hover:text-rose-700 cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {loginError && (
                  <div
                    role="alert"
                    className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs sm:text-sm text-red-900 flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
                    <span>{loginError}</span>
                  </div>
                )}

                <div className="pt-1 flex justify-end">
                  <button
                    type="submit"
                    disabled={checkingLogin || !selectedMemberId}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    <span>
                      {checkingLogin ? 'Memverifikasi...' : 'Masuk & Mulai Mengisi Evaluasi'}
                    </span>
                    {!checkingLogin && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>
      ) : (
        /* Logged-in Responder View: Active Identity Bar + Progress + Department Grid */
        <section id="pilih-departemen" className="space-y-5">
          <div className="bg-white rounded-2xl border border-rose-200 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <UserCheck className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <div className="text-xs font-medium text-[#7E5A68]">
                  Masuk sebagai Pengisi Evaluasi
                </div>
                <div className="font-display font-bold text-sm sm:text-base text-[#2D1A22]">
                  {responderMember.name}{' '}
                  <span className="font-normal text-[#6B4A57]">
                    · {deptMap[responderMember.department_id]?.name || '—'} (
                    {responderMember.position})
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onResponderLogout}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Keluar / Ganti Akun</span>
            </button>
          </div>

          <WizardProgress currentStep="landing" className="mb-0" />

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-xl sm:text-2xl text-[#2D1A22]">
                Pilih Departemen yang Akan Dievaluasi
              </h2>
              <p className="text-sm text-[#6B4A57] mt-1">
                Klik salah satu departemen di bawah ini untuk mengisi penilaian kinerja departemen
                dan anggotanya.
              </p>
            </div>
            {!loading && departments.length > 0 && (
              <div className="text-xs sm:text-sm font-medium text-[#7E5A68] tabular-nums">
                {departments.length} Departemen · {members.length} Pengurus Terdaftar
                {evaluatedDeptCount > 0 && ` · ${evaluatedDeptCount} Sudah Dinilai`}
              </div>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-2xl border border-rose-100 p-5 h-40 flex flex-col justify-between"
                >
                  <div className="space-y-2.5">
                    <div className="h-5 w-2/3 bg-rose-100/80 rounded-lg" />
                    <div className="h-3.5 w-full bg-rose-50 rounded-lg" />
                    <div className="h-3.5 w-4/5 bg-rose-50 rounded-lg" />
                  </div>
                  <div className="h-4 w-1/3 bg-rose-100/70 rounded-lg" />
                </div>
              ))}
            </div>
          ) : departments.length === 0 ? (
            <div className="bg-white rounded-2xl border border-rose-100 p-8 sm:p-10 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
                <Building2 className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h3 className="font-display font-bold text-lg text-[#2D1A22]">
                  Belum Ada Data Departemen
                </h3>
                <p className="text-sm text-[#6B4A57] leading-relaxed">
                  Daftar departemen dan pengurus belum tersedia di database. Pengurus dapat masuk ke
                  Dashboard Admin untuk menambahkan data.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold bg-rose-600 text-white hover:bg-rose-700 transition-colors cursor-pointer"
              >
                <span>Buka Dashboard Admin</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {departments.map((dept) => {
                const count = memberCountByDept[dept.id] || 0;
                const isEvaluated = evaluatedDeptIds.includes(dept.id);
                return (
                  <button
                    key={dept.id}
                    type="button"
                    onClick={() => onSelectDepartment(dept)}
                    className={`group text-left rounded-2xl border p-5 sm:p-6 transition-all duration-150 flex flex-col justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer ${
                      isEvaluated
                        ? 'bg-gradient-to-br from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 text-white border-pink-600 shadow-[0_10px_28px_-10px_rgba(219,39,119,0.45)]'
                        : 'bg-white hover:bg-rose-50/40 border-rose-100 hover:border-rose-300 shadow-[0_6px_24px_-10px_rgba(225,29,72,0.08)] hover:shadow-[0_12px_28px_-10px_rgba(225,29,72,0.16)]'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <h3
                          className={`font-display font-bold text-base sm:text-lg transition-colors leading-snug ${
                            isEvaluated
                              ? 'text-white'
                              : 'text-[#2D1A22] group-hover:text-rose-800'
                          }`}
                        >
                          {dept.name}
                        </h3>
                        <span
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                            isEvaluated
                              ? 'bg-white/20 text-white'
                              : 'bg-rose-50 group-hover:bg-rose-600 text-rose-600 group-hover:text-white'
                          }`}
                        >
                          {isEvaluated ? (
                            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <ArrowRight className="w-4 h-4" aria-hidden="true" />
                          )}
                        </span>
                      </div>
                      <p
                        className={`text-sm leading-relaxed line-clamp-3 ${
                          isEvaluated ? 'text-pink-50' : 'text-[#6B4A57]'
                        }`}
                      >
                        {dept.description ||
                          'Evaluasi kinerja program kerja, koordinasi, dan dampak departemen.'}
                      </p>
                    </div>

                    <div
                      className={`pt-3 border-t flex items-center justify-between text-xs font-medium ${
                        isEvaluated
                          ? 'border-pink-400/50 text-pink-50'
                          : 'border-rose-100/80 text-[#7E5A68]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Users
                          className={`w-3.5 h-3.5 ${
                            isEvaluated ? 'text-pink-100' : 'text-rose-500'
                          }`}
                          aria-hidden="true"
                        />
                        {count} Anggota
                      </span>
                      <span
                        className={`group-hover:translate-x-0.5 transition-transform ${
                          isEvaluated ? 'text-white font-semibold' : 'text-rose-700'
                        }`}
                      >
                        {isEvaluated ? 'Sudah Dinilai · Nilai Ulang →' : 'Mulai Evaluasi →'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
