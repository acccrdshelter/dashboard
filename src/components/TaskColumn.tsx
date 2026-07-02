import React, { useState } from 'react';
import { DashboardTask } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, AlertCircle, EyeOff, Eye } from 'lucide-react';

interface TaskColumnProps {
  title: 'Accounting' | 'Tax' | 'Compliance';
  tasks: DashboardTask[];
  selectedTaskId: string;
  onSelectTask: (taskId: string) => void;
  onHoverTask: (taskId: string) => void;
}

export const TaskColumn: React.FC<TaskColumnProps> = ({
  title,
  tasks,
  selectedTaskId,
  onSelectTask,
  onHoverTask,
}) => {
  const [autoHide, setAutoHide] = useState(false);

  // Calculate section average completion
  const averageCompletion = Math.round(
    tasks.reduce((sum, task) => sum + task.completion, 0) / (tasks.length || 1)
  );

  // Filter based on auto-hide (hide if completed 100%)
  const filteredTasks = autoHide
    ? tasks.filter((task) => task.completion < 100)
    : tasks;

  // Visual styling based on category
  const themeClasses = {
    Accounting: {
      border: 'border-slate-200',
      bg: 'bg-slate-50/50',
      text: 'text-slate-900',
      badgeBg: 'bg-slate-100',
      progress: 'bg-slate-900',
    },
    Tax: {
      border: 'border-slate-200',
      bg: 'bg-slate-50/50',
      text: 'text-slate-900',
      badgeBg: 'bg-slate-100',
      progress: 'bg-emerald-600',
    },
    Compliance: {
      border: 'border-slate-200',
      bg: 'bg-slate-50/50',
      text: 'text-slate-900',
      badgeBg: 'bg-slate-100',
      progress: 'bg-slate-700',
    },
  }[title];

  return (
    <div id={`column-${title.toLowerCase()}`} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full">
      {/* Header */}
      <div className={`p-5 border-b border-slate-200 flex items-center justify-between ${themeClasses.bg}`}>
        <div>
          <h3 className={`text-base font-bold tracking-tight text-slate-900`}>{title}</h3>
          <button
            onClick={() => setAutoHide(!autoHide)}
            className="text-[11px] text-slate-400 hover:text-slate-600 flex items-center gap-1 mt-1 transition-colors font-medium"
          >
            {autoHide ? (
              <>
                <Eye size={12} className="inline" />
                <span>Auto Hide: Aktif (Sembunyikan 100%)</span>
              </>
            ) : (
              <>
                <EyeOff size={12} className="inline" />
                <span>Auto Hide: Nonaktif</span>
              </>
            )}
          </button>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-xl font-extrabold text-slate-900 tracking-tight">
            {averageCompletion}%
          </span>
          <span className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold">Selesai</span>
        </div>
      </div>

      {/* Progress Bar under header */}
      <div className="w-full h-1 bg-slate-100">
        <motion.div
          className={`h-full ${themeClasses.progress}`}
          initial={{ width: 0 }}
          animate={{ width: `${averageCompletion}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      </div>

      {/* Tasks List */}
      <div className="p-4 space-y-2.5 overflow-y-auto flex-1 max-h-[320px] md:max-h-none">
        <AnimatePresence mode="popLayout">
          {filteredTasks.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center py-8 text-xs text-slate-400 italic"
            >
              Semua tugas telah selesai 🎉
            </motion.div>
          ) : (
            filteredTasks.map((task) => {
              const isSelected = selectedTaskId === task.id;
              const isCompleted = task.completion === 100;

              return (
                <motion.div
                  key={task.id}
                  layoutId={`task-${task.id}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  onClick={() => onSelectTask(task.id)}
                  onMouseEnter={() => onHoverTask(task.id)}
                  className={`group relative p-3.5 rounded-xl border cursor-pointer transition-all duration-200 ${
                    isSelected
                      ? 'bg-slate-900 border-slate-900 text-white shadow-md'
                      : 'bg-white border-slate-200 hover:border-slate-400 hover:bg-slate-50/50 text-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className={`font-bold text-xs tracking-tight transition-colors ${
                      isSelected ? 'text-white' : 'text-slate-800 group-hover:text-slate-900'
                    }`}>
                      {task.name}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isCompleted ? (
                        <CheckCircle2 size={13} className={isSelected ? "text-emerald-400 shrink-0" : "text-emerald-600 shrink-0"} />
                      ) : task.completion < 30 ? (
                        <AlertCircle size={13} className={isSelected ? "text-orange-400 shrink-0" : "text-orange-500 shrink-0"} />
                      ) : null}
                      <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                        isCompleted
                          ? isSelected ? 'bg-emerald-950/50 text-emerald-300' : 'bg-emerald-50 text-emerald-700'
                          : task.completion < 50
                          ? isSelected ? 'bg-orange-950/50 text-orange-300' : 'bg-orange-50 text-orange-700'
                          : isSelected ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {task.completion}%
                      </span>
                    </div>
                  </div>

                  {/* Individual Mini Progress Bar */}
                  <div className={`w-full h-1 rounded-full overflow-hidden mt-2 ${
                    isSelected ? 'bg-slate-800' : 'bg-slate-100'
                  }`}>
                    <motion.div
                      className={`h-full rounded-full ${
                        isCompleted
                          ? 'bg-emerald-500'
                          : task.completion < 50
                          ? 'bg-orange-500'
                          : isSelected ? 'bg-white' : 'bg-slate-900'
                      }`}
                      animate={{ width: `${task.completion}%` }}
                      transition={{ duration: 0.4 }}
                    />
                  </div>

                  {/* Active Indicator line on the left */}
                  {isSelected && (
                    <motion.div
                      layoutId="active-indicator"
                      className="absolute left-0 top-3 bottom-3 w-1 rounded-r bg-emerald-400"
                    />
                  )}
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
