'use client';

import React, { useState } from 'react';
import { Flame, Award, TrendingUp, BookOpen, CheckCircle2 } from 'lucide-react';
import { AdminOverview } from '@/lib/adminApi';

const CARD_CLS = 'bg-white border-2 border-[#0F172A] shadow-[4px_4px_0px_#0F172A] rounded-2xl';

export const Activity7dChart: React.FC<{ data: AdminOverview['activity7d'] }> = ({ data }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const safeData = Array.isArray(data) ? data : [];

  const maxVal = Math.max(
    4,
    ...safeData.flatMap((d) => [d.tasksDone, d.vocabAdded, d.writingCount, d.users])
  );

  return (
    <div className={`${CARD_CLS} p-5 flex flex-col justify-between space-y-4`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-black flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#E11D48]" />
            <span>Nhịp Hoạt Động 7 Ngày Gần Nhất</span>
          </h3>
          <p className="text-[11px] text-slate-500 font-medium">
            Theo dõi số buổi học xong, từ vựng thêm mới và bài Writing chấm mỗi ngày
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#E11D48] border border-[#0F172A]" />
            Lịch xong
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#10B981] border border-[#0F172A]" />
            Từ mới
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#F59E0B] border border-[#0F172A]" />
            Bài Writing
          </span>
        </div>
      </div>

      {/* Bar Chart Area */}
      {safeData.length === 0 ? (
        <div className="h-44 flex items-center justify-center rounded-xl bg-[#FFFDF7] border border-dashed border-[#0F172A]/20 text-xs text-slate-500 font-semibold">
          Chưa có dữ liệu biểu đồ 7 ngày (hãy khởi động lại Backend nếu vừa cập nhật API).
        </div>
      ) : (
      <div className="relative pt-4 pb-1">
        <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-44 border-b-2 border-[#0F172A] px-1">
          {safeData.map((d, idx) => {
            const hTask = Math.max(d.tasksDone > 0 ? 10 : 3, Math.round((d.tasksDone / maxVal) * 140));
            const hVocab = Math.max(d.vocabAdded > 0 ? 10 : 3, Math.round((d.vocabAdded / maxVal) * 140));
            const hWrite = Math.max(d.writingCount > 0 ? 10 : 3, Math.round((d.writingCount / maxVal) * 140));
            const isHovered = hoveredIdx === idx;

            return (
              <div
                key={d.date}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className={`relative flex flex-col items-center justify-end h-full rounded-t-xl px-1 transition-colors cursor-pointer ${
                  isHovered ? 'bg-[#FEF9C3]/60' : ''
                }`}
              >
                {isHovered && (
                  <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 bg-[#0F172A] text-white text-[10px] font-bold px-2.5 py-1.5 rounded-xl whitespace-nowrap shadow-lg pointer-events-none">
                    <p className="text-[#FDE047] font-black">{d.label}</p>
                    <p>Lịch xong: {d.tasksDone}</p>
                    <p>Từ mới: {d.vocabAdded}</p>
                    <p>Writing: {d.writingCount}</p>
                    <p>User mới: {d.users}</p>
                  </div>
                )}

                <div className="w-full flex items-end justify-center gap-1 pb-1">
                  <div
                    className="w-2.5 sm:w-3 rounded-t-md bg-[#E11D48] border border-[#0F172A] transition-all"
                    style={{ height: `${hTask}px` }}
                    title={`Lịch xong: ${d.tasksDone}`}
                  />
                  <div
                    className="w-2.5 sm:w-3 rounded-t-md bg-[#10B981] border border-[#0F172A] transition-all"
                    style={{ height: `${hVocab}px` }}
                    title={`Từ mới: ${d.vocabAdded}`}
                  />
                  <div
                    className="w-2.5 sm:w-3 rounded-t-md bg-[#F59E0B] border border-[#0F172A] transition-all"
                    style={{ height: `${hWrite}px` }}
                    title={`Bài Writing: ${d.writingCount}`}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-7 gap-2 sm:gap-3 pt-1.5 text-center">
          {safeData.map((d) => (
            <span key={d.date} className="text-[10.5px] font-mono font-black text-slate-600">
              {d.label}
            </span>
          ))}
        </div>
      </div>
      )}
    </div>
  );
};

export const VocabFunnelCard: React.FC<{ vocab: AdminOverview['vocab'] }> = ({ vocab }) => {
  const total = Math.max(1, vocab.total);
  const stages = [
    { label: 'Chưa ôn (Lv 0)', val: vocab.funnel.unstarted, color: '#94A3B8', bg: 'bg-slate-200' },
    { label: 'Mới học (Lv 1–2)', val: vocab.funnel.learning, color: '#F59E0B', bg: 'bg-amber-400' },
    { label: 'Gần thuộc (Lv 3)', val: vocab.funnel.familiar, color: '#3B82F6', bg: 'bg-sky-500' },
    { label: 'Thuộc vững (Lv 4–5)', val: vocab.funnel.mastered, color: '#10B981', bg: 'bg-emerald-500' },
  ];

  return (
    <div className={`${CARD_CLS} p-5 space-y-4`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-black flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#E11D48]" />
            <span>Phân Tích Kho Từ Vựng SRS</span>
          </h3>
          <p className="text-[11px] text-slate-500 font-medium">
            Tổng {vocab.total.toLocaleString()} thẻ • {vocab.dueCount.toLocaleString()} từ đến hạn ôn
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-xl bg-[#DCFCE7] border border-[#0F172A]/25 text-emerald-800 text-[11px] font-black">
          Nhớ đúng {vocab.accuracyRate}%
        </span>
      </div>

      {/* Stacked Segment Bar */}
      <div className="w-full h-5 rounded-xl border-2 border-[#0F172A] overflow-hidden flex bg-slate-100">
        {stages.map((st) => {
          const pct = (st.val / total) * 100;
          if (pct <= 0) return null;
          return (
            <div
              key={st.label}
              style={{ width: `${pct}%`, backgroundColor: st.color }}
              className="h-full border-r border-[#0F172A]/40 last:border-r-0 transition-all"
              title={`${st.label}: ${st.val} từ (${Math.round(pct)}%)`}
            />
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {stages.map((st) => {
          const pct = vocab.total > 0 ? Math.round((st.val / vocab.total) * 100) : 0;
          return (
            <div
              key={st.label}
              className="p-2.5 rounded-xl bg-[#FFFDF7] border border-[#0F172A]/15 flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 border border-[#0F172A]/40"
                  style={{ backgroundColor: st.color }}
                />
                <span className="font-bold truncate">{st.label}</span>
              </div>
              <span className="font-mono font-black shrink-0 ml-1">
                {st.val} <span className="text-[10px] text-slate-400">({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>

      <div className="pt-1 border-t border-[#0F172A]/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 font-semibold">
        <span>
          Kho chung Admin: <strong>{(vocab.sharedCount || 0).toLocaleString()}</strong> • Cá nhân:{' '}
          <strong>{vocab.userCount.toLocaleString()}</strong> • Guest:{' '}
          <strong className={vocab.guestCount > 0 ? 'text-[#E11D48]' : ''}>
            {vocab.guestCount.toLocaleString()}
          </strong>
        </span>
        <span>
          Tổng lượt review: <strong>{vocab.totalReviews.toLocaleString()}</strong>
        </span>
      </div>
    </div>
  );
};

export const WritingAnalyticsCard: React.FC<{ writing: AdminOverview['writing'] }> = ({ writing }) => {
  const criteria = [
    { label: 'Task Achievement / Response', val: writing.avgCriteria.taskAchievement },
    { label: 'Coherence & Cohesion', val: writing.avgCriteria.coherenceCohesion },
    { label: 'Lexical Resource', val: writing.avgCriteria.lexicalResource },
    { label: 'Grammatical Range & Accuracy', val: writing.avgCriteria.grammaticalRange },
  ];

  const bands = [
    { label: '< 5.5', count: writing.bandDistribution.below55, color: 'bg-rose-400' },
    { label: '5.5–6.0', count: writing.bandDistribution.band55_60, color: 'bg-amber-400' },
    { label: '6.5–7.0', count: writing.bandDistribution.band65_70, color: 'bg-sky-500' },
    { label: '7.5+', count: writing.bandDistribution.band75Plus, color: 'bg-emerald-500' },
  ];
  const maxBandCount = Math.max(1, ...bands.map((b) => b.count));

  return (
    <div className={`${CARD_CLS} p-5 space-y-4`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-black">Năng Lực IELTS Writing Toàn Sàn</h3>
          <p className="text-[11px] text-slate-500 font-medium">
            Task 1: {writing.task1Count} bài • Task 2: {writing.task2Count} bài • TB {writing.avgWordCount} từ/bài
          </p>
        </div>
        <div className="px-3 py-1 rounded-xl bg-[#FFE4E6] border-2 border-[#0F172A] text-[#E11D48] font-mono font-black text-sm">
          Band {writing.avgOverall || '—'}
        </div>
      </div>

      <div className="space-y-2.5">
        {criteria.map((c) => (
          <div key={c.label} className="space-y-1">
            <div className="flex justify-between text-xs font-bold">
              <span>{c.label}</span>
              <span className="font-mono font-black">{c.val} / 9.0</span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden border border-[#0F172A]/15">
              <div
                className="h-full bg-[#E11D48] rounded-full transition-all"
                style={{ width: `${Math.min(100, Math.round((c.val / 9) * 100))}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="pt-2 border-t border-[#0F172A]/10 space-y-2">
        <p className="text-[11px] font-black uppercase text-slate-500">Phân Bổ Band Điểm Học Viên</p>
        <div className="grid grid-cols-4 gap-2">
          {bands.map((b) => (
            <div key={b.label} className="p-2 rounded-xl bg-[#FFFDF7] border border-[#0F172A]/15 text-center space-y-1">
              <div className="h-12 flex items-end justify-center">
                <div
                  className={`w-6 rounded-t-md border border-[#0F172A] ${b.color}`}
                  style={{ height: `${Math.max(b.count > 0 ? 12 : 4, Math.round((b.count / maxBandCount) * 44))}px` }}
                />
              </div>
              <p className="text-[11px] font-mono font-black">{b.count}</p>
              <p className="text-[10px] font-bold text-slate-500">{b.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const TopLearnersCard: React.FC<{ learners: AdminOverview['topLearners'] }> = ({ learners }) => (
  <div className={`${CARD_CLS} p-5 space-y-3.5`}>
    <div className="flex items-center justify-between">
      <h3 className="text-sm font-black flex items-center gap-2">
        <Award className="w-4 h-4 text-[#E11D48]" />
        <span>Bảng Vàng Học Viên Tích Cực</span>
      </h3>
      <span className="text-[11px] font-bold text-slate-500">Top {learners.length}</span>
    </div>

    {learners.length === 0 ? (
      <p className="text-xs text-slate-500 py-6 text-center">Chưa có dữ liệu học viên.</p>
    ) : (
      <div className="space-y-2">
        {learners.map((l, idx) => (
          <div
            key={l.id}
            className="p-2.5 rounded-xl bg-[#FFFDF7] border border-[#0F172A]/15 flex items-center justify-between gap-2 text-xs"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`w-6 h-6 rounded-lg border border-[#0F172A] font-mono font-black text-[11px] flex items-center justify-center shrink-0 ${
                  idx === 0
                    ? 'bg-[#FDE047] text-[#0F172A]'
                    : idx === 1
                    ? 'bg-slate-200 text-[#0F172A]'
                    : idx === 2
                    ? 'bg-[#FED7AA] text-[#9A3412]'
                    : 'bg-white text-slate-600'
                }`}
              >
                {idx + 1}
              </span>
              <div className="min-w-0">
                <p className="font-black truncate">{l.name}</p>
                <p className="text-[10.5px] text-slate-500 truncate">{l.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 text-[11px] font-mono font-bold">
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#FEF3C7] text-amber-800">
                <Flame className="w-3 h-3" /> {l.streak}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-[#DCFCE7] text-emerald-800" title="Từ thuộc vững">
                {l.vocabMastered} từ
              </span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#FFE4E6] text-[#E11D48]" title="Lịch đã xong">
                <CheckCircle2 className="w-3 h-3" /> {l.tasksDone}
              </span>
            </div>
          </div>
        ))}
      </div>
    )}
  </div>
);

