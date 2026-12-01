'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  Languages,
  PenTool,
  GraduationCap,
  CheckCircle2,
  Flame,
  TrendingUp,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { TaskItem } from '../lib/types';
import { fetchVocab, VocabItem } from '../lib/vocabApi';
import {
  fetchWritingHistory,
  getCachedWritingHistory,
  WritingAttempt,
} from '../lib/writingApi';
import { soundEngine } from '../lib/audio';
import { AppTheme } from '../lib/settingsStorage';

interface ReportsViewProps {
  tasks: TaskItem[];
  theme?: AppTheme;
  authUserId?: string;
  onBackToTracker: () => void;
  onNavigateTab?: (tab: string) => void;
}

interface TensesProgressSnapshot {
  masteredIds: string[];
  bestStreak: number;
  solvedDrills: number;
  solvedBuilders: number;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  tasks,
  theme = 'slate',
  authUserId,
  onBackToTracker,
  onNavigateTab,
}) => {
  const isDark = theme === 'midnight';
  const [vocabItems, setVocabItems] = useState<VocabItem[]>([]);
  const [writingAttempts, setWritingAttempts] = useState<WritingAttempt[]>(() =>
    getCachedWritingHistory(authUserId)
  );
  const [tensesProgress, setTensesProgress] = useState<TensesProgressSnapshot>({
    masteredIds: [],
    bestStreak: 0,
    solvedDrills: 0,
    solvedBuilders: 0,
  });

  useEffect(() => {
    let cancelled = false;
    fetchVocab(authUserId)
      .then((items) => {
        if (!cancelled && Array.isArray(items)) setVocabItems(items);
      })
      .catch(() => {});

    fetchWritingHistory(authUserId)
      .then((items) => {
        if (!cancelled && Array.isArray(items)) setWritingAttempts(items);
      })
      .catch(() => {});

    try {
      const raw = localStorage.getItem(`genncore_tenses_progress_v1_${authUserId || 'guest'}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.masteredIds)) {
          setTensesProgress({
            masteredIds: parsed.masteredIds,
            bestStreak: Number(parsed.bestStreak) || 0,
            solvedDrills: Number(parsed.solvedDrills) || 0,
            solvedBuilders: Number(parsed.solvedBuilders) || 0,
          });
        }
      }
    } catch {}

    return () => {
      cancelled = true;
    };
  }, [authUserId]);

  // 1. Vocabulary SRS Metrics
  const vocabStats = useMemo(() => {
    const now = Date.now();
    const total = vocabItems.length;
    const mastered = vocabItems.filter((w) => w.srsLevel >= 4).length;
    const learning = vocabItems.filter((w) => w.srsLevel >= 1 && w.srsLevel < 4).length;
    const due = vocabItems.filter(
      (w) => !w.nextReviewAt || new Date(w.nextReviewAt).getTime() <= now
    ).length;

    const totalReviews = vocabItems.reduce((sum, w) => sum + (w.reviewCount || 0), 0);
    const totalCorrect = vocabItems.reduce((sum, w) => sum + (w.correctCount || 0), 0);
    const retentionPct = totalReviews > 0 ? Math.round((totalCorrect / totalReviews) * 100) : 0;

    const topicMap = new Map<string, { total: number; mastered: number }>();
    for (const w of vocabItems) {
      const topic = w.topic || 'Đời sống';
      const entry = topicMap.get(topic) || { total: 0, mastered: 0 };
      entry.total += 1;
      if (w.srsLevel >= 4) entry.mastered += 1;
      topicMap.set(topic, entry);
    }
    const topTopics = Array.from(topicMap.entries())
      .map(([topic, info]) => ({
        topic,
        total: info.total,
        mastered: info.mastered,
        pct: info.total > 0 ? Math.round((info.mastered / info.total) * 100) : 0,
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);

    return {
      total,
      mastered,
      learning,
      due,
      totalReviews,
      retentionPct,
      masteryPct: total > 0 ? Math.round((mastered / total) * 100) : 0,
      topTopics,
    };
  }, [vocabItems]);

  // 2. Writing IELTS Metrics
  const writingStats = useMemo(() => {
    const count = writingAttempts.length;
    if (count === 0) {
      return {
        count: 0,
        avgOverall: 0,
        latestOverall: 0,
        criteria: [] as Array<{ label: string; score: number; color: string }>,
        weakestLabel: '',
        recentTrend: [] as Array<{ id: string; band: number; taskType: string }>,
      };
    }

    const avg = (getter: (a: WritingAttempt) => number) =>
      Number((writingAttempts.reduce((s, a) => s + (getter(a) || 0), 0) / count).toFixed(1));

    const ta = avg((a) => a.scores?.taskAchievement);
    const cc = avg((a) => a.scores?.coherenceCohesion);
    const lr = avg((a) => a.scores?.lexicalResource);
    const gra = avg((a) => a.scores?.grammaticalRange);
    const avgOverall = avg((a) => a.scores?.overall);
    const latestOverall = Number(writingAttempts[0]?.scores?.overall || 0);

    const criteria = [
      { label: 'Task Achievement / Response', score: ta, color: '#E11D48' },
      { label: 'Coherence & Cohesion', score: cc, color: '#3B82F6' },
      { label: 'Lexical Resource', score: lr, color: '#10B981' },
      { label: 'Grammatical Range & Accuracy', score: gra, color: '#F59E0B' },
    ];
    const weakest = [...criteria].sort((a, b) => a.score - b.score)[0];

    const recentTrend = writingAttempts
      .slice(0, 6)
      .reverse()
      .map((a) => ({
        id: a.id,
        band: Number(a.scores?.overall || 0),
        taskType: a.taskType === 'task1' ? 'T1' : 'T2',
      }));

    return {
      count,
      avgOverall,
      latestOverall,
      criteria,
      weakestLabel: weakest?.label || '',
      recentTrend,
    };
  }, [writingAttempts]);

  // 3. Weekly Task / Study Schedule Metrics
  const scheduleStats = useMemo(() => {
    const totalTasks = tasks.length;
    const doneTasks = tasks.filter((t) => t.column === 'done');
    const completionRate = totalTasks > 0 ? Math.round((doneTasks.length / totalTasks) * 100) : 0;
    const doneMinutes = doneTasks.reduce((acc, t) => acc + (t.time_box?.duration_minutes || 90), 0);

    const daysOfWeek = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
    const dayStats = daysOfWeek.map((name, idx) => {
      const dayTasks = tasks.filter((t) => (typeof t.day_index === 'number' ? t.day_index : 1) === idx);
      const done = dayTasks.filter((t) => t.column === 'done').length;
      return { name, total: dayTasks.length, done };
    });

    return {
      totalTasks,
      doneCount: doneTasks.length,
      completionRate,
      doneHours: (doneMinutes / 60).toFixed(1),
      dayStats,
    };
  }, [tasks]);

  const cardCls = isDark
    ? 'bg-[#12151E] border border-white/10 text-slate-100'
    : 'bg-white border-2 border-[#0F172A] shadow-[4px_4px_0px_#0F172A] text-[#0F172A]';

  const quietTileCls = isDark
    ? 'bg-[#181C28] border border-white/10 text-slate-200'
    : 'bg-[#FFFDF7] border border-[#0F172A]/15 text-[#0F172A]';

  const goTab = (tab: string) => {
    soundEngine.playSoftClick();
    if (onNavigateTab) onNavigateTab(tab);
  };

  return (
    <div className="space-y-4 pb-8 animate-in fade-in-50 duration-200">
      {/* Top Action Strip */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-xs text-slate-500 font-semibold">
          Theo dõi toàn diện tiến độ học tiếng Anh (Từ vựng SRS · IELTS Writing · 12 Thì) cùng nhịp hoàn thành lịch học
        </p>
        <button
          type="button"
          onClick={() => {
            soundEngine.playSoftClick();
            onBackToTracker();
          }}
          className={`px-3.5 py-1.5 text-xs font-black rounded-xl border transition-all flex items-center gap-1.5 cursor-pointer ${
            isDark
              ? 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
              : 'bg-[#FEF9C3] hover:bg-[#FDE047] text-[#0F172A] border-[#0F172A]/25 hover:border-[#0F172A]'
          }`}
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Về Lịch biểu</span>
        </button>
      </div>

      {/* 1. 4 LEARNING PERFORMANCE KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {/* Vocab SRS */}
        <div
          onClick={() => goTab('vocab')}
          className={`p-4 rounded-2xl space-y-1.5 cursor-pointer transition-transform hover:-translate-y-0.5 ${cardCls}`}
        >
          <div className="flex items-center justify-between text-[11px] font-black text-slate-500 uppercase tracking-wider">
            <span className="flex items-center gap-1.5">
              <Languages className="w-3.5 h-3.5 text-[#E11D48]" />
              Từ Vựng Nhớ Vững
            </span>
            <ArrowRight className="w-3.5 h-3.5 opacity-50" />
          </div>
          <div className="text-2xl font-black tracking-tight">
            {vocabStats.mastered}{' '}
            <span className="text-sm font-bold text-slate-400">/ {vocabStats.total} từ</span>
          </div>
          <p className="text-[11px] text-slate-500 font-semibold">
            {vocabStats.due > 0 ? (
              <span className="text-[#E11D48] font-bold">{vocabStats.due} từ cần ôn hôm nay</span>
            ) : (
              'Đã ôn hết từ đến hạn'
            )}
            {vocabStats.totalReviews > 0 ? ` · Nhớ đúng ${vocabStats.retentionPct}%` : ''}
          </p>
        </div>

        {/* IELTS Writing */}
        <div
          onClick={() => goTab('writing')}
          className={`p-4 rounded-2xl space-y-1.5 cursor-pointer transition-transform hover:-translate-y-0.5 ${cardCls}`}
        >
          <div className="flex items-center justify-between text-[11px] font-black text-slate-500 uppercase tracking-wider">
            <span className="flex items-center gap-1.5">
              <PenTool className="w-3.5 h-3.5 text-emerald-600" />
              Band IELTS Writing
            </span>
            <ArrowRight className="w-3.5 h-3.5 opacity-50" />
          </div>
          <div className="text-2xl font-black text-[#E11D48] tracking-tight">
            {writingStats.count > 0 ? writingStats.avgOverall.toFixed(1) : '—'}
            {writingStats.count > 0 && (
              <span className="text-xs font-bold text-slate-400 ml-1.5">
                (Gần nhất {writingStats.latestOverall.toFixed(1)})
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-500 font-semibold">
            {writingStats.count > 0
              ? `Đã chấm ${writingStats.count} bài luận`
              : 'Chưa có bài viết nào được chấm'}
          </p>
        </div>

        {/* 12 Tenses Grammar */}
        <div
          onClick={() => goTab('tenses')}
          className={`p-4 rounded-2xl space-y-1.5 cursor-pointer transition-transform hover:-translate-y-0.5 ${cardCls}`}
        >
          <div className="flex items-center justify-between text-[11px] font-black text-slate-500 uppercase tracking-wider">
            <span className="flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-amber-500" />
              12 Thì Ngữ Pháp
            </span>
            <ArrowRight className="w-3.5 h-3.5 opacity-50" />
          </div>
          <div className="text-2xl font-black tracking-tight">
            {tensesProgress.masteredIds.length}{' '}
            <span className="text-sm font-bold text-slate-400">/ 12 thì</span>
          </div>
          <p className="text-[11px] text-slate-500 font-semibold flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-[#E11D48] shrink-0" />
            <span>
              Kỷ lục {tensesProgress.bestStreak} câu · Đã giải{' '}
              {tensesProgress.solvedDrills + tensesProgress.solvedBuilders} bài
            </span>
          </p>
        </div>

        {/* Study & Task Schedule */}
        <div
          onClick={onBackToTracker}
          className={`p-4 rounded-2xl space-y-1.5 cursor-pointer transition-transform hover:-translate-y-0.5 ${cardCls}`}
        >
          <div className="flex items-center justify-between text-[11px] font-black text-slate-500 uppercase tracking-wider">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-sky-500" />
              Hoàn Thành Lịch Học
            </span>
            <ArrowRight className="w-3.5 h-3.5 opacity-50" />
          </div>
          <div className="text-2xl font-black text-emerald-600 tracking-tight">
            {scheduleStats.completionRate}%
          </div>
          <p className="text-[11px] text-slate-500 font-semibold">
            {scheduleStats.doneCount}/{scheduleStats.totalTasks} phiên ({scheduleStats.doneHours}h Deep Work)
          </p>
        </div>
      </div>

      {/* 2. TWO-COLUMN LEARNING ANALYTICS: VOCAB SRS & IELTS WRITING BREAKDOWN */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Vocabulary SRS Breakdown */}
        <div className={`p-5 rounded-2xl space-y-4 ${cardCls}`}>
          <div className="flex items-center justify-between pb-2.5 border-b border-[#0F172A]/12">
            <div>
              <h3 className="font-black text-sm">Độ Bền Ghi Nhớ Từ Vựng (SRS)</h3>
              <p className="text-[11px] text-slate-500 font-medium">
                Phân bổ mức độ thuộc bài và top chủ đề đang học
              </p>
            </div>
            <button
              type="button"
              onClick={() => goTab('vocab')}
              className="text-xs font-black text-[#E11D48] hover:underline cursor-pointer"
            >
              Ôn ngay →
            </button>
          </div>

          {/* Retention Overview */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className={`p-2.5 rounded-xl ${quietTileCls}`}>
              <p className="text-lg font-black text-emerald-600">{vocabStats.mastered}</p>
              <p className="text-[10.5px] font-bold text-slate-500">Thuộc làu (Lv 4–5)</p>
            </div>
            <div className={`p-2.5 rounded-xl ${quietTileCls}`}>
              <p className="text-lg font-black text-sky-600">{vocabStats.learning}</p>
              <p className="text-[10.5px] font-bold text-slate-500">Đang nhớ (Lv 1–3)</p>
            </div>
            <div className={`p-2.5 rounded-xl ${quietTileCls}`}>
              <p className="text-lg font-black text-[#E11D48]">{vocabStats.due}</p>
              <p className="text-[10.5px] font-bold text-slate-500">Đến hạn Review</p>
            </div>
          </div>

          {/* Top Topics Progress */}
          <div className="space-y-2.5">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
              Chủ đề nhiều từ nhất
            </span>
            {vocabStats.topTopics.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">
                Kho từ vựng đang trống — hãy thêm hoặc Import từ vựng để theo dõi tiến độ.
              </p>
            ) : (
              vocabStats.topTopics.map((tp) => (
                <div key={tp.topic} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="truncate pr-2">{tp.topic}</span>
                    <span className="text-slate-500 font-mono text-[11px] shrink-0">
                      {tp.mastered}/{tp.total} ({tp.pct}%)
                    </span>
                  </div>
                  <div
                    className={`w-full h-2 rounded-full overflow-hidden ${
                      isDark ? 'bg-white/10' : 'bg-slate-100'
                    }`}
                  >
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                      style={{ width: `${Math.max(tp.total > 0 ? 3 : 0, tp.pct)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* IELTS Writing Criteria & Trend */}
        <div className={`p-5 rounded-2xl space-y-4 ${cardCls}`}>
          <div className="flex items-center justify-between pb-2.5 border-b border-[#0F172A]/12">
            <div>
              <h3 className="font-black text-sm">Phong Độ IELTS Writing</h3>
              <p className="text-[11px] text-slate-500 font-medium">
                Trung bình 4 tiêu chí chấm bài & xu hướng điểm gần đây
              </p>
            </div>
            <button
              type="button"
              onClick={() => goTab('writing')}
              className="text-xs font-black text-[#E11D48] hover:underline cursor-pointer"
            >
              Viết bài →
            </button>
          </div>

          {writingStats.count === 0 ? (
            <div className={`p-6 rounded-2xl text-center space-y-2 ${quietTileCls}`}>
              <TrendingUp className="w-7 h-7 mx-auto text-[#E11D48] opacity-80" />
              <p className="text-xs font-bold">Chưa có bài Writing nào được chấm</p>
              <p className="text-[11px] text-slate-500">
                Nộp thử một bài Task 1 hoặc Task 2 ở tab Writing AI để hệ thống vẽ biểu đồ Band và chỉ ra tiêu chí cần kéo điểm nhất.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {writingStats.criteria.map((c) => {
                  const pct = Math.min(100, Math.round((c.score / 9) * 100));
                  return (
                    <div key={c.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span>{c.label}</span>
                        <span className="font-mono font-black">{c.score.toFixed(1)} / 9.0</span>
                      </div>
                      <div
                        className={`w-full h-2.5 rounded-full overflow-hidden ${
                          isDark ? 'bg-white/10' : 'bg-slate-100'
                        }`}
                      >
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${pct}%`, backgroundColor: c.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {writingStats.weakestLabel && (
                <p
                  className={`text-xs font-semibold px-3 py-2 rounded-xl ${
                    isDark ? 'bg-amber-500/15 text-amber-200' : 'bg-[#FEF9C3] text-[#0F172A]'
                  }`}
                >
                  Tiêu chí cần ưu tiên cải thiện nhất: <strong>{writingStats.weakestLabel}</strong>
                </p>
              )}

              {writingStats.recentTrend.length > 1 && (
                <div className="space-y-1.5 pt-1">
                  <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                    Xu hướng {writingStats.recentTrend.length} bài gần nhất
                  </span>
                  <div className="flex items-end gap-2 h-16 pt-2">
                    {writingStats.recentTrend.map((pt) => (
                      <div key={pt.id} className="flex-1 flex flex-col items-center gap-1">
                        <span className="text-[10px] font-mono font-black">{pt.band.toFixed(1)}</span>
                        <div
                          className="w-full max-w-[34px] rounded-t-md bg-[#E11D48] transition-all"
                          style={{ height: `${Math.max(18, Math.round((pt.band / 9) * 100))}%` }}
                        />
                        <span className="text-[9.5px] font-bold text-slate-400">{pt.taskType}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* 3. WEEKLY SCHEDULE RHYTHM */}
      <div className={`p-5 rounded-2xl space-y-3.5 ${cardCls}`}>
        <div className="flex items-center justify-between pb-2.5 border-b border-[#0F172A]/12 flex-wrap gap-2">
          <div>
            <h3 className="font-black text-sm">Nhịp Độ Thực Hiện Lịch Học Trong Tuần</h3>
            <p className="text-[11px] text-slate-500 font-medium">
              Số lượng ca học & công việc đã hoàn thành từ Thứ 2 đến Chủ nhật
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-bold">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FEF08A] border border-[#0F172A]/40 inline-block" />
              Đã lên lịch
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#E11D48] inline-block" />
              Hoàn thành
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5 text-center">
          {scheduleStats.dayStats.map((d) => (
            <div key={d.name} className={`space-y-1.5 p-2.5 rounded-xl ${quietTileCls}`}>
              <div className="text-xs font-black">{d.name}</div>
              <div className="h-16 flex items-end justify-center gap-1.5 py-1">
                <div
                  className="w-3 bg-[#FEF08A] border border-[#0F172A]/40 rounded-t-md transition-all"
                  style={{ height: `${Math.min(100, Math.max(14, d.total * 20))}%` }}
                  title={`Đã lên lịch: ${d.total}`}
                />
                <div
                  className="w-3 bg-[#E11D48] rounded-t-md transition-all"
                  style={{ height: `${Math.min(100, Math.max(14, d.done * 20))}%` }}
                  title={`Hoàn thành: ${d.done}`}
                />
              </div>
              <div className="text-[10.5px] font-mono font-black text-slate-500 flex items-center justify-center gap-1">
                {d.done > 0 && d.done === d.total && (
                  <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                )}
                <span>
                  {d.done}/{d.total}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
