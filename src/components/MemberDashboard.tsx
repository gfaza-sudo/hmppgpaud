import { useMemo, useState } from 'react';
import {
  BarChart3,
  Building2,
  LogOut,
  MessageSquareText,
  RefreshCw,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type {
  AppSettings,
  Department,
  DepartmentEvaluation,
  Member,
  PersonalEvaluation,
} from '../types';

interface MemberDashboardProps {
  member: Member;
  settings: AppSettings;
  departments: Department[];
  deptEvaluations: DepartmentEvaluation[];
  personalEvaluations: PersonalEvaluation[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onLogout: () => void;
}

function calcDeptAvg(ev: DepartmentEvaluation): number {
  return (
    (ev.score_proker +
      ev.score_coordination +
      ev.score_communication +
      ev.score_innovation +
      ev.score_impact) /
    5
  );
}

function calcPersonalAvg(ev: PersonalEvaluation): number {
  return (
    (ev.score_responsibility +
      ev.score_activity +
      ev.score_attitude +
      ev.score_teamwork +
      ev.score_initiative) /
    5
  );
}

export function MemberDashboard({
  member,
  settings,
  departments,
  deptEvaluations,
  personalEvaluations,
  loading,
  onRefresh,
  onLogout,
}: MemberDashboardProps) {
  const [sectionView, setSectionView] = useState<'personal' | 'department'>('personal');

  const deptMap = useMemo(() => {
    const map: Record<string, Department> = {};
    departments.forEach((d) => {
      map[d.id] = d;
    });
    return map;
  }, [departments]);

  const myDepartment = deptMap[member.department_id];

  // Anonymized sorting by UUID id (zero timestamp ordering)
  const myPersonalEvals = useMemo(
    () =>
      personalEvaluations
        .filter((ev) => ev.member_id === member.id)
        .sort((a, b) => a.id.localeCompare(b.id)),
    [personalEvaluations, member.id]
  );

  const myDeptEvals = useMemo(
    () =>
      deptEvaluations
        .filter((ev) => ev.department_id === member.department_id)
        .sort((a, b) => a.id.localeCompare(b.id)),
    [deptEvaluations, member.department_id]
  );

  const personalOverallAvg = useMemo(() => {
    if (myPersonalEvals.length === 0) return 0;
    const sum = myPersonalEvals.reduce((acc, ev) => acc + calcPersonalAvg(ev), 0);
    return sum / myPersonalEvals.length;
  }, [myPersonalEvals]);

  const myDeptOverallAvg = useMemo(() => {
    if (myDeptEvals.length === 0) return 0;
    const sum = myDeptEvals.reduce((acc, ev) => acc + calcDeptAvg(ev), 0);
    return sum / myDeptEvals.length;
  }, [myDeptEvals]);

  const personalIndicatorAverages = useMemo(() => {
    return settings.personal_indicators.map((ind) => {
      if (myPersonalEvals.length === 0) return { ...ind, avg: 0 };
      const sum = myPersonalEvals.reduce(
        (acc, ev) => acc + (ev[ind.key as keyof PersonalEvaluation] as number),
        0
      );
      return { ...ind, avg: sum / myPersonalEvals.length };
    });
  }, [myPersonalEvals, settings.personal_indicators]);

  const deptIndicatorAverages = useMemo(() => {
    return settings.department_indicators.map((ind) => {
      if (myDeptEvals.length === 0) return { ...ind, avg: 0 };
      const sum = myDeptEvals.reduce(
        (acc, ev) => acc + (ev[ind.key as keyof DepartmentEvaluation] as number),
        0
      );
      return { ...ind, avg: sum / myDeptEvals.length };
    });
  }, [myDeptEvals, settings.department_indicators]);

  const allDepartmentComparison = useMemo(() => {
    return departments.map((dept) => {
      const rows = deptEvaluations.filter((ev) => ev.department_id === dept.id);
      const count = rows.length;
      if (count === 0) {
        return { dept, count: 0, overall: 0 };
      }
      const sum = rows.reduce((acc, ev) => acc + calcDeptAvg(ev), 0);
      return { dept, count, overall: sum / count };
    });
  }, [departments, deptEvaluations]);

  const personalShortLabels = settings.personal_indicators.map((i) => i.shortLabel);
  const deptShortLabels = settings.department_indicators.map((i) => i.shortLabel);

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-rose-700">
            <span>Portal Perolehan Evaluasi</span>
            <span aria-hidden="true" className="text-rose-300">·</span>
            <span>{settings.org_name}</span>
            <span aria-hidden="true" className="text-rose-300">·</span>
            <span>Periode {settings.period}</span>
          </div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#2D1A22]">
            {member.name}
          </h1>
          <div className="text-xs sm:text-sm text-[#6B4A57] flex flex-wrap items-center gap-2">
            <span className="font-medium text-[#2D1A22]">{member.position}</span>
            <span aria-hidden="true" className="text-rose-300">·</span>
            <span>{myDepartment?.name || 'Departemen'}</span>
          </div>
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
            <span>Keluar Portal</span>
          </button>
        </div>
      </div>

      {/* Anonymity Guarantee Banner */}
      <div className="bg-rose-50/70 border border-rose-200/80 rounded-2xl p-4 flex items-center gap-3 text-xs sm:text-sm text-rose-950">
        <ShieldCheck className="w-5 h-5 text-rose-600 shrink-0" aria-hidden="true" />
        <span>
          Seluruh nilai dan masukan di halaman ini sinkron langsung dengan hasil rekapitulasi dan
          ditampilkan secara <strong>anonim tanpa identitas pengirim</strong>.
        </span>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-rose-100 p-4 sm:p-5 space-y-1">
          <div className="text-xs font-medium text-[#7E5A68]">Respon Personal Saya</div>
          <div className="font-display font-bold text-2xl sm:text-3xl text-[#2D1A22] tabular-nums">
            {myPersonalEvals.length}
          </div>
          <div className="text-xs text-[#7E5A68]">Penilaian anonim masuk</div>
        </div>

        <div className="bg-white rounded-2xl border border-rose-100 p-4 sm:p-5 space-y-1">
          <div className="text-xs font-medium text-[#7E5A68]">Rata-Rata Skor Personal</div>
          <div className="font-display font-bold text-2xl sm:text-3xl text-rose-700 tabular-nums">
            {personalOverallAvg > 0 ? personalOverallAvg.toFixed(2) : '0.00'}{' '}
            <span className="text-sm font-normal text-[#8C6D79]">/ 5.00</span>
          </div>
          <div className="text-xs text-[#7E5A68]">Akumulasi 5 indikator</div>
        </div>

        <div className="bg-white rounded-2xl border border-rose-100 p-4 sm:p-5 space-y-1">
          <div className="text-xs font-medium text-[#7E5A68]">Respon Departemen Anda</div>
          <div className="font-display font-bold text-2xl sm:text-3xl text-[#2D1A22] tabular-nums">
            {myDeptEvals.length}
          </div>
          <div className="text-xs text-[#7E5A68] truncate">{myDepartment?.name || 'Departemen'}</div>
        </div>

        <div className="bg-white rounded-2xl border border-rose-100 p-4 sm:p-5 space-y-1">
          <div className="text-xs font-medium text-[#7E5A68]">Rata-Rata Skor Departemen</div>
          <div className="font-display font-bold text-2xl sm:text-3xl text-rose-700 tabular-nums">
            {myDeptOverallAvg > 0 ? myDeptOverallAvg.toFixed(2) : '0.00'}{' '}
            <span className="text-sm font-normal text-[#8C6D79]">/ 5.00</span>
          </div>
          <div className="text-xs text-[#7E5A68]">Akumulasi 5 indikator</div>
        </div>
      </div>

      {/* View Switcher */}
      <div className="flex flex-col sm:inline-flex w-full sm:w-auto max-w-full p-1 bg-rose-100/70 rounded-xl border border-rose-200/70 gap-1 sm:gap-0">
        <button
          type="button"
          onClick={() => setSectionView('personal')}
          className={`inline-flex items-center justify-start sm:justify-center gap-2 w-full sm:w-auto max-w-full px-4 py-2 min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-normal sm:whitespace-nowrap text-left ${
            sectionView === 'personal'
              ? 'bg-white text-rose-900 shadow-sm'
              : 'text-[#6B4A57] hover:text-[#2D1A22]'
          }`}
        >
          <UserCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Perolehan Personal Saya ({myPersonalEvals.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSectionView('department')}
          className={`inline-flex items-center justify-start sm:justify-center gap-2 w-full sm:w-auto max-w-full px-4 py-2 min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-normal sm:whitespace-nowrap text-left ${
            sectionView === 'department'
              ? 'bg-white text-rose-900 shadow-sm'
              : 'text-[#6B4A57] hover:text-[#2D1A22]'
          }`}
        >
          <Building2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Perolehan Departemen ({myDeptEvals.length})</span>
        </button>
      </div>

      {sectionView === 'personal' ? (
        <div className="space-y-6">
          {/* 5 Personal Indicators */}
          <section className="bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 space-y-4">
            <h2 className="font-display font-bold text-base sm:text-lg text-[#2D1A22] flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-rose-600" aria-hidden="true" />
              <span>Rata-Rata Skor Personal per Indikator</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {personalIndicatorAverages.map((ind) => (
                <div
                  key={ind.key}
                  className="bg-[#FFF9FA] border border-rose-100 rounded-xl p-3.5 space-y-1.5"
                >
                  <div className="text-xs font-medium text-[#5C3D49]">{ind.shortLabel}</div>
                  <div className="font-mono tabular-nums text-lg font-bold text-rose-700">
                    {ind.avg.toFixed(2)}{' '}
                    <span className="text-xs font-normal text-[#8C6D79]">/ 5</span>
                  </div>
                  <div className="w-full h-2 bg-rose-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-rose-500 rounded-full origin-left transition-transform duration-300"
                      style={{ transform: `scaleX(${Math.min(ind.avg / 5, 1)})` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Individual Anonymous Personal Feedback */}
          <section className="bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="font-display font-bold text-base sm:text-lg text-[#2D1A22] flex items-center gap-2">
                <MessageSquareText className="w-5 h-5 text-rose-600" aria-hidden="true" />
                <span>Rincian Skor &amp; Pesan Evaluasi Personal Anonim ({myPersonalEvals.length})</span>
              </h2>
              <p className="text-xs sm:text-sm text-[#6B4A57]">
                Menampilkan rincian nilai dan pesan masukan yang ditujukan untuk Anda tanpa
                identitas pengirim.
              </p>
            </div>

            {myPersonalEvals.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#7E5A68]">
                Belum ada evaluasi personal yang masuk untuk Anda saat ini.
              </div>
            ) : (
              <div className="divide-y divide-rose-100">
                {myPersonalEvals.map((ev, idx) => {
                  const avg = calcPersonalAvg(ev);
                  return (
                    <article key={ev.id} className="py-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-bold text-xs sm:text-sm text-[#2D1A22]">
                          Respon Anonim #{idx + 1}
                        </span>
                        <span className="text-xs sm:text-sm font-mono tabular-nums font-bold text-rose-700">
                          Rata-rata: {avg.toFixed(2)} / 5.00
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5C3D49] font-mono tabular-nums">
                        <span>{personalShortLabels[0] || 'Tanggung Jawab'}: {ev.score_responsibility}/5</span>
                        <span>{personalShortLabels[1] || 'Keaktifan'}: {ev.score_activity}/5</span>
                        <span>{personalShortLabels[2] || 'Sikap'}: {ev.score_attitude}/5</span>
                        <span>{personalShortLabels[3] || 'Teamwork'}: {ev.score_teamwork}/5</span>
                        <span>{personalShortLabels[4] || 'Inisiatif'}: {ev.score_initiative}/5</span>
                      </div>

                      <div className="bg-[#FFF9FA] border border-rose-100 rounded-xl p-3.5 text-sm text-[#2D1A22] leading-relaxed">
                        {ev.feedback && ev.feedback.trim().length > 0 ? (
                          <p>{ev.feedback}</p>
                        ) : (
                          <p className="italic text-[#8C6D79]">
                            (Tidak ada pesan tertulis pada respon ini)
                          </p>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-5 bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 space-y-4">
              <h2 className="font-display font-bold text-base sm:text-lg text-[#2D1A22] flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-rose-600" aria-hidden="true" />
                <span>Skor {myDepartment?.name || 'Departemen Anda'}</span>
              </h2>
              <div className="space-y-3.5">
                {deptIndicatorAverages.map((ind) => (
                  <div key={ind.key} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs sm:text-sm">
                      <span className="font-medium text-[#2D1A22]">{ind.shortLabel}</span>
                      <span className="font-mono tabular-nums font-semibold text-rose-700">
                        {ind.avg.toFixed(2)} / 5
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-rose-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-rose-500 to-pink-400 rounded-full origin-left transition-transform duration-300"
                        style={{ transform: `scaleX(${Math.min(ind.avg / 5, 1)})` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="lg:col-span-7 bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 space-y-4">
              <h2 className="font-display font-bold text-base sm:text-lg text-[#2D1A22]">
                Perbandingan Kinerja Antar Departemen
              </h2>
              <div className="space-y-3.5">
                {allDepartmentComparison.map((item) => {
                  const isMine = item.dept.id === member.department_id;
                  return (
                    <div key={item.dept.id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
                        <span
                          className={`truncate ${
                            isMine ? 'font-bold text-rose-800' : 'font-medium text-[#2D1A22]'
                          }`}
                        >
                          {item.dept.name}
                          {isMine ? ' (Departemen Anda)' : ''}
                        </span>
                        <span className="font-mono tabular-nums text-xs shrink-0 text-[#5C3D49]">
                          <strong className="text-rose-700">{item.overall.toFixed(2)}</strong> ·{' '}
                          {item.count} respon
                        </span>
                      </div>
                      <div className="w-full h-3 bg-rose-50 border border-rose-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full origin-left transition-transform duration-300 ${
                            isMine
                              ? 'bg-gradient-to-r from-pink-600 to-rose-500'
                              : 'bg-gradient-to-r from-rose-400 to-pink-300'
                          }`}
                          style={{ transform: `scaleX(${Math.min(item.overall / 5, 1)})` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Anonymous Department Feedback */}
          <section className="bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="font-display font-bold text-base sm:text-lg text-[#2D1A22] flex items-center gap-2">
                <MessageSquareText className="w-5 h-5 text-rose-600" aria-hidden="true" />
                <span>
                  Kritik, Saran &amp; Apresiasi untuk {myDepartment?.name || 'Departemen'} (
                  {myDeptEvals.length})
                </span>
              </h2>
              <p className="text-xs sm:text-sm text-[#6B4A57]">
                Seluruh respon departemen ditampilkan secara anonim dan sinkron dengan rekap admin.
              </p>
            </div>

            {myDeptEvals.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#7E5A68]">
                Belum ada evaluasi departemen yang masuk saat ini.
              </div>
            ) : (
              <div className="divide-y divide-rose-100">
                {myDeptEvals.map((ev, idx) => {
                  const avg = calcDeptAvg(ev);
                  return (
                    <article key={ev.id} className="py-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-bold text-xs sm:text-sm text-[#2D1A22]">
                          Respon Anonim #{idx + 1}
                        </span>
                        <span className="text-xs sm:text-sm font-mono tabular-nums font-bold text-rose-700">
                          Rata-rata: {avg.toFixed(2)} / 5.00
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5C3D49] font-mono tabular-nums">
                        <span>{deptShortLabels[0] || 'Proker'}: {ev.score_proker}/5</span>
                        <span>{deptShortLabels[1] || 'Koordinasi'}: {ev.score_coordination}/5</span>
                        <span>{deptShortLabels[2] || 'Komunikasi'}: {ev.score_communication}/5</span>
                        <span>{deptShortLabels[3] || 'Inovasi'}: {ev.score_innovation}/5</span>
                        <span>{deptShortLabels[4] || 'Dampak'}: {ev.score_impact}/5</span>
                      </div>

                      <div className="bg-[#FFF9FA] border border-rose-100 rounded-xl p-3.5 text-sm text-[#2D1A22] leading-relaxed">
                        {ev.feedback && ev.feedback.trim().length > 0 ? (
                          <p>{ev.feedback}</p>
                        ) : (
                          <p className="italic text-[#8C6D79]">
                            (Tidak ada kritik/saran tertulis pada respon ini)
                          </p>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
