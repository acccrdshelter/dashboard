import React, { useState } from 'react';
import { FinancialReport } from '../types';
import { FileSpreadsheet, Plus, UploadCloud, CheckCircle2, AlertTriangle, ArrowUpRight } from 'lucide-react';

interface FinancialIntegrationProps {
  reports: FinancialReport[];
  onAddReport: (report: FinancialReport) => void;
  onToggleIntegration: (id: string) => void;
}

export const FinancialIntegration: React.FC<FinancialIntegrationProps> = ({
  reports,
  onAddReport,
  onToggleIntegration,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [period, setPeriod] = useState('');
  const [revenue, setRevenue] = useState('');
  const [cogs, setCogs] = useState('');
  const [opex, setOpex] = useState('');
  const [tax, setTax] = useState('');

  const formatRupiah = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(value);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!period || !revenue || !cogs || !opex || !tax) return;

    const newReport: FinancialReport = {
      id: `fr-${Date.now()}`,
      period,
      revenue: parseFloat(revenue),
      cogs: parseFloat(cogs),
      operatingExpenses: parseFloat(opex),
      taxExpense: parseFloat(tax),
      isIntegrated: true,
    };

    onAddReport(newReport);
    setPeriod('');
    setRevenue('');
    setCogs('');
    setOpex('');
    setTax('');
    setIsOpen(false);
  };

  // Drag and drop simulation state
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      // Simulate reading spreadsheet file
      const fileName = e.dataTransfer.files[0].name;
      const cleanPeriod = fileName.replace(/\.[^/.]+$/, "").replace("Laporan_Keuangan_", "");

      // Pre-fill mock data for integration
      setPeriod(cleanPeriod || 'Juni 2026');
      setRevenue('2950000000');
      setCogs('1890000000');
      setOpex('470000000');
      setTax('106000000');
      setIsOpen(true);
    }
  };

  return (
    <div id="financial-integration-panel" className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col h-full">
      <div className="flex justify-between items-start border-b border-slate-100 pb-4 mb-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest">Integrasi Laporan Keuangan</h3>
          <p className="text-xs text-slate-400 mt-1">Hubungkan draf atau unggah file Accurate / SAP untuk kalkulasi otomatis.</p>
        </div>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="bg-slate-900 text-white rounded-xl px-4 py-1.5 hover:bg-slate-800 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Plus size={14} /> {isOpen ? 'Tutup Form' : 'Integrasi Manual'}
        </button>
      </div>

      {isOpen && (
        <form onSubmit={handleSubmit} className="bg-slate-50 border border-slate-200 p-4 rounded-xl mb-4 space-y-3 animate-fadeIn">
          <h4 className="text-xs font-bold text-slate-800">Form Integrasi Laporan Keuangan Baru</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">Periode Laporan</label>
              <input
                type="text"
                placeholder="Contoh: Juni 2026"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="text-xs border border-slate-200 rounded-xl p-2.5 mt-1.5 w-full bg-white focus:ring-1 focus:ring-slate-900 outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">Pendapatan (Revenue)</label>
              <input
                type="number"
                placeholder="Rp"
                value={revenue}
                onChange={(e) => setRevenue(e.target.value)}
                className="text-xs border border-slate-200 rounded-xl p-2.5 mt-1.5 w-full bg-white focus:ring-1 focus:ring-slate-900 outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">Harga Pokok Penjualan (HPP / COGS)</label>
              <input
                type="number"
                placeholder="Rp"
                value={cogs}
                onChange={(e) => setCogs(e.target.value)}
                className="text-xs border border-slate-200 rounded-xl p-2.5 mt-1.5 w-full bg-white focus:ring-1 focus:ring-slate-900 outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">Biaya Operasional (Opex)</label>
              <input
                type="number"
                placeholder="Rp"
                value={opex}
                onChange={(e) => setOpex(e.target.value)}
                className="text-xs border border-slate-200 rounded-xl p-2.5 mt-1.5 w-full bg-white focus:ring-1 focus:ring-slate-900 outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">Estimasi Beban Pajak (Tax Expense)</label>
              <input
                type="number"
                placeholder="Rp"
                value={tax}
                onChange={(e) => setTax(e.target.value)}
                className="text-xs border border-slate-200 rounded-xl p-2.5 mt-1.5 w-full bg-white focus:ring-1 focus:ring-slate-900 outline-none"
                required
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-xs font-bold px-3 py-1.5 border border-slate-200 rounded-xl text-slate-500 hover:bg-slate-100 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl px-4 py-1.5 transition-colors"
            >
              Simpan & Hubungkan
            </button>
          </div>
        </form>
      )}

      {/* Drag & Drop Spreadsheet Area */}
      <div
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-xl p-5 text-center mb-4 transition-all flex flex-col items-center justify-center cursor-pointer ${
          dragActive
            ? 'border-emerald-500 bg-emerald-50/50 scale-[1.01]'
            : 'border-slate-200 hover:border-slate-400 bg-slate-50/30'
        }`}
      >
        <UploadCloud size={24} className={`mb-1.5 ${dragActive ? 'text-emerald-500' : 'text-slate-400'}`} />
        <span className="text-xs font-bold text-slate-700">Tarik & Lepas Laporan Keuangan di sini</span>
        <span className="text-[10px] text-slate-400 mt-0.5">Mendukung .xlsx, .xls, .csv dari e-Ledger Accurate / SAP</span>
      </div>

      {/* Integrated Laporan List */}
      <div className="flex-1 space-y-2.5 overflow-y-auto max-h-[160px] pr-1">
        {reports.map((report) => {
          const netProfit = report.revenue - report.cogs - report.operatingExpenses - report.taxExpense;
          const gpm = Math.round(((report.revenue - report.cogs) / report.revenue) * 100);

          return (
            <div
              key={report.id}
              className={`p-3.5 rounded-xl border flex items-center justify-between text-xs transition-all ${
                report.isIntegrated
                  ? 'bg-emerald-50/20 border-emerald-100'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-start gap-2 min-w-0 flex-1">
                <FileSpreadsheet size={16} className={report.isIntegrated ? 'text-emerald-600' : 'text-slate-400'} />
                <div className="truncate">
                  <span className="font-bold text-slate-850">{report.period}</span>
                  <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400 font-medium">
                    <span>Rev: {formatRupiah(report.revenue)}</span>
                    <span>•</span>
                    <span>GPM: <b className={gpm >= 25 ? 'text-emerald-600' : 'text-rose-500'}>{gpm}%</b></span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0 pl-2">
                <div className="text-right">
                  <span className="font-mono font-bold text-slate-800 block">
                    Profit: {formatRupiah(netProfit)}
                  </span>
                  <span className={`text-[9px] font-bold flex items-center justify-end gap-1 mt-0.5 ${
                    report.isIntegrated ? 'text-emerald-600' : 'text-amber-600'
                  }`}>
                    {report.isIntegrated ? (
                      <>
                        <CheckCircle2 size={10} /> Terintegrasi
                      </>
                    ) : (
                      <>
                        <AlertTriangle size={10} /> Draf
                      </>
                    )}
                  </span>
                </div>
                <button
                  onClick={() => onToggleIntegration(report.id)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                    report.isIntegrated
                      ? 'border-slate-200 text-slate-500 hover:bg-slate-50 bg-white shadow-xs'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  }`}
                >
                  {report.isIntegrated ? 'Putus' : 'Hubungkan'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
