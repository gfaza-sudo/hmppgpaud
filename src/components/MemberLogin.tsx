import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { UserCheck, Eye, EyeOff, AlertCircle, ShieldCheck, Lock } from 'lucide-react';
import type { Department, Member, MemberAccessRecord } from '../types';
import { fetchMemberAccessList, verifyMemberLogin } from '../lib/memberAuth';

interface MemberLoginProps {
  departments: Department[];
  members: Member[];
  onSuccess: (member: Member) => void;
  onCancel: () => void;
}

export function MemberLogin({
  departments,
  members,
  onSuccess,
  onCancel,
}: MemberLoginProps) {
  const [accessRecords, setAccessRecords] = useState<MemberAccessRecord[]>([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [tableMissing, setTableMissing] = useState(false);

  const [filterDeptId, setFilterDeptId] = useState<string>('all');
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
  }, []);

  const deptMap = useMemo(() => {
    const map: Record<string, Department> = {};
    departments.forEach((d) => {
      map[d.id] = d;
    });
    return map;
  }, [departments]);

  const registeredMembers = useMemo(() => {
    const allowedIds = new Set(
      accessRecords.filter((r) => r.is_active).map((r) => r.member_id)
    );
    return members
      .filter((m) => allowedIds.has(m.id))
      .filter((m) => filterDeptId === 'all' || m.department_id === filterDeptId)
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [members, accessRecords, filterDeptId]);

  useEffect(() => {
    if (registeredMembers.length === 0) {
      setSelectedMemberId('');
    } else if (!registeredMembers.some((m) => m.id === selectedMemberId)) {
      setSelectedMemberId(registeredMembers[0].id);
    }
  }, [registeredMembers, selectedMemberId]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedMemberId) {
      setError('Pilih nama anggota terdaftar terlebih dahulu.');
      return;
    }
    if (!password.trim()) {
      setError('Masukkan password Anda terlebih dahulu.');
      return;
    }

    setChecking(true);
    setError(null);
    try {
      const res = await verifyMemberLogin(selectedMemberId, password);
      if (res.ok) {
        const member = members.find((m) => m.id === selectedMemberId);
        if (member) {
          onSuccess(member);
        } else {
          setError('Data anggota tidak ditemukan.');
        }
      } else {
        setError(res.reason || 'Login gagal. Periksa kembali nama dan password Anda.');
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-6 sm:py-10">
      <div className="bg-white rounded-2xl border border-rose-100 p-6 sm:p-8 shadow-[0_10px_36px_-12px_rgba(225,29,72,0.12)] space-y-6">
        <div className="space-y-2 text-center">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <UserCheck className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="font-display font-bold text-2xl text-[#2D1A22]">
            Portal Perolehan Evaluasi
          </h1>
          <p className="text-sm text-[#6B4A57]">
            Masuk dengan akun anggota terdaftar untuk melihat rekap skor penilaian personal dan
            departemen Anda secara anonim.
          </p>
        </div>

        {loadingAccounts ? (
          <div className="py-8 text-center text-sm text-[#7E5A68]">
            Memuat daftar akun anggota terdaftar...
          </div>
        ) : tableMissing || accessRecords.filter((r) => r.is_active).length === 0 ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs sm:text-sm text-amber-950 flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                {tableMissing
                  ? 'Portal anggota belum diaktifkan oleh Admin pada database.'
                  : 'Belum ada anggota himpunan yang didaftarkan aksesnya oleh Admin. Hubungi pengurus/admin untuk mendapatkan akses dan password.'}
              </span>
            </div>
            <button
              type="button"
              onClick={onCancel}
              className="w-full min-h-[44px] rounded-xl text-sm font-medium text-[#5C3D49] bg-white hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer"
            >
              Kembali ke Halaman Evaluasi
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5 min-w-0">
              <label htmlFor="member-login-dept" className="block text-xs font-medium text-[#5C3D49]">
                Filter Departemen (Opsional)
              </label>
              <select
                id="member-login-dept"
                value={filterDeptId}
                onChange={(e) => setFilterDeptId(e.target.value)}
                className="w-full max-w-full min-w-0 min-h-[42px] rounded-xl border border-rose-200 bg-[#FFF9FA] px-3 py-2 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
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
              <label htmlFor="member-login-select" className="block text-sm font-medium text-[#2D1A22]">
                Nama Anggota Terdaftar
              </label>
              <select
                id="member-login-select"
                value={selectedMemberId}
                onChange={(e) => {
                  setSelectedMemberId(e.target.value);
                  if (error) setError(null);
                }}
                className="w-full max-w-full min-w-0 min-h-[44px] rounded-xl border border-rose-200 bg-[#FFF9FA] px-3 py-2 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
              >
                {registeredMembers.length === 0 ? (
                  <option value="">Tidak ada anggota terdaftar pada departemen ini</option>
                ) : (
                  registeredMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} — {m.position} ({deptMap[m.department_id]?.name || '—'})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="member-password" className="block text-sm font-medium text-[#2D1A22]">
                Password Anggota
              </label>
              <div className="relative">
                <input
                  id="member-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Masukkan password dari Admin"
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

            {error && (
              <div
                role="alert"
                className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs sm:text-sm text-red-900 flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={onCancel}
                className="w-full sm:w-1/3 min-h-[44px] rounded-xl text-sm font-medium text-[#5C3D49] bg-white hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={checking || !selectedMemberId}
                className="w-full sm:w-2/3 min-h-[44px] rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors cursor-pointer disabled:opacity-60"
              >
                {checking ? 'Memverifikasi...' : 'Lihat Perolehan Penilaian'}
              </button>
            </div>
          </form>
        )}

        <div className="bg-rose-50/70 border border-rose-200/80 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-rose-950 leading-relaxed">
          <ShieldCheck className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Identitas pemberi nilai tidak pernah ditampilkan pada portal ini. Data perolehan
            bersifat anonim dan sinkron langsung dengan rekapitulasi resmi.
          </span>
        </div>
      </div>
    </div>
  );
}
