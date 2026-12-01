'use client';

import React, { useState, useRef, useMemo } from 'react';
import * as XLSX from 'xlsx';
import {
  Upload,
  Sparkles,
  Download,
  Trash2,
  CheckCircle2,
  Loader2,
  Plus,
  BookOpen,
  RefreshCw,
  AlertTriangle,
  FileSpreadsheet,
  Globe,
} from 'lucide-react';
import { notify } from '@/lib/notificationService';
import {
  aiExtractVocab,
  ExtractedVocabDraft,
  parseExcelWorkbookToVocabDrafts,
  parseStructuredVocabLines,
} from '@/lib/vocabApi';
import {
  AdminUserRow,
  AdminUnifiedVocabSummary,
  MaterialLevel,
  uploadAdminVocab,
  assignGuestVocab,
  clearAdminVocabScope,
} from '@/lib/adminApi';

interface AdminVocabTabProps {
  summary: AdminUnifiedVocabSummary;
  users: AdminUserRow[];
  currentAdminId: string;
  onRefresh: () => Promise<void>;
}

const CARD_CLS = 'bg-white border-2 border-[#0F172A] shadow-[4px_4px_0px_#0F172A] rounded-2xl';

const EXCEL_TEMPLATE = [
  ['word', 'meaning', 'phonetic', 'partOfSpeech', 'example', 'exampleTranslation', 'topic'],
  ['ubiquitous', 'Phổ biến khắp mọi nơi', '/juːˈbɪk.wɪ.təs/', 'adj', 'Smartphones have become ubiquitous in modern life.', 'Điện thoại thông minh đã trở nên phổ biến khắp nơi.', 'IELTS & Học thuật'],
  ['mitigate', 'Giảm thiểu, làm dịu bớt', '/ˈmɪt.ɪ.ɡeɪt/', 'verb', 'Governments must mitigate the impact of climate change.', 'Chính phủ phải giảm thiểu tác động của biến đổi khí hậu.', 'Environment'],
];

export const AdminVocabTab: React.FC<AdminVocabTabProps> = ({
  summary,
  users,
  currentAdminId,
  onRefresh,
}) => {
  const [inputMode, setInputMode] = useState<'file' | 'text' | 'manual'>('file');
  const [defaultTopic, setDefaultTopic] = useState('Tự động');
  const [level, setLevel] = useState<MaterialLevel>('all');
  const [scope, setScope] = useState<'shared' | 'user'>('shared');
  const [targetUserId, setTargetUserId] = useState(currentAdminId);

  const [rawText, setRawText] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [drafts, setDrafts] = useState<ExtractedVocabDraft[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Manual quick add
  const [mWord, setMWord] = useState('');
  const [mMeaning, setMMeaning] = useState('');
  const [mPhonetic, setMPhonetic] = useState('');
  const [mPos, setMPos] = useState('noun');
  const [mExample, setMExample] = useState('');

  const [isSyncingGuest, setIsSyncingGuest] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const previewTopicBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of drafts) {
      if (d.selected === false) continue;
      const key = d.topic || 'Chung';
      map.set(key, (map.get(key) || 0) + 1);
    }
    return Array.from(map.entries()).map(([topic, count]) => ({ topic, count }));
  }, [drafts]);

  const handleDownloadTemplate = () => {
    const ws = XLSX.utils.aoa_to_sheet(EXCEL_TEMPLATE);
    ws['!cols'] = [{ wch: 16 }, { wch: 28 }, { wch: 18 }, { wch: 12 }, { wch: 44 }, { wch: 44 }, { wch: 20 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'IELTS_Vocab');
    XLSX.writeFile(wb, 'admin-vocab-template.xlsx');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const lower = file.name.toLowerCase();

      if (lower.endsWith('.json')) {
        const parsed = JSON.parse(await file.text());
        const arr = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.words) ? parsed.words : [];
        const items: ExtractedVocabDraft[] = arr
          .map((x: any) => ({
            word: String(x.word || x.term || '').trim(),
            meaning: String(x.meaning || x.definition || '').trim(),
            phonetic: String(x.phonetic || x.ipa || '').trim(),
            partOfSpeech: String(x.partOfSpeech || x.pos || '').trim(),
            example: String(x.example || '').trim(),
            exampleTranslation: String(x.exampleTranslation || '').trim(),
            topic: String(x.topic || (defaultTopic !== 'Tự động' ? defaultTopic : 'Chung')).trim(),
            selected: true,
          }))
          .filter((x: ExtractedVocabDraft) => x.word && x.meaning);

        if (items.length === 0) {
          notify.warning('File JSON không chứa cặp từ word/meaning hợp lệ.');
          return;
        }
        setDrafts(items);
        notify.success(`Đã đọc ${items.length} từ vựng từ file JSON!`);
        return;
      }

      if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
        const buffer = await file.arrayBuffer();
        const { drafts: excelDrafts, rawFallbackWords } = parseExcelWorkbookToVocabDrafts(
          XLSX,
          buffer,
          defaultTopic || 'Tự động'
        );
        if (excelDrafts.length > 0) {
          setDrafts(excelDrafts);
          notify.success(`Đã đọc thành công ${excelDrafts.length} từ từ file Excel!`);
          return;
        }
        if (rawFallbackWords.length > 0) {
          setRawText(rawFallbackWords.join('\n'));
          setInputMode('text');
          notify.warning('File chỉ có cột từ tiếng Anh — đã chuyển sang chế độ Bóc Tách AI.');
          return;
        }
        notify.warning('Không tìm thấy dữ liệu từ vựng trong file Excel.');
        return;
      }

      const txt = await file.text();
      const structured = parseStructuredVocabLines(txt, defaultTopic || 'Tự động');
      if (structured && structured.length > 0) {
        setDrafts(structured);
        notify.success(`Đã đọc ${structured.length} từ từ file!`);
      } else {
        setRawText(txt);
        setInputMode('text');
        notify.warning('Văn bản chưa chia cột — bấm "Tách Từ Tự Động" để AI tạo nghĩa & IPA.');
      }
    } catch {
      notify.error('Không đọc được nội dung file tải lên.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleParseOrAiText = async () => {
    const clean = rawText.trim();
    if (!clean) return;
    const structured = parseStructuredVocabLines(clean, defaultTopic || 'Tự động');
    if (structured && structured.length > 0) {
      setDrafts((prev) => [...structured, ...prev]);
      setRawText('');
      notify.success(`Đã tách ${structured.length} cặp từ vào danh sách xem trước.`);
      return;
    }

    setIsExtracting(true);
    try {
      const aiWords = await aiExtractVocab({ text: clean, topic: defaultTopic || 'Tự động' });
      if (aiWords.length === 0) {
        notify.warning('AI chưa tìm thấy từ vựng phù hợp.');
      } else {
        setDrafts((prev) => [...aiWords, ...prev]);
        setRawText('');
        notify.success(`AI đã bóc tách ${aiWords.length} từ vựng kèm IPA & ví dụ!`);
      }
    } catch (err: any) {
      notify.error(err.message || 'Lỗi trích xuất bằng AI.');
    } finally {
      setIsExtracting(false);
    }
  };

  const handleAddManualWord = () => {
    if (!mWord.trim() || !mMeaning.trim()) {
      notify.warning('Nhập từ tiếng Anh và nghĩa tiếng Việt.');
      return;
    }
    setDrafts((prev) => [
      {
        word: mWord.trim(),
        meaning: mMeaning.trim(),
        phonetic: mPhonetic.trim(),
        partOfSpeech: mPos.trim(),
        example: mExample.trim(),
        exampleTranslation: '',
        topic: defaultTopic && defaultTopic !== 'Tự động' ? defaultTopic : 'IELTS & Học thuật',
        selected: true,
      },
      ...prev,
    ]);
    setMWord('');
    setMMeaning('');
    setMPhonetic('');
    setMExample('');
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const activeWords = drafts.filter((d) => d.selected !== false && d.word.trim() && d.meaning.trim());
    if (activeWords.length === 0) {
      notify.warning('Danh sách từ vựng xem trước đang trống.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await uploadAdminVocab({
        topic: defaultTopic.trim() || 'Tự động',
        level,
        words: activeWords,
        scope,
        targetUserId: scope === 'user' ? targetUserId : undefined,
      });

      const targetLabel =
        scope === 'shared'
          ? 'Kho Từ Vựng Chung (tất cả học viên đều thấy & học được ngay)'
          : 'tài khoản học viên đã chọn';

      await notify.success(
        `Đã nạp ${res.insertedCount} từ mới (${res.topicsCreated.length} chủ đề) vào ${targetLabel}!` +
          (res.skippedCount > 0 ? ` (Bỏ qua ${res.skippedCount} từ đã có)` : '')
      );
      setDrafts([]);
      await onRefresh();
    } catch (err: any) {
      await notify.error(err.message || 'Lỗi tải từ vựng lên hệ thống.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedCount = drafts.filter((d) => d.selected !== false).length;

  return (
    <div className="space-y-4">
      {/* Guest Data Banner */}
      {summary.guestWords > 0 && (
        <div className="p-4 rounded-2xl bg-[#FEF9C3] border-2 border-[#0F172A] shadow-[3px_3px_0px_#0F172A] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-black text-[#0F172A]">
                Có {summary.guestWords.toLocaleString()} từ vựng đang ở trạng thái Guest (chưa gắn tài khoản)
              </p>
              <p className="text-[11px] text-slate-700">
                Bạn có thể chuyển toàn bộ sang Kho Chung cho mọi học viên hoặc xóa đi.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isSyncingGuest}
              onClick={async () => {
                setIsSyncingGuest(true);
                try {
                  const res = await assignGuestVocab({ mode: 'shared' });
                  await notify.success(res.message);
                  await onRefresh();
                } catch (err: any) {
                  await notify.error(err.message);
                } finally {
                  setIsSyncingGuest(false);
                }
              }}
              className="px-3 py-1.5 rounded-xl bg-[#10B981] text-white border border-[#0F172A] text-xs font-black cursor-pointer inline-flex items-center gap-1 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingGuest ? 'animate-spin' : ''}`} />
              <span>Chuyển sang Kho Chung</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                const res = await clearAdminVocabScope({ scope: 'guest' });
                await notify.success(res.message);
                await onRefresh();
              }}
              className="px-3 py-1.5 rounded-xl bg-white text-[#E11D48] border border-[#0F172A] text-xs font-black cursor-pointer"
            >
              Xóa Guest
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT: Upload directly to Unified `vocabs` */}
        <form onSubmit={handleUploadSubmit} className={`lg:col-span-6 p-5 space-y-3.5 ${CARD_CLS}`}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-black flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-[#E11D48]" />
              <span>Upload Từ Vựng Lên Hệ Thống</span>
            </h3>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="px-2.5 py-1 rounded-lg bg-[#DCFCE7] border border-[#0F172A] text-[11px] font-black text-emerald-800 inline-flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3 h-3" />
              <span>Excel mẫu</span>
            </button>
          </div>

          {/* 3 Input Modes */}
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#FFFDF7] border border-[#0F172A]/20 text-xs font-black">
            {[
              { id: 'file', label: 'Excel / CSV / JSON' },
              { id: 'text', label: 'Dán Chữ / AI' },
              { id: 'manual', label: 'Thêm Từng Từ' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setInputMode(m.id as any)}
                className={`py-1.5 rounded-lg cursor-pointer transition-colors ${
                  inputMode === m.id ? 'bg-[#E11D48] text-white' : 'text-slate-700 hover:bg-[#FFF1F2]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-black mb-1">Phân loại chủ đề</label>
              <input
                type="text"
                value={defaultTopic}
                onChange={(e) => setDefaultTopic(e.target.value)}
                placeholder="Để 'Tự động' để tự chia theo file"
                className="w-full px-3 py-2 rounded-xl border border-[#0F172A]/25 text-xs font-semibold bg-[#FFFDF7]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-black mb-1">Trình độ mục tiêu</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as MaterialLevel)}
                className="w-full px-2.5 py-2 rounded-xl border border-[#0F172A]/25 text-xs font-bold bg-[#FFFDF7]"
              >
                <option value="all">Mọi trình độ</option>
                <option value="foundation">Nền tảng / Mất gốc</option>
                <option value="band_5_6">Band 5.0 – 6.0</option>
                <option value="band_65_plus">Band 6.5 – 8.0+</option>
              </select>
            </div>
          </div>

          {/* Scope selector */}
          <div className="p-2.5 rounded-xl bg-[#DCFCE7]/50 border border-[#0F172A]/20 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-black text-emerald-950">Phạm vi hiển thị:</span>
              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                  <input
                    type="radio"
                    name="vocabScope"
                    checked={scope === 'shared'}
                    onChange={() => setScope('shared')}
                    className="accent-[#E11D48]"
                  />
                  <span>Kho Chung (Tất cả học viên thấy ngay)</span>
                </label>
                <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                  <input
                    type="radio"
                    name="vocabScope"
                    checked={scope === 'user'}
                    onChange={() => setScope('user')}
                    className="accent-[#E11D48]"
                  />
                  <span>Riêng 1 học viên</span>
                </label>
              </div>
            </div>

            {scope === 'user' && (
              <select
                value={targetUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#0F172A]/25 text-xs font-bold"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.email})
                  </option>
                ))}
              </select>
            )}
          </div>

          {inputMode === 'file' && (
            <label className="block p-5 rounded-2xl border-2 border-dashed border-[#0F172A]/35 bg-[#FFFDF7] hover:bg-[#FEF9C3]/40 text-center cursor-pointer space-y-1.5">
              <input
                ref={fileRef}
                type="file"
                accept=".xlsx,.xls,.csv,.tsv,.txt,.json"
                onChange={handleFileChange}
                className="hidden"
              />
              <Upload className="w-6 h-6 text-[#E11D48] mx-auto" />
              <p className="text-xs font-black">Bấm chọn file .xlsx, .xls, .csv, .txt hoặc .json</p>
              <p className="text-[11px] text-slate-500">
                Đọc <strong>tất cả các Sheet</strong> và tự chia theo từng chủ đề giống hệt kho học viên!
              </p>
            </label>
          )}

          {inputMode === 'text' && (
            <div className="space-y-2">
              <textarea
                rows={4}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder={`Dán dạng "từ - nghĩa" (mỗi dòng 1 từ) hoặc dán đoạn văn tiếng Anh để AI bóc tách:\nresilient - kiên cường\nmitigate - giảm thiểu`}
                className="w-full p-3 rounded-xl border border-[#0F172A]/25 text-xs bg-[#FFFDF7]"
              />
              <button
                type="button"
                disabled={isExtracting || !rawText.trim()}
                onClick={handleParseOrAiText}
                className="w-full py-2 rounded-xl bg-[#FEF9C3] hover:bg-[#FDE047] border-2 border-[#0F172A] text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isExtracting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-[#E11D48]" />}
                <span>{isExtracting ? 'AI đang bóc tách...' : 'Tách / Phân Tích Từ Vựng Vào Bảng Xem Trước'}</span>
              </button>
            </div>
          )}

          {inputMode === 'manual' && (
            <div className="p-3 rounded-xl bg-[#FFFDF7] border border-[#0F172A]/20 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={mWord}
                  onChange={(e) => setMWord(e.target.value)}
                  placeholder="Từ tiếng Anh *"
                  className="px-2.5 py-1.5 rounded-lg border border-[#0F172A]/25 text-xs font-bold bg-white"
                />
                <input
                  type="text"
                  value={mMeaning}
                  onChange={(e) => setMMeaning(e.target.value)}
                  placeholder="Nghĩa tiếng Việt *"
                  className="px-2.5 py-1.5 rounded-lg border border-[#0F172A]/25 text-xs font-bold bg-white"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={mPhonetic}
                  onChange={(e) => setMPhonetic(e.target.value)}
                  placeholder="/IPA/"
                  className="px-2.5 py-1.5 rounded-lg border border-[#0F172A]/25 text-xs bg-white"
                />
                <input
                  type="text"
                  value={mPos}
                  onChange={(e) => setMPos(e.target.value)}
                  placeholder="noun / verb / adj"
                  className="px-2.5 py-1.5 rounded-lg border border-[#0F172A]/25 text-xs bg-white"
                />
                <button
                  type="button"
                  onClick={handleAddManualWord}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-black inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Thêm dòng
                </button>
              </div>
              <input
                type="text"
                value={mExample}
                onChange={(e) => setMExample(e.target.value)}
                placeholder="Câu ví dụ tiếng Anh (tùy chọn)"
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#0F172A]/25 text-xs bg-white"
              />
            </div>
          )}

          {/* Preview Box */}
          {drafts.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-[#0F172A]/15">
              <div className="flex items-center justify-between text-xs">
                <span className="font-black text-emerald-700">
                  Xem trước: {selectedCount}/{drafts.length} từ ({previewTopicBreakdown.length} chủ đề)
                </span>
                <button
                  type="button"
                  onClick={() => setDrafts([])}
                  className="text-[11px] font-black text-[#E11D48] hover:underline cursor-pointer"
                >
                  Xóa hết
                </button>
              </div>

              {previewTopicBreakdown.length > 1 && (
                <div className="p-2.5 rounded-xl bg-[#FEF9C3]/60 border border-[#0F172A]/20 space-y-1.5">
                  <p className="text-[11px] font-black text-[#0F172A]">
                    Tự động chia {previewTopicBreakdown.length} chủ đề trong kho học viên:
                  </p>
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                    {previewTopicBreakdown.map((t) => (
                      <span
                        key={t.topic}
                        className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-[#0F172A]/20"
                      >
                        {t.topic} ({t.count})
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                {drafts.slice(0, 120).map((d, idx) => (
                  <div
                    key={`${d.word}-${idx}`}
                    className="p-2 rounded-xl bg-[#FFFDF7] border border-[#0F172A]/15 flex items-center justify-between gap-2 text-xs"
                  >
                    <label className="flex items-center gap-2 min-w-0 cursor-pointer flex-1">
                      <input
                        type="checkbox"
                        checked={d.selected !== false}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setDrafts((prev) => prev.map((x, i) => (i === idx ? { ...x, selected: checked } : x)));
                        }}
                        className="accent-[#E11D48]"
                      />
                      <span className="font-black truncate">{d.word}</span>
                      <span className="text-emerald-700 font-semibold truncate">— {d.meaning}</span>
                    </label>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#E0F2FE] text-[#0369A1] shrink-0">
                      {d.topic}
                    </span>
                  </div>
                ))}
                {drafts.length > 120 && (
                  <p className="text-[11px] text-center text-slate-500 font-semibold py-1">
                    ...và {drafts.length - 120} từ khác sẽ được lưu đầy đủ.
                  </p>
                )}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || selectedCount === 0}
            className="w-full py-2.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white border-2 border-[#0F172A] shadow-[3px_3px_0px_#0F172A] text-xs font-black cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
          >
            {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
            <span>
              {isSubmitting
                ? 'Đang lưu...'
                : scope === 'shared'
                ? `Đăng ${selectedCount} Từ Vào Kho Chung Hệ Thống`
                : `Nạp ${selectedCount} Từ Cho Học Viên`}
            </span>
          </button>
        </form>

        {/* RIGHT: Single Unified Vocab Warehouse */}
        <div className="lg:col-span-6 space-y-4">
          {/* Shared Topics Card */}
          <div className={`${CARD_CLS} p-5 space-y-3`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-black flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#10B981]" />
                <span>Kho Từ Chung Đang Phát Hành ({summary.sharedTopics.length} chủ đề)</span>
              </h3>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-black text-emerald-700">
                  {summary.sharedWords.toLocaleString()} từ
                </span>
                {summary.sharedWords > 0 && (
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await notify.confirm(
                        `Xóa toàn bộ ${summary.sharedWords.toLocaleString()} từ vựng chung do Admin đăng?`,
                        { title: 'Xóa Kho Từ Chung', confirmText: 'Xóa hết', cancelText: 'Hủy' }
                      );
                      if (!ok) return;
                      const res = await clearAdminVocabScope({ scope: 'shared_all' });
                      await notify.success(res.message);
                      await onRefresh();
                    }}
                    className="px-2 py-1 rounded-lg bg-[#FFE4E6] text-[#E11D48] border border-[#0F172A]/20 text-[10.5px] font-black cursor-pointer"
                  >
                    Xóa kho chung
                  </button>
                )}
              </div>
            </div>

            {summary.sharedTopics.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                Chưa có chủ đề chung nào. Upload Excel/CSV bên trái — tất cả học viên sẽ tự thấy & học được ngay ở tab Từ Vựng!
              </p>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {summary.sharedTopics.map((t) => (
                  <div
                    key={t.topic}
                    className="p-3 rounded-xl bg-[#FFFDF7] border border-[#0F172A]/15 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-black">{t.topic}</span>
                        <span className="text-[10px] font-mono font-black px-1.5 py-0.5 rounded bg-[#DCFCE7] border border-[#0F172A]/20 text-emerald-900">
                          {t.count} từ
                        </span>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#E0F2FE] text-[#0369A1]">
                          Dùng chung
                        </span>
                      </div>
                      {t.sampleWords.length > 0 && (
                        <p className="text-[11px] text-slate-500 truncate">
                          Mẫu: {t.sampleWords.join(', ')}...
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await notify.confirm(
                          `Xóa chủ đề chung "${t.topic}" (${t.count} từ)?`,
                          { title: 'Xóa chủ đề', confirmText: 'Xóa', cancelText: 'Hủy' }
                        );
                        if (!ok) return;
                        const res = await clearAdminVocabScope({ scope: 'shared_topic', topic: t.topic });
                        await notify.success(res.message);
                        await onRefresh();
                      }}
                      className="p-1.5 rounded-lg text-[#E11D48] hover:bg-[#FFE4E6] cursor-pointer shrink-0"
                      title="Xóa chủ đề này"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Unified Collection Ownership & All Topics */}
          <div className={`${CARD_CLS} p-5 space-y-3`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-black flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#E11D48]" />
                <span>Tổng Hợp Collection `vocabs`</span>
              </h3>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-black text-[#E11D48]">
                  {summary.totalWords.toLocaleString()} từ
                </span>
                {summary.totalWords > 0 && (
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await notify.confirm(
                        `Xóa sạch toàn bộ ${summary.totalWords.toLocaleString()} từ vựng (Kho Chung + Cá nhân + Guest) trong MongoDB?`,
                        { title: 'Dọn sạch collection vocabs', confirmText: 'Xóa sạch', cancelText: 'Hủy' }
                      );
                      if (!ok) return;
                      const res = await clearAdminVocabScope({ scope: 'all' });
                      await notify.success(res.message);
                      await onRefresh();
                    }}
                    className="px-2 py-1 rounded-lg bg-[#FFE4E6] hover:bg-[#FECDD3] text-[#E11D48] border border-[#0F172A]/20 text-[10.5px] font-black cursor-pointer"
                  >
                    Dọn sạch tất cả
                  </button>
                )}
              </div>
            </div>

            {summary.owners.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {summary.owners.map((o) => (
                  <div
                    key={o.key}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FFFDF7] border border-[#0F172A]/15 text-[11px]"
                  >
                    <span className="font-bold">{o.name}</span>
                    <span className="font-mono font-black text-[#E11D48]">{o.count}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await notify.confirm(`Xóa ${o.count} từ của "${o.name}"?`, {
                          title: 'Xóa nguồn từ',
                          confirmText: 'Xóa',
                          cancelText: 'Hủy',
                        });
                        if (!ok) return;
                        const res = await clearAdminVocabScope(
                          o.isShared
                            ? { scope: 'shared_all' }
                            : o.userId
                            ? { scope: 'user', userId: o.userId }
                            : { scope: 'guest' }
                        );
                        await notify.success(res.message);
                        await onRefresh();
                      }}
                      className="text-slate-400 hover:text-[#E11D48] cursor-pointer"
                      title="Xóa nguồn này"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
              {summary.topics.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-4">Kho `vocabs` đang trống (0 từ).</p>
              ) : (
                summary.topics.map((t) => {
                  const pct = t.count > 0 ? Math.round((t.mastered / t.count) * 100) : 0;
                  return (
                    <div key={t.topic} className="space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold truncate pr-2">
                          {t.topic}{' '}
                          {t.sharedCount > 0 && (
                            <span className="text-[10px] font-black text-emerald-700">(Chung)</span>
                          )}
                        </span>
                        <span className="font-mono font-black shrink-0">
                          {t.count} từ <span className="text-emerald-700 text-[10px]">({pct}% thuộc)</span>
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-[#10B981] rounded-full"
                          style={{
                            width: `${Math.max(4, Math.min(100, Math.round((t.count / Math.max(1, summary.topics[0]?.count || 1)) * 100)))}%`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
