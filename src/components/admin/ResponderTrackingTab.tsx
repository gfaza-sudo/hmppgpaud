import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Eye,
  MessageSquareText,
  RefreshCw,
  Search,
  UserCheck,
  Users,
} from 'lucide-react';
import type {
  Department,
  DepartmentEvaluation,
  IndicatorMeta,
  Member,
  MemberAccessRecord,
  PersonalEvaluation,
} from '../../types';
import { downloadCsvFile } from '../../lib/csv';
import { RESPONDER_TRACKING_SQL } from '../../lib/schemaSql';
import { getSupabaseSqlEditorUrl } from '../SupabaseStatusBanner';

interface ResponderTrackingTabProps {
  departments: Department[];
  members: Member[];
  memberAccessRecords: MemberAccessRecord[];
  deptEvaluations: DepartmentEvaluation[];
  personalEvaluations: PersonalEvaluation[];
  departmentIndicators: IndicatorMeta[];
  personalIndicators: IndicatorMeta[];
  attributionColumnMissing: boolean;
  onRefresh: () => Promise<void>;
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

export function ResponderTrackingTab({
  departments,
  members,
  memberAccessRecords,
  deptEvaluations,
  personalEvaluations,
  departmentIndicators,
  personalIndicators,
  attributionColumnMissing,
  onRefresh,
}: ResponderTrackingTabProps) {
  const [subView, setSubView] = useState<'status' | 'answers'>('status');
  const [statusFilter, setStatusFilter] = useState<'all' | 'not-yet' | 'partial' | 'done'>('all');
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedResponderId, setSelectedResponderId] = useState<string>('');
  const [copiedSql, setCopiedSql] = useState(false);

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

  const accessMap = useMemo(() => {
    const map: Record<string, MemberAccessRecord> = {};
    memberAccessRecords.forEach((rec) => {
      map[rec.member_id] = rec;
    });
    return map;
  }, [memberAccessRecords]);

  const memberParticipationRows = useMemo(() => {
    return members
      .map((member) => {
        const myDeptEvals = deptEvaluations.filter(
          (ev) => ev.responder_member_id === member.id
        );
        const myPersonalEvals = personalEvaluations.filter(
          (ev) => ev.responder_member_id === member.id
        );

        const evaluatedDeptIdSet = new Set<string>(myDeptEvals.map((ev) => ev.department_id));
        const evaluatedDepts = departments.filter((d) => evaluatedDeptIdSet.has(d.id));
        const pendingDepts = departments.filter((d) => !evaluatedDeptIdSet.has(d.id));

        const hasResponded = myDeptEvals.length > 0 || myPersonalEvals.length > 0;
        const isCompleteAllDepts =
          departments.length > 0 && evaluatedDepts.length >= departments.length;

        return {
          member,
          deptName: deptMap[member.department_id]?.name || '—',
          access: accessMap[member.id],
          deptEvalCount: myDeptEvals.length,
          personalEvalCount: myPersonalEvals.length,
          evaluatedDepts,
          pendingDepts,
          hasResponded,
          isCompleteAllDepts,
        };
      })
      .sort((a, b) => {
        if (a.hasResponded !== b.hasResponded) return a.hasResponded ? 1 : -1;
        return a.member.name.localeCompare(b.member.name);
      });
  }, [members, deptEvaluations, personalEvaluations, departments, deptMap, accessMap]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return memberParticipationRows.filter((row) => {
      if (deptFilter !== 'all' && row.member.department_id !== deptFilter) return false;
      if (statusFilter === 'not-yet' && row.hasResponded) return false;
      if (statusFilter === 'partial' && (!row.hasResponded || row.isCompleteAllDepts)) return false;
      if (statusFilter === 'done' && !row.isCompleteAllDepts) return false;
      if (q) {
        return (
          row.member.name.toLowerCase().includes(q) ||
          row.member.position.toLowerCase().includes(q) ||
          row.deptName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [memberParticipationRows, deptFilter, statusFilter, searchQuery]);

  const totalMembers = memberParticipationRows.length;
  const respondedCount = memberParticipationRows.filter((r) => r.hasResponded).length;
  const notRespondedCount = totalMembers - respondedCount;
  const completedAllCount = memberParticipationRows.filter((r) => r.isCompleteAllDepts).length;

  const activeResponderId = useMemo(() => {
    if (selectedResponderId && members.some((m) => m.id === selectedResponderId)) {
      return selectedResponderId;
    }
    const firstWithAnswers = memberParticipationRows.find((r) => r.hasResponded);
    return firstWithAnswers?.member.id || members[0]?.id || '';
  }, [selectedResponderId, members, memberParticipationRows]);

  const selectedResponder = activeResponderId ? memberMap[activeResponderId] : undefined;

  const selectedResponderDeptEvals = useMemo(
    () =>
      deptEvaluations
        .filter((ev) => ev.responder_member_id === activeResponderId)
        .sort((a, b) => {
          const nameA = deptMap[a.department_id]?.name || '';
          const nameB = deptMap[b.department_id]?.name || '';
          return nameA.localeCompare(nameB);
        }),
    [deptEvaluations, activeResponderId, deptMap]
  );

  const selectedResponderPersonalEvals = useMemo(
    () =>
      personalEvaluations
        .filter((ev) => ev.responder_member_id === activeResponderId)
        .sort((a, b) => {
          const nameA = memberMap[a.member_id]?.name || '';
          const nameB = memberMap[b.member_id]?.name || '';
          return nameA.localeCompare(nameB);
        }),
    [personalEvaluations, activeResponderId, memberMap]
  );

  const deptShortLabels = departmentIndicators.map((i) => i.shortLabel);
  const personalShortLabels = personalIndicators.map((i) => i.shortLabel);

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(RESPONDER_TRACKING_SQL);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2500);
    } catch {
      // ignore
    }
  };

  const handleExportParticipationCsv = () => {
    downloadCsvFile(
      'status_pengisian_evaluasi_anggota_hmp_pgpaud.csv',
      [
        'Nama Anggota',
        'Departemen',
        'Jabatan',
        'Status Akses Login',
        'Status Pengisian',
        'Jumlah Dept Dinilai',
        'Jumlah Personal Dinilai',
        'Departemen Sudah Dinilai',
        'Departemen Belum Dinilai',
      ],
      filteredRows.map((row) => [
        row.member.name,
        row.deptName,
        row.member.position,
        row.access ? (row.access.is_active ? 'Aktif' : 'Nonaktif') : 'Belum Punya Password',
        row.isCompleteAllDepts
          ? 'Selesai Semua Departemen'
          : row.hasResponded
            ? 'Sudah Mengisi Sebagian'
            : 'Belum Mengisi',
        row.evaluatedDepts.length,
        row.personalEvalCount,
        row.evaluatedDepts.map((d) => d.name).join(', ') || '-',
        row.pendingDepts.map((d) => d.name).join(', ') || '-',
      ])
    );
  };

  const handleExportResponderAnswersCsv = () => {
    const rows: Array<Array<string | number>> = [];

    deptEvaluations.forEach((ev) => {
      const sender = ev.responder_member_id ? memberMap[ev.responder_member_id] : undefined;
      const senderDept = sender ? deptMap[sender.department_id]?.name || '-' : '-';
      const targetDept = deptMap[ev.department_id]?.name || ev.department_id;
      rows.push([
        sender?.name || 'Tidak Tercatat',
        senderDept,
        'Evaluasi Departemen',
        targetDept,
        targetDept,
        ev.score_proker,
        ev.score_coordination,
        ev.score_communication,
        ev.score_innovation,
        ev.score_impact,
        calcDeptAvg(ev).toFixed(2),
        ev.feedback || '',
      ]);
    });

    personalEvaluations.forEach((ev) => {
      const sender = ev.responder_member_id ? memberMap[ev.responder_member_id] : undefined;
      const senderDept = sender ? deptMap[sender.department_id]?.name || '-' : '-';
      const targetMember = memberMap[ev.member_id];
      const targetDept = deptMap[ev.department_id]?.name || ev.department_id;
      rows.push([
        sender?.name || 'Tidak Tercatat',
        senderDept,
        'Evaluasi Personal',
        targetMember?.name || ev.member_id,
        targetDept,
        ev.score_responsibility,
        ev.score_activity,
        ev.score_attitude,
        ev.score_teamwork,
        ev.score_initiative,
        calcPersonalAvg(ev).toFixed(2),
        ev.feedback || '',
      ]);
    });

    downloadCsvFile(
      'log_jawaban_per_responder_admin_hmp_pgpaud.csv',
      [
        'Nama Pengisi (Responder)',
        'Departemen Pengisi',
        'Jenis Evaluasi',
        'Sasaran (Departemen / Anggota)',
        'Departemen Sasaran',
        'Skor Indikator 1',
        'Skor Indikator 2',
        'Skor Indikator 3',
        'Skor Indikator 4',
        'Skor Indikator 5',
        'Rata-Rata',
        'Kritik / Saran / Pesan',
      ],
      rows
    );
  };

  const sqlEditorUrl = getSupabaseSqlEditorUrl();

  return (
    <div className="space-y-6">
      {attributionColumnMissing && (
        <div
          role="alert"
          className="rounded-2xl border border-amber-200 bg-amber-50 p-5 space-y-3 text-amber-950"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1 text-xs sm:text-sm">
              <p className="font-semibold">
                Kolom pelacakan pengisi (<code className="font-mono">responder_member_id</code>)
                belum ditambahkan di Supabase.
              </p>
              <p className="leading-relaxed">
                Jalankan SQL pembaruan di bawah ini pada Supabase SQL Editor agar setiap pengisian
                responder langsung tercatat identitas pengirimnya dan tampil di daftar ini.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopySql}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-semibold bg-white border border-amber-300 text-amber-950 hover:bg-amber-100 cursor-pointer"
            >
              {copiedSql ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{copiedSql ? 'SQL Tersalin' : 'Salin SQL Pelacakan Responder'}</span>
            </button>
            {sqlEditorUrl && (
              <a
                href={sqlEditorUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-semibold text-white bg-amber-700 hover:bg-amber-800"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Buka SQL Editor</span>
              </a>
            )}
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-medium bg-white border border-amber-300 text-amber-950 hover:bg-amber-100 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Cek Ulang Data</span>
            </button>
          </div>
        </div>
      )}

      {/* Top KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-rose-100 p-4 sm:p-5 space-y-1">
          <div className="text-xs font-medium text-[#7E5A68]">Total Anggota Terdaftar</div>
          <div className="font-display font-bold text-2xl sm:text-3xl text-[#2D1A22] tabular-nums">
            {totalMembers}
          </div>
          <div className="text-xs text-[#7E5A68]">
            {memberAccessRecords.filter((r) => r.is_active).length} memiliki password aktif
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-rose-100 p-4 sm:p-5 space-y-1">
          <div className="text-xs font-medium text-[#7E5A68]">Sudah Mengisi Evaluasi</div>
          <div className="font-display font-bold text-2xl sm:text-3xl text-emerald-700 tabular-nums">
            {respondedCount}
          </div>
          <div className="text-xs text-[#7E5A68]">Minimal 1 evaluasi tercatat</div>
        </div>

        <div className="bg-white rounded-2xl border border-amber-200 bg-amber-50/30 p-4 sm:p-5 space-y-1">
          <div className="text-xs font-medium text-amber-900">Belum Mengisi Evaluasi</div>
          <div className="font-display font-bold text-2xl sm:text-3xl text-amber-700 tabular-nums">
            {notRespondedCount}
          </div>
          <div className="text-xs text-amber-900/80">Belum mengirim respon sama sekali</div>
        </div>

        <div className="bg-white rounded-2xl border border-rose-100 p-4 sm:p-5 space-y-1">
          <div className="text-xs font-medium text-[#7E5A68]">Selesai Semua Departemen</div>
          <div className="font-display font-bold text-2xl sm:text-3xl text-rose-700 tabular-nums">
            {completedAllCount}
          </div>
          <div className="text-xs text-[#7E5A68]">
            Dari {departments.length} departemen tersedia
          </div>
        </div>
      </div>

      {/* Sub-view Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-col sm:inline-flex w-full sm:w-auto max-w-full p-1 bg-rose-100/70 rounded-xl border border-rose-200/70 gap-1 sm:gap-0 self-start">
          <button
            type="button"
            onClick={() => setSubView('status')}
            className={`inline-flex items-center justify-start sm:justify-center gap-2 w-full sm:w-auto max-w-full px-4 py-2 min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-normal sm:whitespace-nowrap text-left ${
              subView === 'status'
                ? 'bg-white text-rose-900 shadow-sm'
                : 'text-[#6B4A57] hover:text-[#2D1A22]'
            }`}
          >
            <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Status Pengisian ({notRespondedCount} Belum Mengisi)</span>
          </button>
          <button
            type="button"
            onClick={() => setSubView('answers')}
            className={`inline-flex items-center justify-start sm:justify-center gap-2 w-full sm:w-auto max-w-full px-4 py-2 min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-normal sm:whitespace-nowrap text-left ${
              subView === 'answers'
                ? 'bg-white text-rose-900 shadow-sm'
                : 'text-[#6B4A57] hover:text-[#2D1A22]'
            }`}
          >
            <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Detail Jawaban per Pengisi</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {subView === 'status' ? (
            <button
              type="button"
              onClick={handleExportParticipationCsv}
              className="w-full sm:w-auto max-w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors cursor-pointer whitespace-normal sm:whitespace-nowrap text-center"
            >
              <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Export Status Pengisian CSV</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleExportResponderAnswersCsv}
              className="w-full sm:w-auto max-w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors cursor-pointer whitespace-normal sm:whitespace-nowrap text-center"
            >
              <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Export Log Jawaban Responder CSV</span>
            </button>
          )}
        </div>
      </div>

      {subView === 'status' ? (
        <section className="bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 space-y-4 overflow-hidden">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-base sm:text-lg text-[#2D1A22]">
                Pemantauan Anggota Belum &amp; Sudah Mengisi Evaluasi
              </h2>
              <p className="text-xs sm:text-sm text-[#6B4A57]">
                Pantau siapa saja anggota himpunan yang belum mengisi evaluasi dan departemen mana
                saja yang sudah dinilai.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row flex-wrap gap-2 w-full lg:w-auto min-w-0">
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as 'all' | 'not-yet' | 'partial' | 'done')
                }
                aria-label="Filter status pengisian"
                className="w-full sm:w-auto sm:max-w-[220px] max-w-full min-w-0 min-h-[40px] rounded-xl border border-rose-200 bg-[#FFF9FA] px-3 py-2 text-xs sm:text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
              >
                <option value="all">Semua Status ({totalMembers})</option>
                <option value="not-yet">Belum Mengisi ({notRespondedCount})</option>
                <option value="partial">
                  Sudah Mengisi Sebagian ({respondedCount - completedAllCount})
                </option>
                <option value="done">Selesai Semua Dept ({completedAllCount})</option>
              </select>

              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                aria-label="Filter departemen anggota"
                className="w-full sm:w-auto sm:max-w-[220px] max-w-full min-w-0 min-h-[40px] rounded-xl border border-rose-200 bg-[#FFF9FA] px-3 py-2 text-xs sm:text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
              >
                <option value="all">Semua Departemen</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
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
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama anggota..."
                  className="w-full min-w-0 min-h-[40px] rounded-xl border border-rose-200 bg-[#FFF9FA] pl-9 pr-3 py-2 text-xs sm:text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto border border-rose-100 rounded-xl">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-rose-50 text-[#2D1A22] font-semibold">
                <tr>
                  <th className="px-4 py-2.5">Nama Anggota</th>
                  <th className="px-3 py-2.5">Departemen &amp; Jabatan</th>
                  <th className="px-3 py-2.5">Status Pengisian</th>
                  <th className="px-3 py-2.5">Departemen Sudah Dinilai</th>
                  <th className="px-3 py-2.5">Departemen Belum Dinilai</th>
                  <th className="px-4 py-2.5 text-right">Jawaban</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rose-100">
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[#7E5A68]">
                      Tidak ada anggota yang sesuai dengan filter saat ini.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row) => (
                    <tr key={row.member.id} className="hover:bg-rose-50/30 align-top">
                      <td className="px-4 py-3 font-medium text-[#2D1A22]">
                        <div>{row.member.name}</div>
                        {!row.access && (
                          <div className="text-[11px] text-amber-700 font-normal mt-0.5">
                            Belum memiliki password login
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3 text-[#5C3D49]">
                        {row.deptName} · <span className="text-[#7E5A68]">{row.member.position}</span>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        {row.isCompleteAllDepts ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>
                              Lengkap ({row.evaluatedDepts.length}/{departments.length} dept)
                            </span>
                          </span>
                        ) : row.hasResponded ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>
                              Sudah Mengisi ({row.evaluatedDepts.length}/{departments.length} dept)
                            </span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Belum Mengisi</span>
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-xs text-[#5C3D49] max-w-xs">
                        {row.evaluatedDepts.length > 0
                          ? row.evaluatedDepts.map((d) => d.name).join(', ')
                          : '—'}
                      </td>
                      <td className="px-3 py-3 text-xs text-[#7E5A68] max-w-xs">
                        {row.pendingDepts.length > 0
                          ? row.pendingDepts.map((d) => d.name).join(', ')
                          : 'Semua sudah dinilai'}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {row.hasResponded ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedResponderId(row.member.id);
                              setSubView('answers');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Lihat Jawaban</span>
                          </button>
                        ) : (
                          <span className="text-xs text-[#9C7D89]">—</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <div className="space-y-6">
          {/* Responder Picker */}
          <section className="bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 space-y-4 overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="min-w-0">
                <h2 className="font-display font-bold text-base sm:text-lg text-[#2D1A22]">
                  Detail Jawaban per Pengisi (Khusus Admin)
                </h2>
                <p className="text-xs sm:text-sm text-[#6B4A57]">
                  Pilih anggota himpunan untuk melihat detail penilaian dan pesan yang dikirimkan ke
                  departemen maupun anggota personal.
                </p>
              </div>

              <div className="w-full md:w-80 min-w-0">
                <label htmlFor="responder-picker" className="sr-only">
                  Pilih Anggota Pengisi
                </label>
                <select
                  id="responder-picker"
                  value={activeResponderId}
                  onChange={(e) => setSelectedResponderId(e.target.value)}
                  className="w-full max-w-full min-w-0 min-h-[42px] rounded-xl border border-rose-200 bg-[#FFF9FA] px-3 py-2 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                >
                  {memberParticipationRows.map((row) => (
                    <option key={row.member.id} value={row.member.id}>
                      {row.member.name} ({row.deptName}) — {row.deptEvalCount} dept,{' '}
                      {row.personalEvalCount} personal
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {selectedResponder && (
              <div className="bg-[#FFF9FA] border border-rose-100 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm">
                <div>
                  <div className="font-display font-bold text-base text-[#2D1A22]">
                    {selectedResponder.name}
                  </div>
                  <div className="text-[#6B4A57]">
                    {deptMap[selectedResponder.department_id]?.name || '—'} ·{' '}
                    {selectedResponder.position}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums text-xs">
                  <span className="text-rose-800 font-semibold">
                    {selectedResponderDeptEvals.length} Evaluasi Departemen
                  </span>
                  <span aria-hidden="true" className="text-rose-300">
                    ·
                  </span>
                  <span className="text-rose-800 font-semibold">
                    {selectedResponderPersonalEvals.length} Evaluasi Personal
                  </span>
                </div>
              </div>
            )}
          </section>

          {/* Department Evaluations Sent by This Responder */}
          <section className="bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 space-y-4">
            <h3 className="font-display font-bold text-base sm:text-lg text-[#2D1A22] flex items-center gap-2">
              <Building2 className="w-5 h-5 text-rose-600" aria-hidden="true" />
              <span>
                Jawaban Evaluasi Departemen yang Dikirim ({selectedResponderDeptEvals.length})
              </span>
            </h3>

            {selectedResponderDeptEvals.length === 0 ? (
              <div className="py-8 text-center text-sm text-[#7E5A68]">
                Anggota ini belum mengirimkan evaluasi departemen.
              </div>
            ) : (
              <div className="divide-y divide-rose-100">
                {selectedResponderDeptEvals.map((ev) => (
                  <article key={ev.id} className="py-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-display font-bold text-sm sm:text-base text-[#2D1A22]">
                        Tujuan: {deptMap[ev.department_id]?.name || ev.department_id}
                      </span>
                      <span className="text-xs sm:text-sm font-mono tabular-nums font-bold text-rose-700">
                        Rata-rata: {calcDeptAvg(ev).toFixed(2)} / 5.00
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
                ))}
              </div>
            )}
          </section>

          {/* Personal Evaluations Sent by This Responder */}
          <section className="bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 space-y-4">
            <h3 className="font-display font-bold text-base sm:text-lg text-[#2D1A22] flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-rose-600" aria-hidden="true" />
              <span>
                Jawaban Evaluasi Personal yang Dikirim ({selectedResponderPersonalEvals.length})
              </span>
            </h3>

            {selectedResponderPersonalEvals.length === 0 ? (
              <div className="py-8 text-center text-sm text-[#7E5A68]">
                Anggota ini belum mengirimkan evaluasi personal.
              </div>
            ) : (
              <div className="divide-y divide-rose-100">
                {selectedResponderPersonalEvals.map((ev) => {
                  const target = memberMap[ev.member_id];
                  return (
                    <article key={ev.id} className="py-4 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                          <span className="font-display font-bold text-[#2D1A22]">
                            Untuk: {target?.name || ev.member_id}
                          </span>
                          <span aria-hidden="true" className="text-rose-300">
                            ·
                          </span>
                          <span className="text-rose-700 font-medium">
                            {deptMap[ev.department_id]?.name || 'Departemen'}
                            {target?.position ? ` (${target.position})` : ''}
                          </span>
                        </div>
                        <span className="text-xs sm:text-sm font-mono tabular-nums font-bold text-rose-700">
                          Rata-rata: {calcPersonalAvg(ev).toFixed(2)} / 5.00
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5C3D49] font-mono tabular-nums">
                        <span>
                          {personalShortLabels[0] || 'Tanggung Jawab'}: {ev.score_responsibility}/5
                        </span>
                        <span>
                          {personalShortLabels[1] || 'Keaktifan'}: {ev.score_activity}/5
                        </span>
                        <span>
                          {personalShortLabels[2] || 'Sikap'}: {ev.score_attitude}/5
                        </span>
                        <span>
                          {personalShortLabels[3] || 'Teamwork'}: {ev.score_teamwork}/5
                        </span>
                        <span>
                          {personalShortLabels[4] || 'Inisiatif'}: {ev.score_initiative}/5
                        </span>
                      </div>

                      <div className="bg-[#FFF9FA] border border-rose-100 rounded-xl p-3.5 text-sm text-[#2D1A22] leading-relaxed flex items-start gap-2">
                        <MessageSquareText
                          className="w-4 h-4 text-rose-400 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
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
