'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  FileText,
  Headphones,
  Image as ImageIcon,
  Link2,
  Search,
  Download,
  CalendarPlus,
  Loader2,
  FolderOpen,
  ExternalLink,
} from 'lucide-react';
import {
  fetchPublishedMaterials,
  trackMaterialDownload,
  resolveMaterialUrl,
  StudyMaterialItem,
  MaterialSkill,
  MaterialLevel,
} from '../lib/adminApi';
import { soundEngine } from '../lib/audio';
import { AppTheme } from '../lib/settingsStorage';

interface MaterialsLibraryViewProps {
  theme?: AppTheme;
  onScheduleMaterial: (material: StudyMaterialItem) => void;
}

const SKILL_LABELS: Record<MaterialSkill | 'all', string> = {
  all: 'Tất cả kỹ năng',
  writing: 'IELTS Writing',
  vocab: 'Từ Vựng',
  grammar: 'Ngữ Pháp 12 Thì',
  listening: 'Listening',
  reading: 'Reading',
  general: 'Tài liệu chung',
};

const LEVEL_LABELS: Record<MaterialLevel, string> = {
  all: 'Mọi trình độ',
  foundation: 'Nền tảng / Mất gốc',
  band_5_6: 'Band 5.0 – 6.0',
  band_65_plus: 'Band 6.5 – 8.0+',
};

function formatFileSize(bytes: number): string {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const MaterialsLibraryView: React.FC<MaterialsLibraryViewProps> = ({
  theme = 'slate',
  onScheduleMaterial,
}) => {
  const isDark = theme === 'midnight';
  const [items, setItems] = useState<StudyMaterialItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [skillFilter, setSkillFilter] = useState<string>('all');
  const [levelFilter, setLevelFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    fetchPublishedMaterials()
      .then((list) => {
        if (!cancelled) setItems(list);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (skillFilter !== 'all' && item.skill !== skillFilter) return false;
      if (levelFilter !== 'all' && item.level !== levelFilter) return false;
      if (q) {
        const hay = `${item.title} ${item.description} ${(item.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, skillFilter, levelFilter, searchQuery]);

  const handleOpenMaterial = async (item: StudyMaterialItem) => {
    soundEngine.playSoftClick();
    const nextCount = await trackMaterialDownload(item.id);
    if (typeof nextCount === 'number') {
      setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, downloadCount: nextCount } : x)));
    }
    window.open(resolveMaterialUrl(item.fileUrl), '_blank', 'noopener,noreferrer');
  };

  const renderFileIcon = (fileType: StudyMaterialItem['fileType']) => {
    switch (fileType) {
      case 'audio':
        return <Headphones className="w-4 h-4 text-sky-600" />;
      case 'image':
        return <ImageIcon className="w-4 h-4 text-emerald-600" />;
      case 'link':
        return <Link2 className="w-4 h-4 text-amber-600" />;
      default:
        return <FileText className="w-4 h-4 text-[#E11D48]" />;
    }
  };

  const cardCls = isDark
    ? 'bg-[#12151E] border border-white/10 text-slate-100'
    : 'bg-white border-2 border-[#0F172A] shadow-[3px_3px_0px_#0F172A] text-[#0F172A]';

  return (
    <div className="space-y-4 pb-8">
      {/* Compact Filter Bar */}
      <div
        className={`p-3 rounded-2xl flex flex-wrap items-center justify-between gap-2.5 ${
          isDark
            ? 'bg-[#12151E] border border-white/10'
            : 'bg-white border border-[#0F172A]/20'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm giáo trình, đề IELTS, audio..."
              className={`w-full pl-8 pr-3 py-1.5 rounded-xl text-xs font-semibold outline-none ${
                isDark
                  ? 'bg-[#181C28] border border-white/10 text-white'
                  : 'bg-[#FFFDF7] border border-[#0F172A]/20 text-[#0F172A]'
              }`}
            />
          </div>

          <select
            value={skillFilter}
            onChange={(e) => setSkillFilter(e.target.value)}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              isDark
                ? 'bg-[#181C28] border border-white/10 text-slate-200'
                : 'bg-[#FFFDF7] border border-[#0F172A]/20 text-[#0F172A]'
            }`}
          >
            {Object.entries(SKILL_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>

          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              isDark
                ? 'bg-[#181C28] border border-white/10 text-slate-200'
                : 'bg-[#FFFDF7] border border-[#0F172A]/20 text-[#0F172A]'
            }`}
          >
            {Object.entries(LEVEL_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <span className="text-xs font-bold text-slate-500">
          {filteredItems.length} tài liệu học
        </span>
      </div>

      {/* Materials Grid */}
      {isLoading ? (
        <div className="py-16 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#E11D48]" />
        </div>
      ) : filteredItems.length === 0 ? (
        <div className={`rounded-3xl p-10 text-center space-y-2 ${cardCls}`}>
          <FolderOpen className="w-9 h-9 mx-auto text-[#E11D48] opacity-80" />
          <p className="text-sm font-black">Chưa có tài liệu nào trong mục này</p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Quản trị viên có thể tải lên giáo trình PDF, đề IELTS, bảng ngữ pháp hoặc file nghe MP3 tại trang <strong>/admin</strong> để hiển thị ở đây.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {filteredItems.map((item) => {
            const fullUrl = resolveMaterialUrl(item.fileUrl);
            return (
              <div key={item.id} className={`rounded-2xl p-4 flex flex-col justify-between gap-3 ${cardCls}`}>
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          isDark ? 'bg-white/5 border border-white/10' : 'bg-[#FFF1F2] border border-[#0F172A]/15'
                        }`}
                      >
                        {renderFileIcon(item.fileType)}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-black leading-snug line-clamp-2">{item.title}</h3>
                        <p className="text-[11px] font-bold text-slate-500 mt-0.5">
                          {SKILL_LABELS[item.skill]} • {LEVEL_LABELS[item.level]}
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono font-black uppercase px-2 py-0.5 rounded-md bg-[#FEF9C3] text-[#0F172A] border border-[#0F172A]/20 shrink-0">
                      {item.fileType}
                    </span>
                  </div>

                  {item.description && (
                    <p className={`text-xs leading-relaxed line-clamp-3 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                      {item.description}
                    </p>
                  )}

                  {item.fileType === 'audio' && (
                    <audio controls src={fullUrl} className="w-full h-9 pt-1" preload="none" />
                  )}

                  {item.tags && item.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {item.tags.map((tg) => (
                        <span
                          key={tg}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            isDark ? 'bg-white/5 text-slate-300' : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          #{tg}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-[#0F172A]/10 flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] text-slate-400 font-semibold">
                    {formatFileSize(item.fileSizeBytes) ? `${formatFileSize(item.fileSizeBytes)} • ` : ''}
                    {item.downloadCount} lượt mở
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onScheduleMaterial(item)}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                        isDark
                          ? 'bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10'
                          : 'bg-[#FFFDF7] hover:bg-[#FEF9C3] text-[#0F172A] border border-[#0F172A]/20'
                      }`}
                      title="Đưa tài liệu này vào Lịch học của bạn"
                    >
                      <CalendarPlus className="w-3.5 h-3.5 text-[#E11D48]" />
                      <span>Đặt lịch học</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenMaterial(item)}
                      className="px-3 py-1.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white border-2 border-[#0F172A] shadow-[2px_2px_0px_#0F172A] text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                    >
                      {item.fileType === 'link' ? <ExternalLink className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
                      <span>{item.fileType === 'link' ? 'Mở' : 'Xem / Tải'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

