import type { CsvImportRow, Department, Member, MemberAccessCsvRow } from '../types';

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  let str = String(value);
  if (typeof value === 'string' && /^[=+\-@]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r;]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCsvFile(filename: string, headers: string[], rows: Array<Array<string | number | null | undefined>>): void {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadTemplateCsv(): void {
  const headers = ['nama_departemen', 'nama_anggota', 'jabatan'];
  const sampleRows = [
    ['Badan Pengurus Harian (BPH)', 'Nadia Putri Maharani', 'Ketua Himpunan'],
    ['Badan Pengurus Harian (BPH)', 'Aulia Rahmawati', 'Wakil Ketua Himpunan'],
    ['Pengembangan Sumber Daya Mahasiswa (PSDM)', 'Rizka Amelia Putri', 'Kepala Departemen'],
    ['Komunikasi & Informasi (Kominfo)', 'Clarissa Ayu Lestari', 'Kepala Departemen'],
  ];
  downloadCsvFile('template_departemen_anggota_hmp_pgpaud.csv', headers, sampleRows);
}

export function downloadMemberAccessTemplateCsv(
  departments: Department[],
  members: Member[]
): void {
  const headers = ['nama_departemen', 'nama_anggota', 'password', 'status'];
  const deptMap = new Map<string, string>();
  departments.forEach((d) => deptMap.set(d.id, d.name));

  let rows: Array<Array<string>>;
  if (members.length > 0) {
    rows = [...members]
      .sort((a, b) => {
        const deptA = deptMap.get(a.department_id) || '';
        const deptB = deptMap.get(b.department_id) || '';
        const deptCmp = deptA.localeCompare(deptB);
        return deptCmp !== 0 ? deptCmp : a.name.localeCompare(b.name);
      })
      .map((m) => [deptMap.get(m.department_id) || '', m.name, '', 'aktif']);
  } else {
    rows = [
      ['Badan Pengurus Harian (BPH)', 'Nadia Putri Maharani', 'paud-nadia1', 'aktif'],
      ['Badan Pengurus Harian (BPH)', 'Aulia Rahmawati', 'paud-aulia2', 'aktif'],
      ['Pengembangan Sumber Daya Mahasiswa (PSDM)', 'Rizka Amelia Putri', 'paud-rizka3', 'aktif'],
    ];
  }

  downloadCsvFile('template_akses_password_anggota_hmp_pgpaud.csv', headers, rows);
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseMembersCsv(rawText: string): {
  rows: CsvImportRow[];
  headerError?: string;
} {
  const cleaned = rawText.replace(/^\uFEFF/, '').trim();
  if (!cleaned) {
    return { rows: [], headerError: 'File CSV kosong.' };
  }

  const lines = cleaned
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) {
    return {
      rows: [],
      headerError: 'CSV harus memiliki baris header dan minimal 1 baris data.',
    };
  }

  // Support comma or semicolon (common in Indonesian Excel locales)
  const firstLine = lines[0];
  const delimiter = firstLine.includes(';') && !firstLine.includes(',') ? ';' : ',';
  const headers = splitCsvLine(firstLine, delimiter).map((h) => h.toLowerCase().trim());

  const deptIdx = headers.indexOf('nama_departemen');
  const memberIdx = headers.indexOf('nama_anggota');
  const posIdx = headers.indexOf('jabatan');

  if (deptIdx === -1 || memberIdx === -1 || posIdx === -1) {
    return {
      rows: [],
      headerError:
        'Header CSV tidak sesuai. Gunakan kolom wajib: nama_departemen, nama_anggota, jabatan',
    };
  }

  const rows: CsvImportRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = splitCsvLine(lines[i], delimiter);
    const nama_departemen = (cells[deptIdx] || '').trim();
    const nama_anggota = (cells[memberIdx] || '').trim();
    const jabatan = (cells[posIdx] || '').trim();

    if (!nama_departemen && !nama_anggota && !jabatan) {
      continue;
    }

    const errors: string[] = [];
    if (!nama_departemen) errors.push('Nama departemen kosong');
    if (!nama_anggota) errors.push('Nama anggota kosong');
    if (!jabatan) errors.push('Jabatan kosong');

    rows.push({
      nama_departemen,
      nama_anggota,
      jabatan,
      valid: errors.length === 0,
      error: errors.length > 0 ? errors.join(', ') : undefined,
    });
  }

  return { rows };
}

export function parseMemberAccessCsv(
  rawText: string,
  departments: Department[],
  members: Member[],
  existingAccessMemberIds: Set<string>
): {
  rows: MemberAccessCsvRow[];
  headerError?: string;
} {
  const cleaned = rawText.replace(/^\uFEFF/, '').trim();
  if (!cleaned) {
    return { rows: [], headerError: 'File CSV kosong.' };
  }

  const lines = cleaned
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) {
    return {
      rows: [],
      headerError: 'CSV harus memiliki baris header dan minimal 1 baris data.',
    };
  }

  const firstLine = lines[0];
  const delimiter = firstLine.includes(';') && !firstLine.includes(',') ? ';' : ',';
  const headers = splitCsvLine(firstLine, delimiter).map((h) => h.toLowerCase().trim());

  const deptIdx = headers.indexOf('nama_departemen');
  const memberIdx = headers.indexOf('nama_anggota');
  const passwordIdx = headers.indexOf('password');
  const statusIdx = headers.indexOf('status');

  if (memberIdx === -1 || passwordIdx === -1) {
    return {
      rows: [],
      headerError:
        'Header CSV tidak sesuai. Gunakan kolom wajib: nama_anggota, password (kolom opsional: nama_departemen, status).',
    };
  }

  const deptNameById = new Map<string, string>();
  departments.forEach((d) => deptNameById.set(d.id, d.name));

  const seenMemberIds = new Set<string>();
  const rows: MemberAccessCsvRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cells = splitCsvLine(lines[i], delimiter);
    const nama_departemen = deptIdx !== -1 ? (cells[deptIdx] || '').trim() : '';
    const nama_anggota = (cells[memberIdx] || '').trim();
    const password = (cells[passwordIdx] || '').trim();
    const statusRaw = statusIdx !== -1 ? (cells[statusIdx] || '').trim().toLowerCase() : '';

    if (!nama_departemen && !nama_anggota && !password && !statusRaw) {
      continue;
    }

    const errors: string[] = [];
    let is_active = true;
    if (statusRaw) {
      if (['aktif', 'active', '1', 'ya', 'true'].includes(statusRaw)) {
        is_active = true;
      } else if (['nonaktif', 'non-aktif', 'inactive', '0', 'tidak', 'false'].includes(statusRaw)) {
        is_active = false;
      } else {
        errors.push('Status harus "aktif" atau "nonaktif"');
      }
    }

    if (!nama_anggota) {
      errors.push('Nama anggota kosong');
    }

    if (!password) {
      errors.push('Password kosong (min. 6 karakter)');
    } else if (password.length < 6) {
      errors.push('Password minimal 6 karakter');
    }

    let matchedMember: Member | undefined;
    let matchedDeptName: string | undefined;

    if (nama_anggota) {
      const targetNameLower = nama_anggota.toLowerCase();
      const byName = members.filter(
        (m) => m.name.trim().toLowerCase() === targetNameLower
      );

      if (byName.length === 0) {
        errors.push('Anggota belum terdaftar di Data Personal Anggota');
      } else if (nama_departemen) {
        const targetDeptLower = nama_departemen.toLowerCase();
        const byDeptAndName = byName.filter(
          (m) => (deptNameById.get(m.department_id) || '').trim().toLowerCase() === targetDeptLower
        );
        if (byDeptAndName.length === 0) {
          errors.push('Anggota tidak ditemukan di departemen tersebut');
        } else {
          matchedMember = byDeptAndName[0];
          matchedDeptName = deptNameById.get(matchedMember.department_id) || nama_departemen;
        }
      } else if (byName.length > 1) {
        errors.push('Nama anggota ganda di beberapa departemen; isi kolom nama_departemen');
      } else {
        matchedMember = byName[0];
        matchedDeptName = deptNameById.get(matchedMember.department_id) || '';
      }
    }

    if (matchedMember) {
      if (seenMemberIds.has(matchedMember.id)) {
        errors.push('Duplikat anggota dalam file CSV');
      } else if (errors.length === 0) {
        seenMemberIds.add(matchedMember.id);
      }
    }

    rows.push({
      nama_departemen: nama_departemen || matchedDeptName || '',
      nama_anggota,
      password,
      is_active,
      member_id: matchedMember?.id,
      matched_dept_name: matchedDeptName,
      already_registered: matchedMember ? existingAccessMemberIds.has(matchedMember.id) : false,
      valid: errors.length === 0,
      error: errors.length > 0 ? errors.join(', ') : undefined,
    });
  }

  return { rows };
}

export function slugifyId(prefix: string, name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  const rand = Math.random().toString(36).slice(2, 6);
  return `${prefix}-${base || 'item'}-${rand}`;
}
