'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  Volume2,
  Eye,
  EyeOff,
  Award,
  Sparkles,
  BookOpenCheck,
  Download,
  FileText,
  Printer,
} from 'lucide-react';
import { soundEngine } from '../lib/audio';
import { AppTheme } from '../lib/settingsStorage';

interface ChineseExerciseViewProps {
  theme?: AppTheme;
}

type SectionFilter = 'all' | 'partA' | 'ex1' | 'ex2' | 'ex3' | 'ex4';

const STORAGE_KEY = 'genncore_chinese_grammar_ex_v1';

// ============================================================================
// DATA & ANSWER KEYS
// ============================================================================

const PART_A_FUNCTIONS = [
  { id: 'a', text: 'Thường làm trạng ngữ chỉ thời gian' },
  { id: 'b', text: 'Thường làm định ngữ khi đứng trước danh từ' },
  { id: 'c', text: 'Thường làm chủ ngữ / tân ngữ' },
  { id: 'd', text: 'Thường làm trạng ngữ khi đứng trước động từ' },
  { id: 'e', text: 'Thường làm vị ngữ khi đứng sau chủ ngữ' },
];

const PART_A_ITEMS = [
  {
    id: 1,
    word: '上海',
    pinyin: 'Shànghǎi',
    meaning: 'Thượng Hải (Danh từ địa danh)',
    acceptedSets: [['c'], ['b', 'c']],
    recommended: ['c'],
    explanation: 'Danh từ chỉ nơi chốn thường làm chủ ngữ / tân ngữ (vd: 上海很美 / 我去上海), đôi khi làm định ngữ (上海人).',
  },
  {
    id: 2,
    word: '春天',
    pinyin: 'Chūntiān',
    meaning: 'Mùa xuân (Danh từ thời gian)',
    acceptedSets: [['a'], ['a', 'c']],
    recommended: ['a', 'c'],
    explanation: 'Danh từ chỉ thời gian thường làm trạng ngữ thời gian (春天我们去旅游) và cũng có thể làm chủ ngữ / tân ngữ (春天来了).',
  },
  {
    id: 3,
    word: '认真',
    pinyin: 'Rènzhēn',
    meaning: 'Chăm chỉ, nghiêm túc (Hình dung từ)',
    acceptedSets: [['d'], ['d', 'e'], ['b', 'd', 'e']],
    recommended: ['d', 'e'],
    explanation: 'Hình dung từ "认真" rất hay làm trạng ngữ trước động từ (认真学习) và làm vị ngữ sau chủ ngữ (他很认真).',
  },
  {
    id: 4,
    word: '漂亮',
    pinyin: 'Piàoliang',
    meaning: 'Xinh đẹp (Hình dung từ)',
    acceptedSets: [['b', 'e'], ['b'], ['e']],
    recommended: ['b', 'e'],
    explanation: 'Hình dung từ "漂亮" thường làm định ngữ trước danh từ (漂亮的衣服) và làm vị ngữ sau chủ ngữ (她很漂亮).',
  },
  {
    id: 5,
    word: '书',
    pinyin: 'Shū',
    meaning: 'Sách (Danh từ thường)',
    acceptedSets: [['c']],
    recommended: ['c'],
    explanation: 'Danh từ thường như "书" đảm nhận vai trò chủ ngữ hoặc tân ngữ trong câu (我看书 / 书在桌子上).',
  },
];

const EX1_ITEMS = [
  {
    id: 1,
    sentence: '学生们唱中文歌。',
    pinyin: 'Xuéshēngmen chàng Zhōngwén gē.',
    meaning: 'Các học sinh hát bài hát tiếng Trung.',
    tokens: ['学生们', '唱', '中文歌'],
    subject: '学生们',
    predicate: '唱',
    object: '中文歌',
  },
  {
    id: 2,
    sentence: '爷爷看报纸。',
    pinyin: 'Yéye kàn bàozhǐ.',
    meaning: 'Ông nội đọc báo.',
    tokens: ['爷爷', '看', '报纸'],
    subject: '爷爷',
    predicate: '看',
    object: '报纸',
  },
  {
    id: 3,
    sentence: '我们班有三十个学生。',
    pinyin: 'Wǒmen bān yǒu sānshí gè xuéshēng.',
    meaning: 'Lớp chúng tôi có 30 học sinh.',
    tokens: ['我们班', '有', '三十个学生'],
    subject: '我们班',
    predicate: '有',
    object: '三十个学生',
  },
  {
    id: 4,
    sentence: '小鸟飞。',
    pinyin: 'Xiǎoniǎo fēi.',
    meaning: 'Chim nhỏ bay.',
    tokens: ['小鸟', '飞'],
    subject: '小鸟',
    predicate: '飞',
    object: '',
  },
  {
    id: 5,
    sentence: '妈妈做晚饭。',
    pinyin: 'Māma zuò wǎnfàn.',
    meaning: 'Mẹ nấu bữa tối.',
    tokens: ['妈妈', '做', '晚饭'],
    subject: '妈妈',
    predicate: '做',
    object: '晚饭',
  },
];

const EX2_ITEMS = [
  {
    id: 1,
    sentence: '很桌子在房间里。',
    pinyin: 'Hěn zhuōzi zài fángjiān lǐ.',
    isCorrect: false,
    acceptedCorrections: ['桌子在房间里', '很多桌子在房间里', '一张桌子在房间里', '大桌子在房间里'],
    modelCorrection: '桌子在房间里。 (hoặc: 很多桌子在房间里。)',
    explanation: 'Sai: "桌子" là danh từ, không dùng phó từ mức độ "很" đứng trực tiếp trước danh từ.',
  },
  {
    id: 2,
    sentence: '夏天很热。',
    pinyin: 'Xiàtiān hěn rè.',
    isCorrect: true,
    acceptedCorrections: [],
    modelCorrection: 'Câu đã đúng.',
    explanation: 'Đúng: Danh từ "夏天" làm chủ ngữ + phó từ "很" + hình dung từ "热" làm vị ngữ.',
  },
  {
    id: 3,
    sentence: '不老师今天来。',
    pinyin: 'Bù lǎoshī jīntiān lái.',
    isCorrect: false,
    acceptedCorrections: ['老师今天不来', '今天老师不来'],
    modelCorrection: '老师今天不来。',
    explanation: 'Sai: Phó từ phủ định "不" phải đặt trước động từ "来", không đặt trước danh từ "老师".',
  },
  {
    id: 4,
    sentence: '她唱歌很好听。',
    pinyin: 'Tā chànggē hěn hǎotīng.',
    isCorrect: true,
    acceptedCorrections: [],
    modelCorrection: 'Câu đã đúng.',
    explanation: 'Đúng: Cấu trúc miêu tả hành động rất tự nhiên trong tiếng Trung (cô ấy hát rất hay).',
  },
  {
    id: 5,
    sentence: '三个老师们在开会。',
    pinyin: 'Sān gè lǎoshīmen zài kāihuì.',
    isCorrect: false,
    acceptedCorrections: ['三个老师在开会', '老师们在开会'],
    modelCorrection: '三个老师在开会。',
    explanation: 'Sai: Khi đã có số lượng từ cụ thể ("三个") đứng trước danh từ chỉ người thì KHÔNG thêm hậu tố số nhiều "们".',
  },
];

const EX3_WORD_BANK = [
  { word: '大', pinyin: 'dà', meaning: 'to, rộng' },
  { word: '小', pinyin: 'xiǎo', meaning: 'nhỏ' },
  { word: '红', pinyin: 'hóng', meaning: 'đỏ' },
  { word: '快', pinyin: 'kuài', meaning: 'nhanh' },
  { word: '认真', pinyin: 'rènzhēn', meaning: 'chăm chỉ' },
  { word: '美丽', pinyin: 'měilì', meaning: 'xinh đẹp' },
];

const EX3_ITEMS = [
  {
    id: 1,
    before: '这是一件',
    after: '裙子。',
    pinyin: 'Zhè shì yí jiàn ___ qúnzi.',
    meaning: 'Đây là một chiếc váy màu đỏ.',
    accepted: ['红', '美丽'],
    best: '红',
    explanation: '"红裙子" (váy đỏ) — dùng hình dung từ đơn âm tiết "红" trực tiếp trước danh từ không cần "的".',
  },
  {
    id: 2,
    before: '他学习很',
    after: '。',
    pinyin: 'Tā xuéxí hěn ___.',
    meaning: 'Anh ấy học tập rất chăm chỉ.',
    accepted: ['认真'],
    best: '认真',
    explanation: '"学习很认真" — học tập rất nghiêm túc, chăm chỉ.',
  },
  {
    id: 3,
    before: '操场很',
    after: '。',
    pinyin: 'Cāochǎng hěn ___.',
    meaning: 'Sân vận động rất rộng/lớn.',
    accepted: ['大'],
    best: '大',
    explanation: '"操场很大" — sân vận động rất rộng lớn.',
  },
  {
    id: 4,
    before: '她跑得很',
    after: '。',
    pinyin: 'Tā pǎo de hěn ___.',
    meaning: 'Cô ấy chạy rất nhanh.',
    accepted: ['快'],
    best: '快',
    explanation: '"跑得很快" — bổ ngữ trình độ đi với động từ chạy "跑".',
  },
  {
    id: 5,
    before: '西湖很',
    after: '。',
    pinyin: 'Xīhú hěn ___.',
    meaning: 'Tây Hồ rất đẹp.',
    accepted: ['美丽', '大'],
    best: '美丽',
    explanation: '"西湖很美丽" — Tây Hồ rất đẹp (hình dung từ miêu tả phong cảnh).',
  },
];

const EX4_ITEMS = [
  {
    id: 1,
    tokens: ['我们', '明天', '考试', '。'],
    pinyin: 'Wǒmen míngtiān kǎoshì.',
    meaning: 'Ngày mai chúng tôi thi.',
    targetIndices: [1],
    targetWord: '明天',
    type: 'time' as const,
    explanation: '"明天" (ngày mai) là trạng ngữ chỉ thời gian, đứng trước động từ "考试".',
  },
  {
    id: 2,
    tokens: ['他', '里面', '坐', '。'],
    pinyin: 'Tā lǐmiàn zuò.',
    meaning: 'Anh ấy ngồi ở bên trong.',
    targetIndices: [1],
    targetWord: '里面',
    type: 'place' as const,
    explanation: '"里面" (bên trong) là trạng ngữ chỉ nơi chốn.',
  },
  {
    id: 3,
    tokens: ['下午', '我们', '去', '公园', '。'],
    pinyin: 'Xiàwǔ wǒmen qù gōngyuán.',
    meaning: 'Buổi chiều chúng tôi đi công viên.',
    targetIndices: [0],
    targetWord: '下午',
    type: 'time' as const,
    explanation: '"下午" (buổi chiều) là trạng ngữ chỉ thời gian đặt ở đầu câu (trước chủ ngữ).',
  },
  {
    id: 4,
    tokens: ['请', '外边', '等', '。'],
    pinyin: 'Qǐng wàibian děng.',
    meaning: 'Xin hãy đợi ở bên ngoài.',
    targetIndices: [1],
    targetWord: '外边',
    type: 'place' as const,
    explanation: '"外边" (bên ngoài) là trạng ngữ chỉ nơi chốn đứng trước động từ "等".',
  },
  {
    id: 5,
    tokens: ['她', '每天', '六点', '起床', '。'],
    pinyin: 'Tā měitiān liù diǎn qǐchuáng.',
    meaning: 'Cô ấy mỗi ngày 6 giờ thức dậy.',
    targetIndices: [1, 2],
    targetWord: '每天六点',
    type: 'time' as const,
    explanation: '"每天六点" (mỗi ngày 6 giờ) là cụm trạng ngữ chỉ thời gian.',
  },
];

function normalizeZh(str: string): string {
  return str
    .trim()
    .replace(/[。.,，!！?？\s]/g, '');
}

function speakChinese(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'zh-CN';
    utter.rate = 0.85;
    window.speechSynthesis.speak(utter);
  } catch {}
}

// ============================================================================
// COMPONENT
// ============================================================================

export const ChineseExerciseView: React.FC<ChineseExerciseViewProps> = ({ theme = 'slate' }) => {
  const isDark = theme === 'midnight';

  const [section, setSection] = useState<SectionFilter>('all');
  const [showPinyin, setShowPinyin] = useState(true);
  const [checked, setChecked] = useState(false);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);

  // Answers state
  const [partAAnswers, setPartAAnswers] = useState<Record<number, string[]>>({});
  const [ex1Answers, setEx1Answers] = useState<Record<number, { s: string; p: string; o: string }>>({});
  const [ex2Answers, setEx2Answers] = useState<Record<number, { choice: 'D' | 'S' | ''; fix: string }>>({});
  const [ex3Answers, setEx3Answers] = useState<Record<number, string>>({});
  const [ex4Answers, setEx4Answers] = useState<Record<number, { indices: number[]; type: 'time' | 'place' | '' }>>({});

  // Active blank for Bài 3 word bank click-to-fill
  const [activeEx3Id, setActiveEx3Id] = useState<number>(1);
  // Active field for Bài 1 token click-to-fill
  const [activeEx1Field, setActiveEx1Field] = useState<{ id: number; field: 's' | 'p' | 'o' } | null>(null);

  // Load saved progress from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.partAAnswers) setPartAAnswers(parsed.partAAnswers);
        if (parsed.ex1Answers) setEx1Answers(parsed.ex1Answers);
        if (parsed.ex2Answers) setEx2Answers(parsed.ex2Answers);
        if (parsed.ex3Answers) setEx3Answers(parsed.ex3Answers);
        if (parsed.ex4Answers) setEx4Answers(parsed.ex4Answers);
      }
    } catch {}
  }, []);

  // Save progress to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ partAAnswers, ex1Answers, ex2Answers, ex3Answers, ex4Answers })
      );
    } catch {}
  }, [partAAnswers, ex1Answers, ex2Answers, ex3Answers, ex4Answers]);

  // Grading evaluators
  const evalPartA = (item: (typeof PART_A_ITEMS)[number]) => {
    const selected = [...(partAAnswers[item.id] || [])].sort().join(',');
    if (!selected) return false;
    return item.acceptedSets.some((set) => [...set].sort().join(',') === selected);
  };

  const evalEx1 = (item: (typeof EX1_ITEMS)[number]) => {
    const ans = ex1Answers[item.id] || { s: '', p: '', o: '' };
    const sOk = normalizeZh(ans.s) === normalizeZh(item.subject);
    const pOk = normalizeZh(ans.p) === normalizeZh(item.predicate);
    const oNorm = normalizeZh(ans.o);
    const oOk = item.object === ''
      ? oNorm === '' || oNorm === 'khôngcó' || oNorm === 'khongco' || oNorm === '无' || oNorm === '-'
      : oNorm === normalizeZh(item.object);
    return sOk && pOk && oOk;
  };

  const evalEx2 = (item: (typeof EX2_ITEMS)[number]) => {
    const ans = ex2Answers[item.id];
    if (!ans || !ans.choice) return false;
    if (item.isCorrect) return ans.choice === 'D';
    if (ans.choice !== 'S') return false;
    const fixNorm = normalizeZh(ans.fix || '');
    if (!fixNorm) return false;
    return item.acceptedCorrections.some((c) => normalizeZh(c) === fixNorm);
  };

  const evalEx3 = (item: (typeof EX3_ITEMS)[number]) => {
    const ans = normalizeZh(ex3Answers[item.id] || '');
    return item.accepted.includes(ans);
  };

  const evalEx4 = (item: (typeof EX4_ITEMS)[number]) => {
    const ans = ex4Answers[item.id];
    if (!ans) return false;
    const idxOk =
      [...ans.indices].sort((a, b) => a - b).join(',') ===
      [...item.targetIndices].sort((a, b) => a - b).join(',');
    return idxOk && ans.type === item.type;
  };

  const scoreStats = useMemo(() => {
    const partAScore = PART_A_ITEMS.filter(evalPartA).length;
    const ex1Score = EX1_ITEMS.filter(evalEx1).length;
    const ex2Score = EX2_ITEMS.filter(evalEx2).length;
    const ex3Score = EX3_ITEMS.filter(evalEx3).length;
    const ex4Score = EX4_ITEMS.filter(evalEx4).length;
    const total = partAScore + ex1Score + ex2Score + ex3Score + ex4Score;
    return { partAScore, ex1Score, ex2Score, ex3Score, ex4Score, total, max: 25 };
  }, [partAAnswers, ex1Answers, ex2Answers, ex3Answers, ex4Answers]);

  const handleTogglePartA = (itemId: number, funcId: string) => {
    soundEngine.playSoftClick();
    setPartAAnswers((prev) => {
      const cur = prev[itemId] || [];
      const next = cur.includes(funcId) ? cur.filter((f) => f !== funcId) : [...cur, funcId];
      return { ...prev, [itemId]: next };
    });
  };

  const handleToggleEx4Token = (itemId: number, tokenIdx: number) => {
    soundEngine.playSoftClick();
    setEx4Answers((prev) => {
      const cur = prev[itemId] || { indices: [], type: '' };
      const exists = cur.indices.includes(tokenIdx);
      const nextIndices = exists
        ? cur.indices.filter((i) => i !== tokenIdx)
        : [...cur.indices, tokenIdx];
      return { ...prev, [itemId]: { ...cur, indices: nextIndices } };
    });
  };

  const handleEx1TokenClick = (itemId: number, token: string) => {
    soundEngine.playSoftClick();
    setEx1Answers((prev) => {
      const cur = prev[itemId] || { s: '', p: '', o: '' };
      // If user focused a specific field of this question, fill that field
      if (activeEx1Field && activeEx1Field.id === itemId) {
        return { ...prev, [itemId]: { ...cur, [activeEx1Field.field]: token } };
      }
      // Otherwise fill the first empty slot in order s -> p -> o
      if (!cur.s) return { ...prev, [itemId]: { ...cur, s: token } };
      if (!cur.p) return { ...prev, [itemId]: { ...cur, p: token } };
      return { ...prev, [itemId]: { ...cur, o: token } };
    });
  };

  const handleResetAll = () => {
    soundEngine.playSoftClick();
    setPartAAnswers({});
    setEx1Answers({});
    setEx2Answers({});
    setEx3Answers({});
    setEx4Answers({});
    setChecked(false);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
  };

  const handleCheckAll = () => {
    soundEngine.playPentatonicChime(scoreStats.total >= 20 ? 5 : 3);
    setChecked(true);
  };

  const escapeHtml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const buildExportHtml = () => {
    const todayStr = new Date().toLocaleDateString('vi-VN');
    const scoreLine = checked
      ? `<p style="color:#059669;font-weight:bold;margin:4px 0 12px 0;">Kết quả tự chấm: ${scoreStats.total}/${scoreStats.max} câu đúng (${Math.round(
          (scoreStats.total / scoreStats.max) * 100
        )}%)</p>`
      : '';

    const partARows = PART_A_ITEMS.map((item) => {
      const picked = (partAAnswers[item.id] || []).sort().join(', ') || '(chưa chọn)';
      const status = checked ? (evalPartA(item) ? ' ✓' : ` ✗ (Đáp án: ${item.recommended.join(', ')})`) : '';
      return `<tr>
        <td style="border:1px solid #cbd5e1;padding:6px 10px;">${item.id}. <b>${escapeHtml(item.word)}</b> (${escapeHtml(item.pinyin)})</td>
        <td style="border:1px solid #cbd5e1;padding:6px 10px;"><b>${escapeHtml(picked)}</b>${escapeHtml(status)}</td>
      </tr>`;
    }).join('');

    const ex1Rows = EX1_ITEMS.map((item) => {
      const ans = ex1Answers[item.id] || { s: '', p: '', o: '' };
      const status = checked
        ? evalEx1(item)
          ? ' <span style="color:#059669;">✓</span>'
          : ` <span style="color:#e11d48;">✗ (Đáp án: [${escapeHtml(item.subject)}] / [${escapeHtml(item.predicate)}] / [${escapeHtml(item.object || 'Không có')}])</span>`
        : '';
      return `<li style="margin-bottom:6px;">
        <b>${escapeHtml(item.sentence)}</b><br/>
        → [Chủ ngữ]: <b>${escapeHtml(ans.s || '___')}</b> &nbsp;/&nbsp; [Vị ngữ]: <b>${escapeHtml(ans.p || '___')}</b> &nbsp;/&nbsp; [Tân ngữ]: <b>${escapeHtml(ans.o || '(không có)')}</b>${status}
      </li>`;
    }).join('');

    const ex2Rows = EX2_ITEMS.map((item) => {
      const ans = ex2Answers[item.id] || { choice: '', fix: '' };
      const mark = ans.choice === 'D' ? 'Đ' : ans.choice === 'S' ? 'S' : '___';
      const fixPart = ans.choice === 'S' ? ` → Sửa: <b>${escapeHtml(ans.fix || '(chưa sửa)')}</b>` : '';
      const status = checked
        ? evalEx2(item)
          ? ' <span style="color:#059669;">✓</span>'
          : ` <span style="color:#e11d48;">✗ (Đáp án: ${item.isCorrect ? 'Đ' : `S → ${escapeHtml(item.modelCorrection)}`})</span>`
        : '';
      return `<li style="margin-bottom:6px;">${escapeHtml(item.sentence)} ( <b>${mark}</b> )${fixPart}${status}</li>`;
    }).join('');

    const ex3Rows = EX3_ITEMS.map((item) => {
      const val = ex3Answers[item.id] || '______';
      const status = checked
        ? evalEx3(item)
          ? ' <span style="color:#059669;">✓</span>'
          : ` <span style="color:#e11d48;">✗ (Đáp án: ${escapeHtml(item.best)})</span>`
        : '';
      return `<li style="margin-bottom:6px;">${escapeHtml(item.before)} <u style="font-weight:bold;padding:0 4px;">${escapeHtml(val)}</u> ${escapeHtml(item.after)}${status}</li>`;
    }).join('');

    const ex4Rows = EX4_ITEMS.map((item) => {
      const ans = ex4Answers[item.id] || { indices: [], type: '' };
      const renderedSentence = item.tokens
        .map((tok, idx) =>
          ans.indices.includes(idx)
            ? `<u style="font-weight:bold;color:#be123c;">${escapeHtml(tok)}</u>`
            : escapeHtml(tok)
        )
        .join('');
      const typeLabel =
        ans.type === 'time' ? 'Trạng ngữ thời gian' : ans.type === 'place' ? 'Trạng ngữ nơi chốn' : '(chưa chọn loại)';
      const status = checked
        ? evalEx4(item)
          ? ' <span style="color:#059669;">✓</span>'
          : ` <span style="color:#e11d48;">✗ (Đáp án: ${escapeHtml(item.targetWord)} - ${item.type === 'time' ? 'Thời gian' : 'Nơi chốn'})</span>`
        : '';
      return `<li style="margin-bottom:6px;">${renderedSentence} → <b>${typeLabel}</b>${status}</li>`;
    }).join('');

    return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<title>Bài Tập Ngữ Pháp Tiếng Trung</title>
<style>
  body { font-family: "Times New Roman", "Microsoft YaHei", SimSun, Arial, sans-serif; color: #0f172a; line-height: 1.6; max-width: 780px; margin: 24px auto; padding: 0 20px; font-size: 14px; }
  h1 { font-size: 20px; margin: 0 0 4px 0; text-align: center; }
  h2 { font-size: 15px; margin: 18px 0 8px 0; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; }
  table { width: 100%; border-collapse: collapse; margin-top: 6px; }
  ol { padding-left: 20px; margin: 6px 0; }
  .meta { text-align: center; color: #475569; font-size: 12px; margin-bottom: 14px; }
  @media print { body { margin: 0; padding: 12mm; } }
</style>
</head>
<body>
  <h1>BÀI TẬP NGỮ PHÁP TIẾNG TRUNG</h1>
  <div class="meta">Ngày làm bài: ${todayStr}</div>
  ${scoreLine}

  <h2>Phần A. Khởi động – Nối từ với chức năng</h2>
  <p style="font-size:12px;color:#475569;margin:4px 0;">
    a. Trạng ngữ chỉ thời gian &nbsp;|&nbsp; b. Định ngữ trước danh từ &nbsp;|&nbsp; c. Chủ ngữ / tân ngữ &nbsp;|&nbsp; d. Trạng ngữ trước động từ &nbsp;|&nbsp; e. Vị ngữ sau chủ ngữ
  </p>
  <table>
    <thead>
      <tr style="background:#f1f5f9;">
        <th style="border:1px solid #cbd5e1;padding:6px 10px;text-align:left;">Cột A</th>
        <th style="border:1px solid #cbd5e1;padding:6px 10px;text-align:left;">Chức năng đã nối (Cột B)</th>
      </tr>
    </thead>
    <tbody>${partARows}</tbody>
  </table>

  <h2>Phần B — Bài 1. "Ai làm gì?" – Tách câu thành 3 khối</h2>
  <ol>${ex1Rows}</ol>

  <h2>Phần B — Bài 2. Câu đúng hay sai? (Đ / S và sửa)</h2>
  <ol>${ex2Rows}</ol>

  <h2>Phần B — Bài 3. Điền hình dung từ thích hợp vào chỗ trống</h2>
  <ol>${ex3Rows}</ol>

  <h2>Phần B — Bài 4. Trạng ngữ – Tìm từ chỉ thời gian / nơi chốn</h2>
  <ol>${ex4Rows}</ol>
</body>
</html>`;
  };

  const handleExportWord = () => {
    soundEngine.playSoftClick();
    setIsExportMenuOpen(false);
    const html = buildExportHtml();
    const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Bai-tap-Tieng-Trung-${new Date().toISOString().slice(0, 10)}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportPdfPrint = () => {
    soundEngine.playSoftClick();
    setIsExportMenuOpen(false);
    const html = buildExportHtml();
    const win = window.open('', '_blank', 'width=900,height=800');
    if (!win) return;
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
    }, 250);
  };

  const cardCls = isDark
    ? 'bg-[#12151E] border border-white/10 text-slate-100'
    : 'bg-white border border-slate-200/90 shadow-xs text-slate-800';

  const inputCls = isDark
    ? 'bg-[#181C28] border border-white/10 text-white placeholder-slate-500 focus:border-emerald-400'
    : 'bg-slate-50/70 border border-slate-200 text-slate-900 placeholder-slate-400 focus:border-rose-400 focus:bg-white';

  const showSection = (id: SectionFilter) => section === 'all' || section === id;

  return (
    <div className="space-y-4 pb-10 max-w-5xl mx-auto w-full">
      {/* Top Bar: Section Tabs + Pinyin Toggle + Grade/Reset */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div
          className={`inline-flex flex-wrap items-center p-0.5 rounded-xl border text-xs font-medium ${
            isDark ? 'bg-[#12151E] border-white/10 text-slate-400' : 'bg-slate-100/80 border-slate-200/80 text-slate-600'
          }`}
        >
          {(
            [
              { id: 'all', label: 'Tất cả (25)' },
              { id: 'partA', label: 'Phần A' },
              { id: 'ex1', label: 'Bài 1' },
              { id: 'ex2', label: 'Bài 2' },
              { id: 'ex3', label: 'Bài 3' },
              { id: 'ex4', label: 'Bài 4' },
            ] as Array<{ id: SectionFilter; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                soundEngine.playSoftClick();
                setSection(t.id);
              }}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                section === t.id
                  ? isDark
                    ? 'bg-white/15 text-white font-semibold'
                    : 'bg-white text-slate-900 font-semibold shadow-2xs'
                  : isDark
                  ? 'hover:text-white'
                  : 'hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setShowPinyin((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
              isDark
                ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {showPinyin ? <Eye className="w-3.5 h-3.5 text-rose-500" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>Pinyin</span>
          </button>

          <button
            type="button"
            onClick={handleResetAll}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
              isDark
                ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Làm lại</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                soundEngine.playSoftClick();
                setIsExportMenuOpen((v) => !v);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                isDark
                  ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
              title="Xuất bài làm ra file Word (.doc) hoặc in/lưu PDF"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" />
              <span>Xuất file</span>
            </button>

            {isExportMenuOpen && (
              <div
                className={`absolute right-0 top-full mt-1.5 w-48 rounded-2xl p-1.5 space-y-0.5 z-50 shadow-xl border ${
                  isDark
                    ? 'bg-[#181C28] border-white/15 text-slate-100'
                    : 'bg-white border-slate-200 text-slate-800'
                }`}
              >
                <button
                  type="button"
                  onClick={handleExportWord}
                  className={`w-full px-2.5 py-2 rounded-xl text-left text-xs font-medium flex items-center gap-2 cursor-pointer ${
                    isDark ? 'hover:bg-white/10' : 'hover:bg-slate-100'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 text-sky-600" />
                  <span>Tải file Word (.doc)</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportPdfPrint}
                  className={`w-full px-2.5 py-2 rounded-xl text-left text-xs font-medium flex items-center gap-2 cursor-pointer ${
                    isDark ? 'hover:bg-white/10' : 'hover:bg-slate-100'
                  }`}
                >
                  <Printer className="w-3.5 h-3.5 text-rose-500" />
                  <span>In / Lưu file PDF</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleCheckAll}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-semibold shadow-xs cursor-pointer active:scale-[0.98] transition-all"
          >
            <BookOpenCheck className="w-3.5 h-3.5" />
            <span>Chấm điểm</span>
          </button>
        </div>
      </div>

      {/* Score Banner when graded */}
      {checked && (
        <div
          className={`rounded-2xl p-4 border flex flex-wrap items-center justify-between gap-3 ${
            scoreStats.total >= 20
              ? isDark
                ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-200'
                : 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
              : isDark
              ? 'bg-amber-500/10 border-amber-400/30 text-amber-200'
              : 'bg-amber-50/80 border-amber-200 text-amber-900'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/80 text-rose-600 flex items-center justify-center shadow-2xs">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold">
                Kết quả: {scoreStats.total} / {scoreStats.max} câu đúng ({Math.round((scoreStats.total / scoreStats.max) * 100)}%)
              </p>
              <p className="text-xs opacity-80">
                Phần A: {scoreStats.partAScore}/5 · Bài 1: {scoreStats.ex1Score}/5 · Bài 2: {scoreStats.ex2Score}/5 · Bài 3: {scoreStats.ex3Score}/5 · Bài 4: {scoreStats.ex4Score}/5
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setChecked(false)}
            className="px-3 py-1.5 rounded-xl bg-white/80 hover:bg-white text-slate-700 text-xs font-semibold cursor-pointer"
          >
            Tiếp tục sửa bài
          </button>
        </div>
      )}

      {/* =================================================================== */}
      {/* PHẦN A: KHỞI ĐỘNG – NỐI TỪ VỚI CHỨC NĂNG                            */}
      {/* =================================================================== */}
      {showSection('partA') && (
        <section className={`rounded-2xl p-5 space-y-4 ${cardCls}`}>
          <div>
            <h2 className="text-sm font-bold flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-bold">Phần A</span>
              <span>Khởi động – Nối từ với chức năng</span>
            </h2>
            <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Chọn chức năng phù hợp ở cột B cho mỗi từ ở cột A (một từ có thể chọn nhiều chức năng).
            </p>
          </div>

          {/* Legend Cột B */}
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-3 rounded-xl text-xs ${
              isDark ? 'bg-white/[0.04] text-slate-300' : 'bg-slate-50 text-slate-600'
            }`}
          >
            {PART_A_FUNCTIONS.map((fn) => (
              <div key={fn.id} className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-md bg-rose-100 text-rose-700 font-bold text-[11px] flex items-center justify-center shrink-0">
                  {fn.id}
                </span>
                <span>{fn.text}</span>
              </div>
            ))}
          </div>

          {/* Items Cột A */}
          <div className="space-y-2.5">
            {PART_A_ITEMS.map((item) => {
              const selected = partAAnswers[item.id] || [];
              const ok = evalPartA(item);
              return (
                <div
                  key={item.id}
                  className={`p-3 rounded-xl border transition-colors ${
                    checked
                      ? ok
                        ? isDark
                          ? 'border-emerald-500/40 bg-emerald-500/5'
                          : 'border-emerald-200 bg-emerald-50/40'
                        : isDark
                        ? 'border-rose-500/40 bg-rose-500/5'
                        : 'border-rose-200 bg-rose-50/40'
                      : isDark
                      ? 'border-white/10 bg-white/[0.02]'
                      : 'border-slate-200/70 bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-semibold text-slate-400 w-4">{item.id}.</span>
                      <button
                        type="button"
                        onClick={() => speakChinese(item.word)}
                        className="p-1 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-500 cursor-pointer"
                        title="Nghe phát âm"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                      <div>
                        <span className="text-base font-bold">{item.word}</span>
                        {showPinyin && (
                          <span className="ml-2 text-xs text-slate-400 font-medium">{item.pinyin}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {PART_A_FUNCTIONS.map((fn) => {
                        const isPicked = selected.includes(fn.id);
                        return (
                          <button
                            key={fn.id}
                            type="button"
                            onClick={() => handleTogglePartA(item.id, fn.id)}
                            title={fn.text}
                            className={`w-8 h-8 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                              isPicked
                                ? 'bg-rose-600 text-white border-rose-600 shadow-2xs'
                                : isDark
                                ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-rose-300 hover:text-rose-600'
                            }`}
                          >
                            {fn.id}
                          </button>
                        );
                      })}
                      {checked &&
                        (ok ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 ml-1" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-500 ml-1" />
                        ))}
                    </div>
                  </div>

                  {checked && (
                    <p className={`text-xs mt-2 pt-2 border-t ${isDark ? 'border-white/10 text-slate-300' : 'border-slate-100 text-slate-600'}`}>
                      <strong className={ok ? 'text-emerald-600' : 'text-rose-600'}>
                        Đáp án gợi ý: {item.recommended.join(', ')}
                      </strong>{' '}
                      — {item.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* =================================================================== */}
      {/* BÀI 1: "AI LÀM GÌ?" – TÁCH CÂU THÀNH 3 KHỐI                         */}
      {/* =================================================================== */}
      {showSection('ex1') && (
        <section className={`rounded-2xl p-5 space-y-4 ${cardCls}`}>
          <div>
            <h2 className="text-sm font-bold flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-lg bg-sky-50 text-sky-700 text-xs font-bold">Bài 1</span>
              <span>&ldquo;Ai làm gì?&rdquo; – Tách câu thành 3 khối</span>
            </h2>
            <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Gõ trực tiếp hoặc bấm vào từng khối từ màu xám để điền nhanh vào [Chủ ngữ] / [Vị ngữ] / [Tân ngữ] (để trống Tân ngữ nếu không có).
            </p>
          </div>

          <div className="space-y-3">
            {EX1_ITEMS.map((item) => {
              const ans = ex1Answers[item.id] || { s: '', p: '', o: '' };
              const ok = evalEx1(item);
              return (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-xl border space-y-2.5 ${
                    checked
                      ? ok
                        ? isDark
                          ? 'border-emerald-500/40 bg-emerald-500/5'
                          : 'border-emerald-200 bg-emerald-50/40'
                        : isDark
                        ? 'border-rose-500/40 bg-rose-500/5'
                        : 'border-rose-200 bg-rose-50/40'
                      : isDark
                      ? 'border-white/10 bg-white/[0.02]'
                      : 'border-slate-200/70 bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-slate-400">{item.id}.</span>
                      <button
                        type="button"
                        onClick={() => speakChinese(item.sentence)}
                        className="p-1 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-500 cursor-pointer"
                        title="Nghe đọc câu"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-base font-bold">{item.sentence}</span>
                      {showPinyin && <span className="text-xs text-slate-400">{item.pinyin}</span>}
                    </div>

                    {/* Quick-click word tokens */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {item.tokens.map((tok, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleEx1TokenClick(item.id, tok)}
                          className={`px-2 py-0.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                            isDark
                              ? 'bg-white/5 border-white/10 hover:bg-white/15 text-slate-200'
                              : 'bg-slate-100 border-slate-200 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-slate-700'
                          }`}
                          title="Bấm để điền nhanh khối này"
                        >
                          {tok}
                        </button>
                      ))}
                      {checked &&
                        (ok ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 ml-1" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-500 ml-1" />
                        ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {(
                      [
                        { field: 's', label: 'Chủ ngữ' },
                        { field: 'p', label: 'Vị ngữ' },
                        { field: 'o', label: 'Tân ngữ (nếu có)' },
                      ] as Array<{ field: 's' | 'p' | 'o'; label: string }>
                    ).map(({ field, label }) => (
                      <div key={field}>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                          {label}
                        </label>
                        <input
                          type="text"
                          value={ans[field]}
                          onFocus={() => setActiveEx1Field({ id: item.id, field })}
                          onChange={(e) =>
                            setEx1Answers((prev) => ({
                              ...prev,
                              [item.id]: { ...(prev[item.id] || { s: '', p: '', o: '' }), [field]: e.target.value },
                            }))
                          }
                          placeholder={field === 'o' ? 'Để trống nếu không có' : `Nhập ${label.toLowerCase()}...`}
                          className={`w-full px-3 py-1.5 rounded-xl text-xs font-medium outline-none transition-colors ${inputCls}`}
                        />
                      </div>
                    ))}
                  </div>

                  {checked && (
                    <p className={`text-xs pt-2 border-t ${isDark ? 'border-white/10 text-slate-300' : 'border-slate-100 text-slate-600'}`}>
                      <strong className={ok ? 'text-emerald-600' : 'text-rose-600'}>
                        Đáp án: [{item.subject}] / [{item.predicate}] / [{item.object || 'Không có'}]
                      </strong>{' '}
                      — {item.meaning}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* =================================================================== */}
      {/* BÀI 2: CÂU ĐÚNG HAY SAI? (Đ / S VÀ SỬA)                             */}
      {/* =================================================================== */}
      {showSection('ex2') && (
        <section className={`rounded-2xl p-5 space-y-4 ${cardCls}`}>
          <div>
            <h2 className="text-sm font-bold flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-700 text-xs font-bold">Bài 2</span>
              <span>Câu đúng hay sai? (Đúng chọn Đ, sai chọn S và sửa)</span>
            </h2>
            <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Nếu chọn <strong>S (Sai)</strong>, hãy viết lại câu đúng vào ô sửa bên dưới.
            </p>
          </div>

          <div className="space-y-2.5">
            {EX2_ITEMS.map((item) => {
              const ans = ex2Answers[item.id] || { choice: '', fix: '' };
              const ok = evalEx2(item);
              return (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-xl border space-y-2.5 ${
                    checked
                      ? ok
                        ? isDark
                          ? 'border-emerald-500/40 bg-emerald-500/5'
                          : 'border-emerald-200 bg-emerald-50/40'
                        : isDark
                        ? 'border-rose-500/40 bg-rose-500/5'
                        : 'border-rose-200 bg-rose-50/40'
                      : isDark
                      ? 'border-white/10 bg-white/[0.02]'
                      : 'border-slate-200/70 bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-400">{item.id}.</span>
                      <button
                        type="button"
                        onClick={() => speakChinese(item.sentence)}
                        className="p-1 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-500 cursor-pointer"
                        title="Nghe đọc câu"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-base font-bold">{item.sentence}</span>
                      {showPinyin && <span className="text-xs text-slate-400">{item.pinyin}</span>}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playSoftClick();
                          setEx2Answers((prev) => ({ ...prev, [item.id]: { ...ans, choice: 'D' } }));
                        }}
                        className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer transition-all ${
                          ans.choice === 'D'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : isDark
                            ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-emerald-300'
                        }`}
                      >
                        Đ (Đúng)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playSoftClick();
                          setEx2Answers((prev) => ({ ...prev, [item.id]: { ...ans, choice: 'S' } }));
                        }}
                        className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer transition-all ${
                          ans.choice === 'S'
                            ? 'bg-rose-600 text-white border-rose-600'
                            : isDark
                            ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-rose-300'
                        }`}
                      >
                        S (Sai)
                      </button>
                      {checked &&
                        (ok ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 ml-1" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-500 ml-1" />
                        ))}
                    </div>
                  </div>

                  {ans.choice === 'S' && (
                    <div>
                      <input
                        type="text"
                        value={ans.fix}
                        onChange={(e) =>
                          setEx2Answers((prev) => ({
                            ...prev,
                            [item.id]: { choice: 'S', fix: e.target.value },
                          }))
                        }
                        placeholder="Viết lại câu đúng bằng tiếng Trung..."
                        className={`w-full px-3 py-1.5 rounded-xl text-xs font-medium outline-none transition-colors ${inputCls}`}
                      />
                    </div>
                  )}

                  {checked && (
                    <p className={`text-xs pt-2 border-t ${isDark ? 'border-white/10 text-slate-300' : 'border-slate-100 text-slate-600'}`}>
                      <strong className={ok ? 'text-emerald-600' : 'text-rose-600'}>
                        Đáp án: {item.isCorrect ? 'Đ' : `S → ${item.modelCorrection}`}
                      </strong>{' '}
                      — {item.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* =================================================================== */}
      {/* BÀI 3: ĐIỀN HÌNH DUNG TỪ THÍCH HỢP VÀO CHỖ TRỐNG                    */}
      {/* =================================================================== */}
      {showSection('ex3') && (
        <section className={`rounded-2xl p-5 space-y-4 ${cardCls}`}>
          <div>
            <h2 className="text-sm font-bold flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold">Bài 3</span>
              <span>Điền hình dung từ thích hợp vào chỗ trống</span>
            </h2>
            <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Chọn câu cần điền rồi bấm vào từ gợi ý bên dưới (hoặc gõ trực tiếp).
            </p>
          </div>

          {/* Word Bank */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold text-slate-400">Ngân hàng từ:</span>
            {EX3_WORD_BANK.map((w) => (
              <button
                key={w.word}
                type="button"
                onClick={() => {
                  soundEngine.playSoftClick();
                  setEx3Answers((prev) => ({ ...prev, [activeEx3Id]: w.word }));
                  if (activeEx3Id < 5) setActiveEx3Id(activeEx3Id + 1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                  isDark
                    ? 'bg-white/5 border-white/10 text-slate-100 hover:bg-white/15'
                    : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-rose-50 hover:border-rose-300 hover:text-rose-700'
                }`}
              >
                <span className="text-sm">{w.word}</span>
                {showPinyin && <span className="text-[11px] font-normal text-slate-400">{w.pinyin}</span>}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            {EX3_ITEMS.map((item) => {
              const val = ex3Answers[item.id] || '';
              const ok = evalEx3(item);
              const isActive = activeEx3Id === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => setActiveEx3Id(item.id)}
                  className={`p-3.5 rounded-xl border transition-colors cursor-pointer ${
                    checked
                      ? ok
                        ? isDark
                          ? 'border-emerald-500/40 bg-emerald-500/5'
                          : 'border-emerald-200 bg-emerald-50/40'
                        : isDark
                        ? 'border-rose-500/40 bg-rose-500/5'
                        : 'border-rose-200 bg-rose-50/40'
                      : isActive
                      ? isDark
                        ? 'border-rose-400/50 bg-white/[0.04]'
                        : 'border-rose-300 bg-rose-50/30'
                      : isDark
                      ? 'border-white/10 bg-white/[0.02]'
                      : 'border-slate-200/70 bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap text-base font-bold">
                      <span className="text-xs font-semibold text-slate-400">{item.id}.</span>
                      <span>{item.before}</span>
                      <input
                        type="text"
                        value={val}
                        onFocus={() => setActiveEx3Id(item.id)}
                        onChange={(e) => setEx3Answers((prev) => ({ ...prev, [item.id]: e.target.value }))}
                        placeholder="____"
                        className={`w-24 px-2.5 py-1 rounded-lg text-center text-sm font-bold outline-none ${inputCls}`}
                      />
                      <span>{item.after}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          speakChinese(`${item.before}${val || item.best}${item.after}`);
                        }}
                        className="p-1 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-500 cursor-pointer"
                        title="Nghe đọc câu"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      {showPinyin && <span className="text-xs text-slate-400">{item.pinyin}</span>}
                      {checked &&
                        (ok ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-500" />
                        ))}
                    </div>
                  </div>

                  {checked && (
                    <p className={`text-xs mt-2 pt-2 border-t ${isDark ? 'border-white/10 text-slate-300' : 'border-slate-100 text-slate-600'}`}>
                      <strong className={ok ? 'text-emerald-600' : 'text-rose-600'}>
                        Đáp án: {item.best}
                      </strong>{' '}
                      — {item.explanation} ({item.meaning})
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* =================================================================== */}
      {/* BÀI 4: TRẠNG NGỮ – TÌM TỪ CHỈ THỜI GIAN / NƠI CHỐN                  */}
      {/* =================================================================== */}
      {showSection('ex4') && (
        <section className={`rounded-2xl p-5 space-y-4 ${cardCls}`}>
          <div>
            <h2 className="text-sm font-bold flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-lg bg-purple-50 text-purple-700 text-xs font-bold">Bài 4</span>
              <span>Trạng ngữ – Tìm từ chỉ thời gian / nơi chốn</span>
            </h2>
            <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Bấm trực tiếp vào từ trong câu để <strong>gạch dưới trạng ngữ</strong>, sau đó chọn loại <strong>Thời gian</strong> hay <strong>Nơi chốn</strong>.
            </p>
          </div>

          <div className="space-y-2.5">
            {EX4_ITEMS.map((item) => {
              const ans = ex4Answers[item.id] || { indices: [], type: '' };
              const ok = evalEx4(item);
              return (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-xl border space-y-2 ${
                    checked
                      ? ok
                        ? isDark
                          ? 'border-emerald-500/40 bg-emerald-500/5'
                          : 'border-emerald-200 bg-emerald-50/40'
                        : isDark
                        ? 'border-rose-500/40 bg-rose-500/5'
                        : 'border-rose-200 bg-rose-50/40'
                      : isDark
                      ? 'border-white/10 bg-white/[0.02]'
                      : 'border-slate-200/70 bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-semibold text-slate-400 mr-1">{item.id}.</span>
                      <button
                        type="button"
                        onClick={() => speakChinese(item.tokens.join(''))}
                        className="p-1 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-500 cursor-pointer"
                        title="Nghe đọc câu"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>

                      {item.tokens.map((tok, idx) => {
                        const isPunct = tok === '。';
                        if (isPunct) {
                          return (
                            <span key={idx} className="text-base font-bold">
                              {tok}
                            </span>
                          );
                        }
                        const isUnderlined = ans.indices.includes(idx);
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleToggleEx4Token(item.id, idx)}
                            className={`px-2 py-0.5 rounded-lg text-base font-bold transition-all cursor-pointer ${
                              isUnderlined
                                ? 'bg-amber-100 text-rose-700 underline decoration-2 decoration-rose-500 underline-offset-4'
                                : isDark
                                ? 'hover:bg-white/10 text-slate-100'
                                : 'hover:bg-slate-100 text-slate-800'
                            }`}
                            title="Bấm để gạch dưới trạng ngữ"
                          >
                            {tok}
                          </button>
                        );
                      })}

                      {showPinyin && <span className="ml-1.5 text-xs text-slate-400">{item.pinyin}</span>}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playSoftClick();
                          setEx4Answers((prev) => ({ ...prev, [item.id]: { ...ans, type: 'time' } }));
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer transition-all ${
                          ans.type === 'time'
                            ? 'bg-sky-600 text-white border-sky-600'
                            : isDark
                            ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-sky-300'
                        }`}
                      >
                        Thời gian
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playSoftClick();
                          setEx4Answers((prev) => ({ ...prev, [item.id]: { ...ans, type: 'place' } }));
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer transition-all ${
                          ans.type === 'place'
                            ? 'bg-purple-600 text-white border-purple-600'
                            : isDark
                            ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-purple-300'
                        }`}
                      >
                        Nơi chốn
                      </button>
                      {checked &&
                        (ok ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 ml-1" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-500 ml-1" />
                        ))}
                    </div>
                  </div>

                  {checked && (
                    <p className={`text-xs pt-2 border-t ${isDark ? 'border-white/10 text-slate-300' : 'border-slate-100 text-slate-600'}`}>
                      <strong className={ok ? 'text-emerald-600' : 'text-rose-600'}>
                        Đáp án: &ldquo;{item.targetWord}&rdquo; ({item.type === 'time' ? 'Trạng ngữ thời gian' : 'Trạng ngữ nơi chốn'})
                      </strong>{' '}
                      — {item.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Bottom Submit Action */}
      <div className="flex items-center justify-end gap-2.5 pt-2">
        <button
          type="button"
          onClick={handleResetAll}
          className={`px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
            isDark
              ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          Xóa làm lại
        </button>
        <button
          type="button"
          onClick={handleCheckAll}
          className="px-5 py-2 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-semibold shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Chấm toàn bộ bài tập</span>
        </button>
      </div>
    </div>
  );
};

