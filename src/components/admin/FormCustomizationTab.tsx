import { useEffect, useState, type FormEvent } from 'react';
import {
  FileEdit,
  Star,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Building2,
  UserCheck,
} from 'lucide-react';
import type { AppSettings, IndicatorMeta } from '../../types';
import {
  DEPARTMENT_INDICATORS,
  PERSONAL_INDICATORS,
  SCORE_LABELS,
} from '../../lib/constants';
import { saveAppSettings } from '../../lib/settings';

interface FormCustomizationTabProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
}

export function FormCustomizationTab({
  settings,
  onUpdateSettings,
}: FormCustomizationTabProps) {
  const [deptIndicators, setDeptIndicators] = useState<IndicatorMeta[]>(
    settings.department_indicators
  );
  const [personalIndicators, setPersonalIndicators] = useState<IndicatorMeta[]>(
    settings.personal_indicators
  );
  const [starLabels, setStarLabels] = useState<Record<number, string>>(
    settings.score_labels
  );

  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    setDeptIndicators(settings.department_indicators);
    setPersonalIndicators(settings.personal_indicators);
    setStarLabels(settings.score_labels);
  }, [settings]);

  const handleDeptChange = (
    idx: number,
    field: 'label' | 'shortLabel' | 'description',
    value: string
  ) => {
    setDeptIndicators((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item))
    );
  };

  const handlePersonalChange = (
    idx: number,
    field: 'label' | 'shortLabel' | 'description',
    value: string
  ) => {
    setPersonalIndicators((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item))
    );
  };

  const handleStarLabelChange = (star: number, value: string) => {
    setStarLabels((prev) => ({ ...prev, [star]: value }));
  };

  const handleResetDefaults = () => {
    setDeptIndicators(DEPARTMENT_INDICATORS.map((item) => ({ ...item })));
    setPersonalIndicators(PERSONAL_INDICATORS.map((item) => ({ ...item })));
    setStarLabels({ ...SCORE_LABELS });
    setStatusMessage({
      type: 'success',
      text: 'Form dikembalikan ke teks bawaan. Klik "Simpan Perubahan" untuk menerapkan ke database.',
    });
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();

    const hasEmptyDept = deptIndicators.some(
      (i) => !i.label.trim() || !i.description.trim()
    );
    const hasEmptyPersonal = personalIndicators.some(
      (i) => !i.label.trim() || !i.description.trim()
    );
    const hasEmptyStar = [1, 2, 3, 4, 5].some((s) => !starLabels[s]?.trim());

    if (hasEmptyDept || hasEmptyPersonal || hasEmptyStar) {
      setStatusMessage({
        type: 'error',
        text: 'Seluruh judul indikator, deskripsi indikator, dan keterangan bintang 1–5 wajib diisi.',
      });
      return;
    }

    setSaving(true);
    setStatusMessage(null);
    try {
      const nextSettings: AppSettings = {
        ...settings,
        department_indicators: deptIndicators.map((i) => ({
          ...i,
          label: i.label.trim(),
          shortLabel: i.shortLabel.trim() || i.label.trim(),
          description: i.description.trim(),
        })),
        personal_indicators: personalIndicators.map((i) => ({
          ...i,
          label: i.label.trim(),
          shortLabel: i.shortLabel.trim() || i.label.trim(),
          description: i.description.trim(),
        })),
        score_labels: {
          1: starLabels[1].trim(),
          2: starLabels[2].trim(),
          3: starLabels[3].trim(),
          4: starLabels[4].trim(),
          5: starLabels[5].trim(),
        },
      };

      const res = await saveAppSettings(nextSettings);
      onUpdateSettings(nextSettings);
      setStatusMessage({
        type: 'success',
        text: res.savedToSupabase
          ? 'Isi pertanyaan evaluasi departemen, personal, dan deskripsi bintang 1–5 berhasil disimpan ke Supabase.'
          : 'Tersimpan di browser ini. Pastikan SQL Schema terbaru (kolom kustomisasi pada app_settings) sudah dijalankan di Supabase agar sinkron ke semua perangkat.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {statusMessage && (
        <div
          role="status"
          className={`rounded-2xl border p-4 flex items-center gap-3 text-sm ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : 'bg-red-50 border-red-200 text-red-950'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" aria-hidden="true" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Top Action Header */}
      <div className="bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display font-bold text-lg text-[#2D1A22] flex items-center gap-2">
            <FileEdit className="w-5 h-5 text-rose-600" aria-hidden="true" />
            <span>Kustomisasi Isi Form Evaluasi & Deskripsi Bintang</span>
          </h2>
          <p className="text-sm text-[#6B4A57]">
            Ubah teks pertanyaan dan keterangan indikator yang tampil saat responder mengisi
            evaluasi departemen, personal, maupun keterangan skala bintang 1–5.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-medium text-[#5C3D49] bg-white hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Kembalikan Bawaan</span>
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
          </button>
        </div>
      </div>

      {/* Star Rating Descriptions Editor */}
      <section className="bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h3 className="font-display font-bold text-base sm:text-lg text-[#2D1A22] flex items-center gap-2">
            <Star className="w-5 h-5 text-rose-500 fill-rose-500" aria-hidden="true" />
            <span>Deskripsi Setiap Bintang Penilaian (Skala 1–5)</span>
          </h3>
          <p className="text-xs sm:text-sm text-[#6B4A57]">
            Teks ini tampil langsung di samping ikon bintang saat responder memilih skor 1 sampai 5.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          {[1, 2, 3, 4, 5].map((star) => (
            <div
              key={star}
              className="bg-[#FFF9FA] border border-rose-100 rounded-xl p-3.5 space-y-2"
            >
              <div className="flex items-center gap-1 text-rose-500">
                {Array.from({ length: star }).map((_, idx) => (
                  <Star
                    key={idx}
                    className="w-3.5 h-3.5 fill-rose-500 text-rose-500"
                    aria-hidden="true"
                  />
                ))}
                <span className="ml-1 text-xs font-mono font-bold text-[#2D1A22] tabular-nums">
                  ({star}/5)
                </span>
              </div>
              <input
                type="text"
                value={starLabels[star] || ''}
                onChange={(e) => handleStarLabelChange(star, e.target.value)}
                aria-label={`Deskripsi bintang ${star}`}
                placeholder={`Keterangan bintang ${star}`}
                className="w-full min-h-[38px] rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs sm:text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Department & Personal Indicators Editors */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Department Indicators */}
        <section className="bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 space-y-4">
          <div className="space-y-1">
            <h3 className="font-display font-bold text-base sm:text-lg text-[#2D1A22] flex items-center gap-2">
              <Building2 className="w-5 h-5 text-rose-600" aria-hidden="true" />
              <span>Isi Evaluasi Departemen (5 Indikator)</span>
            </h3>
            <p className="text-xs sm:text-sm text-[#6B4A57]">
              Ditampilkan pada Tahap 2 saat responder menilai kinerja departemen.
            </p>
          </div>

          <div className="space-y-4">
            {deptIndicators.map((ind, idx) => (
              <div
                key={ind.key}
                className="bg-[#FFF9FA] border border-rose-100 rounded-xl p-4 space-y-2.5"
              >
                <div className="text-xs font-mono font-semibold text-rose-700">
                  Indikator Departemen #{idx + 1}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="block text-xs font-medium text-[#5C3D49]">
                      Judul Pertanyaan / Indikator
                    </label>
                    <input
                      type="text"
                      value={ind.label}
                      onChange={(e) => handleDeptChange(idx, 'label', e.target.value)}
                      className="w-full min-h-[38px] rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#5C3D49]">
                      Label Singkat Rekap
                    </label>
                    <input
                      type="text"
                      value={ind.shortLabel}
                      onChange={(e) => handleDeptChange(idx, 'shortLabel', e.target.value)}
                      className="w-full min-h-[38px] rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#5C3D49]">
                    Deskripsi Penjelasan Indikator
                  </label>
                  <textarea
                    rows={2}
                    value={ind.description}
                    onChange={(e) => handleDeptChange(idx, 'description', e.target.value)}
                    className="w-full rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs sm:text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Personal Indicators */}
        <section className="bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 space-y-4">
          <div className="space-y-1">
            <h3 className="font-display font-bold text-base sm:text-lg text-[#2D1A22] flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-rose-600" aria-hidden="true" />
              <span>Isi Evaluasi Personal (5 Indikator)</span>
            </h3>
            <p className="text-xs sm:text-sm text-[#6B4A57]">
              Ditampilkan pada Tahap 3 saat responder menilai setiap anggota pengurus.
            </p>
          </div>

          <div className="space-y-4">
            {personalIndicators.map((ind, idx) => (
              <div
                key={ind.key}
                className="bg-[#FFF9FA] border border-rose-100 rounded-xl p-4 space-y-2.5"
              >
                <div className="text-xs font-mono font-semibold text-rose-700">
                  Indikator Personal #{idx + 1}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="block text-xs font-medium text-[#5C3D49]">
                      Judul Pertanyaan / Indikator
                    </label>
                    <input
                      type="text"
                      value={ind.label}
                      onChange={(e) => handlePersonalChange(idx, 'label', e.target.value)}
                      className="w-full min-h-[38px] rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#5C3D49]">
                      Label Singkat Rekap
                    </label>
                    <input
                      type="text"
                      value={ind.shortLabel}
                      onChange={(e) => handlePersonalChange(idx, 'shortLabel', e.target.value)}
                      className="w-full min-h-[38px] rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#5C3D49]">
                    Deskripsi Penjelasan Indikator
                  </label>
                  <textarea
                    rows={2}
                    value={ind.description}
                    onChange={(e) => handlePersonalChange(idx, 'description', e.target.value)}
                    className="w-full rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs sm:text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </form>
  );
}
