'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import {
  Plus,
  Sparkles,
  LogIn,
  LogOut,
  User as UserIcon,
  ChevronDown,
  Menu,
  Bot,
  Bell,
  Shield,
} from 'lucide-react';
import { UserProfileData } from '../lib/types';
import { AuthUser } from '../lib/authService';
import { AppTheme } from '../lib/settingsStorage';
import { ChristmasCountdownPill, SantaHatBadge } from './ChristmasAtmosphere';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  onOpenNewTaskModal: () => void;
  onOpenAiDrawer: () => void;
  onOpenEmailModal?: () => void;
  onOpenSettings?: () => void;
  onOpenNotifications?: () => void;
  unreadNotificationCount?: number;
  onOpenHelp?: () => void;
  onOpenBackground?: () => void;
  profile?: UserProfileData;
  onOpenProfile?: () => void;
  authUser?: AuthUser | null;
  onOpenAuth?: () => void;
  onLogout?: () => void;
  onOpenMobileMenu?: () => void;
  theme?: AppTheme;
  christmasMode?: boolean;
  hasUnclaimedGift?: boolean;
  onOpenChristmasWorkshop?: () => void;
  onToggleChristmasMode?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  title = 'Lịch Học Tiếng Anh',
  subtitle = 'Gencoore • Học tiếng Anh & Đặt lịch thông minh',
  onOpenNewTaskModal,
  onOpenAiDrawer,
  onOpenNotifications,
  unreadNotificationCount = 0,
  profile,
  onOpenProfile,
  authUser,
  onOpenAuth,
  onLogout,
  onOpenMobileMenu,
  theme = 'slate',
  christmasMode = true,
  hasUnclaimedGift = false,
  onOpenChristmasWorkshop,
  onToggleChristmasMode,
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isDark = theme === 'midnight';

  return (
    <header
      className={`flex items-center justify-between gap-3 pb-2.5 border-b select-none shrink-0 ${
        isDark ? 'border-white/[0.08]' : 'border-slate-200/80'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {onOpenMobileMenu && (
          <button
            onClick={onOpenMobileMenu}
            className={`md:hidden p-2 -ml-1 rounded-xl border transition-colors shrink-0 ${
              isDark
                ? 'border-white/10 text-slate-200 hover:bg-white/10'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
            aria-label="Mở menu điều hướng"
          >
            <Menu className="w-4 h-4" />
          </button>
        )}
        <div
          className={`relative md:hidden w-8 h-8 rounded-xl border p-1.5 shrink-0 flex items-center justify-center ${
            isDark ? 'bg-white/[0.08] border-white/15' : 'bg-white border-slate-200'
          }`}
        >
          {christmasMode && <SantaHatBadge className="absolute -top-2.5 -right-2 rotate-12 scale-75" />}
          <img
            src="/images/logo-mark.png"
            alt="Genncore"
            className={`block w-full h-full object-contain ${isDark ? 'brightness-0 invert' : ''}`}
          />
        </div>
        <div className="min-w-0">
          <h1
            className={`text-base sm:text-lg font-bold tracking-tight truncate ${
              isDark ? 'text-white' : 'text-slate-900'
            }`}
          >
            {title}
          </h1>
          <p className={`text-[11px] hidden lg:block truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {onToggleChristmasMode && onOpenChristmasWorkshop && (
          <ChristmasCountdownPill
            enabled={christmasMode}
            isDark={isDark}
            hasUnclaimedGift={hasUnclaimedGift}
            onOpenWorkshop={onOpenChristmasWorkshop}
            onToggleEffects={onToggleChristmasMode}
          />
        )}

        {/* Notification Center Bell */}
        <button
          type="button"
          onClick={onOpenNotifications}
          className={`relative p-2 rounded-xl border transition-colors cursor-pointer ${
            isDark
              ? 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-300'
              : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
          }`}
          title="Trung tâm Thông báo & Nhắc lịch học"
          aria-label="Thông báo lịch học"
        >
          <Bell className="w-4 h-4" />
          {unreadNotificationCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
              {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
            </span>
          )}
        </button>

        {/* Gencoore AI Trigger (Subtle secondary button) */}
        <button
          onClick={onOpenAiDrawer}
          className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
            isDark
              ? 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-200'
              : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
          }`}
          title="Mở Trợ lý Gencoore AI"
        >
          <Bot className="w-3.5 h-3.5 text-rose-500" />
          <span>AI</span>
        </button>

        {/* Primary CTA: Create Task */}
        <button
          onClick={onOpenNewTaskModal}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer shadow-xs ${
            isDark
              ? 'bg-[#1DB954] hover:bg-[#1ed760] text-[#090A0F]'
              : 'bg-[#E11D48] hover:bg-[#BE123C] text-white'
          }`}
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
          <span className="hidden sm:inline">Đặt lịch học</span>
          <span className="sm:hidden">Mới</span>
        </button>

        {/* User Account / Auth Section */}
        {authUser ? (
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className={`flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-xl border transition-colors cursor-pointer ${
                isDark
                  ? 'border-white/10 bg-white/5 hover:bg-white/10 text-slate-100'
                  : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
              }`}
              title={`Đã đăng nhập: ${authUser.name}`}
            >
              <div className="w-6 h-6 rounded-lg overflow-hidden bg-[#E11D48] text-white font-bold text-[10px] flex items-center justify-center shrink-0">
                {authUser.avatar || profile?.avatar ? (
                  <img
                    src={authUser.avatar || profile?.avatar}
                    alt={authUser.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>
                    {(authUser.name || 'GC')
                      .split(' ')
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join('')
                      .toUpperCase()}
                  </span>
                )}
              </div>
              <span className="text-xs font-semibold max-w-[84px] truncate hidden sm:inline">
                {authUser.name.split(' ')[0]}
              </span>
              <ChevronDown className="w-3 h-3 opacity-60" />
            </button>

            {isDropdownOpen && (
              <div
                className={`absolute right-0 top-full mt-2 w-52 rounded-2xl shadow-xl border p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150 space-y-0.5 ${
                  isDark
                    ? 'bg-[#12151E] border-white/15 text-slate-100'
                    : 'bg-white border-slate-200 text-slate-800'
                }`}
              >
                <div className={`px-3 py-2 border-b rounded-t-xl ${isDark ? 'border-white/10' : 'border-slate-100'}`}>
                  <p className="text-xs font-bold truncate">{authUser.name}</p>
                  <p className={`text-[11px] truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{authUser.email}</p>
                </div>

                <button
                  onClick={() => {
                    setIsDropdownOpen(false);
                    onOpenProfile?.();
                  }}
                  className={`w-full px-2.5 py-2 rounded-xl text-xs font-medium flex items-center gap-2 transition-colors text-left cursor-pointer ${
                    isDark ? 'hover:bg-white/10' : 'hover:bg-slate-100'
                  }`}
                >
                  <UserIcon className="w-3.5 h-3.5 text-slate-500" />
                  <span>Hồ sơ cá nhân</span>
                </button>

                {authUser.role === 'admin' && (
                  <Link
                    href="/admin"
                    onClick={() => setIsDropdownOpen(false)}
                    className={`w-full px-2.5 py-2 rounded-xl text-xs font-semibold text-rose-600 flex items-center gap-2 transition-colors text-left cursor-pointer ${
                      isDark ? 'hover:bg-white/10' : 'hover:bg-rose-50'
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>Trang Quản Trị</span>
                  </Link>
                )}

                <button
                  onClick={() => {
                    setIsDropdownOpen(false);
                    onLogout?.();
                  }}
                  className={`w-full px-2.5 py-2 rounded-xl text-xs font-medium text-rose-600 flex items-center gap-2 transition-colors text-left cursor-pointer ${
                    isDark ? 'hover:bg-rose-500/15' : 'hover:bg-rose-50'
                  }`}
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Đăng xuất</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <button
            onClick={onOpenAuth}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
              isDark
                ? 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-200'
                : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            <LogIn className="w-3.5 h-3.5 text-rose-500" />
            <span>Đăng nhập</span>
          </button>
        )}
      </div>
    </header>
  );
};
