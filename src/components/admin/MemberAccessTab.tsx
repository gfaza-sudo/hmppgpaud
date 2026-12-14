import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  KeyRound,
  UserPlus,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Trash2,
  Pencil,
  X,
  ExternalLink,
  Search,
  RefreshCw,
  Wand2,
  ShieldCheck,
  Download,
  Upload,
} from 'lucide-react';
import type { Department, Member, MemberAccessCsvRow, MemberAccessRecord } from '../../types';
import {
  deleteAllMemberAccess,
  deleteMemberAccess,
  fetchMemberAccessList,
  toggleMemberAccessStatus,
  upsertMemberAccess,
  upsertMemberAccessBulk,
} from '../../lib/memberAuth';
import { downloadMemberAccessTemplateCsv, parseMemberAccessCsv, slugifyId } from '../../lib/csv';
import { MEMBER_ACCESS_TABLE_SQL } from '../../lib/schemaSql';
import { diagnoseSupabaseError, supabase } from '../../lib/supabase';
import { getSupabaseSqlEditorUrl } from '../SupabaseStatusBanner';

interface MemberAccessTabProps {
  departments: Department[];
  members: Member[];
  onSyncMasterData: (nextDepartments: Department[], nextMembers: Member[]) => void;
  onRefresh: () => Promise<void>;
}

function generateReadablePassword(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let suffix = '';
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const buf = new Uint8Array(6);
    window.crypto.getRandomValues(buf);
    for (let i = 0; i < buf.length; i++) {
      suffix += chars[buf[i] % chars.length];
    }
  } else {
    suffix = Math.random().toString(36).slice(2, 8);
  }
  return `paud-${suffix}`;
}

export function MemberAccessTab({
  departments,
  members,
  onSyncMasterData,
  onRefresh,
}: MemberAccessTabProps) {
  const [records, setRecords] = useState<MemberAccessRecord[]>([]);
  const [tableMissing, setTableMissing] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [copiedSql, setCopiedSql] = useState(false);

  // Add mode: new member + password vs existing member
  const [addMode, setAddMode] = useState<'new' | 'existing'>('new');

  // New Member + Password form state
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberDeptChoice, setNewMemberDeptChoice] = useState<string>(
    departments[0]?.id || '__new__'
  );
  const [newDeptNameInput, setNewDeptNameInput] = useState('');
  const [newMemberPosition, setNewMemberPosition] = useState('');
  const [newMemberPassword, setNewMemberPassword] = useState('');
  const [showNewMemberPw, setShowNewMemberPw] = useState(false);

  // Existing Member access form state
  const [filterDeptId, setFilterDeptId] = useState<string>('all');
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [showNewPw, setShowNewPw] = useState(false);

  const [savingAccess, setSavingAccess] = useState(false);
  const [copiedGeneratedPw, setCopiedGeneratedPw] = useState(false);

  // Search & inline password edit
  const [searchQuery, setSearchQuery] = useState('');
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [editPassword, setEditPassword] = useState('');
  const [showEditPw, setShowEditPw] = useState(false);
  const [updatingPw, setUpdatingPw] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteAllOpen, setConfirmDeleteAllOpen] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);

  // CSV Template & Bulk Import
  const [csvPreview, setCsvPreview] = useState<MemberAccessCsvRow[]>([]);
  const [csvError, setCsvError] = useState<string | null>(null);
  const [csvFileName, setCsvFileName] = useState<string | null>(null);
  const [importingCsv, setImportingCsv] = useState(false);
  const [showCsvPasswords, setShowCsvPasswords] = useState(false);

  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const loadAccessList = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = await fetchMemberAccessList();
      setRecords(res.records);
      setTableMissing(res.tableMissing);
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadAccessList();
  }, [loadAccessList]);

  useEffect(() => {
    if (departments.length === 0) {
      setNewMemberDeptChoice('__new__');
    } else if (
      newMemberDeptChoice !== '__new__' &&
      !departments.some((d) => d.id === newMemberDeptChoice)
    ) {
      setNewMemberDeptChoice(departments[0].id);
    }
  }, [departments, newMemberDeptChoice]);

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

  const registeredMemberIds = useMemo(
    () => new Set(records.map((r) => r.member_id)),
    [records]
  );

  const unregisteredMembers = useMemo(() => {
    return members.filter((m) => {
      if (registeredMemberIds.has(m.id)) return false;
      if (filterDeptId !== 'all' && m.department_id !== filterDeptId) return false;
      return true;
    });
  }, [members, registeredMemberIds, filterDeptId]);

  useEffect(() => {
    if (unregisteredMembers.length === 0) {
      setSelectedMemberId('');
    } else if (!unregisteredMembers.some((m) => m.id === selectedMemberId)) {
      setSelectedMemberId(unregisteredMembers[0].id);
    }
  }, [unregisteredMembers, selectedMemberId]);

  const registeredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records
      .map((rec) => {
        const mem = memberMap[rec.member_id];
        if (!mem) return null;
        const deptName = deptMap[mem.department_id]?.name || '—';
        return {
          ...rec,
          member: mem,
          deptName,
        };
      })
      .filter((row): row is NonNullable<typeof row> => Boolean(row))
      .filter((row) => {
        if (!q) return true;
        return (
          row.member.name.toLowerCase().includes(q) ||
          row.member.position.toLowerCase().includes(q) ||
          row.deptName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.member.name.localeCompare(b.member.name));
  }, [records, memberMap, deptMap, searchQuery]);

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(MEMBER_ACCESS_TABLE_SQL);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleGeneratePassword = (target: 'new' | 'existing') => {
    const generated = generateReadablePassword();
    if (target === 'new') {
      setNewMemberPassword(generated);
      setShowNewMemberPw(true);
    } else {
      setNewPassword(generated);
      setShowNewPw(true);
    }
  };

  const handleCopyPasswordInput = async (pw: string) => {
    if (!pw) return;
    try {
      await navigator.clipboard.writeText(pw);
      setCopiedGeneratedPw(true);
      setTimeout(() => setCopiedGeneratedPw(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleAddNewMemberWithAccess = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = newMemberName.trim();
    const cleanPos = newMemberPosition.trim();
    const cleanNewDept = newDeptNameInput.trim();

    if (!cleanName) {
      setStatusBanner({ type: 'error', text: 'Nama lengkap anggota wajib diisi.' });
      return;
    }
    if (newMemberDeptChoice === '__new__' && !cleanNewDept) {
      setStatusBanner({ type: 'error', text: 'Nama departemen baru wajib diisi.' });
      return;
    }
    if (!cleanPos) {
      setStatusBanner({ type: 'error', text: 'Jabatan anggota wajib diisi.' });
      return;
    }
    if (newMemberPassword.trim().length < 6) {
      setStatusBanner({
        type: 'error',
        text: 'Password anggota minimal harus terdiri dari 6 karakter.',
      });
      return;
    }

    setSavingAccess(true);
    setStatusBanner(null);
    try {
      let nextDepts = [...departments];
      let targetDeptId = newMemberDeptChoice;

      if (newMemberDeptChoice === '__new__') {
        const existingDept = departments.find(
          (d) => d.name.trim().toLowerCase() === cleanNewDept.toLowerCase()
        );
        if (existingDept) {
          targetDeptId = existingDept.id;
        } else {
          const createdDept: Department = {
            id: slugifyId('dept', cleanNewDept),
            name: cleanNewDept,
            description: '',
          };
          const { error: deptErr } = await supabase.from('departments').insert(createdDept);
          if (deptErr) throw deptErr;
          targetDeptId = createdDept.id;
          nextDepts = [...nextDepts, createdDept].sort((a, b) => a.name.localeCompare(b.name));
        }
      }

      let nextMembers = [...members];
      const existingMember = members.find(
        (m) =>
          m.department_id === targetDeptId &&
          m.name.trim().toLowerCase() === cleanName.toLowerCase()
      );
      let targetMemberId: string;

      if (existingMember) {
        targetMemberId = existingMember.id;
        if (existingMember.position !== cleanPos || existingMember.name !== cleanName) {
          const { error: updErr } = await supabase
            .from('members')
            .update({ name: cleanName, position: cleanPos })
            .eq('id', existingMember.id);
          if (updErr) throw updErr;
          nextMembers = nextMembers.map((m) =>
            m.id === existingMember.id ? { ...m, name: cleanName, position: cleanPos } : m
          );
        }
      } else {
        const createdMember: Member = {
          id: slugifyId('mem', cleanName),
          department_id: targetDeptId,
          name: cleanName,
          position: cleanPos,
        };
        const { error: memErr } = await supabase.from('members').insert(createdMember);
        if (memErr) throw memErr;
        targetMemberId = createdMember.id;
        nextMembers = [...nextMembers, createdMember].sort((a, b) => a.name.localeCompare(b.name));
      }

      const saved = await upsertMemberAccess(targetMemberId, newMemberPassword, true);
      setRecords((prev) => [saved, ...prev.filter((r) => r.member_id !== saved.member_id)]);
      onSyncMasterData(nextDepts, nextMembers);

      setNewMemberName('');
      setNewDeptNameInput('');
      setNewMemberPosition('');
      setNewMemberPassword('');
      setShowNewMemberPw(false);
      setStatusBanner({
        type: 'success',
        text: `Anggota "${cleanName}" beserta password loginnya berhasil disimpan ke Supabase.`,
      });
      await onRefresh();
    } catch (err) {
      const diag = diagnoseSupabaseError(err);
      setStatusBanner({
        type: 'error',
        text:
          err instanceof Error && !('code' in err)
            ? err.message
            : diag.detail
              ? `${diag.message} ${diag.detail}`
              : diag.message,
      });
    } finally {
      setSavingAccess(false);
    }
  };

  const handleAddAccessExisting = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedMemberId) {
      setStatusBanner({
        type: 'error',
        text: 'Pilih anggota himpunan yang ingin diberikan akses terlebih dahulu.',
      });
      return;
    }
    if (newPassword.trim().length < 6) {
      setStatusBanner({
        type: 'error',
        text: 'Password anggota minimal harus terdiri dari 6 karakter.',
      });
      return;
    }

    setSavingAccess(true);
    setStatusBanner(null);
    try {
      const saved = await upsertMemberAccess(selectedMemberId, newPassword, true);
      const mem = memberMap[selectedMemberId];
      setRecords((prev) => [saved, ...prev.filter((r) => r.member_id !== saved.member_id)]);
      setNewPassword('');
      setShowNewPw(false);
      setStatusBanner({
        type: 'success',
        text: `Akses & password untuk ${mem?.name || 'anggota'} berhasil disimpan ke Supabase.`,
      });
    } catch (err) {
      setStatusBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menyimpan akses anggota.',
      });
    } finally {
      setSavingAccess(false);
    }
  };

  const handleSaveNewPassword = async (memberId: string) => {
    if (editPassword.trim().length < 6) {
      setStatusBanner({
        type: 'error',
        text: 'Password baru minimal harus terdiri dari 6 karakter.',
      });
      return;
    }
    setUpdatingPw(true);
    setStatusBanner(null);
    try {
      const existing = records.find((r) => r.member_id === memberId);
      const saved = await upsertMemberAccess(
        memberId,
        editPassword,
        existing ? existing.is_active : true
      );
      setRecords((prev) => prev.map((r) => (r.member_id === memberId ? saved : r)));
      setEditingMemberId(null);
      setEditPassword('');
      setShowEditPw(false);
      setStatusBanner({
        type: 'success',
        text: `Password baru untuk ${memberMap[memberId]?.name || 'anggota'} berhasil diperbarui.`,
      });
    } catch (err) {
      setStatusBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal memperbarui password anggota.',
      });
    } finally {
      setUpdatingPw(false);
    }
  };

  const handleToggleStatus = async (memberId: string, nextActive: boolean) => {
    setStatusBanner(null);
    try {
      await toggleMemberAccessStatus(memberId, nextActive);
      setRecords((prev) =>
        prev.map((r) => (r.member_id === memberId ? { ...r, is_active: nextActive } : r))
      );
      setStatusBanner({
        type: 'success',
        text: `Akses ${memberMap[memberId]?.name || 'anggota'} berhasil ${
          nextActive ? 'diaktifkan' : 'dinonaktifkan'
        }.`,
      });
    } catch (err) {
      setStatusBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal mengubah status akses anggota.',
      });
    }
  };

  const handleDeleteAccess = async (memberId: string) => {
    setStatusBanner(null);
    try {
      await deleteMemberAccess(memberId);
      setRecords((prev) => prev.filter((r) => r.member_id !== memberId));
      setConfirmDeleteId(null);
      if (editingMemberId === memberId) {
        setEditingMemberId(null);
        setEditPassword('');
      }
      setStatusBanner({
        type: 'success',
        text: `Akses login untuk ${memberMap[memberId]?.name || 'anggota'} telah dicabut.`,
      });
    } catch (err) {
      setStatusBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menghapus akses anggota.',
      });
    }
  };

  const handleDeleteAllAccessOnly = async () => {
    setDeletingAll(true);
    setStatusBanner(null);
    try {
      const removedCount = records.length;
      if (!tableMissing) {
        await deleteAllMemberAccess();
      }
      setRecords([]);
      setConfirmDeleteId(null);
      setConfirmDeleteAllOpen(false);
      setEditingMemberId(null);
      setEditPassword('');
      setStatusBanner({
        type: 'success',
        text: `Berhasil menghapus seluruh ${removedCount} data akses & password login anggota yang tersimpan.`,
      });
      await onRefresh();
    } catch (err) {
      setStatusBanner({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Gagal menghapus seluruh data akses anggota.',
      });
    } finally {
      setDeletingAll(false);
    }
  };

  const handleDeleteAllAccessAndMasterData = async () => {
    setDeletingAll(true);
    setStatusBanner(null);
    try {
      const removedAccessCount = records.length;
      const removedMembersCount = members.length;
      const removedDeptsCount = departments.length;

      if (!tableMissing) {
        await deleteAllMemberAccess();
      }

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

      setRecords([]);
      setConfirmDeleteId(null);
      setConfirmDeleteAllOpen(false);
      setEditingMemberId(null);
      setEditPassword('');
      setCsvPreview([]);
      setCsvFileName(null);
      setFilterDeptId('all');
      onSyncMasterData([], []);

      setStatusBanner({
        type: 'success',
        text: `Seluruh data tersimpan berhasil dihapus (${removedAccessCount} akses login, ${removedMembersCount} anggota, dan ${removedDeptsCount} departemen).`,
      });
      await onRefresh();
    } catch (err) {
      const diag = diagnoseSupabaseError(err);
      setStatusBanner({
        type: 'error',
        text:
          err instanceof Error && !('code' in err)
            ? err.message
            : diag.detail
              ? `${diag.message} ${diag.detail}`
              : diag.message,
      });
    } finally {
      setDeletingAll(false);
    }
  };

  const handleDownloadAccessTemplate = () => {
    downloadMemberAccessTemplateCsv(departments, members);
  };

  const handleAccessCsvFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFileName(file.name);
    setCsvError(null);
    setCsvPreview([]);
    setStatusBanner(null);

    try {
      const text = await file.text();
      const parsed = parseMemberAccessCsv(text, departments, members, registeredMemberIds);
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

  const handleConfirmAccessCsvImport = async () => {
    const validRows = csvPreview.filter((r) => r.valid);
    if (validRows.length === 0) {
      setCsvError('Tidak ada baris valid untuk diimpor.');
      return;
    }

    setImportingCsv(true);
    setStatusBanner(null);
    setCsvError(null);
    try {
      // 1. Resolve or create departments
      const deptIdByLower = new Map<string, string>();
      departments.forEach((d) => deptIdByLower.set(d.name.trim().toLowerCase(), d.id));

      const newDeptsToInsert: Department[] = [];
      validRows.forEach((row) => {
        const cleanDept = row.nama_departemen.trim();
        const lower = cleanDept.toLowerCase();
        if (!deptIdByLower.has(lower)) {
          const createdDept: Department = {
            id: slugifyId('dept', cleanDept),
            name: cleanDept,
            description: '',
          };
          deptIdByLower.set(lower, createdDept.id);
          newDeptsToInsert.push(createdDept);
        }
      });

      if (newDeptsToInsert.length > 0) {
        const { error: deptErr } = await supabase.from('departments').insert(newDeptsToInsert);
        if (deptErr) throw deptErr;
      }

      // 2. Resolve, insert, or update members
      const existingMemberByKey = new Map<string, Member>();
      members.forEach((m) =>
        existingMemberByKey.set(`${m.department_id}::${m.name.trim().toLowerCase()}`, m)
      );

      const newMembersToInsert: Member[] = [];
      const membersToUpdate: Member[] = [];
      const resolvedAccessEntries: Array<{
        member_id: string;
        password: string;
        is_active: boolean;
      }> = [];

      validRows.forEach((row) => {
        const deptId = deptIdByLower.get(row.nama_departemen.trim().toLowerCase())!;
        const cleanName = row.nama_anggota.trim();
        const cleanPos = row.jabatan.trim();
        const key = `${deptId}::${cleanName.toLowerCase()}`;

        let targetMember = existingMemberByKey.get(key);
        if (targetMember) {
          if (targetMember.position !== cleanPos || targetMember.name !== cleanName) {
            const updated: Member = {
              ...targetMember,
              name: cleanName,
              position: cleanPos,
            };
            membersToUpdate.push(updated);
            targetMember = updated;
          }
        } else {
          targetMember = {
            id: slugifyId('mem', cleanName),
            department_id: deptId,
            name: cleanName,
            position: cleanPos,
          };
          existingMemberByKey.set(key, targetMember);
          newMembersToInsert.push(targetMember);
        }

        resolvedAccessEntries.push({
          member_id: targetMember.id,
          password: row.password,
          is_active: row.is_active,
        });
      });

      if (newMembersToInsert.length > 0) {
        const { error: memErr } = await supabase.from('members').insert(newMembersToInsert);
        if (memErr) throw memErr;
      }

      for (const mem of membersToUpdate) {
        const { error: memUpdErr } = await supabase
          .from('members')
          .update({ name: mem.name, position: mem.position })
          .eq('id', mem.id);
        if (memUpdErr) throw memUpdErr;
      }

      // 3. Upsert member passwords
      const savedRecords = await upsertMemberAccessBulk(resolvedAccessEntries);

      const updatedMemberMap = new Map(membersToUpdate.map((m) => [m.id, m]));
      const nextDepts = [...departments, ...newDeptsToInsert].sort((a, b) =>
        a.name.localeCompare(b.name)
      );
      const nextMembers = [
        ...members.map((m) => updatedMemberMap.get(m.id) || m),
        ...newMembersToInsert,
      ].sort((a, b) => a.name.localeCompare(b.name));

      onSyncMasterData(nextDepts, nextMembers);
      setRecords((prev) => {
        const savedMap = new Map(savedRecords.map((rec) => [rec.member_id, rec]));
        const remaining = prev.filter((r) => !savedMap.has(r.member_id));
        return [...savedRecords, ...remaining];
      });

      setCsvPreview([]);
      setCsvFileName(null);
      setShowCsvPasswords(false);
      setStatusBanner({
        type: 'success',
        text: `Berhasil mengimpor ${savedRecords.length} data anggota & password akses (${newDeptsToInsert.length} departemen baru, ${newMembersToInsert.length} anggota baru) ke Supabase.`,
      });
      await onRefresh();
    } catch (err) {
      const diag = diagnoseSupabaseError(err);
      setStatusBanner({
        type: 'error',
        text:
          err instanceof Error && !('code' in err)
            ? err.message
            : diag.detail
              ? `${diag.message} ${diag.detail}`
              : diag.message,
      });
    } finally {
      setImportingCsv(false);
    }
  };

  const validCsvCount = csvPreview.filter((r) => r.valid).length;
  const sqlEditorUrl = getSupabaseSqlEditorUrl();

  return (
    <div className="space-y-6">
      {tableMissing && (
        <div
          role="alert"
          className="rounded-2xl border border-amber-200 bg-amber-50 p-5 space-y-3 text-amber-950"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1 text-xs sm:text-sm">
              <p className="font-semibold">
                Tabel <code className="font-mono">member_access</code> belum tersedia di Supabase.
              </p>
              <p className="leading-relaxed">
                Salin SQL di bawah ini lalu jalankan di Supabase SQL Editor agar daftar anggota dan
                password masing-masing anggota tersimpan aman dan sinkron lintas perangkat.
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
              <span>{copiedSql ? 'SQL Tersalin' : 'Salin SQL Tabel Akses Anggota'}</span>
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
              onClick={loadAccessList}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-medium bg-white border border-amber-300 text-amber-950 hover:bg-amber-100 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Cek Ulang Tabel</span>
            </button>
          </div>
        </div>
      )}

      {statusBanner && (
        <div
          role="status"
          className={`rounded-2xl border p-4 flex items-center justify-between gap-3 text-sm ${
            statusBanner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : 'bg-red-50 border-red-200 text-red-950'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {statusBanner.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
            )}
            <span>{statusBanner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            aria-label="Tutup notifikasi"
            className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Privacy & Sync Info Strip */}
      <div className="bg-rose-50/70 border border-rose-200/80 rounded-2xl p-4 flex items-center gap-3 text-xs sm:text-sm text-rose-950">
        <ShieldCheck className="w-5 h-5 text-rose-600 shrink-0" aria-hidden="true" />
        <span>
          Anggota yang terdaftar di bawah ini menggunakan{' '}
          <strong>nama &amp; password masing-masing</strong> untuk mengisi formulir evaluasi serta
          membuka <strong>Portal Perolehan Evaluasi</strong> (hasil yang tampil di portal anggota
          tetap anonim tanpa identitas pengirim).
        </span>
      </div>

      {/* Add Member + Password Card */}
      <div className="bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display font-bold text-lg text-[#2D1A22] flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-rose-600" aria-hidden="true" />
              <span>Tambahkan Anggota &amp; Password Akses</span>
            </h2>
            <p className="text-sm text-[#6B4A57]">
              Input anggota baru sekaligus passwordnya, pilih dari daftar anggota terdaftar, atau
              unduh Template CSV untuk impor massal.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto min-w-0 shrink-0">
            <span className="text-xs font-mono tabular-nums text-[#7E5A68] mr-1">
              {records.length}/{members.length} terdaftar
            </span>
            <button
              type="button"
              onClick={handleDownloadAccessTemplate}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-medium text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer max-w-full whitespace-normal sm:whitespace-nowrap text-center"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Template CSV</span>
            </button>

            <label className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors cursor-pointer max-w-full whitespace-normal sm:whitespace-nowrap text-center">
              <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Import CSV Anggota &amp; Password</span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleAccessCsvFileChange}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        <p className="text-xs text-[#6B4A57] bg-[#FFF9FA] border border-rose-100 rounded-xl px-3.5 py-2.5 leading-relaxed">
          Format CSV:{' '}
          <code className="font-mono text-[#2D1A22]">
            nama_departemen, nama_anggota, jabatan, password
          </code>{' '}
          (kolom opsional: <code className="font-mono">status</code> berisi{' '}
          <code className="font-mono">aktif</code> atau <code className="font-mono">nonaktif</code>;
          password min. 6 karakter). Departemen atau anggota baru dalam CSV akan otomatis
          ditambahkan ke master data sekaligus dibuatkan passwordnya.
        </p>

        {csvError && (
          <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-900 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{csvError}</span>
          </div>
        )}

        {csvPreview.length > 0 && (
          <div className="border border-rose-200 bg-[#FFF9FA] rounded-2xl p-4 space-y-3.5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="text-xs sm:text-sm text-[#2D1A22]">
                <span className="font-semibold">Pratinjau Import CSV:</span> {csvFileName} ·{' '}
                <span className="tabular-nums font-semibold text-emerald-700">
                  {validCsvCount} siap impor
                </span>{' '}
                dari <span className="tabular-nums">{csvPreview.length}</span> baris
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowCsvPasswords((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl text-xs font-medium text-[#5C3D49] bg-white border border-rose-200 hover:bg-rose-50 cursor-pointer"
                >
                  {showCsvPasswords ? (
                    <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{showCsvPasswords ? 'Sembunyikan Password' : 'Tampilkan Password'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCsvPreview([]);
                    setCsvFileName(null);
                    setShowCsvPasswords(false);
                  }}
                  className="px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-medium text-[#5C3D49] bg-white border border-rose-200 hover:bg-rose-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAccessCsvImport}
                  disabled={importingCsv || tableMissing || validCsvCount === 0}
                  className="px-4 py-2 min-h-[38px] rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                >
                  {importingCsv ? 'Mengimpor...' : `Simpan & Terapkan (${validCsvCount} Data)`}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto border border-rose-100 rounded-xl max-h-72 bg-white">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-rose-50 text-[#2D1A22] font-semibold sticky top-0">
                  <tr>
                    <th className="px-3.5 py-2.5">#</th>
                    <th className="px-3.5 py-2.5">Departemen</th>
                    <th className="px-3.5 py-2.5">Nama Anggota</th>
                    <th className="px-3.5 py-2.5">Jabatan</th>
                    <th className="px-3.5 py-2.5">Password</th>
                    <th className="px-3.5 py-2.5">Status</th>
                    <th className="px-3.5 py-2.5">Keterangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rose-100">
                  {csvPreview.map((row, idx) => (
                    <tr key={idx} className={row.valid ? 'bg-white' : 'bg-red-50/50'}>
                      <td className="px-3.5 py-2 font-mono tabular-nums text-[#7E5A68]">
                        {idx + 1}
                      </td>
                      <td className="px-3.5 py-2 text-[#5C3D49]">
                        {row.nama_departemen || '—'}
                      </td>
                      <td className="px-3.5 py-2 font-medium text-[#2D1A22]">
                        {row.nama_anggota || '—'}
                      </td>
                      <td className="px-3.5 py-2 text-[#5C3D49]">{row.jabatan || '—'}</td>
                      <td className="px-3.5 py-2 font-mono text-xs text-[#2D1A22]">
                        {row.password
                          ? showCsvPasswords
                            ? row.password
                            : `•••••• (${row.password.length} kar.)`
                          : '—'}
                      </td>
                      <td className="px-3.5 py-2">
                        <span
                          className={`text-xs font-medium ${
                            row.is_active ? 'text-emerald-700' : 'text-[#7E5A68]'
                          }`}
                        >
                          {row.is_active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className="px-3.5 py-2">
                        {row.valid ? (
                          <span className="text-emerald-700 font-medium">
                            {row.already_registered
                              ? 'Perbarui Jabatan & Password'
                              : !row.dept_exists
                                ? 'Departemen, Anggota & Akses Baru'
                                : !row.member_exists
                                  ? 'Anggota & Akses Baru'
                                  : 'Akses Baru (Anggota Terdaftar)'}
                          </span>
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

        {/* Mode Switcher */}
        <div className="pt-2 border-t border-rose-100">
          <div className="flex flex-col sm:inline-flex w-full sm:w-auto max-w-full p-1 bg-rose-100/70 rounded-xl border border-rose-200/70 gap-1 sm:gap-0">
            <button
              type="button"
              onClick={() => setAddMode('new')}
              className={`w-full sm:w-auto px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-semibold transition-colors cursor-pointer text-center whitespace-normal sm:whitespace-nowrap ${
                addMode === 'new'
                  ? 'bg-white text-rose-900 shadow-sm'
                  : 'text-[#6B4A57] hover:text-[#2D1A22]'
              }`}
            >
              Input Anggota Baru + Password
            </button>
            <button
              type="button"
              onClick={() => setAddMode('existing')}
              className={`w-full sm:w-auto px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-semibold transition-colors cursor-pointer text-center whitespace-normal sm:whitespace-nowrap ${
                addMode === 'existing'
                  ? 'bg-white text-rose-900 shadow-sm'
                  : 'text-[#6B4A57] hover:text-[#2D1A22]'
              }`}
            >
              Pilih Anggota Terdaftar ({unregisteredMembers.length})
            </button>
          </div>
        </div>

        {addMode === 'new' ? (
          <form onSubmit={handleAddNewMemberWithAccess} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
              <div className="md:col-span-3 space-y-1.5 min-w-0">
                <label
                  htmlFor="new-member-dept"
                  className="block text-xs font-semibold text-[#2D1A22]"
                >
                  Departemen
                </label>
                <select
                  id="new-member-dept"
                  value={newMemberDeptChoice}
                  onChange={(e) => setNewMemberDeptChoice(e.target.value)}
                  className="w-full max-w-full min-w-0 min-h-[42px] rounded-xl border border-rose-200 bg-[#FFF9FA] px-3 py-2 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                  <option value="__new__">+ Buat Departemen Baru</option>
                </select>
              </div>

              {newMemberDeptChoice === '__new__' && (
                <div className="md:col-span-3 space-y-1.5 min-w-0">
                  <label
                    htmlFor="new-dept-name-input"
                    className="block text-xs font-semibold text-[#2D1A22]"
                  >
                    Nama Departemen Baru
                  </label>
                  <input
                    id="new-dept-name-input"
                    type="text"
                    value={newDeptNameInput}
                    onChange={(e) => setNewDeptNameInput(e.target.value)}
                    placeholder="Contoh: PSDM"
                    className="w-full max-w-full min-w-0 min-h-[42px] rounded-xl border border-rose-200 bg-[#FFF9FA] px-3.5 py-2 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              )}

              <div
                className={`${
                  newMemberDeptChoice === '__new__' ? 'md:col-span-3' : 'md:col-span-3'
                } space-y-1.5 min-w-0`}
              >
                <label
                  htmlFor="new-member-name"
                  className="block text-xs font-semibold text-[#2D1A22]"
                >
                  Nama Lengkap Anggota
                </label>
                <input
                  id="new-member-name"
                  type="text"
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value)}
                  placeholder="Nama lengkap anggota"
                  className="w-full max-w-full min-w-0 min-h-[42px] rounded-xl border border-rose-200 bg-[#FFF9FA] px-3.5 py-2 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div
                className={`${
                  newMemberDeptChoice === '__new__' ? 'md:col-span-3' : 'md:col-span-2'
                } space-y-1.5 min-w-0`}
              >
                <label
                  htmlFor="new-member-position"
                  className="block text-xs font-semibold text-[#2D1A22]"
                >
                  Jabatan
                </label>
                <input
                  id="new-member-position"
                  type="text"
                  value={newMemberPosition}
                  onChange={(e) => setNewMemberPosition(e.target.value)}
                  placeholder="Contoh: Staf Ahli"
                  className="w-full max-w-full min-w-0 min-h-[42px] rounded-xl border border-rose-200 bg-[#FFF9FA] px-3.5 py-2 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div
                className={`${
                  newMemberDeptChoice === '__new__' ? 'md:col-span-12' : 'md:col-span-4'
                } space-y-1.5 min-w-0`}
              >
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <label
                    htmlFor="new-member-password"
                    className="block text-xs font-semibold text-[#2D1A22]"
                  >
                    Password Anggota (min. 6 karakter)
                  </label>
                  <div className="flex items-center gap-2 shrink-0">
                    {newMemberPassword && (
                      <button
                        type="button"
                        onClick={() => handleCopyPasswordInput(newMemberPassword)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-900 cursor-pointer whitespace-nowrap"
                      >
                        {copiedGeneratedPw ? (
                          <Check className="w-3 h-3" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3 h-3" aria-hidden="true" />
                        )}
                        <span>{copiedGeneratedPw ? 'Tersalin' : 'Salin'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleGeneratePassword('new')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 hover:text-rose-900 cursor-pointer whitespace-nowrap"
                    >
                      <Wand2 className="w-3 h-3" aria-hidden="true" />
                      <span>Buat Otomatis</span>
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <input
                    id="new-member-password"
                    type={showNewMemberPw ? 'text' : 'password'}
                    value={newMemberPassword}
                    onChange={(e) => setNewMemberPassword(e.target.value)}
                    placeholder="Buat password login anggota"
                    className="w-full max-w-full min-w-0 min-h-[42px] rounded-xl border border-rose-200 bg-[#FFF9FA] pl-3.5 pr-10 py-2 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewMemberPw((prev) => !prev)}
                    aria-label={showNewMemberPw ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[#7E5A68] hover:text-rose-700 cursor-pointer"
                  >
                    {showNewMemberPw ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-[#6B4A57]">
                Data anggota otomatis ditambahkan ke master departemen &amp; personal beserta
                password hash (salted SHA-256) di Supabase.
              </p>
              <button
                type="submit"
                disabled={savingAccess || tableMissing}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors cursor-pointer disabled:opacity-50 max-w-full whitespace-normal sm:whitespace-nowrap text-center"
              >
                <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{savingAccess ? 'Menyimpan...' : 'Simpan Anggota & Password'}</span>
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleAddAccessExisting} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
              <div className="md:col-span-3 space-y-1.5 min-w-0">
                <label
                  htmlFor="access-filter-dept"
                  className="block text-xs font-semibold text-[#2D1A22]"
                >
                  Filter Departemen
                </label>
                <select
                  id="access-filter-dept"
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

              <div className="md:col-span-4 space-y-1.5 min-w-0">
                <label
                  htmlFor="access-select-member"
                  className="block text-xs font-semibold text-[#2D1A22]"
                >
                  Pilih Anggota Himpunan
                </label>
                <select
                  id="access-select-member"
                  value={selectedMemberId}
                  onChange={(e) => setSelectedMemberId(e.target.value)}
                  disabled={unregisteredMembers.length === 0}
                  className="w-full max-w-full min-w-0 min-h-[42px] rounded-xl border border-rose-200 bg-[#FFF9FA] px-3 py-2 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500 disabled:opacity-60"
                >
                  {unregisteredMembers.length === 0 ? (
                    <option value="">
                      {members.length === 0
                        ? 'Belum ada data anggota'
                        : 'Semua anggota di filter ini sudah memiliki akses'}
                    </option>
                  ) : (
                    unregisteredMembers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} — {m.position} ({deptMap[m.department_id]?.name || '—'})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="md:col-span-5 space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <label
                    htmlFor="access-new-password"
                    className="block text-xs font-semibold text-[#2D1A22]"
                  >
                    Password Anggota (min. 6 karakter)
                  </label>
                  <div className="flex items-center gap-2 shrink-0">
                    {newPassword && (
                      <button
                        type="button"
                        onClick={() => handleCopyPasswordInput(newPassword)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-900 cursor-pointer whitespace-nowrap"
                      >
                        {copiedGeneratedPw ? (
                          <Check className="w-3 h-3" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3 h-3" aria-hidden="true" />
                        )}
                        <span>{copiedGeneratedPw ? 'Tersalin' : 'Salin'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleGeneratePassword('existing')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 hover:text-rose-900 cursor-pointer whitespace-nowrap"
                    >
                      <Wand2 className="w-3 h-3" aria-hidden="true" />
                      <span>Buat Otomatis</span>
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <input
                    id="access-new-password"
                    type={showNewPw ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Buat password khusus anggota ini"
                    className="w-full max-w-full min-w-0 min-h-[42px] rounded-xl border border-rose-200 bg-[#FFF9FA] pl-3.5 pr-10 py-2 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPw((prev) => !prev)}
                    aria-label={showNewPw ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[#7E5A68] hover:text-rose-700 cursor-pointer"
                  >
                    {showNewPw ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-[#6B4A57]">
                Password disimpan dalam bentuk hash acak (salted SHA-256) di Supabase sehingga aman.
              </p>
              <button
                type="submit"
                disabled={savingAccess || tableMissing || !selectedMemberId}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors cursor-pointer disabled:opacity-50 max-w-full whitespace-normal sm:whitespace-nowrap text-center"
              >
                <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{savingAccess ? 'Menyimpan...' : 'Tambahkan Akses & Simpan Password'}</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Registered Members List */}
      <section className="bg-white rounded-2xl border border-rose-100 p-5 sm:p-6 space-y-4 overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display font-bold text-base sm:text-lg text-[#2D1A22]">
              Daftar Anggota dengan Akses Login ({registeredRows.length})
            </h3>
            <p className="text-xs sm:text-sm text-[#6B4A57]">
              Kelola status aktif, ubah password, atau hapus seluruh data yang tersimpan di sini.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full lg:w-auto min-w-0">
            <div className="relative w-full sm:w-64 min-w-0">
              <Search
                className="w-4 h-4 text-[#8C6D79] absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama atau departemen..."
                className="w-full max-w-full min-w-0 min-h-[40px] rounded-xl border border-rose-200 bg-[#FFF9FA] pl-9 pr-3 py-2 text-xs sm:text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            {(records.length > 0 || members.length > 0 || departments.length > 0) &&
              !confirmDeleteAllOpen && (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDeleteId(null);
                    setConfirmDeleteAllOpen(true);
                  }}
                  className="w-full sm:w-auto max-w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 transition-colors cursor-pointer whitespace-normal sm:whitespace-nowrap text-center shrink-0"
                >
                  <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Hapus Semua Data</span>
                </button>
              )}
          </div>
        </div>

        {confirmDeleteAllOpen && (
          <div
            role="alert"
            className="rounded-xl bg-red-50 border border-red-200 p-4 space-y-3"
          >
            <div className="space-y-1 text-xs sm:text-sm text-red-950">
              <p className="font-semibold">
                Konfirmasi Hapus Semua Data Tersimpan
              </p>
              <p className="leading-relaxed">
                Saat ini tersimpan{' '}
                <strong className="tabular-nums">{records.length} akses &amp; password</strong>,{' '}
                <strong className="tabular-nums">{members.length} anggota</strong>, dan{' '}
                <strong className="tabular-nums">{departments.length} departemen</strong> di Supabase.
                Pilih tindakan penghapusan yang diinginkan:
              </p>
            </div>

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2">
              {records.length > 0 && (
                <button
                  type="button"
                  onClick={handleDeleteAllAccessOnly}
                  disabled={deletingAll}
                  className="w-full sm:w-auto max-w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold text-red-800 bg-white hover:bg-red-100 border border-red-300 disabled:opacity-50 cursor-pointer whitespace-normal sm:whitespace-nowrap text-center"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {deletingAll
                      ? 'Menghapus...'
                      : `Hapus Semua Password & Akses Saja (${records.length})`}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={handleDeleteAllAccessAndMasterData}
                disabled={deletingAll}
                className="w-full sm:w-auto max-w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 cursor-pointer whitespace-normal sm:whitespace-nowrap text-center"
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {deletingAll
                    ? 'Menghapus...'
                    : 'Hapus Total (Akses, Anggota & Departemen)'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setConfirmDeleteAllOpen(false)}
                disabled={deletingAll}
                className="w-full sm:w-auto max-w-full px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-medium text-[#2D1A22] bg-white border border-rose-200 hover:bg-rose-50 cursor-pointer whitespace-normal sm:whitespace-nowrap text-center"
              >
                Batal
              </button>
            </div>
          </div>
        )}

        <div className="overflow-x-auto border border-rose-100 rounded-xl">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-rose-50 text-[#2D1A22] font-semibold">
              <tr>
                <th className="px-4 py-2.5">Nama Anggota</th>
                <th className="px-4 py-2.5">Departemen &amp; Jabatan</th>
                <th className="px-4 py-2.5">Status Akses</th>
                <th className="px-4 py-2.5 text-right">Kelola</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rose-100">
              {loadingList ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-[#7E5A68]">
                    Memuat daftar akses anggota...
                  </td>
                </tr>
              ) : registeredRows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-[#7E5A68]">
                    {records.length === 0
                      ? 'Belum ada anggota yang ditambahkan ke daftar akses anggota.'
                      : 'Tidak ada anggota yang cocok dengan pencarian.'}
                  </td>
                </tr>
              ) : (
                registeredRows.map((row) => {
                  const isEditingPw = editingMemberId === row.member_id;
                  return (
                    <tr key={row.member_id} className="hover:bg-rose-50/30">
                      <td className="px-4 py-3 font-medium text-[#2D1A22]">{row.member.name}</td>
                      <td className="px-4 py-3 text-[#5C3D49]">
                        {row.deptName} · <span className="text-[#7E5A68]">{row.member.position}</span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(row.member_id, !row.is_active)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                            row.is_active
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                              : 'bg-rose-50 text-[#6B4A57] border-rose-200 hover:bg-rose-100'
                          }`}
                        >
                          <span>
                            {row.is_active ? 'Aktif (Klik Nonaktifkan)' : 'Nonaktif (Klik Aktifkan)'}
                          </span>
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isEditingPw ? (
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            <div className="relative">
                              <input
                                type={showEditPw ? 'text' : 'password'}
                                autoFocus
                                value={editPassword}
                                onChange={(e) => setEditPassword(e.target.value)}
                                placeholder="Password baru (min 6)"
                                className="w-44 min-h-[34px] rounded-lg border border-rose-300 bg-white pl-2.5 pr-8 py-1 text-xs text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
                              />
                              <button
                                type="button"
                                onClick={() => setShowEditPw((p) => !p)}
                                aria-label="Tampilkan password baru"
                                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 text-[#7E5A68]"
                              >
                                {showEditPw ? (
                                  <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                                ) : (
                                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                                )}
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleSaveNewPassword(row.member_id)}
                              disabled={updatingPw}
                              className="px-2.5 py-1.5 min-h-[34px] rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                            >
                              {updatingPw ? '...' : 'Simpan'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingMemberId(null);
                                setEditPassword('');
                              }}
                              className="px-2.5 py-1.5 min-h-[34px] rounded-lg text-xs font-medium bg-white border border-rose-200 text-[#5C3D49] hover:bg-rose-50 cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        ) : confirmDeleteId === row.member_id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteAccess(row.member_id)}
                              aria-label={`Konfirmasi cabut akses ${row.member.name}`}
                              className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
                            >
                              Cabut Akses
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              aria-label="Batal cabut akses"
                              className="px-2.5 py-1.5 rounded-lg bg-rose-100 text-[#2D1A22] text-xs font-medium hover:bg-rose-200 cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteId(null);
                                setEditingMemberId(row.member_id);
                                setEditPassword('');
                                setShowEditPw(false);
                              }}
                              title={`Ubah password ${row.member.name}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-800 hover:bg-rose-50 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Ubah Password</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(row.member_id)}
                              aria-label={`Hapus akses ${row.member.name}`}
                              title={`Hapus akses ${row.member.name}`}
                              className="p-1.5 rounded-lg text-[#6B4A57] hover:bg-red-50 hover:text-red-700 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        )}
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
  );
}
