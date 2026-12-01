import mongoose from 'mongoose';
import { EdgeTTS } from '@andresaya/edge-tts';
import { VocabModel } from '../models/Vocab.model';
import { UserVocabProgressModel } from '../models/UserVocabProgress.model';

export interface ExtractedVocabItem {
  word: string;
  phonetic: string;
  partOfSpeech: string;
  meaning: string;
  example: string;
  exampleTranslation: string;
  topic: string;
}

export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';
export type DictionaryCategory = 'auto' | 'word' | 'modal_verb' | 'idiom' | 'phrasal_verb';

const SRS_INTERVAL_DAYS = [1, 3, 7, 14, 30, 60];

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

class VocabService {
  private defaultApiKey = process.env.GEMINI_API_KEY || '';
  private activeWorkingModel: string = process.env.GEMINI_MODEL || 'gemini-2.5-flash-lite';
  private ttsCache = new Map<string, Buffer>();
  private dictionaryCache = new Map<string, any>();
  private extractCache = new Map<string, ExtractedVocabItem[]>();

  private async callGemini(
    payload: any,
    customApiKey?: string,
    timeoutMs: number = 14000
  ): Promise<any> {
    const apiKey = (customApiKey && customApiKey.trim()) || this.defaultApiKey;
    if (!apiKey) {
      throw new Error('Chưa cấu hình GEMINI_API_KEY trên máy chủ.');
    }

    const candidateModels = Array.from(
      new Set(
        [
          this.activeWorkingModel,
          process.env.GEMINI_MODEL,
          'gemini-2.5-flash-lite',
          'gemini-2.0-flash-lite',
          'gemini-2.0-flash',
          'gemini-2.5-flash',
          'gemini-flash-lite-latest',
          'gemini-flash-latest',
        ].filter(Boolean)
      )
    ) as string[];

    let lastError: any = null;

    for (const model of candidateModels) {
      const controller = new AbortController();
      const timeoutHandle = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

        // Disable hidden thinking tokens on Gemini 2.5 models for much faster JSON extraction
        const modelPayload =
          model.includes('2.5') && payload?.generationConfig
            ? {
                ...payload,
                generationConfig: {
                  ...payload.generationConfig,
                  thinkingConfig: { thinkingBudget: 0 },
                },
              }
            : payload;

        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(modelPayload),
          signal: controller.signal,
        });

        const data = await res.json();
        if (res.ok && !data.error) {
          this.activeWorkingModel = model;
          return data;
        }

        const errMsg = (data?.error?.message || '').trim();
        const errLower = errMsg.toLowerCase();
        const isRetryable =
          res.status === 503 ||
          res.status === 429 ||
          res.status === 404 ||
          (res.status === 400 && (errLower.includes('thinking') || errLower.includes('unsupported') || errLower.includes('not supported'))) ||
          errLower.includes('overloaded') ||
          errLower.includes('high demand') ||
          errLower.includes('resource_exhausted') ||
          errLower.includes('not found');

        if (isRetryable) {
          lastError = new Error(errMsg);
          await new Promise((r) => setTimeout(r, 30));
          continue;
        }

        throw new Error(errMsg || `HTTP ${res.status}`);
      } catch (err: any) {
        const isAbort = err?.name === 'AbortError' || String(err?.message || '').toLowerCase().includes('abort');
        lastError = isAbort
          ? new Error(`AI phản hồi quá lâu (hơn ${Math.round(timeoutMs / 1000)}s), thử model khác...`)
          : err;
        await new Promise((r) => setTimeout(r, 30));
      } finally {
        clearTimeout(timeoutHandle);
      }
    }

    const fallbackErrorMsg = String(lastError?.message || '').toLowerCase();
    if (
      fallbackErrorMsg.includes('high demand') ||
      fallbackErrorMsg.includes('overloaded') ||
      fallbackErrorMsg.includes('503') ||
      fallbackErrorMsg.includes('429') ||
      fallbackErrorMsg.includes('resource_exhausted')
    ) {
      throw new Error('Máy chủ AI đang có nhiều lượt truy cập cùng lúc nên hơi bận một chút. Bạn thử lại sau vài giây nhé!');
    }

    throw lastError || new Error('Dịch vụ AI tạm thời quá tải, vui lòng thử lại sau giây lát.');
  }

  private async translateQuickText(text: string, sl: string, tl: string): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
        sl
      )}&tl=${encodeURIComponent(tl)}&dt=t&q=${encodeURIComponent(text)}`;
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) return '';
      const data: any = await res.json();
      if (!Array.isArray(data?.[0])) return '';
      return data[0].map((part: any) => (Array.isArray(part) ? part[0] || '' : '')).join('').trim();
    } catch {
      return '';
    } finally {
      clearTimeout(timer);
    }
  }

  private getBuiltInDictionaryEntry(query: string): any | null {
    const k = query.trim().toLowerCase().replace(/\s+/g, ' ');
    const BANK: Record<string, any> = {
      resilient: {
        term: 'resilient',
        category: 'word',
        phonetic: '/rɪˈzɪl.jənt/',
        partOfSpeech: 'adj',
        shortMeaningVi: 'Kiên cường, có khả năng phục hồi nhanh sau khó khăn',
        detailedExplanationVi: 'Diễn tả người có tinh thần vững vàng vượt qua biến cố, hoặc vật liệu/hệ thống nhanh chóng trở lại trạng thái ban đầu.',
        grammarFormula: 'be resilient to + N | resilient enough to + V0',
        usageNotesVi: 'Thường đi với giới từ "to" (resilient to stress/change). Rất ăn điểm trong IELTS Writing & Speaking.',
        synonyms: ['tough', 'adaptable', 'persistent'],
        antonyms: ['fragile', 'vulnerable'],
        examples: [
          { en: 'She proved remarkably resilient after losing her job.', vi: 'Cô ấy tỏ ra cực kỳ kiên cường sau khi mất việc.' },
          { en: 'Local ecosystems are resilient to minor seasonal shifts.', vi: 'Hệ sinh thái địa phương có khả năng thích nghi tốt với biến động mùa nhẹ.' },
        ],
        suggestedTopic: 'IELTS & Học thuật',
      },
      ubiquitous: {
        term: 'ubiquitous',
        category: 'word',
        phonetic: '/juːˈbɪk.wɪ.təs/',
        partOfSpeech: 'adj',
        shortMeaningVi: 'Có mặt ở khắp mọi nơi, phổ biến rộng rãi',
        detailedExplanationVi: 'Dùng trong văn phong trang trọng/học thuật để chỉ thứ gì đó xuất hiện gần như mọi nơi.',
        grammarFormula: 'become ubiquitous in + [place/field]',
        usageNotesVi: 'Từ C1/C2 thường dùng khi nói về công nghệ, smartphone, mạng xã hội.',
        synonyms: ['omnipresent', 'everywhere', 'pervasive'],
        antonyms: ['rare', 'scarce'],
        examples: [
          { en: 'Smartphones have become ubiquitous in modern daily life.', vi: 'Điện thoại thông minh đã trở nên phổ biến khắp mọi nơi trong đời sống hiện đại.' },
        ],
        suggestedTopic: 'IELTS & Học thuật',
      },
      mitigate: {
        term: 'mitigate',
        category: 'word',
        phonetic: '/ˈmɪt.ɪ.ɡeɪt/',
        partOfSpeech: 'verb',
        shortMeaningVi: 'Giảm nhẹ, làm dịu bớt (rủi ro, tác hại, mức độ nghiêm trọng)',
        detailedExplanationVi: 'Làm cho một vấn đề tiêu cực, rủi ro hoặc thiệt hại bớt nghiêm trọng hơn.',
        grammarFormula: 'mitigate + risk / impact / damage / problem',
        usageNotesVi: 'Collocation chuẩn: mitigate the effects of, mitigate risks. Không dùng với nghĩa giảm số lượng đơn thuần.',
        synonyms: ['alleviate', 'lessen', 'reduce'],
        antonyms: ['aggravate', 'worsen'],
        examples: [
          { en: 'Companies adopt backup plans to mitigate security risks.', vi: 'Các công ty áp dụng kế hoạch dự phòng để giảm thiểu rủi ro bảo mật.' },
        ],
        suggestedTopic: 'IELTS & Học thuật',
      },
      procrastinate: {
        term: 'procrastinate',
        category: 'word',
        phonetic: '/prəˈkræs.tɪ.neɪt/',
        partOfSpeech: 'verb',
        shortMeaningVi: 'Trì hoãn, lần lữa không chịu bắt tay làm việc',
        detailedExplanationVi: 'Cố tình dời việc cần làm sang lúc khác dù biết việc đó quan trọng.',
        grammarFormula: 'procrastinate on/over + N | stop procrastinating',
        usageNotesVi: 'Danh từ tương ứng là procrastination (sự trì hoãn), người hay trì hoãn là procrastinator.',
        synonyms: ['delay', 'put off', 'postpone'],
        antonyms: ['expedite', 'act promptly'],
        examples: [
          { en: 'I always procrastinate when faced with boring paperwork.', vi: 'Mình cứ hay trì hoãn mỗi khi đụng phải giấy tờ nhàm chán.' },
        ],
        suggestedTopic: 'Đời sống',
      },
      eloquent: {
        term: 'eloquent',
        category: 'word',
        phonetic: '/ˈel.ə.kwənt/',
        partOfSpeech: 'adj',
        shortMeaningVi: 'Hùng hồn, lưu loát và có sức thuyết phục cao',
        detailedExplanationVi: 'Diễn đạt ý tưởng mạch lạc, giàu cảm xúc và thuyết phục người nghe/đọc.',
        grammarFormula: 'an eloquent speaker / speech / argument',
        usageNotesVi: 'Trạng từ: eloquently; danh từ: eloquence.',
        synonyms: ['articulate', 'persuasive', 'fluent'],
        antonyms: ['inarticulate', 'hesitant'],
        examples: [
          { en: 'He delivered an eloquent speech that moved the audience.', vi: 'Anh ấy có bài phát biểu hùng hồn làm lay động khán giả.' },
        ],
        suggestedTopic: 'Giao tiếp',
      },
      ambiguous: {
        term: 'ambiguous',
        category: 'word',
        phonetic: '/æmˈbɪɡ.ju.əs/',
        partOfSpeech: 'adj',
        shortMeaningVi: 'Mơ hồ, nhập nhằng, có thể hiểu theo nhiều nghĩa',
        detailedExplanationVi: 'Không rõ ràng, khiến người nghe khó đoán ý định chính xác.',
        grammarFormula: 'ambiguous statement / wording / answer',
        usageNotesVi: 'Trái nghĩa là unambiguous / explicit (rõ ràng, rành mạch).',
        synonyms: ['vague', 'unclear', 'equivocal'],
        antonyms: ['clear', 'explicit'],
        examples: [
          { en: 'Her reply was somewhat ambiguous, leaving us unsure.', vi: 'Câu trả lời của cô ấy hơi mơ hồ khiến tụi mình chưa chắc chắn.' },
        ],
        suggestedTopic: 'IELTS & Học thuật',
      },
      'must have': {
        term: 'must have',
        category: 'modal_verb',
        phonetic: '/mʌst hæv/',
        partOfSpeech: 'modal verb',
        shortMeaningVi: 'Chắc hẳn đã (suy đoán logic gần như chắc chắn về quá khứ)',
        detailedExplanationVi: 'Dùng khi bạn có bằng chứng rõ ràng ở hiện tại để kết luận điều gì đó chắc chắn đã xảy ra trong quá khứ.',
        grammarFormula: 'S + must have + V3/ed (Phủ định suy đoán dùng: can’t/couldn’t have + V3)',
        usageNotesVi: 'KHÔNG dùng "mustn’t have" để suy đoán phủ định quá khứ; phải dùng "can’t have + V3".',
        synonyms: ['surely did', 'probably happened'],
        antonyms: ["can't have"],
        examples: [
          { en: 'The streets are wet; it must have rained last night.', vi: 'Đường ướt hết rồi; chắc hẳn tối qua trời đã mưa.' },
        ],
        suggestedTopic: 'Modal Verbs',
      },
      'must / have to': {
        term: 'must / have to',
        category: 'modal_verb',
        phonetic: '/mʌst/ • /ˈhæv tuː/',
        partOfSpeech: 'modal verb',
        shortMeaningVi: 'Phải làm gì (must: tự thấy cần thiết; have to: quy định khách quan)',
        detailedExplanationVi: 'Cả hai đều mang nghĩa bắt buộc "phải", nhưng "must" xuất phát từ cảm nhận/quyết định chủ quan của người nói, còn "have to" do hoàn cảnh hoặc luật lệ bên ngoài ép buộc.',
        grammarFormula: 'S + must + V0 | S + have/has to + V0 (Phủ định khác nghĩa: mustn’t = cấm, don’t have to = không cần)',
        usageNotesVi: 'Rất dễ nhầm: "mustn’t" là CẤM đoán, còn "don’t have to" là KHÔNG CẦN THIẾT.',
        synonyms: ['need to', 'be required to'],
        antonyms: ["don't have to", 'be optional'],
        examples: [
          { en: 'I must finish this tonight before I sleep.', vi: 'Mình tự nhủ phải làm xong việc này tối nay trước khi ngủ.' },
          { en: 'You have to wear a helmet when riding a motorbike.', vi: 'Bạn phải đội mũ bảo hiểm khi chạy xe máy (theo luật).' },
        ],
        suggestedTopic: 'Modal Verbs',
      },
      'should / ought to': {
        term: 'should / ought to',
        category: 'modal_verb',
        phonetic: '/ʃʊd/ • /ˈɔːt tuː/',
        partOfSpeech: 'modal verb',
        shortMeaningVi: 'Nên làm gì (khuyên nhủ, đề xuất, bổn phận)',
        detailedExplanationVi: 'Dùng để đưa ra lời khuyên hợp lý hoặc nói điều đúng đắn nên làm; "ought to" hơi trang trọng hơn "should" một chút.',
        grammarFormula: 'S + should / ought to + V0 | Quá khứ hối tiếc: should have + V3',
        usageNotesVi: 'Dạng phủ định: shouldn’t + V0 (tự nhiên hơn ought not to).',
        synonyms: ['had better', 'be supposed to'],
        antonyms: ["shouldn't"],
        examples: [
          { en: 'You should take a short break after 25 minutes of focus.', vi: 'Bạn nên nghỉ ngắn sau mỗi 25 phút tập trung.' },
        ],
        suggestedTopic: 'Modal Verbs',
      },
      'may / might': {
        term: 'may / might',
        category: 'modal_verb',
        phonetic: '/meɪ/ • /maɪt/',
        partOfSpeech: 'modal verb',
        shortMeaningVi: 'Có lẽ, có thể (khả năng chưa chắc chắn hoặc xin phép lịch sự)',
        detailedExplanationVi: '"May" thể hiện xác suất ~40-50% và dùng xin phép trang trọng; "might" thường mang mức độ chắc chắn thấp hơn (~20-35%) hoặc nhẹ nhàng hơn.',
        grammarFormula: 'S + may / might + V0 | Suy đoán quá khứ: may/might have + V3',
        usageNotesVi: 'Tránh nhầm với "can" (khả năng/năng lực thực tế).',
        synonyms: ['could', 'perhaps', 'possibly'],
        antonyms: ['definitely', 'certainly'],
        examples: [
          { en: 'I might join the study session later tonight.', vi: 'Có thể tối nay mình sẽ tham gia buổi học sau.' },
        ],
        suggestedTopic: 'Modal Verbs',
      },
      'could have': {
        term: 'could have',
        category: 'modal_verb',
        phonetic: '/kʊd hæv/',
        partOfSpeech: 'modal verb',
        shortMeaningVi: 'Lẽ ra đã có thể làm (nhưng thực tế đã không làm) / Có thể đã xảy ra',
        detailedExplanationVi: 'Diễn tả cơ hội trong quá khứ hoàn toàn làm được nhưng bỏ lỡ, hoặc một khả năng đã xảy ra.',
        grammarFormula: 'S + could have + V3/ed',
        usageNotesVi: 'Hay dùng kèm ngữ điệu tiếc nuối nhẹ: "You could have told me earlier!"',
        synonyms: ['might have', 'was able to'],
        antonyms: ["couldn't have"],
        examples: [
          { en: 'We could have caught the earlier train if we had hurried.', vi: 'Lẽ ra tụi mình đã bắt kịp chuyến tàu sớm hơn nếu đi nhanh chút.' },
        ],
        suggestedTopic: 'Modal Verbs',
      },
      'had better': {
        term: 'had better',
        category: 'modal_verb',
        phonetic: '/hæd ˈbet.ər/',
        partOfSpeech: 'modal verb',
        shortMeaningVi: 'Tốt hơn hết là nên làm gì (kèm hàm ý cảnh báo hậu quả nếu không làm)',
        detailedExplanationVi: 'Mạnh hơn "should": khuyên ai làm ngay việc gì vì nếu không sẽ gặp rắc rối.',
        grammarFormula: "S + had better ('d better) + V0 | Phủ định: 'd better not + V0",
        usageNotesVi: 'Luôn đi với V0 (KHÔNG thêm "to"), và dù có chữ "had" nhưng luôn mang nghĩa HIỆN TẠI / TƯƠNG LAI.',
        synonyms: ['should', 'ought to'],
        antonyms: ["had better not"],
        examples: [
          { en: "You'd better back up your files before updating.", vi: 'Tốt hơn hết bạn nên sao lưu file trước khi cập nhật.' },
        ],
        suggestedTopic: 'Modal Verbs',
      },
      'break a leg': {
        term: 'break a leg',
        category: 'idiom',
        phonetic: '/breɪk ə leɡ/',
        partOfSpeech: 'idiom',
        shortMeaningVi: 'Chúc may mắn! (cách nói thân mật trước buổi thi, thuyết trình, biểu diễn)',
        detailedExplanationVi: 'Thành ngữ vui có nguồn gốc từ giới sân khấu (nói ngược lại để cầu may). Tuyệt đối KHÔNG hiểu theo nghĩa đen là gãy chân.',
        grammarFormula: 'Break a leg! (Dùng như câu chúc độc lập)',
        usageNotesVi: 'Chỉ dùng trong ngữ cảnh thân thiện, cổ vũ bạn bè trước khi lên sân khấu, phỏng vấn hoặc thi cử.',
        synonyms: ['good luck', 'fingers crossed', 'best of luck'],
        antonyms: ['bad luck'],
        examples: [
          { en: 'You are going to nail this presentation — break a leg!', vi: 'Cậu sẽ thuyết trình đỉnh lắm — chúc may mắn nha!' },
        ],
        suggestedTopic: 'Idioms',
      },
      'piece of cake': {
        term: 'piece of cake',
        category: 'idiom',
        phonetic: '/piːs əv keɪk/',
        partOfSpeech: 'idiom',
        shortMeaningVi: 'Dễ ợt, dễ như ăn bánh',
        detailedExplanationVi: 'Chỉ một nhiệm vụ hoặc bài kiểm tra cực kỳ dễ dàng, làm nhẹ nhàng không tốn sức.',
        grammarFormula: 'be a piece of cake (for sb)',
        usageNotesVi: 'Dùng nhiều trong giao tiếp hàng ngày; trong bài viết học thuật nên đổi thành "effortless" hoặc "straightforward".',
        synonyms: ['a breeze', 'child’s play', 'easy peasy'],
        antonyms: ['rocket science', 'a tough nut to crack'],
        examples: [
          { en: 'After practicing all week, the speaking test was a piece of cake.', vi: 'Sau cả tuần luyện tập, bài thi nói trở nên dễ như ăn bánh.' },
        ],
        suggestedTopic: 'Idioms',
      },
      'under the weather': {
        term: 'under the weather',
        category: 'idiom',
        phonetic: '/ˈʌn.dər ðə ˈweð.ər/',
        partOfSpeech: 'idiom',
        shortMeaningVi: 'Hơi mệt, khó ở, cảm thấy không được khỏe trong người',
        detailedExplanationVi: 'Cách nói lịch sự và tự nhiên khi bị cảm nhẹ, mệt mỏi hoặc thiếu năng lượng.',
        grammarFormula: 'feel / be a bit under the weather',
        usageNotesVi: 'Phù hợp dùng cả trong email xin nghỉ/làm việc tại nhà ở môi trường công sở thân thiện.',
        synonyms: ['out of sorts', 'unwell', 'run-down'],
        antonyms: ['in the pink', 'fit as a fiddle'],
        examples: [
          { en: "I'm feeling a bit under the weather today, so I'll work from home.", vi: 'Hôm nay mình thấy hơi mệt chút nên sẽ làm việc từ xa tại nhà.' },
        ],
        suggestedTopic: 'Idioms',
      },
      'hit the nail on the head': {
        term: 'hit the nail on the head',
        category: 'idiom',
        phonetic: '/hɪt ðə neɪl ɒn ðə hed/',
        partOfSpeech: 'idiom',
        shortMeaningVi: 'Nói trúng phóc, đánh đúng trọng tâm vấn đề',
        detailedExplanationVi: 'Khen ai đó nhận xét hoặc chẩn đoán nguyên nhân chính xác tuyệt đối.',
        grammarFormula: 'S + hit the nail on the head (with + N)',
        usageNotesVi: 'Lưu ý: quá khứ của hit vẫn là hit.',
        synonyms: ['spot on', 'dead right'],
        antonyms: ['miss the mark', 'bark up the wrong tree'],
        examples: [
          { en: 'You hit the nail on the head — sleep deprivation is our real issue.', vi: 'Bạn nói trúng phóc luôn — thiếu ngủ mới là vấn đề thật sự của tụi mình.' },
        ],
        suggestedTopic: 'Idioms',
      },
      'bite the bullet': {
        term: 'bite the bullet',
        category: 'idiom',
        phonetic: '/baɪt ðə ˈbʊl.ɪt/',
        partOfSpeech: 'idiom',
        shortMeaningVi: 'Cắn răng chịu đựng, dũng cảm làm việc khó mà mình từng né tránh',
        detailedExplanationVi: 'Chấp nhận đối mặt với quyết định khó chịu nhưng cần thiết để giải quyết dứt điểm.',
        grammarFormula: 'have to bite the bullet and + V0',
        usageNotesVi: 'Thường đi với "and + hành động cần làm".',
        synonyms: ['face the music', 'take the plunge'],
        antonyms: ['chicken out', 'avoid'],
        examples: [
          { en: "I decided to bite the bullet and refactor the messy legacy module.", vi: 'Mình quyết tâm xắn tay dọn lại luôn phần code cũ rối rắm đó.' },
        ],
        suggestedTopic: 'Idioms',
      },
      'once in a blue moon': {
        term: 'once in a blue moon',
        category: 'idiom',
        phonetic: '/wʌns ɪn ə bluː muːn/',
        partOfSpeech: 'idiom',
        shortMeaningVi: 'Hiếm hoi lắm mới có một lần, năm thì mười họa',
        detailedExplanationVi: 'Chỉ sự việc xảy ra cực kỳ hiếm trong thời gian dài.',
        grammarFormula: 'V + once in a blue moon',
        usageNotesVi: 'Dùng trong IELTS Speaking để thay cho "very rarely".',
        synonyms: ['very rarely', 'hardly ever', 'few and far between'],
        antonyms: ['day in day out', 'all the time'],
        examples: [
          { en: 'We live in different cities, so we only meet once in a blue moon.', vi: 'Tụi mình ở khác thành phố nên hiếm hoi lắm mới gặp được nhau.' },
        ],
        suggestedTopic: 'Idioms',
      },
      'give up': {
        term: 'give up',
        category: 'phrasal_verb',
        phonetic: '/ɡɪv ʌp/',
        partOfSpeech: 'phrasal verb',
        shortMeaningVi: 'Từ bỏ, bỏ cuộc hoặc cai một thói quen',
        detailedExplanationVi: 'Có 2 nghĩa chính: (1) bỏ cuộc không cố tiếp nữa; (2) bỏ thói quen xấu như thức khuya, hút thuốc.',
        grammarFormula: 'Separable: give + N/V-ing + up | give it up | Never give up!',
        usageNotesVi: 'Động từ theo sau bắt buộc dùng V-ing (give up staying up late). Đại từ phải đặt ở giữa: give it up.',
        synonyms: ['quit', 'abandon', 'surrender'],
        antonyms: ['persist', 'keep going'],
        examples: [
          { en: "Don't give up just because the first draft feels rough.", vi: 'Đừng bỏ cuộc chỉ vì bản nháp đầu tiên còn chưa mượt nhé.' },
        ],
        suggestedTopic: 'Phrasal Verbs',
      },
      'put off': {
        term: 'put off',
        category: 'phrasal_verb',
        phonetic: '/pʊt ɒf/',
        partOfSpeech: 'phrasal verb',
        shortMeaningVi: 'Trì hoãn, hoãn lại sang lúc khác',
        detailedExplanationVi: 'Dời lịch hẹn hoặc chần chừ làm một việc gì đó (thân mật hơn postpone).',
        grammarFormula: 'Separable: put off + N/V-ing | put + N + off',
        usageNotesVi: 'Theo sau bởi V-ing: put off calling him. Không nhầm với "put out" (dập tắt).',
        synonyms: ['postpone', 'delay', 'defer'],
        antonyms: ['bring forward', 'expedite'],
        examples: [
          { en: 'Let’s not put off reviewing the vocab deck until tomorrow.', vi: 'Đừng hoãn việc ôn bộ từ vựng sang ngày mai nữa nhé.' },
        ],
        suggestedTopic: 'Phrasal Verbs',
      },
      'look forward to': {
        term: 'look forward to',
        category: 'phrasal_verb',
        phonetic: '/lʊk ˈfɔː.wəd tuː/',
        partOfSpeech: 'phrasal verb',
        shortMeaningVi: 'Mong chờ, háo hức đón đợi điều gì sắp tới',
        detailedExplanationVi: 'Thể hiện sự vui vẻ, mong ngóng một sự kiện hoặc cuộc gặp gỡ sắp diễn ra.',
        grammarFormula: 'Inseparable: look forward to + Noun / V-ing',
        usageNotesVi: 'CỰC HAY BỊ BẪY NGỮ PHÁP: Sau "to" ở đây là giới từ nên PHẢI dùng V-ing (I look forward to seeing you), KHÔNG dùng V0.',
        synonyms: ['anticipate', 'eagerly await'],
        antonyms: ['dread'],
        examples: [
          { en: 'I really look forward to hearing your thoughts on this design.', vi: 'Mình rất mong được nghe cảm nhận của bạn về thiết kế này.' },
        ],
        suggestedTopic: 'Phrasal Verbs',
      },
      'run out of': {
        term: 'run out of',
        category: 'phrasal_verb',
        phonetic: '/rʌn aʊt əv/',
        partOfSpeech: 'phrasal verb',
        shortMeaningVi: 'Hết sạch, cạn kiệt (thời gian, tiền bạc, pin, ý tưởng...)',
        detailedExplanationVi: 'Không còn dự trữ thứ gì nữa vì đã dùng hết.',
        grammarFormula: 'Inseparable: run out of + N (time / money / coffee / battery)',
        usageNotesVi: 'Nếu không có tân ngữ phía sau thì bỏ "of": "Time is running out!"',
        synonyms: ['use up', 'exhaust', 'deplete'],
        antonyms: ['stock up on', 'replenish'],
        examples: [
          { en: "Let's wrap up quickly before we run out of time.", vi: 'Tụi mình chốt nhanh trước khi hết giờ nhé.' },
        ],
        suggestedTopic: 'Phrasal Verbs',
      },
      'figure out': {
        term: 'figure out',
        category: 'phrasal_verb',
        phonetic: '/ˈfɪɡ.ər aʊt/',
        partOfSpeech: 'phrasal verb',
        shortMeaningVi: 'Tìm ra cách giải quyết, hiểu ra bản chất vấn đề',
        detailedExplanationVi: 'Suy nghĩ, mày mò rồi tìm được lời giải hoặc lý do.',
        grammarFormula: 'Separable: figure out + N/how to V0 | figure it out',
        usageNotesVi: 'Rất phổ biến trong cả giao tiếp hàng ngày lẫn môi trường kỹ thuật/IT.',
        synonyms: ['work out', 'solve', 'understand'],
        antonyms: ['be puzzled by'],
        examples: [
          { en: 'It took ten minutes to figure out why the API timed out.', vi: 'Mất khoảng 10 phút để tìm ra lý do API bị timeout.' },
        ],
        suggestedTopic: 'Phrasal Verbs',
      },
    };
    return BANK[k] || null;
  }

  private buildNotFoundDictionaryEntry(query: string, reasonVi: string, suggestions: string[] = []) {
    const cleanQuery = query.trim();
    const normalizedLower = cleanQuery.toLowerCase();
    const cleanSuggestions = Array.from(
      new Set(
        suggestions
          .map((s) => String(s || '').trim())
          .filter((s) => s.length > 0 && s.toLowerCase() !== normalizedLower)
      )
    ).slice(0, 6);

    return {
      found: false,
      term: cleanQuery,
      category: 'word' as DictionaryCategory,
      phonetic: '',
      partOfSpeech: '',
      shortMeaningVi: '',
      detailedExplanationVi: '',
      grammarFormula: '',
      usageNotesVi: '',
      synonyms: [] as string[],
      antonyms: [] as string[],
      examples: [] as Array<{ en: string; vi: string }>,
      suggestedTopic: 'Đời sống',
      notFoundReasonVi:
        reasonVi.trim() ||
        `Không tìm thấy "${cleanQuery}" trong từ điển tiếng Anh chuẩn. Bạn hãy kiểm tra lại chính tả hoặc thử từ khác nhé.`,
      suggestions: cleanSuggestions,
    };
  }

  private async probeFreeDictionary(term: string): Promise<{
    status: 'found' | 'not_found' | 'error';
    canonicalWord?: string;
    phonetic?: string;
    partOfSpeech?: string;
    firstDefinition?: string;
    synonyms: string[];
    antonyms: string[];
    example?: string;
  }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    try {
      const res = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(term.toLowerCase())}`,
        { signal: controller.signal }
      );
      if (res.status === 404) {
        return { status: 'not_found', synonyms: [], antonyms: [] };
      }
      if (!res.ok) {
        return { status: 'error', synonyms: [], antonyms: [] };
      }
      const entries: any = await res.json();
      const first = Array.isArray(entries) ? entries[0] : null;
      if (!first) {
        return { status: 'not_found', synonyms: [], antonyms: [] };
      }
      const phonetic =
        String(first.phonetic || first.phonetics?.find((p: any) => p?.text)?.text || '').trim();
      const firstMeaning = first.meanings?.[0];
      const partOfSpeech = String(firstMeaning?.partOfSpeech || '').trim();
      const defs = Array.isArray(firstMeaning?.definitions) ? firstMeaning.definitions : [];
      const firstDefinition = String(defs[0]?.definition || '').trim();
      const synonyms: string[] = [];
      const antonyms: string[] = [];
      let example = '';

      for (const m of first.meanings || []) {
        if (Array.isArray(m.synonyms)) synonyms.push(...m.synonyms);
        if (Array.isArray(m.antonyms)) antonyms.push(...m.antonyms);
        for (const d of m.definitions || []) {
          if (Array.isArray(d.synonyms)) synonyms.push(...d.synonyms);
          if (Array.isArray(d.antonyms)) antonyms.push(...d.antonyms);
          if (!example && d.example) {
            example = String(d.example).trim();
          }
        }
      }

      return {
        status: 'found',
        canonicalWord: String(first.word || term).trim(),
        phonetic,
        partOfSpeech,
        firstDefinition,
        synonyms: Array.from(new Set(synonyms)).slice(0, 5),
        antonyms: Array.from(new Set(antonyms)).slice(0, 5),
        example,
      };
    } catch {
      return { status: 'error', synonyms: [], antonyms: [] };
    } finally {
      clearTimeout(timer);
    }
  }

  private async lookupDictionaryFallback(query: string, category: DictionaryCategory): Promise<any> {
    const builtIn = this.getBuiltInDictionaryEntry(query);
    if (builtIn) {
      return { found: true, ...builtIn };
    }

    const hasVietnamese = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(
      query
    );
    const isSingleEnglishWord = !hasVietnamese && /^[a-zA-Z]+(?:-[a-zA-Z]+)*$/.test(query);

    let englishTerm = query;
    let shortMeaningVi = '';

    if (hasVietnamese) {
      const translatedEn = await this.translateQuickText(query, 'vi', 'en');
      if (translatedEn) {
        englishTerm = translatedEn.replace(/[.!?]+$/, '').trim();
        shortMeaningVi = query;
      }
    } else {
      shortMeaningVi = await this.translateQuickText(query, 'en', 'vi');
    }

    // Fetch FreeDictionaryAPI for real verification, phonetics, part of speech, synonyms, and examples
    let phonetic = '';
    let partOfSpeech = category !== 'auto' ? category.replace('_', ' ') : 'word';
    let detailedExplanationVi = '';
    const synonyms: string[] = [];
    const antonyms: string[] = [];
    const examples: Array<{ en: string; vi: string }> = [];

    const freeDict = await this.probeFreeDictionary(englishTerm);
    if (freeDict.status === 'found') {
      englishTerm = freeDict.canonicalWord || englishTerm;
      phonetic = freeDict.phonetic || '';
      if (freeDict.partOfSpeech) {
        partOfSpeech = freeDict.partOfSpeech;
      }
      if (freeDict.firstDefinition) {
        const defVi = await this.translateQuickText(freeDict.firstDefinition, 'en', 'vi');
        detailedExplanationVi = defVi || freeDict.firstDefinition;
      }
      synonyms.push(...freeDict.synonyms);
      antonyms.push(...freeDict.antonyms);
      if (freeDict.example) {
        const exVi = await this.translateQuickText(freeDict.example, 'en', 'vi');
        examples.push({ en: freeDict.example, vi: exVi });
      }
    }

    if (isSingleEnglishWord && freeDict.status === 'not_found') {
      return this.buildNotFoundDictionaryEntry(
        query,
        `Từ "${query}" không có trong từ điển tiếng Anh chuẩn. Bạn hãy kiểm tra lại chính tả hoặc tránh ghép hậu tố không tồn tại.`,
        []
      );
    }

    const meaningfulViDiffers =
      Boolean(shortMeaningVi) && shortMeaningVi.trim().toLowerCase() !== query.trim().toLowerCase();

    if (!meaningfulViDiffers && !detailedExplanationVi && examples.length === 0) {
      if (freeDict.status === 'not_found') {
        return this.buildNotFoundDictionaryEntry(
          query,
          `Không tìm thấy "${query}" trong từ điển tiếng Anh chuẩn.`,
          []
        );
      }
      throw new Error('Máy chủ AI đang quá tải tạm thời. Bạn thử tra lại sau vài giây nhé!');
    }

    const resolvedCat: DictionaryCategory =
      category !== 'auto'
        ? category
        : englishTerm.includes(' ')
        ? 'phrasal_verb'
        : 'word';

    return {
      found: true,
      term: englishTerm,
      category: resolvedCat,
      phonetic,
      partOfSpeech,
      shortMeaningVi: shortMeaningVi || detailedExplanationVi,
      detailedExplanationVi:
        detailedExplanationVi ||
        (hasVietnamese
          ? `Cách diễn đạt tiếng Anh tương đương cho "${query}".`
          : `Tra cứu nhanh từ nguồn từ điển song ngữ dự phòng khi AI đang bận.`),
      grammarFormula: '',
      usageNotesVi: 'Kết quả được tổng hợp từ nguồn từ điển dự phòng lúc Gemini AI đang cao tải.',
      synonyms: Array.from(new Set(synonyms)).slice(0, 5),
      antonyms: Array.from(new Set(antonyms)).slice(0, 5),
      examples,
      suggestedTopic: classifyTopicByKeywords(englishTerm, shortMeaningVi, ''),
    };
  }

  private extractTextFromGemini(data: any): string {
    const parts = data?.candidates?.[0]?.content?.parts;
    if (!Array.isArray(parts)) return '';
    return parts
      .filter((p: any) => !p?.thought && typeof p?.text === 'string')
      .map((p: any) => p.text)
      .join('')
      .trim();
  }

  private parseJsonObjectFromGemini(rawText: string, friendlyError: string): any {
    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    const startIdx = cleaned.indexOf('{');
    const endIdx = cleaned.lastIndexOf('}');
    if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
      throw new Error(friendlyError);
    }

    const slice = cleaned
      .slice(startIdx, endIdx + 1)
      .replace(/,\s*([}\]])/g, '$1');

    try {
      return JSON.parse(slice);
    } catch {
      throw new Error(friendlyError);
    }
  }

  private parseJsonArrayFromGemini(rawText: string, fallbackTopic: string): ExtractedVocabItem[] {
    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    const startIdx = cleaned.indexOf('[');
    const endIdx = cleaned.lastIndexOf(']');
    if (startIdx === -1 || endIdx === -1) {
      throw new Error('AI không trả về đúng định dạng danh sách từ vựng.');
    }

    const parsed = JSON.parse(cleaned.slice(startIdx, endIdx + 1));
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((item) => item && typeof item.word === 'string' && item.word.trim())
      .map((item) => {
        const word = String(item.word).trim();
        const meaning = String(item.meaning || '').trim() || 'Chưa có nghĩa';
        const example = String(item.example || '').trim();
        const aiTopic = String(item.topic || '').trim();
        const useAuto = !fallbackTopic || ['chung', 'tự động', 'auto'].includes(fallbackTopic.trim().toLowerCase());
        const resolvedTopic = useAuto
          ? classifyTopicByKeywords(word, meaning, example, aiTopic)
          : fallbackTopic.trim();

        return {
          word,
          phonetic: String(item.phonetic || '').trim(),
          partOfSpeech: String(item.partOfSpeech || '').trim(),
          meaning,
          example,
          exampleTranslation: String(item.exampleTranslation || '').trim(),
          topic: resolvedTopic,
        };
      });
  }

  /**
   * Auto-extract and enrich English vocabulary from raw word list, English paragraph, or topic prompt
   */
  public async extractFromText(options: {
    text: string;
    topic?: string;
    customApiKey?: string;
  }): Promise<ExtractedVocabItem[]> {
    const { text, topic = 'Tự động', customApiKey } = options;
    const trimmed = text.trim();
    if (!trimmed) {
      throw new Error('Vui lòng nhập danh sách từ, đoạn văn tiếng Anh hoặc chủ đề.');
    }

    const cacheKey = `${topic.trim().toLowerCase()}|${trimmed.toLowerCase()}`;
    const cached = this.extractCache.get(cacheKey);
    if (cached) {
      return cached;
    }

    const isAutoTopic = !topic || ['chung', 'tự động', 'auto'].includes(topic.trim().toLowerCase());
    const topicInstruction = isAutoTopic
      ? `Classify EACH word individually into the single best-fitting tag from: ["IT & Tech", "Kinh doanh", "Tài chính", "IELTS & Học thuật", "Cảm xúc & Tâm lý", "Sức khỏe", "Du lịch", "Giao tiếp", "Đời sống"].`
      : `Set "topic" to "${topic.trim()}".`;

    // Fast compact path when user asks AI to auto-fill a single word/short phrase
    const isSingleShortEntry = !trimmed.includes('\n') && trimmed.split(/\s+/).length <= 4 && trimmed.length <= 48;

    const prompt = isSingleShortEntry
      ? `
You are an English-Vietnamese dictionary assistant.
For the English word/phrase "${trimmed}", return a JSON array with 1 object having exact keys:
"word", "phonetic" (IPA), "partOfSpeech" (noun/verb/adj/adv/phrase), "meaning" (clear Vietnamese), "example" (1 short practical English sentence), "exampleTranslation" (Vietnamese), "topic" (${topicInstruction}).
Return ONLY raw JSON array.
`.trim()
      : `
You are an expert English-Vietnamese lexicographer for the Gencoore learning app.
Analyze the user's input below (word list, English paragraph, topic request like "10 từ vựng...", or word+meaning pairs).
Return ONLY a valid JSON array (no markdown commentary) of up to 20 objects, each with exact keys:
- "word": English word or short collocation (string)
- "phonetic": IPA pronunciation like "/rɪˈzɪl.jənt/" (string)
- "partOfSpeech": concise part of speech like "noun", "verb", "adj", "adv", "phrase" (string)
- "meaning": clear, natural Vietnamese meaning (string)
- "example": 1 short, practical English example sentence using the word (string)
- "exampleTranslation": concise Vietnamese translation of the example (string)
- "topic": ${topicInstruction}

USER INPUT:
"""
${trimmed.slice(0, 6000)}
"""
`.trim();

    const data = await this.callGemini(
      {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: isSingleShortEntry ? 512 : 3072,
          responseMimeType: 'application/json',
        },
      },
      customApiKey,
      isSingleShortEntry ? 10000 : 18000
    );

    const rawText =
      data.candidates?.[0]?.content?.parts?.map((p: any) => p.text || '').join('') || '';
    const parsed = this.parseJsonArrayFromGemini(rawText, topic);

    if (parsed.length > 0) {
      if (this.extractCache.size >= 200) {
        const oldest = this.extractCache.keys().next().value;
        if (oldest) this.extractCache.delete(oldest);
      }
      this.extractCache.set(cacheKey, parsed);
    }

    return parsed;
  }

  /**
   * Auto-extract English vocabulary from an uploaded photo / screenshot via Gemini Vision
   */
  public async extractFromImage(options: {
    imageBase64: string;
    mimeType?: string;
    topic?: string;
    customApiKey?: string;
  }): Promise<ExtractedVocabItem[]> {
    const { imageBase64, mimeType = 'image/jpeg', topic = 'Tự động', customApiKey } = options;

    // Strip data URL prefix if present
    const match = imageBase64.match(/^data:([^;]+);base64,(.+)$/);
    const resolvedMime = match ? match[1] : mimeType;
    const rawBase64 = match ? match[2] : imageBase64;

    if (!rawBase64) {
      throw new Error('Dữ liệu ảnh không hợp lệ.');
    }

    const isAutoTopic = !topic || ['chung', 'tự động', 'auto', 'từ ảnh'].includes(topic.trim().toLowerCase());
    const topicRule = isAutoTopic
      ? 'Classify EACH word individually into one of: ["IT & Tech", "Kinh doanh", "Tài chính", "IELTS & Học thuật", "Cảm xúc & Tâm lý", "Sức khỏe", "Du lịch", "Giao tiếp", "Đời sống"].'
      : `Set "topic" to "${topic.trim()}".`;

    const prompt = `
Read the English text or vocabulary list in this image carefully.
Extract up to 20 useful English words or short phrases to learn (skip trivial stop-words like "the, a, is, in").
If the image already shows Vietnamese meanings next to the words, preserve/refine them.
${topicRule}
Return ONLY a valid JSON array of objects with exact keys:
"word", "phonetic", "partOfSpeech", "meaning", "example", "exampleTranslation", "topic".
`.trim();

    const data = await this.callGemini(
      {
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: resolvedMime,
                  data: rawBase64,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 4096,
          responseMimeType: 'application/json',
        },
      },
      customApiKey
    );

    const rawText =
      data.candidates?.[0]?.content?.parts?.map((p: any) => p.text || '').join('') || '';
    return this.parseJsonArrayFromGemini(rawText, topic);
  }

  private computeNextSrsState(currentLevel: number, rating: ReviewRating) {
    const now = new Date();
    let nextLevel = currentLevel || 0;
    let nextReviewAt = new Date(now);
    let isCorrectIncrement = 0;

    if (rating === 'again') {
      nextLevel = 0;
      nextReviewAt = new Date(now.getTime() + 5 * 60 * 1000);
    } else if (rating === 'hard') {
      nextLevel = Math.max(1, nextLevel);
      nextReviewAt.setDate(nextReviewAt.getDate() + 1);
    } else if (rating === 'good') {
      nextLevel = Math.min(5, nextLevel + 1);
      const days = SRS_INTERVAL_DAYS[Math.max(0, nextLevel - 1)] || 1;
      nextReviewAt.setDate(nextReviewAt.getDate() + days);
      isCorrectIncrement = 1;
    } else if (rating === 'easy') {
      nextLevel = Math.min(5, nextLevel + 2);
      const days = SRS_INTERVAL_DAYS[Math.max(0, nextLevel - 1)] || 3;
      nextReviewAt.setDate(nextReviewAt.getDate() + days);
      isCorrectIncrement = 1;
    }

    return { nextLevel, nextReviewAt, lastReviewedAt: now, isCorrectIncrement };
  }

  private mergeSharedProgress(doc: any, prog?: any) {
    const base = {
      ...doc,
      id: doc._id ? doc._id.toString() : doc.id,
      userId: doc.userId ? doc.userId.toString() : undefined,
      isShared: Boolean(doc.isShared),
    };
    if (!prog) return base;
    return {
      ...base,
      isSaved: Boolean(prog.isSaved),
      srsLevel: typeof prog.srsLevel === 'number' ? prog.srsLevel : base.srsLevel,
      nextReviewAt: prog.nextReviewAt || base.nextReviewAt,
      lastReviewedAt: prog.lastReviewedAt || base.lastReviewedAt,
      reviewCount: typeof prog.reviewCount === 'number' ? prog.reviewCount : base.reviewCount,
      correctCount: typeof prog.correctCount === 'number' ? prog.correctCount : base.correctCount,
    };
  }

  public async getAllVocab(userId?: string) {
    const personalFilter = userId
      ? { userId, isShared: { $ne: true } }
      : { $or: [{ userId: null }, { userId: { $exists: false } }], isShared: { $ne: true } };

    const [personalDocs, sharedDocs, progressDocs] = await Promise.all([
      VocabModel.find(personalFilter).sort({ nextReviewAt: 1, createdAt: -1 }).lean(),
      VocabModel.find({ isShared: true }).sort({ createdAt: -1 }).lean(),
      userId ? UserVocabProgressModel.find({ userId }).lean() : Promise.resolve([]),
    ]);

    const progressMap = new Map<string, any>();
    for (const p of progressDocs as any[]) {
      progressMap.set(String(p.vocabId), p);
    }

    const seenWords = new Set<string>();
    const merged: any[] = [];

    for (const item of personalDocs as any[]) {
      seenWords.add(String(item.word || '').trim().toLowerCase());
      merged.push(this.mergeSharedProgress(item));
    }

    for (const item of sharedDocs as any[]) {
      const key = String(item.word || '').trim().toLowerCase();
      if (seenWords.has(key)) continue;
      seenWords.add(key);
      merged.push(this.mergeSharedProgress(item, progressMap.get(String(item._id))));
    }

    merged.sort((a, b) => {
      const ta = a.nextReviewAt ? new Date(a.nextReviewAt).getTime() : 0;
      const tb = b.nextReviewAt ? new Date(b.nextReviewAt).getTime() : 0;
      return ta - tb;
    });

    return merged;
  }

  public async createSingleVocab(payload: Partial<ExtractedVocabItem> & { isSaved?: boolean }, userId?: string) {
    const cleanWord = payload.word?.trim() || '';
    const scopeQuery = userId
      ? { userId, isShared: { $ne: true } }
      : { $or: [{ userId: null }, { userId: { $exists: false } }], isShared: { $ne: true } };

    const escaped = cleanWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const existing = await VocabModel.findOne({
      ...scopeQuery,
      word: { $regex: `^${escaped}$`, $options: 'i' },
    }).lean();

    if (existing) {
      throw new Error(`Từ "${cleanWord}" đã có trong kho từ vựng của bạn.`);
    }

    const created = await VocabModel.create({
      userId: userId || undefined,
      isShared: false,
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
      nextReviewAt: new Date(),
    });

    const json = created.toJSON() as any;
    return {
      ...json,
      id: json.id || created._id.toString(),
      isShared: false,
    };
  }

  public async bulkInsertVocab(
    items: Partial<ExtractedVocabItem>[],
    userId?: string,
    options?: {
      isShared?: boolean;
      level?: 'all' | 'foundation' | 'band_5_6' | 'band_65_plus';
      uploadedBy?: string;
    }
  ) {
    const isSharedMode = Boolean(options?.isShared);
    const scopeQuery = isSharedMode
      ? { isShared: true }
      : userId
      ? { userId, isShared: { $ne: true } }
      : { $or: [{ userId: null }, { userId: { $exists: false } }], isShared: { $ne: true } };

    const existingDocs = await VocabModel.find(scopeQuery).select('word').lean();
    const existingSet = new Set(existingDocs.map((d: any) => String(d.word).trim().toLowerCase()));

    const toInsert: any[] = [];
    let skippedCount = 0;

    for (const item of items) {
      const cleanWord = item.word?.trim();
      const cleanMeaning = item.meaning?.trim();
      if (!cleanWord || !cleanMeaning) {
        skippedCount++;
        continue;
      }

      const key = cleanWord.toLowerCase();
      if (existingSet.has(key)) {
        skippedCount++;
        continue;
      }

      existingSet.add(key);
      toInsert.push({
        userId: isSharedMode ? undefined : userId || undefined,
        isShared: isSharedMode,
        uploadedBy: options?.uploadedBy || undefined,
        level: options?.level || 'all',
        word: cleanWord,
        phonetic: item.phonetic?.trim() || '',
        partOfSpeech: item.partOfSpeech?.trim() || '',
        meaning: cleanMeaning,
        example: item.example?.trim() || '',
        exampleTranslation: item.exampleTranslation?.trim() || '',
        topic: classifyTopicByKeywords(
          cleanWord,
          cleanMeaning,
          item.example || '',
          item.topic
        ),
        srsLevel: 0,
        nextReviewAt: new Date(),
        reviewCount: 0,
        correctCount: 0,
      });
    }

    const insertedDocs = toInsert.length > 0 ? await VocabModel.insertMany(toInsert) : [];
    return {
      insertedCount: insertedDocs.length,
      skippedCount,
      words: insertedDocs.map((doc: any) => {
        const json = doc.toJSON();
        return { ...json, id: json.id || doc._id.toString(), isShared: isSharedMode };
      }),
    };
  }

  public async reviewVocab(id: string, rating: ReviewRating, userId?: string) {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    const vocab = await VocabModel.findById(id);
    if (!vocab) return null;

    if (vocab.isShared) {
      if (!userId) {
        const next = this.computeNextSrsState(vocab.srsLevel || 0, rating);
        return this.mergeSharedProgress(vocab.toJSON(), {
          isSaved: Boolean(vocab.isSaved),
          srsLevel: next.nextLevel,
          nextReviewAt: next.nextReviewAt,
          lastReviewedAt: next.lastReviewedAt,
          reviewCount: (vocab.reviewCount || 0) + 1,
          correctCount: (vocab.correctCount || 0) + next.isCorrectIncrement,
        });
      }

      const existingProg = await UserVocabProgressModel.findOne({ userId, vocabId: vocab._id }).lean();
      const next = this.computeNextSrsState(existingProg?.srsLevel ?? 0, rating);
      const updatedProg = await UserVocabProgressModel.findOneAndUpdate(
        { userId, vocabId: vocab._id },
        {
          $set: {
            srsLevel: next.nextLevel,
            nextReviewAt: next.nextReviewAt,
            lastReviewedAt: next.lastReviewedAt,
          },
          $inc: {
            reviewCount: 1,
            correctCount: next.isCorrectIncrement,
          },
        },
        { upsert: true, new: true }
      ).lean();

      return this.mergeSharedProgress(vocab.toJSON(), updatedProg);
    }

    if (userId && vocab.userId && vocab.userId.toString() !== userId) {
      return null;
    }
    if (userId && !vocab.userId) {
      vocab.userId = userId as any;
    }

    const next = this.computeNextSrsState(vocab.srsLevel || 0, rating);
    vocab.srsLevel = next.nextLevel;
    vocab.nextReviewAt = next.nextReviewAt;
    vocab.lastReviewedAt = next.lastReviewedAt;
    vocab.reviewCount = (vocab.reviewCount || 0) + 1;
    vocab.correctCount = (vocab.correctCount || 0) + next.isCorrectIncrement;

    const saved = await vocab.save();
    return this.mergeSharedProgress(saved.toJSON());
  }

  public async updateVocab(id: string, updates: Partial<ExtractedVocabItem>, userId?: string) {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    const vocab = await VocabModel.findById(id);
    if (!vocab) return null;

    if (vocab.isShared) {
      if (!userId || (updates as any).isSaved === undefined) {
        return this.mergeSharedProgress(vocab.toJSON());
      }
      const prog = await UserVocabProgressModel.findOneAndUpdate(
        { userId, vocabId: vocab._id },
        { $set: { isSaved: Boolean((updates as any).isSaved) } },
        { upsert: true, new: true }
      ).lean();
      return this.mergeSharedProgress(vocab.toJSON(), prog);
    }

    if (userId && vocab.userId && vocab.userId.toString() !== userId) {
      return null;
    }
    if (userId && !vocab.userId) {
      vocab.userId = userId as any;
    }

    if (updates.word !== undefined) vocab.word = updates.word.trim();
    if (updates.phonetic !== undefined) vocab.phonetic = updates.phonetic.trim();
    if (updates.partOfSpeech !== undefined) vocab.partOfSpeech = updates.partOfSpeech.trim();
    if (updates.meaning !== undefined) vocab.meaning = updates.meaning.trim();
    if (updates.example !== undefined) vocab.example = updates.example.trim();
    if (updates.exampleTranslation !== undefined) vocab.exampleTranslation = updates.exampleTranslation.trim();
    if (updates.topic !== undefined) vocab.topic = updates.topic.trim() || 'Chung';
    if ((updates as any).isSaved !== undefined) vocab.isSaved = Boolean((updates as any).isSaved);

    const saved = await vocab.save();
    return this.mergeSharedProgress(saved.toJSON());
  }

  public async deleteVocab(id: string, userId?: string): Promise<boolean> {
    if (!mongoose.Types.ObjectId.isValid(id)) return false;
    const query: any = { _id: id, isShared: { $ne: true } };
    if (userId) {
      query.$or = [{ userId }, { userId: null }, { userId: { $exists: false } }];
    } else {
      query.$or = [{ userId: null }, { userId: { $exists: false } }];
    }
    const deleted = await VocabModel.findOneAndDelete(query);
    return !!deleted;
  }

  public async deleteAllVocab(userId?: string): Promise<number> {
    const scopeQuery = userId
      ? { userId, isShared: { $ne: true } }
      : { $or: [{ userId: null }, { userId: { $exists: false } }], isShared: { $ne: true } };
    const res = await VocabModel.deleteMany(scopeQuery);
    if (userId) {
      await UserVocabProgressModel.deleteMany({ userId });
    }
    return res.deletedCount || 0;
  }

  /**
   * Automatically re-tag existing uncategorized ("Chung" / "Đời sống" / empty) words into domain tags
   */
  public async autoTagExistingVocab(userId?: string) {
    const scopeQuery = userId
      ? { userId }
      : { $or: [{ userId: null }, { userId: { $exists: false } }] };

    const docs = await VocabModel.find(scopeQuery);
    let updatedCount = 0;

    for (const doc of docs) {
      const curr = (doc.topic || '').trim().toLowerCase();
      if (!curr || curr === 'chung' || curr === 'tự động' || curr === 'từ ảnh') {
        const nextTopic = classifyTopicByKeywords(doc.word, doc.meaning, doc.example || '');
        if (nextTopic !== doc.topic) {
          doc.topic = nextTopic;
          await doc.save();
          updatedCount++;
        }
      }
    }

    const words = await this.getAllVocab(userId);
    return { updatedCount, words };
  }

  /**
   * Evaluate a user's English sentence using a target vocabulary word via Genncore English Expert AI.
   */
  public async checkSentenceUsage(input: {
    word: string;
    meaning?: string;
    partOfSpeech?: string;
    userSentence: string;
    customApiKey?: string;
  }) {
    const word = input.word.trim();
    const userSentence = input.userSentence.trim();
    if (!word || !userSentence) {
      throw new Error('Vui lòng nhập từ vựng và câu tiếng Anh của bạn.');
    }

    const prompt = [
      `Bạn là Chuyên gia Ngôn ngữ Anh & Giám khảo IELTS/TESOL (8.5+) của hệ thống Genncore.`,
      `Nhiệm vụ: Chấm, sửa lỗi và nâng cấp câu tiếng Anh cho học viên Việt Nam đang luyện tập với từ mục tiêu:`,
      `- Từ mục tiêu: "${word}"${input.partOfSpeech ? ` (${input.partOfSpeech})` : ''}${input.meaning ? ` — nghĩa: "${input.meaning}"` : ''}.`,
      `- Câu học viên viết: "${userSentence}"`,
      ``,
      `Tiêu chí chấm chuyên sâu:`,
      `1. Ngữ pháp (thì động từ, hòa hợp chủ vị, mạo từ, giới từ, cấu trúc câu).`,
      `2. Collocation & Ngữ cảnh: từ "${word}" có được dùng đúng từ loại và tự nhiên như người bản ngữ không?`,
      `3. Gợi ý câu thay thế tự nhiên, giàu sắc thái hơn (nâng band/giao tiếp mượt mà) mà vẫn giữ nguyên ý học viên.`,
      ``,
      `Trả về DUY NHẤT JSON thuần túy (KHÔNG bọc markdown \`\`\`) đúng cấu trúc:`,
      `{`,
      `  "isCorrect": true/false,`,
      `  "score": số nguyên từ 1 đến 10,`,
      `  "feedbackVi": "Nhận xét súc tích, khích lệ bằng tiếng Việt: khen điểm đúng, chỉ rõ lỗi ngữ pháp/giới từ/collocation nếu có và giải thích ngắn vì sao",`,
      `  "correctedSentence": "Câu tiếng Anh đã sửa chuẩn xác & tự nhiên như người bản ngữ",`,
      `  "naturalTranslationVi": "Bản dịch tiếng Việt mượt mà của correctedSentence"`,
      `}`,
    ].join('\n');

    const data = await this.callGemini(
      {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.35,
          maxOutputTokens: 600,
          responseMimeType: 'application/json',
        },
      },
      input.customApiKey
    );

    const rawText = this.extractTextFromGemini(data);
    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    const startIdx = cleaned.indexOf('{');
    const endIdx = cleaned.lastIndexOf('}');
    if (startIdx === -1 || endIdx === -1) {
      throw new Error('AI chưa trả về kết quả chấm câu hợp lệ, bạn thử lại nhé.');
    }

    const parsed = JSON.parse(cleaned.slice(startIdx, endIdx + 1));
    return {
      isCorrect: Boolean(parsed.isCorrect),
      score: Math.min(10, Math.max(1, Number(parsed.score) || 7)),
      feedbackVi: String(parsed.feedbackVi || '').trim() || 'Câu của bạn khá ổn!',
      correctedSentence: String(parsed.correctedSentence || userSentence).trim(),
      naturalTranslationVi: String(parsed.naturalTranslationVi || '').trim(),
    };
  }

  /**
   * Synthesize English speech MP3 using @andresaya/edge-tts neural voices with in-memory LRU cache.
   */
  public async synthesizeSpeech(input: {
    text: string;
    voice?: string;
    rate?: string;
  }): Promise<Buffer> {
    const cleanText = input.text.trim().slice(0, 400);
    if (!cleanText) {
      throw new Error('Nội dung cần đọc đang trống.');
    }

    const allowedVoices = new Set([
      'en-US-AriaNeural',
      'en-US-GuyNeural',
      'en-US-JennyNeural',
      'en-US-ChristopherNeural',
      'en-US-EmmaMultilingualNeural',
      'en-GB-SoniaNeural',
      'en-GB-RyanNeural',
      'en-AU-NatashaNeural',
      'en-AU-WilliamNeural',
      'en-CA-ClaraNeural',
    ]);

    const voice = input.voice && allowedVoices.has(input.voice) ? input.voice : 'en-US-AriaNeural';
    const rate = input.rate && /^[+-]?\d+%$/.test(input.rate) ? input.rate : '+0%';
    const cacheKey = `${voice}|${rate}|${cleanText.toLowerCase()}`;

    const cached = this.ttsCache.get(cacheKey);
    if (cached) {
      return cached;
    }

    const tts = new EdgeTTS();
    const result = await tts.generate(cleanText, voice, { rate });
    const audioBuffer = result.audio;

    if (this.ttsCache.size >= 200) {
      const oldestKey = this.ttsCache.keys().next().value;
      if (oldestKey) this.ttsCache.delete(oldestKey);
    }
    this.ttsCache.set(cacheKey, audioBuffer);
    return audioBuffer;
  }

  /**
   * Smart Dictionary lookup supporting standard words, Modal Verbs, Idioms (IDM), and Phrasal Verbs.
   */
  public async lookupDictionary(input: {
    query: string;
    category?: 'auto' | 'word' | 'modal_verb' | 'idiom' | 'phrasal_verb';
    customApiKey?: string;
  }) {
    const query = input.query.trim().replace(/\s+/g, ' ');
    if (!query) {
      throw new Error('Vui lòng nhập từ, modal verb, idiom hoặc phrasal verb cần tra.');
    }

    const cat = input.category || 'auto';
    const cacheKey = `v2|${cat}|${query.toLowerCase()}`;
    const cachedEntry = this.dictionaryCache.get(cacheKey);
    if (cachedEntry) {
      return cachedEntry;
    }

    const hasLetters = /[a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(query);
    const looksLikeGibberish =
      !hasLetters ||
      (!query.includes(' ') && query.length > 42) ||
      (!query.includes(' ') && /(.)\1{4,}/i.test(query));

    if (looksLikeGibberish) {
      return this.buildNotFoundDictionaryEntry(
        query,
        `Chuỗi "${query}" không giống một từ hay cụm từ hợp lệ trong tiếng Anh hoặc tiếng Việt.`,
        []
      );
    }

    const builtInEntry = this.getBuiltInDictionaryEntry(query);
    if (builtInEntry && (cat === 'auto' || builtInEntry.category === cat)) {
      const result = { found: true, ...builtInEntry };
      this.dictionaryCache.set(cacheKey, result);
      return result;
    }

    const hasVietnamese = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(
      query
    );
    const isSingleEnglishWord = !hasVietnamese && /^[a-zA-Z]+(?:-[a-zA-Z]+)*$/.test(query);

    // Pre-verify single English words against FreeDictionary/Wiktionary (~150-350ms) so Gemini gets grounded signal
    const freeDictCheck = isSingleEnglishWord
      ? await this.probeFreeDictionary(query)
      : ({ status: 'error', synonyms: [], antonyms: [] } as const);

    const groundingSignal = isSingleEnglishWord
      ? freeDictCheck.status === 'found'
        ? `TÍN HIỆU TỪ ĐIỂN CHUẨN: Đã xác nhận từ "${freeDictCheck.canonicalWord || query}" TỒN TẠI trên FreeDictionary/Wiktionary${
            freeDictCheck.phonetic ? ` (IPA tham khảo: ${freeDictCheck.phonetic})` : ''
          }.`
        : freeDictCheck.status === 'not_found'
        ? `CẢNH BÁO XÁC THỰC TỪ ĐIỂN: Hệ thống tra cứu từ điển chuẩn (FreeDictionary/Wiktionary) trả về KHÔNG TÌM THẤY mục từ "${query}". Hãy kiểm tra CỰC KỲ KHẮT KHE: nếu "${query}" là từ bịa đặt / tự ghép tiền tố-hậu tố không có thật (vd: danh từ + -ally như "concentrationally", "beautifullness", "fastly", "unpossible"), từ sai chính tả hoặc vô nghĩa → BẮT BUỘC đặt "existsInDictionary": false và gợi ý 3-5 từ THẬT đúng chính tả/tự nhiên hơn. CHỈ đặt true nếu 100% chắc chắn đây là biến thể chia động từ/số nhiều hợp lệ của một từ chuẩn hoặc thuật ngữ/từ mới thực sự có trong Oxford/Cambridge.`
        : ''
      : '';

    const catHint =
      cat === 'modal_verb'
        ? 'CHẾ ĐỘ CHUYÊN GIA MODAL VERBS: Nếu hợp lệ, hãy phân tích đầy đủ công thức hiện tại/tương lai (S + modal + V0), dạng suy đoán quá khứ (S + modal + have + V3 nếu có), mức độ chắc chắn/bắt buộc/lịch sự, và phân biệt với các modal verb dễ nhầm lẫn.'
        : cat === 'idiom'
        ? 'CHẾ ĐỘ CHUYÊN GIA IDIOMS (THÀNH NGỮ): Nếu hợp lệ, hãy giải thích sắc nét nghĩa bóng thực tế, nghĩa đen/nguồn gốc ngắn giúp nhớ lâu, hoàn cảnh giao tiếp phù hợp và cảnh báo nếu dễ dùng sai ngữ cảnh.'
        : cat === 'phrasal_verb'
        ? 'CHẾ ĐỘ CHUYÊN GIA PHRASAL VERBS: Nếu hợp lệ, hãy liệt kê các tầng nghĩa thông dụng nhất, ghi rõ Separable hay Inseparable, kèm giới từ bắt buộc đi sau.'
        : cat === 'word'
        ? 'CHẾ ĐỘ TỪ ĐIỂN CHUẨN: Nếu từ thực sự tồn tại trong từ điển chuẩn, nêu chính xác IPA, từ loại, các nét nghĩa thông dụng nhất, collocations hay đi kèm và lỗi người Việt hay mắc phải.'
        : 'Hãy tự nhận diện chính xác xem đây là word, modal_verb, idiom hay phrasal_verb (sau khi đã xác nhận nó thực sự tồn tại), rồi phân tích sâu đúng theo chuẩn chuyên gia TESOL.';

    const prompt = [
      `Bạn là Chuyên gia Từ điển học Song ngữ Anh-Việt & Giảng viên TESOL/IELTS 8.5+ của hệ thống Genncore.`,
      `Mục cần tra cứu (có thể là Tiếng Anh HOẶC Tiếng Việt): "${query}"`,
      groundingSignal,
      catHint,
      ``,
      `QUY TẮC BẮT BUỘC VỀ TÍNH TRUNG THỰC (KHÔNG GƯỢNG ÉP / KHÔNG BỊA ĐẶT):`,
      `1. BƯỚC 1 (XÁC THỰC TỒN TẠI TRƯỚC TIÊN):`,
      `   - Nếu đầu vào là TIẾNG ANH (hoặc chữ Latin không dấu): kiểm tra xem "${query}" có THỰC SỰ TỒN TẠI như một mục từ/cụm từ chính thống trong các từ điển chuẩn (Oxford, Cambridge, Merriam-Webster, Collins) hoặc là modal verb / idiom / phrasal verb được bản ngữ công nhận hay không.`,
      `   - TUYỆT ĐỐI CẤM: KHÔNG tự suy diễn hay bịa nghĩa cho từ ghép sai hậu tố/tiền tố không có thật (vd: "concentrationally", "beautifullness", "fastly", "unpossible"), KHÔNG gượng ép tạo IPA giả, KHÔNG viết kiểu "trạng từ hiếm gặp được cấu thành từ..." để lấp liếm cho từ sai/không tồn tại.`,
      `   - Nếu là từ KHÔNG tồn tại, từ tự chế, sai chính tả hoặc vô nghĩa: BẮT BUỘC đặt "existsInDictionary": false, giải thích rõ lý do trong "existenceCheckNoteVi", đưa tối đa 5 từ/cụm tiếng Anh THẬT sát nghĩa hoặc đúng chính tả vào "suggestions", và để trống ("") hoặc [] các trường còn lại.`,
      `2. BƯỚC 2 (CHỈ KHI "existsInDictionary": true):`,
      `   - Nếu đầu vào là TIẾNG VIỆT (tra Việt → Anh): chọn từ, Modal Verb, Idiom hoặc Phrasal Verb TIẾNG ANH chuẩn xác & tự nhiên nhất làm "term" (bằng tiếng Anh), điền IPA chuẩn, giải thích các cách diễn đạt trong "detailedExplanationVi", đưa lựa chọn khác vào "synonyms", và viết "examples".`,
      `   - Nếu đầu vào là TIẾNG ANH (tra Anh → Việt): "term" giữ chuẩn chính tả tiếng Anh, giải thích chi tiết bằng tiếng Việt.`,
      ``,
      `Trả về DUY NHẤT một JSON object hợp lệ (KHÔNG bọc markdown \`\`\`) với đúng thứ tự trường sau:`,
      `{`,
      `  "existsInDictionary": true,`,
      `  "existenceCheckNoteVi": "Giải thích ngắn gọn căn cứ xác thực; nếu false thì nêu rõ vì sao không có trong từ điển chuẩn",`,
      `  "suggestions": ["chỉ điền các từ/cụm tiếng Anh THẬT gợi ý thay thế nếu existsInDictionary là false"],`,
      `  "term": "Từ hoặc cụm từ TIẾNG ANH chuẩn chính tả (để trống nếu false)",`,
      `  "category": "word" | "modal_verb" | "idiom" | "phrasal_verb",`,
      `  "phonetic": "Phiên âm IPA chuẩn (để trống nếu false)",`,
      `  "partOfSpeech": "Loại từ ngắn gọn (noun, verb, modal verb, idiom, phrasal verb...)",`,
      `  "shortMeaningVi": "Nghĩa tiếng Việt súc tích, chuẩn xác nhất (để trống nếu false)",`,
      `  "detailedExplanationVi": "Giải thích chuyên sâu các tầng nghĩa bằng tiếng Việt mạch lạc",`,
      `  "grammarFormula": "Công thức / cấu trúc sử dụng chi tiết",`,
      `  "usageNotesVi": "Mẹo ghi nhớ, sắc thái, collocations hay dùng và lỗi người Việt hay sai",`,
      `  "synonyms": ["từ/cụm tiếng Anh đồng nghĩa tự nhiên 1", "2", "3"],`,
      `  "antonyms": ["từ/cụm tiếng Anh trái nghĩa 1", "2"],`,
      `  "examples": [`,
      `    { "en": "Câu ví dụ giao tiếp/công việc tự nhiên", "vi": "Dịch tiếng Việt tự nhiên" },`,
      `    { "en": "Câu ví dụ nâng cao / học thuật", "vi": "Dịch tiếng Việt tự nhiên" }`,
      `  ],`,
      `  "suggestedTopic": "Modal Verbs" | "Idioms" | "Phrasal Verbs" | "IT & Tech" | "Kinh doanh" | "IELTS & Học thuật" | "Giao tiếp" | "Đời sống"`,
      `}`,
    ]
      .filter(Boolean)
      .join('\n');

    let finalEntry: any = null;
    try {
      const data = await this.callGemini(
        {
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 2048,
            responseMimeType: 'application/json',
          },
        },
        input.customApiKey,
        14000
      );

      const rawText = this.extractTextFromGemini(data);
      const parsed = this.parseJsonObjectFromGemini(
        rawText,
        'Không tra được định dạng từ điển hợp lệ, bạn bấm "Tra ngay" lại nhé.'
      );

      const rawExistsFlag = parsed.existsInDictionary;
      const explicitNotFound = rawExistsFlag === false || rawExistsFlag === 'false';
      const checkNote = String(parsed.existenceCheckNoteVi || '').trim();
      const shortMeaningVi = String(parsed.shortMeaningVi || '').trim();
      const detailedExplanationVi = String(parsed.detailedExplanationVi || '').trim();
      const grammarFormula = String(parsed.grammarFormula || '').trim();
      const usageNotesVi = String(parsed.usageNotesVi || '').trim();
      const suggestions = Array.isArray(parsed.suggestions) ? parsed.suggestions.map(String) : [];

      // Safety net: catch cases where Gemini admits the word doesn't exist / isn't accepted even if it left existsInDictionary true
      const combinedNotesLower = `${checkNote} ${detailedExplanationVi} ${grammarFormula} ${usageNotesVi}`.toLowerCase();
      const admittedNonExistent =
        /(không tồn tại|chưa tồn tại|từ tự chế|từ tự tạo|không có trong từ điển|không được chấp nhận trong từ điển|không khuyến khích sử dụng|không được công nhận|not a (real|valid|standard) (english )?word|does not exist in standard)/i.test(
          combinedNotesLower
        ) &&
        (!isSingleEnglishWord || freeDictCheck.status !== 'found');

      if (explicitNotFound || admittedNonExistent || !shortMeaningVi) {
        finalEntry = this.buildNotFoundDictionaryEntry(
          query,
          checkNote ||
            `Từ/cụm "${query}" không tồn tại hoặc không được công nhận trong từ điển tiếng Anh chuẩn. Bạn hãy kiểm tra lại chính tả hoặc dùng các gợi ý tự nhiên bên dưới.`,
          suggestions
        );
      } else {
        const resolvedCategory = ['word', 'modal_verb', 'idiom', 'phrasal_verb'].includes(parsed.category)
          ? parsed.category
          : cat === 'auto'
          ? 'word'
          : cat;

        const fallbackTopic =
          resolvedCategory === 'modal_verb'
            ? 'Modal Verbs'
            : resolvedCategory === 'idiom'
            ? 'Idioms'
            : resolvedCategory === 'phrasal_verb'
            ? 'Phrasal Verbs'
            : classifyTopicByKeywords(query, shortMeaningVi, '');

        finalEntry = {
          found: true,
          term: String(
            parsed.term || (freeDictCheck.status === 'found' ? freeDictCheck.canonicalWord : '') || query
          ).trim(),
          category: resolvedCategory,
          phonetic: String(
            parsed.phonetic || (freeDictCheck.status === 'found' ? freeDictCheck.phonetic : '') || ''
          ).trim(),
          partOfSpeech: String(
            parsed.partOfSpeech || (freeDictCheck.status === 'found' ? freeDictCheck.partOfSpeech : '') || ''
          ).trim(),
          shortMeaningVi: shortMeaningVi || detailedExplanationVi,
          detailedExplanationVi,
          grammarFormula,
          usageNotesVi,
          synonyms: Array.isArray(parsed.synonyms) ? parsed.synonyms.map(String).filter(Boolean).slice(0, 6) : [],
          antonyms: Array.isArray(parsed.antonyms) ? parsed.antonyms.map(String).filter(Boolean).slice(0, 6) : [],
          examples: Array.isArray(parsed.examples)
            ? parsed.examples
                .filter((ex: any) => ex && ex.en)
                .slice(0, 3)
                .map((ex: any) => ({ en: String(ex.en).trim(), vi: String(ex.vi || '').trim() }))
            : [],
          suggestedTopic: String(parsed.suggestedTopic || fallbackTopic).trim(),
          notFoundReasonVi: '',
          suggestions: [] as string[],
        };
      }
    } catch (geminiErr: any) {
      // Seamless resilient fallback when Gemini API spikes with 503 high demand or rate limits
      console.warn('[Dictionary] Gemini unavailable, switching to bilingual fallback:', geminiErr?.message);
      finalEntry = await this.lookupDictionaryFallback(query, cat);
    }

    if (finalEntry && (finalEntry.found === false || (finalEntry.term && finalEntry.shortMeaningVi))) {
      if (this.dictionaryCache.size >= 300) {
        const oldest = this.dictionaryCache.keys().next().value;
        if (oldest) this.dictionaryCache.delete(oldest);
      }
      this.dictionaryCache.set(cacheKey, finalEntry);
    }
    return finalEntry;
  }

  /**
   * Friendly IELTS 8.0+ English Tutor Mini-Chatbot supporting Q&A, grammar, idioms, and roleplay.
   */
  public async englishTutorChat(input: {
    message?: string;
    imageBase64?: string;
    mimeType?: string;
    history?: Array<{ role: 'user' | 'assistant'; text: string }>;
    activeWord?: { word: string; meaning?: string; partOfSpeech?: string } | null;
    customApiKey?: string;
  }) {
    const rawMessage = (input.message || '').trim();
    const hasImage = Boolean(input.imageBase64 && input.imageBase64.trim());
    if (!rawMessage && !hasImage) {
      throw new Error('Hãy nhập câu hỏi, câu tiếng Anh hoặc dán hình ảnh bạn muốn hỏi.');
    }

    const message =
      rawMessage ||
      'Hãy đọc nội dung tiếng Anh trong hình ảnh này, giải thích đáp án/ngữ pháp/từ vựng chi tiết giúp mình.';

    let resolvedImagePart: { inlineData: { mimeType: string; data: string } } | null = null;
    if (hasImage && input.imageBase64) {
      const trimmedImg = input.imageBase64.trim();
      const match = trimmedImg.match(/^data:([^;]+);base64,([\s\S]+)$/);
      const resolvedMime = match ? match[1].trim() : input.mimeType || 'image/jpeg';
      const rawBase64 = (match ? match[2] : trimmedImg).replace(/\s+/g, '');
      if (!rawBase64 || rawBase64.length < 16) {
        throw new Error('Dữ liệu hình ảnh không hợp lệ.');
      }
      resolvedImagePart = {
        inlineData: {
          mimeType: resolvedMime,
          data: rawBase64,
        },
      };
    }

    const recentHistory = Array.isArray(input.history) ? input.history.slice(-6) : [];
    const historyBlock = recentHistory
      .map((m) => `${m.role === 'user' ? 'Học viên' : 'Gia sư'}: ${m.text}`)
      .join('\n');

    const activeContext = input.activeWord?.word
      ? `Từ học viên đang mở học trên thẻ: "${input.activeWord.word}"${
          input.activeWord.partOfSpeech ? ` (${input.activeWord.partOfSpeech})` : ''
        }${input.activeWord.meaning ? ` — nghĩa: "${input.activeWord.meaning}"` : ''}.`
      : '';

    const prompt = [
      `Bạn là **Genncore IELTS 8.0+ Tutor** — Gia sư tiếng Anh thông minh, tự nhiên, gần gũi (IELTS 8.0+ / TESOL).`,
      `NGUYÊN TẮC QUAN TRỌNG ĐỂ TRẢ LỜI TỰ NHIÊN (KHÔNG KHUÔN MẪU):`,
      `- KHÔNG lặp lại câu chào sáo rỗng ("Chào cậu nha!"...) ở mọi lượt. Hãy trả lời thẳng vào trọng tâm câu hỏi một cách tự nhiên, linh hoạt như người thật đang kèm 1-1.`,
      `- Nếu học viên hỏi bằng TIẾNG VIỆT (hỏi ngữ pháp, bí quyết học, phân biệt từ, Idioms, Phrasal Verbs): đặt "primaryMode": "vi_explain", giải thích mạch lạc bằng tiếng Việt trong "explanationVi", chỉ điền "replyEn" khi thực sự có 1 câu ví dụ tiếng Anh cụ thể cần luyện nghe (nếu không cần thì để "replyEn": "").`,
      `- Nếu học viên nhắn bằng TIẾNG ANH để luyện chat / roleplay: đặt "primaryMode": "en_chat", trả lời tự nhiên bằng tiếng Anh Band 8.0 ở "replyEn", và góp ý/nâng cấp câu ngắn gọn bằng tiếng Việt ở "explanationVi" (hoặc để ngắn gọn khích lệ).`,
      resolvedImagePart
        ? `- Học viên CÓ ĐÍNH KÈM HÌNH ẢNH (bài tập trắc nghiệm, đoạn văn, ảnh sách, câu hỏi tiếng Anh...). Hãy đọc chính xác nội dung trong ảnh, phân tích/chữa bài hoặc giải thích từ vựng/ngữ pháp chi tiết từng bước bằng tiếng Việt, chỉ ra đáp án đúng & vì sao các phương án khác sai (nếu là bài tập).`
        : '',
      `- Dùng **...** để làm nổi bật các từ khóa/công thức quan trọng, và đánh số 1. 2. 3. gọn gàng khi liệt kê nhiều ý.`,
      activeContext,
      historyBlock ? `Lịch sử trò chuyện gần đây:\n${historyBlock}` : '',
      `Tin nhắn mới của học viên: "${message}"`,
      ``,
      `Trả về DUY NHẤT JSON thuần túy (KHÔNG bọc markdown \`\`\`) đúng cấu trúc:`,
      `{`,
      `  "primaryMode": "vi_explain" | "en_chat",`,
      `  "replyEn": "Câu trả lời hội thoại hoặc câu ví dụ tiếng Anh cụ thể (rỗng nếu chỉ giải thích tiếng Việt)",`,
      `  "explanationVi": "Nội dung giải thích / trả lời chính bằng tiếng Việt rõ ràng, nhấn mạnh từ khóa bằng **từ khóa**",`,
      `  "bonusVocab": { "word": "từ/cụm tiếng Anh hay", "phonetic": "/ipa/", "meaning": "nghĩa tiếng Việt ngắn", "topic": "IELTS & Học thuật" } | null`,
      `}`,
    ]
      .filter(Boolean)
      .join('\n');

    const parts: any[] = [{ text: prompt }];
    if (resolvedImagePart) {
      parts.push(resolvedImagePart);
    }

    const data = await this.callGemini(
      {
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: resolvedImagePart ? 0.45 : 0.65,
          maxOutputTokens: resolvedImagePart ? 1200 : 900,
          responseMimeType: 'application/json',
        },
      },
      input.customApiKey,
      resolvedImagePart ? 20000 : 14000
    );

    const rawText = this.extractTextFromGemini(data);
    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    const startIdx = cleaned.indexOf('{');
    const endIdx = cleaned.lastIndexOf('}');
    if (startIdx === -1 || endIdx === -1) {
      return {
        primaryMode: 'vi_explain' as const,
        replyEn: '',
        explanationVi: rawText.trim() || 'Mình đây! Bạn muốn hỏi ngữ pháp, từ vựng hay luyện nói tiếng Anh cùng mình nào?',
        bonusVocab: null,
        visionUsed: Boolean(resolvedImagePart),
      };
    }

    let parsed: any = null;
    try {
      parsed = JSON.parse(cleaned.slice(startIdx, endIdx + 1));
    } catch {
      return {
        primaryMode: 'vi_explain' as const,
        replyEn: '',
        explanationVi: cleaned.replace(/[{}"]/g, '').trim() || 'Mình đây! Bạn muốn hỏi gì về tiếng Anh nào?',
        bonusVocab: null,
        visionUsed: Boolean(resolvedImagePart),
      };
    }

    return {
      primaryMode: parsed.primaryMode === 'en_chat' ? ('en_chat' as const) : ('vi_explain' as const),
      replyEn: String(parsed.replyEn || '').trim(),
      explanationVi: String(parsed.explanationVi || '').trim(),
      visionUsed: Boolean(resolvedImagePart),
      bonusVocab:
        parsed.bonusVocab && parsed.bonusVocab.word && parsed.bonusVocab.meaning
          ? {
              word: String(parsed.bonusVocab.word).trim(),
              phonetic: String(parsed.bonusVocab.phonetic || '').trim(),
              meaning: String(parsed.bonusVocab.meaning).trim(),
              topic: String(parsed.bonusVocab.topic || 'IELTS & Học thuật').trim(),
            }
          : null,
    };
  }
}

export const vocabService = new VocabService();

