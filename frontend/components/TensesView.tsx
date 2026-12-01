'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Map,
  GitCompare,
  Zap,
  Puzzle,
  Volume2,
  CheckCircle2,
  XCircle,
  Sparkles,
  Lightbulb,
  RotateCcw,
  ArrowRight,
  Flame,
  Eye,
  EyeOff,
  AlertTriangle,
} from 'lucide-react';
import {
  TENSES_DATA,
  CONFUSION_PAIRS,
  TENSE_PRACTICE_BANK,
  SENTENCE_BUILDER_CHALLENGES,
  TenseId,
  TenseSpec,
  TimeFrame,
} from '../lib/tensesData';
import { speakEnglishWord } from '../lib/vocabApi';
import { soundEngine } from '../lib/audio';
import { AppTheme } from '../lib/settingsStorage';

type RoomTab = 'map' | 'compare' | 'drill' | 'builder';
type DrillInputMode = 'choice' | 'type';

interface TensesViewProps {
  theme?: AppTheme;
  authUserId?: string;
}

interface PersistedTensesProgress {
  masteredIds: TenseId[];
  bestStreak: number;
  solvedDrills: number;
  solvedBuilders: number;
}

const DEFAULT_PROGRESS: PersistedTensesProgress = {
  masteredIds: [],
  bestStreak: 0,
  solvedDrills: 0,
  solvedBuilders: 0,
};

const TIMEFRAME_GROUPS: Array<{
  id: TimeFrame;
  label: string;
  en: string;
  accentDot: string;
}> = [
  { id: 'past', label: 'Quá khứ', en: 'Past', accentDot: 'bg-sky-500' },
  { id: 'present', label: 'Hiện tại', en: 'Present', accentDot: 'bg-emerald-500' },
  { id: 'future', label: 'Tương lai', en: 'Future', accentDot: 'bg-amber-500' },
];

const ASPECT_SHORT_LABELS: Record<TenseSpec['aspect'], string> = {
  simple: 'Đơn',
  continuous: 'Tiếp diễn',
  perfect: 'Hoàn thành',
  perfect_continuous: 'HT Tiếp diễn',
};

/**
 * Clean, spacious SVG Timeline visualizing each tense on Past -> Now -> Future.
 */
const TenseTimelineGraphic: React.FC<{ tense: TenseSpec; isDark: boolean }> = ({
  tense,
  isDark,
}) => {
  const axisColor = isDark ? '#475569' : '#CBD5E1';
  const labelMuted = isDark ? '#94A3B8' : '#64748B';
  const nowColor = '#E11D48';
  const eventColor = '#10B981';

  // Axis coordinates: viewBox 0 0 560 88, baseline y=48
  // Past = 110, Now = 280, Future = 450
  const renderMarks = () => {
    switch (tense.id) {
      case 'present_simple':
        return (
          <g>
            {[170, 225, 280, 335, 390].map((x) => (
              <circle
                key={x}
                cx={x}
                cy="48"
                r="6"
                fill={eventColor}
                stroke={isDark ? '#0F172A' : '#FFFFFF'}
                strokeWidth="2"
              />
            ))}
            <text x="280" y="22" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={eventColor}>
              Lặp lại đều đặn qua Quá khứ • Hiện tại • Tương lai
            </text>
          </g>
        );
      case 'present_continuous':
        return (
          <g>
            <path
              d="M225 48 Q280 26 335 48"
              stroke={eventColor}
              strokeWidth="4.5"
              fill="none"
              strokeLinecap="round"
            />
            <circle cx="280" cy="48" r="8" fill="#FACC15" stroke="#0F172A" strokeWidth="2" />
            <text x="280" y="20" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={eventColor}>
              Đang diễn ra ngay tại khoảnh khắc Hiện tại
            </text>
          </g>
        );
      case 'present_perfect':
        return (
          <g>
            <line
              x1="135"
              y1="48"
              x2="274"
              y2="48"
              stroke={eventColor}
              strokeWidth="4"
              strokeDasharray="6 4"
            />
            <circle cx="135" cy="48" r="6.5" fill={eventColor} stroke="#0F172A" strokeWidth="1.8" />
            <circle cx="280" cy="48" r="7.5" fill="#FACC15" stroke="#0F172A" strokeWidth="2" />
            <text x="208" y="22" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={eventColor}>
              Bắt đầu ở Quá khứ & chạm tới Hiện tại
            </text>
          </g>
        );
      case 'present_perfect_continuous':
        return (
          <g>
            <path
              d="M125 48 C170 28, 235 28, 276 48"
              stroke={eventColor}
              strokeWidth="5"
              fill="none"
              strokeLinecap="round"
            />
            <circle cx="125" cy="48" r="6" fill={eventColor} stroke="#0F172A" strokeWidth="1.8" />
            <circle cx="280" cy="48" r="7.5" fill="#FACC15" stroke="#0F172A" strokeWidth="2" />
            <text x="202" y="20" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={eventColor}>
              Diễn ra liên tục không ngắt quãng tới Hiện tại
            </text>
          </g>
        );
      case 'past_simple':
        return (
          <g>
            <circle cx="130" cy="48" r="8" fill={eventColor} stroke="#0F172A" strokeWidth="2" />
            <line x1="150" y1="34" x2="150" y2="62" stroke={nowColor} strokeWidth="2" strokeDasharray="3 3" />
            <text x="130" y="22" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={eventColor}>
              Xảy ra & kết thúc hẳn trong Quá khứ
            </text>
          </g>
        );
      case 'past_continuous':
        return (
          <g>
            <line x1="85" y1="48" x2="195" y2="48" stroke={eventColor} strokeWidth="6" strokeLinecap="round" />
            <circle cx="140" cy="48" r="6.5" fill="#FACC15" stroke="#0F172A" strokeWidth="2" />
            <text x="140" y="22" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={eventColor}>
              Đang diễn ra tại 1 mốc Quá khứ (hoặc bị cắt ngang)
            </text>
          </g>
        );
      case 'past_perfect':
        return (
          <g>
            <circle cx="80" cy="48" r="8" fill={eventColor} stroke="#0F172A" strokeWidth="2" />
            <circle cx="185" cy="48" r="6.5" fill="#94A3B8" stroke="#0F172A" strokeWidth="1.8" />
            <path
              d="M92 38 Q132 22 174 38"
              stroke={eventColor}
              strokeWidth="2.2"
              fill="none"
              markerEnd="url(#tense-arrow)"
            />
            <text x="132" y="18" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={eventColor}>
              Xong TRƯỚC một việc quá khứ khác
            </text>
          </g>
        );
      case 'past_perfect_continuous':
        return (
          <g>
            <line x1="65" y1="48" x2="178" y2="48" stroke={eventColor} strokeWidth="6" strokeLinecap="round" />
            <circle cx="186" cy="48" r="6.5" fill="#94A3B8" stroke="#0F172A" strokeWidth="1.8" />
            <text x="128" y="22" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={eventColor}>
              Kéo dài liên tục trước một mốc Quá khứ
            </text>
          </g>
        );
      case 'future_simple':
        return (
          <g>
            <circle cx="430" cy="48" r="8" fill={eventColor} stroke="#0F172A" strokeWidth="2" />
            <text x="430" y="22" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={eventColor}>
              Quyết định ngay lúc nói / Dự đoán
            </text>
          </g>
        );
      case 'future_continuous':
        return (
          <g>
            <line x1="375" y1="48" x2="485" y2="48" stroke={eventColor} strokeWidth="6" strokeLinecap="round" />
            <circle cx="430" cy="48" r="6.5" fill="#FACC15" stroke="#0F172A" strokeWidth="2" />
            <text x="430" y="22" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={eventColor}>
              Sẽ ĐANG diễn ra tại 1 thời điểm Tương lai
            </text>
          </g>
        );
      case 'future_perfect':
        return (
          <g>
            <circle cx="385" cy="48" r="7.5" fill={eventColor} stroke="#0F172A" strokeWidth="2" />
            <line x1="455" y1="30" x2="455" y2="64" stroke={nowColor} strokeWidth="2.5" strokeDasharray="4 3" />
            <text x="420" y="22" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={eventColor}>
              Sẽ ĐÃ hoàn thành trước mốc Tương lai
            </text>
          </g>
        );
      case 'future_perfect_continuous':
      default:
        return (
          <g>
            <line x1="305" y1="48" x2="450" y2="48" stroke={eventColor} strokeWidth="6" strokeLinecap="round" />
            <line x1="455" y1="30" x2="455" y2="64" stroke={nowColor} strokeWidth="2.5" strokeDasharray="4 3" />
            <text x="395" y="22" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={eventColor}>
              Liên tục đủ thời lượng tính tới mốc Tương lai
            </text>
          </g>
        );
    }
  };

  return (
    <div
      className={`rounded-2xl px-4 py-2.5 border ${
        isDark ? 'bg-[#0E1118] border-white/10' : 'bg-[#FFFDF7] border-[#0F172A]/15'
      }`}
    >
      <svg viewBox="0 0 560 86" className="w-full max-w-[600px] mx-auto h-[78px] select-none block">
        <defs>
          <marker
            id="tense-arrow"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill={eventColor} />
          </marker>
        </defs>

        <line x1="28" y1="48" x2="530" y2="48" stroke={axisColor} strokeWidth="2.5" strokeLinecap="round" />
        <polygon points="528,43 540,48 528,53" fill={axisColor} />

        <line x1="110" y1="42" x2="110" y2="54" stroke={axisColor} strokeWidth="2" />
        <line x1="280" y1="36" x2="280" y2="60" stroke={nowColor} strokeWidth="2.5" />
        <line x1="450" y1="42" x2="450" y2="54" stroke={axisColor} strokeWidth="2" />

        {renderMarks()}

        <text x="110" y="76" textAnchor="middle" fontSize="10.5" fontWeight="800" fill={labelMuted}>
          QUÁ KHỨ
        </text>
        <text x="280" y="76" textAnchor="middle" fontSize="11" fontWeight="900" fill={nowColor}>
          HIỆN TẠI (NOW)
        </text>
        <text x="450" y="76" textAnchor="middle" fontSize="10.5" fontWeight="800" fill={labelMuted}>
          TƯƠNG LAI
        </text>
      </svg>
    </div>
  );
};

export const TensesView: React.FC<TensesViewProps> = ({ theme = 'slate', authUserId }) => {
  const isDark = theme === 'midnight';
  const storageKey = `genncore_tenses_progress_v1_${authUserId || 'guest'}`;

  const [room, setRoom] = useState<RoomTab>('map');
  const [selectedTenseId, setSelectedTenseId] = useState<TenseId>('present_simple');
  const [progress, setProgress] = useState<PersistedTensesProgress>(DEFAULT_PROGRESS);
  const [hasLoaded, setHasLoaded] = useState(false);

  // Room 2
  const [selectedPairId, setSelectedPairId] = useState<string>(CONFUSION_PAIRS[0].id);
  const [pairAnswers, setPairAnswers] = useState<Record<string, number>>({});

  // Room 3
  const [drillFilter, setDrillFilter] = useState<TenseId | 'all'>('all');
  const [drillInputMode, setDrillInputMode] = useState<DrillInputMode>('choice');
  const [highlightSignals, setHighlightSignals] = useState(true);
  const [drillIndex, setDrillIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [drillChecked, setDrillChecked] = useState<{ isCorrect: boolean } | null>(null);
  const [currentStreak, setCurrentStreak] = useState(0);

  // Room 4
  const [builderFilter, setBuilderFilter] = useState<TenseId | 'all'>('all');
  const [builderIndex, setBuilderIndex] = useState(0);
  const [chosenPoolIndices, setChosenPoolIndices] = useState<number[]>([]);
  const [builderResult, setBuilderResult] = useState<{ isCorrect: boolean } | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.masteredIds)) {
          setProgress({ ...DEFAULT_PROGRESS, ...parsed });
        }
      }
    } catch {
      setProgress(DEFAULT_PROGRESS);
    } finally {
      setHasLoaded(true);
    }
  }, [storageKey]);

  useEffect(() => {
    if (!hasLoaded) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(progress));
    } catch {}
  }, [progress, hasLoaded, storageKey]);

  const activeTense = useMemo(
    () => TENSES_DATA.find((t) => t.id === selectedTenseId) || TENSES_DATA[0],
    [selectedTenseId]
  );

  const activePair = useMemo(
    () => CONFUSION_PAIRS.find((p) => p.id === selectedPairId) || CONFUSION_PAIRS[0],
    [selectedPairId]
  );

  const filteredDrills = useMemo(() => {
    if (drillFilter === 'all') return TENSE_PRACTICE_BANK;
    return TENSE_PRACTICE_BANK.filter((q) => q.tenseId === drillFilter);
  }, [drillFilter]);

  const currentDrill = filteredDrills[drillIndex % filteredDrills.length] || TENSE_PRACTICE_BANK[0];

  const filteredBuilders = useMemo(() => {
    if (builderFilter === 'all') return SENTENCE_BUILDER_CHALLENGES;
    return SENTENCE_BUILDER_CHALLENGES.filter((b) => b.tenseId === builderFilter);
  }, [builderFilter]);

  const currentBuilder =
    filteredBuilders[builderIndex % filteredBuilders.length] || SENTENCE_BUILDER_CHALLENGES[0];

  const builderPoolTokens = useMemo(() => {
    const combined = [
      ...currentBuilder.targetTokens.map((text, idx) => ({ text, kind: 'target', id: idx })),
      ...currentBuilder.distractorTokens.map((text, idx) => ({
        text,
        kind: 'distractor',
        id: 100 + idx,
      })),
    ];
    return [...combined].sort((a, b) => {
      const hashA = a.text.length * 17 + a.text.charCodeAt(0) * 7 + a.id;
      const hashB = b.text.length * 17 + b.text.charCodeAt(0) * 7 + b.id;
      return (hashA % 29) - (hashB % 29);
    });
  }, [currentBuilder]);

  const toggleMastered = (id: TenseId) => {
    soundEngine.playPentatonicChime(4);
    setProgress((prev) => {
      const exists = prev.masteredIds.includes(id);
      return {
        ...prev,
        masteredIds: exists ? prev.masteredIds.filter((x) => x !== id) : [...prev.masteredIds, id],
      };
    });
  };

  const resetCurrentDrillState = () => {
    setSelectedOption(null);
    setTypedAnswer('');
    setDrillChecked(null);
  };

  const handleChooseOption = (optIdx: number) => {
    if (drillChecked) return;
    const isCorrect = optIdx === currentDrill.correctIndex;
    setSelectedOption(optIdx);
    setDrillChecked({ isCorrect });

    if (isCorrect) {
      soundEngine.playPentatonicChime(Math.min(5, currentStreak + 1));
      const nextStreak = currentStreak + 1;
      setCurrentStreak(nextStreak);
      setProgress((prev) => ({
        ...prev,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
        solvedDrills: prev.solvedDrills + 1,
      }));
    } else {
      soundEngine.playSoftClick();
      setCurrentStreak(0);
    }
  };

  const handleSubmitTypedDrill = (e: React.FormEvent) => {
    e.preventDefault();
    if (drillChecked || !typedAnswer.trim()) return;
    const cleanUser = typedAnswer.trim().toLowerCase().replace(/\s+/g, ' ');
    const isCorrect = currentDrill.acceptedAnswers.some(
      (ans) => ans.toLowerCase().trim() === cleanUser
    );
    setDrillChecked({ isCorrect });

    if (isCorrect) {
      soundEngine.playPentatonicChime(Math.min(5, currentStreak + 1));
      const nextStreak = currentStreak + 1;
      setCurrentStreak(nextStreak);
      setProgress((prev) => ({
        ...prev,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
        solvedDrills: prev.solvedDrills + 1,
      }));
    } else {
      soundEngine.playSoftClick();
      setCurrentStreak(0);
    }
  };

  const handleNextDrill = () => {
    soundEngine.playSoftClick();
    setDrillIndex((i) => (i + 1) % filteredDrills.length);
    resetCurrentDrillState();
  };

  const handleJumpToPracticeTense = (tenseId: TenseId) => {
    soundEngine.playSoftClick();
    setDrillFilter(tenseId);
    setDrillIndex(0);
    resetCurrentDrillState();
    setRoom('drill');
  };

  const handlePickBuilderToken = (poolIdx: number) => {
    if (builderResult?.isCorrect) return;
    soundEngine.playSoftClick();
    setBuilderResult(null);
    setChosenPoolIndices((prev) =>
      prev.includes(poolIdx) ? prev.filter((x) => x !== poolIdx) : [...prev, poolIdx]
    );
  };

  const handleCheckBuilder = () => {
    const builtSentence = chosenPoolIndices.map((idx) => builderPoolTokens[idx]?.text || '').join(' ');
    const targetSentence = currentBuilder.targetTokens.join(' ');
    const isCorrect = builtSentence.trim() === targetSentence.trim();
    setBuilderResult({ isCorrect });
    if (isCorrect) {
      soundEngine.playPentatonicChime(5);
      setProgress((prev) => ({ ...prev, solvedBuilders: prev.solvedBuilders + 1 }));
    } else {
      soundEngine.playSoftClick();
    }
  };

  const handleNextBuilder = () => {
    soundEngine.playSoftClick();
    setBuilderIndex((i) => (i + 1) % filteredBuilders.length);
    setChosenPoolIndices([]);
    setBuilderResult(null);
  };

  const renderHighlightedText = (text: string, signal: string) => {
    if (!highlightSignals || !signal) return text;
    const cleanSignal = signal.replace(/\s*\([^)]*\)/g, '').trim();
    if (!cleanSignal || cleanSignal.includes('...')) return text;

    const escaped = cleanSignal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escaped})`, 'gi');
    const parts = text.split(regex);
    if (parts.length <= 1) return text;

    return parts.map((part, i) =>
      regex.test(part) ? (
        <mark
          key={i}
          className="px-1.5 py-0.5 rounded-md bg-[#FEF08A] text-[#0F172A] font-black not-italic"
        >
          {part}
        </mark>
      ) : (
        <React.Fragment key={i}>{part}</React.Fragment>
      )
    );
  };

  const cardCls = isDark
    ? 'bg-[#12151E] border border-white/10 text-slate-100'
    : 'bg-white border-2 border-[#0F172A] shadow-[4px_4px_0px_#0F172A] text-[#0F172A]';

  const quietPanelCls = isDark
    ? 'bg-[#181C28] border border-white/10 text-slate-200'
    : 'bg-white border border-[#0F172A]/15 text-[#0F172A]';

  const subtleTintCls = isDark ? 'bg-white/[0.04] border border-white/10' : 'bg-[#FFFDF7] border border-[#0F172A]/12';

  return (
    <div className="space-y-4 pb-8">
      {/* Compact Room Switcher & Progress Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div
          className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-2xl border ${
            isDark
              ? 'bg-[#12151E] border-white/10'
              : 'bg-white border-[#0F172A]/20'
          }`}
        >
          {(
            [
              { id: 'map', label: 'Bản Đồ 12 Thì', icon: Map },
              { id: 'compare', label: 'So Sánh Cặp Dễ Nhầm', icon: GitCompare },
              { id: 'drill', label: 'Luyện Chia Thì', icon: Zap },
              { id: 'builder', label: 'Ghép Khối Câu', icon: Puzzle },
            ] as Array<{ id: RoomTab; label: string; icon: any }>
          ).map((r) => {
            const Icon = r.icon;
            const active = room === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  soundEngine.playSoftClick();
                  setRoom(r.id);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                  active
                    ? 'bg-[#E11D48] text-white font-black shadow-xs'
                    : isDark
                    ? 'text-slate-300 hover:bg-white/5'
                    : 'text-[#0F172A]/80 hover:bg-[#FFF1F2]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{r.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span
            className={`px-2.5 py-1 rounded-xl font-bold border ${
              isDark
                ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
                : 'bg-[#ECFDF5] border-[#0F172A]/15 text-emerald-800'
            }`}
          >
            Đã thuộc: <strong>{progress.masteredIds.length}/12</strong>
          </span>
          <span
            className={`px-2.5 py-1 rounded-xl font-bold border inline-flex items-center gap-1 ${
              isDark
                ? 'bg-amber-500/15 border-amber-400/30 text-amber-300'
                : 'bg-[#FEF9C3] border-[#0F172A]/15 text-[#0F172A]'
            }`}
          >
            <Flame className="w-3.5 h-3.5 text-[#E11D48]" />
            Kỷ lục: <strong>{progress.bestStreak}</strong>
          </span>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* ROOM 1: 3-GROUP SPACIOUS TENSE PICKER + WIDE TIMELINE & STUDY CARD    */}
      {/* ===================================================================== */}
      {room === 'map' && (
        <div className="space-y-4">
          {/* Top Full-Width 3 Timeframe Columns (Spacious & Zero Cramped Text) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {TIMEFRAME_GROUPS.map((group) => {
              const items = TENSES_DATA.filter((t) => t.timeFrame === group.id);
              return (
                <div key={group.id} className={`rounded-2xl p-3 space-y-2 ${quietPanelCls}`}>
                  <div className="flex items-center justify-between px-1">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${group.accentDot}`} />
                      <h2 className="text-xs font-black uppercase tracking-wider">
                        {group.label}
                      </h2>
                    </div>
                    <span className="text-[11px] font-bold text-slate-400">{group.en}</span>
                  </div>

                  <div className="space-y-1.5">
                    {items.map((t) => {
                      const active = t.id === selectedTenseId;
                      const mastered = progress.masteredIds.includes(t.id);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            soundEngine.playSoftClick();
                            setSelectedTenseId(t.id);
                          }}
                          className={`w-full px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2 cursor-pointer transition-all ${
                            active
                              ? 'bg-[#E11D48] text-white border-2 border-[#0F172A] shadow-[2px_2px_0px_#0F172A] font-black'
                              : isDark
                              ? 'bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 text-slate-200'
                              : 'bg-[#FFFDF7] hover:bg-[#FEF9C3]/60 border border-[#0F172A]/12 text-[#0F172A]'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`text-[10px] font-black px-1.5 py-0.5 rounded-md shrink-0 ${
                                active
                                  ? 'bg-[#FEF08A] text-[#0F172A]'
                                  : isDark
                                  ? 'bg-white/10 text-slate-300'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {ASPECT_SHORT_LABELS[t.aspect]}
                            </span>
                            <span className="text-xs font-bold truncate">{t.nameVi}</span>
                          </div>
                          {mastered && (
                            <CheckCircle2
                              className={`w-4 h-4 shrink-0 ${
                                active ? 'text-[#FEF08A]' : 'text-emerald-500'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Spacious Full-Width Active Tense Study Card */}
          <div className={`rounded-3xl p-5 sm:p-6 space-y-4 ${cardCls}`}>
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-lg bg-[#FEF08A] text-[#0F172A] border border-[#0F172A] text-xs font-black">
                    {activeTense.badgeShort}
                  </span>
                  <h3 className="text-xl font-black tracking-tight">{activeTense.nameVi}</h3>
                  <span className="text-sm font-bold text-slate-400">({activeTense.nameEn})</span>
                </div>
                <p
                  className={`text-sm font-bold mt-1.5 flex items-center gap-1.5 ${
                    isDark ? 'text-emerald-400' : 'text-emerald-700'
                  }`}
                >
                  <Lightbulb className="w-4 h-4 shrink-0 text-amber-500" />
                  <span>{activeTense.memoryHookVi}</span>
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => toggleMastered(activeTense.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer transition-all ${
                    progress.masteredIds.includes(activeTense.id)
                      ? 'bg-emerald-500 text-white border-2 border-[#0F172A] shadow-[2px_2px_0px_#0F172A]'
                      : isDark
                      ? 'bg-white/10 text-slate-200 hover:bg-white/15'
                      : 'bg-white text-[#0F172A] border border-[#0F172A]/25 hover:bg-emerald-50'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {progress.masteredIds.includes(activeTense.id)
                      ? 'Đã thuộc thì này'
                      : 'Đánh dấu đã thuộc'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleJumpToPracticeTense(activeTense.id)}
                  className="px-3.5 py-2 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white border-2 border-[#0F172A] shadow-[2px_2px_0px_#0F172A] text-xs font-black flex items-center gap-1.5 cursor-pointer"
                >
                  <Zap className="w-4 h-4" />
                  <span>Luyện chia thì này</span>
                </button>
              </div>
            </div>

            {/* Clean Visual Timeline */}
            <TenseTimelineGraphic tense={activeTense} isDark={isDark} />

            {/* Formulas & Signals side-by-side */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className={`rounded-2xl p-4 space-y-2.5 ${subtleTintCls}`}>
                <span className="text-xs font-black uppercase tracking-wider text-slate-500">
                  Công thức nhanh
                </span>
                <div className="space-y-1.5 text-xs sm:text-[13px]">
                  <p className="font-mono">
                    <span className="inline-block w-6 font-black text-emerald-600">(+)</span>
                    <strong>{activeTense.formula.affirmative}</strong>
                  </p>
                  <p className="font-mono">
                    <span className="inline-block w-6 font-black text-rose-600">(-)</span>
                    <strong>{activeTense.formula.negative}</strong>
                  </p>
                  <p className="font-mono">
                    <span className="inline-block w-6 font-black text-amber-600">(?)</span>
                    <strong>{activeTense.formula.question}</strong>
                  </p>
                </div>
                <p
                  className={`text-xs pt-2 border-t ${
                    isDark ? 'border-white/10 text-slate-400' : 'border-[#0F172A]/10 text-slate-600'
                  }`}
                >
                  {activeTense.formula.toBeNote}
                </p>
              </div>

              <div className={`rounded-2xl p-4 space-y-2.5 ${subtleTintCls}`}>
                <span className="text-xs font-black uppercase tracking-wider text-slate-500">
                  Dấu hiệu & Cách dùng
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {activeTense.signals.map((sig) => (
                    <span
                      key={sig}
                      className={`px-2.5 py-0.5 rounded-lg text-xs font-bold ${
                        isDark
                          ? 'bg-amber-400/15 text-amber-200 border border-amber-400/20'
                          : 'bg-[#FEF9C3] text-[#0F172A] border border-[#0F172A]/15'
                      }`}
                    >
                      {sig}
                    </span>
                  ))}
                </div>
                <ul
                  className={`space-y-1 text-xs pt-1 list-disc list-inside ${
                    isDark ? 'text-slate-300' : 'text-slate-700'
                  }`}
                >
                  {activeTense.usagesVi.map((u, idx) => (
                    <li key={idx}>{u}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Examples + Common Trap */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
              <div className="lg:col-span-7 space-y-2">
                <span className="text-xs font-black uppercase tracking-wider text-slate-500">
                  Ví dụ thực tế (Bấm loa nghe giọng chuẩn)
                </span>
                <div className="space-y-2">
                  {activeTense.examples.map((ex, i) => (
                    <div
                      key={i}
                      className={`p-3 rounded-xl flex items-center justify-between gap-2.5 text-xs sm:text-[13px] ${subtleTintCls}`}
                    >
                      <div className="flex items-start gap-2.5">
                        <span
                          className={`px-2 py-0.5 rounded-md font-black text-[11px] shrink-0 ${
                            ex.kind === '+'
                              ? 'bg-emerald-100 text-emerald-800'
                              : ex.kind === '-'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {ex.kind}
                        </span>
                        <div>
                          <p className="font-bold">{ex.en}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{ex.vi}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakEnglishWord(ex.en, false)}
                        className={`p-2 rounded-xl shrink-0 cursor-pointer ${
                          isDark
                            ? 'bg-white/5 hover:bg-white/15 text-rose-300'
                            : 'bg-[#FFE4E6] hover:bg-[#FECDD3] text-[#E11D48] border border-[#0F172A]/15'
                        }`}
                        title="Nghe phát âm mẫu"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 space-y-2">
                <span className="text-xs font-black uppercase tracking-wider text-slate-500">
                  Lưu ý lỗi hay gặp
                </span>
                <div
                  className={`rounded-2xl p-4 space-y-2 text-xs sm:text-[13px] ${
                    isDark
                      ? 'bg-rose-500/10 border border-rose-500/25'
                      : 'bg-[#FFF1F2] border border-[#E11D48]/25'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-black text-[#E11D48]">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Tránh nhầm chỗ này</span>
                  </div>
                  <p className="line-through opacity-75">{activeTense.commonTrap.wrong}</p>
                  <p
                    className={`font-black flex items-center gap-1.5 ${
                      isDark ? 'text-emerald-300' : 'text-emerald-700'
                    }`}
                  >
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    <span>{activeTense.commonTrap.right}</span>
                  </p>
                  <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    {activeTense.commonTrap.whyVi}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* ROOM 2: COMPARE CONFUSION PAIRS (CLEAN TOP SELECTOR + WIDE VIEW)      */}
      {/* ===================================================================== */}
      {room === 'compare' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {CONFUSION_PAIRS.map((pair, idx) => {
              const active = pair.id === selectedPairId;
              return (
                <button
                  key={pair.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playSoftClick();
                    setSelectedPairId(pair.id);
                  }}
                  className={`p-3 rounded-2xl text-left cursor-pointer transition-all ${
                    active
                      ? 'bg-[#E11D48] text-white border-2 border-[#0F172A] shadow-[3px_3px_0px_#0F172A]'
                      : isDark
                      ? 'bg-[#12151E] hover:bg-white/[0.06] border border-white/10 text-slate-200'
                      : 'bg-white hover:bg-[#FEF9C3]/60 border border-[#0F172A]/20 text-[#0F172A]'
                  }`}
                >
                  <p className="text-xs font-black">
                    {idx + 1}. {pair.titleVi}
                  </p>
                  <p className={`text-[11px] mt-0.5 ${active ? 'text-rose-100' : 'text-slate-500'}`}>
                    {pair.subtitleVi}
                  </p>
                </button>
              );
            })}
          </div>

          <div className={`rounded-3xl p-5 sm:p-6 space-y-4 ${cardCls}`}>
            <div>
              <h3 className="text-lg sm:text-xl font-black">{activePair.titleVi}</h3>
              <p
                className={`text-sm font-bold mt-1 ${
                  isDark ? 'text-emerald-400' : 'text-emerald-700'
                }`}
              >
                {activePair.coreDifferenceVi}
              </p>
            </div>

            <div className="space-y-3">
              {activePair.rows.map((row, idx) => (
                <div key={idx} className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className={`p-3.5 rounded-2xl space-y-1.5 ${subtleTintCls}`}>
                    <span className="text-[11px] font-black uppercase tracking-wider text-sky-600">
                      {activePair.leftName} • {row.angleVi}
                    </span>
                    <p className="text-xs">{row.leftNote}</p>
                    <p className="text-xs sm:text-sm font-bold italic pt-1">
                      &ldquo;{row.leftExample}&rdquo;
                    </p>
                  </div>

                  <div className={`p-3.5 rounded-2xl space-y-1.5 ${subtleTintCls}`}>
                    <span className="text-[11px] font-black uppercase tracking-wider text-emerald-600">
                      {activePair.rightName} • {row.angleVi}
                    </span>
                    <p className="text-xs">{row.rightNote}</p>
                    <p className="text-xs sm:text-sm font-bold italic pt-1">
                      &ldquo;{row.rightExample}&rdquo;
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2.5 pt-1">
              <span className="text-xs font-black uppercase tracking-wider text-slate-500">
                Kiểm tra nhanh 1 chạm
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {activePair.quickDrills.map((d) => {
                  const chosen = pairAnswers[d.id];
                  const answered = chosen !== undefined;
                  const isRight = chosen === d.correctIndex;
                  return (
                    <div key={d.id} className={`rounded-2xl p-3.5 space-y-2.5 ${subtleTintCls}`}>
                      <p className="text-sm font-bold">{d.sentence}</p>
                      <div className="flex flex-wrap gap-2">
                        {d.options.map((opt, oIdx) => {
                          const isPicked = chosen === oIdx;
                          const isCorrectOpt = oIdx === d.correctIndex;
                          let btnStyle = isDark
                            ? 'bg-white/5 border border-white/10 hover:bg-white/10'
                            : 'bg-white border border-[#0F172A]/25 hover:bg-[#FEF9C3]/60';
                          if (answered) {
                            if (isCorrectOpt) {
                              btnStyle = 'bg-emerald-500 text-white border border-[#0F172A] font-black';
                            } else if (isPicked) {
                              btnStyle = 'bg-rose-500 text-white border border-[#0F172A] font-black';
                            }
                          }
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => {
                                if (answered) return;
                                setPairAnswers((prev) => ({ ...prev, [d.id]: oIdx }));
                                soundEngine.playPentatonicChime(oIdx === d.correctIndex ? 4 : 1);
                              }}
                              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all ${btnStyle}`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {answered && (
                        <p
                          className={`text-xs font-semibold leading-relaxed ${
                            isRight
                              ? isDark
                                ? 'text-emerald-400'
                                : 'text-emerald-700'
                              : 'text-[#E11D48]'
                          }`}
                        >
                          {isRight ? 'Chính xác! ' : 'Chưa đúng rồi: '}
                          {d.explainVi}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* ROOM 3: 0-TOKEN REFLEX DRILL                                          */}
      {/* ===================================================================== */}
      {room === 'drill' && (
        <div className="max-w-3xl mx-auto space-y-4">
          <div className={`rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2.5 ${quietPanelCls}`}>
            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={drillFilter}
                onChange={(e) => {
                  setDrillFilter(e.target.value as TenseId | 'all');
                  setDrillIndex(0);
                  resetCurrentDrillState();
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  isDark
                    ? 'bg-[#12151E] border border-white/15 text-white'
                    : 'bg-[#FFFDF7] border border-[#0F172A]/20 text-[#0F172A]'
                }`}
              >
                <option value="all">Trộn tất cả 12 thì ({TENSE_PRACTICE_BANK.length} câu)</option>
                {TENSES_DATA.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nameVi} ({t.badgeShort})
                  </option>
                ))}
              </select>

              <div className="inline-flex rounded-xl border border-[#0F172A]/20 overflow-hidden text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setDrillInputMode('choice');
                    resetCurrentDrillState();
                  }}
                  className={`px-3 py-1.5 cursor-pointer ${
                    drillInputMode === 'choice'
                      ? 'bg-[#E11D48] text-white font-black'
                      : isDark
                      ? 'bg-white/5 text-slate-300'
                      : 'bg-white text-[#0F172A]'
                  }`}
                >
                  Chọn nhanh
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrillInputMode('type');
                    resetCurrentDrillState();
                  }}
                  className={`px-3 py-1.5 cursor-pointer ${
                    drillInputMode === 'type'
                      ? 'bg-[#E11D48] text-white font-black'
                      : isDark
                      ? 'bg-white/5 text-slate-300'
                      : 'bg-white text-[#0F172A]'
                  }`}
                >
                  Tự gõ (V)
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setHighlightSignals((v) => !v)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                highlightSignals
                  ? 'bg-[#FEF08A] text-[#0F172A] border border-[#0F172A] font-black'
                  : isDark
                  ? 'bg-white/5 text-slate-300 border border-white/10'
                  : 'bg-white text-slate-600 border border-[#0F172A]/20'
              }`}
            >
              {highlightSignals ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>Soi dấu hiệu</span>
            </button>
          </div>

          <div className={`rounded-3xl p-5 sm:p-6 space-y-5 ${cardCls}`}>
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-black text-slate-500">
                Câu {(drillIndex % filteredDrills.length) + 1} / {filteredDrills.length}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#FFE4E6] text-[#E11D48] font-black">
                Combo: {currentStreak} 🔥
              </span>
            </div>

            <div className="space-y-2">
              <p className="text-base sm:text-lg font-extrabold leading-relaxed">
                {renderHighlightedText(currentDrill.sentenceBefore, currentDrill.signalKeyword)}
                <span className="inline-block px-2.5 py-0.5 mx-1 rounded-lg bg-[#FFF1F2] text-[#E11D48] border border-[#E11D48]/35 font-mono text-sm">
                  {drillChecked
                    ? currentDrill.options[currentDrill.correctIndex]
                    : `_____ (${currentDrill.verbBase})`}
                </span>
                {renderHighlightedText(currentDrill.sentenceAfter, currentDrill.signalKeyword)}
              </p>

              {highlightSignals && currentDrill.signalKeyword && (
                <p
                  className={`text-xs font-bold flex items-center gap-1 ${
                    isDark ? 'text-amber-400' : 'text-amber-700'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Gợi ý dấu hiệu: &ldquo;{currentDrill.signalKeyword}&rdquo;</span>
                </p>
              )}
            </div>

            {drillInputMode === 'choice' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {currentDrill.options.map((opt, idx) => {
                  const isPicked = selectedOption === idx;
                  const isCorrectOpt = idx === currentDrill.correctIndex;
                  let cls = isDark
                    ? 'bg-[#181C28] border border-white/10 hover:bg-white/10 text-white'
                    : 'bg-[#FFFDF7] border border-[#0F172A]/20 hover:bg-[#FEF9C3]/60 text-[#0F172A]';
                  if (drillChecked) {
                    if (isCorrectOpt) {
                      cls = 'bg-emerald-500 text-white border-2 border-[#0F172A] shadow-[2px_2px_0px_#0F172A] font-black';
                    } else if (isPicked) {
                      cls = 'bg-rose-500 text-white border-2 border-[#0F172A] font-black';
                    }
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={Boolean(drillChecked)}
                      onClick={() => handleChooseOption(idx)}
                      className={`p-3.5 rounded-2xl text-left text-sm font-bold cursor-pointer transition-all flex items-center justify-between ${cls}`}
                    >
                      <span>
                        <strong className="mr-2 opacity-60">{String.fromCharCode(65 + idx)}.</strong>
                        {opt}
                      </span>
                      {drillChecked && isCorrectOpt && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                      {drillChecked && isPicked && !isCorrectOpt && <XCircle className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            ) : (
              <form onSubmit={handleSubmitTypedDrill} className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={typedAnswer}
                  disabled={Boolean(drillChecked)}
                  onChange={(e) => setTypedAnswer(e.target.value)}
                  placeholder={`Nhập dạng đúng của (${currentDrill.verbBase})...`}
                  className={`flex-1 px-3.5 py-2.5 rounded-xl text-sm font-bold ${
                    isDark
                      ? 'bg-[#181C28] border border-white/15 text-white'
                      : 'bg-white border-2 border-[#0F172A] text-[#0F172A]'
                  }`}
                />
                <button
                  type="submit"
                  disabled={Boolean(drillChecked) || !typedAnswer.trim()}
                  className="px-4 py-2.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white border-2 border-[#0F172A] shadow-[2px_2px_0px_#0F172A] text-xs font-black cursor-pointer disabled:opacity-50"
                >
                  Kiểm tra
                </button>
              </form>
            )}

            {drillChecked && (
              <div
                className={`rounded-2xl p-4 space-y-2 ${
                  drillChecked.isCorrect
                    ? isDark
                      ? 'bg-emerald-500/15 border border-emerald-400/30'
                      : 'bg-[#ECFDF5] border border-emerald-600/30'
                    : isDark
                    ? 'bg-rose-500/15 border border-rose-400/30'
                    : 'bg-[#FFF1F2] border border-[#E11D48]/30'
                }`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span
                    className={`text-sm font-black ${
                      drillChecked.isCorrect
                        ? isDark
                          ? 'text-emerald-300'
                          : 'text-emerald-700'
                        : 'text-[#E11D48]'
                    }`}
                  >
                    {drillChecked.isCorrect
                      ? 'Chuẩn xác!'
                      : `Đáp án đúng là: "${currentDrill.options[currentDrill.correctIndex]}"`}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      speakEnglishWord(
                        `${currentDrill.sentenceBefore}${currentDrill.options[currentDrill.correctIndex]}${currentDrill.sentenceAfter}`,
                        false
                      )
                    }
                    className={`px-3 py-1 rounded-xl text-xs font-black inline-flex items-center gap-1 cursor-pointer ${
                      isDark ? 'bg-white/10 text-white' : 'bg-white text-[#0F172A] border border-[#0F172A]/20'
                    }`}
                  >
                    <Volume2 className="w-3.5 h-3.5 text-[#E11D48]" />
                    <span>Nghe cả câu</span>
                  </button>
                </div>

                <p className="text-xs leading-relaxed">{currentDrill.explainVi}</p>
                <p className="text-xs italic text-slate-500">Dịch: {currentDrill.translationVi}</p>

                <div className="pt-1 flex justify-end">
                  <button
                    type="button"
                    onClick={handleNextDrill}
                    className="px-4 py-2 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white border-2 border-[#0F172A] shadow-[2px_2px_0px_#0F172A] text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Câu tiếp theo</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* ROOM 4: WORD-BLOCK SENTENCE BUILDER                                   */}
      {/* ===================================================================== */}
      {room === 'builder' && (
        <div className="max-w-3xl mx-auto space-y-4">
          <div className={`rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 ${quietPanelCls}`}>
            <select
              value={builderFilter}
              onChange={(e) => {
                setBuilderFilter(e.target.value as TenseId | 'all');
                setBuilderIndex(0);
                setChosenPoolIndices([]);
                setBuilderResult(null);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                isDark
                  ? 'bg-[#12151E] border border-white/15 text-white'
                  : 'bg-[#FFFDF7] border border-[#0F172A]/20 text-[#0F172A]'
              }`}
            >
              <option value="all">
                Tất cả 12 thì ({SENTENCE_BUILDER_CHALLENGES.length} câu ghép)
              </option>
              {TENSES_DATA.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nameVi} ({t.badgeShort})
                </option>
              ))}
            </select>

            <span
              className={`text-xs font-black ${
                isDark ? 'text-emerald-400' : 'text-emerald-700'
              }`}
            >
              Đã ghép chuẩn: {progress.solvedBuilders} câu
            </span>
          </div>

          <div className={`rounded-3xl p-5 sm:p-6 space-y-4 ${cardCls}`}>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-[#FEF08A] text-[#0F172A] border border-[#0F172A]/20 text-xs font-black">
                Mục tiêu: {currentBuilder.tenseNameVi}
              </span>
              <span className="text-xs font-bold text-slate-400">
                Bài {(builderIndex % filteredBuilders.length) + 1} / {filteredBuilders.length}
              </span>
            </div>

            <div>
              <span className="text-xs font-bold text-slate-500">
                Xếp các mảnh từ thành câu đúng (cẩn thận 1–2 mảnh bẫy sai thì):
              </span>
              <p className="text-base sm:text-lg font-black mt-1">
                &ldquo;{currentBuilder.promptVi}&rdquo;
              </p>
            </div>

            <div
              className={`min-h-[64px] rounded-2xl p-3 flex flex-wrap items-center gap-2 ${
                isDark
                  ? 'bg-[#0E1118] border border-dashed border-white/20'
                  : 'bg-[#FFFDF7] border-2 border-dashed border-[#0F172A]/25'
              }`}
            >
              {chosenPoolIndices.length === 0 ? (
                <span className="text-xs text-slate-400">
                  Bấm lần lượt các mảnh từ bên dưới để xếp thành câu...
                </span>
              ) : (
                chosenPoolIndices.map((poolIdx, orderIdx) => {
                  const tok = builderPoolTokens[poolIdx];
                  if (!tok) return null;
                  return (
                    <button
                      key={`${poolIdx}-${orderIdx}`}
                      type="button"
                      onClick={() => handlePickBuilderToken(poolIdx)}
                      className="px-3 py-1.5 rounded-xl bg-[#E11D48] text-white border-2 border-[#0F172A] shadow-[2px_2px_0px_#0F172A] text-xs sm:text-sm font-black cursor-pointer hover:brightness-110"
                    >
                      {tok.text}
                    </button>
                  );
                })
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {builderPoolTokens.map((tok, poolIdx) => {
                const used = chosenPoolIndices.includes(poolIdx);
                return (
                  <button
                    key={tok.id}
                    type="button"
                    disabled={used || Boolean(builderResult?.isCorrect)}
                    onClick={() => handlePickBuilderToken(poolIdx)}
                    className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-all ${
                      used
                        ? 'opacity-25 cursor-default bg-slate-200 border border-transparent'
                        : isDark
                        ? 'bg-[#181C28] border border-white/15 hover:bg-white/10 text-white'
                        : 'bg-white border border-[#0F172A]/25 hover:bg-[#FEF9C3] text-[#0F172A]'
                    }`}
                  >
                    {tok.text}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setChosenPoolIndices([]);
                  setBuilderResult(null);
                }}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  isDark
                    ? 'bg-white/5 text-slate-300 hover:bg-white/10'
                    : 'bg-slate-100 text-slate-700 border border-[#0F172A]/15 hover:bg-slate-200'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Xếp lại</span>
              </button>

              <button
                type="button"
                disabled={chosenPoolIndices.length === 0}
                onClick={handleCheckBuilder}
                className="px-4 py-2 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white border-2 border-[#0F172A] shadow-[2px_2px_0px_#0F172A] text-xs font-black cursor-pointer disabled:opacity-50"
              >
                Kiểm tra câu
              </button>
            </div>

            {builderResult && (
              <div
                className={`rounded-2xl p-4 space-y-2 ${
                  builderResult.isCorrect
                    ? isDark
                      ? 'bg-emerald-500/15 border border-emerald-400/30'
                      : 'bg-[#ECFDF5] border border-emerald-600/30'
                    : isDark
                    ? 'bg-rose-500/15 border border-rose-400/30'
                    : 'bg-[#FFF1F2] border border-[#E11D48]/30'
                }`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span
                    className={`text-sm font-black ${
                      builderResult.isCorrect
                        ? isDark
                          ? 'text-emerald-300'
                          : 'text-emerald-700'
                        : 'text-[#E11D48]'
                    }`}
                  >
                    {builderResult.isCorrect
                      ? 'Ghép chuẩn xác rồi!'
                      : 'Chưa khớp lắm — chú ý chia thì hoặc trật tự nhé!'}
                  </span>
                  <button
                    type="button"
                    onClick={() => speakEnglishWord(currentBuilder.targetTokens.join(' '), false)}
                    className={`px-3 py-1 rounded-xl text-xs font-black inline-flex items-center gap-1 cursor-pointer ${
                      isDark ? 'bg-white/10 text-white' : 'bg-white text-[#0F172A] border border-[#0F172A]/20'
                    }`}
                  >
                    <Volume2 className="w-3.5 h-3.5 text-[#E11D48]" />
                    <span>Nghe câu chuẩn</span>
                  </button>
                </div>

                {!builderResult.isCorrect && (
                  <p className="text-xs font-bold">
                    Câu gợi ý:{' '}
                    <span className={isDark ? 'text-emerald-300' : 'text-emerald-700'}>
                      {currentBuilder.targetTokens.join(' ')}
                    </span>
                  </p>
                )}
                <p className="text-xs">{currentBuilder.explainVi}</p>

                <div className="pt-1 flex justify-end">
                  <button
                    type="button"
                    onClick={handleNextBuilder}
                    className="px-4 py-2 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white border-2 border-[#0F172A] shadow-[2px_2px_0px_#0F172A] text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Thử thách tiếp</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
