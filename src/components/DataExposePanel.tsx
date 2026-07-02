import React, { useState } from 'react';
import { DashboardTask, SubTask } from '../types';
import { motion } from 'motion/react';
import { CheckSquare, Square, Plus, Trash2, Calculator, Calendar, FileText, Percent, RefreshCw, AlertCircle } from 'lucide-react';

interface DataExposePanelProps {
  task: DashboardTask | undefined;
  onUpdateTask: (updatedTask: DashboardTask) => void;
}

export const DataExposePanel: React.FC<DataExposePanelProps> = ({ task, onUpdateTask }) => {
  const [newSubTaskName, setNewSubTaskName] = useState('');
  const [newSubTaskAmount, setNewSubTaskAmount] = useState('');
  const [newSubTaskNotes, setNewSubTaskNotes] = useState('');

  // Local state for calculations (GPM Analysis calculator, Tax calc, etc.)
  const [simulatedRevenue, setSimulatedRevenue] = useState(2900000000);
  const [simulatedCOGS, setSimulatedCOGS] = useState(1950000000);

  if (!task) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 border-dashed p-12 text-center text-slate-400 flex flex-col items-center justify-center h-full min-h-[350px]">
        <FileText size={48} className="text-slate-300 mb-3 animate-pulse" />
        <p className="font-semibold text-slate-700">Arahkan kursor atau Klik salah satu laporan</p>
        <p className="text-xs text-slate-400 mt-1">Detail data "Data Expose" dan kontrol interaktif akan muncul di sini.</p>
      </div>
    );
  }

  // Toggle sub-task status
  const handleToggleSubTask = (subTaskId: string) => {
    const updatedSubTasks = task.subTasks.map((st) =>
      st.id === subTaskId ? { ...st, completed: !st.completed } : st
    );

    // Recalculate completion percentage
    const completedCount = updatedSubTasks.filter((st) => st.completed).length;
    const totalCount = updatedSubTasks.length;
    const newCompletion = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    onUpdateTask({
      ...task,
      subTasks: updatedSubTasks,
      completion: newCompletion,
    });
  };

  // Add a new sub-task
  const handleAddSubTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubTaskName.trim()) return;

    const newSub: SubTask = {
      id: `new-${Date.now()}`,
      name: newSubTaskName.trim(),
      completed: false,
      amount: newSubTaskAmount ? parseFloat(newSubTaskAmount) : undefined,
      date: new Date().toISOString().split('T')[0],
      notes: newSubTaskNotes.trim() || undefined,
    };

    const updatedSubTasks = [...task.subTasks, newSub];
    const completedCount = updatedSubTasks.filter((st) => st.completed).length;
    const totalCount = updatedSubTasks.length;
    const newCompletion = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    onUpdateTask({
      ...task,
      subTasks: updatedSubTasks,
      completion: newCompletion,
    });

    setNewSubTaskName('');
    setNewSubTaskAmount('');
    setNewSubTaskNotes('');
  };

  // Delete a sub-task
  const handleDeleteSubTask = (subTaskId: string) => {
    const updatedSubTasks = task.subTasks.filter((st) => st.id !== subTaskId);
    const completedCount = updatedSubTasks.filter((st) => st.completed).length;
    const totalCount = updatedSubTasks.length;
    const newCompletion = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    onUpdateTask({
      ...task,
      subTasks: updatedSubTasks,
      completion: newCompletion,
    });
  };

  // Utility to format Indonesian Rupiah
  const formatRupiah = (value: number | undefined) => {
    if (value === undefined || isNaN(value)) return '-';
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(value);
  };

  // Rendering specific custom calculators or extra data based on selected task
  const renderCustomWidget = () => {
    if (task.id === 'gpm-analysis') {
      const simulatedGPM = Math.round(((simulatedRevenue - simulatedCOGS) / simulatedRevenue) * 100);
      return (
        <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-widest mb-2.5 flex items-center gap-1.5">
            <Calculator size={13} className="text-slate-500" /> GPM Interactive Simulator
          </h4>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div>
              <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">Revenue (Pendapatan)</label>
              <input
                type="range"
                min="1000000000"
                max="5000000000"
                step="50000000"
                value={simulatedRevenue}
                onChange={(e) => setSimulatedRevenue(Number(e.target.value))}
                className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer mt-1.5"
              />
              <span className="text-xs font-mono font-bold text-slate-700 block mt-1">{formatRupiah(simulatedRevenue)}</span>
            </div>
            <div>
              <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">COGS (HPP)</label>
              <input
                type="range"
                min="500000000"
                max="3500000000"
                step="50000000"
                value={simulatedCOGS}
                onChange={(e) => setSimulatedCOGS(Number(e.target.value))}
                className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer mt-1.5"
              />
              <span className="text-xs font-mono font-bold text-slate-700 block mt-1">{formatRupiah(simulatedCOGS)}</span>
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-slate-200 pt-2.5">
            <span className="text-xs text-slate-600 font-medium">Simulasi Gross Profit Margin:</span>
            <span className={`text-xs font-bold px-2 py-0.5 rounded-lg border ${
              simulatedGPM >= 25 
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                : 'bg-orange-50 border-orange-200 text-orange-800'
            }`}>
              {simulatedGPM}%
            </span>
          </div>
          <p className="text-[10px] text-slate-400 mt-2 font-medium">Standard kepatuhan internal mengharuskan rasio GPM konsolidasi berada di atas 25%.</p>
        </div>
      );
    }

    if (task.id === 'faktur-pajak') {
      // Calculate simulated tax (PPN)
      const pk = task.subTasks.find(s => s.id === 'fp-1')?.amount || 0;
      const pm = task.subTasks.find(s => s.id === 'fp-2')?.amount || 0;
      const outstanding = pk - pm;

      return (
        <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-widest mb-2.5 flex items-center gap-1.5">
            <Percent size={13} className="text-slate-500" /> Ringkasan Perhitungan PPN (Masa Juni)
          </h4>
          <div className="space-y-1.5 text-xs text-slate-700 font-mono">
            <div className="flex justify-between">
              <span>PPN Keluaran (PK):</span>
              <span className="text-slate-800 font-medium">{formatRupiah(pk)}</span>
            </div>
            <div className="flex justify-between">
              <span>PPN Masukan (PM):</span>
              <span className="text-slate-400">({formatRupiah(pm)})</span>
            </div>
            <div className="border-t border-slate-200 my-1 pt-1.5 flex justify-between font-bold text-slate-900">
              <span>PPN Kurang Bayar:</span>
              <span className="text-slate-900 font-extrabold">{formatRupiah(outstanding)}</span>
            </div>
          </div>
          <p className="text-[10px] text-slate-400 mt-2 font-medium">Batas bayar & lapor PPN Masa Juni adalah tanggal 30 Juli 2026.</p>
        </div>
      );
    }

    if (task.id === 'bank-rec') {
      const reconciledCount = task.subTasks.filter(s => s.completed).length;
      const totalCount = task.subTasks.length;
      return (
        <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
          <RefreshCw size={20} className="text-slate-600 shrink-0 animate-spin" style={{ animationDuration: '8s' }} />
          <div>
            <h4 className="text-xs font-bold text-slate-800">Status Rekonsiliasi Real-time</h4>
            <p className="text-xs text-slate-600 mt-0.5">
              {reconciledCount} dari {totalCount} rekening berhasil dicocokkan dengan buku besar.
            </p>
            <div className="w-48 bg-slate-200 h-1 rounded-full overflow-hidden mt-2">
              <div className="bg-slate-900 h-full" style={{ width: `${(reconciledCount / totalCount) * 100}%` }}></div>
            </div>
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <div id="data-expose-container" className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 h-full flex flex-col justify-between">
      <div>
        {/* Title Block */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-slate-900 text-white text-[9px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider">
                {task.category}
              </span>
              <span className="text-xs font-semibold text-slate-400">Data Expose</span>
            </div>
            <h3 className="text-base font-bold text-slate-900 mt-1.5 tracking-tight">{task.name}</h3>
          </div>
          <div className="text-right">
            <span className="text-xl font-black text-slate-900 tracking-tight">{task.completion}%</span>
            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Selesai</p>
          </div>
        </div>

        {/* Description */}
        <p className="text-xs text-slate-500 mt-3 font-medium leading-relaxed">
          {task.description}
        </p>

        {/* Interactive Sub-task Checklists */}
        <div className="mt-5 space-y-2.5">
          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">
            Status Aktivitas & Dokumen Pendukung
          </h4>
          <div className="space-y-2 max-h-[170px] overflow-y-auto pr-1">
            {task.subTasks.map((st) => (
              <div
                key={st.id}
                className={`flex items-start justify-between p-3 rounded-xl border transition-all ${
                  st.completed
                    ? 'bg-slate-50/50 border-slate-100 opacity-75'
                    : 'bg-white border-slate-200 shadow-xs'
                }`}
              >
                <div
                  className="flex items-start gap-2.5 cursor-pointer flex-1"
                  onClick={() => handleToggleSubTask(st.id)}
                >
                  <button className="mt-0.5 shrink-0 transition-transform active:scale-95 text-slate-500 hover:text-slate-800">
                    {st.completed ? (
                      <CheckSquare size={15} className="text-slate-900" />
                    ) : (
                      <Square size={15} className="text-slate-300 hover:text-slate-500" />
                    )}
                  </button>
                  <div className="text-left">
                    <p className={`text-xs font-bold tracking-tight ${
                      st.completed ? 'line-through text-slate-400' : 'text-slate-800'
                    }`}>
                      {st.name}
                    </p>
                    {st.notes && (
                      <span className="text-[10px] text-slate-400 block font-medium leading-tight mt-0.5">
                        Note: {st.notes}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0 pl-2">
                  <div className="text-right">
                    {st.amount !== undefined && st.amount > 0 && (
                      <span className="text-xs font-mono font-bold text-slate-700 block">
                        {formatRupiah(st.amount)}
                      </span>
                    )}
                    {st.date && (
                      <span className="text-[9px] text-slate-400 font-mono block">
                        {st.date}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => handleDeleteSubTask(st.id)}
                    className="text-slate-300 hover:text-rose-500 p-1 rounded-md hover:bg-slate-50 transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Custom Widget (Calculator/Formula) */}
        {renderCustomWidget()}
      </div>

      {/* Add new Sub-Task Form */}
      <form onSubmit={handleAddSubTask} className="mt-5 border-t border-slate-100 pt-4">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2.5">
          + Integrasikan Data Baru / Sub-Aktivitas
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-2">
          <input
            type="text"
            placeholder="Nama transaksi / laporan"
            value={newSubTaskName}
            onChange={(e) => setNewSubTaskName(e.target.value)}
            className="text-xs border border-slate-200 rounded-xl p-2.5 focus:ring-1 focus:ring-slate-900 outline-none w-full bg-slate-50/50"
          />
          <input
            type="number"
            placeholder="Jumlah (Rupiah - Opsional)"
            value={newSubTaskAmount}
            onChange={(e) => setNewSubTaskAmount(e.target.value)}
            className="text-xs border border-slate-200 rounded-xl p-2.5 focus:ring-1 focus:ring-slate-900 outline-none w-full bg-slate-50/50"
          />
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Catatan kecil / memo"
            value={newSubTaskNotes}
            onChange={(e) => setNewSubTaskNotes(e.target.value)}
            className="text-xs border border-slate-200 rounded-xl p-2.5 focus:ring-1 focus:ring-slate-900 outline-none flex-1 bg-slate-50/50"
          />
          <button
            type="submit"
            className="bg-slate-900 text-white rounded-xl px-4 py-1.5 hover:bg-slate-800 text-xs font-bold flex items-center gap-1 transition-colors active:scale-95 shrink-0"
          >
            <Plus size={14} /> Tambah
          </button>
        </div>
      </form>
    </div>
  );
};
