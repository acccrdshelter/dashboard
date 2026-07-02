import React, { useState } from 'react';
import { DashboardTask, TaxDeadline, FinancialReport } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { PieChart, BarChart3, CalendarRange, TrendingUp, AlertTriangle, CheckCircle2, DollarSign } from 'lucide-react';

interface InteractiveChartsProps {
  tasks: DashboardTask[];
  deadlines: TaxDeadline[];
  financialReports: FinancialReport[];
  selectedTaskId: string;
}

export const InteractiveCharts: React.FC<InteractiveChartsProps> = ({
  tasks,
  deadlines,
  financialReports,
  selectedTaskId,
}) => {
  const [activeTab, setActiveTab] = useState<'progress' | 'financial' | 'deadlines'>('progress');
  const [hoveredSegment, setHoveredSegment] = useState<string | null>(null);

  // Group and average completion of each category
  const getCategoryStats = () => {
    const categories = ['Accounting', 'Tax', 'Compliance'] as const;
    return categories.map((cat) => {
      const catTasks = tasks.filter((t) => t.category === cat);
      const avg = Math.round(
        catTasks.reduce((sum, t) => sum + t.completion, 0) / (catTasks.length || 1)
      );
      return { name: cat, value: avg };
    });
  };

  const categoryStats = getCategoryStats();
  const teamCompletion = Math.round(
    categoryStats.reduce((sum, s) => sum + s.value, 0) / categoryStats.length
  );

  // Calculate days remaining for tax deadlines based on mock date 2026-06-24
  const calculateDaysRemaining = (dueDateStr: string) => {
    const today = new Date('2026-06-24');
    const due = new Date(dueDateStr);
    const diffTime = due.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const formatRupiah = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(value);
  };

  return (
    <div id="graphics-container" className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col h-full">
      {/* Header and Toggles */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4 mb-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest">Visualisasi Grafik Interaktif</h3>
          <p className="text-xs text-slate-400 mt-1">Analisis metrik kepatuhan tim, keuangan bulanan, dan jadwal pajak.</p>
        </div>
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl shrink-0 w-full sm:w-auto overflow-x-auto border border-slate-200/50">
          <button
            onClick={() => setActiveTab('progress')}
            className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg transition-all whitespace-nowrap ${
              activeTab === 'progress'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <PieChart size={13} /> Progress Tim
          </button>
          <button
            onClick={() => setActiveTab('financial')}
            className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg transition-all whitespace-nowrap ${
              activeTab === 'financial'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <BarChart3 size={13} /> Laporan Keuangan
          </button>
          <button
            onClick={() => setActiveTab('deadlines')}
            className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg transition-all whitespace-nowrap ${
              activeTab === 'deadlines'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <CalendarRange size={13} /> Tenggat Pajak
          </button>
        </div>
      </div>

      {/* Main Graph Stage */}
      <div className="flex-1 flex flex-col justify-center min-h-[250px] relative">
        <AnimatePresence mode="wait">
          {activeTab === 'progress' && (
            <motion.div
              key="progress-chart"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.3 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center"
            >
              {/* SVG Donut Chart */}
              <div className="flex justify-center relative py-2">
                <svg width="220" height="220" viewBox="0 0 220 220" className="transform -rotate-90">
                  <circle cx="110" cy="110" r="85" fill="transparent" stroke="#f1f5f9" strokeWidth="22" />
                  {/* Accounting segment */}
                  <motion.circle
                    cx="110"
                    cy="110"
                    r="85"
                    fill="transparent"
                    stroke="#0f172a" /* slate-900 */
                    strokeWidth={hoveredSegment === 'Accounting' ? '28' : '22'}
                    strokeDasharray={`${(categoryStats[0].value / 300) * 534} 534`}
                    strokeDashoffset="0"
                    strokeLinecap="round"
                    onMouseEnter={() => setHoveredSegment('Accounting')}
                    onMouseLeave={() => setHoveredSegment(null)}
                    className="transition-all duration-200 cursor-pointer"
                  />
                  {/* Tax segment */}
                  <motion.circle
                    cx="110"
                    cy="110"
                    r="85"
                    fill="transparent"
                    stroke="#059669" /* emerald-600 */
                    strokeWidth={hoveredSegment === 'Tax' ? '28' : '22'}
                    strokeDasharray={`${(categoryStats[1].value / 300) * 534} 534`}
                    strokeDashoffset={`-${(categoryStats[0].value / 300) * 534}`}
                    strokeLinecap="round"
                    onMouseEnter={() => setHoveredSegment('Tax')}
                    onMouseLeave={() => setHoveredSegment(null)}
                    className="transition-all duration-200 cursor-pointer"
                  />
                  {/* Compliance segment */}
                  <motion.circle
                    cx="110"
                    cy="110"
                    r="85"
                    fill="transparent"
                    stroke="#475569" /* slate-600 */
                    strokeWidth={hoveredSegment === 'Compliance' ? '28' : '22'}
                    strokeDasharray={`${(categoryStats[2].value / 300) * 534} 534`}
                    strokeDashoffset={`-${((categoryStats[0].value + categoryStats[1].value) / 300) * 534}`}
                    strokeLinecap="round"
                    onMouseEnter={() => setHoveredSegment('Compliance')}
                    onMouseLeave={() => setHoveredSegment(null)}
                    className="transition-all duration-200 cursor-pointer"
                  />
                </svg>
                {/* Center text for overall Team Completion */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-3xl font-black text-slate-900 tracking-tight">{teamCompletion}%</span>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Completion</span>
                </div>
              </div>

              {/* Legend and stats info */}
              <div className="space-y-3.5">
                <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Progress Tim Tiap Divisi</h4>
                {categoryStats.map((stat) => (
                  <div
                    key={stat.name}
                    onMouseEnter={() => setHoveredSegment(stat.name)}
                    onMouseLeave={() => setHoveredSegment(null)}
                    className={`p-3 rounded-xl border transition-all ${
                      hoveredSegment === stat.name
                        ? 'bg-slate-50 border-slate-300 translate-x-1 shadow-xs'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <span className={`w-3 h-3 rounded-full ${
                          stat.name === 'Accounting' ? 'bg-slate-900' : stat.name === 'Tax' ? 'bg-emerald-600' : 'bg-slate-600'
                        }`} />
                        <span className="text-xs font-bold text-slate-800">{stat.name}</span>
                      </div>
                      <span className="text-xs font-mono font-bold text-slate-900">{stat.value}% Selesai</span>
                    </div>
                    {/* Tiny stats representation */}
                    <div className="w-full h-1.5 bg-slate-100 rounded-full mt-2.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          stat.name === 'Accounting' ? 'bg-slate-900' : stat.name === 'Tax' ? 'bg-emerald-600' : 'bg-slate-600'
                        }`}
                        style={{ width: `${stat.value}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === 'financial' && (
            <motion.div
              key="financial-chart"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              {/* Financial bar charts via customized SVG-style components */}
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Performa Laba Rugi 2026</span>
                <div className="flex items-center gap-3 text-[10px] font-bold text-slate-400">
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-slate-900 rounded-xs inline-block"></span> Revenue</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-slate-400 rounded-xs inline-block"></span> COGS</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-emerald-600 rounded-xs inline-block"></span> Net Profit</span>
                </div>
              </div>

              {/* Bar graph representing the months in data.ts */}
              <div className="h-44 flex items-end justify-between border-b border-l border-slate-200 pb-1 pl-2 gap-2 mt-2 pt-4">
                {financialReports.map((report) => {
                  const netProfit = report.revenue - report.cogs - report.operatingExpenses - report.taxExpense;
                  // Max revenue for scaling bar heights (3 Billion IDR)
                  const scaleMax = 3200000000;
                  const revHeight = Math.max(10, (report.revenue / scaleMax) * 120);
                  const cogsHeight = Math.max(10, (report.cogs / scaleMax) * 120);
                  const profitHeight = Math.max(10, (netProfit / scaleMax) * 120);

                  return (
                    <div key={report.id} className="flex-1 flex flex-col items-center group relative">
                      {/* Tooltip on Hover */}
                      <div className="absolute bottom-full mb-2 bg-slate-900 text-white text-[10px] p-2.5 rounded-xl shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10 w-44 text-left border border-slate-800">
                        <p className="font-bold border-b border-slate-800 pb-1 mb-1">{report.period}</p>
                        <p className="text-slate-300 font-mono">Rev: {formatRupiah(report.revenue)}</p>
                        <p className="text-slate-400 font-mono">COGS: {formatRupiah(report.cogs)}</p>
                        <p className="text-emerald-400 font-bold font-mono">Profit: {formatRupiah(netProfit)}</p>
                      </div>

                      <div className="flex items-end justify-center gap-1 w-full h-32">
                        {/* Revenue Bar */}
                        <div
                          className="w-2.5 bg-slate-900 rounded-t-sm group-hover:bg-slate-800 transition-all duration-200"
                          style={{ height: `${revHeight}px` }}
                        />
                        {/* COGS Bar */}
                        <div
                          className="w-2.5 bg-slate-400 rounded-t-sm group-hover:bg-slate-500 transition-all duration-200"
                          style={{ height: `${cogsHeight}px` }}
                        />
                        {/* Profit Bar */}
                        <div
                          className="w-2.5 bg-emerald-600 rounded-t-sm group-hover:bg-emerald-500 transition-all duration-200"
                          style={{ height: `${profitHeight}px` }}
                        />
                      </div>
                      <span className="text-[9px] text-slate-400 font-bold mt-1.5 font-mono tracking-tighter truncate max-w-full text-center">
                        {report.period.split(' ')[0]}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Quick Insights from Integrated Finance */}
              <div className="grid grid-cols-2 gap-3 mt-1.5">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2.5">
                  <TrendingUp className="text-slate-900 shrink-0" size={16} />
                  <div>
                    <span className="text-[9px] font-bold text-slate-400 uppercase block">Rerata Margin Pendapatan</span>
                    <span className="text-xs font-bold text-slate-800">Gross Margin ~34.1%</span>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2.5">
                  <CheckCircle2 className="text-emerald-600 shrink-0" size={16} />
                  <div>
                    <span className="text-[9px] font-bold text-slate-400 uppercase block">Proyeksi Laba Bersih Juni</span>
                    <span className="text-xs font-bold text-slate-800">Rp 366.600.000</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'deadlines' && (
            <motion.div
              key="deadlines-chart"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-3"
            >
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Pemantau Tenggat Pajak Otomatis (Juni 2026)</span>
                <span className="text-[10px] bg-slate-100 text-slate-600 font-bold px-1.5 py-0.5 rounded">Hari Ini: 24 Juni 2026</span>
              </div>

              <div className="space-y-2 max-h-[190px] overflow-y-auto pr-1">
                {deadlines.map((dl) => {
                  const daysLeft = calculateDaysRemaining(dl.dueDate);
                  const isPast = daysLeft < 0;

                  let alertColor = 'border-slate-100 bg-white text-slate-700';
                  let badge = '';

                  if (dl.completed) {
                    alertColor = 'border-emerald-100 bg-emerald-50/20 text-emerald-800';
                    badge = 'Selesai Dilaporkan';
                  } else if (isPast) {
                    alertColor = 'border-slate-200 bg-slate-50 text-slate-400';
                    badge = 'Terlewati';
                  } else if (daysLeft <= 3) {
                    alertColor = 'border-rose-200 bg-rose-50/60 text-rose-800 animate-pulse';
                    badge = `Kritis! H-${daysLeft}`;
                  } else if (daysLeft <= 7) {
                    alertColor = 'border-amber-200 bg-amber-50/60 text-amber-800';
                    badge = `H-${daysLeft}`;
                  } else {
                    alertColor = 'border-blue-100 bg-blue-50/20 text-blue-800';
                    badge = `H-${daysLeft} (Aman)`;
                  }

                  return (
                    <div
                      key={dl.id}
                      className={`p-3 rounded-xl border flex items-center justify-between text-xs transition-all ${alertColor}`}
                    >
                      <div className="flex items-center gap-2 flex-1 min-w-0 pr-2">
                        {dl.completed ? (
                          <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                        ) : daysLeft <= 7 ? (
                          <AlertTriangle size={16} className="text-rose-500 shrink-0" />
                        ) : (
                          <CalendarRange size={16} className="text-slate-600 shrink-0" />
                        )}
                        <div className="truncate">
                          <p className="font-bold truncate text-slate-900">{dl.name}</p>
                          <p className="text-[10px] text-slate-400 truncate">{dl.description}</p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-lg font-mono ${
                          dl.completed
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : daysLeft <= 3
                            ? 'bg-rose-100 text-rose-800 border border-rose-200'
                            : 'bg-slate-100 text-slate-800 border border-slate-200'
                        }`}>
                          {badge}
                        </span>
                        <p className="text-[9px] text-slate-400 mt-0.5 font-mono font-medium">Batas: {dl.dueDate}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
