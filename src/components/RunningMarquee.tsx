import React, { useState } from 'react';
import { ProjectUpdate } from '../types';
import { Plus, Megaphone, Calendar } from 'lucide-react';

interface RunningMarqueeProps {
  updates: ProjectUpdate[];
  onAddUpdate: (text: string) => void;
}

export const RunningMarquee: React.FC<RunningMarqueeProps> = ({ updates, onAddUpdate }) => {
  const [newUpdateText, setNewUpdateText] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  // Form submit
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUpdateText.trim()) return;
    onAddUpdate(newUpdateText.trim());
    setNewUpdateText('');
    setIsAdding(false);
  };

  // Combine updates into one long string separated by elegant bullet designs
  const marqueeText = updates.map((u) => u.text).join('   •   ');

  return (
    <div id="project-marquee-panel" className="bg-slate-900 text-white rounded-2xl shadow-sm border border-slate-900 p-5 relative overflow-hidden">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Left Badge */}
        <div className="flex items-center gap-3 shrink-0 self-start md:self-auto">
          <span className="bg-white/10 text-white text-[9px] font-bold px-2.5 py-1 rounded-lg uppercase tracking-widest flex items-center gap-1">
            <Megaphone size={12} /> Update Proyek
          </span>
          <button
            onClick={() => setIsAdding(!isAdding)}
            className="text-xs text-slate-400 hover:text-white transition-colors font-bold underline cursor-pointer"
          >
            {isAdding ? 'Tutup Input' : '+ Tambah Update'}
          </button>
        </div>

        {/* The Running Marquee Container */}
        {!isAdding ? (
          <div className="flex-1 overflow-hidden relative w-full h-7 flex items-center bg-slate-950 rounded-xl border border-slate-800/80 px-3">
            {/* Soft edge gradients */}
            <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-slate-950 to-transparent z-10 pointer-events-none" />
            <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-slate-950 to-transparent z-10 pointer-events-none" />

            {/* Scrolling text */}
            <div className="animate-marquee whitespace-nowrap text-xs font-semibold font-mono text-emerald-400 flex items-center gap-4">
              <span>{marqueeText}</span>
              {/* Duplicate for infinite seamless scroll */}
              <span>{marqueeText}</span>
            </div>
          </div>
        ) : (
          /* Inline adding form to expand the updates in real-time */
          <form onSubmit={handleSubmit} className="flex-1 flex gap-2 w-full animate-fadeIn">
            <input
              type="text"
              placeholder="Masukkan berita update proyek terbaru... (misal: Pajak Badan Selesai Audit)"
              value={newUpdateText}
              onChange={(e) => setNewUpdateText(e.target.value)}
              className="bg-slate-950 border border-slate-800 text-xs rounded-xl p-2 px-3 focus:outline-none focus:ring-1 focus:ring-white text-white flex-1"
              autoFocus
            />
            <button
              type="submit"
              className="bg-white hover:bg-slate-200 text-slate-900 font-bold text-xs rounded-xl px-4 py-1.5 transition-colors shrink-0"
            >
              Simpan
            </button>
          </form>
        )}

        {/* Right Timestamp / Meta */}
        <div className="text-[9px] text-slate-400 font-mono flex items-center gap-1.5 self-end md:self-auto shrink-0 uppercase tracking-wider font-semibold">
          <Calendar size={12} /> 24 Juni 2026 14.00 WIB
        </div>
      </div>
    </div>
  );
};
