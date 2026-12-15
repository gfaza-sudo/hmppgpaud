import { useRef, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  UserCheck,
  ArrowRight,
  AlertCircle,
  MessageSquareHeart,
  Users,
  ChevronLeft,
} from 'lucide-react';
import type { Department, Member } from '../types';

interface PersonalEvalStepProps {
  primaryDepartment: Department;
  departments: Department[];
  members: Member[];
  evaluatedMemberIds: string[];
  onSubmitMemberEval: (member: Member, feedback: string) => Promise<void>;
  onFinish: () => void;
}

export function PersonalEvalStep({
  primaryDepartment,
  departments,
  members,
  evaluatedMemberIds,
  onSubmitMemberEval,
  onFinish,
}: PersonalEvalStepProps) {
  const [filterDeptId, setFilterDeptId] = useState<string>(primaryDepartment.id);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [justSavedName, setJustSavedName] = useState<string | null>(null);
  const feedbackRef = useRef<HTMLTextAreaElement | null>(null);

  const deptMap = departments.reduce<Record<string, Department>>((acc, d) => {
    acc[d.id] = d;
    return acc;
  }, {});

  const visibleMembers =
    filterDeptId === 'all'
      ? members
      : members.filter((m) => m.department_id === filterDeptId);

  const resetFormForNext = () => {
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
    if (feedback.trim().length === 0) {
      setErrorMsg(
        `Mohon tuliskan evaluasi, kritik, saran, atau apresiasi untuk ${selectedMember.name} sebelum menyimpan.`
      );
      feedbackRef.current?.focus();
      return false;
    }

    setErrorMsg(null);
    setSubmitting(true);
    try {
      await onSubmitMemberEval(selectedMember, feedback.trim());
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
    }
  };

  const handleSaveAndFinish = async () => {
    const ok = await submitCurrentMember();
    if (ok) {
      onFinish();
    }
  };

  return (
    <div className="space-y-6">
      {/* Flexible Selection Info Strip */}
      <div
        className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm ${
          evaluatedMemberIds.length > 0
            ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
            : 'bg-rose-50/90 border-rose-200 text-rose-950'
        }`}
      >
        <div className="flex items-start sm:items-center gap-2.5">
          {evaluatedMemberIds.length > 0 ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
          ) : (
            <Users className="w-5 h-5 text-rose-600 shrink-0" aria-hidden="true" />
          )}
          <span>
            <strong>Evaluasi Personal Bersifat Fleksibel:</strong> Pilih anggota yang ingin Anda
            berikan evaluasi tertulis (tidak harus menilai seluruh anggota departemen). Anda dapat
            menekan <strong>Selesai &amp; Kirim</strong> kapan saja.
          </span>
        </div>

        <div className="font-mono tabular-nums font-semibold text-xs shrink-0">
          {evaluatedMemberIds.length} anggota dievaluasi
        </div>
      </div>

      {justSavedName && (
        <div
          role="status"
          className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-emerald-950"
        >
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
            <p className="text-sm font-medium">
              Evaluasi tertulis untuk <span className="font-semibold">{justSavedName}</span> berhasil
              disimpan. Anda dapat memilih anggota lain atau langsung menyelesaikan evaluasi.
            </p>
          </div>
          <button
            type="button"
            onClick={onFinish}
            className="px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Selesai &amp; Kirim
          </button>
        </div>
      )}

      {!selectedMember ? (
        /* Member Selection List */
        <div className="bg-white rounded-2xl border border-rose-100 p-6 sm:p-8 shadow-[0_6px_24px_-8px_rgba(225,29,72,0.08)] space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-rose-100">
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-rose-700">
                Evaluasi Kinerja Personal (Tertulis) · {evaluatedMemberIds.length} anggota dievaluasi
              </div>
              <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#2D1A22]">
                Pilih Anggota yang Ingin Dievaluasi
              </h1>
              <p className="text-sm text-[#6B4A57] max-w-2xl leading-relaxed">
                Pilih satu atau beberapa anggota yang ingin Anda berikan masukan tertulis. Anda juga
                dapat mengganti filter departemen atau langsung menyelesaikan evaluasi.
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
                <option value={primaryDepartment.id}>{primaryDepartment.name} (Departemen Dipilih)</option>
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
                            aria-label="Sudah dievaluasi"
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
                        {alreadyEvaluated ? 'Sudah dievaluasi · Tambah masukan' : 'Evaluasi tertulis'}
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
              {evaluatedMemberIds.length > 0
                ? `${evaluatedMemberIds.length} evaluasi personal tertulis sudah tersimpan. Pilih anggota lain di atas atau klik "Selesai & Kirim" untuk mengakhiri.`
                : 'Evaluasi personal bersifat pilihan. Anda dapat memilih anggota di atas untuk menulis masukan, atau langsung klik "Selesai & Kirim".'}
            </p>
            <button
              type="button"
              onClick={onFinish}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Selesai &amp; Kirim</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        /* Individual Member Written Evaluation Form (No Star Ratings) */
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

            <div className="text-xs sm:text-sm font-medium text-rose-700 shrink-0">
              Evaluasi Tertulis Personal
            </div>
          </div>

          <div className="pt-6 space-y-3">
            <label
              htmlFor="personal-feedback"
              className="flex flex-wrap items-center gap-2 font-display font-semibold text-base text-[#2D1A22]"
            >
              <MessageSquareHeart className="w-4 h-4 text-rose-600" aria-hidden="true" />
              <span>
                Evaluasi, Kritik, Saran, dan Apresiasi Personal{' '}
                <span className="text-rose-600" aria-hidden="true">
                  *
                </span>
              </span>
              <span className="text-xs font-medium text-rose-700">(Wajib diisi)</span>
            </label>
            <p className="text-xs sm:text-sm text-[#6B4A57] leading-relaxed">
              Tuliskan evaluasi kinerja, apresiasi, kritik, maupun saran pengembangan diri yang
              membangun untuk <span className="font-semibold text-[#2D1A22]">{selectedMember.name}</span>.
            </p>
            <textarea
              ref={feedbackRef}
              id="personal-feedback"
              rows={5}
              required
              aria-required="true"
              value={feedback}
              onChange={(e) => {
                setFeedback(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="Contoh: Sangat responsif saat koordinasi, aktif membantu rekan tim, dan ke depannya diharapkan lebih percaya diri saat memimpin rapat..."
              className="w-full rounded-xl border border-rose-200 bg-[#FFF9FA] px-4 py-3 text-sm text-[#2D1A22] placeholder:text-[#A38490] focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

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
                className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-xl text-sm font-semibold text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer disabled:opacity-50 whitespace-normal sm:whitespace-nowrap text-center"
              >
                <span>{submitting ? 'Menyimpan...' : 'Simpan & Evaluasi Anggota Lain'}</span>
              </button>

              <button
                type="button"
                onClick={handleSaveAndFinish}
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 shadow-sm transition-colors cursor-pointer disabled:opacity-50 whitespace-normal sm:whitespace-nowrap text-center"
              >
                <span>{submitting ? 'Menyimpan...' : 'Simpan Evaluasi & Selesai'}</span>
                {!submitting && <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
