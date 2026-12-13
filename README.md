# Sistem Evaluasi Kinerja Organisasi & Personal HMP PG-PAUD UNESA

Aplikasi evaluasi kinerja organisasi dan personal pengurus Himpunan Mahasiswa PG-PAUD UNESA yang **100% Anonim**, terhubung ke **Supabase**, dan siap di-deploy melalui **GitHub + Vercel**.

## Fitur Utama

1. **Prinsip Anonimitas Mutlak**
   - Tanpa login responder, tanpa input nama/NIM/email, tanpa perekaman IP address atau fingerprint perangkat.
   - Tabel evaluasi tidak menyimpan kolom identitas pengirim.
   - Dashboard admin hanya menampilkan label anonim (`Respon Anonim #1`, `#2`, dst.) tanpa urutan waktu pelacakan.
2. **Alur Evaluasi Bertahap (4 Tahap)**
   - **Tahap 1**: Landing page + pilihan departemen dari Supabase.
   - **Tahap 2**: Evaluasi kinerja departemen (5 indikator skala Likert 1–5 + kritik/saran/apresiasi opsional).
   - **Tahap 3**: Pemilihan & evaluasi kinerja personal pengurus (5 indikator skala 1–5 + pesan personal anonim, mendukung penilaian multi-anggota & lintas departemen).
   - **Tahap 4**: Halaman terima kasih dan opsi evaluasi departemen lain.
3. **Dashboard Admin (Dilindungi Password)**
   - **Tab 1 — Manajemen Data Departemen & Anggota**: Tambah/edit/hapus departemen dan anggota, download template CSV (`nama_departemen,nama_anggota,jabatan`), serta import massal CSV dengan pratinjau.
   - **Tab 2 — Rekap & Detail Isi Respon Anonim**: Statistik ringkasan, grafik perbandingan antar departemen, tabel rata-rata per indikator, daftar isi respon satuan anonim dengan filter & pencarian kata kunci, serta export CSV rekap & detail.
   - **Tab 3 — Pengaturan & Reset Data**: Ubah **Logo Himpunan**, **Nama Organisasi & Periode**, **Password Admin**, muat data contoh (dummy data HMP PG-PAUD UNESA), salin SQL Schema & Environment Variables Vercel, serta reset data evaluasi dengan konfirmasi ganda.

---

## 1. Setup Database Supabase (Wajib)

Buka **Supabase Dashboard** → pilih proyek Anda → masuk ke menu **SQL Editor** → **New Query**, lalu jalankan isi file [`supabase/schema.sql`](supabase/schema.sql) (mencakup tabel `departments`, `members`, `department_evaluations`, `personal_evaluations`, dan `app_settings` beserta kebijakan RLS).

---

## 2. Deploy ke GitHub & Vercel

1. Push seluruh kode ke repository **GitHub** (file `.env` otomatis diabaikan oleh `.gitignore`).
2. Buka **Vercel** → **Add New Project** → pilih repository GitHub Anda.
3. Framework preset akan otomatis terdeteksi sebagai **Vite** (`npm run build`, output directory `dist`).
4. File `vercel.json` sudah disertakan untuk menangani SPA rewrite sehingga refresh pada `/admin` tidak menghasilkan 404.
5. Tambahkan **Environment Variables** berikut di **Vercel → Settings → Environment Variables**:
   - `VITE_SUPABASE_URL` = `https://rtgexikxasngvtqwwisl.supabase.co`
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = `sb_publishable_81wReQ_JN9LjldkUGhcnUA_BeKqAt6F`
   - `VITE_SUPABASE_ANON_KEY` = `sb_publishable_81wReQ_JN9LjldkUGhcnUA_BeKqAt6F`
   - `VITE_ADMIN_PASSWORD` = *(isi password admin aman Anda; default awal `adminpaud2025`, dan dapat juga diubah langsung dari Dashboard Admin)*

## 3. Pengembangan Lokal

```bash
npm install
npm run dev
```
