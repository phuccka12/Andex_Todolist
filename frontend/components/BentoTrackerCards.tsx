'use client';

import React from 'react';
import { TaskItem } from '../lib/types';
import { CheckCircle2, Clock, Flame, ListTodo } from 'lucide-react';
import { AppTheme } from '../lib/settingsStorage';

interface BentoTrackerCardsProps {
  tasks: TaskItem[];
  theme?: AppTheme;
  christmasMode?: boolean;
}

export const BentoTrackerCards: React.FC<BentoTrackerCardsProps> = ({
  tasks,
  theme = 'slate',
  christmasMode = true,
}) => {
  const totalTasks = tasks.length;
  const inProgressTasks = tasks.filter((t) => t.column === 'in_progress');
  const editingTasks = tasks.filter((t) => t.column === 'editing' || t.column === 'in_review');
  const doneTasks = tasks.filter((t) => t.column === 'done');

  const completionRate = totalTasks > 0 ? Math.round((doneTasks.length / totalTasks) * 100) : 0;
  const totalMinutes = tasks.reduce((acc, t) => acc + (t.time_box?.duration_minutes || 90), 0);
  const totalHours = (totalMinutes / 60).toFixed(1);

  const isDark = theme === 'midnight';

  const CARDS = [
    {
      id: 'total',
      title: 'Tổng lịch học',
      metric: `${totalTasks}`,
      unit: 'buổi',
      subtitle: `${totalHours}h đã lên lịch`,
      cardBg: 'bg-gradient-to-br from-[#FFF5F5] to-[#FFFFFF]',
      xmasBorder: 'border-t-4 border-t-[#DC2626]',
      xmasSticker: '/images/christmas/stickers/dog-golden-santa.png',
      iconBg: isDark ? 'bg-indigo-500/15 text-indigo-400' : 'bg-[#E11D48] text-white border-2 border-[#0F172A]',
      accentDot: 'bg-[#E11D48]',
      icon: ListTodo,
    },
    {
      id: 'progress',
      title: 'Đang học',
      metric: `${inProgressTasks.length}`,
      unit: 'ca',
      subtitle: inProgressTasks[0]?.title || 'Sẵn sàng bắt đầu buổi học mới',
      cardBg: 'bg-gradient-to-br from-[#FEFCE8] to-[#FFFFFF]',
      xmasBorder: 'border-t-4 border-t-[#EAB308]',
      xmasSticker: '/images/christmas/stickers/dog-beagle-snowman.png',
      iconBg: isDark ? 'bg-sky-500/15 text-sky-400' : 'bg-[#FACC15] text-[#0F172A] border-2 border-[#0F172A]',
      accentDot: 'bg-[#F59E0B]',
      icon: Flame,
    },
    {
      id: 'review',
      title: 'Chờ ôn lại',
      metric: `${editingTasks.length}`,
      unit: 'buổi',
      subtitle: editingTasks[0]?.title || 'Không có buổi tồn đọng',
      cardBg: 'bg-gradient-to-br from-[#F0F9FF] to-[#FFFFFF]',
      xmasBorder: 'border-t-4 border-t-[#0284C7]',
      xmasSticker: '/images/christmas/stickers/dog-dalmatian-tree.png',
      iconBg: isDark ? 'bg-amber-500/15 text-amber-400' : 'bg-[#3B82F6] text-white border-2 border-[#0F172A]',
      accentDot: 'bg-[#3B82F6]',
      icon: Clock,
    },
    {
      id: 'done',
      title: 'Tỷ lệ hoàn thành',
      metric: `${completionRate}%`,
      unit: '',
      subtitle: `${doneTasks.length}/${totalTasks} buổi đã xong`,
      cardBg: 'bg-gradient-to-br from-[#F0FDF4] to-[#FFFFFF]',
      xmasBorder: 'border-t-4 border-t-[#15803D]',
      xmasSticker: '/images/christmas/stickers/dog-maltese-wreath.png',
      iconBg: isDark ? 'bg-emerald-500/15 text-emerald-400' : 'bg-[#22C55E] text-[#0F172A] border-2 border-[#0F172A]',
      accentDot: 'bg-[#22C55E]',
      icon: CheckCircle2,
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 shrink-0">
      {CARDS.map((card) => {
        const IconComponent = card.icon;
        return (
          <div
            key={card.id}
            className={`relative overflow-hidden rounded-2xl px-3.5 py-2 border-2 flex items-center justify-between gap-3 transition-all select-none ${
              isDark
                ? 'bg-[#12151E] border-white/[0.08] hover:border-white/[0.16] text-slate-100'
                : `${christmasMode ? `${card.cardBg} ${card.xmasBorder}` : 'bg-white'} border-[#0F172A] shadow-[3px_3px_0px_#0F172A] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_#0F172A] text-[#0F172A]`
            }`}
          >
            {christmasMode && (
              <img
                src={card.xmasSticker}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-1 right-12 w-11 h-12 object-contain opacity-90"
              />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full ${card.accentDot} shrink-0`} />
                <span
                  className={`text-[10.5px] font-bold uppercase tracking-wider truncate ${
                    isDark ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {card.title}
                </span>
              </div>

              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="text-lg sm:text-xl font-black tracking-tight tabular-nums">
                  {card.metric}
                </span>
                {card.unit && (
                  <span className={`text-[11px] font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {card.unit}
                  </span>
                )}
              </div>

              <p
                className={`text-[10.5px] truncate mt-0.5 ${
                  isDark ? 'text-slate-500' : 'text-slate-400'
                }`}
              >
                {card.subtitle}
              </p>
            </div>

            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${card.iconBg}`}>
              <IconComponent className="w-4 h-4" />
            </div>
          </div>
        );
      })}
    </div>
  );
};
