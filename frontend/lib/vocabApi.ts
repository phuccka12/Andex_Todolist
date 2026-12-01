import { authService } from './authService';
import { API_BASE } from './config';
import { getStoredSettings } from './settingsStorage';

export interface VocabItem {
  id: string;
  userId?: string;
  isShared?: boolean;
  word: string;
  phonetic?: string;
  partOfSpeech?: string;
  meaning: string;
  example?: string;
  exampleTranslation?: string;
  topic: string;
  isSaved?: boolean;
  srsLevel: number; // 0..5
  nextReviewAt: string;
  lastReviewedAt?: string | null;
  reviewCount: number;
  correctCount: number;
  createdAt?: string;
}

export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';

export interface ExtractedVocabDraft {
  word: string;
  phonetic: string;
  partOfSpeech: string;
  meaning: string;
  example: string;
  exampleTranslation: string;
  topic: string;
  selected?: boolean;
}

export interface SentenceCheckResult {
  isCorrect: boolean;
  score: number;
  feedbackVi: string;
  correctedSentence: string;
  naturalTranslationVi: string;
}

export type DictionaryCategory = 'auto' | 'word' | 'modal_verb' | 'idiom' | 'phrasal_verb';

export interface DictionaryEntry {
  found?: boolean;
  term: string;
  category: 'word' | 'modal_verb' | 'idiom' | 'phrasal_verb';
  phonetic: string;
  partOfSpeech: string;
  shortMeaningVi: string;
  detailedExplanationVi: string;
  grammarFormula: string;
  usageNotesVi: string;
  synonyms: string[];
  antonyms: string[];
  examples: Array<{ en: string; vi: string }>;
  suggestedTopic: string;
  notFoundReasonVi?: string;
  suggestions?: string[];
}

export interface TutorChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  imageUrl?: string;
  primaryMode?: 'en_chat' | 'vi_explain';
  replyEn?: string;
  explanationVi?: string;
  bonusVocab?: {
    word: string;
    phonetic?: string;
    meaning: string;
    topic?: string;
  } | null;
}

export interface TutorChatResponse {
  primaryMode?: 'en_chat' | 'vi_explain';
  replyEn: string;
  explanationVi: string;
  visionUsed?: boolean;
  bonusVocab: {
    word: string;
    phonetic?: string;
    meaning: string;
    topic?: string;
  } | null;
}

const LEGACY_VOCAB_CACHE_KEY = 'gencoore_cached_vocab_v1';
const VOCAB_CACHE_PREFIX = 'gencoore_cached_vocab_v2_';
const VOCAB_DECK_POS_PREFIX = 'gencoore_vocab_deck_pos_v1_';

const vocabMemoryCache = new Map<string, VocabItem[]>();
const vocabInFlightFetch = new Map<string, Promise<VocabItem[]>>();
const deckPosMemoryCache = new Map<string, Record<string, number>>();

const TOPIC_KEYWORD_RULES: Array<{ topic: string; keywords: string[] }> = [
  {
    topic: 'IT & Tech',
    keywords: [
      'code', 'coding', 'software', 'server', 'database', 'api', 'deploy', 'bug', 'algorithm',
      'framework', 'frontend', 'backend', 'cloud', 'network', 'cyber', 'security', 'encrypt',
      'debug', 'compile', 'latency', 'cache', 'query', 'interface', 'system', 'hardware',
      'lập trình', 'phần mềm', 'dữ liệu', 'máy chủ', 'thuật toán', 'bảo mật', 'hệ thống', 'mạng',
    ],
  },
  {
    topic: 'Kinh doanh',
    keywords: [
      'business', 'company', 'client', 'customer', 'deadline', 'meeting', 'strategy', 'startup',
      'negotiate', 'negotiation', 'contract', 'marketing', 'brand', 'sales', 'product', 'launch',
      'workflow', 'streamline', 'manage', 'leadership', 'stakeholder', 'enterprise', 'pitch',
      'kinh doanh', 'khách hàng', 'chiến lược', 'hợp đồng', 'họp', 'thương lượng', 'lãnh đạo', 'dự án',
    ],
  },
  {
    topic: 'Tài chính',
    keywords: [
      'finance', 'financial', 'invest', 'investment', 'stock', 'market', 'budget', 'revenue',
      'profit', 'loss', 'inflation', 'debt', 'asset', 'equity', 'tax', 'bank', 'interest',
      'tài chính', 'đầu tư', 'ngân sách', 'doanh thu', 'lợi nhuận', 'lạm phát', 'cổ phiếu', 'thuế',
    ],
  },
  {
    topic: 'Cảm xúc & Tâm lý',
    keywords: [
      'resilient', 'resilience', 'empathy', 'anxious', 'anxiety', 'burnout', 'stress', 'calm',
      'grateful', 'gratitude', 'mindset', 'emotion', 'confidence', 'overwhelm', 'procrastinate',
      'motivation', 'inspire', 'frustrated', 'peaceful', 'nostalgic', 'optimistic',
      'kiên cường', 'đồng cảm', 'lo âu', 'căng thẳng', 'trì hoãn', 'biết ơn', 'tâm lý', 'cảm xúc', 'tự tin',
    ],
  },
  {
    topic: 'Sức khỏe',
    keywords: [
      'health', 'healthy', 'workout', 'exercise', 'nutrition', 'diet', 'sleep', 'fatigue',
      'therapy', 'medicine', 'doctor', 'hospital', 'immune', 'vitamin', 'fitness', 'yoga',
      'sức khỏe', 'dinh dưỡng', 'tập luyện', 'giấc ngủ', 'bệnh', 'bác sĩ', 'thể chất',
    ],
  },
  {
    topic: 'Du lịch',
    keywords: [
      'travel', 'trip', 'itinerary', 'flight', 'airport', 'hotel', 'luggage', 'passport',
      'visa', 'destination', 'tour', 'tourist', 'embark', 'journey', 'commute', 'cruise',
      'du lịch', 'chuyến bay', 'hành trình', 'khách sạn', 'hộ chiếu', 'hành lý', 'điểm đến',
    ],
  },
  {
    topic: 'IELTS & Học thuật',
    keywords: [
      'mitigate', 'exacerbate', 'ubiquitous', 'paradigm', 'empirical', 'sustainable', 'phenomenon',
      'hypothesis', 'methodology', 'significant', 'fluctuate', 'consequently', 'ambiguous',
      'eloquent', 'comprehensive', 'preliminary', 'curriculum', 'dissertation', 'research',
      'học thuật', 'nghiên cứu', 'giảm thiểu', 'trầm trọng', 'phổ biến', 'bền vững', 'giả thuyết', 'luận văn',
    ],
  },
  {
    topic: 'Giao tiếp',
    keywords: [
      'greet', 'apologize', 'compliment', 'persuade', 'fluent', 'conversation', 'discuss',
      'clarify', 'respond', 'feedback', 'polite', 'casual', 'colleague', 'acquaintance',
      'giao tiếp', 'xin lỗi', 'khen ngợi', 'thuyết phục', 'trò chuyện', 'phản hồi', 'lịch sự',
    ],
  },
];

export function classifyTopicByKeywords(
  word: string,
  meaning = '',
  example = '',
  requestedTopic?: string
): string {
  const cleanReq = (requestedTopic || '').trim();
  if (cleanReq && !['chung', 'tự động', 'auto'].includes(cleanReq.toLowerCase())) {
    return cleanReq;
  }

  const haystack = `${word} ${meaning} ${example}`.toLowerCase();
  let bestTopic = 'Đời sống';
  let bestScore = 0;

  for (const rule of TOPIC_KEYWORD_RULES) {
    let score = 0;
    for (const kw of rule.keywords) {
      if (haystack.includes(kw)) {
        score += kw.includes(' ') ? 2 : 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestTopic = rule.topic;
    }
  }

  return bestTopic;
}

function resolveVocabUserKey(explicitUserId?: string): string {
  if (explicitUserId) return explicitUserId;
  if (typeof window === 'undefined') return 'guest';
  const token = authService.getToken();
  if (!token) return 'guest';
  const cachedUser = authService.getCachedUser();
  return cachedUser?.id || 'authed_default';
}

function readCachedVocab(userId?: string): VocabItem[] {
  const userKey = resolveVocabUserKey(userId);
  const mem = vocabMemoryCache.get(userKey);
  if (mem) return mem;

  if (typeof window === 'undefined') return [];
  try {
    const scopedRaw = localStorage.getItem(`${VOCAB_CACHE_PREFIX}${userKey}`);
    if (scopedRaw) {
      const parsed = JSON.parse(scopedRaw);
      if (Array.isArray(parsed)) {
        vocabMemoryCache.set(userKey, parsed);
        return parsed;
      }
    }
    // Migrate legacy cache only for guest mode so signed-in user IDs never cross-contaminate
    if (userKey === 'guest') {
      const legacyRaw = localStorage.getItem(LEGACY_VOCAB_CACHE_KEY);
      const parsed = legacyRaw ? JSON.parse(legacyRaw) : [];
      if (Array.isArray(parsed) && parsed.length > 0) {
        vocabMemoryCache.set(userKey, parsed);
        return parsed;
      }
    }
  } catch {}
  return [];
}

function writeCachedVocab(list: VocabItem[], userId?: string) {
  const userKey = resolveVocabUserKey(userId);
  vocabMemoryCache.set(userKey, list);
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${VOCAB_CACHE_PREFIX}${userKey}`, JSON.stringify(list));
  } catch {}
}

export function getCachedVocab(userId?: string): VocabItem[] {
  return readCachedVocab(userId);
}

export function getVocabDeckPosition(topic: string, userId?: string): number {
  const userKey = resolveVocabUserKey(userId);
  let map = deckPosMemoryCache.get(userKey);
  if (!map && typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(`${VOCAB_DECK_POS_PREFIX}${userKey}`);
      const parsed = raw ? JSON.parse(raw) : {};
      if (parsed && typeof parsed === 'object') {
        map = parsed;
        deckPosMemoryCache.set(userKey, parsed);
      }
    } catch {}
  }
  const val = map?.[topic];
  return typeof val === 'number' && val >= 0 ? val : 0;
}

export function saveVocabDeckPosition(topic: string, index: number, userId?: string): void {
  if (!topic) return;
  const userKey = resolveVocabUserKey(userId);
  const current = deckPosMemoryCache.get(userKey) || {};
  const next = { ...current, [topic]: Math.max(0, Math.floor(index)) };
  deckPosMemoryCache.set(userKey, next);
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${VOCAB_DECK_POS_PREFIX}${userKey}`, JSON.stringify(next));
  } catch {}
}

export function computeOptimisticReview(target: VocabItem, rating: ReviewRating): VocabItem {
  const now = new Date();
  const intervals = [1, 3, 7, 14, 30, 60];
  let nextLevel = target.srsLevel || 0;
  const nextDate = new Date(now);

  if (rating === 'again') {
    nextLevel = 0;
    nextDate.setMinutes(nextDate.getMinutes() + 5);
  } else if (rating === 'hard') {
    nextLevel = Math.max(1, nextLevel);
    nextDate.setDate(nextDate.getDate() + 1);
  } else if (rating === 'good') {
    nextLevel = Math.min(5, nextLevel + 1);
    nextDate.setDate(nextDate.getDate() + (intervals[Math.max(0, nextLevel - 1)] || 1));
  } else {
    nextLevel = Math.min(5, nextLevel + 2);
    nextDate.setDate(nextDate.getDate() + (intervals[Math.max(0, nextLevel - 1)] || 3));
  }

  return {
    ...target,
    srsLevel: nextLevel,
    nextReviewAt: nextDate.toISOString(),
    lastReviewedAt: now.toISOString(),
    reviewCount: (target.reviewCount || 0) + 1,
    correctCount:
      rating === 'good' || rating === 'easy'
        ? (target.correctCount || 0) + 1
        : target.correctCount || 0,
  };
}

export async function fetchVocab(userId?: string): Promise<VocabItem[]> {
  const userKey = resolveVocabUserKey(userId);
  if (!authService.getToken()) {
    return readCachedVocab(userKey);
  }

  const existing = vocabInFlightFetch.get(userKey);
  if (existing) return existing;

  const request = (async () => {
    try {
      const res = await fetch(`${API_BASE}/vocab`, {
        cache: 'no-store',
        headers: { ...authService.getAuthHeaders() },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (Array.isArray(data)) {
        writeCachedVocab(data, userKey);
        return data;
      }
      return readCachedVocab(userKey);
    } catch {
      return readCachedVocab(userKey);
    } finally {
      vocabInFlightFetch.delete(userKey);
    }
  })();

  vocabInFlightFetch.set(userKey, request);
  return request;
}

export async function createVocab(payload: Partial<VocabItem>): Promise<VocabItem> {
  const createLocally = (): VocabItem => {
    const cached = readCachedVocab();
    const cleanWord = payload.word?.trim() || '';
    const dup = cached.some((w) => w.word.toLowerCase() === cleanWord.toLowerCase());
    if (dup) {
      throw new Error(`Từ "${cleanWord}" đã có trong kho từ vựng của bạn.`);
    }

    const localItem: VocabItem = {
      id: `local-vocab-${Date.now()}`,
      word: cleanWord,
      phonetic: payload.phonetic?.trim() || '',
      partOfSpeech: payload.partOfSpeech?.trim() || '',
      meaning: payload.meaning?.trim() || '',
      example: payload.example?.trim() || '',
      exampleTranslation: payload.exampleTranslation?.trim() || '',
      topic: classifyTopicByKeywords(
        cleanWord,
        payload.meaning || '',
        payload.example || '',
        payload.topic
      ),
      isSaved: Boolean(payload.isSaved),
      srsLevel: 0,
      nextReviewAt: new Date().toISOString(),
      reviewCount: 0,
      correctCount: 0,
    };
    writeCachedVocab([localItem, ...cached]);
    return localItem;
  };

  if (!authService.getToken()) {
    return createLocally();
  }

  const res = await fetch(`${API_BASE}/vocab`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authService.getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });

  if (res.status === 400) {
    const errJson = await res.json().catch(() => ({}));
    throw new Error(errJson.error || 'Dữ liệu từ vựng không hợp lệ.');
  }
  if (!res.ok) {
    return createLocally();
  }

  const created = await res.json();
  const cached = readCachedVocab();
  writeCachedVocab([created, ...cached]);
  return created;
}

export async function bulkCreateVocab(
  words: Partial<VocabItem>[]
): Promise<{ insertedCount: number; skippedCount: number; words: VocabItem[] }> {
  const bulkLocally = () => {
    const cached = readCachedVocab();
    const existingSet = new Set(cached.map((w) => w.word.toLowerCase()));
    const added: VocabItem[] = [];
    let skippedCount = 0;

    for (const item of words) {
      const cleanWord = item.word?.trim();
      const cleanMeaning = item.meaning?.trim();
      if (!cleanWord || !cleanMeaning || existingSet.has(cleanWord.toLowerCase())) {
        skippedCount++;
        continue;
      }
      existingSet.add(cleanWord.toLowerCase());
      added.push({
        id: `local-vocab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        word: cleanWord,
        phonetic: item.phonetic || '',
        partOfSpeech: item.partOfSpeech || '',
        meaning: cleanMeaning,
        example: item.example || '',
        exampleTranslation: item.exampleTranslation || '',
        topic: classifyTopicByKeywords(cleanWord, cleanMeaning, item.example || '', item.topic),
        srsLevel: 0,
        nextReviewAt: new Date().toISOString(),
        reviewCount: 0,
        correctCount: 0,
      });
    }

    writeCachedVocab([...added, ...cached]);
    return { insertedCount: added.length, skippedCount, words: added };
  };

  if (!authService.getToken()) {
    return bulkLocally();
  }

  try {
    const res = await fetch(`${API_BASE}/vocab/bulk`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authService.getAuthHeaders(),
      },
      body: JSON.stringify({ words }),
    });
    if (!res.ok) throw new Error('Bulk insert failed');
    const data = await res.json();
    if (Array.isArray(data.words)) {
      const cached = readCachedVocab();
      writeCachedVocab([...data.words, ...cached]);
    }
    return data;
  } catch {
    return bulkLocally();
  }
}

async function fetchWithTimeout(url: string, options: RequestInit, timeoutMs: number = 30000): Promise<Response> {
  const controller = new AbortController();
  const handle = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      throw new Error(`Máy chủ AI phản hồi quá lâu (hơn ${Math.round(timeoutMs / 1000)}s). Bạn bấm thử lại nhé!`);
    }
    throw err;
  } finally {
    clearTimeout(handle);
  }
}

export async function aiExtractVocab(payload: {
  text?: string;
  imageBase64?: string;
  mimeType?: string;
  topic?: string;
}): Promise<ExtractedVocabDraft[]> {
  const timeoutMs = payload.imageBase64 ? 45000 : 28000;
  const res = await fetchWithTimeout(`${API_BASE}/vocab/ai-extract`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authService.getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  }, timeoutMs);
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Không thể tự động trích xuất từ vựng.');
  }
  return Array.isArray(data.words)
    ? data.words.map((w: ExtractedVocabDraft) => ({ ...w, selected: true }))
    : [];
}

export async function checkVocabSentence(payload: {
  word: string;
  meaning?: string;
  partOfSpeech?: string;
  userSentence: string;
}): Promise<SentenceCheckResult> {
  const res = await fetchWithTimeout(`${API_BASE}/vocab/check-sentence`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authService.getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  }, 25000);
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Chưa thể chấm câu lúc này.');
  }
  return {
    isCorrect: Boolean(data.isCorrect),
    score: Number(data.score) || 7,
    feedbackVi: data.feedbackVi || '',
    correctedSentence: data.correctedSentence || payload.userSentence,
    naturalTranslationVi: data.naturalTranslationVi || '',
  };
}

const DICT_CACHE_KEY = 'genncore_dict_cache_v2';

export async function lookupDictionary(payload: {
  query: string;
  category?: DictionaryCategory;
}): Promise<DictionaryEntry> {
  const normalizedQuery = payload.query.trim().replace(/\s+/g, ' ');
  const cacheKey = `${payload.category || 'auto'}|${normalizedQuery.toLowerCase()}`;
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(DICT_CACHE_KEY);
      const map: Record<string, DictionaryEntry> = raw ? JSON.parse(raw) : {};
      const cached = map[cacheKey];
      if (cached && cached.found !== false && cached.term && cached.shortMeaningVi) {
        return {
          ...cached,
          found: true,
          synonyms: Array.isArray(cached.synonyms) ? cached.synonyms : [],
          antonyms: Array.isArray(cached.antonyms) ? cached.antonyms : [],
          examples: Array.isArray(cached.examples) ? cached.examples : [],
          suggestions: Array.isArray(cached.suggestions) ? cached.suggestions : [],
        };
      }
    } catch {}
  }

  const res = await fetchWithTimeout(`${API_BASE}/vocab/dictionary`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authService.getAuthHeaders(),
    },
    body: JSON.stringify({ ...payload, query: normalizedQuery }),
  }, 25000);
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success || !data.entry) {
    throw new Error(data.error || 'Không thể tra cứu từ điển lúc này.');
  }

  const isFound = data.entry.found !== false;
  const normalizedEntry: DictionaryEntry = {
    found: isFound,
    term: String(data.entry.term || normalizedQuery).trim(),
    category: data.entry.category || payload.category || 'word',
    phonetic: String(data.entry.phonetic || '').trim(),
    partOfSpeech: String(data.entry.partOfSpeech || '').trim(),
    shortMeaningVi: isFound
      ? String(data.entry.shortMeaningVi || '').trim() || String(data.entry.detailedExplanationVi || '').trim()
      : '',
    detailedExplanationVi: String(data.entry.detailedExplanationVi || '').trim(),
    grammarFormula: String(data.entry.grammarFormula || '').trim(),
    usageNotesVi: String(data.entry.usageNotesVi || '').trim(),
    synonyms: Array.isArray(data.entry.synonyms) ? data.entry.synonyms : [],
    antonyms: Array.isArray(data.entry.antonyms) ? data.entry.antonyms : [],
    examples: Array.isArray(data.entry.examples) ? data.entry.examples : [],
    suggestedTopic: String(data.entry.suggestedTopic || 'Đời sống').trim(),
    notFoundReasonVi: String(data.entry.notFoundReasonVi || '').trim(),
    suggestions: Array.isArray(data.entry.suggestions) ? data.entry.suggestions : [],
  };

  if (typeof window !== 'undefined' && isFound && normalizedEntry.term && normalizedEntry.shortMeaningVi) {
    try {
      const raw = localStorage.getItem(DICT_CACHE_KEY);
      const map: Record<string, DictionaryEntry> = raw ? JSON.parse(raw) : {};
      const keys = Object.keys(map);
      if (keys.length >= 100) {
        delete map[keys[0]];
      }
      map[cacheKey] = normalizedEntry;
      localStorage.setItem(DICT_CACHE_KEY, JSON.stringify(map));
    } catch {}
  }

  return normalizedEntry;
}

export async function sendEnglishTutorMessage(payload: {
  message?: string;
  imageBase64?: string;
  mimeType?: string;
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
  activeWord?: { word: string; meaning?: string; partOfSpeech?: string } | null;
}): Promise<TutorChatResponse> {
  const res = await fetchWithTimeout(
    `${API_BASE}/vocab/tutor-chat`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authService.getAuthHeaders(),
      },
      body: JSON.stringify(payload),
    },
    payload.imageBase64 ? 36000 : 28000
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    if (res.status === 404) {
      throw new Error('Server chưa cập nhật tính năng Gia sư AI (404). Hãy git push để Render deploy bản mới.');
    }
    throw new Error(data.error || `Gia sư AI chưa phản hồi được (HTTP ${res.status}).`);
  }
  return {
    primaryMode: data.primaryMode === 'en_chat' ? 'en_chat' : 'vi_explain',
    replyEn: data.replyEn || '',
    explanationVi: data.explanationVi || '',
    visionUsed: Boolean(data.visionUsed),
    bonusVocab: data.bonusVocab || null,
  };
}

export async function reviewVocab(
  id: string,
  rating: ReviewRating,
  userId?: string
): Promise<VocabItem> {
  const reviewLocally = (): VocabItem => {
    const cached = readCachedVocab(userId);
    const target = cached.find((w) => w.id === id);
    if (!target) throw new Error('Word not found');

    const updated = computeOptimisticReview(target, rating);
    writeCachedVocab(
      cached.map((w) => (w.id === id ? updated : w)),
      userId
    );
    return updated;
  };

  if (!authService.getToken() || id.startsWith('local-vocab-')) {
    return reviewLocally();
  }

  try {
    const res = await fetch(`${API_BASE}/vocab/${id}/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authService.getAuthHeaders(),
      },
      body: JSON.stringify({ rating }),
    });
    if (!res.ok) throw new Error('Review failed');
    const updated = await res.json();
    const cached = readCachedVocab(userId);
    writeCachedVocab(
      cached.map((w) => (w.id === updated.id ? updated : w)),
      userId
    );
    return updated;
  } catch {
    return reviewLocally();
  }
}

export async function updateVocab(id: string, updates: Partial<VocabItem>): Promise<VocabItem> {
  const updateLocally = (): VocabItem => {
    const cached = readCachedVocab();
    let updatedItem: VocabItem | null = null;
    const next = cached.map((w) => {
      if (w.id === id) {
        updatedItem = { ...w, ...updates };
        return updatedItem;
      }
      return w;
    });
    writeCachedVocab(next);
    if (!updatedItem) throw new Error('Không tìm thấy từ vựng.');
    return updatedItem;
  };

  if (!authService.getToken() || id.startsWith('local-vocab-')) {
    return updateLocally();
  }

  try {
    const res = await fetch(`${API_BASE}/vocab/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...authService.getAuthHeaders(),
      },
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error('Update vocab failed');
    const updated = await res.json();
    const cached = readCachedVocab();
    writeCachedVocab(cached.map((w) => (w.id === updated.id ? updated : w)));
    return updated;
  } catch {
    return updateLocally();
  }
}

export async function deleteVocab(id: string): Promise<boolean> {
  const cached = readCachedVocab();
  writeCachedVocab(cached.filter((w) => w.id !== id));

  if (!authService.getToken() || id.startsWith('local-vocab-')) {
    return true;
  }

  try {
    const res = await fetch(`${API_BASE}/vocab/${id}`, {
      method: 'DELETE',
      headers: { ...authService.getAuthHeaders() },
    });
    return res.ok;
  } catch {
    return true;
  }
}

export async function clearAllVocab(userId?: string): Promise<boolean> {
  const userKey = resolveVocabUserKey(userId);
  writeCachedVocab([], userKey);
  deckPosMemoryCache.delete(userKey);
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(`${VOCAB_DECK_POS_PREFIX}${userKey}`);
    } catch {}
  }
  try {
    const res = await fetch(`${API_BASE}/vocab/all`, {
      method: 'DELETE',
      headers: { ...authService.getAuthHeaders() },
    });
    return res.ok;
  } catch {
    return true;
  }
}

export async function autoTagExistingVocab(): Promise<{ updatedCount: number; words: VocabItem[] }> {
  const autoTagLocally = () => {
    const cached = readCachedVocab();
    let updatedCount = 0;
    const next = cached.map((item) => {
      const curr = (item.topic || '').trim().toLowerCase();
      if (!curr || curr === 'chung' || curr === 'tự động' || curr === 'từ ảnh') {
        const nextTopic = classifyTopicByKeywords(item.word, item.meaning, item.example || '');
        if (nextTopic !== item.topic) {
          updatedCount++;
          return { ...item, topic: nextTopic };
        }
      }
      return item;
    });
    writeCachedVocab(next);
    return { updatedCount, words: next };
  };

  if (!authService.getToken()) {
    return autoTagLocally();
  }

  try {
    const res = await fetch(`${API_BASE}/vocab/auto-tag`, {
      method: 'POST',
      headers: { ...authService.getAuthHeaders() },
    });
    if (!res.ok) throw new Error('Auto-tag failed');
    const data = await res.json();
    if (Array.isArray(data.words)) {
      writeCachedVocab(data.words);
    }
    return { updatedCount: data.updatedCount || 0, words: data.words || [] };
  } catch {
    return autoTagLocally();
  }
}

function splitCsvLine(line: string, delimiter = ','): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result.map((cell) => cell.replace(/^"|"$/g, '').trim());
}

/**
 * Maps a 2D array of string rows (e.g. from Excel .xlsx or parsed CSV) into ExtractedVocabDraft[].
 * Supports header-mapped columns (word, meaning, phonetic, partOfSpeech, example, exampleTranslation, topic)
 * as well as positional 2..7 column rows.
 */
export function parseVocabRowsMatrix(
  rawRows: unknown[][],
  defaultTopic = 'Chung'
): ExtractedVocabDraft[] | null {
  const rows = rawRows
    .map((r) => (Array.isArray(r) ? r.map((c) => String(c ?? '').trim()) : []))
    .filter((r) => r.some((cell) => cell.length > 0));

  if (rows.length === 0) return null;

  const parsed: ExtractedVocabDraft[] = [];
  let colMap: Record<string, number> | null = null;
  let startIdx = 0;

  const firstParts = rows[0];
  const candidateMap: Record<string, number> = {};
  firstParts.forEach((header, idx) => {
    const h = header.toLowerCase().replace(/[\s_.-]+/g, '');
    if (['word', 'term', 'tu', 'từ', 'english', 'từvựng', 'tutienganh', 'vocabulary', 'vocab'].includes(h)) {
      candidateMap.word = idx;
    } else if (
      ['meaning', 'nghia', 'nghĩa', 'definition', 'vietnamese', 'nghĩatiếngviệt', 'nghiatiengviet', 'nghiaviet', 'nghĩaviệt', 'mean'].includes(h)
    ) {
      candidateMap.meaning = idx;
    } else if (['phonetic', 'ipa', 'phienam', 'phiênâm', 'pronunciation'].includes(h)) {
      candidateMap.phonetic = idx;
    } else if (['partofspeech', 'pos', 'loaitu', 'loạitừ', 'từloại', 'type', 'wordtype'].includes(h)) {
      candidateMap.partOfSpeech = idx;
    } else if (['example', 'vidu', 'vídụ', 'sentence', 'examplesentence'].includes(h)) {
      candidateMap.example = idx;
    } else if (['exampletranslation', 'dichvidu', 'dịchvídụ', 'translation', 'dich'].includes(h)) {
      candidateMap.exampleTranslation = idx;
    } else if (['topic', 'tag', 'chude', 'chủđề', 'category', 'theme', 'unit'].includes(h)) {
      candidateMap.topic = idx;
    }
  });

  if (candidateMap.word !== undefined && (candidateMap.meaning !== undefined || firstParts.length >= 2)) {
    colMap = candidateMap;
    startIdx = 1;
  }

  for (let i = startIdx; i < rows.length; i++) {
    const parts = rows[i];
    // Handle positional rows starting with an index/STT column (e.g. "1 | negotiate | Đàm phán")
    const startsWithIndex = !colMap && parts.length >= 3 && /^\d+$/.test(parts[0]);
    const p = startsWithIndex ? parts.slice(1) : parts;

    const word = colMap ? parts[colMap.word] || '' : p[0] || '';
    const meaning = colMap
      ? parts[colMap.meaning ?? (colMap.word === 0 ? 1 : 0)] || ''
      : p[1] || '';

    if (word && meaning) {
      const phonetic = colMap
        ? colMap.phonetic !== undefined
          ? parts[colMap.phonetic] || ''
          : ''
        : p[2] || '';
      const partOfSpeech = colMap
        ? colMap.partOfSpeech !== undefined
          ? parts[colMap.partOfSpeech] || ''
          : ''
        : p.length >= 6
        ? p[3] || ''
        : '';
      const example = colMap
        ? colMap.example !== undefined
          ? parts[colMap.example] || ''
          : ''
        : p.length >= 6
        ? p[4] || ''
        : p[3] || '';
      const exampleTranslation = colMap
        ? colMap.exampleTranslation !== undefined
          ? parts[colMap.exampleTranslation] || ''
          : ''
        : p.length >= 6
        ? p[5] || ''
        : '';
      const rawTopic = colMap
        ? colMap.topic !== undefined
          ? parts[colMap.topic] || ''
          : ''
        : p.length >= 6
        ? p[6] || ''
        : p[4] || '';

      parsed.push({
        word,
        meaning,
        phonetic,
        partOfSpeech,
        example,
        exampleTranslation,
        topic: classifyTopicByKeywords(word, meaning, example, rawTopic || defaultTopic),
        selected: true,
      });
    }
  }

  const effectiveRows = Math.max(1, rows.length - startIdx);
  if (parsed.length > 0 && parsed.length >= Math.ceil(effectiveRows * 0.5)) {
    return parsed;
  }

  return null;
}

/**
 * Parses CSV/TSV or delimited lines.
 * Supports header-mapped columns (word, meaning, phonetic, partOfSpeech, example, exampleTranslation, topic)
 * as well as positional 2..7 column CSV/TSV/dash/pipe rows.
 * Returns null if the input looks like raw words-only or paragraph text that needs AI extraction.
 */
export function parseStructuredVocabLines(
  rawText: string,
  defaultTopic = 'Chung'
): ExtractedVocabDraft[] | null {
  const cleanText = rawText.replace(/^\uFEFF/, '');
  const lines = cleanText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return null;

  const matrix = lines.map((line) => {
    if (line.includes('\t')) return splitCsvLine(line, '\t');
    if (line.includes('|')) return splitCsvLine(line, '|');
    if (line.includes(' - ')) return line.split(' - ').map((p) => p.trim());
    if (line.includes(': ')) return line.split(': ').map((p) => p.trim());
    if (line.includes(';')) return splitCsvLine(line, ';');
    if (line.includes(',')) return splitCsvLine(line, ',');
    return [line];
  });

  return parseVocabRowsMatrix(matrix, defaultTopic);
}

/**
 * Parses ALL non-empty sheets of an Excel workbook (.xlsx/.xls).
 * Uses each sheet name as fallback topic when defaultTopic is generic ('Tự động'/'Chung').
 */
export function parseExcelWorkbookToVocabDrafts(
  XLSXLib: typeof import('xlsx'),
  buffer: ArrayBuffer,
  requestedTopic = 'Tự động'
): { drafts: ExtractedVocabDraft[]; rawFallbackWords: string[] } {
  const workbook = XLSXLib.read(buffer, { type: 'array' });
  const drafts: ExtractedVocabDraft[] = [];
  const rawFallbackWords: string[] = [];
  const isGenericReq = !requestedTopic.trim() || ['tự động', 'chung', 'auto'].includes(requestedTopic.trim().toLowerCase());

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;
    const rows = XLSXLib.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
    if (!rows || rows.length === 0) continue;

    const cleanSheetName = sheetName.trim();
    const isGenericSheet = /^(sheet\d+|vocabtemplate|trang\s*\d+)$/i.test(cleanSheetName);
    const sheetTopic = isGenericReq && !isGenericSheet ? cleanSheetName : requestedTopic;

    const structured = parseVocabRowsMatrix(rows, sheetTopic);
    if (structured && structured.length > 0) {
      drafts.push(...structured);
    } else {
      for (const r of rows) {
        if (!Array.isArray(r)) continue;
        const firstNonEmpty = r.map((c) => String(c ?? '').trim()).find((c) => c && !/^\d+$/.test(c)) || '';
        if (
          firstNonEmpty &&
          !/^(word|term|tu|từ|english|từ vựng|stt|no|#)$/i.test(firstNonEmpty)
        ) {
          rawFallbackWords.push(firstNonEmpty);
        }
      }
    }
  }

  return { drafts, rawFallbackWords };
}

let activeTtsAudio: HTMLAudioElement | null = null;

function speakWithBrowserSynthesis(text: string, slow = false, voiceId?: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text.trim()) {
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text.trim());
    const stored = getStoredSettings();
    const baseRate = stored.vocabSpeechRate || 1.0;
    const preferredLang = voiceId?.startsWith('en-GB')
      ? 'en-GB'
      : voiceId?.startsWith('en-AU')
      ? 'en-AU'
      : voiceId?.startsWith('en-CA')
      ? 'en-CA'
      : 'en-US';

    utterance.lang = preferredLang;
    utterance.rate = slow ? Math.max(0.55, baseRate * 0.65) : baseRate;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const enVoice =
      voices.find((v) => v.lang === preferredLang && v.localService) ||
      voices.find((v) => v.lang.startsWith(preferredLang)) ||
      voices.find((v) => v.lang.startsWith('en'));

    if (enVoice) {
      utterance.voice = enVoice;
    }

    window.speechSynthesis.speak(utterance);
  } catch {}
}

/**
 * Pronounces English words/sentences using the selected Neural TTS voice from Settings,
 * automatically falling back to browser speechSynthesis if offline or set to "browser".
 */
export function speakEnglishWord(text: string, slow = false, overrideVoice?: string): void {
  if (typeof window === 'undefined' || !text.trim()) return;

  const settings = getStoredSettings();
  const voice = overrideVoice || settings.vocabVoice || 'en-US-AriaNeural';

  if (activeTtsAudio) {
    try {
      activeTtsAudio.pause();
      activeTtsAudio.currentTime = 0;
    } catch {}
    activeTtsAudio = null;
  }

  if (voice === 'browser') {
    speakWithBrowserSynthesis(text, slow, voice);
    return;
  }

  const baseRate = settings.vocabSpeechRate || 1.0;
  const effectiveMultiplier = slow ? Math.max(0.65, baseRate * 0.7) : baseRate;
  const pct = Math.round((effectiveMultiplier - 1) * 100);
  const rateParam = `${pct >= 0 ? '+' : ''}${pct}%`;

  const url = `${API_BASE}/vocab/tts?text=${encodeURIComponent(
    text.trim()
  )}&voice=${encodeURIComponent(voice)}&rate=${encodeURIComponent(rateParam)}`;

  try {
    const audio = new Audio(url);
    audio.volume = Math.min(1, Math.max(0.1, (settings.soundVolume ?? 80) / 100));
    activeTtsAudio = audio;
    audio.onerror = () => {
      speakWithBrowserSynthesis(text, slow, voice);
    };
    audio.play().catch(() => {
      speakWithBrowserSynthesis(text, slow, voice);
    });
  } catch {
    speakWithBrowserSynthesis(text, slow, voice);
  }
}

