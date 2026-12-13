import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Database,
  Sparkles,
  Trash2,
  Copy,
  Check,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  ImagePlus,
  KeyRound,
  Save,
  ExternalLink,
  Image as ImageIcon,
  RotateCcw,
} from 'lucide-react';
import { SAMPLE_HMP_DATA } from '../../lib/constants';
import { SUPABASE_SCHEMA_SQL } from '../../lib/schemaSql';
import { SUPABASE_URL, diagnoseSupabaseError, supabase } from '../../lib/supabase';
import { updateAdminPassword } from '../../lib/auth';
import {
  DEFAULT_HERO_IMAGE_URL,
  DEFAULT_THANKYOU_IMAGE_URL,
  saveAppSettings,
} from '../../lib/settings';
import { getSupabaseSqlEditorUrl } from '../SupabaseStatusBanner';
import type { AppSettings, Department, Member, SupabaseConnectionStatus } from '../../types';

interface SettingsTabProps {
  connection: SupabaseConnectionStatus;
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  departments: Department[];
  members: Member[];
  deptEvalCount: number;
  personalEvalCount: number;
  onRefresh: () => Promise<void>;
}

function resizeLogoFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (file.type === 'image/svg+xml') {
        if (dataUrl.length > 150_000) {
          reject(new Error('Ukuran file SVG terlalu besar (maksimal 150 KB).'));
          return;
        }
        resolve(dataUrl);
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('File bukan gambar yang valid.'));
      img.onload = () => {
        const maxSide = 256;
        const scale = Math.min(maxSide / img.width, maxSide / img.height, 1);
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas browser tidak tersedia.'));
          return;
        }
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

function resizeBannerFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (file.type === 'image/svg+xml') {
        if (dataUrl.length > 200_000) {
          reject(new Error('Ukuran file SVG terlalu besar (maksimal 200 KB).'));
          return;
        }
        resolve(dataUrl);
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('File bukan gambar yang valid.'));
      img.onload = () => {
        const maxSide = 960;
        const scale = Math.min(maxSide / img.width, maxSide / img.height, 1);
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas browser tidak tersedia.'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function SettingsTab({
  connection,
  settings,
  onUpdateSettings,
  departments,
  members,
  deptEvalCount,
  personalEvalCount,
  onRefresh,
}: SettingsTabProps) {
  // Branding & Period state
  const [orgName, setOrgName] = useState(settings.org_name);
  const [period, setPeriod] = useState(settings.period);
  const [logoUrl, setLogoUrl] = useState(settings.logo_url);
  const [savingBranding, setSavingBranding] = useState(false);

  // Evaluation display images state
  const [heroImgUrl, setHeroImgUrl] = useState(settings.hero_image_url);
  const [thankyouImgUrl, setThankyouImgUrl] = useState(settings.thankyou_image_url);
  const [savingImages, setSavingImages] = useState(false);

  useEffect(() => {
    setOrgName(settings.org_name);
    setPeriod(settings.period);
    setLogoUrl(settings.logo_url);
    setHeroImgUrl(settings.hero_image_url);
    setThankyouImgUrl(settings.thankyou_image_url);
  }, [settings]);

  // Password change state
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  // Dummy data & reset state
  const [seeding, setSeeding] = useState(false);
  const [resetStep, setResetStep] = useState<'idle' | 'confirm-1' | 'confirm-2'>('idle');
  const [resetPhrase, setResetPhrase] = useState('');
  const [resetting, setResetting] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [showSql, setShowSql] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMessage(null);
    try {
      const resized = await resizeLogoFileToDataUrl(file);
      setLogoUrl(resized);
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal memproses gambar logo.',
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveBranding = async (e: FormEvent) => {
    e.preventDefault();
    if (!orgName.trim() || !period.trim()) {
      setStatusMessage({
        type: 'error',
        text: 'Nama himpunan dan periode kepengurusan wajib diisi.',
      });
      return;
    }

    setSavingBranding(true);
    setStatusMessage(null);
    try {
      const next: AppSettings = {
        ...settings,
        org_name: orgName.trim(),
        period: period.trim(),
        logo_url: logoUrl.trim(),
      };
      const result = await saveAppSettings(next);
      onUpdateSettings(next);
      setStatusMessage({
        type: 'success',
        text: result.savedToSupabase
          ? 'Logo himpunan, nama organisasi, dan periode berhasil disimpan ke Supabase.'
          : 'Pengaturan disimpan di browser ini. Jalankan SQL Schema (app_settings) di Supabase agar tersinkron ke semua perangkat.',
      });
    } finally {
      setSavingBranding(false);
    }
  };

  const handleDisplayImageUpload = async (
    target: 'hero' | 'thankyou',
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMessage(null);
    try {
      const resized = await resizeBannerFileToDataUrl(file);
      if (target === 'hero') {
        setHeroImgUrl(resized);
      } else {
        setThankyouImgUrl(resized);
      }
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal memproses gambar tampilan.',
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveDisplayImages = async (e: FormEvent) => {
    e.preventDefault();
    setSavingImages(true);
    setStatusMessage(null);
    try {
      const next: AppSettings = {
        ...settings,
        hero_image_url: heroImgUrl.trim(),
        thankyou_image_url: thankyouImgUrl.trim(),
      };
      const result = await saveAppSettings(next);
      onUpdateSettings(next);
      setStatusMessage({
        type: 'success',
        text: result.savedToSupabase
          ? 'Gambar tampilan evaluasi berhasil disimpan ke Supabase dan langsung tampil ke responder.'
          : 'Gambar tampilan disimpan di browser ini. Pastikan SQL Schema terbaru (kolom hero_image_url & thankyou_image_url) sudah dijalankan di Supabase agar sinkron ke semua perangkat.',
      });
    } finally {
      setSavingImages(false);
    }
  };

  const handleSavePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentPw || !newPw || !confirmPw) {
      setStatusMessage({
        type: 'error',
        text: 'Lengkapi password saat ini, password baru, dan konfirmasi password.',
      });
      return;
    }
    if (newPw !== confirmPw) {
      setStatusMessage({
        type: 'error',
        text: 'Konfirmasi password baru tidak cocok.',
      });
      return;
    }

    setSavingPw(true);
    setStatusMessage(null);
    try {
      const res = await updateAdminPassword(currentPw, newPw, {
        org_name: orgName.trim() || settings.org_name,
        period: period.trim() || settings.period,
        logo_url: logoUrl.trim(),
      });
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      setStatusMessage({
        type: 'success',
        text: res.savedToSupabase
          ? 'Password admin berhasil diperbarui dan tersimpan aman (hash SHA-256) di Supabase.'
          : 'Password admin diperbarui di browser ini. Jalankan SQL Schema (app_settings) di Supabase agar berlaku di semua perangkat.',
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal memperbarui password admin.',
      });
    } finally {
      setSavingPw(false);
    }
  };

  const handleLoadDummyData = async () => {
    setSeeding(true);
    setStatusMessage(null);
    try {
      const existingDeptNames = new Set(departments.map((d) => d.name.trim().toLowerCase()));
      const existingMemberKeys = new Set(
        members.map((m) => `${m.department_id}::${m.name.trim().toLowerCase()}`)
      );

      const newDepts = SAMPLE_HMP_DATA.filter(
        (d) => !existingDeptNames.has(d.name.trim().toLowerCase())
      ).map((d) => ({
        id: d.id,
        name: d.name,
        description: d.description,
      }));

      if (newDepts.length > 0) {
        const { error: deptErr } = await supabase.from('departments').upsert(newDepts);
        if (deptErr) throw deptErr;
      }

      const { data: latestDepts, error: fetchErr } = await supabase
        .from('departments')
        .select('id, name');
      if (fetchErr) throw fetchErr;

      const deptIdByLowerName = new Map<string, string>();
      (latestDepts || []).forEach((d) =>
        deptIdByLowerName.set(d.name.trim().toLowerCase(), d.id)
      );

      const newMembers: Array<{
        id: string;
        department_id: string;
        name: string;
        position: string;
      }> = [];

      SAMPLE_HMP_DATA.forEach((sampleDept) => {
        const targetDeptId =
          deptIdByLowerName.get(sampleDept.name.trim().toLowerCase()) || sampleDept.id;
        sampleDept.members.forEach((m) => {
          const key = `${targetDeptId}::${m.name.trim().toLowerCase()}`;
          if (!existingMemberKeys.has(key)) {
            newMembers.push({
              id: m.id,
              department_id: targetDeptId,
              name: m.name,
              position: m.position,
            });
          }
        });
      });

      if (newMembers.length > 0) {
        const { error: memErr } = await supabase.from('members').upsert(newMembers);
        if (memErr) throw memErr;
      }

      setStatusMessage({
        type: 'success',
        text:
          newDepts.length === 0 && newMembers.length === 0
            ? 'Seluruh data contoh HMP PG-PAUD UNESA sudah tersedia di database.'
            : `Berhasil memuat ${newDepts.length} departemen dan ${newMembers.length} anggota contoh HMP PG-PAUD UNESA.`,
      });
      await onRefresh();
    } catch (err) {
      const diag = diagnoseSupabaseError(err);
      setStatusMessage({
        type: 'error',
        text: diag.detail ? `${diag.message} ${diag.detail}` : diag.message,
      });
    } finally {
      setSeeding(false);
    }
  };

  const handleResetEvaluations = async () => {
    if (resetPhrase.trim().toUpperCase() !== 'RESET EVALUASI') {
      setStatusMessage({
        type: 'error',
        text: 'Ketik kata konfirmasi "RESET EVALUASI" dengan benar untuk melanjutkan.',
      });
      return;
    }

    setResetting(true);
    setStatusMessage(null);
    try {
      const { error: deptErr } = await supabase
        .from('department_evaluations')
        .delete()
        .neq('department_id', '__none__');
      if (deptErr) throw deptErr;

      const { error: persErr } = await supabase
        .from('personal_evaluations')
        .delete()
        .neq('member_id', '__none__');
      if (persErr) throw persErr;

      setResetStep('idle');
      setResetPhrase('');
      setStatusMessage({
        type: 'success',
        text: 'Seluruh data skor dan masukan evaluasi berhasil direset. Data departemen & anggota tetap aman.',
      });
      await onRefresh();
    } catch (err) {
      const diag = diagnoseSupabaseError(err);
      setStatusMessage({
        type: 'error',
        text: diag.detail ? `${diag.message} ${diag.detail}` : diag.message,
      });
    } finally {
      setResetting(false);
    }
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SCHEMA_SQL);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2500);
    } catch {
      setShowSql(true);
    }
  };

  return (
    <div className="space-y-6">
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

      {/* Identity: Logo Himpunan & Edit Periode */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSaveBranding}
          className="lg:col-span-7 bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 space-y-5"
        >
          <div className="space-y-1">
            <h2 className="font-display font-bold text-lg text-[#2D1A22] flex items-center gap-2">
              <ImagePlus className="w-5 h-5 text-rose-600" aria-hidden="true" />
              <span>Logo Himpunan & Periode Kepengurusan</span>
            </h2>
            <p className="text-sm text-[#6B4A57]">
              Ubah logo, nama himpunan, atau periode evaluasi yang tampil di seluruh halaman
              pengguna dan admin.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 bg-[#FFF9FA] border border-rose-100 rounded-xl p-4">
            <div className="w-16 h-16 rounded-2xl bg-white border border-rose-200 flex items-center justify-center overflow-hidden shrink-0">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt="Pratinjau logo himpunan"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain p-1"
                />
              ) : (
                <span className="font-display font-bold text-lg text-rose-600">HP</span>
              )}
            </div>

            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors cursor-pointer">
                  <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Unggah Logo (PNG/JPG/SVG)</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={handleLogoUpload}
                    className="sr-only"
                  />
                </label>
                {logoUrl && (
                  <button
                    type="button"
                    onClick={() => setLogoUrl('')}
                    className="px-3 py-2 min-h-[38px] rounded-xl text-xs font-medium text-[#5C3D49] bg-white hover:bg-rose-50 border border-rose-200 cursor-pointer"
                  >
                    Hapus Logo
                  </button>
                )}
              </div>
              <input
                type="url"
                value={logoUrl.startsWith('data:') ? '' : logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="Atau tempel tautan URL gambar logo (https://...)"
                className="w-full min-h-[38px] rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs sm:text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="org-name-input" className="block text-xs font-semibold text-[#2D1A22]">
                Nama Himpunan / Organisasi
              </label>
              <input
                id="org-name-input"
                type="text"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="HMP PG-PAUD UNESA"
                className="w-full min-h-[42px] rounded-xl border border-rose-200 bg-[#FFF9FA] px-3.5 py-2 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="period-input" className="block text-xs font-semibold text-[#2D1A22]">
                Periode Kepengurusan
              </label>
              <input
                id="period-input"
                type="text"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                placeholder="2025–2026"
                className="w-full min-h-[42px] rounded-xl border border-rose-200 bg-[#FFF9FA] px-3.5 py-2 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingBranding}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>{savingBranding ? 'Menyimpan...' : 'Simpan Logo & Periode'}</span>
          </button>
        </form>

        {/* Edit Admin Password */}
        <form
          onSubmit={handleSavePassword}
          className="lg:col-span-5 bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 space-y-4"
        >
          <div className="space-y-1">
            <h2 className="font-display font-bold text-lg text-[#2D1A22] flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-rose-600" aria-hidden="true" />
              <span>Edit Password Admin</span>
            </h2>
            <p className="text-sm text-[#6B4A57]">
              Perbarui password akses Dashboard Admin. Password disimpan dalam bentuk hash SHA-256.
            </p>
          </div>

          <div className="space-y-3">
            <div className="space-y-1">
              <label htmlFor="current-pw" className="block text-xs font-semibold text-[#2D1A22]">
                Password Saat Ini
              </label>
              <input
                id="current-pw"
                type="password"
                value={currentPw}
                onChange={(e) => setCurrentPw(e.target.value)}
                placeholder="Masukkan password saat ini"
                className="w-full min-h-[40px] rounded-xl border border-rose-200 bg-[#FFF9FA] px-3.5 py-2 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="new-pw" className="block text-xs font-semibold text-[#2D1A22]">
                Password Baru (min. 6 karakter)
              </label>
              <input
                id="new-pw"
                type="password"
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                placeholder="Password baru"
                className="w-full min-h-[40px] rounded-xl border border-rose-200 bg-[#FFF9FA] px-3.5 py-2 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="confirm-pw" className="block text-xs font-semibold text-[#2D1A22]">
                Konfirmasi Password Baru
              </label>
              <input
                id="confirm-pw"
                type="password"
                value={confirmPw}
                onChange={(e) => setConfirmPw(e.target.value)}
                placeholder="Ulangi password baru"
                className="w-full min-h-[40px] rounded-xl border border-rose-200 bg-[#FFF9FA] px-3.5 py-2 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingPw}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors cursor-pointer disabled:opacity-50"
          >
            <KeyRound className="w-4 h-4" aria-hidden="true" />
            <span>{savingPw ? 'Memperbarui...' : 'Perbarui Password Admin'}</span>
          </button>
        </form>
      </div>

      {/* Custom Evaluation Display Images */}
      <form
        onSubmit={handleSaveDisplayImages}
        className="bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display font-bold text-lg text-[#2D1A22] flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-rose-600" aria-hidden="true" />
              <span>Gambar Tampilan Halaman Evaluasi</span>
            </h2>
            <p className="text-sm text-[#6B4A57]">
              Atur gambar ilustrasi pada halaman sambutan awal evaluasi maupun halaman selesai
              mengisi evaluasi.
            </p>
          </div>

          <button
            type="submit"
            disabled={savingImages}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>{savingImages ? 'Menyimpan...' : 'Simpan Gambar Tampilan'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Hero Evaluation Image */}
          <div className="bg-[#FFF9FA] border border-rose-100 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-semibold text-sm text-[#2D1A22]">
                Gambar Halaman Awal Evaluasi
              </h3>
              {heroImgUrl && (
                <button
                  type="button"
                  onClick={() => setHeroImgUrl('')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 hover:text-rose-900 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Gunakan Bawaan</span>
                </button>
              )}
            </div>

            <div className="w-full h-44 rounded-xl bg-white border border-rose-200 overflow-hidden flex items-center justify-center">
              <img
                src={heroImgUrl || DEFAULT_HERO_IMAGE_URL}
                alt="Pratinjau gambar halaman awal evaluasi"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors cursor-pointer">
                <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Unggah Gambar</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={(e) => handleDisplayImageUpload('hero', e)}
                  className="sr-only"
                />
              </label>
              <span className="text-xs text-[#7E5A68]">
                {heroImgUrl ? 'Gambar kustom aktif' : 'Menggunakan gambar bawaan'}
              </span>
            </div>

            <input
              type="url"
              value={heroImgUrl.startsWith('data:') ? '' : heroImgUrl}
              onChange={(e) => setHeroImgUrl(e.target.value)}
              placeholder="Atau tempel tautan URL gambar (https://...)"
              aria-label="URL gambar halaman awal evaluasi"
              className="w-full min-h-[38px] rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs sm:text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          {/* Thank You Evaluation Image */}
          <div className="bg-[#FFF9FA] border border-rose-100 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-semibold text-sm text-[#2D1A22]">
                Gambar Halaman Selesai Evaluasi
              </h3>
              {thankyouImgUrl && (
                <button
                  type="button"
                  onClick={() => setThankyouImgUrl('')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 hover:text-rose-900 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Gunakan Bawaan</span>
                </button>
              )}
            </div>

            <div className="w-full h-44 rounded-xl bg-white border border-rose-200 overflow-hidden flex items-center justify-center">
              <img
                src={thankyouImgUrl || DEFAULT_THANKYOU_IMAGE_URL}
                alt="Pratinjau gambar halaman selesai evaluasi"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors cursor-pointer">
                <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Unggah Gambar</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={(e) => handleDisplayImageUpload('thankyou', e)}
                  className="sr-only"
                />
              </label>
              <span className="text-xs text-[#7E5A68]">
                {thankyouImgUrl ? 'Gambar kustom aktif' : 'Menggunakan gambar bawaan'}
              </span>
            </div>

            <input
              type="url"
              value={thankyouImgUrl.startsWith('data:') ? '' : thankyouImgUrl}
              onChange={(e) => setThankyouImgUrl(e.target.value)}
              placeholder="Atau tempel tautan URL gambar (https://...)"
              aria-label="URL gambar halaman selesai evaluasi"
              className="w-full min-h-[38px] rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs sm:text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>
        </div>
      </form>

      {/* Dummy Data Loader */}
      <section className="bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display font-bold text-lg text-[#2D1A22] flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-rose-600" aria-hidden="true" />
              <span>Muat Data Contoh (Dummy Data)</span>
            </h2>
            <p className="text-sm text-[#6B4A57] max-w-2xl">
              Isi database dengan 6 departemen contoh {settings.org_name} (BPH, PSDM, Kominfo,
              Sosmas, Diklat, Mikat) beserta 20 anggota pengurus jika database masih kosong.
            </p>
          </div>

          <button
            type="button"
            onClick={handleLoadDummyData}
            disabled={seeding || connection.status !== 'connected'}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>{seeding ? 'Memuat Data...' : 'Muat Data Contoh HMP PG-PAUD'}</span>
          </button>
        </div>
      </section>

      {/* Supabase Connection & SQL Schema */}
      <section className="bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display font-bold text-lg text-[#2D1A22] flex items-center gap-2">
              <Database className="w-5 h-5 text-rose-600" aria-hidden="true" />
              <span>Koneksi Supabase & SQL Schema</span>
            </h2>
            <p className="text-xs sm:text-sm text-[#6B4A57]">
              Endpoint aktif: <code className="font-mono text-xs">{SUPABASE_URL}</code> · Status:{' '}
              <span
                className={
                  connection.status === 'connected'
                    ? 'font-semibold text-emerald-700'
                    : 'font-semibold text-amber-700'
                }
              >
                {connection.message}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopySql}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-medium text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
            >
              {copiedSql ? (
                <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
              ) : (
                <Copy className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{copiedSql ? 'SQL Tersalin' : 'Salin SQL Schema'}</span>
            </button>
            {getSupabaseSqlEditorUrl() && (
              <a
                href={getSupabaseSqlEditorUrl()!}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 transition-colors"
              >
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
                <span>Buka SQL Editor</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => setShowSql((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-medium text-[#2D1A22] bg-white hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer"
            >
              <span>{showSql ? 'Sembunyikan SQL' : 'Lihat SQL Schema'}</span>
            </button>
          </div>
        </div>

        {showSql && (
          <pre className="bg-[#2D1A22] text-rose-50 text-xs font-mono p-4 rounded-xl overflow-x-auto max-h-80 leading-relaxed">
            {SUPABASE_SCHEMA_SQL}
          </pre>
        )}
      </section>

      {/* Danger Zone: Reset Evaluations with Double Confirmation */}
      <section className="bg-red-50/40 rounded-2xl border border-red-200 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display font-bold text-lg text-red-950 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600" aria-hidden="true" />
              <span>Reset Data Evaluasi Masuk</span>
            </h2>
            <p className="text-sm text-red-900/90">
              Menghapus seluruh{' '}
              <span className="font-mono tabular-nums font-semibold">{deptEvalCount}</span> respon
              departemen dan{' '}
              <span className="font-mono tabular-nums font-semibold">{personalEvalCount}</span>{' '}
              respon personal secara permanen. Daftar departemen dan anggota tidak dihapus.
            </p>
          </div>

          {resetStep === 'idle' && (
            <button
              type="button"
              onClick={() => setResetStep('confirm-1')}
              disabled={deptEvalCount === 0 && personalEvalCount === 0}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold text-white bg-red-600 hover:bg-red-700 transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>Reset Data Evaluasi</span>
            </button>
          )}
        </div>

        {resetStep === 'confirm-1' && (
          <div className="bg-white rounded-xl border border-red-200 p-4 space-y-3">
            <p className="text-sm font-semibold text-red-950">
              Konfirmasi Tahap 1: Apakah Anda yakin ingin menghapus semua hasil evaluasi periode
              ini? Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setResetStep('confirm-2')}
                className="px-4 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold text-white bg-red-600 hover:bg-red-700 cursor-pointer"
              >
                Ya, Lanjutkan ke Konfirmasi Akhir
              </button>
              <button
                type="button"
                onClick={() => setResetStep('idle')}
                className="px-4 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-medium text-[#2D1A22] border border-rose-200 hover:bg-rose-50 cursor-pointer"
              >
                Batalkan
              </button>
            </div>
          </div>
        )}

        {resetStep === 'confirm-2' && (
          <div className="bg-white rounded-xl border border-red-300 p-4 space-y-3">
            <p className="text-sm font-semibold text-red-950">
              Konfirmasi Tahap 2 (Terakhir): Ketik{' '}
              <code className="font-mono bg-red-50 px-1.5 py-0.5 rounded">RESET EVALUASI</code> di
              bawah ini untuk menghapus seluruh respon evaluasi.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={resetPhrase}
                onChange={(e) => setResetPhrase(e.target.value)}
                placeholder="Ketik RESET EVALUASI"
                className="flex-1 min-h-[42px] rounded-xl border border-red-200 px-3.5 py-2 text-sm font-mono text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-red-500"
              />
              <button
                type="button"
                onClick={handleResetEvaluations}
                disabled={resetting}
                className="px-5 py-2 min-h-[42px] rounded-xl text-sm font-semibold text-white bg-red-700 hover:bg-red-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {resetting ? 'Menghapus...' : 'Hapus Permanen Sekarang'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setResetStep('idle');
                  setResetPhrase('');
                }}
                className="px-4 py-2 min-h-[42px] rounded-xl text-sm font-medium text-[#2D1A22] border border-rose-200 hover:bg-rose-50 cursor-pointer"
              >
                Batal
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
