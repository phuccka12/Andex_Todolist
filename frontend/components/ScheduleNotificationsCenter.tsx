'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Bell,
  BellRing,
  CheckCircle2,
  Clock,
  Mail,
  Sparkles,
  X,
  Volume2,
} from 'lucide-react';
import { TaskItem } from '../lib/types';
import { soundEngine } from '../lib/audio';

export interface StudyNotificationItem {
  id: string;
  title: string;
  message: string;
  timeRange?: string;
  kind: 'upcoming' | 'start_now' | 'test';
  createdAt: string;
  read: boolean;
}

const NOTIFIED_STORAGE_KEY = 'genncore_notified_sessions_v1';

function getTodayYmdAndDayIndex() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const todayYmd = `${yyyy}-${mm}-${dd}`;
  const dayIndex = (now.getDay() + 6) % 7; // 0 = Mon ... 6 = Sun
  const totalMinutes = now.getHours() * 60 + now.getMinutes();
  return { todayYmd, dayIndex, totalMinutes };
}

function readNotifiedKeys(): Record<string, boolean> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(NOTIFIED_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeNotifiedKey(key: string) {
  if (typeof window === 'undefined') return;
  try {
    const map = readNotifiedKeys();
    const keys = Object.keys(map);
    if (keys.length > 150) {
      delete map[keys[0]];
    }
    map[key] = true;
    localStorage.setItem(NOTIFIED_STORAGE_KEY, JSON.stringify(map));
  } catch {}
}

export function useScheduleNotifier(tasks: TaskItem[], minutesBefore = 30) {
  const [notifications, setNotifications] = useState<StudyNotificationItem[]>([]);
  const [activeToast, setActiveToast] = useState<StudyNotificationItem | null>(null);
  const [browserPermission, setBrowserPermission] = useState<NotificationPermission | 'unsupported'>('default');

  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setBrowserPermission('unsupported');
      return;
    }
    setBrowserPermission(Notification.permission);
  }, []);

  const fireDesktopAndInApp = useCallback((item: StudyNotificationItem) => {
    soundEngine.playPentatonicChime(4);
    setNotifications((prev) => [item, ...prev].slice(0, 30));
    setActiveToast(item);

    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        const n = new Notification(item.title, {
          body: item.message,
          icon: '/images/logo-mark.png',
          tag: item.id,
        });
        n.onclick = () => {
          window.focus();
          n.close();
        };
      } catch {}
    }
  }, []);

  const requestBrowserPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setBrowserPermission('unsupported');
      return 'unsupported' as const;
    }
    const perm = await Notification.requestPermission();
    setBrowserPermission(perm);
    return perm;
  }, []);

  const triggerTestNotification = useCallback(async () => {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      const perm = await Notification.requestPermission();
      setBrowserPermission(perm);
    }
    fireDesktopAndInApp({
      id: `test-${Date.now()}`,
      title: 'Gencoore Nhắc Lịch Học',
      message: 'Chuông thông báo trình duyệt & hệ thống đang hoạt động bình thường!',
      kind: 'test',
      createdAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      read: false,
    });
  }, [fireDesktopAndInApp]);

  useEffect(() => {
    if (!tasks || tasks.length === 0) return;

    const scanDueSessions = () => {
      const { todayYmd, dayIndex, totalMinutes } = getTodayYmdAndDayIndex();
      const sentMap = readNotifiedKeys();

      for (const task of tasks) {
        if (task.column === 'done' || !task.time_box?.start) continue;
        const isForToday =
          task.scheduled_date === todayYmd ||
          (!task.scheduled_date && (typeof task.day_index === 'number' ? task.day_index : 1) === dayIndex);
        if (!isForToday) continue;

        const m = task.time_box.start.match(/(\d{1,2}):(\d{2})/);
        if (!m) continue;
        const startMinutes = parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
        const diff = startMinutes - totalMinutes;

        // 1. Pre-session alert (within minutesBefore)
        if (diff > 0 && diff <= minutesBefore) {
          const dedupKey = `upcoming|${task.id}|${todayYmd}|${task.time_box.start}`;
          if (!sentMap[dedupKey]) {
            writeNotifiedKey(dedupKey);
            fireDesktopAndInApp({
              id: dedupKey,
              title: `Sắp tới giờ học (còn ${diff} phút)`,
              message: `${task.title} (${task.time_box.start} - ${task.time_box.end})`,
              timeRange: `${task.time_box.start} - ${task.time_box.end}`,
              kind: 'upcoming',
              createdAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
              read: false,
            });
          }
        }

        // 2. Exact start alert (-1 <= diff <= 0)
        if (diff >= -1 && diff <= 0) {
          const startKey = `start|${task.id}|${todayYmd}|${task.time_box.start}`;
          if (!sentMap[startKey]) {
            writeNotifiedKey(startKey);
            fireDesktopAndInApp({
              id: startKey,
              title: 'Đến giờ học rồi!',
              message: `Bắt đầu ngay: ${task.title}`,
              timeRange: `${task.time_box.start} - ${task.time_box.end}`,
              kind: 'start_now',
              createdAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
              read: false,
            });
          }
        }
      }
    };

    scanDueSessions();
    const timer = setInterval(scanDueSessions, 25000);
    return () => clearInterval(timer);
  }, [tasks, minutesBefore, fireDesktopAndInApp]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  return {
    notifications,
    unreadCount,
    activeToast,
    dismissToast: () => setActiveToast(null),
    markAllRead,
    browserPermission,
    requestBrowserPermission,
    triggerTestNotification,
  };
}

export const ScheduleAlertToast: React.FC<{
  toast: StudyNotificationItem | null;
  onDismiss: () => void;
  onOpenSchedule: () => void;
}> = ({ toast, onDismiss, onOpenSchedule }) => {
  if (!toast) return null;

  return (
    <div className="fixed top-4 right-4 z-[95] max-w-sm w-[calc(100vw-2rem)] bg-[#FFFDF7] border-2 border-[#0F172A] shadow-[4px_4px_0px_#0F172A] rounded-2xl p-3.5 flex items-center gap-2.5 animate-in slide-in-from-top-3 duration-200">
      <img
        src="/images/christmas/stickers/santa-meme-notify.png"
        alt="Santa Alert"
        className="w-16 h-20 object-contain shrink-0 -my-2 -ml-1 drop-shadow-md select-none pointer-events-none"
      />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-xs font-black text-[#0F172A]">{toast.title}</p>
        <p className="text-xs font-semibold text-slate-700 leading-snug">{toast.message}</p>
        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              onOpenSchedule();
              onDismiss();
            }}
            className="px-2.5 py-1 rounded-lg bg-[#E11D48] text-white text-[11px] font-black cursor-pointer hover:bg-[#BE123C]"
          >
            Xem Lịch Học
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="px-2 py-1 rounded-lg text-[11px] font-bold text-slate-500 hover:text-[#0F172A] cursor-pointer"
          >
            Đã hiểu
          </button>
        </div>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="p-1 text-slate-400 hover:text-[#0F172A] cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

export const NotificationCenterModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  tasks: TaskItem[];
  notifications: StudyNotificationItem[];
  browserPermission: NotificationPermission | 'unsupported';
  onRequestPermission: () => Promise<NotificationPermission | 'unsupported'>;
  onTestNotification: () => Promise<void>;
  onOpenEmailReminderSettings: () => void;
}> = ({
  isOpen,
  onClose,
  tasks,
  notifications,
  browserPermission,
  onRequestPermission,
  onTestNotification,
  onOpenEmailReminderSettings,
}) => {
  const upcomingToday = useMemo(() => {
    const { todayYmd, dayIndex, totalMinutes } = getTodayYmdAndDayIndex();
    return tasks
      .filter((t) => {
        if (t.column === 'done' || !t.time_box?.start) return false;
        const isToday =
          t.scheduled_date === todayYmd ||
          (!t.scheduled_date && (typeof t.day_index === 'number' ? t.day_index : 1) === dayIndex);
        if (!isToday) return false;
        const m = t.time_box.start.match(/(\d{1,2}):(\d{2})/);
        if (!m) return false;
        const startMins = parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
        return startMins >= totalMinutes - 5;
      })
      .sort((a, b) => (a.time_box?.start || '').localeCompare(b.time_box?.start || ''));
  }, [tasks]);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[80] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FFFDF7] rounded-3xl max-w-lg w-full p-5 sm:p-6 space-y-4 shadow-[6px_6px_0px_#0F172A] relative border-2 border-[#0F172A] text-[#0F172A] animate-in zoom-in-95 duration-150"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-xl bg-white border-2 border-[#0F172A] shadow-[2px_2px_0px_#0F172A] text-[#0F172A] hover:bg-[#FFE4E6] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 pb-3 border-b border-[#0F172A]/15">
          <div className="w-10 h-10 rounded-2xl bg-[#FEF9C3] border-2 border-[#0F172A] shadow-[2px_2px_0px_#0F172A] text-[#E11D48] flex items-center justify-center">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black">Trung Tâm Thông Báo & Gmail</h3>
            <p className="text-xs font-semibold text-slate-500">
              Nhắc lịch học tự động qua thông báo trình duyệt + Email
            </p>
          </div>
        </div>

        {/* Browser Permission + Email Shortcut Card */}
        <div className="p-3.5 rounded-2xl bg-white border border-[#0F172A]/20 space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="text-xs">
              <p className="font-black">Thông báo Trình duyệt (Windows / Chrome)</p>
              <p className="text-[11px] text-slate-500">
                {browserPermission === 'granted'
                  ? 'Đã bật — tự động bật thông báo & chuông trước giờ học 30 phút.'
                  : browserPermission === 'denied'
                  ? 'Đang bị chặn — hãy bấm biểu tượng ổ khóa trên thanh URL để cho phép Thông báo.'
                  : 'Chưa cấp quyền — bật để hiện popup ngay cả khi đang mở tab khác.'}
              </p>
            </div>
            {browserPermission === 'granted' ? (
              <span className="px-2.5 py-1 rounded-xl bg-[#DCFCE7] text-emerald-800 text-[11px] font-black inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Đã bật
              </span>
            ) : browserPermission !== 'unsupported' ? (
              <button
                type="button"
                onClick={onRequestPermission}
                className="px-3 py-1.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white border-2 border-[#0F172A] shadow-[2px_2px_0px_#0F172A] text-xs font-black cursor-pointer"
              >
                Bật thông báo ngay
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-[#0F172A]/10">
            <button
              type="button"
              onClick={onTestNotification}
              className="px-3 py-1.5 rounded-xl bg-[#FEF9C3] hover:bg-[#FDE047] border border-[#0F172A]/25 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5 text-[#E11D48]" />
              <span>Thử chuông & thông báo</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenEmailReminderSettings();
              }}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-[#FFF1F2] border border-[#0F172A]/25 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5 text-[#E11D48]" />
              <span>Cài đặt gửi qua Gmail</span>
            </button>
          </div>
        </div>

        {/* Upcoming Sessions Today */}
        <div className="space-y-2">
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
            Lịch học sắp tới hôm nay ({upcomingToday.length})
          </span>
          {upcomingToday.length === 0 ? (
            <p className="text-xs text-slate-500 bg-white p-3 rounded-xl border border-[#0F172A]/15">
              Hôm nay chưa có buổi học sắp tới nào được xếp giờ cụ thể.
            </p>
          ) : (
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
              {upcomingToday.map((t) => (
                <div
                  key={t.id}
                  className="p-2.5 rounded-xl bg-white border border-[#0F172A]/15 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Clock className="w-3.5 h-3.5 text-[#E11D48] shrink-0" />
                    <span className="font-bold truncate">{t.title}</span>
                  </div>
                  <span className="font-mono font-black text-[11px] text-[#E11D48] shrink-0">
                    {t.time_box?.start} - {t.time_box?.end}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Triggered Notifications */}
        <div className="space-y-2">
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
            Thông báo vừa kích hoạt ({notifications.length})
          </span>
          {notifications.length === 0 ? (
            <p className="text-xs text-slate-400">
              Hệ thống sẽ tự động báo chuông và hiện thông báo khi sắp đến giờ học (trước 30 phút & lúc bắt đầu).
            </p>
          ) : (
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className="p-2.5 rounded-xl bg-[#FFF1F2]/70 border border-[#E11D48]/25 space-y-0.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-black text-[#E11D48] flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      {n.title}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">{n.createdAt}</span>
                  </div>
                  <p className="font-semibold text-slate-700">{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

