import { useRef, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  UserCheck,
  ArrowRight,
  AlertCircle,
  MessageSquareHeart,
  Users,
  ChevronLeft,
  Lock,
} from 'lucide-react';
import type { Department, IndicatorMeta, Member } from '../types';
import { StarRating } from './StarRating';

interface PersonalEvalStepProps {
  primaryDepartment: Department;
  departments: Department[];
  members: Member[];
  indicators: IndicatorMeta[];
  scoreLabels: Record<number, string>;
  evaluatedMemberIds: string[];
  onSubmitMemberEval: (
    member: Member,
    scores: Record<string, number>,
    feedback: string
  ) => Promise<void>;
  onFinish: () => void;
}

export function PersonalEvalStep({
  primaryDepartment,
  departments,
  members,
  indicators,
  scoreLabels,
  evaluatedMemberIds,
  onSubmitMemberEval,
  onFinish,
}: PersonalEvalStepProps) {
  const [filterDeptId, setFilterDeptId] = useState<string>(primaryDepartment.id);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [scores, setScores] = useState<Record<string, number>>({
    score_responsibility: 0,
    score_activity: 0,
    score_attitude: 0,
    score_teamwork: 0,
    score_initiative: 0,
  });
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [justSavedName, setJustSavedName] = useState<string | null>(null);
  const feedbackRef = useRef<HTMLTextAreaElement | null>(null);

  const deptMap = departments.reduce<Record<string, Department>>((acc, d) => {
    acc[d.id] = d;
    return acc;
  }, {});

  // Mandatory completion check: all members belonging to primaryDepartment must be evaluated
  const primaryDeptMembers = members.filter(
    (m) => m.department_id === primaryDepartment.id
  );
  const evaluatedPrimaryCount = primaryDeptMembers.filter((m) =>
    evaluatedMemberIds.includes(m.id)
  ).length;
  const remainingPrimaryMembers = primaryDeptMembers.filter(
    (m) => !evaluatedMemberIds.includes(m.id)
  );
  const allPrimaryEvaluated =
    primaryDeptMembers.length === 0 || remainingPrimaryMembers.length === 0;

  // When evaluating a specific member right now, can they click "Simpan Evaluasi Anggota Ini & Selesai"?
  // Only allowed if NO other primary-department members remain unevaluated after saving selectedMember.
  const remainingOtherPrimaryAfterCurrent = selectedMember
    ? primaryDeptMembers.filter(
        (m) => m.id !== selectedMember.id && !evaluatedMemberIds.includes(m.id)
      )
    : remainingPrimaryMembers;
  const canFinishAfterCurrentMember = remainingOtherPrimaryAfterCurrent.length === 0;

  const visibleMembers =
    filterDeptId === 'all'
      ? members
      : members.filter((m) => m.department_id === filterDeptId);

  const completedIndicators = indicators.filter((ind) => (scores[ind.key] || 0) > 0).length;
  const isComplete = completedIndicators === indicators.length;

  const resetFormForNext = () => {
    setScores({
      score_responsibility: 0,
      score_activity: 0,
      score_attitude: 0,
      score_teamwork: 0,
      score_initiative: 0,
    });
    setFeedback('');
    setErrorMsg(null);
  };

  const handleSelectMember = (member: Member) => {
    setSelectedMember(member);
    setJustSavedName(null);
    resetFormForNext();
  };

  const submitCurrentMember = async (): Promise<boolean> => {
    if (!selectedMember) return false;
    if (!isComplete) {
      setErrorMsg(
        `Mohon berikan nilai 1–5 untuk seluruh ${indicators.length} indikator personal.`
      );
      return false;
    }
    if (feedback.trim().length === 0) {
      setErrorMsg(
        `Mohon isi kolom kritik, saran, dan apresiasi untuk ${selectedMember.name} sebelum menyimpan.`
      );
      feedbackRef.current?.focus();
      return false;
    }

    setErrorMsg(null);
    setSubmitting(true);
    try {
      await onSubmitMemberEval(selectedMember, scores, feedback.trim());
      return true;
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan evaluasi personal. Silakan coba lagi.'
      );
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveAndPickAnother = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedMember) return;
    const savedName = selectedMember.name;
    const ok = await submitCurrentMember();
    if (ok) {
      setJustSavedName(savedName);
      setSelectedMember(null);
      resetFormForNext();
      // Auto-focus back on primary department if members remain there
      if (
        primaryDeptMembers.some(
          (m) => m.id !== selectedMember.id && !evaluatedMemberIds.includes(m.id)
        )
      ) {
        setFilterDeptId(primaryDepartment.id);
      }
    }
  };

  const handleSaveAndFinish = async () => {
    if (!canFinishAfterCurrentMember) {
      setErrorMsg(
        `Masih ada ${remainingOtherPrimaryAfterCurrent.length} anggota di ${primaryDepartment.name} yang belum dinilai. Simpan dan nilai anggota lainnya terlebih dahulu.`
      );
      return;
    }
    const ok = await submitCurrentMember();
    if (ok) {
      onFinish();
    }
  };

  return (
    <div className="space-y-6">
      {/* Mandatory Department Members Progress Notice */}
      {primaryDeptMembers.length > 0 && (
        <div
          className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm ${
            allPrimaryEvaluated
              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : 'bg-rose-50/90 border-rose-200 text-rose-950'
          }`}
        >
          <div className="flex items-start sm:items-center gap-2.5">
            {allPrimaryEvaluated ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
            ) : (
              <Users className="w-5 h-5 text-rose-600 shrink-0" aria-hidden="true" />
            )}
            <div>
              {allPrimaryEvaluated ? (
                <span className="font-medium">
                  Seluruh anggota di <strong>{primaryDepartment.name}</strong> (
                  <span className="font-mono tabular-nums">
                    {evaluatedPrimaryCount}/{primaryDeptMembers.length}
                  </span>
                  ) sudah dinilai. Anda dapat menyelesaikan evaluasi sekarang.
                </span>
              ) : (
                <span>
                  Wajib menilai seluruh anggota di <strong>{primaryDepartment.name}</strong> sebelum
                  menyelesaikan evaluasi (
                  <strong className="font-mono tabular-nums">
                    {evaluatedPrimaryCount}/{primaryDeptMembers.length}
                  </strong>{' '}
                  selesai ·{' '}
                  <strong className="font-mono tabular-nums">
                    {remainingPrimaryMembers.length} tersisa
                  </strong>
                  ).
                </span>
              )}
            </div>
          </div>

          <div className="w-full sm:w-44 h-2 bg-white/80 rounded-full overflow-hidden border border-rose-200/70 shrink-0">
            <div
              className={`h-full rounded-full origin-left transition-transform duration-300 ${
                allPrimaryEvaluated ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
              style={{
                transform: `scaleX(${Math.min(
                  evaluatedPrimaryCount / primaryDeptMembers.length,
                  1
                )})`,
              }}
            />
          </div>
        </div>
      )}

      {justSavedName && (
        <div
          role="status"
          className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-emerald-950"
        >
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
            <p className="text-sm font-medium">
              Evaluasi untuk <span className="font-semibold">{justSavedName}</span> berhasil
              disimpan.{' '}
              {allPrimaryEvaluated
                ? 'Seluruh anggota wajib sudah dinilai.'
                : `Silakan lanjut menilai ${remainingPrimaryMembers.length} anggota tersisa di ${primaryDepartment.name}.`}
            </p>
          </div>
          {allPrimaryEvaluated && (
            <button
              type="button"
              onClick={onFinish}
              className="px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Selesai & Kirim
            </button>
          )}
        </div>
      )}

      {!selectedMember ? (
        /* Member Selection List */
        <div className="bg-white rounded-2xl border border-rose-100 p-6 sm:p-8 shadow-[0_6px_24px_-8px_rgba(225,29,72,0.08)] space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-rose-100">
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-rose-700">
                Evaluasi Kinerja Personal · {evaluatedMemberIds.length} anggota dinilai
              </div>
              <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#2D1A22]">
                Pilih Anggota yang Ingin Dinilai
              </h1>
              <p className="text-sm text-[#6B4A57] max-w-2xl leading-relaxed">
                Menampilkan pengurus di{' '}
                <span className="font-semibold text-[#2D1A22]">{primaryDepartment.name}</span>.
                Lengkapi penilaian untuk seluruh anggota di departemen ini sebelum mengirim evaluasi.
              </p>
            </div>

            <div className="w-full md:w-auto shrink-0 min-w-0">
              <label htmlFor="dept-filter" className="block text-xs font-medium text-[#7E5A68] mb-1">
                Filter Departemen
              </label>
              <select
                id="dept-filter"
                value={filterDeptId}
                onChange={(e) => setFilterDeptId(e.target.value)}
                className="w-full sm:w-64 max-w-full min-w-0 min-h-[42px] rounded-xl border border-rose-200 bg-[#FFF9FA] px-3 py-2 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
              >
                <option value={primaryDepartment.id}>{primaryDepartment.name} (Wajib)</option>
                <option value="all">Semua Departemen</option>
                {departments
                  .filter((d) => d.id !== primaryDepartment.id)
                  .map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          {visibleMembers.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <Users className="w-9 h-9 text-rose-300 mx-auto" aria-hidden="true" />
              <p className="text-sm text-[#6B4A57]">
                Belum ada anggota yang terdaftar pada pilihan departemen ini.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {visibleMembers.map((member) => {
                const alreadyEvaluated = evaluatedMemberIds.includes(member.id);
                const deptName = deptMap[member.department_id]?.name || '';
                const isMandatory = member.department_id === primaryDepartment.id;
                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => handleSelectMember(member)}
                    className={`text-left rounded-2xl border p-4 sm:p-5 transition-all duration-150 flex flex-col justify-between gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${
                      alreadyEvaluated
                        ? 'bg-emerald-50/50 border-emerald-200 hover:border-emerald-300'
                        : 'bg-[#FFF9FA] border-rose-100 hover:border-rose-300 hover:bg-rose-50/50'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display font-bold text-base text-[#2D1A22] leading-snug">
                          {member.name}
                        </h3>
                        {alreadyEvaluated && (
                          <CheckCircle2
                            className="w-5 h-5 text-emerald-600 shrink-0"
                            aria-label="Sudah dinilai"
                          />
                        )}
                      </div>
                      <p className="text-xs sm:text-sm font-medium text-rose-700">
                        {member.position}
                      </p>
                      {filterDeptId === 'all' && deptName && (
                        <p className="text-xs text-[#7E5A68] truncate">{deptName}</p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-rose-100/70 flex items-center justify-between text-xs font-medium">
                      <span className={alreadyEvaluated ? 'text-emerald-700' : 'text-[#7E5A68]'}>
                        {alreadyEvaluated
                          ? 'Sudah dinilai · Nilai ulang'
                          : isMandatory
                            ? 'Wajib dinilai'
                            : 'Opsional'}
                      </span>
                      <span className="text-rose-700">Pilih →</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="pt-6 border-t border-rose-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-[#6B4A57]">
              {allPrimaryEvaluated
                ? `Seluruh anggota wajib pada ${primaryDepartment.name} sudah dinilai. Klik "Selesai & Kirim" untuk mengakhiri.`
                : `Anda harus menilai semua anggota ${primaryDepartment.name} terlebih dahulu (${remainingPrimaryMembers.length} anggota belum dinilai).`}
            </p>
            <button
              type="button"
              onClick={onFinish}
              disabled={!allPrimaryEvaluated}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:bg-rose-200 disabled:text-rose-700 disabled:cursor-not-allowed"
            >
              {!allPrimaryEvaluated && <Lock className="w-4 h-4" aria-hidden="true" />}
              <span>Selesai & Kirim</span>
              {allPrimaryEvaluated && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
            </button>
          </div>
        </div>
      ) : (
        /* Individual Member Evaluation Form */
        <form
          onSubmit={handleSaveAndPickAnother}
          noValidate
          className="bg-white rounded-2xl border border-rose-100 p-6 sm:p-8 shadow-[0_6px_24px_-8px_rgba(225,29,72,0.08)]"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-rose-100">
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 hover:text-rose-900 mb-1 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Kembali ke Daftar Anggota</span>
              </button>
              <div className="flex items-center gap-2.5">
                <UserCheck className="w-5 h-5 text-rose-600 shrink-0" aria-hidden="true" />
                <h2 className="font-display font-bold text-xl sm:text-2xl text-[#2D1A22]">
                  {selectedMember.name}
                </h2>
              </div>
              <div className="text-sm text-[#6B4A57] flex flex-wrap items-center gap-2">
                <span>{selectedMember.position}</span>
                <span aria-hidden="true" className="text-rose-300">·</span>
                <span>{deptMap[selectedMember.department_id]?.name}</span>
              </div>
            </div>

            <div className="text-xs sm:text-sm font-mono tabular-nums text-[#7E5A68] shrink-0">
              {completedIndicators}/{indicators.length} Indikator Terisi
            </div>
          </div>

          <div className="divide-y divide-rose-100/80">
            {indicators.map((indicator, idx) => (
              <div key={indicator.key} className="py-5 sm:py-6 space-y-2">
                <div className="space-y-1">
                  <label className="block font-display font-semibold text-base sm:text-lg text-[#2D1A22]">
                    {idx + 1}. {indicator.label}
                  </label>
                  <p className="text-sm text-[#6B4A57]">{indicator.description}</p>
                </div>
                <StarRating
                  id={`personal-${indicator.key}`}
                  label={indicator.label}
                  value={scores[indicator.key] || 0}
                  scoreLabels={scoreLabels}
                  onChange={(val) => {
                    setScores((prev) => ({ ...prev, [indicator.key]: val }));
                    if (errorMsg) setErrorMsg(null);
                  }}
                />
              </div>
            ))}
          </div>

          <div className="pt-6 border-t border-rose-100 space-y-2.5">
            <label
              htmlFor="personal-feedback"
              className="flex flex-wrap items-center gap-2 font-display font-semibold text-base text-[#2D1A22]"
            >
              <MessageSquareHeart className="w-4 h-4 text-rose-600" aria-hidden="true" />
              <span>
                Kritik, Saran, dan Apresiasi Personal{' '}
                <span className="text-rose-600" aria-hidden="true">
                  *
                </span>
              </span>
              <span className="text-xs font-medium text-rose-700">(Wajib diisi)</span>
            </label>
            <p className="text-xs sm:text-sm text-[#6B4A57]">
              Berikan kritik, saran, apresiasi, maupun masukan pengembangan diri yang membangun
              untuk {selectedMember.name}.
            </p>
            <textarea
              ref={feedbackRef}
              id="personal-feedback"
              rows={3}
              required
              aria-required="true"
              value={feedback}
              onChange={(e) => {
                setFeedback(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="Contoh: Sangat responsif saat koordinasi dan selalu membantu anggota tim lainnya..."
              className="w-full rounded-xl border border-rose-200 bg-[#FFF9FA] px-4 py-3 text-sm text-[#2D1A22] placeholder:text-[#A38490] focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          {!canFinishAfterCurrentMember && (
            <div className="mt-5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs sm:text-sm text-rose-900 flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                Masih ada{' '}
                <strong className="font-mono tabular-nums">
                  {remainingOtherPrimaryAfterCurrent.length}
                </strong>{' '}
                anggota lain di <strong>{primaryDepartment.name}</strong> yang belum dinilai.
                Gunakan tombol <strong>Simpan &amp; Nilai Anggota Lainnya</strong> sebelum
                menyelesaikan evaluasi.
              </span>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="mt-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-900 flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-rose-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setSelectedMember(null)}
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-xl text-sm font-medium text-[#5C3D49] bg-white hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer disabled:opacity-50"
            >
              <span>Batal</span>
            </button>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-xl text-sm font-semibold text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer disabled:opacity-50"
              >
                <span>{submitting ? 'Menyimpan...' : 'Simpan & Nilai Anggota Lainnya'}</span>
              </button>

              <button
                type="button"
                onClick={handleSaveAndFinish}
                disabled={submitting || !canFinishAfterCurrentMember}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 shadow-sm transition-colors cursor-pointer disabled:bg-rose-200 disabled:text-rose-700 disabled:cursor-not-allowed"
              >
                {!canFinishAfterCurrentMember && <Lock className="w-4 h-4" aria-hidden="true" />}
                <span>{submitting ? 'Menyimpan...' : 'Simpan Evaluasi Anggota Ini & Selesai'}</span>
                {!submitting && canFinishAfterCurrentMember && (
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
