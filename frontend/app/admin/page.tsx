'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Shield,
  Users,
  FileUp,
  BarChart3,
  Bell,
  PenTool,
  ArrowLeft,
  Loader2,
  Trash2,
  CheckCircle2,
  XCircle,
  Upload,
  ExternalLink,
  Eye,
  EyeOff,
  Languages,
  Mail,
  BookOpen,
  RefreshCw,
  CalendarClock,
} from 'lucide-react';
import { authService, AuthUser } from '@/lib/authService';
import { AuthModal } from '@/components/AuthModal';
import { GlobalNotificationModal } from '@/components/GlobalNotificationModal';
import { notify } from '@/lib/notificationService';
import {
  Activity7dChart,
  VocabFunnelCard,
  WritingAnalyticsCard,
  TopLearnersCard,
} from '@/components/admin/AdminCharts';
import { AdminVocabTab } from '@/components/admin/AdminVocabTab';
import { AdminUsersTab } from '@/components/admin/AdminUsersTab';
import {
  getAdminStatus,
  claimInitialAdmin,
  fetchAdminOverview,
  fetchAdminUsers,
  fetchAdminMaterials,
  uploadAdminMaterial,
  updateAdminMaterial,
  deleteAdminMaterial,
  fetchAdminVocabSummary,
  fetchAdminWritingInsights,
  fetchAdminReminders,
  resolveMaterialUrl,
  AdminOverview,
  AdminUserRow,
  StudyMaterialItem,
  AdminUnifiedVocabSummary,
  AdminWritingInsights,
  AdminReminderSnapshot,
  MaterialSkill,
  MaterialLevel,
  MaterialFileType,
} from '@/lib/adminApi';

type AdminTab = 'overview' | 'users' | 'vocab' | 'materials' | 'learning' | 'reminders';

const NAV_ITEMS: Array<{ id: AdminTab; label: string; desc: string; icon: any }> = [
  { id: 'overview', label: 'Thống Kê Tổng Quan', desc: 'Biểu đồ & KPI toàn sàn', icon: BarChart3 },
  { id: 'vocab', label: 'Upload Từ Vựng', desc: 'Excel, CSV, AI & Bộ Đề', icon: Languages },
  { id: 'materials', label: 'Upload Tài Liệu', desc: 'PDF, Word, Audio, Link', icon: FileUp },
  { id: 'users', label: 'Học Viên', desc: 'Tài khoản & Phân quyền', icon: Users },
  { id: 'learning', label: 'Chất Lượng Writing', desc: 'Lỗi sai & Bài IELTS', icon: PenTool },
  { id: 'reminders', label: 'Nhắc Lịch & Mail', desc: 'SMTP, Cron & Email Logs', icon: Bell },
];

export default function AdminPortalPage() {
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [canClaimInitial, setCanClaimInitial] = useState(false);
  const [isClaiming, setIsClaiming] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [materials, setMaterials] = useState<StudyMaterialItem[]>([]);
  const [vocabSummary, setVocabSummary] = useState<AdminUnifiedVocabSummary>({
    totalWords: 0,
    sharedWords: 0,
    personalWords: 0,
    guestWords: 0,
    owners: [],
    sharedTopics: [],
    topics: [],
  });
  const [writingInsights, setWritingInsights] = useState<AdminWritingInsights | null>(null);
  const [remindersSnap, setRemindersSnap] = useState<AdminReminderSnapshot | null>(null);
  const [isLoadingTab, setIsLoadingTab] = useState(false);
  const [tabError, setTabError] = useState<string | null>(null);

  // Material Upload Form State
  const [matSourceMode, setMatSourceMode] = useState<'file' | 'link'>('file');
  const [matTitle, setMatTitle] = useState('');
  const [matDesc, setMatDesc] = useState('');
  const [matSkill, setMatSkill] = useState<MaterialSkill>('writing');
  const [matLevel, setMatLevel] = useState<MaterialLevel>('all');
  const [matTags, setMatTags] = useState('');
  const [matExternalUrl, setMatExternalUrl] = useState('');
  const [matFile, setMatFile] = useState<{ name: string; type: string; base64: string; size: number } | null>(null);
  const [matPublished, setMatPublished] = useState(true);
  const [isUploading, setIsUploading] = useState(false);

  const checkAccess = useCallback(async () => {
    const token = authService.getToken();
    const cached = authService.getCachedUser();
    setAuthUser(cached);
    if (!token) {
      setCheckingAccess(false);
      setIsAdmin(false);
      return;
    }

    setCheckingAccess(true);
    try {
      const status = await getAdminStatus();
      setIsAdmin(status.isAdmin);
      setCanClaimInitial(status.canClaimInitialAdmin);
      if (status.user) {
        setAuthUser(status.user);
        authService.setCachedUser(status.user);
      }
    } catch {
      setIsAdmin(false);
    } finally {
      setCheckingAccess(false);
    }
  }, []);

  useEffect(() => {
    checkAccess();
  }, [checkAccess]);

  const loadTabData = useCallback(
    async (tab: AdminTab, query = '') => {
      if (!isAdmin) return;
      setIsLoadingTab(true);
      setTabError(null);
      try {
        if (tab === 'overview') {
          setOverview(await fetchAdminOverview());
        } else if (tab === 'users') {
          setUsers(await fetchAdminUsers(query));
        } else if (tab === 'vocab') {
          const [summaryData, uList] = await Promise.all([
            fetchAdminVocabSummary(),
            fetchAdminUsers(''),
          ]);
          setVocabSummary(summaryData);
          setUsers(uList);
        } else if (tab === 'materials') {
          setMaterials(await fetchAdminMaterials());
        } else if (tab === 'learning') {
          setWritingInsights(await fetchAdminWritingInsights());
        } else if (tab === 'reminders') {
          setRemindersSnap(await fetchAdminReminders());
        }
      } catch (err: any) {
        const msg = err?.message || 'Không thể kết nối máy chủ Backend để tải dữ liệu quản trị.';
        setTabError(msg);
      } finally {
        setIsLoadingTab(false);
      }
    },
    [isAdmin]
  );

  useEffect(() => {
    if (isAdmin) {
      loadTabData(activeTab, userSearch);
    }
  }, [isAdmin, activeTab]);

  const handleClaimInitialAdmin = async () => {
    setIsClaiming(true);
    try {
      const res = await claimInitialAdmin();
      setAuthUser(res.user);
      setIsAdmin(true);
      setCanClaimInitial(false);
      await notify.success('Bạn đã trở thành Quản trị viên chính thức!');
    } catch (err: any) {
      await notify.error(err.message || 'Không thể kích hoạt Admin.');
    } finally {
      setIsClaiming(false);
    }
  };

  const handleSelectUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 18 * 1024 * 1024) {
      notify.warning('Giới hạn tệp tối đa là 18MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setMatFile({
        name: file.name,
        type: file.type,
        base64: String(reader.result || ''),
        size: file.size,
      });
      if (!matTitle.trim()) {
        setMatTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matTitle.trim()) {
      notify.warning('Vui lòng nhập tiêu đề tài liệu.');
      return;
    }
    if (matSourceMode === 'file' && !matFile) {
      notify.warning('Vui lòng chọn tệp (PDF, Word, Audio, Ảnh) để tải lên.');
      return;
    }
    if (matSourceMode === 'link' && !matExternalUrl.trim()) {
      notify.warning('Vui lòng dán đường dẫn tài liệu / Google Drive / Video.');
      return;
    }

    setIsUploading(true);
    try {
      const inferredType: MaterialFileType | undefined = matSourceMode === 'link' ? 'link' : undefined;
      const created = await uploadAdminMaterial({
        title: matTitle.trim(),
        description: matDesc.trim(),
        skill: matSkill,
        level: matLevel,
        fileType: inferredType,
        externalUrl: matSourceMode === 'link' ? matExternalUrl.trim() : undefined,
        fileBase64: matSourceMode === 'file' ? matFile?.base64 : undefined,
        fileName: matSourceMode === 'file' ? matFile?.name : undefined,
        mimeType: matSourceMode === 'file' ? matFile?.type : undefined,
        tags: matTags,
        isPublished: matPublished,
      });
      setMaterials((prev) => [created, ...prev]);
      setMatTitle('');
      setMatDesc('');
      setMatTags('');
      setMatExternalUrl('');
      setMatFile(null);
      await notify.success(`Đã tải lên tài liệu "${created.title}" thành công!`);
    } catch (err: any) {
      await notify.error(err.message || 'Tải tài liệu thất bại.');
    } finally {
      setIsUploading(false);
    }
  };

  const cardCls = 'bg-white border-2 border-[#0F172A] shadow-[4px_4px_0px_#0F172A] rounded-2xl';
  const activeMeta = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  if (checkingAccess) {
    return (
      <div className="min-h-screen bg-[#FFFDF7] flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#E11D48]" />
      </div>
    );
  }

  if (!authUser || !isAdmin) {
    return (
      <div className="min-h-screen bg-[#FFFDF7] text-[#0F172A] flex flex-col">
        <GlobalNotificationModal />
        <AuthModal
          isOpen={isAuthOpen}
          onClose={() => setIsAuthOpen(false)}
          onAuthSuccess={(user) => {
            setAuthUser(user);
            setIsAuthOpen(false);
            checkAccess();
          }}
        />
        <header className="px-6 py-4 bg-white border-b-2 border-[#0F172A] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#E11D48] text-white border-2 border-[#0F172A] shadow-[2px_2px_0px_#0F172A] flex items-center justify-center">
              <Shield className="w-4 h-4" />
            </div>
            <span className="text-sm font-black">Genncore Admin Studio</span>
          </div>
          <Link
            href="/app"
            className="px-3 py-1.5 rounded-xl bg-[#FEF9C3] border-2 border-[#0F172A] shadow-[2px_2px_0px_#0F172A] text-xs font-black inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Về trang học
          </Link>
        </header>

        <div className="flex-1 flex items-center justify-center p-6">
          {!authUser ? (
            <div className={`${cardCls} p-8 text-center max-w-md w-full space-y-3`}>
              <Shield className="w-10 h-10 mx-auto text-[#E11D48]" />
              <h2 className="text-base font-black">Yêu cầu đăng nhập Quản trị viên</h2>
              <p className="text-xs text-slate-600">
                Đăng nhập tài khoản Admin để truy cập Bảng Thống Kê, Upload Từ Vựng & Tài Liệu Học Tập.
              </p>
              <button
                type="button"
                onClick={() => setIsAuthOpen(true)}
                className="px-5 py-2.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white border-2 border-[#0F172A] shadow-[3px_3px_0px_#0F172A] text-xs font-black cursor-pointer"
              >
                Đăng nhập ngay
              </button>
            </div>
          ) : canClaimInitial ? (
            <div className={`${cardCls} p-8 text-center max-w-lg w-full space-y-3`}>
              <Shield className="w-10 h-10 mx-auto text-[#E11D48]" />
              <h2 className="text-base font-black">Chưa có Quản trị viên trong hệ thống</h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Tài khoản <strong>{authUser.email}</strong> đủ điều kiện kích hoạt quyền Quản trị viên đầu tiên.
              </p>
              <button
                type="button"
                disabled={isClaiming}
                onClick={handleClaimInitialAdmin}
                className="px-5 py-2.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white border-2 border-[#0F172A] shadow-[3px_3px_0px_#0F172A] text-xs font-black cursor-pointer disabled:opacity-50"
              >
                {isClaiming ? 'Đang kích hoạt...' : 'Kích hoạt quyền Admin ngay'}
              </button>
            </div>
          ) : (
            <div className={`${cardCls} p-8 text-center max-w-md w-full space-y-3`}>
              <XCircle className="w-10 h-10 mx-auto text-[#E11D48]" />
              <h2 className="text-base font-black">403 — Không có quyền truy cập</h2>
              <p className="text-xs text-slate-600">
                Tài khoản <strong>{authUser.email}</strong> đang là học viên (`user`).
              </p>
              <Link
                href="/app"
                className="inline-block px-4 py-2 rounded-xl bg-[#FEF9C3] border-2 border-[#0F172A] text-xs font-black"
              >
                Quay về trang học
              </Link>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFFDF7] text-[#0F172A] flex flex-col lg:flex-row">
      <GlobalNotificationModal />

      {/* LEFT SIDEBAR RAIL (Desktop Admin Studio Shell - sticky full-height) */}
      <aside className="lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto bg-[#0F172A] text-white flex flex-col border-b-2 lg:border-b-0 lg:border-r-2 border-[#0F172A]">
        <div className="p-4 border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#E11D48] text-white border-2 border-white/20 flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-black tracking-tight truncate">ADMIN STUDIO</p>
              <p className="text-[10px] text-slate-400 truncate">Genncore EduTech</p>
            </div>
          </div>
          <Link
            href="/app"
            className="lg:hidden px-2.5 py-1 rounded-lg bg-[#FDE047] text-[#0F172A] text-[11px] font-black inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-3 h-3" /> App
          </Link>
        </div>

        {/* Navigation Links */}
        <nav className="p-2.5 flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible flex-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`shrink-0 lg:w-full px-3 py-2.5 rounded-xl flex items-center gap-3 text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-[#E11D48] text-white shadow-[0_2px_0_rgba(255,255,255,0.2)]'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-black leading-tight whitespace-nowrap">{item.label}</p>
                  <p className={`hidden lg:block text-[10px] truncate ${active ? 'text-rose-100' : 'text-slate-400'}`}>
                    {item.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Bottom Admin Card */}
        <div className="hidden lg:block p-3.5 border-t border-white/10 space-y-2.5">
          <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
            <p className="text-[10px] uppercase font-black text-emerald-400">Admin Đang Online</p>
            <p className="text-xs font-bold truncate mt-0.5">{authUser.name}</p>
            <p className="text-[10.5px] text-slate-400 truncate">{authUser.email}</p>
          </div>
          <Link
            href="/app"
            className="w-full py-2 rounded-xl bg-[#FEF9C3] hover:bg-[#FDE047] text-[#0F172A] text-xs font-black flex items-center justify-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay về Không gian học</span>
          </Link>
        </div>
      </aside>

      {/* MAIN STUDIO WORKSPACE */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Studio Header */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b-2 border-[#0F172A] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-base sm:text-lg font-black tracking-tight">{activeMeta.label}</h1>
            <p className="text-[11px] text-slate-500 font-medium">{activeMeta.desc}</p>
          </div>

          <div className="flex items-center gap-2">
            {activeTab === 'overview' && (
              <button
                type="button"
                onClick={() => setActiveTab('vocab')}
                className="hidden sm:inline-flex px-3 py-1.5 rounded-xl bg-[#DCFCE7] hover:bg-[#BBF7D0] border-2 border-[#0F172A] text-emerald-900 text-xs font-black items-center gap-1.5 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" /> + Upload Từ Vựng
              </button>
            )}
            <button
              type="button"
              onClick={() => loadTabData(activeTab, userSearch)}
              disabled={isLoadingTab}
              className="px-3 py-1.5 rounded-xl bg-[#FEF9C3] hover:bg-[#FDE047] border-2 border-[#0F172A] shadow-[2px_2px_0px_#0F172A] text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingTab ? 'animate-spin' : ''}`} />
              <span>Làm mới</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 w-full max-w-[1600px] space-y-5">
          {isLoadingTab && (
            <div className="py-12 flex flex-col items-center justify-center gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-[#E11D48]" />
              <p className="text-xs font-bold text-slate-500">Đang tải dữ liệu quản trị...</p>
            </div>
          )}

          {!isLoadingTab && tabError && (
            <div className={`${cardCls} p-6 bg-[#FFF1F2] space-y-3`}>
              <div className="flex items-start gap-3">
                <XCircle className="w-6 h-6 text-[#E11D48] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="text-sm font-black text-[#0F172A]">Không tải được dữ liệu quản trị</h3>
                  <p className="text-xs text-slate-700 font-semibold">{tabError}</p>
                  <p className="text-[11px] text-slate-500">
                    Nếu bạn vừa cập nhật code, hãy chắc chắn đã khởi động lại Backend (`npm run dev` trong thư mục `backend`) rồi bấm Thử lại.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => loadTabData(activeTab, userSearch)}
                className="px-4 py-2 rounded-xl bg-[#E11D48] text-white border-2 border-[#0F172A] shadow-[2px_2px_0px_#0F172A] text-xs font-black cursor-pointer inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Thử tải lại</span>
              </button>
            </div>
          )}

          {/* ================= TAB 1: RICH ANALYTICS OVERVIEW ================= */}
          {!isLoadingTab && !tabError && activeTab === 'overview' && overview && (
            <div className="space-y-5">
              {overview.isLegacySchema && (
                <div className="p-3.5 rounded-2xl bg-[#FEF9C3] border-2 border-[#0F172A] text-xs font-bold text-[#0F172A] flex items-center justify-between gap-3">
                  <span>
                    Backend đang chạy bản cũ nên chưa có biểu đồ 7 ngày và phân tích chủ đề mới. Hãy khởi động lại server Backend rồi bấm Làm mới!
                  </span>
                  <button
                    type="button"
                    onClick={() => loadTabData('overview')}
                    className="px-3 py-1 rounded-xl bg-white border border-[#0F172A] font-black shrink-0 cursor-pointer"
                  >
                    Làm mới
                  </button>
                </div>
              )}
              {/* 5 Hero KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                <div className={`${cardCls} p-4 bg-[#FFF1F2]/60 space-y-1`}>
                  <p className="text-[10.5px] font-black text-slate-500 uppercase">Học Viên</p>
                  <p className="text-2xl font-black">{overview.users.total}</p>
                  <p className="text-[11px] font-bold text-emerald-700">+{overview.users.new7d} mới trong 7 ngày</p>
                </div>

                <div className={`${cardCls} p-4 bg-[#DCFCE7]/50 space-y-1`}>
                  <p className="text-[10.5px] font-black text-slate-500 uppercase">Kho Từ Vựng SRS</p>
                  <p className="text-2xl font-black">{overview.vocab.total.toLocaleString()}</p>
                  <p className="text-[11px] font-bold text-slate-600">
                    {overview.vocab.mastered} thuộc vững ({overview.vocab.masteryRate}%)
                  </p>
                </div>

                <div className={`${cardCls} p-4 bg-[#FEF9C3]/60 space-y-1`}>
                  <p className="text-[10.5px] font-black text-slate-500 uppercase">IELTS Writing AI</p>
                  <p className="text-2xl font-black text-[#E11D48]">{overview.writing.avgOverall || '—'}</p>
                  <p className="text-[11px] font-bold text-slate-600">
                    {overview.writing.total} bài • TB {overview.writing.avgWordCount} từ
                  </p>
                </div>

                <div className={`${cardCls} p-4 bg-[#E0F2FE]/60 space-y-1`}>
                  <p className="text-[10.5px] font-black text-slate-500 uppercase">Lịch Học & Hoàn Thành</p>
                  <p className="text-2xl font-black">{overview.tasks.completionRate}%</p>
                  <p className="text-[11px] font-bold text-slate-600">
                    {overview.tasks.done}/{overview.tasks.total} buổi • Hôm nay: {overview.tasks.scheduledToday}
                  </p>
                </div>

                <div className={`${cardCls} p-4 bg-[#F3E8FF]/60 space-y-1`}>
                  <p className="text-[10.5px] font-black text-slate-500 uppercase">Tài Liệu & Từ Chung</p>
                  <p className="text-2xl font-black">{overview.materials.published}</p>
                  <p className="text-[11px] font-bold text-slate-600">
                    {overview.materials.totalDownloads} lượt tải • {overview.vocab.sharedCount.toLocaleString()} từ chung
                  </p>
                </div>
              </div>

              {/* Row 2: 7-day Activity Chart + Vocab SRS Funnel */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-7">
                  <Activity7dChart data={overview.activity7d} />
                </div>
                <div className="lg:col-span-5">
                  <VocabFunnelCard vocab={overview.vocab} />
                </div>
              </div>

              {/* Row 3: Writing Analytics + Top Vocab Topics */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-6">
                  <WritingAnalyticsCard writing={overview.writing} />
                </div>

                <div className={`lg:col-span-6 p-5 space-y-3 ${cardCls}`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-black">Top Chủ Đề Từ Vựng Toàn Hệ Thống</h3>
                      <p className="text-[11px] text-slate-500">
                        Thống kê theo chủ đề trong MongoDB (gồm cả bộ từ IELTS đã import)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('vocab')}
                      className="text-[11px] font-black text-[#E11D48] hover:underline cursor-pointer"
                    >
                      Quản lý →
                    </button>
                  </div>

                  {overview.vocab.topTopics.length === 0 ? (
                    <p className="text-xs text-slate-500 py-8 text-center">Chưa có chủ đề từ vựng nào.</p>
                  ) : (
                    <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                      {overview.vocab.topTopics.map((t) => {
                        const maxTopicCount = Math.max(1, overview.vocab.topTopics[0]?.count || 1);
                        const barW = Math.max(6, Math.round((t.count / maxTopicCount) * 100));
                        const pctMastered = t.count > 0 ? Math.round((t.mastered / t.count) * 100) : 0;
                        return (
                          <div key={t.topic} className="space-y-1 text-xs">
                            <div className="flex justify-between gap-2">
                              <span className="font-bold truncate">{t.topic}</span>
                              <span className="font-mono font-black shrink-0">
                                {t.count} từ <span className="text-emerald-700 text-[10px]">({pctMastered}% vững)</span>
                              </span>
                            </div>
                            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden border border-[#0F172A]/15">
                              <div className="h-full bg-[#0F172A] rounded-full" style={{ width: `${barW}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Row 4: Top Learners Leaderboard + Task Pipeline & Services */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-6">
                  <TopLearnersCard learners={overview.topLearners} />
                </div>

                <div className={`lg:col-span-6 p-5 space-y-4 ${cardCls}`}>
                  <div>
                    <h3 className="text-sm font-black flex items-center gap-2">
                      <CalendarClock className="w-4 h-4 text-[#E11D48]" />
                      <span>Phân Bổ Lịch Học & Trạng Thái Hạ Tầng</span>
                    </h3>
                  </div>

                  <div className="grid grid-cols-4 gap-2 text-center text-xs">
                    {[
                      { label: 'Kế hoạch', val: overview.tasks.byColumn.draft, bg: 'bg-slate-100' },
                      { label: 'Đang học', val: overview.tasks.byColumn.in_progress, bg: 'bg-[#FEF9C3]' },
                      { label: 'Đang ôn', val: overview.tasks.byColumn.editing, bg: 'bg-[#E0F2FE]' },
                      { label: 'Hoàn thành', val: overview.tasks.byColumn.done, bg: 'bg-[#DCFCE7]' },
                    ].map((col) => (
                      <div key={col.label} className={`p-2.5 rounded-xl border border-[#0F172A]/20 ${col.bg}`}>
                        <p className="text-lg font-mono font-black">{col.val}</p>
                        <p className="text-[10.5px] font-bold text-slate-600">{col.label}</p>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    {[
                      { label: 'MongoDB Atlas', ok: overview.services.mongo },
                      { label: 'Gmail SMTP Thật', ok: overview.services.smtp },
                      { label: 'Cloudinary Upload', ok: overview.services.cloudinary },
                      { label: 'Gemini AI API', ok: overview.services.gemini },
                    ].map((s) => (
                      <div
                        key={s.label}
                        className="p-2.5 rounded-xl bg-[#FFFDF7] border border-[#0F172A]/15 flex items-center justify-between"
                      >
                        <span className="font-bold">{s.label}</span>
                        {s.ok ? (
                          <span className="text-emerald-700 font-black inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Bật
                          </span>
                        ) : (
                          <span className="text-amber-700 font-black">Chưa gắn key</span>
                        )}
                      </div>
                    ))}
                  </div>

                  <p className="text-[11px] text-slate-500">
                    Đang có <strong>{overview.reminders.activeConfigs}</strong> tài khoản bật tự động nhắc lịch qua Email / Thông báo.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 2: UNIFIED VOCAB MANAGEMENT ================= */}
          {!isLoadingTab && !tabError && activeTab === 'vocab' && (
            <AdminVocabTab
              summary={vocabSummary}
              users={users}
              currentAdminId={authUser.id}
              onRefresh={() => loadTabData('vocab')}
            />
          )}

          {/* ================= TAB 3: UPLOAD STUDY MATERIALS ================= */}
          {!isLoadingTab && !tabError && activeTab === 'materials' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <form onSubmit={handleUploadSubmit} className={`lg:col-span-5 p-5 space-y-3.5 ${cardCls}`}>
                <h3 className="text-sm font-black flex items-center gap-2">
                  <Upload className="w-4 h-4 text-[#E11D48]" />
                  <span>Đăng Tài Liệu Học Mới</span>
                </h3>

                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#FFFDF7] border border-[#0F172A]/20 text-xs font-black">
                  <button
                    type="button"
                    onClick={() => setMatSourceMode('file')}
                    className={`py-1.5 rounded-lg cursor-pointer transition-colors ${
                      matSourceMode === 'file' ? 'bg-[#E11D48] text-white' : 'text-slate-700 hover:bg-[#FFF1F2]'
                    }`}
                  >
                    Tải Tệp Lên
                  </button>
                  <button
                    type="button"
                    onClick={() => setMatSourceMode('link')}
                    className={`py-1.5 rounded-lg cursor-pointer transition-colors ${
                      matSourceMode === 'link' ? 'bg-[#E11D48] text-white' : 'text-slate-700 hover:bg-[#FFF1F2]'
                    }`}
                  >
                    Gắn Link Ngoài
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-black mb-1">Tiêu đề tài liệu *</label>
                  <input
                    type="text"
                    value={matTitle}
                    onChange={(e) => setMatTitle(e.target.value)}
                    placeholder="VD: Bộ 100 Collocations IELTS Writing Task 2"
                    className="w-full px-3 py-2 rounded-xl border border-[#0F172A]/25 text-xs font-semibold bg-[#FFFDF7]"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-black mb-1">Kỹ năng</label>
                    <select
                      value={matSkill}
                      onChange={(e) => setMatSkill(e.target.value as MaterialSkill)}
                      className="w-full px-2.5 py-2 rounded-xl border border-[#0F172A]/25 text-xs font-bold bg-[#FFFDF7]"
                    >
                      <option value="writing">IELTS Writing</option>
                      <option value="grammar">Ngữ Pháp 12 Thì</option>
                      <option value="listening">Listening (Audio)</option>
                      <option value="reading">Reading (PDF/Doc)</option>
                      <option value="vocab">Sổ Tay Từ Vựng (PDF/Doc)</option>
                      <option value="general">Tài liệu chung</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-black mb-1">Trình độ</label>
                    <select
                      value={matLevel}
                      onChange={(e) => setMatLevel(e.target.value as MaterialLevel)}
                      className="w-full px-2.5 py-2 rounded-xl border border-[#0F172A]/25 text-xs font-bold bg-[#FFFDF7]"
                    >
                      <option value="all">Mọi trình độ</option>
                      <option value="foundation">Nền tảng / Mất gốc</option>
                      <option value="band_5_6">Band 5.0 – 6.0</option>
                      <option value="band_65_plus">Band 6.5 – 8.0+</option>
                    </select>
                  </div>
                </div>

                {matSkill === 'vocab' && (
                  <div className="p-2.5 rounded-xl bg-[#DCFCE7]/70 border border-[#0F172A]/20 flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-emerald-900">
                      Muốn upload Excel/CSV thành Flashcard SRS cho học viên?
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('vocab')}
                      className="px-2 py-1 rounded-lg bg-white border border-[#0F172A] font-black text-emerald-800 shrink-0 cursor-pointer"
                    >
                      Mở Upload Từ Vựng →
                    </button>
                  </div>
                )}

                {matSourceMode === 'file' ? (
                  <div>
                    <label className="block text-xs font-black mb-1">Chọn tệp (PDF, Word, MP3/WAV, Ảnh ≤ 18MB)</label>
                    <label className="block p-3.5 rounded-xl border-2 border-dashed border-[#0F172A]/30 bg-[#FFFDF7] hover:bg-[#FEF9C3]/40 text-center cursor-pointer text-xs font-bold">
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx,.txt,.mp3,.wav,.m4a,.png,.jpg,.jpeg,.webp"
                        onChange={handleSelectUploadFile}
                        className="hidden"
                      />
                      {matFile ? (
                        <span className="text-emerald-700 font-black">
                          Đã chọn: {matFile.name} ({(matFile.size / 1024).toFixed(0)} KB)
                        </span>
                      ) : (
                        <span className="text-slate-600">Bấm chọn tệp từ máy tính...</span>
                      )}
                    </label>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-black mb-1">Dán link Google Drive / Video / Tài liệu *</label>
                    <input
                      type="url"
                      value={matExternalUrl}
                      onChange={(e) => setMatExternalUrl(e.target.value)}
                      placeholder="https://drive.google.com/..."
                      className="w-full px-3 py-2 rounded-xl border border-[#0F172A]/25 text-xs font-semibold bg-[#FFFDF7]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-black mb-1">Mô tả ngắn & Hướng dẫn học</label>
                  <textarea
                    value={matDesc}
                    onChange={(e) => setMatDesc(e.target.value)}
                    rows={2}
                    placeholder="Ghi chú cách học hiệu quả tài liệu này..."
                    className="w-full px-3 py-2 rounded-xl border border-[#0F172A]/25 text-xs font-semibold bg-[#FFFDF7]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5 items-center">
                  <input
                    type="text"
                    value={matTags}
                    onChange={(e) => setMatTags(e.target.value)}
                    placeholder="Tags (vd: task2, band7)"
                    className="px-3 py-2 rounded-xl border border-[#0F172A]/25 text-xs font-semibold bg-[#FFFDF7]"
                  />
                  <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={matPublished}
                      onChange={(e) => setMatPublished(e.target.checked)}
                      className="accent-[#E11D48] w-4 h-4"
                    />
                    <span>Hiển thị cho học viên</span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={isUploading}
                  className="w-full py-2.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white border-2 border-[#0F172A] shadow-[3px_3px_0px_#0F172A] text-xs font-black cursor-pointer disabled:opacity-60"
                >
                  {isUploading ? 'Đang tải tài liệu lên...' : 'Đăng Tài Liệu Ngay'}
                </button>
              </form>

              <div className={`lg:col-span-7 p-5 space-y-3 ${cardCls}`}>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black">Tài Liệu Đã Đăng ({materials.length})</h3>
                  <span className="text-[11px] text-slate-500 font-semibold">Cloudinary / Local Disk</span>
                </div>

                {materials.length === 0 ? (
                  <p className="text-xs text-slate-500 py-8 text-center">Chưa có tài liệu nào.</p>
                ) : (
                  <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                    {materials.map((m) => (
                      <div
                        key={m.id}
                        className="p-3 rounded-2xl bg-[#FFFDF7] border border-[#0F172A]/15 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] font-mono font-black uppercase px-1.5 py-0.5 rounded bg-[#FEF9C3] border border-[#0F172A]/20">
                              {m.fileType}
                            </span>
                            <p className="text-xs font-black truncate">{m.title}</p>
                            {!m.isPublished && (
                              <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-slate-200 text-slate-700">
                                Đang ẩn
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500">
                            {m.skill} • {m.downloadCount} lượt mở • Lưu: {m.storageMode}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <a
                            href={resolveMaterialUrl(m.fileUrl)}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 rounded-lg bg-white border border-[#0F172A]/20 hover:bg-[#FEF9C3]"
                            title="Mở tài liệu"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={async () => {
                              const updated = await updateAdminMaterial(m.id, { isPublished: !m.isPublished });
                              setMaterials((prev) => prev.map((x) => (x.id === m.id ? updated : x)));
                            }}
                            className="p-1.5 rounded-lg bg-white border border-[#0F172A]/20 hover:bg-slate-100 cursor-pointer"
                            title={m.isPublished ? 'Ẩn khỏi học viên' : 'Công khai cho học viên'}
                          >
                            {m.isPublished ? (
                              <Eye className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await notify.confirm(`Xóa tài liệu "${m.title}"?`, {
                                title: 'Xóa tài liệu',
                                confirmText: 'Xóa',
                                cancelText: 'Hủy',
                              });
                              if (!ok) return;
                              await deleteAdminMaterial(m.id);
                              setMaterials((prev) => prev.filter((x) => x.id !== m.id));
                            }}
                            className="p-1.5 rounded-lg text-[#E11D48] hover:bg-[#FFE4E6] cursor-pointer"
                            title="Xóa tài liệu"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= TAB 4: USERS ================= */}
          {!isLoadingTab && !tabError && activeTab === 'users' && (
            <AdminUsersTab
              users={users}
              currentAdminId={authUser.id}
              userSearch={userSearch}
              onUserSearchChange={setUserSearch}
              onSearchSubmit={(q) => loadTabData('users', q)}
              onUsersChange={setUsers}
              onRefresh={() => loadTabData('users', userSearch)}
            />
          )}

          {/* ================= TAB 5: LEARNING QUALITY ================= */}
          {!isLoadingTab && !tabError && activeTab === 'learning' && writingInsights && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className={`lg:col-span-4 p-5 space-y-3 ${cardCls}`}>
                <h3 className="text-sm font-black flex items-center gap-2">
                  <Languages className="w-4 h-4 text-[#E11D48]" />
                  <span>Nhóm Lỗi Học Viên Hay Mắc</span>
                </h3>
                {writingInsights.commonWeaknesses.length === 0 ? (
                  <p className="text-xs text-slate-500">Chưa có dữ liệu lỗi Writing.</p>
                ) : (
                  <div className="space-y-2">
                    {writingInsights.commonWeaknesses.map((w) => (
                      <div
                        key={w.category}
                        className="p-2.5 rounded-xl bg-[#FFFDF7] border border-[#0F172A]/15 flex items-center justify-between text-xs"
                      >
                        <span className="font-black uppercase">{w.category}</span>
                        <span className="font-mono font-black text-[#E11D48]">{w.count} lần</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className={`lg:col-span-8 p-5 space-y-3 ${cardCls}`}>
                <h3 className="text-sm font-black">20 Bài Chấm Writing IELTS Gần Nhất</h3>
                <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
                  {writingInsights.recentAttempts.map((a) => (
                    <div
                      key={a.id}
                      className="p-3 rounded-xl bg-[#FFFDF7] border border-[#0F172A]/15 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-black truncate">
                          {a.userName} ({a.taskType.toUpperCase()} • {a.essayType})
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">{a.promptPreview}...</p>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-[#FFE4E6] text-[#E11D48] font-mono font-black shrink-0">
                        Band {a.scores?.overall}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 6: REMINDERS & EMAIL LOGS ================= */}
          {!isLoadingTab && !tabError && activeTab === 'reminders' && remindersSnap && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className={`${cardCls} p-5 space-y-3`}>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black flex items-center gap-2">
                    <Mail className="w-4 h-4 text-[#E11D48]" />
                    <span>Cấu Hình Nhắc Lịch ({remindersSnap.settings.length})</span>
                  </h3>
                  <span
                    className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                      remindersSnap.smtpConfigured
                        ? 'bg-[#DCFCE7] text-emerald-800'
                        : 'bg-[#FEF9C3] text-amber-900'
                    }`}
                  >
                    {remindersSnap.smtpConfigured ? 'SMTP Server Sẵn Sàng' : 'Chưa gắn SMTP .env'}
                  </span>
                </div>

                <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                  {remindersSnap.settings.map((s) => (
                    <div
                      key={s.id}
                      className="p-3 rounded-xl bg-[#FFFDF7] border border-[#0F172A]/15 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-black">{s.targetEmail}</span>
                        <span className="text-[10px] text-slate-500">
                          {s.telegramEnabled ? 'Telegram + Mail' : 'Email'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600">
                        Sáng {s.morningBriefingTime} ({s.autoMorningBriefing ? 'Bật' : 'Tắt'}) • Nhắc trước {s.upcomingMinutesBefore}p ({s.autoUpcomingReminder ? 'Bật' : 'Tắt'})
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className={`${cardCls} p-5 space-y-3`}>
                <h3 className="text-sm font-black">Nhật Ký Email Gần Đây ({remindersSnap.logs.length})</h3>
                {remindersSnap.logs.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">Chưa có log email nào.</p>
                ) : (
                  <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                    {remindersSnap.logs.map((l) => (
                      <div
                        key={l.id}
                        className="p-2.5 rounded-xl bg-[#FFFDF7] border border-[#0F172A]/15 text-xs flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-bold truncate">{l.subject}</p>
                          <p className="text-[11px] text-slate-500 truncate">Tới: {l.recipient}</p>
                        </div>
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-slate-100 shrink-0">
                          {l.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
