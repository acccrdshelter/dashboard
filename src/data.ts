import { DashboardTask, TaxDeadline, FinancialReport, ProjectUpdate } from './types';

export const initialTasks: DashboardTask[] = [
  // ACCOUNTING
  {
    id: 'bank-rec',
    name: 'Bank Reconciliation',
    completion: 60,
    category: 'Accounting',
    description: 'Penyamaan saldo kas di buku besar perusahaan dengan rekening koran bank.',
    subTasks: [
      { id: 'br-1', name: 'Rekonsiliasi Bank Mandiri (IDR)', completed: true, amount: 250000000, date: '2026-06-20', notes: 'Cocok 100%' },
      { id: 'br-2', name: 'Rekonsiliasi Bank BCA (IDR)', completed: true, amount: 480000000, date: '2026-06-22', notes: 'Selisih kurs disesuaikan' },
      { id: 'br-3', name: 'Rekonsiliasi Bank BNI (USD)', completed: false, amount: 15000, date: '2026-06-24', notes: 'Menunggu rekening koran dikirim' },
      { id: 'br-4', name: 'Investigasi Unidentified Deposit BCA', completed: false, amount: 12500000, date: '2026-06-23', notes: 'Belum ada bukti transfer' }
    ]
  },
  {
    id: 'cash-adv',
    name: 'Cash Advance',
    completion: 75,
    category: 'Accounting',
    description: 'Penyelesaian panjar kerja (uang muka) karyawan yang belum dipertanggungjawabkan.',
    subTasks: [
      { id: 'ca-1', name: 'Penyelesaian Panjar Operasional - Budi', completed: true, amount: 5000000, date: '2026-06-12', notes: 'Kuitansi lengkap' },
      { id: 'ca-2', name: 'Uang Muka Perjalanan Dinas - Ani', completed: true, amount: 7500000, date: '2026-06-15', notes: 'Telah diaudit' },
      { id: 'ca-3', name: 'Panjar Pembelian Sparepart - Soni', completed: true, amount: 3000000, date: '2026-06-18', notes: 'Sisa dana dikembalikan' },
      { id: 'ca-4', name: 'Outstanding Advance Event PR - Citra', completed: false, amount: 15000000, date: '2026-06-05', notes: 'Dokumen pendukung kurang' }
    ]
  },
  {
    id: 'afiliation',
    name: 'Afiliation Transaction',
    completion: 87,
    category: 'Accounting',
    description: 'Pencatatan dan eliminasi transaksi antar hubungan istimewa (holding & subsidiary).',
    subTasks: [
      { id: 'af-1', name: 'PT. Shelter Nusantara ↔ PT. Shelter Nusa Indah', completed: true, amount: 10000, notes: 'Saldo: Rp 10.000 | Selisih: Rp 0', team: 'Nia' },
      { id: 'af-2', name: 'PT. Shelter Nusantara ↔ PT. Shelter Indonesia Gemilang', completed: false, amount: 20000, notes: 'Saldo: Rp 20.000 | Selisih: -Rp 5.000', team: 'Nia' },
      { id: 'af-3', name: 'PT. Shelter Nusantara ↔ PT. Global Securindo Utama', completed: false, amount: 30000, notes: 'Saldo: Rp 30.000 | Selisih: -Rp 5.000', team: 'Nia' },
      { id: 'af-4', name: 'PT. Shelter Nusantara ↔ PT. Rapichem Indonesia', completed: true, amount: 40000, notes: 'Saldo: Rp 40.000 | Selisih: Rp 0', team: 'Nia' },
      { id: 'af-5', name: 'PT. Shelter Nusantara ↔ PT. Indah Optimal Nusantara', completed: true, amount: 50000, notes: 'Saldo: Rp 50.000 | Selisih: Rp 0', team: 'Nia' },
      { id: 'af-6', name: 'PT. Shelter Nusa Indah ↔ PT. Shelter Nusantara', completed: true, amount: 10000, notes: 'Saldo: Rp 10.000 | Selisih: Rp 0', team: 'Ulfa' },
      { id: 'af-7', name: 'PT. Shelter Nusa Indah ↔ PT. Shelter Indonesia Gemilang', completed: true, amount: 0, notes: 'Saldo: Rp 0 | Selisih: Rp 0', team: 'Ulfa' },
      { id: 'af-8', name: 'PT. Shelter Nusa Indah ↔ PT. Global Securindo Utama', completed: true, amount: 0, notes: 'Saldo: Rp 0 | Selisih: Rp 0', team: 'Ulfa' },
      { id: 'af-9', name: 'PT. Shelter Nusa Indah ↔ PT. Rapichem Indonesia', completed: true, amount: 0, notes: 'Saldo: Rp 0 | Selisih: Rp 0', team: 'Ulfa' },
      { id: 'af-10', name: 'PT. Shelter Nusa Indah ↔ PT. Indah Optimal Nusantara', completed: true, amount: 0, notes: 'Saldo: Rp 0 | Selisih: Rp 0', team: 'Ulfa' },
      { id: 'af-11', name: 'PT. Shelter Indonesia Gemilang ↔ PT. Shelter Nusantara', completed: false, amount: 25000, notes: 'Saldo: Rp 25.000 | Selisih: Rp 5.000', team: 'Ulfa' },
      { id: 'af-12', name: 'PT. Shelter Indonesia Gemilang ↔ PT. Shelter Nusa Indah', completed: true, amount: 0, notes: 'Saldo: Rp 0 | Selisih: Rp 0', team: 'Ulfa' },
      { id: 'af-13', name: 'PT. Shelter Indonesia Gemilang ↔ PT. Global Securindo Utama', completed: true, amount: 0, notes: 'Saldo: Rp 0 | Selisih: Rp 0', team: 'Ulfa' },
      { id: 'af-14', name: 'PT. Shelter Indonesia Gemilang ↔ PT. Rapichem Indonesia', completed: true, amount: 0, notes: 'Saldo: Rp 0 | Selisih: Rp 0', team: 'Ulfa' },
      { id: 'af-15', name: 'PT. Shelter Indonesia Gemilang ↔ PT. Indah Optimal Nusantara', completed: true, amount: 0, notes: 'Saldo: Rp 0 | Selisih: Rp 0', team: 'Ulfa' },
      { id: 'af-16', name: 'PT. Global Securindo Utama ↔ PT. Shelter Nusantara', completed: false, amount: 35000, notes: 'Saldo: Rp 35.000 | Selisih: Rp 5.000', team: 'Nia' },
      { id: 'af-17', name: 'PT. Global Securindo Utama ↔ PT. Shelter Nusa Indah', completed: true, amount: 0, notes: 'Saldo: Rp 0 | Selisih: Rp 0', team: 'Nia' },
      { id: 'af-18', name: 'PT. Global Securindo Utama ↔ PT. Shelter Indonesia Gemilang', completed: true, amount: 0, notes: 'Saldo: Rp 0 | Selisih: Rp 0', team: 'Nia' },
      { id: 'af-19', name: 'PT. Global Securindo Utama ↔ PT. Rapichem Indonesia', completed: true, amount: 0, notes: 'Saldo: Rp 0 | Selisih: Rp 0', team: 'Nia' },
      { id: 'af-20', name: 'PT. Global Securindo Utama ↔ PT. Indah Optimal Nusantara', completed: true, amount: 0, notes: 'Saldo: Rp 0 | Selisih: Rp 0', team: 'Nia' },
      { id: 'af-21', name: 'PT. Rapichem Indonesia ↔ PT. Shelter Nusantara', completed: true, amount: 40000, notes: 'Saldo: Rp 40.000 | Selisih: Rp 0', team: 'Ulfa' },
      { id: 'af-22', name: 'PT. Rapichem Indonesia ↔ PT. Shelter Nusa Indah', completed: true, amount: 0, notes: 'Saldo: Rp 0 | Selisih: Rp 0', team: 'Ulfa' },
      { id: 'af-23', name: 'PT. Rapichem Indonesia ↔ PT. Shelter Indonesia Gemilang', completed: true, amount: 0, notes: 'Saldo: Rp 0 | Selisih: Rp 0', team: 'Ulfa' },
      { id: 'af-24', name: 'PT. Rapichem Indonesia ↔ PT. Global Securindo Utama', completed: true, amount: 0, notes: 'Saldo: Rp 0 | Selisih: Rp 0', team: 'Ulfa' },
      { id: 'af-25', name: 'PT. Rapichem Indonesia ↔ PT. Indah Optimal Nusantara', completed: true, amount: 0, notes: 'Saldo: Rp 0 | Selisih: Rp 0', team: 'Ulfa' },
      { id: 'af-26', name: 'PT. Indah Optimal Nusantara ↔ PT. Shelter Nusantara', completed: true, amount: 50000, notes: 'Saldo: Rp 50.000 | Selisih: Rp 0', team: 'Ulfa' },
      { id: 'af-27', name: 'PT. Indah Optimal Nusantara ↔ PT. Shelter Nusa Indah', completed: true, amount: 0, notes: 'Saldo: Rp 0 | Selisih: Rp 0', team: 'Ulfa' },
      { id: 'af-28', name: 'PT. Indah Optimal Nusantara ↔ PT. Shelter Indonesia Gemilang', completed: true, amount: 0, notes: 'Saldo: Rp 0 | Selisih: Rp 0', team: 'Ulfa' },
      { id: 'af-29', name: 'PT. Indah Optimal Nusantara ↔ PT. Global Securindo Utama', completed: true, amount: 0, notes: 'Saldo: Rp 0 | Selisih: Rp 0', team: 'Ulfa' },
      { id: 'af-30', name: 'PT. Indah Optimal Nusantara ↔ PT. Rapichem Indonesia', completed: true, amount: 0, notes: 'Saldo: Rp 0 | Selisih: Rp 0', team: 'Ulfa' }
    ]
  },
  {
    id: 'acc-routine',
    name: 'Monthly Routine',
    completion: 80,
    category: 'Accounting',
    description: 'Rutinitas jurnal penyesuaian bulanan (penyusutan aset, amortisasi, akrual biaya).',
    subTasks: [
      { id: 'ar-1', name: 'Jurnal Penyusutan Aset Tetap (Depreciation)', completed: true, amount: 45000000, date: '2026-06-24', notes: 'Sesuai SAP' },
      { id: 'ar-2', name: 'Jurnal Amortisasi Sewa Dibayar Dimuka', completed: true, amount: 12000000, date: '2026-06-24', notes: 'Amortisasi Juni' },
      { id: 'ar-3', name: 'Akrual Tagihan Listrik & Internet Juni', completed: true, amount: 28000000, date: '2026-06-24', notes: 'Estimasi tagihan' },
      { id: 'ar-4', name: 'Akrual Gaji dan BPJS Karyawan', completed: false, amount: 650000000, date: '2026-06-25', notes: 'Menunggu finalisasi HR' }
    ]
  },
  {
    id: 'closing',
    name: 'Closing Report',
    completion: 100,
    category: 'Accounting',
    description: 'Tahapan penutupan buku bulanan (Trial Balance & Laporan Keuangan).',
    subTasks: [
      { id: 'cl-1', name: 'Closing Buku Pembantu Piutang & Utang', completed: true, amount: 0, date: '2026-06-23', notes: 'Sudah di-lock' },
      { id: 'cl-2', name: 'Closing Persediaan & Penilaian Stok Opname', completed: true, amount: 1240000000, date: '2026-06-21', notes: 'Stok opname gudang OK' },
      { id: 'cl-3', name: 'Peninjauan Trial Balance Juni 2026', completed: true, amount: 0, date: '2026-06-25', notes: 'Trial Balance Balance & Selesai' },
      { id: 'cl-4', name: 'Draft Neraca & Laba Rugi Juni', completed: true, amount: 0, date: '2026-06-26', notes: 'Draft Laporan Keuangan Final' }
    ]
  },

  // TAX
  {
    id: 'faktur-pajak',
    name: 'Faktur Pajak',
    completion: 80,
    category: 'Tax',
    description: 'Penerbitan Faktur Pajak Keluaran dan verifikasi Faktur Pajak Masukan di e-Faktur.',
    subTasks: [
      { id: 'fp-1', name: 'Upload Faktur Pajak Keluaran (Client A-Z)', completed: true, amount: 145000000, date: '2026-06-15', notes: 'Approve DJP 100%' },
      { id: 'fp-2', name: 'Rekonsiliasi Pajak Masukan vs SPT PPN', completed: true, amount: 98000000, date: '2026-06-20', notes: 'Cocok dengan fisik' },
      { id: 'fp-3', name: 'Input Faktur Masukan Tambahan', completed: false, amount: 12000000, date: '2026-06-24', notes: 'Menunggu invoice vendor' },
      { id: 'fp-4', name: 'Posting e-Faktur Masa Juni', completed: false, amount: 0, date: '2026-06-25', notes: 'Proses berkala' }
    ]
  },
  {
    id: 'tax-payment',
    name: 'Payment',
    completion: 60,
    category: 'Tax',
    description: 'Penyetoran kewajiban pajak bulanan (PPh 21, PPh 23, PPh 4(2), PPN) via SSP / Billing.',
    subTasks: [
      { id: 'tp-1', name: 'Bayar PPh Pasal 21 Bulanan (Mei)', completed: true, amount: 56000000, date: '2026-06-10', notes: 'NTPN terverifikasi' },
      { id: 'tp-2', name: 'Bayar PPh Pasal 23 Jasa Ekspedisi', completed: true, amount: 4300000, date: '2026-06-10', notes: 'NTPN terverifikasi' },
      { id: 'tp-3', name: 'Bayar Pajak PPh Final Pasal 4(2) Sewa', completed: false, amount: 15000000, date: '2026-06-25', notes: 'Menunggu Kode Billing' },
      { id: 'tp-4', name: 'Bayar Selisih PPN Kurang Bayar (Mei)', completed: false, amount: 37500000, date: '2026-06-28', notes: 'Menunggu approval kas keluar' }
    ]
  },
  {
    id: 'tax-report',
    name: 'Report',
    completion: 60,
    category: 'Tax',
    description: 'Pelaporan SPT Masa pajak melalui e-Filing / DJP Online sebelum batas waktu.',
    subTasks: [
      { id: 'tr-1', name: 'Lapor SPT Masa PPh 21 (Mei)', completed: true, amount: 0, date: '2026-06-20', notes: 'BPE diterima' },
      { id: 'tr-2', name: 'Lapor SPT Unifikasi (Mei) - PPh 23/26/22/15/4(2)', completed: true, amount: 0, date: '2026-06-20', notes: 'BPE diterima' },
      { id: 'tr-3', name: 'Lapor SPT Masa PPN (Mei) - Terakhir Akhir Juni', completed: false, amount: 0, date: '2026-06-30', notes: 'Menunggu finalisasi draf' },
      { id: 'tr-4', name: 'Lapor SPT PPh 21 Tahunan (Review Akhir)', completed: false, amount: 0, date: '2026-06-30', notes: 'Proses cross-check 1721-A1' }
    ]
  },
  {
    id: 'tax-equalization',
    name: 'Tax Equalization',
    completion: 80,
    category: 'Tax',
    description: 'Penyelarasan objek pajak dengan biaya di Laporan Keuangan (Omset vs PPN, Gaji vs PPh 21).',
    subTasks: [
      { id: 'te-1', name: 'Ekualisasi Omset Penjualan vs DPP PPN', completed: true, amount: 0, date: '2026-06-18', notes: 'Selisih 0%' },
      { id: 'te-2', name: 'Ekualisasi Biaya Gaji vs Objek PPh 21', completed: true, amount: 0, date: '2026-06-19', notes: 'Selisih natura disesuaikan' },
      { id: 'te-3', name: 'Ekualisasi Biaya Jasa vs Objek PPh 23', completed: false, amount: 0, date: '2026-06-24', notes: 'Menyisir akun promosi' },
      { id: 'te-4', name: 'Ekualisasi Objek PPh Pasal 4(2) Sewa Gedung', completed: true, amount: 0, date: '2026-06-22', notes: 'Sesuai kontrak sewa' }
    ]
  },
  {
    id: 'tax-planning',
    name: 'Tax Planning',
    completion: 95,
    category: 'Tax',
    description: 'Analisis efisiensi pajak, persiapan bukti potong, dan strategi kepatuhan wajib pajak.',
    subTasks: [
      { id: 'tpl-1', name: 'Analisis Tax Saving Biaya Natura Baru', completed: true, amount: 0, date: '2026-06-11', notes: 'Mengikuti UU Harmonisasi Pajak' },
      { id: 'tpl-2', name: 'Persiapan Bukti Potong PPh 21 Non-Karyawan', completed: true, amount: 0, date: '2026-06-14', notes: 'Dikirim ke e-bupot unifikasi' },
      { id: 'tpl-3', name: 'Estimasi Angsuran PPh Pasal 25 Tahun Berjalan', completed: true, amount: 0, date: '2026-06-23', notes: 'Sesuai kinerja kuartal II' },
      { id: 'tpl-4', name: 'Kajian Dampak Insentif Pajak Kawasan Berikat', completed: false, amount: 0, date: '2026-06-24', notes: 'Menunggu data logistik' }
    ]
  },

  // COMPLIANCE
  {
    id: 'gpm-analysis',
    name: 'GPM Analysis',
    completion: 40,
    category: 'Compliance',
    description: 'Analisis Gross Profit Margin tiap unit usaha demi mematuhi standar rasio internal & eksternal.',
    subTasks: [
      { id: 'gpm-1', name: 'Review Target GPM Unit Konstruksi (>25%)', completed: true, amount: 0, date: '2026-06-10', notes: 'Rasio aktual 26.5%' },
      { id: 'gpm-2', name: 'Review Target GPM Unit Perdagangan Umum (>15%)', completed: false, amount: 0, date: '2026-06-24', notes: 'Turun ke 12.3%, butuh mitigasi' },
      { id: 'gpm-3', name: 'Investigasi Lonjakan Harga Pokok Penjualan (HPP)', completed: false, amount: 150000000, date: '2026-06-24', notes: 'Kenaikan bahan baku impor' },
      { id: 'gpm-4', name: 'Penyusunan Laporan GPM Konsolidasi', completed: false, amount: 0, date: '2026-06-26', notes: 'Masih mengumpulkan data regional' }
    ]
  },
  {
    id: 'low-yield-site',
    name: 'Low-yield Site',
    completion: 60,
    category: 'Compliance',
    description: 'Investigasi dan pemantauan cabang/situs usaha dengan profitabilitas rendah di bawah standar audit.',
    subTasks: [
      { id: 'lys-1', name: 'Audit Operasional Depo Cabang Semarang', completed: true, amount: 0, date: '2026-06-15', notes: 'Telah diaudit, rekomendasi dikirim' },
      { id: 'lys-2', name: 'Analisis Biaya Operasional Cabang Medan', completed: false, amount: 45000000, date: '2026-06-24', notes: 'Ada indikasi pemborosan BBM armada' },
      { id: 'lys-3', name: 'Review Kelayakan Bisnis Outlet Denpasar', completed: true, amount: 0, date: '2026-06-20', notes: 'Rencana relokasi disetujui' },
      { id: 'lys-4', name: 'Evaluasi Produktivitas Sales Team Bandung', completed: false, amount: 0, date: '2026-06-25', notes: 'Underperforming dibanding target' }
    ]
  },
  {
    id: 'consolidation',
    name: 'Consolidation Report',
    completion: 50,
    category: 'Compliance',
    description: 'Konsolidasi laporan keuangan dari seluruh unit usaha/anak cabang sesuai regulasi SAK.',
    subTasks: [
      { id: 'cr-1', name: 'Eliminasi Transaksi Timbal Balik Cabang', completed: true, amount: 0, date: '2026-06-19', notes: 'Selesai di-match' },
      { id: 'cr-2', name: 'Penyelarasan Kebijakan Akuntansi Piutang Ragu', completed: false, amount: 0, date: '2026-06-24', notes: 'Selisih PSAK 71 di Cabang Makassar' },
      { id: 'cr-3', name: 'Penggabungan Laba Rugi 5 Anak Perusahaan', completed: true, amount: 0, date: '2026-06-21', notes: 'Draft konsolidasi tahap 1' },
      { id: 'cr-4', name: 'Penandatanganan Surat Representasi Manajemen', completed: false, amount: 0, date: '2026-06-27', notes: 'Menunggu CEO & CFO' }
    ]
  },
  {
    id: 'branch-inspection',
    name: 'Branch Inspection',
    completion: 20,
    category: 'Compliance',
    description: 'Inspeksi fisik dan administratif langsung terhadap aset & kepatuhan SOP di kantor-kantor cabang.',
    subTasks: [
      { id: 'bi-1', name: 'SOP Compliance Kantor Cabang Surabaya', completed: true, amount: 0, date: '2026-06-18', notes: 'Selesai, kepatuhan 94%' },
      { id: 'bi-2', name: 'Stock Opname Fisik Aset Cabang Balikpapan', completed: false, amount: 890000000, date: '2026-06-24', notes: 'Inspektor dijadwalkan tanggal 26' },
      { id: 'bi-3', name: 'Pengecekan Izin Lingkungan & HO Depot Solo', completed: false, amount: 0, date: '2026-06-25', notes: 'Menunggu dokumen dari dinas setempat' },
      { id: 'bi-4', name: 'Audit Laci Kas Kecil Cabang Yogyakarta', completed: false, amount: 5000000, date: '2026-06-26', notes: 'Pemeriksaan dadakan' }
    ]
  },
  {
    id: 'comp-routine',
    name: 'Monthly Routine',
    completion: 80,
    category: 'Compliance',
    description: 'Pemenuhan rutin pelaporan kepatuhan regulasi eksternal (BKPM/LKPM, OJK, KPPU jika ada).',
    subTasks: [
      { id: 'com-1', name: 'Penyusunan LKPM Triwulan II (BKPM)', completed: true, amount: 0, date: '2026-06-20', notes: 'Draf disetujui' },
      { id: 'com-2', name: 'Pernyataan Kepatuhan Antimonopoli Internal', completed: true, amount: 0, date: '2026-06-15', notes: 'Ditandatangani Legal' },
      { id: 'com-3', name: 'Arsip Dokumen Keputusan Direksi (Rapat Bulanan)', completed: true, amount: 0, date: '2026-06-22', notes: 'Diunggah ke Cloud' },
      { id: 'com-4', name: 'Pembaruan Dokumen NIB & Izin Usaha Tambahan', completed: false, amount: 0, date: '2026-06-28', notes: 'Menunggu verifikasi OSS RBA' }
    ]
  }
];

export const initialTaxDeadlines: TaxDeadline[] = [
  {
    id: 'dl-pph21',
    name: 'Penyetoran PPh Pasal 21 Bulanan',
    dueDate: '2026-07-10', // 10th of next month
    type: 'Bulanan',
    description: 'Batas akhir pembayaran pajak penghasilan karyawan Masa Juni 2026.',
    completed: false
  },
  {
    id: 'dl-pph23',
    name: 'Penyetoran PPh Pasal 23 Bulanan',
    dueDate: '2026-07-10',
    type: 'Bulanan',
    description: 'Batas akhir penyetoran PPh atas jasa, dividen, bunga, dan royalti Masa Juni 2026.',
    completed: false
  },
  {
    id: 'dl-ppn',
    name: 'Pelaporan SPT Masa PPN (Faktur Pajak)',
    dueDate: '2026-06-30', // End of current month
    type: 'Bulanan',
    description: 'Batas akhir pembayaran dan pelaporan PPN Masa Mei 2026. Sangat Krusial!',
    completed: false
  },
  {
    id: 'dl-unifikasi-lapor',
    name: 'Pelaporan SPT Masa Unifikasi Bulanan',
    dueDate: '2026-07-20',
    type: 'Bulanan',
    description: 'Batas akhir pelaporan SPT Unifikasi untuk PPh 22, 23, 15, 4(2) Masa Juni 2026.',
    completed: false
  },
  {
    id: 'dl-pph25',
    name: 'Penyetoran Angsuran PPh Pasal 25',
    dueDate: '2026-07-15',
    type: 'Bulanan',
    description: 'Batas penyetoran angsuran pajak penghasilan badan bulanan Masa Juni 2026.',
    completed: true
  },
  {
    id: 'dl-badan-tahunan',
    name: 'SPT Tahunan PPh Badan Usaha 2025',
    dueDate: '2026-04-30', // Past date, completed!
    type: 'Tahunan',
    description: 'Batas akhir pelaporan Pajak Penghasilan Badan Usaha tahun buku 2025.',
    completed: true
  }
];

export const initialFinancialReports: FinancialReport[] = [
  {
    id: 'fr-jan',
    period: 'Januari 2026',
    revenue: 2150000000,
    cogs: 1450000000,
    operatingExpenses: 400000000,
    taxExpense: 66000000,
    isIntegrated: true
  },
  {
    id: 'fr-feb',
    period: 'Februari 2026',
    revenue: 2300000000,
    cogs: 1550000000,
    operatingExpenses: 410000000,
    taxExpense: 74000000,
    isIntegrated: true
  },
  {
    id: 'fr-mar',
    period: 'Maret 2026',
    revenue: 2540000000,
    cogs: 1680000000,
    operatingExpenses: 420000000,
    taxExpense: 92400000,
    isIntegrated: true
  },
  {
    id: 'fr-apr',
    period: 'April 2026',
    revenue: 2480000000,
    cogs: 1620000000,
    operatingExpenses: 430000000,
    taxExpense: 86000000,
    isIntegrated: true
  },
  {
    id: 'fr-mei',
    period: 'Mei 2026',
    revenue: 2750000000,
    cogs: 1810000000,
    operatingExpenses: 450000000,
    taxExpense: 107800000,
    isIntegrated: true
  },
  {
    id: 'fr-jun',
    period: 'Juni 2026 (Proyeksi/Draft)',
    revenue: 2900000000,
    cogs: 1950000000,
    operatingExpenses: 480000000,
    taxExpense: 103400000,
    isIntegrated: false
  }
];

export const initialProjectUpdates: ProjectUpdate[] = [
  {
    id: 'up-1',
    text: 'Accounting Develop: Tanda Tangan Digital via Accurate 10 Juni 2026, saat ini proses approval Manajemen',
    timestamp: '2026-06-10T10:00:00Z'
  },
  {
    id: 'up-2',
    text: 'Tax Notification: Batas Pelaporan PPN Masa Mei 2026 jatuh tempo pada 30 Juni 2026! Pastikan draf SPT Masa sudah ditinjau.',
    timestamp: '2026-06-24T08:00:00Z'
  },
  {
    id: 'up-3',
    text: 'Compliance Milestone: Audit Kepatuhan SOP Kantor Cabang Surabaya selesai dengan skor kepuasan 94%.',
    timestamp: '2026-06-18T14:30:00Z'
  },
  {
    id: 'up-4',
    text: 'System Update: Integrasi pelaporan keuangan modul e-Bupot Unifikasi sukses diuji untuk transaksi luar negeri.',
    timestamp: '2026-06-23T11:00:00Z'
  }
];

export const initialMeetings = [
  {
    id: 'meet-1',
    title: 'Review SPT Masa PPN Mei 2026',
    datetime: '2026-06-25T10:00:00',
    location: 'Google Meet (online)',
    description: 'Finalisasi draf SPT Masa PPN bersama konsultan pajak sebelum di-submit.'
  },
  {
    id: 'meet-2',
    title: 'Rekonsiliasi Bank dengan Tim SAP',
    datetime: '2026-06-25T14:30:00',
    location: 'Ruang Rapat 2B & Zoom',
    description: 'Penyamaan deviasi transaksi bank bulan Mei antara sistem internal dan rekening koran.'
  },
  {
    id: 'meet-3',
    title: 'Evaluasi SOP Kepatuhan Baru',
    datetime: '2026-06-26T09:00:00',
    location: 'Ruang Direksi (Lantai 4)',
    description: 'Pembahasan rancangan checklist kepatuhan terbaru untuk cabang Surabaya dan Jakarta.'
  }
];

