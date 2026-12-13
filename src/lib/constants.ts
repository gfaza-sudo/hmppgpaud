import type { IndicatorMeta } from '../types';

export const DEPARTMENT_INDICATORS: IndicatorMeta[] = [
  {
    key: 'score_proker',
    label: 'Pelaksanaan Program Kerja (Proker)',
    shortLabel: 'Pelaksanaan Proker',
    description: 'Ketepatan waktu, kesiapan teknis, dan ketercapaian target program kerja departemen.',
  },
  {
    key: 'score_coordination',
    label: 'Koordinasi & Kerja Sama Tim Internal',
    shortLabel: 'Koordinasi Tim',
    description: 'Kekompakan antaranggota departemen serta pembagian tugas yang jelas dan adil.',
  },
  {
    key: 'score_communication',
    label: 'Komunikasi & Keterbukaan Informasi dengan Anggota/Mahasiswa',
    shortLabel: 'Komunikasi Publik',
    description: 'Kejelasan penyampaian informasi, responsivitas pertanyaan, dan keterbukaan terhadap masukan.',
  },
  {
    key: 'score_innovation',
    label: 'Inovasi & Kreativitas Kegiatan',
    shortLabel: 'Inovasi & Kreativitas',
    description: 'Kebaharuan konsep acara, pendekatan edukatif yang segar, dan daya tarik kegiatan bagi mahasiswa.',
  },
  {
    key: 'score_impact',
    label: 'Dampak & Kebermanfaatan Departemen',
    shortLabel: 'Dampak & Manfaat',
    description: 'Manfaat nyata yang dirasakan mahasiswa PG-PAUD UNESA maupun lingkungan sekitar.',
  },
];

export const PERSONAL_INDICATORS: IndicatorMeta[] = [
  {
    key: 'score_responsibility',
    label: 'Tanggung Jawab & Komitmen Tugas',
    shortLabel: 'Tanggung Jawab',
    description: 'Konsistensi menyelesaikan amanah sesuai tenggat waktu dan standar yang disepakati.',
  },
  {
    key: 'score_activity',
    label: 'Keaktifan & Kehadiran dalam Kegiatan',
    shortLabel: 'Keaktifan',
    description: 'Partisipasi aktif dalam rapat koordinasi, kepanitiaan, dan agenda himpunan.',
  },
  {
    key: 'score_attitude',
    label: 'Sikap, Etika, & Komunikasi Interpersonal',
    shortLabel: 'Sikap & Etika',
    description: 'Kesantunan berkomunikasi, saling menghargai, serta menjaga nama baik himpunan.',
  },
  {
    key: 'score_teamwork',
    label: 'Kemampuan Bekerja Sama (Teamwork)',
    shortLabel: 'Teamwork',
    description: 'Kesediaan membantu rekan tim, terbuka terhadap diskusi, dan tidak bekerja sendiri-sendiri.',
  },
  {
    key: 'score_initiative',
    label: 'Inisiatif & Solusi Masalah',
    shortLabel: 'Inisiatif & Solusi',
    description: 'Kepekaan melihat kendala lapangan serta keberanian memberi ide atau jalan keluar konstruktif.',
  },
];

export const SCORE_LABELS: Record<number, string> = {
  1: 'Perlu Banyak Perbaikan',
  2: 'Kurang Optimal',
  3: 'Cukup Baik',
  4: 'Baik',
  5: 'Sangat Baik & Inspiratif',
};

export interface SampleSeedDepartment {
  id: string;
  name: string;
  description: string;
  members: Array<{
    id: string;
    name: string;
    position: string;
  }>;
}

export const SAMPLE_HMP_DATA: SampleSeedDepartment[] = [
  {
    id: 'dept-bph',
    name: 'Badan Pengurus Harian (BPH)',
    description: 'Mengkoordinasikan arah gerak organisasi, administrasi kesekretariatan, dan tata kelola keuangan himpunan.',
    members: [
      { id: 'mem-bph-1', name: 'Nadia Putri Maharani', position: 'Ketua Himpunan' },
      { id: 'mem-bph-2', name: 'Aulia Rahmawati', position: 'Wakil Ketua Himpunan' },
      { id: 'mem-bph-3', name: 'Salsabila Nur Azizah', position: 'Sekretaris Umum' },
      { id: 'mem-bph-4', name: 'Dina Kusuma Wardani', position: 'Bendahara Umum' },
    ],
  },
  {
    id: 'dept-psdm',
    name: 'Pengembangan Sumber Daya Mahasiswa (PSDM)',
    description: 'Mengelola kaderisasi, pelatihan kepemimpinan, dan penguatan kapasitas mahasiswa PG-PAUD.',
    members: [
      { id: 'mem-psdm-1', name: 'Rizka Amelia Putri', position: 'Kepala Departemen' },
      { id: 'mem-psdm-2', name: 'Fitri Handayani', position: 'Sekretaris Departemen' },
      { id: 'mem-psdm-3', name: 'Zahra Alifia', position: 'Staf Kaderisasi' },
      { id: 'mem-psdm-4', name: 'Bima Pratama', position: 'Staf Pengembangan Soft Skill' },
    ],
  },
  {
    id: 'dept-kominfo',
    name: 'Komunikasi & Informasi (Kominfo)',
    description: 'Mengelola publikasi media sosial, desain kreatif, dokumentasi kegiatan, dan citra digital himpunan.',
    members: [
      { id: 'mem-kominfo-1', name: 'Clarissa Ayu Lestari', position: 'Kepala Departemen' },
      { id: 'mem-kominfo-2', name: 'Fajar Ramadhan', position: 'Koordinator Desain & Media' },
      { id: 'mem-kominfo-3', name: 'Melati Sukma Dewi', position: 'Staf Konten & Copywriting' },
    ],
  },
  {
    id: 'dept-sosmas',
    name: 'Sosial & Pengabdian Masyarakat (Sosmas)',
    description: 'Menyelenggarakan aksi sosial, edukasi anak usia dini untuk masyarakat, dan tanggap kepedulian sosial.',
    members: [
      { id: 'mem-sosmas-1', name: 'Hana Pertiwi', position: 'Kepala Departemen' },
      { id: 'mem-sosmas-2', name: 'Lutfia Nur Hidayah', position: 'Staf Pengabdian PAUD' },
      { id: 'mem-sosmas-3', name: 'Naufal Hakim', position: 'Staf Relawan & Kemitraan' },
    ],
  },
  {
    id: 'dept-penalaran',
    name: 'Pendidikan & Penalaran (Diklat)',
    description: 'Mendorong budaya literasi, riset kependidikan PAUD, kompetisi ilmiah, dan diskusi akademik.',
    members: [
      { id: 'mem-diklat-1', name: 'Anisa Fitriani', position: 'Kepala Departemen' },
      { id: 'mem-diklat-2', name: 'Tiara Puspita Sari', position: 'Staf Kajian & Literasi' },
      { id: 'mem-diklat-3', name: 'Galuh Ratna Sari', position: 'Staf Pendampingan Lomba' },
    ],
  },
  {
    id: 'dept-mikat',
    name: 'Minat & Bakat (Mikat)',
    description: 'Mewadahi potensi seni, tari anak, musik edukatif, dan olahraga mahasiswa PG-PAUD UNESA.',
    members: [
      { id: 'mem-mikat-1', name: 'Sekar Arum Melani', position: 'Kepala Departemen' },
      { id: 'mem-mikat-2', name: 'Devy Kartika Sari', position: 'Staf Seni & Kreativitas' },
      { id: 'mem-mikat-3', name: 'Rama Aditya', position: 'Staf Olahraga & Event' },
    ],
  },
];
