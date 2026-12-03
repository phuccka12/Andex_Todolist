'use client';

import React from 'react';
import { TaskItem } from '../lib/types';
import { AppTheme } from '../lib/settingsStorage';

interface BentoTrackerCardsProps {
  tasks: TaskItem[];
  theme?: AppTheme;
  christmasMode?: boolean;
}

export const BentoTrackerCards: React.FC<BentoTrackerCardsProps> = ({
  tasks,
  theme = 'slate',
}) => {
  const totalTasks = tasks.length;
  const inProgressCount = tasks.filter((t) => t.column === 'in_progress').length;
  const reviewCount = tasks.filter((t) => t.column === 'editing' || t.column === 'in_review').length;
  const doneCount = tasks.filter((t) => t.column === 'done').length;

  const completionRate = totalTasks > 0 ? Math.round((doneCount / totalTasks) * 100) : 0;
  const totalMinutes = tasks.reduce((acc, t) => acc + (t.time_box?.duration_minutes || 90), 0);
  const totalHours = (totalMinutes / 60).toFixed(1);

  const isDark = theme === 'midnight';

  return (
    <div
      className={`rounded-2xl px-4 py-2 border flex items-center justify-between gap-4 flex-wrap select-none shrink-0 text-xs ${
        isDark
          ? 'bg-[#12151E] border-white/[0.08] text-slate-200'
          : 'bg-white/90 border-slate-200/80 text-slate-700'
      }`}
    >
      <div className="flex items-center gap-4 sm:gap-6 flex-wrap">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-rose-500" />
          <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Tổng lịch:</span>
          <strong className={`font-bold tabular-nums ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {totalTasks}
          </strong>
          <span className={`hidden sm:inline text-[11px] ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
            ({totalHours}h)
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-amber-500" />
          <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Đang học:</span>
          <strong className={`font-bold tabular-nums ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {inProgressCount}
          </strong>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-sky-500" />
          <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Chờ ôn:</span>
          <strong className={`font-bold tabular-nums ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {reviewCount}
          </strong>
        </div>
      </div>

      <div className="flex items-center gap-2.5 ml-auto">
        <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>
          Hoàn thành{' '}
          <strong className={`font-bold tabular-nums ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
            {completionRate}%
          </strong>
        </span>
        <div className={`w-20 sm:w-24 h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-slate-100'}`}>
          <div
            className="h-full bg-emerald-500 rounded-full transition-all duration-300"
            style={{ width: `${completionRate}%` }}
          />
        </div>
      </div>
    </div>
  );
};
