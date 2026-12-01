import { authService, AuthUser } from './authService';
import { API_BASE } from './config';

export type MaterialSkill = 'writing' | 'vocab' | 'grammar' | 'listening' | 'reading' | 'general';
export type MaterialLevel = 'all' | 'foundation' | 'band_5_6' | 'band_65_plus';
export type MaterialFileType = 'pdf' | 'doc' | 'audio' | 'image' | 'link';

export interface StudyMaterialItem {
  id: string;
  title: string;
  description: string;
  skill: MaterialSkill;
  level: MaterialLevel;
  fileType: MaterialFileType;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  fileUrl: string;
  storageMode: 'cloudinary' | 'local' | 'external';
  tags: string[];
  isPublished: boolean;
  downloadCount: number;
  createdAt: string;
}

export interface AdminOverview {
  isLegacySchema?: boolean;
  users: { total: number; new7d: number };
  tasks: {
    total: number;
    done: number;
    scheduledToday: number;
    completionRate: number;
    byColumn: { draft: number; in_progress: number; editing: number; done: number };
  };
  vocab: {
    total: number;
    sharedCount: number;
    personalCount: number;
    mastered: number;
    guestCount: number;
    userCount: number;
    dueCount: number;
    totalReviews: number;
    accuracyRate: number;
    masteryRate: number;
    funnel: { unstarted: number; learning: number; familiar: number; mastered: number };
    topTopics: Array<{ topic: string; count: number; sharedCount?: number; mastered: number }>;
  };
  writing: {
    total: number;
    avgOverall: number;
    avgWordCount: number;
    task1Count: number;
    task2Count: number;
    avgCriteria: {
      taskAchievement: number;
      coherenceCohesion: number;
      lexicalResource: number;
      grammaticalRange: number;
    };
    bandDistribution: {
      below55: number;
      band55_60: number;
      band65_70: number;
      band75Plus: number;
    };
  };
  materials: { total: number; published: number; totalDownloads: number };
  reminders: { activeConfigs: number };
  activity7d: Array<{
    date: string;
    label: string;
    users: number;
    tasksDone: number;
    vocabAdded: number;
    writingCount: number;
  }>;
  topLearners: Array<{
    id: string;
    name: string;
    email: string;
    streak: number;
    vocabTotal: number;
    vocabMastered: number;
    writingCount: number;
    avgBand: number;
    tasksDone: number;
    score: number;
  }>;
  services: { mongo: boolean; smtp: boolean; cloudinary: boolean; gemini: boolean };
}

export interface AdminVocabWordDraft {
  word: string;
  phonetic?: string;
  partOfSpeech?: string;
  meaning: string;
  example?: string;
  exampleTranslation?: string;
  topic?: string;
}

export interface AdminUnifiedVocabSummary {
  totalWords: number;
  sharedWords: number;
  personalWords: number;
  guestWords: number;
  owners: Array<{
    key: string;
    userId: string | null;
    isShared: boolean;
    name: string;
    email: string;
    count: number;
  }>;
  sharedTopics: Array<{
    topic: string;
    count: number;
    level: MaterialLevel;
    sampleWords: string[];
    latestAt: string;
  }>;
  topics: Array<{ topic: string; count: number; sharedCount: number; mastered: number }>;
}

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  title?: string;
  role: 'user' | 'admin';
  isBlocked?: boolean;
  blockedReason?: string;
  avatar?: string;
  streak: number;
  createdAt: string;
  stats: {
    tasksTotal: number;
    tasksDone: number;
    vocabTotal: number;
    vocabMastered: number;
    writingTotal: number;
    avgBand: number;
    reminderEnabled: boolean;
    reminderEmail?: string;
  };
}

export interface AdminWritingInsights {
  commonWeaknesses: Array<{ category: string; count: number }>;
  recentAttempts: Array<{
    id: string;
    userName: string;
    userEmail: string;
    taskType: string;
    essayType: string;
    promptPreview: string;
    scores: {
      taskAchievement: number;
      coherenceCohesion: number;
      lexicalResource: number;
      grammaticalRange: number;
      overall: number;
    };
    createdAt: string;
  }>;
}

export interface AdminReminderSnapshot {
  smtpConfigured: boolean;
  settings: Array<{
    id: string;
    targetEmail: string;
    autoMorningBriefing: boolean;
    morningBriefingTime: string;
    autoUpcomingReminder: boolean;
    upcomingMinutesBefore: number;
    telegramEnabled: boolean;
    hasCustomSmtp: boolean;
    lastBriefingDate: string;
    updatedAt: string;
  }>;
  logs: Array<{
    id: string;
    recipient: string;
    subject: string;
    status: string;
    createdAt: string;
  }>;
}

export function resolveMaterialUrl(fileUrl: string): string {
  if (!fileUrl) return '#';
  if (fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) {
    return fileUrl;
  }
  const backendOrigin = API_BASE.replace(/\/api$/, '');
  return `${backendOrigin}${fileUrl.startsWith('/') ? '' : '/'}${fileUrl}`;
}

export async function getAdminStatus(): Promise<{
  isAdmin: boolean;
  canClaimInitialAdmin: boolean;
  adminCount: number;
  user: AuthUser;
}> {
  const res = await fetch(`${API_BASE}/admin/status`, {
    cache: 'no-store',
    headers: { ...authService.getAuthHeaders() },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    throw new Error(data.message || 'Không kiểm tra được quyền Admin.');
  }
  return data;
}

export async function claimInitialAdmin(): Promise<{ token: string; user: AuthUser }> {
  const res = await fetch(`${API_BASE}/admin/claim-initial-admin`, {
    method: 'POST',
    headers: { ...authService.getAuthHeaders() },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    throw new Error(data.message || 'Không thể kích hoạt quyền Admin.');
  }
  if (data.token) authService.setToken(data.token);
  if (data.user) authService.setCachedUser(data.user);
  return { token: data.token, user: data.user };
}

export async function fetchAdminOverview(): Promise<AdminOverview> {
  const res = await fetch(`${API_BASE}/admin/overview`, {
    cache: 'no-store',
    headers: { ...authService.getAuthHeaders() },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) throw new Error(data.message || 'Không tải được tổng quan.');
  const raw = data.overview || {};
  const isLegacySchema = !Array.isArray(raw.activity7d);

  return {
    isLegacySchema,
    users: {
      total: Number(raw.users?.total || 0),
      new7d: Number(raw.users?.new7d || 0),
    },
    tasks: {
      total: Number(raw.tasks?.total || 0),
      done: Number(raw.tasks?.done || 0),
      scheduledToday: Number(raw.tasks?.scheduledToday || 0),
      completionRate: Number(raw.tasks?.completionRate || 0),
      byColumn: {
        draft: Number(raw.tasks?.byColumn?.draft || 0),
        in_progress: Number(raw.tasks?.byColumn?.in_progress || 0),
        editing: Number(raw.tasks?.byColumn?.editing || 0),
        done: Number(raw.tasks?.byColumn?.done || 0),
      },
    },
    vocab: {
      total: Number(raw.vocab?.total || 0),
      sharedCount: Number(raw.vocab?.sharedCount || 0),
      personalCount: Number(raw.vocab?.personalCount || 0),
      mastered: Number(raw.vocab?.mastered || 0),
      guestCount: Number(raw.vocab?.guestCount || 0),
      userCount: Number(raw.vocab?.userCount || 0),
      dueCount: Number(raw.vocab?.dueCount || 0),
      totalReviews: Number(raw.vocab?.totalReviews || 0),
      accuracyRate: Number(raw.vocab?.accuracyRate || 0),
      masteryRate: Number(raw.vocab?.masteryRate || 0),
      funnel: {
        unstarted: Number(raw.vocab?.funnel?.unstarted || 0),
        learning: Number(raw.vocab?.funnel?.learning || 0),
        familiar: Number(raw.vocab?.funnel?.familiar || 0),
        mastered: Number(raw.vocab?.funnel?.mastered ?? raw.vocab?.mastered ?? 0),
      },
      topTopics: Array.isArray(raw.vocab?.topTopics) ? raw.vocab.topTopics : [],
    },
    writing: {
      total: Number(raw.writing?.total || 0),
      avgOverall: Number(raw.writing?.avgOverall || 0),
      avgWordCount: Number(raw.writing?.avgWordCount || 0),
      task1Count: Number(raw.writing?.task1Count || 0),
      task2Count: Number(raw.writing?.task2Count || 0),
      avgCriteria: {
        taskAchievement: Number(raw.writing?.avgCriteria?.taskAchievement || 0),
        coherenceCohesion: Number(raw.writing?.avgCriteria?.coherenceCohesion || 0),
        lexicalResource: Number(raw.writing?.avgCriteria?.lexicalResource || 0),
        grammaticalRange: Number(raw.writing?.avgCriteria?.grammaticalRange || 0),
      },
      bandDistribution: {
        below55: Number(raw.writing?.bandDistribution?.below55 || 0),
        band55_60: Number(raw.writing?.bandDistribution?.band55_60 || 0),
        band65_70: Number(raw.writing?.bandDistribution?.band65_70 || 0),
        band75Plus: Number(raw.writing?.bandDistribution?.band75Plus || 0),
      },
    },
    materials: {
      total: Number(raw.materials?.total || 0),
      published: Number(raw.materials?.published || 0),
      totalDownloads: Number(raw.materials?.totalDownloads || 0),
    },
    reminders: {
      activeConfigs: Number(raw.reminders?.activeConfigs || 0),
    },
    activity7d: Array.isArray(raw.activity7d) ? raw.activity7d : [],
    topLearners: Array.isArray(raw.topLearners) ? raw.topLearners : [],
    services: {
      mongo: Boolean(raw.services?.mongo),
      smtp: Boolean(raw.services?.smtp),
      cloudinary: Boolean(raw.services?.cloudinary),
      gemini: Boolean(raw.services?.gemini),
    },
  };
}

export async function fetchAdminUsers(query = '', filter: 'all' | 'admin' | 'user' | 'blocked' = 'all'): Promise<AdminUserRow[]> {
  const params = new URLSearchParams();
  if (query.trim()) params.set('q', query.trim());
  if (filter !== 'all') params.set('filter', filter);
  const qs = params.toString() ? `?${params.toString()}` : '';
  const res = await fetch(`${API_BASE}/admin/users${qs}`, {
    cache: 'no-store',
    headers: { ...authService.getAuthHeaders() },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) throw new Error(data.message || 'Không tải được danh sách học viên.');
  return data.users || [];
}

export async function createAdminUser(payload: {
  name: string;
  email: string;
  password: string;
  role: 'user' | 'admin';
  sendWelcomeEmail?: boolean;
}): Promise<{ user: AdminUserRow; message: string }> {
  const res = await fetch(`${API_BASE}/admin/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authService.getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) throw new Error(data.message || 'Không tạo được tài khoản.');
  return { user: data.user, message: data.message || '' };
}

export async function updateAdminUser(
  userId: string,
  payload: {
    name?: string;
    email?: string;
    role?: 'user' | 'admin';
    title?: string;
    streak?: number;
    syncReminderEmail?: boolean;
  }
): Promise<{ user: AuthUser; message: string }> {
  const res = await fetch(`${API_BASE}/admin/users/${userId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...authService.getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) throw new Error(data.message || 'Không cập nhật được thông tin.');
  return { user: data.user, message: data.message || '' };
}

export async function resetAdminUserPassword(
  userId: string,
  payload: { newPassword: string; notifyByEmail?: boolean }
): Promise<{ message: string }> {
  const res = await fetch(`${API_BASE}/admin/users/${userId}/password`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...authService.getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) throw new Error(data.message || 'Không đặt lại được mật khẩu.');
  return { message: data.message || '' };
}

export async function toggleAdminUserBlock(
  userId: string,
  payload: { isBlocked: boolean; blockedReason?: string }
): Promise<{ user: AuthUser; message: string }> {
  const res = await fetch(`${API_BASE}/admin/users/${userId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...authService.getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) throw new Error(data.message || 'Không cập nhật được trạng thái khóa.');
  return { user: data.user, message: data.message || '' };
}

export async function sendAdminUserEmail(
  userId: string,
  payload: { subject: string; bodyText: string }
): Promise<{ message: string; isRealEmailSent: boolean }> {
  const res = await fetch(`${API_BASE}/admin/users/${userId}/send-email`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authService.getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) throw new Error(data.message || 'Không gửi được email.');
  return { message: data.message || '', isRealEmailSent: Boolean(data.isRealEmailSent) };
}

export async function updateUserRole(userId: string, role: 'user' | 'admin') {
  const res = await fetch(`${API_BASE}/admin/users/${userId}/role`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...authService.getAuthHeaders(),
    },
    body: JSON.stringify({ role }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) throw new Error(data.message || 'Không đổi được quyền.');
  return data.user;
}

export async function deleteAdminUser(userId: string) {
  const res = await fetch(`${API_BASE}/admin/users/${userId}`, {
    method: 'DELETE',
    headers: { ...authService.getAuthHeaders() },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) throw new Error(data.message || 'Không xóa được tài khoản.');
  return data;
}

export async function fetchAdminMaterials(): Promise<StudyMaterialItem[]> {
  const res = await fetch(`${API_BASE}/admin/materials`, {
    cache: 'no-store',
    headers: { ...authService.getAuthHeaders() },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) throw new Error(data.message || 'Không tải được tài liệu.');
  return data.items || [];
}

export async function uploadAdminMaterial(payload: {
  title: string;
  description: string;
  skill: MaterialSkill;
  level: MaterialLevel;
  fileType?: MaterialFileType;
  externalUrl?: string;
  fileBase64?: string;
  fileName?: string;
  mimeType?: string;
  tags?: string;
  isPublished?: boolean;
}): Promise<StudyMaterialItem> {
  const res = await fetch(`${API_BASE}/admin/materials`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authService.getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) throw new Error(data.message || 'Lỗi upload tài liệu.');
  return data.item;
}

export async function updateAdminMaterial(
  id: string,
  updates: Partial<Pick<StudyMaterialItem, 'title' | 'description' | 'skill' | 'level' | 'isPublished'>>
): Promise<StudyMaterialItem> {
  const res = await fetch(`${API_BASE}/admin/materials/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...authService.getAuthHeaders(),
    },
    body: JSON.stringify(updates),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) throw new Error(data.message || 'Không cập nhật được tài liệu.');
  return data.item;
}

export async function deleteAdminMaterial(id: string) {
  const res = await fetch(`${API_BASE}/admin/materials/${id}`, {
    method: 'DELETE',
    headers: { ...authService.getAuthHeaders() },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) throw new Error(data.message || 'Không xóa được tài liệu.');
  return data;
}

export async function fetchAdminWritingInsights(): Promise<AdminWritingInsights> {
  const res = await fetch(`${API_BASE}/admin/writing-insights`, {
    cache: 'no-store',
    headers: { ...authService.getAuthHeaders() },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) throw new Error(data.message || 'Không tải được phân tích Writing.');
  return {
    commonWeaknesses: data.commonWeaknesses || [],
    recentAttempts: data.recentAttempts || [],
  };
}

export async function fetchAdminReminders(): Promise<AdminReminderSnapshot> {
  const res = await fetch(`${API_BASE}/admin/reminders`, {
    cache: 'no-store',
    headers: { ...authService.getAuthHeaders() },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) throw new Error(data.message || 'Không tải được trạng thái nhắc lịch.');
  return {
    smtpConfigured: Boolean(data.smtpConfigured),
    settings: data.settings || [],
    logs: data.logs || [],
  };
}

export async function fetchPublishedMaterials(filters?: {
  skill?: string;
  level?: string;
  q?: string;
}): Promise<StudyMaterialItem[]> {
  const params = new URLSearchParams();
  if (filters?.skill && filters.skill !== 'all') params.set('skill', filters.skill);
  if (filters?.level && filters.level !== 'all') params.set('level', filters.level);
  if (filters?.q?.trim()) params.set('q', filters.q.trim());
  const qs = params.toString() ? `?${params.toString()}` : '';

  const res = await fetch(`${API_BASE}/materials${qs}`, {
    cache: 'no-store',
    headers: { ...authService.getAuthHeaders() },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) return [];
  return data.items || [];
}

export async function trackMaterialDownload(id: string): Promise<number | null> {
  try {
    const res = await fetch(`${API_BASE}/materials/${id}/download`, { method: 'POST' });
    const data = await res.json().catch(() => ({}));
    return typeof data.downloadCount === 'number' ? data.downloadCount : null;
  } catch {
    return null;
  }
}

export async function fetchAdminVocabSummary(): Promise<AdminUnifiedVocabSummary> {
  const res = await fetch(`${API_BASE}/admin/vocab`, {
    cache: 'no-store',
    headers: { ...authService.getAuthHeaders() },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) throw new Error(data.message || 'Không tải được kho từ vựng.');
  return (
    data.summary || {
      totalWords: 0,
      sharedWords: 0,
      personalWords: 0,
      guestWords: 0,
      owners: [],
      sharedTopics: [],
      topics: [],
    }
  );
}

export async function uploadAdminVocab(payload: {
  topic: string;
  level: MaterialLevel;
  words: AdminVocabWordDraft[];
  scope: 'shared' | 'user';
  targetUserId?: string;
}): Promise<{
  insertedCount: number;
  skippedCount: number;
  topicsCreated: Array<{ topic: string; count: number }>;
  scope: 'shared' | 'user';
}> {
  const res = await fetch(`${API_BASE}/admin/vocab/upload`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authService.getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) throw new Error(data.message || 'Lỗi tải từ vựng lên.');
  return {
    insertedCount: Number(data.insertedCount || 0),
    skippedCount: Number(data.skippedCount || 0),
    topicsCreated: Array.isArray(data.topicsCreated) ? data.topicsCreated : [],
    scope: data.scope === 'user' ? 'user' : 'shared',
  };
}

export async function assignGuestVocab(payload: {
  mode: 'user' | 'shared';
  targetUserId?: string;
}): Promise<{ modifiedCount: number; message: string }> {
  const res = await fetch(`${API_BASE}/admin/vocab/assign-guest`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authService.getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) throw new Error(data.message || 'Không đồng bộ được từ vựng.');
  return { modifiedCount: data.modifiedCount || 0, message: data.message || '' };
}

export async function clearAdminVocabScope(params: {
  scope: 'shared_topic' | 'shared_all' | 'guest' | 'user' | 'topic' | 'all';
  userId?: string;
  topic?: string;
}): Promise<{ deletedCount: number; message: string }> {
  const qs = new URLSearchParams({ scope: params.scope });
  if (params.userId) qs.set('userId', params.userId);
  if (params.topic) qs.set('topic', params.topic);
  const res = await fetch(`${API_BASE}/admin/vocab/clear?${qs.toString()}`, {
    method: 'DELETE',
    headers: { ...authService.getAuthHeaders() },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) throw new Error(data.message || 'Không xóa được từ vựng.');
  return { deletedCount: data.deletedCount || 0, message: data.message || '' };
}

