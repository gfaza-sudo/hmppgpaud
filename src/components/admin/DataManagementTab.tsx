import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Download,
  Upload,
  Check,
  X,
  AlertCircle,
  CheckCircle2,
  Building2,
  Users,
  FileSpreadsheet,
} from 'lucide-react';
import type {
  CsvImportRow,
  Department,
  Member,
  SupabaseConnectionStatus,
} from '../../types';
import { diagnoseSupabaseError, supabase } from '../../lib/supabase';
import {
  downloadCsvFile,
  downloadTemplateCsv,
  parseMembersCsv,
  slugifyId,
} from '../../lib/csv';

interface DataManagementTabProps {
  connection: SupabaseConnectionStatus;
  departments: Department[];
  members: Member[];
  onSyncMasterData: (nextDepartments: Department[], nextMembers: Member[]) => void;
  onRefresh: () => Promise<void>;
}

export function DataManagementTab({
  connection,
  departments,
  members,
  onSyncMasterData,
  onRefresh,
}: DataManagementTabProps) {
  // Add-new Department form state
  const [deptName, setDeptName] = useState('');
  const [deptDesc, setDeptDesc] = useState('');
  const [savingDept, setSavingDept] = useState(false);

  // Inline Edit Department state (triggered by pencil icon)
  const [editingDeptId, setEditingDeptId] = useState<string | null>(null);
  const [editDeptName, setEditDeptName] = useState('');
  const [editDeptDesc, setEditDeptDesc] = useState('');
  const [updatingDept, setUpdatingDept] = useState(false);

  // Add-new Member form state
  const [memberName, setMemberName] = useState('');
  const [memberPosition, setMemberPosition] = useState('');
  const [memberDeptId, setMemberDeptId] = useState(departments[0]?.id || '');
  const [savingMember, setSavingMember] = useState(false);
  const [memberFilterDept, setMemberFilterDept] = useState<string>('all');

  // Inline Edit Member state (triggered by pencil icon)
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [editMemberName, setEditMemberName] = useState('');
  const [editMemberDeptId, setEditMemberDeptId] = useState('');
  const [editMemberPosition, setEditMemberPosition] = useState('');
  const [updatingMember, setUpdatingMember] = useState(false);

  // Delete all confirmation state
  const [confirmDeleteAllStep, setConfirmDeleteAllStep] = useState<
    'idle' | 'confirm'
  >('idle');
  const [deletingAll, setDeletingAll] = useState(false);

  useEffect(() => {
    if (departments.length === 0) {
      setMemberDeptId('');
    } else if (!departments.some((d) => d.id === memberDeptId)) {
      setMemberDeptId(departments[0].id);
    }
  }, [departments, memberDeptId]);

  // CSV Import state
  const [csvPreview, setCsvPreview] = useState<CsvImportRow[]>([]);
  const [csvError, setCsvError] = useState<string | null>(null);
  const [csvFileName, setCsvFileName] = useState<string | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [importingCsv, setImportingCsv] = useState(false);

  // Shared feedback banner
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Delete confirmation inline state
  const [confirmDeleteDeptId, setConfirmDeleteDeptId] = useState<string | null>(null);
  const [confirmDeleteMemberId, setConfirmDeleteMemberId] = useState<string | null>(null);

  const deptMap = departments.reduce<Record<string, Department>>((acc, d) => {
    acc[d.id] = d;
    return acc;
  }, {});

  const handleExportCurrentCsv = () => {
    const rows: Array<Array<string>> = [];
    const membersByDept = new Map<string, Member[]>();
    members.forEach((m) => {
      const list = membersByDept.get(m.department_id) || [];
      list.push(m);
      membersByDept.set(m.department_id, list);
    });

    departments.forEach((d) => {
      const list = membersByDept.get(d.id) || [];
      list.forEach((m) => {
        rows.push([d.name, m.name, m.position]);
      });
    });

    downloadCsvFile(
      'data_departemen_anggota_hmp_pgpaud.csv',
      ['nama_departemen', 'nama_anggota', 'jabatan'],
      rows
    );
  };

  const handleAddDepartment = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = deptName.trim();
    if (!cleanName) {
      setFeedbackBanner({ type: 'error', text: 'Nama departemen wajib diisi.' });
      return;
    }

    const duplicate = departments.find(
      (d) => d.name.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (duplicate) {
      setFeedbackBanner({
        type: 'error',
        text: `Departemen "${cleanName}" sudah terdaftar.`,
      });
      return;
    }

    setSavingDept(true);
    setFeedbackBanner(null);
    try {
      const newId = slugifyId('dept', cleanName);
      const newDept: Department = {
        id: newId,
        name: cleanName,
        description: deptDesc.trim(),
      };
      const { error } = await supabase.from('departments').insert(newDept);
      if (error) throw error;

      onSyncMasterData(
        [...departments, newDept].sort((a, b) => a.name.localeCompare(b.name)),
        members
      );
      setMemberDeptId(newId);
      setDeptName('');
      setDeptDesc('');
      setFeedbackBanner({
        type: 'success',
        text: `Departemen "${cleanName}" berhasil ditambahkan.`,
      });
      await onRefresh();
    } catch (err) {
      const diag = diagnoseSupabaseError(err);
      setFeedbackBanner({
        type: 'error',
        text: diag.detail ? `${diag.message} ${diag.detail}` : diag.message,
      });
    } finally {
      setSavingDept(false);
    }
  };

  const startEditDept = (dept: Department) => {
    setConfirmDeleteDeptId(null);
    setEditingDeptId(dept.id);
    setEditDeptName(dept.name);
    setEditDeptDesc(dept.description || '');
    setFeedbackBanner(null);
  };

  const cancelEditDept = () => {
    setEditingDeptId(null);
    setEditDeptName('');
    setEditDeptDesc('');
  };

  const handleSaveEditDept = async (id: string) => {
    const cleanName = editDeptName.trim();
    if (!cleanName) {
      setFeedbackBanner({ type: 'error', text: 'Nama departemen tidak boleh kosong.' });
      return;
    }

    const duplicate = departments.find(
      (d) => d.id !== id && d.name.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (duplicate) {
      setFeedbackBanner({
        type: 'error',
        text: `Nama departemen "${cleanName}" sudah digunakan.`,
      });
      return;
    }

    setUpdatingDept(true);
    setFeedbackBanner(null);
    try {
      const cleanDesc = editDeptDesc.trim();
      const { error } = await supabase
        .from('departments')
        .update({ name: cleanName, description: cleanDesc })
        .eq('id', id);
      if (error) throw error;

      const nextDepts = departments
        .map((d) => (d.id === id ? { ...d, name: cleanName, description: cleanDesc } : d))
        .sort((a, b) => a.name.localeCompare(b.name));
      onSyncMasterData(nextDepts, members);
      setEditingDeptId(null);
      setFeedbackBanner({
        type: 'success',
        text: `Departemen "${cleanName}" berhasil diperbarui.`,
      });
      await onRefresh();
    } catch (err) {
      const diag = diagnoseSupabaseError(err);
      setFeedbackBanner({
        type: 'error',
        text: diag.detail ? `${diag.message} ${diag.detail}` : diag.message,
      });
    } finally {
      setUpdatingDept(false);
    }
  };

  const handleDeleteDept = async (id: string) => {
    setFeedbackBanner(null);
    try {
      const { error } = await supabase.from('departments').delete().eq('id', id);
      if (error) throw error;
      setConfirmDeleteDeptId(null);
      if (editingDeptId === id) cancelEditDept();
      onSyncMasterData(
        departments.filter((d) => d.id !== id),
        members.filter((m) => m.department_id !== id)
      );
      setFeedbackBanner({
        type: 'success',
        text: 'Departemen beserta anggota terkait berhasil dihapus.',
      });
      await onRefresh();
    } catch (err) {
      const diag = diagnoseSupabaseError(err);
      setFeedbackBanner({
        type: 'error',
        text: diag.detail ? `${diag.message} ${diag.detail}` : diag.message,
      });
    }
  };

  const handleAddMember = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = memberName.trim();
    const cleanPosition = memberPosition.trim();
    const targetDeptId = memberDeptId || departments[0]?.id;

    if (!cleanName || !cleanPosition || !targetDeptId) {
      setFeedbackBanner({
        type: 'error',
        text: 'Nama anggota, departemen, dan jabatan wajib diisi.',
      });
      return;
    }

    setSavingMember(true);
    setFeedbackBanner(null);
    try {
      const newMem: Member = {
        id: slugifyId('mem', cleanName),
        department_id: targetDeptId,
        name: cleanName,
        position: cleanPosition,
      };
      const { error } = await supabase.from('members').insert(newMem);
      if (error) throw error;

      onSyncMasterData(
        departments,
        [...members, newMem].sort((a, b) => a.name.localeCompare(b.name))
      );
      setMemberName('');
      setMemberPosition('');
      setFeedbackBanner({
        type: 'success',
        text: `Anggota "${cleanName}" berhasil ditambahkan.`,
      });
      await onRefresh();
    } catch (err) {
      const diag = diagnoseSupabaseError(err);
      setFeedbackBanner({
        type: 'error',
        text: diag.detail ? `${diag.message} ${diag.detail}` : diag.message,
      });
    } finally {
      setSavingMember(false);
    }
  };

  const startEditMember = (member: Member) => {
    setConfirmDeleteMemberId(null);
    setEditingMemberId(member.id);
    setEditMemberName(member.name);
    setEditMemberDeptId(member.department_id);
    setEditMemberPosition(member.position);
    setFeedbackBanner(null);
  };

  const cancelEditMember = () => {
    setEditingMemberId(null);
    setEditMemberName('');
    setEditMemberDeptId('');
    setEditMemberPosition('');
  };

  const handleSaveEditMember = async (id: string) => {
    const cleanName = editMemberName.trim();
    const cleanPosition = editMemberPosition.trim();
    const targetDeptId = editMemberDeptId || departments[0]?.id;

    if (!cleanName || !cleanPosition || !targetDeptId) {
      setFeedbackBanner({
        type: 'error',
        text: 'Nama lengkap, departemen, dan jabatan anggota tidak boleh kosong.',
      });
      return;
    }

    setUpdatingMember(true);
    setFeedbackBanner(null);
    try {
      const { error } = await supabase
        .from('members')
        .update({
          name: cleanName,
          position: cleanPosition,
          department_id: targetDeptId,
        })
        .eq('id', id);
      if (error) throw error;

      const nextMembers = members
        .map((m) =>
          m.id === id
            ? { ...m, name: cleanName, position: cleanPosition, department_id: targetDeptId }
            : m
        )
        .sort((a, b) => a.name.localeCompare(b.name));
      onSyncMasterData(departments, nextMembers);
      setEditingMemberId(null);
      setFeedbackBanner({
        type: 'success',
        text: `Data anggota "${cleanName}" berhasil diperbarui.`,
      });
      await onRefresh();
    } catch (err) {
      const diag = diagnoseSupabaseError(err);
      setFeedbackBanner({
        type: 'error',
        text: diag.detail ? `${diag.message} ${diag.detail}` : diag.message,
      });
    } finally {
      setUpdatingMember(false);
    }
  };

  const handleDeleteMember = async (id: string) => {
    setFeedbackBanner(null);
    try {
      const { error } = await supabase.from('members').delete().eq('id', id);
      if (error) throw error;
      setConfirmDeleteMemberId(null);
      if (editingMemberId === id) cancelEditMember();
      onSyncMasterData(
        departments,
        members.filter((m) => m.id !== id)
      );
      setFeedbackBanner({ type: 'success', text: 'Anggota berhasil dihapus.' });
      await onRefresh();
    } catch (err) {
      const diag = diagnoseSupabaseError(err);
      setFeedbackBanner({
        type: 'error',
        text: diag.detail ? `${diag.message} ${diag.detail}` : diag.message,
      });
    }
  };

  const handleDeleteAllMasterData = async () => {
    setDeletingAll(true);
    setFeedbackBanner(null);
    try {
      const { error: delMemErr } = await supabase
        .from('members')
        .delete()
        .neq('id', '__none__');
      if (delMemErr) throw delMemErr;

      const { error: delDeptErr } = await supabase
        .from('departments')
        .delete()
        .neq('id', '__none__');
      if (delDeptErr) throw delDeptErr;

      cancelEditDept();
      cancelEditMember();
      setConfirmDeleteAllStep('idle');
      setMemberFilterDept('all');
      onSyncMasterData([], []);
      setFeedbackBanner({
        type: 'success',
        text: 'Seluruh data departemen dan data personal anggota berhasil dihapus.',
      });
      await onRefresh();
    } catch (err) {
      const diag = diagnoseSupabaseError(err);
      setFeedbackBanner({
        type: 'error',
        text: diag.detail ? `${diag.message} ${diag.detail}` : diag.message,
      });
    } finally {
      setDeletingAll(false);
    }
  };

  const handleCsvFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFileName(file.name);
    setCsvError(null);
    setCsvPreview([]);

    try {
      const text = await file.text();
      const parsed = parseMembersCsv(text);
      if (parsed.headerError) {
        setCsvError(parsed.headerError);
        return;
      }
      if (parsed.rows.length === 0) {
        setCsvError('Tidak ditemukan baris data pada file CSV.');
        return;
      }
      setCsvPreview(parsed.rows);
    } catch {
      setCsvError('Gagal membaca file CSV. Pastikan file berformat UTF-8 yang valid.');
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirmCsvImport = async () => {
    const validRows = csvPreview.filter((r) => r.valid);
    if (validRows.length === 0) {
      setCsvError('Tidak ada baris valid untuk diimpor.');
      return;
    }

    setImportingCsv(true);
    setFeedbackBanner(null);
    try {
      let resultingDepts: Department[] = [];
      let resultingMembers: Member[] = [];

      if (importMode === 'replace') {
        const { error: delMemErr } = await supabase
          .from('members')
          .delete()
          .neq('id', '__none__');
        if (delMemErr) throw delMemErr;

        const { error: delDeptErr } = await supabase
          .from('departments')
          .delete()
          .neq('id', '__none__');
        if (delDeptErr) throw delDeptErr;

        const uniqueDeptMap = new Map<string, Department>();
        validRows.forEach((row) => {
          const cleanDept = row.nama_departemen.trim();
          const lower = cleanDept.toLowerCase();
          if (!uniqueDeptMap.has(lower)) {
            uniqueDeptMap.set(lower, {
              id: slugifyId('dept', cleanDept),
              name: cleanDept,
              description: '',
            });
          }
        });

        const deptsToInsert = Array.from(uniqueDeptMap.values());
        const { error: deptInsertErr } = await supabase
          .from('departments')
          .insert(deptsToInsert);
        if (deptInsertErr) throw deptInsertErr;

        const memberDedup = new Map<string, Member>();
        validRows.forEach((row) => {
          const dept = uniqueDeptMap.get(row.nama_departemen.trim().toLowerCase())!;
          const cleanMem = row.nama_anggota.trim();
          const cleanPos = row.jabatan.trim();
          const key = `${dept.id}::${cleanMem.toLowerCase()}`;
          memberDedup.set(key, {
            id: memberDedup.get(key)?.id || slugifyId('mem', cleanMem),
            department_id: dept.id,
            name: cleanMem,
            position: cleanPos,
          });
        });

        const membersToInsert = Array.from(memberDedup.values());
        const { error: memInsertErr } = await supabase
          .from('members')
          .insert(membersToInsert);
        if (memInsertErr) throw memInsertErr;

        resultingDepts = deptsToInsert.sort((a, b) => a.name.localeCompare(b.name));
        resultingMembers = membersToInsert.sort((a, b) => a.name.localeCompare(b.name));
      } else {
        const existingByLowerName = new Map<string, Department>();
        departments.forEach((d) => existingByLowerName.set(d.name.trim().toLowerCase(), d));

        const uniqueNewDepts: Department[] = [];
        const deptIdLookup = new Map<string, string>();
        existingByLowerName.forEach((d, lower) => deptIdLookup.set(lower, d.id));

        validRows.forEach((row) => {
          const cleanDept = row.nama_departemen.trim();
          const lower = cleanDept.toLowerCase();
          if (!deptIdLookup.has(lower)) {
            const newDept: Department = {
              id: slugifyId('dept', cleanDept),
              name: cleanDept,
              description: '',
            };
            deptIdLookup.set(lower, newDept.id);
            uniqueNewDepts.push(newDept);
          }
        });

        if (uniqueNewDepts.length > 0) {
          const { error: deptInsertErr } = await supabase
            .from('departments')
            .insert(uniqueNewDepts);
          if (deptInsertErr) throw deptInsertErr;
        }

        const existingMemberMap = new Map<string, Member>();
        members.forEach((m) =>
          existingMemberMap.set(`${m.department_id}::${m.name.trim().toLowerCase()}`, m)
        );

        const membersToInsertMap = new Map<string, Member>();
        const membersToUpdate: Member[] = [];

        validRows.forEach((row) => {
          const lowerDept = row.nama_departemen.trim().toLowerCase();
          const deptId = deptIdLookup.get(lowerDept)!;
          const cleanName = row.nama_anggota.trim();
          const cleanPos = row.jabatan.trim();
          const key = `${deptId}::${cleanName.toLowerCase()}`;

          const existing = existingMemberMap.get(key);
          if (existing) {
            if (existing.position !== cleanPos) {
              membersToUpdate.push({
                ...existing,
                name: cleanName,
                position: cleanPos,
              });
            }
          } else {
            membersToInsertMap.set(key, {
              id: membersToInsertMap.get(key)?.id || slugifyId('mem', cleanName),
              department_id: deptId,
              name: cleanName,
              position: cleanPos,
            });
          }
        });

        const membersToInsert = Array.from(membersToInsertMap.values());
        if (membersToInsert.length > 0) {
          const { error: memInsertErr } = await supabase
            .from('members')
            .insert(membersToInsert);
          if (memInsertErr) throw memInsertErr;
        }

        for (const mem of membersToUpdate) {
          const { error: memUpdErr } = await supabase
            .from('members')
            .update({ position: mem.position, name: mem.name })
            .eq('id', mem.id);
          if (memUpdErr) throw memUpdErr;
        }

        const updatedMap = new Map(membersToUpdate.map((m) => [m.id, m]));
        resultingDepts = [...departments, ...uniqueNewDepts].sort((a, b) =>
          a.name.localeCompare(b.name)
        );
        resultingMembers = [
          ...members.map((m) => updatedMap.get(m.id) || m),
          ...membersToInsert,
        ].sort((a, b) => a.name.localeCompare(b.name));
      }

      onSyncMasterData(resultingDepts, resultingMembers);
      setMemberFilterDept('all');
      setCsvPreview([]);
      setCsvFileName(null);
      setFeedbackBanner({
        type: 'success',
        text:
          importMode === 'replace'
            ? `Berhasil mengganti data menjadi ${resultingDepts.length} departemen dan ${resultingMembers.length} anggota sesuai file CSV.`
            : `Berhasil menyinkronkan CSV: kini tersedia ${resultingDepts.length} departemen dan ${resultingMembers.length} anggota pada tampilan.`,
      });

      await onRefresh();
    } catch (err) {
      const diag = diagnoseSupabaseError(err);
      setFeedbackBanner({
        type: 'error',
        text: diag.detail ? `${diag.message} ${diag.detail}` : diag.message,
      });
    } finally {
      setImportingCsv(false);
    }
  };

  const filteredMembers =
    memberFilterDept === 'all'
      ? members
      : members.filter((m) => m.department_id === memberFilterDept);

  const validCsvCount = csvPreview.filter((r) => r.valid).length;
  const groupedCsvDeptCount = new Set(
    csvPreview.filter((r) => r.valid).map((r) => r.nama_departemen.trim().toLowerCase())
  ).size;

  const isDatabaseReady = connection.status === 'connected';

  return (
    <div className="space-y-6">
      {!isDatabaseReady && connection.status !== 'checking' && (
        <div
          role="alert"
          className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs sm:text-sm text-amber-950 flex items-start gap-3"
        >
          <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong>Database belum siap menerima penyimpanan:</strong> {connection.message}{' '}
            Silakan ikuti 3 langkah cepat pada banner kuning di atas (Salin SQL Schema → Buka
            Supabase SQL Editor → Run) agar seluruh fitur tambah, edit, hapus, dan import CSV
            langsung aktif.
          </div>
        </div>
      )}

      {feedbackBanner && (
        <div
          role="status"
          className={`rounded-2xl border p-4 flex items-center justify-between gap-3 text-sm ${
            feedbackBanner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : 'bg-red-50 border-red-200 text-red-950'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedbackBanner.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
            )}
            <span>{feedbackBanner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            aria-label="Tutup notifikasi"
            className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* CSV Import, Export & Delete-All Action Bar */}
      <section className="bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 space-y-4 overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <h2 className="font-display font-bold text-lg text-[#2D1A22] flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-rose-600 shrink-0" aria-hidden="true" />
              <span>Import, Export &amp; Manajemen Massal (CSV)</span>
            </h2>
            <p className="text-sm text-[#6B4A57]">
              Unggah file <code className="font-mono text-xs">.csv</code> dengan kolom{' '}
              <code className="font-mono text-xs break-all">nama_departemen,nama_anggota,jabatan</code>.
              Setelah disimpan, daftar Departemen dan Data Personal Anggota langsung terbarui.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto min-w-0">
            <button
              type="button"
              onClick={downloadTemplateCsv}
              className="max-w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-medium text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer whitespace-normal sm:whitespace-nowrap text-center"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Template CSV</span>
            </button>

            {members.length > 0 && (
              <button
                type="button"
                onClick={handleExportCurrentCsv}
                className="max-w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-medium text-[#2D1A22] bg-white hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer whitespace-normal sm:whitespace-nowrap text-center"
              >
                <Download className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />
                <span>Export Data Saat Ini</span>
              </button>
            )}

            <label className="max-w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors cursor-pointer whitespace-normal sm:whitespace-nowrap text-center">
              <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Import CSV</span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvFileChange}
                className="sr-only"
              />
            </label>

            {(departments.length > 0 || members.length > 0) &&
              confirmDeleteAllStep === 'idle' && (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteAllStep('confirm')}
                  className="max-w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 transition-colors cursor-pointer whitespace-normal sm:whitespace-nowrap text-center"
                >
                  <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Hapus Semua Departemen &amp; Anggota</span>
                </button>
              )}
          </div>
        </div>

        {confirmDeleteAllStep === 'confirm' && (
          <div
            role="alert"
            className="rounded-xl bg-red-50 border border-red-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <p className="text-xs sm:text-sm font-medium text-red-950">
              Yakin ingin menghapus seluruh{' '}
              <strong className="tabular-nums">{departments.length} departemen</strong> dan{' '}
              <strong className="tabular-nums">{members.length} anggota</strong> beserta respon
              evaluasinya dari Supabase?
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleDeleteAllMasterData}
                disabled={deletingAll}
                className="px-4 py-2 min-h-[38px] rounded-xl text-xs font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {deletingAll ? 'Menghapus...' : 'Ya, Hapus Semua'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteAllStep('idle')}
                disabled={deletingAll}
                className="px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-medium text-[#2D1A22] bg-white border border-rose-200 hover:bg-rose-50 cursor-pointer whitespace-nowrap"
              >
                Batal
              </button>
            </div>
          </div>
        )}

        {csvError && (
          <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-900 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{csvError}</span>
          </div>
        )}

        {csvPreview.length > 0 && (
          <div className="border-t border-rose-100 pt-4 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="space-y-2">
                <div className="text-sm text-[#2D1A22]">
                  <span className="font-semibold">Pratinjau Import:</span> {csvFileName} ·{' '}
                  <span className="tabular-nums font-medium">{validCsvCount} baris valid</span>{' '}
                  dari <span className="tabular-nums">{csvPreview.length}</span> baris ·{' '}
                  <span className="tabular-nums">{groupedCsvDeptCount} departemen unik</span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-medium text-[#5C3D49]">Mode Import:</span>
                  <button
                    type="button"
                    onClick={() => setImportMode('merge')}
                    className={`px-3 py-1.5 rounded-lg border font-medium cursor-pointer transition-colors ${
                      importMode === 'merge'
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-white text-[#5C3D49] border-rose-200 hover:bg-rose-50'
                    }`}
                  >
                    Gabung & Perbarui Data
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportMode('replace')}
                    className={`px-3 py-1.5 rounded-lg border font-medium cursor-pointer transition-colors ${
                      importMode === 'replace'
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-white text-[#5C3D49] border-rose-200 hover:bg-rose-50'
                    }`}
                  >
                    Ganti Semua Sesuai CSV
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setCsvPreview([]);
                    setCsvFileName(null);
                  }}
                  className="px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-medium text-[#5C3D49] border border-rose-200 hover:bg-rose-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCsvImport}
                  disabled={importingCsv || validCsvCount === 0}
                  className="px-4 py-2 min-h-[38px] rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                >
                  {importingCsv ? 'Menyimpan...' : `Simpan & Terapkan (${validCsvCount} Data)`}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto border border-rose-100 rounded-xl max-h-72">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-rose-50 text-[#2D1A22] font-semibold sticky top-0">
                  <tr>
                    <th className="px-4 py-2.5">#</th>
                    <th className="px-4 py-2.5">Nama Departemen</th>
                    <th className="px-4 py-2.5">Nama Anggota</th>
                    <th className="px-4 py-2.5">Jabatan</th>
                    <th className="px-4 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rose-100">
                  {csvPreview.map((row, idx) => (
                    <tr key={idx} className={row.valid ? 'bg-white' : 'bg-red-50/50'}>
                      <td className="px-4 py-2 font-mono tabular-nums text-[#7E5A68]">{idx + 1}</td>
                      <td className="px-4 py-2 font-medium">{row.nama_departemen || '—'}</td>
                      <td className="px-4 py-2">{row.nama_anggota || '—'}</td>
                      <td className="px-4 py-2">{row.jabatan || '—'}</td>
                      <td className="px-4 py-2">
                        {row.valid ? (
                          <span className="text-emerald-700 font-medium">Siap Impor</span>
                        ) : (
                          <span className="text-red-700 font-medium">{row.error}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Two-Column Management: Departments & Members */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Departments CRUD */}
        <section className="lg:col-span-5 bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display font-bold text-lg text-[#2D1A22] flex items-center gap-2">
              <Building2 className="w-5 h-5 text-rose-600" aria-hidden="true" />
              <span>Data Departemen</span>
            </h2>
            <span className="text-xs font-mono tabular-nums text-[#7E5A68]">
              {departments.length} total
            </span>
          </div>

          <form
            onSubmit={handleAddDepartment}
            className="space-y-3 bg-[#FFF9FA] p-4 rounded-xl border border-rose-100"
          >
            <div className="text-xs font-semibold text-rose-800">Tambah Departemen Baru</div>
            <input
              type="text"
              value={deptName}
              onChange={(e) => setDeptName(e.target.value)}
              placeholder="Nama Departemen (mis. PSDM)"
              className="w-full min-h-[40px] rounded-xl border border-rose-200 bg-white px-3 py-2 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
            <textarea
              rows={2}
              value={deptDesc}
              onChange={(e) => setDeptDesc(e.target.value)}
              placeholder="Deskripsi singkat tugas departemen (opsional)"
              className="w-full rounded-xl border border-rose-200 bg-white px-3 py-2 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
            <button
              type="submit"
              disabled={savingDept}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{savingDept ? 'Menyimpan...' : 'Tambah Departemen'}</span>
            </button>
          </form>

          <div className="divide-y divide-rose-100">
            {departments.length === 0 ? (
              <p className="text-sm text-[#7E5A68] py-4 text-center">Belum ada departemen.</p>
            ) : (
              departments.map((dept) => {
                const isEditing = editingDeptId === dept.id;
                return (
                  <div key={dept.id} className="py-3">
                    {isEditing ? (
                      <div className="bg-rose-50/70 border border-rose-200 rounded-xl p-3 space-y-2.5">
                        <div className="text-xs font-semibold text-rose-800">
                          Edit Departemen
                        </div>
                        <input
                          type="text"
                          autoFocus
                          value={editDeptName}
                          onChange={(e) => setEditDeptName(e.target.value)}
                          placeholder="Nama Departemen"
                          className="w-full min-h-[38px] rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                        />
                        <textarea
                          rows={2}
                          value={editDeptDesc}
                          onChange={(e) => setEditDeptDesc(e.target.value)}
                          placeholder="Deskripsi departemen (opsional)"
                          className="w-full rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs sm:text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleSaveEditDept(dept.id)}
                            disabled={updatingDept}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{updatingDept ? 'Menyimpan...' : 'Simpan'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={cancelEditDept}
                            disabled={updatingDept}
                            className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium text-[#5C3D49] bg-white border border-rose-200 hover:bg-rose-50 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Batal</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-[#2D1A22]">{dept.name}</p>
                          {dept.description && (
                            <p className="text-xs text-[#6B4A57] line-clamp-2 mt-0.5">
                              {dept.description}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {confirmDeleteDeptId === dept.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleDeleteDept(dept.id)}
                                aria-label={`Konfirmasi hapus ${dept.name}`}
                                className="p-2 rounded-lg bg-red-600 text-white hover:bg-red-700 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteDeptId(null)}
                                aria-label="Batal hapus"
                                className="p-2 rounded-lg bg-rose-100 text-[#2D1A22] hover:bg-rose-200 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => startEditDept(dept)}
                                aria-label={`Edit ${dept.name}`}
                                title={`Edit ${dept.name}`}
                                className="p-2 rounded-lg text-[#6B4A57] hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                              >
                                <Pencil className="w-4 h-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteDeptId(dept.id)}
                                aria-label={`Hapus ${dept.name}`}
                                title={`Hapus ${dept.name}`}
                                className="p-2 rounded-lg text-[#6B4A57] hover:bg-red-50 hover:text-red-700 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Members CRUD */}
        <section className="lg:col-span-7 bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 space-y-5 overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display font-bold text-lg text-[#2D1A22] flex items-center gap-2 min-w-0">
              <Users className="w-5 h-5 text-rose-600 shrink-0" aria-hidden="true" />
              <span>Data Personal Anggota ({filteredMembers.length})</span>
            </h2>
            <select
              value={memberFilterDept}
              onChange={(e) => setMemberFilterDept(e.target.value)}
              aria-label="Filter anggota berdasarkan departemen"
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

          <form
            onSubmit={handleAddMember}
            className="space-y-3 bg-[#FFF9FA] p-4 rounded-xl border border-rose-100"
          >
            <div className="text-xs font-semibold text-rose-800">Tambah Anggota Baru</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                placeholder="Nama Lengkap Anggota"
                className="w-full max-w-full min-w-0 min-h-[40px] rounded-xl border border-rose-200 bg-white px-3 py-2 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
              <select
                value={memberDeptId || departments[0]?.id || ''}
                onChange={(e) => setMemberDeptId(e.target.value)}
                className="w-full max-w-full min-w-0 min-h-[40px] rounded-xl border border-rose-200 bg-white px-3 py-2 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
              >
                {departments.length === 0 ? (
                  <option value="">Buat departemen dulu</option>
                ) : (
                  departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))
                )}
              </select>
              <input
                type="text"
                value={memberPosition}
                onChange={(e) => setMemberPosition(e.target.value)}
                placeholder="Jabatan (mis. Staf Ahli)"
                className="w-full max-w-full min-w-0 min-h-[40px] rounded-xl border border-rose-200 bg-white px-3 py-2 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
            <button
              type="submit"
              disabled={savingMember || departments.length === 0}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{savingMember ? 'Menyimpan...' : 'Tambah Anggota'}</span>
            </button>
          </form>

          <div className="overflow-x-auto border border-rose-100 rounded-xl">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-rose-50 text-[#2D1A22] font-semibold">
                <tr>
                  <th className="px-4 py-2.5">Nama Lengkap</th>
                  <th className="px-4 py-2.5">Departemen</th>
                  <th className="px-4 py-2.5">Jabatan</th>
                  <th className="px-4 py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rose-100">
                {filteredMembers.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-[#7E5A68]">
                      Belum ada anggota terdaftar.
                    </td>
                  </tr>
                ) : (
                  filteredMembers.map((member) => {
                    const isEditing = editingMemberId === member.id;
                    return isEditing ? (
                      <tr key={member.id} className="bg-rose-50/70">
                        <td className="px-3 py-2.5">
                          <input
                            type="text"
                            autoFocus
                            value={editMemberName}
                            onChange={(e) => setEditMemberName(e.target.value)}
                            aria-label="Edit nama anggota"
                            className="w-full min-w-[140px] min-h-[36px] rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-xs sm:text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                          />
                        </td>
                        <td className="px-3 py-2.5">
                          <select
                            value={editMemberDeptId}
                            onChange={(e) => setEditMemberDeptId(e.target.value)}
                            aria-label="Edit departemen anggota"
                            className="w-full min-w-[140px] min-h-[36px] rounded-lg border border-rose-300 bg-white px-2 py-1 text-xs sm:text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                          >
                            {departments.map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-3 py-2.5">
                          <input
                            type="text"
                            value={editMemberPosition}
                            onChange={(e) => setEditMemberPosition(e.target.value)}
                            aria-label="Edit jabatan anggota"
                            className="w-full min-w-[120px] min-h-[36px] rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-xs sm:text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                          />
                        </td>
                        <td className="px-3 py-2.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleSaveEditMember(member.id)}
                              disabled={updatingMember}
                              aria-label="Simpan perubahan anggota"
                              title="Simpan"
                              className="p-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={cancelEditMember}
                              disabled={updatingMember}
                              aria-label="Batal edit anggota"
                              title="Batal"
                              className="p-2 rounded-lg bg-white border border-rose-200 text-[#2D1A22] hover:bg-rose-50 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      <tr key={member.id} className="hover:bg-rose-50/30">
                        <td className="px-4 py-2.5 font-medium text-[#2D1A22]">{member.name}</td>
                        <td className="px-4 py-2.5 text-[#5C3D49]">
                          {deptMap[member.department_id]?.name || '—'}
                        </td>
                        <td className="px-4 py-2.5 text-[#5C3D49]">{member.position}</td>
                        <td className="px-4 py-2.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            {confirmDeleteMemberId === member.id ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteMember(member.id)}
                                  aria-label={`Konfirmasi hapus ${member.name}`}
                                  className="p-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700 cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteMemberId(null)}
                                  aria-label="Batal hapus"
                                  className="p-1.5 rounded-lg bg-rose-100 text-[#2D1A22] hover:bg-rose-200 cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => startEditMember(member)}
                                  aria-label={`Edit ${member.name}`}
                                  title={`Edit ${member.name}`}
                                  className="p-1.5 rounded-lg text-[#6B4A57] hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteMemberId(member.id)}
                                  aria-label={`Hapus ${member.name}`}
                                  title={`Hapus ${member.name}`}
                                  className="p-1.5 rounded-lg text-[#6B4A57] hover:bg-red-50 hover:text-red-700 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
