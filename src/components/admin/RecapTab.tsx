import { useMemo, useState } from 'react';
import {
  Download,
  Search,
  BarChart3,
  MessageSquareText,
  Building2,
  UserCheck,
  ShieldCheck,
} from 'lucide-react';
import type {
  Department,
  DepartmentEvaluation,
  IndicatorMeta,
  Member,
  PersonalEvaluation,
} from '../../types';
import { downloadCsvFile } from '../../lib/csv';

interface RecapTabProps {
  departments: Department[];
  members: Member[];
  deptEvaluations: DepartmentEvaluation[];
  personalEvaluations: PersonalEvaluation[];
  departmentIndicators: IndicatorMeta[];
  personalIndicators: IndicatorMeta[];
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

export function RecapTab({
  departments,
  members,
  deptEvaluations,
  personalEvaluations,
  departmentIndicators,
  personalIndicators,
}: RecapTabProps) {
  const [sectionView, setSectionView] = useState<'department' | 'personal'>('department');

  // Department filters
  const [deptFilterId, setDeptFilterId] = useState<string>('all');
  const [deptResponderFilter, setDeptResponderFilter] = useState<string>('all');
  const [deptKeyword, setDeptKeyword] = useState<string>('');

  // Personal filters
  const [personalDeptFilter, setPersonalDeptFilter] = useState<string>('all');
  const [personalMemberFilter, setPersonalMemberFilter] = useState<string>('all');
  const [personalResponderFilter, setPersonalResponderFilter] = useState<string>('all');
  const [personalKeyword, setPersonalKeyword] = useState<string>('');

  const deptMap = useMemo(() => {
    const map: Record<string, Department> = {};
    departments.forEach((d) => {
      map[d.id] = d;
    });
    return map;
  }, [departments]);

  const memberMap = useMemo(() => {
    const map: Record<string, Member> = {};
    members.forEach((m) => {
      map[m.id] = m;
    });
    return map;
  }, [members]);

  // Sort submissions by UUID id rather than created_at so submission order cannot correlate responder identities
  const anonymizedDeptEvals = useMemo(
    () => [...deptEvaluations].sort((a, b) => a.id.localeCompare(b.id)),
    [deptEvaluations]
  );

  const anonymizedPersonalEvals = useMemo(
    () => [...personalEvaluations].sort((a, b) => a.id.localeCompare(b.id)),
    [personalEvaluations]
  );

  // Overall Stats
  const overallDeptAvg = useMemo(() => {
    if (deptEvaluations.length === 0) return 0;
    const sum = deptEvaluations.reduce((acc, ev) => acc + calcDeptAvg(ev), 0);
    return sum / deptEvaluations.length;
  }, [deptEvaluations]);

  const overallPersonalAvg = useMemo(() => {
    if (personalEvaluations.length === 0) return 0;
    const sum = personalEvaluations.reduce((acc, ev) => acc + calcPersonalAvg(ev), 0);
    return sum / personalEvaluations.length;
  }, [personalEvaluations]);

  // Per-indicator overall averages (Department)
  const deptIndicatorAverages = useMemo(() => {
    return departmentIndicators.map((ind) => {
      if (deptEvaluations.length === 0) return { ...ind, avg: 0 };
      const sum = deptEvaluations.reduce(
        (acc, ev) => acc + (ev[ind.key as keyof DepartmentEvaluation] as number),
        0
      );
      return { ...ind, avg: sum / deptEvaluations.length };
    });
  }, [deptEvaluations, departmentIndicators]);

  // Per-department summary & comparison
  const departmentSummaries = useMemo(() => {
    return departments.map((dept) => {
      const rows = anonymizedDeptEvals.filter((ev) => ev.department_id === dept.id);
      const count = rows.length;
      const feedbackList = rows
        .map((ev) => (ev.feedback || '').trim())
        .filter((fb) => fb.length > 0);
      if (count === 0) {
        return {
          dept,
          count: 0,
          proker: 0,
          coordination: 0,
          communication: 0,
          innovation: 0,
          impact: 0,
          overall: 0,
          feedbackList: [] as string[],
        };
      }
      const sum = rows.reduce(
        (acc, ev) => ({
          proker: acc.proker + ev.score_proker,
          coordination: acc.coordination + ev.score_coordination,
          communication: acc.communication + ev.score_communication,
          innovation: acc.innovation + ev.score_innovation,
          impact: acc.impact + ev.score_impact,
        }),
        { proker: 0, coordination: 0, communication: 0, innovation: 0, impact: 0 }
      );
      const proker = sum.proker / count;
      const coordination = sum.coordination / count;
      const communication = sum.communication / count;
      const innovation = sum.innovation / count;
      const impact = sum.impact / count;
      const overall = (proker + coordination + communication + innovation + impact) / 5;

      return {
        dept,
        count,
        proker,
        coordination,
        communication,
        innovation,
        impact,
        overall,
        feedbackList,
      };
    });
  }, [departments, anonymizedDeptEvals]);

  // Per-indicator overall averages (Personal)
  const personalIndicatorAverages = useMemo(() => {
    return personalIndicators.map((ind) => {
      if (personalEvaluations.length === 0) return { ...ind, avg: 0 };
      const sum = personalEvaluations.reduce(
        (acc, ev) => acc + (ev[ind.key as keyof PersonalEvaluation] as number),
        0
      );
      return { ...ind, avg: sum / personalEvaluations.length };
    });
  }, [personalEvaluations, personalIndicators]);

  // Per-member averages
  const memberSummaries = useMemo(() => {
    return members
      .filter((m) => personalDeptFilter === 'all' || m.department_id === personalDeptFilter)
      .map((member) => {
        const rows = anonymizedPersonalEvals.filter((ev) => ev.member_id === member.id);
        const count = rows.length;
        const feedbackList = rows
          .map((ev) => (ev.feedback || '').trim())
          .filter((fb) => fb.length > 0);
        if (count === 0) {
          return {
            member,
            deptName: deptMap[member.department_id]?.name || '—',
            count: 0,
            responsibility: 0,
            activity: 0,
            attitude: 0,
            teamwork: 0,
            initiative: 0,
            overall: 0,
            feedbackList: [] as string[],
          };
        }
        const sum = rows.reduce(
          (acc, ev) => ({
            responsibility: acc.responsibility + ev.score_responsibility,
            activity: acc.activity + ev.score_activity,
            attitude: acc.attitude + ev.score_attitude,
            teamwork: acc.teamwork + ev.score_teamwork,
            initiative: acc.initiative + ev.score_initiative,
          }),
          { responsibility: 0, activity: 0, attitude: 0, teamwork: 0, initiative: 0 }
        );
        const responsibility = sum.responsibility / count;
        const activity = sum.activity / count;
        const attitude = sum.attitude / count;
        const teamwork = sum.teamwork / count;
        const initiative = sum.initiative / count;
        const overall = (responsibility + activity + attitude + teamwork + initiative) / 5;
        return {
          member,
          deptName: deptMap[member.department_id]?.name || '—',
          count,
          responsibility,
          activity,
          attitude,
          teamwork,
          initiative,
          overall,
          feedbackList,
        };
      });
  }, [members, anonymizedPersonalEvals, personalDeptFilter, deptMap]);

  // Filtered individual Department Submissions
  const filteredDeptSubmissions = useMemo(() => {
    const q = deptKeyword.trim().toLowerCase();
    return anonymizedDeptEvals.filter((ev) => {
      if (deptFilterId !== 'all' && ev.department_id !== deptFilterId) return false;
      if (deptResponderFilter === 'unknown' && ev.responder_member_id) return false;
      if (
        deptResponderFilter !== 'all' &&
        deptResponderFilter !== 'unknown' &&
        ev.responder_member_id !== deptResponderFilter
      ) {
        return false;
      }
      if (q) {
        const fb = (ev.feedback || '').toLowerCase();
        const deptName = (deptMap[ev.department_id]?.name || '').toLowerCase();
        const senderName = (
          (ev.responder_member_id ? memberMap[ev.responder_member_id]?.name : '') || ''
        ).toLowerCase();
        if (!fb.includes(q) && !deptName.includes(q) && !senderName.includes(q)) return false;
      }
      return true;
    });
  }, [anonymizedDeptEvals, deptFilterId, deptResponderFilter, deptKeyword, deptMap, memberMap]);

  // Filtered individual Personal Submissions
  const filteredPersonalSubmissions = useMemo(() => {
    const q = personalKeyword.trim().toLowerCase();
    return anonymizedPersonalEvals.filter((ev) => {
      if (personalDeptFilter !== 'all' && ev.department_id !== personalDeptFilter) return false;
      if (personalMemberFilter !== 'all' && ev.member_id !== personalMemberFilter) return false;
      if (personalResponderFilter === 'unknown' && ev.responder_member_id) return false;
      if (
        personalResponderFilter !== 'all' &&
        personalResponderFilter !== 'unknown' &&
        ev.responder_member_id !== personalResponderFilter
      ) {
        return false;
      }
      if (q) {
        const fb = (ev.feedback || '').toLowerCase();
        const mName = (memberMap[ev.member_id]?.name || '').toLowerCase();
        const senderName = (
          (ev.responder_member_id ? memberMap[ev.responder_member_id]?.name : '') || ''
        ).toLowerCase();
        if (!fb.includes(q) && !mName.includes(q) && !senderName.includes(q)) return false;
      }
      return true;
    });
  }, [
    anonymizedPersonalEvals,
    personalDeptFilter,
    personalMemberFilter,
    personalResponderFilter,
    personalKeyword,
    memberMap,
  ]);

  // CSV Exports
  const deptShortLabels = departmentIndicators.map((i) => i.shortLabel);
  const personalShortLabels = personalIndicators.map((i) => i.shortLabel);

  const handleExportDeptRecapCsv = () => {
    downloadCsvFile(
      'rekap_rata_rata_departemen_hmp_pgpaud.csv',
      [
        'Departemen',
        'Jumlah Respon',
        deptShortLabels[0] || 'Pelaksanaan Proker',
        deptShortLabels[1] || 'Koordinasi Tim',
        deptShortLabels[2] || 'Komunikasi Publik',
        deptShortLabels[3] || 'Inovasi & Kreativitas',
        deptShortLabels[4] || 'Dampak & Manfaat',
        'Rata-Rata Keseluruhan',
        'Kritik, Saran & Apresiasi',
      ],
      departmentSummaries.map((s) => [
        s.dept.name,
        s.count,
        s.proker.toFixed(2),
        s.coordination.toFixed(2),
        s.communication.toFixed(2),
        s.innovation.toFixed(2),
        s.impact.toFixed(2),
        s.overall.toFixed(2),
        s.feedbackList.length > 0
          ? s.feedbackList.map((fb, idx) => `${idx + 1}. ${fb}`).join('\n')
          : '-',
      ])
    );
  };

  const handleExportDeptDetailCsv = () => {
    downloadCsvFile(
      'detail_respon_departemen_admin_hmp_pgpaud.csv',
      [
        'No. Respon',
        'Nama Pengisi (Responder)',
        'Departemen Pengisi',
        'Departemen Tujuan',
        deptShortLabels[0] || 'Pelaksanaan Proker',
        deptShortLabels[1] || 'Koordinasi Tim',
        deptShortLabels[2] || 'Komunikasi Publik',
        deptShortLabels[3] || 'Inovasi & Kreativitas',
        deptShortLabels[4] || 'Dampak & Manfaat',
        'Rata-Rata Respon',
        'Kritik Saran Apresiasi',
      ],
      filteredDeptSubmissions.map((ev, index) => {
        const sender = ev.responder_member_id ? memberMap[ev.responder_member_id] : undefined;
        const senderDept = sender ? deptMap[sender.department_id]?.name || '-' : '-';
        return [
          `Respon #${index + 1}`,
          sender?.name || 'Tidak Tercatat',
          senderDept,
          deptMap[ev.department_id]?.name || ev.department_id,
          ev.score_proker,
          ev.score_coordination,
          ev.score_communication,
          ev.score_innovation,
          ev.score_impact,
          calcDeptAvg(ev).toFixed(2),
          ev.feedback || '',
        ];
      })
    );
  };

  const handleExportPersonalRecapCsv = () => {
    downloadCsvFile(
      'rekap_rata_rata_personal_hmp_pgpaud.csv',
      [
        'Nama Anggota',
        'Departemen',
        'Jabatan',
        'Jumlah Respon',
        personalShortLabels[0] || 'Tanggung Jawab',
        personalShortLabels[1] || 'Keaktifan',
        personalShortLabels[2] || 'Sikap & Etika',
        personalShortLabels[3] || 'Teamwork',
        personalShortLabels[4] || 'Inisiatif & Solusi',
        'Rata-Rata Keseluruhan',
        'Pesan / Kritik & Saran Personal',
      ],
      memberSummaries.map((s) => [
        s.member.name,
        s.deptName,
        s.member.position,
        s.count,
        s.responsibility.toFixed(2),
        s.activity.toFixed(2),
        s.attitude.toFixed(2),
        s.teamwork.toFixed(2),
        s.initiative.toFixed(2),
        s.overall.toFixed(2),
        s.feedbackList.length > 0
          ? s.feedbackList.map((fb, idx) => `${idx + 1}. ${fb}`).join('\n')
          : '-',
      ])
    );
  };

  const handleExportPersonalDetailCsv = () => {
    downloadCsvFile(
      'detail_respon_personal_admin_hmp_pgpaud.csv',
      [
        'No. Respon',
        'Nama Pengisi (Responder)',
        'Departemen Pengisi',
        'Nama Anggota Dinilai',
        'Departemen',
        'Jabatan',
        personalShortLabels[0] || 'Tanggung Jawab',
        personalShortLabels[1] || 'Keaktifan',
        personalShortLabels[2] || 'Sikap & Etika',
        personalShortLabels[3] || 'Teamwork',
        personalShortLabels[4] || 'Inisiatif & Solusi',
        'Rata-Rata Respon',
        'Pesan Evaluasi Personal',
      ],
      filteredPersonalSubmissions.map((ev, index) => {
        const mem = memberMap[ev.member_id];
        const sender = ev.responder_member_id ? memberMap[ev.responder_member_id] : undefined;
        const senderDept = sender ? deptMap[sender.department_id]?.name || '-' : '-';
        return [
          `Respon #${index + 1}`,
          sender?.name || 'Tidak Tercatat',
          senderDept,
          mem?.name || ev.member_id,
          deptMap[ev.department_id]?.name || ev.department_id,
          mem?.position || '',
          ev.score_responsibility,
          ev.score_activity,
          ev.score_attitude,
          ev.score_teamwork,
          ev.score_initiative,
          calcPersonalAvg(ev).toFixed(2),
          ev.feedback || '',
        ];
      })
    );
  };

  const membersForDropdown = useMemo(() => {
    if (personalDeptFilter === 'all') return members;
    return members.filter((m) => m.department_id === personalDeptFilter);
  }, [members, personalDeptFilter]);

  return (
    <div className="space-y-6">
      {/* Admin Attribution Notice */}
      <div className="bg-rose-50/70 border border-rose-200/80 rounded-2xl p-4 flex items-center gap-3 text-xs sm:text-sm text-rose-950">
        <ShieldCheck className="w-5 h-5 text-rose-600 shrink-0" aria-hidden="true" />
        <span>
          <strong>Tampilan Khusus Admin:</strong> Rekapitulasi ini menampilkan skor keseluruhan
          beserta identitas pengisi pada rincian respon satuan. Di <strong>Portal Perolehan Evaluasi</strong>{' '}
          yang dibuka anggota himpunan, seluruh jawaban tetap ditampilkan secara anonim tanpa identitas pengirim.
        </span>
      </div>

      {/* Top KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-rose-100 p-4 sm:p-5 space-y-1">
          <div className="text-xs font-medium text-[#7E5A68]">Total Respon Departemen</div>
          <div className="font-display font-bold text-2xl sm:text-3xl text-[#2D1A22] tabular-nums">
            {deptEvaluations.length}
          </div>
          <div className="text-xs text-[#7E5A68]">Masukan organisasi masuk</div>
        </div>

        <div className="bg-white rounded-2xl border border-rose-100 p-4 sm:p-5 space-y-1">
          <div className="text-xs font-medium text-[#7E5A68]">Rata-Rata Skor Departemen</div>
          <div className="font-display font-bold text-2xl sm:text-3xl text-rose-700 tabular-nums">
            {overallDeptAvg > 0 ? overallDeptAvg.toFixed(2) : '0.00'}{' '}
            <span className="text-sm font-normal text-[#8C6D79]">/ 5.00</span>
          </div>
          <div className="text-xs text-[#7E5A68]">Akumulasi 5 indikator</div>
        </div>

        <div className="bg-white rounded-2xl border border-rose-100 p-4 sm:p-5 space-y-1">
          <div className="text-xs font-medium text-[#7E5A68]">Total Respon Personal</div>
          <div className="font-display font-bold text-2xl sm:text-3xl text-[#2D1A22] tabular-nums">
            {personalEvaluations.length}
          </div>
          <div className="text-xs text-[#7E5A68]">Penilaian anggota masuk</div>
        </div>

        <div className="bg-white rounded-2xl border border-rose-100 p-4 sm:p-5 space-y-1">
          <div className="text-xs font-medium text-[#7E5A68]">Rata-Rata Skor Personal</div>
          <div className="font-display font-bold text-2xl sm:text-3xl text-rose-700 tabular-nums">
            {overallPersonalAvg > 0 ? overallPersonalAvg.toFixed(2) : '0.00'}{' '}
            <span className="text-sm font-normal text-[#8C6D79]">/ 5.00</span>
          </div>
          <div className="text-xs text-[#7E5A68]">Akumulasi 5 indikator</div>
        </div>
      </div>

      {/* Sub-view switcher: Departemen vs Personal */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-col sm:inline-flex w-full sm:w-auto max-w-full p-1 bg-rose-100/70 rounded-xl border border-rose-200/70 gap-1 sm:gap-0 self-start">
          <button
            type="button"
            onClick={() => setSectionView('department')}
            className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-normal sm:whitespace-nowrap ${
              sectionView === 'department'
                ? 'bg-white text-rose-900 shadow-sm'
                : 'text-[#6B4A57] hover:text-[#2D1A22]'
            }`}
          >
            <Building2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Evaluasi Departemen ({deptEvaluations.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSectionView('personal')}
            className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-normal sm:whitespace-nowrap ${
              sectionView === 'personal'
                ? 'bg-white text-rose-900 shadow-sm'
                : 'text-[#6B4A57] hover:text-[#2D1A22]'
            }`}
          >
            <UserCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Evaluasi Personal ({personalEvaluations.length})</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto min-w-0">
          {sectionView === 'department' ? (
            <>
              <button
                type="button"
                onClick={handleExportDeptRecapCsv}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold text-rose-800 bg-white hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer max-w-full whitespace-normal sm:whitespace-nowrap text-center"
              >
                <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Export Rekap Departemen CSV</span>
              </button>
              <button
                type="button"
                onClick={handleExportDeptDetailCsv}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors cursor-pointer max-w-full whitespace-normal sm:whitespace-nowrap text-center"
              >
                <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Export Detail Respon CSV</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handleExportPersonalRecapCsv}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold text-rose-800 bg-white hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer max-w-full whitespace-normal sm:whitespace-nowrap text-center"
              >
                <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Export Rekap Personal CSV</span>
              </button>
              <button
                type="button"
                onClick={handleExportPersonalDetailCsv}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors cursor-pointer max-w-full whitespace-normal sm:whitespace-nowrap text-center"
              >
                <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Export Detail Respon CSV</span>
              </button>
            </>
          )}
        </div>
      </div>

      {sectionView === 'department' ? (
        <div className="space-y-6">
          {/* Indicator Averages & Department Comparison Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-5 bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 space-y-4">
              <h3 className="font-display font-bold text-base sm:text-lg text-[#2D1A22] flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-rose-600" aria-hidden="true" />
                <span>Rata-Rata Skor per Indikator</span>
              </h3>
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
              <h3 className="font-display font-bold text-base sm:text-lg text-[#2D1A22]">
                Perbandingan Kinerja Antar Departemen
              </h3>
              {departmentSummaries.length === 0 ? (
                <p className="text-sm text-[#7E5A68] py-6 text-center">
                  Belum ada data departemen.
                </p>
              ) : (
                <div className="space-y-3.5">
                  {departmentSummaries.map((item) => (
                    <div key={item.dept.id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
                        <span className="font-medium text-[#2D1A22] truncate">{item.dept.name}</span>
                        <span className="font-mono tabular-nums text-xs shrink-0 text-[#5C3D49]">
                          <strong className="text-rose-700">{item.overall.toFixed(2)}</strong> ·{' '}
                          {item.count} respon
                        </span>
                      </div>
                      <div className="w-full h-3 bg-rose-50 border border-rose-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-rose-600 via-rose-500 to-pink-400 rounded-full origin-left transition-transform duration-300"
                          style={{ transform: `scaleX(${Math.min(item.overall / 5, 1)})` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Department Summary Table */}
          <section className="bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 space-y-4">
            <h3 className="font-display font-bold text-base sm:text-lg text-[#2D1A22]">
              Tabel Rekapitulasi Rata-Rata Departemen
            </h3>
            <div className="overflow-x-auto border border-rose-100 rounded-xl">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-rose-50 text-[#2D1A22] font-semibold">
                  <tr>
                    <th className="px-4 py-2.5">Departemen</th>
                    <th className="px-3 py-2.5 text-right">Respon</th>
                    <th className="px-3 py-2.5 text-right">{deptShortLabels[0] || 'Proker'}</th>
                    <th className="px-3 py-2.5 text-right">{deptShortLabels[1] || 'Koordinasi'}</th>
                    <th className="px-3 py-2.5 text-right">{deptShortLabels[2] || 'Komunikasi'}</th>
                    <th className="px-3 py-2.5 text-right">{deptShortLabels[3] || 'Inovasi'}</th>
                    <th className="px-3 py-2.5 text-right">{deptShortLabels[4] || 'Dampak'}</th>
                    <th className="px-4 py-2.5 text-right">Rata-Rata</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rose-100">
                  {departmentSummaries.map((s) => (
                    <tr key={s.dept.id} className="hover:bg-rose-50/30">
                      <td className="px-4 py-2.5 font-medium text-[#2D1A22]">{s.dept.name}</td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">{s.count}</td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                        {s.count ? s.proker.toFixed(2) : '—'}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                        {s.count ? s.coordination.toFixed(2) : '—'}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                        {s.count ? s.communication.toFixed(2) : '—'}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                        {s.count ? s.innovation.toFixed(2) : '—'}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                        {s.count ? s.impact.toFixed(2) : '—'}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums font-bold text-rose-700">
                        {s.count ? s.overall.toFixed(2) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Individual Anonymous Submissions (Department) */}
          <section className="bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 space-y-5 overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="min-w-0">
                <h3 className="font-display font-bold text-base sm:text-lg text-[#2D1A22] flex items-center gap-2">
                  <MessageSquareText className="w-5 h-5 text-rose-600 shrink-0" aria-hidden="true" />
                  <span>
                    Isi Respon Satuan Departemen ({filteredDeptSubmissions.length})
                  </span>
                </h3>
                <p className="text-xs sm:text-sm text-[#6B4A57]">
                  Menampilkan skor per pengisian, identitas pengisi (khusus Admin), serta kritik,
                  saran, dan apresiasi.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 w-full md:w-auto min-w-0">
                <select
                  value={deptFilterId}
                  onChange={(e) => setDeptFilterId(e.target.value)}
                  aria-label="Filter respon berdasarkan departemen tujuan"
                  className="w-full sm:w-auto sm:max-w-[210px] max-w-full min-w-0 min-h-[40px] rounded-xl border border-rose-200 bg-[#FFF9FA] px-3 py-2 text-xs sm:text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                >
                  <option value="all">Semua Departemen Tujuan</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>

                <select
                  value={deptResponderFilter}
                  onChange={(e) => setDeptResponderFilter(e.target.value)}
                  aria-label="Filter respon berdasarkan pengisi"
                  className="w-full sm:w-auto sm:max-w-[200px] max-w-full min-w-0 min-h-[40px] rounded-xl border border-rose-200 bg-[#FFF9FA] px-3 py-2 text-xs sm:text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                >
                  <option value="all">Semua Pengisi</option>
                  <option value="unknown">Pengisi Tidak Tercatat</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      Pengisi: {m.name}
                    </option>
                  ))}
                </select>

                <div className="relative w-full sm:w-56 min-w-0">
                  <Search
                    className="w-4 h-4 text-[#8C6D79] absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={deptKeyword}
                    onChange={(e) => setDeptKeyword(e.target.value)}
                    placeholder="Cari saran atau nama pengisi..."
                    className="w-full max-w-full min-w-0 min-h-[40px] rounded-xl border border-rose-200 bg-[#FFF9FA] pl-9 pr-3 py-2 text-xs sm:text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              </div>
            </div>

            {filteredDeptSubmissions.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#7E5A68]">
                Belum ada respon evaluasi departemen yang cocok dengan filter saat ini.
              </div>
            ) : (
              <div className="divide-y divide-rose-100">
                {filteredDeptSubmissions.map((ev, idx) => {
                  const avg = calcDeptAvg(ev);
                  const sender = ev.responder_member_id
                    ? memberMap[ev.responder_member_id]
                    : undefined;
                  const senderDept = sender ? deptMap[sender.department_id]?.name : undefined;
                  return (
                    <article key={ev.id} className="py-4 sm:py-5 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                          <span className="font-display font-bold text-[#2D1A22]">
                            Respon #{idx + 1}
                          </span>
                          <span aria-hidden="true" className="text-rose-300">·</span>
                          <span className="font-semibold text-rose-700">
                            Tujuan: {deptMap[ev.department_id]?.name || 'Departemen'}
                          </span>
                          <span aria-hidden="true" className="text-rose-300">·</span>
                          <span className="text-[#5C3D49]">
                            Pengisi:{' '}
                            <strong className="text-[#2D1A22]">
                              {sender ? sender.name : 'Tidak tercatat'}
                            </strong>
                            {senderDept ? ` (${senderDept})` : ''}
                          </span>
                        </div>
                        <div className="text-xs sm:text-sm font-mono tabular-nums font-bold text-rose-700">
                          Rata-rata: {avg.toFixed(2)} / 5.00
                        </div>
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
      ) : (
        <div className="space-y-6">
          {/* Personal Indicator Averages */}
          <section className="bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 space-y-4">
            <h3 className="font-display font-bold text-base sm:text-lg text-[#2D1A22] flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-rose-600" aria-hidden="true" />
              <span>Rata-Rata Skor Indikator Personal (Keseluruhan)</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {personalIndicatorAverages.map((ind) => (
                <div key={ind.key} className="bg-[#FFF9FA] border border-rose-100 rounded-xl p-3.5 space-y-1.5">
                  <div className="text-xs font-medium text-[#5C3D49]">{ind.shortLabel}</div>
                  <div className="font-mono tabular-nums text-lg font-bold text-rose-700">
                    {ind.avg.toFixed(2)} <span className="text-xs font-normal text-[#8C6D79]">/ 5</span>
                  </div>
                  <div className="w-full h-2 bg-rose-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-rose-500 rounded-full origin-left"
                      style={{ transform: `scaleX(${Math.min(ind.avg / 5, 1)})` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Per-Member Summary Table */}
          <section className="bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 space-y-4 overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="font-display font-bold text-base sm:text-lg text-[#2D1A22]">
                Rekapitulasi Rata-Rata Skor per Anggota
              </h3>
              <select
                value={personalDeptFilter}
                onChange={(e) => {
                  setPersonalDeptFilter(e.target.value);
                  setPersonalMemberFilter('all');
                }}
                aria-label="Filter departemen untuk rekap personal"
                className="w-full sm:w-auto sm:max-w-[220px] max-w-full min-w-0 min-h-[38px] rounded-xl border border-rose-200 bg-[#FFF9FA] px-3 py-1.5 text-xs sm:text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
              >
                <option value="all">Semua Departemen</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto border border-rose-100 rounded-xl">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-rose-50 text-[#2D1A22] font-semibold">
                  <tr>
                    <th className="px-4 py-2.5">Nama Anggota</th>
                    <th className="px-3 py-2.5">Departemen & Jabatan</th>
                    <th className="px-3 py-2.5 text-right">Respon</th>
                    <th className="px-3 py-2.5 text-right">{personalShortLabels[0] || 'Tanggung Jawab'}</th>
                    <th className="px-3 py-2.5 text-right">{personalShortLabels[1] || 'Keaktifan'}</th>
                    <th className="px-3 py-2.5 text-right">{personalShortLabels[2] || 'Sikap'}</th>
                    <th className="px-3 py-2.5 text-right">{personalShortLabels[3] || 'Teamwork'}</th>
                    <th className="px-3 py-2.5 text-right">{personalShortLabels[4] || 'Inisiatif'}</th>
                    <th className="px-4 py-2.5 text-right">Rata-Rata</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rose-100">
                  {memberSummaries.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-8 text-center text-[#7E5A68]">
                        Belum ada data anggota.
                      </td>
                    </tr>
                  ) : (
                    memberSummaries.map((s) => (
                      <tr key={s.member.id} className="hover:bg-rose-50/30">
                        <td className="px-4 py-2.5 font-medium text-[#2D1A22]">{s.member.name}</td>
                        <td className="px-3 py-2.5 text-[#5C3D49]">
                          {s.deptName} · <span className="text-[#7E5A68]">{s.member.position}</span>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">{s.count}</td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                          {s.count ? s.responsibility.toFixed(2) : '—'}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                          {s.count ? s.activity.toFixed(2) : '—'}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                          {s.count ? s.attitude.toFixed(2) : '—'}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                          {s.count ? s.teamwork.toFixed(2) : '—'}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                          {s.count ? s.initiative.toFixed(2) : '—'}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums font-bold text-rose-700">
                          {s.count ? s.overall.toFixed(2) : '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Individual Anonymous Submissions (Personal) */}
          <section className="bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 space-y-5 overflow-hidden">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="min-w-0">
                <h3 className="font-display font-bold text-base sm:text-lg text-[#2D1A22] flex items-center gap-2">
                  <MessageSquareText className="w-5 h-5 text-rose-600 shrink-0" aria-hidden="true" />
                  <span>
                    Isi Respon Satuan Personal ({filteredPersonalSubmissions.length})
                  </span>
                </h3>
                <p className="text-xs sm:text-sm text-[#6B4A57]">
                  Menampilkan penilaian satuan per anggota, identitas pengisi (khusus Admin), serta
                  pesan evaluasi personal.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 w-full lg:w-auto min-w-0">
                <select
                  value={personalDeptFilter}
                  onChange={(e) => {
                    setPersonalDeptFilter(e.target.value);
                    setPersonalMemberFilter('all');
                  }}
                  aria-label="Filter respon personal berdasarkan departemen"
                  className="w-full sm:w-auto sm:max-w-[200px] max-w-full min-w-0 min-h-[40px] rounded-xl border border-rose-200 bg-[#FFF9FA] px-3 py-2 text-xs sm:text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                >
                  <option value="all">Semua Departemen Dinilai</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>

                <select
                  value={personalMemberFilter}
                  onChange={(e) => setPersonalMemberFilter(e.target.value)}
                  aria-label="Filter respon personal berdasarkan nama anggota"
                  className="w-full sm:w-auto sm:max-w-[200px] max-w-full min-w-0 min-h-[40px] rounded-xl border border-rose-200 bg-[#FFF9FA] px-3 py-2 text-xs sm:text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                >
                  <option value="all">Semua Anggota Dinilai</option>
                  {membersForDropdown.map((m) => (
                    <option key={m.id} value={m.id}>
                      Dinilai: {m.name}
                    </option>
                  ))}
                </select>

                <select
                  value={personalResponderFilter}
                  onChange={(e) => setPersonalResponderFilter(e.target.value)}
                  aria-label="Filter respon personal berdasarkan pengisi"
                  className="w-full sm:w-auto sm:max-w-[200px] max-w-full min-w-0 min-h-[40px] rounded-xl border border-rose-200 bg-[#FFF9FA] px-3 py-2 text-xs sm:text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                >
                  <option value="all">Semua Pengisi</option>
                  <option value="unknown">Pengisi Tidak Tercatat</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      Pengisi: {m.name}
                    </option>
                  ))}
                </select>

                <div className="relative w-full sm:w-52 min-w-0">
                  <Search
                    className="w-4 h-4 text-[#8C6D79] absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={personalKeyword}
                    onChange={(e) => setPersonalKeyword(e.target.value)}
                    placeholder="Cari pesan atau nama..."
                    className="w-full max-w-full min-w-0 min-h-[40px] rounded-xl border border-rose-200 bg-[#FFF9FA] pl-9 pr-3 py-2 text-xs sm:text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              </div>
            </div>

            {filteredPersonalSubmissions.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#7E5A68]">
                Belum ada respon evaluasi personal yang cocok dengan filter saat ini.
              </div>
            ) : (
              <div className="divide-y divide-rose-100">
                {filteredPersonalSubmissions.map((ev, idx) => {
                  const mem = memberMap[ev.member_id];
                  const avg = calcPersonalAvg(ev);
                  const sender = ev.responder_member_id
                    ? memberMap[ev.responder_member_id]
                    : undefined;
                  const senderDept = sender ? deptMap[sender.department_id]?.name : undefined;
                  return (
                    <article key={ev.id} className="py-4 sm:py-5 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                          <span className="font-display font-bold text-[#2D1A22]">
                            Respon #{idx + 1}
                          </span>
                          <span aria-hidden="true" className="text-rose-300">·</span>
                          <span className="font-semibold text-rose-700">
                            Untuk: {mem?.name || 'Anggota'}
                          </span>
                          <span aria-hidden="true" className="text-rose-300">·</span>
                          <span className="text-[#6B4A57]">
                            {deptMap[ev.department_id]?.name || 'Departemen'}
                            {mem?.position ? ` (${mem.position})` : ''}
                          </span>
                          <span aria-hidden="true" className="text-rose-300">·</span>
                          <span className="text-[#5C3D49]">
                            Pengisi:{' '}
                            <strong className="text-[#2D1A22]">
                              {sender ? sender.name : 'Tidak tercatat'}
                            </strong>
                            {senderDept ? ` (${senderDept})` : ''}
                          </span>
                        </div>
                        <div className="text-xs sm:text-sm font-mono tabular-nums font-bold text-rose-700">
                          Rata-rata: {avg.toFixed(2)} / 5.00
                        </div>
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
                            (Tidak ada pesan evaluasi personal tertulis pada respon ini)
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
