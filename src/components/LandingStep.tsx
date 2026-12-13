import { useEffect, useState } from 'react';
import {
  ShieldCheck,
  ArrowRight,
  Building2,
  Users,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import type { AppSettings, Department, Member, SupabaseConnectionStatus } from '../types';
import { DEFAULT_HERO_IMAGE_URL } from '../lib/settings';
import { SupabaseStatusBanner } from './SupabaseStatusBanner';
import { WizardProgress } from './WizardProgress';

interface LandingStepProps {
  settings: AppSettings;
  departments: Department[];
  members: Member[];
  evaluatedDeptIds: string[];
  loading: boolean;
  connection: SupabaseConnectionStatus;
  onRetryConnection: () => void;
  onSelectDepartment: (dept: Department) => void;
  onOpenAdmin: () => void;
  onOpenMemberPortal: () => void;
}

export function LandingStep({
  settings,
  departments,
  members,
  evaluatedDeptIds,
  loading,
  connection,
  onRetryConnection,
  onSelectDepartment,
  onOpenAdmin,
  onOpenMemberPortal,
}: LandingStepProps) {
  const [imgError, setImgError] = useState(false);

  const heroImageSrc = settings.hero_image_url || DEFAULT_HERO_IMAGE_URL;

  useEffect(() => {
    setImgError(false);
  }, [heroImageSrc]);

  const memberCountByDept = members.reduce<Record<string, number>>((acc, m) => {
    acc[m.department_id] = (acc[m.department_id] || 0) + 1;
    return acc;
  }, {});

  const evaluatedDeptCount = departments.filter((d) =>
    evaluatedDeptIds.includes(d.id)
  ).length;

  return (
    <div className="space-y-8">
      <SupabaseStatusBanner connection={connection} onRetry={onRetryConnection} />

      {/* Hero Section */}
      <section className="bg-white rounded-2xl border border-rose-100 shadow-[0_10px_36px_-12px_rgba(225,29,72,0.12)] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-center space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-medium text-rose-700">
              <span>{settings.org_name}</span>
              <span aria-hidden="true" className="text-rose-300">·</span>
              <span>Periode {settings.period}</span>
            </div>

            <h1 className="font-display font-extrabold text-2xl sm:text-3xl lg:text-[2.35rem] leading-[1.18] tracking-tight text-[#2D1A22] text-balance">
              Evaluasi Kinerja Organisasi & Personal Pengurus
            </h1>

            <p className="text-[#5C3D49] text-base leading-relaxed max-w-2xl">
              Suara dan masukan Anda membantu {settings.org_name} tumbuh lebih hangat, kreatif, dan
              berdampak. Pilih departemen yang ingin Anda evaluasi untuk memulai penilaian secara
              bertahap.
            </p>

            {/* Privacy Guarantee Callout */}
            <div className="bg-rose-50/80 border border-rose-200/80 rounded-2xl p-4 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-rose-950">
                  Jaminan Privasi & Kerahasiaan
                </p>
                <p className="text-xs sm:text-sm text-rose-900 leading-relaxed">
                  Evaluasi ini 100% Anonim. Identitas Anda tidak direkam sama sekali, bahkan oleh
                  Admin.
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

          <div className="lg:col-span-5 bg-rose-50/70 relative min-h-[240px] lg:min-h-full flex items-center justify-center p-5 sm:p-6">
            {!imgError ? (
              <img
                src={heroImageSrc}
                alt={`Ilustrasi kolaborasi ${settings.org_name}`}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full max-h-[340px] lg:max-h-full object-cover rounded-2xl shadow-sm"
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

      {/* Department Selection with Tahap 1 Progress Bar Directly Above */}
      <section className="space-y-5">
        <WizardProgress currentStep="landing" className="mb-0" />

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display font-bold text-xl sm:text-2xl text-[#2D1A22]">
              Pilih Departemen yang Akan Dievaluasi
            </h2>
            <p className="text-sm text-[#6B4A57] mt-1">
              Klik salah satu departemen di bawah ini untuk mengisi penilaian kinerja departemen dan
              anggotanya.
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
                Dashboard Admin untuk menambahkan data atau memuat data contoh PG-PAUD.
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
                        className={`w-3.5 h-3.5 ${isEvaluated ? 'text-pink-100' : 'text-rose-500'}`}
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
    </div>
  );
}
