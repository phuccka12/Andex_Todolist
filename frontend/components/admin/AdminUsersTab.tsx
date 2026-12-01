'use client';

import React, { useState, useMemo } from 'react';
import {
  Search,
  UserPlus,
  Edit3,
  KeyRound,
  Lock,
  Unlock,
  Mail,
  Trash2,
  Flame,
  X,
  Shuffle,
  Shield,
} from 'lucide-react';
import { notify } from '@/lib/notificationService';
import {
  AdminUserRow,
  createAdminUser,
  updateAdminUser,
  resetAdminUserPassword,
  toggleAdminUserBlock,
  sendAdminUserEmail,
  deleteAdminUser,
} from '@/lib/adminApi';

interface AdminUsersTabProps {
  users: AdminUserRow[];
  currentAdminId: string;
  userSearch: string;
  onUserSearchChange: (q: string) => void;
  onSearchSubmit: (q: string) => void;
  onUsersChange: React.Dispatch<React.SetStateAction<AdminUserRow[]>>;
  onRefresh: () => Promise<void>;
}

const CARD_CLS = 'bg-white border-2 border-[#0F172A] shadow-[4px_4px_0px_#0F172A] rounded-2xl';
const MODAL_CARD_CLS = 'bg-white border-2 border-[#0F172A] shadow-[6px_6px_0px_#0F172A] rounded-2xl w-full max-w-md p-5 space-y-4';

export const AdminUsersTab: React.FC<AdminUsersTabProps> = ({
  users,
  currentAdminId,
  userSearch,
  onUserSearchChange,
  onSearchSubmit,
  onUsersChange,
  onRefresh,
}) => {
  const [roleFilter, setRoleFilter] = useState<'all' | 'user' | 'admin' | 'blocked'>('all');

  // Create Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [cName, setCName] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cPass, setCPass] = useState('');
  const [cRole, setCRole] = useState<'user' | 'admin'>('user');
  const [cSendMail, setCSendMail] = useState(true);
  const [isSavingCreate, setIsSavingCreate] = useState(false);

  // Edit User Modal
  const [editingUser, setEditingUser] = useState<AdminUserRow | null>(null);
  const [eName, setEName] = useState('');
  const [eEmail, setEEmail] = useState('');
  const [eTitle, setETitle] = useState('');
  const [eStreak, setEStreak] = useState(0);
  const [eRole, setERole] = useState<'user' | 'admin'>('user');
  const [eSyncReminder, setESyncReminder] = useState(true);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Password Reset Modal
  const [passUser, setPassUser] = useState<AdminUserRow | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [notifyPassMail, setNotifyPassMail] = useState(true);
  const [isSavingPass, setIsSavingPass] = useState(false);

  // Direct Email Modal
  const [mailUser, setMailUser] = useState<AdminUserRow | null>(null);
  const [mailSubject, setMailSubject] = useState('');
  const [mailBody, setMailBody] = useState('');
  const [isSendingMail, setIsSendingMail] = useState(false);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (roleFilter === 'admin') return u.role === 'admin';
      if (roleFilter === 'user') return u.role !== 'admin';
      if (roleFilter === 'blocked') return Boolean(u.isBlocked);
      return true;
    });
  }, [users, roleFilter]);

  const counts = useMemo(
    () => ({
      all: users.length,
      user: users.filter((u) => u.role !== 'admin').length,
      admin: users.filter((u) => u.role === 'admin').length,
      blocked: users.filter((u) => u.isBlocked).length,
    }),
    [users]
  );

  const generateRandomPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    return Array.from({ length: 10 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  };

  const openEdit = (u: AdminUserRow) => {
    setEditingUser(u);
    setEName(u.name);
    setEEmail(u.email);
    setETitle(u.title || 'Gencoore Member');
    setEStreak(u.streak || 0);
    setERole(u.role);
    setESyncReminder(true);
  };

  const openPasswordModal = (u: AdminUserRow) => {
    setPassUser(u);
    setNewPassword('');
    setNotifyPassMail(true);
  };

  const openMailModal = (u: AdminUserRow) => {
    setMailUser(u);
    setMailSubject('[Gencoore] Thông báo từ Quản trị viên');
    setMailBody('');
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingCreate(true);
    try {
      const res = await createAdminUser({
        name: cName,
        email: cEmail,
        password: cPass,
        role: cRole,
        sendWelcomeEmail: cSendMail,
      });
      onUsersChange((prev) => [res.user, ...prev]);
      setIsCreateOpen(false);
      setCName('');
      setCEmail('');
      setCPass('');
      await notify.success(res.message);
    } catch (err: any) {
      await notify.error(err.message || 'Tạo tài khoản thất bại.');
    } finally {
      setIsSavingCreate(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setIsSavingEdit(true);
    try {
      const res = await updateAdminUser(editingUser.id, {
        name: eName,
        email: eEmail,
        title: eTitle,
        streak: eStreak,
        role: eRole,
        syncReminderEmail: eSyncReminder,
      });
      onUsersChange((prev) =>
        prev.map((x) =>
          x.id === editingUser.id
            ? {
                ...x,
                name: res.user.name,
                email: res.user.email,
                title: res.user.title,
                streak: res.user.streak ?? eStreak,
                role: (res.user.role as any) || eRole,
              }
            : x
        )
      );
      setEditingUser(null);
      await notify.success(res.message);
    } catch (err: any) {
      await notify.error(err.message || 'Cập nhật thất bại.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleResetPassSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passUser) return;
    setIsSavingPass(true);
    try {
      const res = await resetAdminUserPassword(passUser.id, {
        newPassword,
        notifyByEmail: notifyPassMail,
      });
      setPassUser(null);
      await notify.success(res.message);
    } catch (err: any) {
      await notify.error(err.message || 'Đổi mật khẩu thất bại.');
    } finally {
      setIsSavingPass(false);
    }
  };

  const handleSendMailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mailUser) return;
    setIsSendingMail(true);
    try {
      const res = await sendAdminUserEmail(mailUser.id, {
        subject: mailSubject,
        bodyText: mailBody,
      });
      setMailUser(null);
      await notify.success(res.message);
    } catch (err: any) {
      await notify.error(err.message || 'Gửi email thất bại.');
    } finally {
      setIsSendingMail(false);
    }
  };

  const handleToggleBlock = async (u: AdminUserRow) => {
    const nextBlocked = !u.isBlocked;
    const ok = await notify.confirm(
      nextBlocked
        ? `Khóa tài khoản ${u.email}? Người dùng này sẽ không thể đăng nhập hay gọi API cho tới khi được mở khóa.`
        : `Mở khóa lại tài khoản ${u.email}?`,
      {
        title: nextBlocked ? 'Khóa tài khoản' : 'Mở khóa tài khoản',
        confirmText: nextBlocked ? 'Khóa ngay' : 'Mở khóa',
        cancelText: 'Hủy',
        type: nextBlocked ? 'warning' : 'info',
      }
    );
    if (!ok) return;

    try {
      const res = await toggleAdminUserBlock(u.id, {
        isBlocked: nextBlocked,
        blockedReason: nextBlocked ? 'Tạm khóa bởi Quản trị viên' : '',
      });
      onUsersChange((prev) =>
        prev.map((x) =>
          x.id === u.id
            ? { ...x, isBlocked: nextBlocked, blockedReason: nextBlocked ? 'Tạm khóa bởi Quản trị viên' : '' }
            : x
        )
      );
      await notify.success(res.message);
    } catch (err: any) {
      await notify.error(err.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className={`${CARD_CLS} p-5 space-y-4`}>
        {/* Top Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: `Tất cả (${counts.all})` },
              { id: 'user', label: `Học viên (${counts.user})` },
              { id: 'admin', label: `Admin (${counts.admin})` },
              { id: 'blocked', label: `Đang khóa (${counts.blocked})` },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setRoleFilter(f.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-black border cursor-pointer transition-colors ${
                  roleFilter === f.id
                    ? 'bg-[#0F172A] text-white border-[#0F172A]'
                    : 'bg-[#FFFDF7] text-slate-700 border-[#0F172A]/20 hover:bg-[#FEF9C3]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSearchSubmit(userSearch);
              }}
              className="flex items-center gap-1.5"
            >
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => onUserSearchChange(e.target.value)}
                  placeholder="Tìm tên hoặc Gmail..."
                  className="pl-8 pr-3 py-1.5 rounded-xl border border-[#0F172A]/25 text-xs font-semibold bg-[#FFFDF7]"
                />
              </div>
              <button
                type="submit"
                className="px-3 py-1.5 rounded-xl bg-[#FEF9C3] border border-[#0F172A] text-xs font-black cursor-pointer"
              >
                Tìm
              </button>
            </form>

            <button
              type="button"
              onClick={() => {
                setCName('');
                setCEmail('');
                setCPass(generateRandomPassword());
                setCRole('user');
                setIsCreateOpen(true);
              }}
              className="px-3.5 py-1.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white border-2 border-[#0F172A] shadow-[2px_2px_0px_#0F172A] text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Tạo Tài Khoản</span>
            </button>
          </div>
        </div>

        {/* Users Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b-2 border-[#0F172A]/15 text-[11px] text-slate-500 uppercase">
                <th className="py-2 pr-3">Tài khoản & Gmail</th>
                <th className="py-2 px-2">Streak</th>
                <th className="py-2 px-2">Từ vựng</th>
                <th className="py-2 px-2">Writing</th>
                <th className="py-2 px-2">Lịch học</th>
                <th className="py-2 px-2">Quyền & Trạng thái</th>
                <th className="py-2 pl-2 text-right">Quyền Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0F172A]/10">
              {filteredUsers.map((u) => {
                const isSelf = u.id === currentAdminId;
                return (
                  <tr key={u.id} className={`hover:bg-[#FFFDF7] ${u.isBlocked ? 'bg-rose-50/40' : ''}`}>
                    <td className="py-2.5 pr-3">
                      <p className="font-black">
                        {u.name}{' '}
                        {isSelf && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#FEF9C3] border border-[#0F172A]/20 ml-1">
                            Bạn
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-slate-500">{u.email}</p>
                    </td>
                    <td className="py-2.5 px-2 font-mono font-bold text-amber-700">
                      <span className="inline-flex items-center gap-0.5">
                        <Flame className="w-3.5 h-3.5" /> {u.streak}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 font-mono">
                      {u.stats.vocabMastered}/{u.stats.vocabTotal}
                    </td>
                    <td className="py-2.5 px-2 font-mono">
                      {u.stats.writingTotal} bài ({u.stats.avgBand || '—'})
                    </td>
                    <td className="py-2.5 px-2 font-mono">
                      {u.stats.tasksDone}/{u.stats.tasksTotal}
                    </td>
                    <td className="py-2.5 px-2 space-x-1">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black inline-block ${
                          u.role === 'admin'
                            ? 'bg-[#FFE4E6] text-[#E11D48] border border-[#E11D48]/30'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {u.role}
                      </span>
                      {u.isBlocked && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-[#0F172A] text-white inline-block">
                          Đã khóa
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pl-2 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(u)}
                          className="px-2 py-1 rounded-lg bg-[#FEF9C3] hover:bg-[#FDE047] border border-[#0F172A]/25 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                          title="Sửa tên, Gmail, quyền & streak"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Sửa</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openPasswordModal(u)}
                          className="px-2 py-1 rounded-lg bg-[#E0F2FE] hover:bg-[#BAE6FD] border border-[#0F172A]/25 text-[11px] font-black text-[#0369A1] inline-flex items-center gap-1 cursor-pointer"
                          title="Đổi / Đặt lại mật khẩu"
                        >
                          <KeyRound className="w-3 h-3" />
                          <span>Đổi MK</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openMailModal(u)}
                          className="p-1.5 rounded-lg bg-white border border-[#0F172A]/20 hover:bg-[#DCFCE7] text-emerald-700 cursor-pointer"
                          title="Gửi Gmail trực tiếp"
                        >
                          <Mail className="w-3.5 h-3.5" />
                        </button>
                        {!isSelf && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleToggleBlock(u)}
                              className={`p-1.5 rounded-lg border border-[#0F172A]/20 cursor-pointer ${
                                u.isBlocked
                                  ? 'bg-[#DCFCE7] text-emerald-700 hover:bg-[#BBF7D0]'
                                  : 'bg-white text-amber-700 hover:bg-[#FEF3C7]'
                              }`}
                              title={u.isBlocked ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}
                            >
                              {u.isBlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const ok = await notify.confirm(
                                  `Xóa vĩnh viễn tài khoản ${u.email} và toàn bộ dữ liệu học tập cá nhân của họ?`,
                                  { title: 'Xóa tài khoản', confirmText: 'Xóa vĩnh viễn', cancelText: 'Hủy' }
                                );
                                if (!ok) return;
                                await deleteAdminUser(u.id);
                                onUsersChange((prev) => prev.filter((x) => x.id !== u.id));
                                await onRefresh();
                              }}
                              className="p-1.5 rounded-lg text-[#E11D48] hover:bg-[#FFE4E6] cursor-pointer"
                              title="Xóa tài khoản"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    Không tìm thấy tài khoản nào phù hợp.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: CREATE USER */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateSubmit} className={MODAL_CARD_CLS}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-[#E11D48]" />
                <span>Tạo Tài Khoản Mới</span>
              </h3>
              <button type="button" onClick={() => setIsCreateOpen(false)} className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-black mb-1">Họ tên *</label>
                <input
                  type="text"
                  required
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  placeholder="VD: Nguyễn Văn A"
                  className="w-full px-3 py-2 rounded-xl border border-[#0F172A]/25 bg-[#FFFDF7] font-semibold"
                />
              </div>
              <div>
                <label className="block font-black mb-1">Email / Gmail đăng nhập *</label>
                <input
                  type="email"
                  required
                  value={cEmail}
                  onChange={(e) => setCEmail(e.target.value)}
                  placeholder="hocvien@gmail.com"
                  className="w-full px-3 py-2 rounded-xl border border-[#0F172A]/25 bg-[#FFFDF7] font-semibold"
                />
              </div>
              <div>
                <label className="block font-black mb-1">Mật khẩu ban đầu (≥ 6 ký tự) *</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    minLength={6}
                    value={cPass}
                    onChange={(e) => setCPass(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl border border-[#0F172A]/25 bg-[#FFFDF7] font-mono font-bold"
                  />
                  <button
                    type="button"
                    onClick={() => setCPass(generateRandomPassword())}
                    className="px-2.5 py-2 rounded-xl bg-[#FEF9C3] border border-[#0F172A]/25 font-black inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Shuffle className="w-3.5 h-3.5" /> Random
                  </button>
                </div>
              </div>
              <div>
                <label className="block font-black mb-1">Vai trò</label>
                <select
                  value={cRole}
                  onChange={(e) => setCRole(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-[#0F172A]/25 bg-[#FFFDF7] font-bold"
                >
                  <option value="user">Học viên (user)</option>
                  <option value="admin">Quản trị viên (admin)</option>
                </select>
              </div>
              <label className="flex items-center gap-2 font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={cSendMail}
                  onChange={(e) => setCSendMail(e.target.checked)}
                  className="accent-[#E11D48]"
                />
                <span>Gửi thông tin đăng nhập tới Gmail học viên</span>
              </label>
            </div>
            <button
              type="submit"
              disabled={isSavingCreate}
              className="w-full py-2.5 rounded-xl bg-[#E11D48] text-white border-2 border-[#0F172A] shadow-[3px_3px_0px_#0F172A] text-xs font-black cursor-pointer disabled:opacity-50"
            >
              {isSavingCreate ? 'Đang tạo...' : 'Tạo Tài Khoản Ngay'}
            </button>
          </form>
        </div>
      )}

      {/* MODAL 2: EDIT USER (Name, Gmail, Role, Streak) */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleEditSubmit} className={MODAL_CARD_CLS}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#E11D48]" />
                <span>Chỉnh Sửa Tài Khoản</span>
              </h3>
              <button type="button" onClick={() => setEditingUser(null)} className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-black mb-1">Họ tên *</label>
                <input
                  type="text"
                  required
                  value={eName}
                  onChange={(e) => setEName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#0F172A]/25 bg-[#FFFDF7] font-semibold"
                />
              </div>
              <div>
                <label className="block font-black mb-1">Email / Gmail đăng nhập *</label>
                <input
                  type="email"
                  required
                  value={eEmail}
                  onChange={(e) => setEEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#0F172A]/25 bg-[#FFFDF7] font-semibold"
                />
                <label className="flex items-center gap-2 mt-1.5 text-[11px] font-bold text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={eSyncReminder}
                    onChange={(e) => setESyncReminder(e.target.checked)}
                    className="accent-[#E11D48]"
                  />
                  <span>Cập nhật luôn Gmail nhận nhắc lịch tự động</span>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-black mb-1">Quyền</label>
                  <select
                    value={eRole}
                    disabled={editingUser.id === currentAdminId}
                    onChange={(e) => setERole(e.target.value as any)}
                    className="w-full px-2.5 py-2 rounded-xl border border-[#0F172A]/25 bg-[#FFFDF7] font-bold disabled:opacity-50"
                  >
                    <option value="user">user</option>
                    <option value="admin">admin</option>
                  </select>
                </div>
                <div>
                  <label className="block font-black mb-1">Chuỗi Streak (ngày)</label>
                  <input
                    type="number"
                    min={0}
                    value={eStreak}
                    onChange={(e) => setEStreak(Number(e.target.value) || 0)}
                    className="w-full px-2.5 py-2 rounded-xl border border-[#0F172A]/25 bg-[#FFFDF7] font-mono font-bold"
                  />
                </div>
              </div>
              <div>
                <label className="block font-black mb-1">Danh hiệu (Title)</label>
                <input
                  type="text"
                  value={eTitle}
                  onChange={(e) => setETitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#0F172A]/25 bg-[#FFFDF7] font-semibold"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={isSavingEdit}
              className="w-full py-2.5 rounded-xl bg-[#E11D48] text-white border-2 border-[#0F172A] shadow-[3px_3px_0px_#0F172A] text-xs font-black cursor-pointer disabled:opacity-50"
            >
              {isSavingEdit ? 'Đang lưu...' : 'Lưu Thay Đổi'}
            </button>
          </form>
        </div>
      )}

      {/* MODAL 3: RESET PASSWORD */}
      {passUser && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleResetPassSubmit} className={MODAL_CARD_CLS}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#E11D48]" />
                <span>Đổi Mật Khẩu Học Viên</span>
              </h3>
              <button type="button" onClick={() => setPassUser(null)} className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Đặt mật khẩu mới cho <strong>{passUser.name}</strong> ({passUser.email}):
            </p>
            <div className="space-y-3 text-xs">
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Nhập mật khẩu mới (≥ 6 ký tự)"
                  className="flex-1 px-3 py-2 rounded-xl border border-[#0F172A]/25 bg-[#FFFDF7] font-mono font-bold"
                />
                <button
                  type="button"
                  onClick={() => setNewPassword(generateRandomPassword())}
                  className="px-2.5 py-2 rounded-xl bg-[#FEF9C3] border border-[#0F172A]/25 font-black inline-flex items-center gap-1 cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5" /> Tạo nhanh
                </button>
              </div>
              <label className="flex items-center gap-2 font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyPassMail}
                  onChange={(e) => setNotifyPassMail(e.target.checked)}
                  className="accent-[#E11D48]"
                />
                <span>Gửi Gmail thông báo mật khẩu mới cho học viên</span>
              </label>
            </div>
            <button
              type="submit"
              disabled={isSavingPass}
              className="w-full py-2.5 rounded-xl bg-[#E11D48] text-white border-2 border-[#0F172A] shadow-[3px_3px_0px_#0F172A] text-xs font-black cursor-pointer disabled:opacity-50"
            >
              {isSavingPass ? 'Đang cập nhật...' : 'Xác Nhận Đổi Mật Khẩu'}
            </button>
          </form>
        </div>
      )}

      {/* MODAL 4: DIRECT EMAIL */}
      {mailUser && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleSendMailSubmit} className={MODAL_CARD_CLS}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#E11D48]" />
                <span>Gửi Email Tới {mailUser.name}</span>
              </h3>
              <button type="button" onClick={() => setMailUser(null)} className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <p className="text-slate-500">
                Người nhận: <strong className="text-[#0F172A]">{mailUser.email}</strong>
              </p>
              <div>
                <label className="block font-black mb-1">Tiêu đề *</label>
                <input
                  type="text"
                  required
                  value={mailSubject}
                  onChange={(e) => setMailSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#0F172A]/25 bg-[#FFFDF7] font-semibold"
                />
              </div>
              <div>
                <label className="block font-black mb-1">Nội dung tin nhắn *</label>
                <textarea
                  rows={4}
                  required
                  value={mailBody}
                  onChange={(e) => setMailBody(e.target.value)}
                  placeholder="Nhập lời nhắc, phản hồi bài viết hoặc thông báo gửi học viên..."
                  className="w-full px-3 py-2 rounded-xl border border-[#0F172A]/25 bg-[#FFFDF7]"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={isSendingMail}
              className="w-full py-2.5 rounded-xl bg-[#E11D48] text-white border-2 border-[#0F172A] shadow-[3px_3px_0px_#0F172A] text-xs font-black cursor-pointer disabled:opacity-50"
            >
              {isSendingMail ? 'Đang gửi...' : 'Gửi Email Ngay'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

