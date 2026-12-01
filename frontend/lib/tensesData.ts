export type TimeFrame = 'past' | 'present' | 'future';
export type AspectType = 'simple' | 'continuous' | 'perfect' | 'perfect_continuous';

export type TenseId =
  | 'present_simple'
  | 'present_continuous'
  | 'present_perfect'
  | 'present_perfect_continuous'
  | 'past_simple'
  | 'past_continuous'
  | 'past_perfect'
  | 'past_perfect_continuous'
  | 'future_simple'
  | 'future_continuous'
  | 'future_perfect'
  | 'future_perfect_continuous';

export interface TenseSpec {
  id: TenseId;
  timeFrame: TimeFrame;
  aspect: AspectType;
  nameEn: string;
  nameVi: string;
  badgeShort: string;
  memoryHookVi: string;
  formula: {
    affirmative: string;
    negative: string;
    question: string;
    toBeNote: string;
  };
  usagesVi: string[];
  signals: string[];
  examples: Array<{
    kind: '+' | '-' | '?';
    en: string;
    vi: string;
  }>;
  commonTrap: {
    wrong: string;
    right: string;
    whyVi: string;
  };
}

export interface ConfusionPair {
  id: string;
  titleVi: string;
  subtitleVi: string;
  leftTenseId: TenseId;
  rightTenseId: TenseId;
  leftName: string;
  rightName: string;
  coreDifferenceVi: string;
  rows: Array<{
    angleVi: string;
    leftNote: string;
    rightNote: string;
    leftExample: string;
    rightExample: string;
  }>;
  quickDrills: Array<{
    id: string;
    sentence: string;
    options: [string, string];
    correctIndex: 0 | 1;
    explainVi: string;
  }>;
}

export interface PracticeQuestion {
  id: string;
  tenseId: TenseId;
  sentenceBefore: string;
  verbBase: string;
  sentenceAfter: string;
  signalKeyword: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  acceptedAnswers: string[];
  explainVi: string;
  translationVi: string;
}

export interface SentenceBuilderChallenge {
  id: string;
  tenseId: TenseId;
  tenseNameVi: string;
  promptVi: string;
  targetTokens: string[];
  distractorTokens: string[];
  explainVi: string;
}

export const TENSES_DATA: TenseSpec[] = [
  // ======================== PRESENT ========================
  {
    id: 'present_simple',
    timeFrame: 'present',
    aspect: 'simple',
    nameEn: 'Present Simple',
    nameVi: 'Hiện tại đơn',
    badgeShort: 'HTĐ',
    memoryHookVi: 'Thói quen lặp đi lặp lại, sự thật hiển nhiên, lịch trình cố định.',
    formula: {
      affirmative: 'S + V(s/es)  |  S + am/is/are + N/Adj',
      negative: 'S + do/does + not + V0  |  S + am/is/are + not',
      question: 'Do/Does + S + V0?  |  Am/Is/Are + S + ...?',
      toBeNote: 'Ngôi số ít (He/She/It) thêm -s/-es ở khẳng định và dùng does ở phủ định/hỏi.',
    },
    usagesVi: [
      'Diễn tả thói quen, hành động lặp đi lặp lại mỗi ngày.',
      'Chân lý, sự thật khoa học hoặc thông tin bền vững (nơi ở, nghề nghiệp).',
      'Thời khóa biểu tàu xe, lịch phát sóng, lịch làm việc cố định.',
    ],
    signals: ['always', 'usually', 'often', 'sometimes', 'rarely', 'every day', 'on Mondays'],
    examples: [
      { kind: '+', en: 'She drinks a cup of green tea every morning.', vi: 'Cô ấy uống một tách trà xanh mỗi sáng.' },
      { kind: '-', en: 'The library does not open on Sunday evenings.', vi: 'Thư viện không mở cửa vào tối Chủ nhật.' },
      { kind: '?', en: 'Does the train leave at 7:30 a.m.?', vi: 'Chuyến tàu có khởi hành lúc 7 giờ rưỡi sáng không?' },
    ],
    commonTrap: {
      wrong: 'She go to the gym twice a week.',
      right: 'She goes to the gym twice a week.',
      whyVi: 'Chủ ngữ số ít "She" bắt buộc chia động từ thêm -es ("goes").',
    },
  },
  {
    id: 'present_continuous',
    timeFrame: 'present',
    aspect: 'continuous',
    nameEn: 'Present Continuous',
    nameVi: 'Hiện tại tiếp diễn',
    badgeShort: 'HTTD',
    memoryHookVi: 'Đang diễn ra ngay lúc nói hoặc kế hoạch đã chốt chắc lịch gần.',
    formula: {
      affirmative: 'S + am/is/are + V-ing',
      negative: 'S + am/is/are + not + V-ing',
      question: 'Am/Is/Are + S + V-ing?',
      toBeNote: 'Không chia tiếp diễn với động từ chỉ trạng thái cảm nhận (know, believe, love, want).',
    },
    usagesVi: [
      'Hành động đang xảy ra ngay tại khoảnh khắc hiện tại.',
      'Xu hướng đang thay đổi dần hoặc tình huống tạm thời.',
      'Kế hoạch cá nhân đã hẹn lịch chắc chắn trong tương lai gần.',
    ],
    signals: ['now', 'right now', 'at the moment', 'Look!', 'Listen!', 'this week', 'tonight'],
    examples: [
      { kind: '+', en: 'I am reviewing English grammar at the moment.', vi: 'Ngay lúc này mình đang ôn lại ngữ pháp tiếng Anh.' },
      { kind: '-', en: 'They are not working in the office today.', vi: 'Hôm nay họ không làm việc ở văn phòng.' },
      { kind: '?', en: 'Are you meeting your mentor tonight?', vi: 'Tối nay bạn có gặp cố vấn của mình không?' },
    ],
    commonTrap: {
      wrong: 'I am knowing the answer right now.',
      right: 'I know the answer right now.',
      whyVi: '"Know" là động từ trạng thái (Stative Verb), không dùng dạng V-ing.',
    },
  },
  {
    id: 'present_perfect',
    timeFrame: 'present',
    aspect: 'perfect',
    nameEn: 'Present Perfect',
    nameVi: 'Hiện tại hoàn thành',
    badgeShort: 'HTHT',
    memoryHookVi: 'Bắt đầu trong quá khứ và còn chạm tới hiện tại (hoặc để lại kết quả ngay bây giờ).',
    formula: {
      affirmative: 'S + have/has + V3/ed',
      negative: 'S + have/has + not + V3/ed',
      question: 'Have/Has + S + V3/ed?',
      toBeNote: 'Không đi kèm mốc thời gian quá khứ đã đóng hẳn (yesterday, in 2019).',
    },
    usagesVi: [
      'Kinh nghiệm từng trải tính đến hiện tại (không cần nêu rõ thời điểm cụ thể).',
      'Hành động vừa mới xảy ra hoặc còn kết quả rõ rệt ở hiện tại.',
      'Sự việc bắt đầu từ quá khứ và kéo dài liên tục tới nay (for / since).',
    ],
    signals: ['already', 'just', 'yet', 'ever', 'never', 'since', 'for', 'so far', 'recently'],
    examples: [
      { kind: '+', en: 'We have lived in Da Nang since 2021.', vi: 'Chúng tôi đã sống ở Đà Nẵng từ năm 2021.' },
      { kind: '-', en: 'He has not finished his essay yet.', vi: 'Cậu ấy vẫn chưa viết xong bài luận.' },
      { kind: '?', en: 'Have you ever visited Ha Long Bay?', vi: 'Bạn đã từng ghé thăm Vịnh Hạ Long bao giờ chưa?' },
    ],
    commonTrap: {
      wrong: 'I have seen that movie last Friday.',
      right: 'I saw that movie last Friday.',
      whyVi: 'Có mốc thời gian quá khứ xác định "last Friday" nên phải dùng Quá khứ đơn.',
    },
  },
  {
    id: 'present_perfect_continuous',
    timeFrame: 'present',
    aspect: 'perfect_continuous',
    nameEn: 'Present Perfect Continuous',
    nameVi: 'Hiện tại hoàn thành tiếp diễn',
    badgeShort: 'HTHTTD',
    memoryHookVi: 'Nhấn mạnh quá trình làm liên tục không ngắt quãng từ quá khứ tới ngay bây giờ.',
    formula: {
      affirmative: 'S + have/has + been + V-ing',
      negative: 'S + have/has + not + been + V-ing',
      question: 'Have/Has + S + been + V-ing?',
      toBeNote: 'Dùng để nhấn mạnh "bao lâu rồi" (How long) thay vì "bao nhiêu cái" (How many).',
    },
    usagesVi: [
      'Nhấn mạnh tính liên tục suốt một khoảng thời gian kéo dài tới hiện tại.',
      'Giải thích nguyên nhân vừa mới dứt dẫn tới dấu hiệu hiện tại (mệt, ướt, thở dốc).',
    ],
    signals: ['all morning', 'all day', 'for hours', 'how long', 'since + mốc', 'lately'],
    examples: [
      { kind: '+', en: 'She has been practicing piano for two hours.', vi: 'Cô ấy đã tập đàn piano suốt hai tiếng đồng hồ rồi.' },
      { kind: '-', en: 'I have not been sleeping well lately.', vi: 'Dạo gần đây mình ngủ không được ngon lắm.' },
      { kind: '?', en: 'Have you been waiting here long?', vi: 'Bạn đứng đợi ở đây lâu chưa?' },
    ],
    commonTrap: {
      wrong: 'I have been writing three emails this morning.',
      right: 'I have written three emails this morning.',
      whyVi: 'Khi nêu rõ số lượng kết quả hoàn tất ("three emails"), hãy dùng Hiện tại hoàn thành.',
    },
  },

  // ======================== PAST ========================
  {
    id: 'past_simple',
    timeFrame: 'past',
    aspect: 'simple',
    nameEn: 'Past Simple',
    nameVi: 'Quá khứ đơn',
    badgeShort: 'QKĐ',
    memoryHookVi: 'Sự việc đã xảy ra và kết thúc hoàn toàn ở quá khứ, thường có mốc thời gian rõ ràng.',
    formula: {
      affirmative: 'S + V2/ed  |  S + was/were + N/Adj',
      negative: 'S + did not (didn\'t) + V0  |  S + was/were + not',
      question: 'Did + S + V0?  |  Was/Were + S + ...?',
      toBeNote: 'Đã mượn trợ động từ "did / didn\'t" thì động từ chính PHẢI trả về V0 nguyên mẫu.',
    },
    usagesVi: [
      'Hành động xảy ra và khép lại hoàn toàn tại một thời điểm trong quá khứ.',
      'Chuỗi hành động nối tiếp nhau trong một câu chuyện kể lại.',
      'Thói quen cũ trong quá khứ nay không còn nữa.',
    ],
    signals: ['yesterday', 'ago', 'last week', 'last year', 'in 2020', 'this morning (đã qua)'],
    examples: [
      { kind: '+', en: 'I bought a new notebook yesterday afternoon.', vi: 'Chiều qua mình đã mua một cuốn sổ tay mới.' },
      { kind: '-', en: 'She did not attend the meeting last Monday.', vi: 'Thứ Hai tuần trước cô ấy không tham dự cuộc họp.' },
      { kind: '?', en: 'Did you sleep well last night?', vi: 'Tối qua bạn ngủ có ngon không?' },
    ],
    commonTrap: {
      wrong: 'Did you went to the cinema yesterday?',
      right: 'Did you go to the cinema yesterday?',
      whyVi: 'Sau "Did" phải dùng động từ nguyên mẫu "go", không giữ "went".',
    },
  },
  {
    id: 'past_continuous',
    timeFrame: 'past',
    aspect: 'continuous',
    nameEn: 'Past Continuous',
    nameVi: 'Quá khứ tiếp diễn',
    badgeShort: 'QKTD',
    memoryHookVi: 'Đang diễn ra dở dang tại 1 giờ cụ thể trong quá khứ, hoặc làm nền cho việc khác xen vào.',
    formula: {
      affirmative: 'S + was/were + V-ing',
      negative: 'S + was/were + not + V-ing',
      question: 'Was/Were + S + V-ing?',
      toBeNote: 'I/He/She/It đi với "was"; You/We/They đi với "were".',
    },
    usagesVi: [
      'Hành động đang xảy ra tại một thời điểm chính xác trong quá khứ (lúc 8 giờ tối qua).',
      'Hành động dài đang diễn ra thì có hành động ngắn (Past Simple) cắt ngang.',
      'Hai hành động song song cùng lúc trong quá khứ (nối bằng "while").',
    ],
    signals: ['at 8 p.m. yesterday', 'at that time', 'while', 'when + QKĐ'],
    examples: [
      { kind: '+', en: 'At 9 p.m. yesterday, I was reading a novel.', vi: 'Lúc 9 giờ tối qua, mình đang đọc một cuốn tiểu thuyết.' },
      { kind: '-', en: 'He was not listening when the teacher called him.', vi: 'Lúc cô giáo gọi tên, cậu ấy đang không tập trung nghe.' },
      { kind: '?', en: 'What were you doing while it was raining?', vi: 'Lúc trời đang mưa thì bạn đang làm gì thế?' },
    ],
    commonTrap: {
      wrong: 'When the phone rang, I cooked dinner.',
      right: 'When the phone rang, I was cooking dinner.',
      whyVi: 'Việc nấu ăn là hành động nền đang diễn ra khi chuông reo cắt ngang → dùng Quá khứ tiếp diễn.',
    },
  },
  {
    id: 'past_perfect',
    timeFrame: 'past',
    aspect: 'perfect',
    nameEn: 'Past Perfect',
    nameVi: 'Quá khứ hoàn thành',
    badgeShort: 'QKHT',
    memoryHookVi: '"Quá khứ của quá khứ" — việc A xong rồi mới tới việc B trong quá khứ.',
    formula: {
      affirmative: 'S + had + V3/ed',
      negative: 'S + had not (hadn\'t) + V3/ed',
      question: 'Had + S + V3/ed?',
      toBeNote: 'Mọi chủ ngữ đều dùng chung "had", không phân biệt số ít/nhiều.',
    },
    usagesVi: [
      'Hành động xảy ra và hoàn tất TRƯỚC một hành động hoặc mốc thời gian khác trong quá khứ.',
      'Thường đi cặp cùng Quá khứ đơn để làm rõ thứ tự trước – sau.',
    ],
    signals: ['before', 'after', 'by the time', 'already', 'until + QKĐ'],
    examples: [
      { kind: '+', en: 'By the time we arrived, the train had already left.', vi: 'Lúc chúng tôi tới nơi thì chuyến tàu đã rời bến rồi.' },
      { kind: '-', en: 'She had not seen snow before she moved to Canada.', vi: 'Trước khi chuyển tới Canada, cô ấy chưa từng thấy tuyết.' },
      { kind: '?', en: 'Had you finished the report before the deadline?', vi: 'Bạn đã làm xong báo cáo trước hạn chót chưa?' },
    ],
    commonTrap: {
      wrong: 'Before I went to bed, I brushed my teeth already.',
      right: 'Before I went to bed, I had already brushed my teeth.',
      whyVi: 'Việc đánh răng xong trước lúc đi ngủ trong quá khứ nên ưu tiên dùng "had brushed".',
    },
  },
  {
    id: 'past_perfect_continuous',
    timeFrame: 'past',
    aspect: 'perfect_continuous',
    nameEn: 'Past Perfect Continuous',
    nameVi: 'Quá khứ hoàn thành tiếp diễn',
    badgeShort: 'QKHTTD',
    memoryHookVi: 'Làm việc gì liên tục một khoảng thời gian trước khi một sự kiện quá khứ khác xảy ra.',
    formula: {
      affirmative: 'S + had been + V-ing',
      negative: 'S + had not been + V-ing',
      question: 'Had + S + been + V-ing?',
      toBeNote: 'Chú trọng khoảng thời gian ("for 3 hours", "for months") trước 1 mốc quá khứ.',
    },
    usagesVi: [
      'Nhấn mạnh hành động kéo dài liên tục trước một thời điểm hoặc sự việc trong quá khứ.',
      'Giải thích nguyên nhân dẫn đến trạng thái trong quá khứ (đôi chân mỏi nhừ vì đã đi bộ suốt 2 giờ).',
    ],
    signals: ['for ... before + QKĐ', 'until then', 'by the time + QKĐ', 'all day yesterday'],
    examples: [
      { kind: '+', en: 'They had been driving for four hours before they found a cafe.', vi: 'Họ đã lái xe suốt bốn tiếng trước khi tìm thấy một quán cà phê.' },
      { kind: '-', en: 'He had not been feeling well before the trip started.', vi: 'Trước khi chuyến đi bắt đầu, anh ấy vốn thấy không khỏe.' },
      { kind: '?', en: 'How long had you been studying before the exam?', vi: 'Bạn đã ôn tập bao lâu trước khi kỳ thi diễn ra?' },
    ],
    commonTrap: {
      wrong: 'She was tired because she ran for two hours.',
      right: 'She was tired because she had been running for two hours.',
      whyVi: 'Nhấn mạnh quá trình chạy liên tục trước khi thấy mệt ở quá khứ → had been running.',
    },
  },

  // ======================== FUTURE ========================
  {
    id: 'future_simple',
    timeFrame: 'future',
    aspect: 'simple',
    nameEn: 'Future Simple',
    nameVi: 'Tương lai đơn',
    badgeShort: 'TLĐ',
    memoryHookVi: 'Quyết định bật ra ngay lúc nói, lời hứa, đề nghị hoặc dự đoán chủ quan.',
    formula: {
      affirmative: 'S + will + V0',
      negative: 'S + will not (won\'t) + V0',
      question: 'Will + S + V0?',
      toBeNote: 'Sau "will / won\'t" động từ luôn giữ nguyên mẫu V0.',
    },
    usagesVi: [
      'Quyết định tức thời ngay tại thời điểm đang nói (không lên kế hoạch trước).',
      'Lời hứa, lời đề nghị giúp đỡ, lời mời hoặc dự đoán theo cảm nghĩ ("I think...").',
      'Câu điều kiện loại 1 (If + HTĐ, S + will + V0).',
    ],
    signals: ['tomorrow', 'next week', 'soon', 'I think', 'probably', 'promise'],
    examples: [
      { kind: '+', en: 'I will call you as soon as I get home.', vi: 'Mình sẽ gọi cho bạn ngay khi về tới nhà.' },
      { kind: '-', en: 'Do not worry, I will not tell anyone your secret.', vi: 'Đừng lo, mình sẽ không kể bí mật của bạn cho ai đâu.' },
      { kind: '?', en: 'Will you join us for coffee tomorrow morning?', vi: 'Sáng mai bạn có đi uống cà phê cùng tụi mình không?' },
    ],
    commonTrap: {
      wrong: 'I will to send you the file tonight.',
      right: 'I will send you the file tonight.',
      whyVi: 'Modal "will" đi thẳng với động từ nguyên mẫu V0, tuyệt đối không thêm "to".',
    },
  },
  {
    id: 'future_continuous',
    timeFrame: 'future',
    aspect: 'continuous',
    nameEn: 'Future Continuous',
    nameVi: 'Tương lai tiếp diễn',
    badgeShort: 'TLTD',
    memoryHookVi: 'Vào đúng giờ này ngày mai / tuần sau, mình sẽ ĐANG bận làm việc đó.',
    formula: {
      affirmative: 'S + will + be + V-ing',
      negative: 'S + won\'t + be + V-ing',
      question: 'Will + S + be + V-ing?',
      toBeNote: 'Luôn có chữ "be" đứng giữa "will" và "V-ing".',
    },
    usagesVi: [
      'Hành động sẽ đang diễn ra tại một thời điểm xác định trong tương lai.',
      'Hỏi thăm lịch sự kế hoạch sắp tới của ai đó để xem có tiện nhờ vả không.',
    ],
    signals: ['at this time tomorrow', 'at 9 a.m. next Sunday', 'this time next week'],
    examples: [
      { kind: '+', en: 'At this time tomorrow, we will be flying to Tokyo.', vi: 'Vào giờ này ngày mai, chúng tôi sẽ đang bay tới Tokyo.' },
      { kind: '-', en: 'I will not be working at 8 p.m. tonight.', vi: 'Lúc 8 giờ tối nay mình sẽ không làm việc nữa.' },
      { kind: '?', en: 'Will you be using the laptop this afternoon?', vi: 'Chiều nay bạn có đang dùng chiếc laptop đó không?' },
    ],
    commonTrap: {
      wrong: 'At 10 a.m. tomorrow, I will sitting in class.',
      right: 'At 10 a.m. tomorrow, I will be sitting in class.',
      whyVi: 'Thiếu trợ động từ "be" trước "V-ing" ("will be sitting").',
    },
  },
  {
    id: 'future_perfect',
    timeFrame: 'future',
    aspect: 'perfect',
    nameEn: 'Future Perfect',
    nameVi: 'Tương lai hoàn thành',
    badgeShort: 'TLHT',
    memoryHookVi: 'Tính đến một mốc tương lai ("By + mốc"), việc đó sẽ ĐÃ hoàn tất xong xuôi.',
    formula: {
      affirmative: 'S + will + have + V3/ed',
      negative: 'S + won\'t + have + V3/ed',
      question: 'Will + S + have + V3/ed?',
      toBeNote: 'Cụm từ khóa đặc trưng gần như luôn đi kèm là "by + mốc thời gian".',
    },
    usagesVi: [
      'Hành động chắc chắn đã xong trước một thời điểm cụ thể hoặc trước một hành động khác trong tương lai.',
    ],
    signals: ['by tomorrow', 'by next month', 'by 2030', 'by the time + HTĐ'],
    examples: [
      { kind: '+', en: 'By next Friday, I will have completed the entire course.', vi: 'Tính đến thứ Sáu tuần sau, mình sẽ đã hoàn thành trọn bộ khóa học.' },
      { kind: '-', en: 'They will not have built the bridge by December.', vi: 'Họ sẽ chưa xây xong cây cầu tính tới tháng Mười Hai.' },
      { kind: '?', en: 'Will you have saved enough money by next year?', vi: 'Đến năm sau bạn sẽ tiết kiệm đủ tiền chưa?' },
    ],
    commonTrap: {
      wrong: 'By the time she will arrive, we will have cleaned the room.',
      right: 'By the time she arrives, we will have cleaned the room.',
      whyVi: 'Trong mệnh đề chỉ thời gian ("by the time / when"), dùng Hiện tại đơn thay vì "will".',
    },
  },
  {
    id: 'future_perfect_continuous',
    timeFrame: 'future',
    aspect: 'perfect_continuous',
    nameEn: 'Future Perfect Continuous',
    nameVi: 'Tương lai hoàn thành tiếp diễn',
    badgeShort: 'TLHTTD',
    memoryHookVi: 'Tính đến mốc tương lai, bạn sẽ ĐÃ làm việc đó liên tục được tròn bao lâu rồi.',
    formula: {
      affirmative: 'S + will + have + been + V-ing',
      negative: 'S + won\'t + have + been + V-ing',
      question: 'Will + S + have + been + V-ing?',
      toBeNote: 'Gần như luôn xuất hiện cả 2 tín hiệu: "by + mốc" VÀ "for + khoảng thời gian".',
    },
    usagesVi: [
      'Nhấn mạnh tổng thời lượng liên tục của một hành động tính đến một cột mốc trong tương lai.',
    ],
    signals: ['by ... for + khoảng thời gian', 'by next year ... for 5 years'],
    examples: [
      { kind: '+', en: 'By December, she will have been teaching here for ten years.', vi: 'Đến tháng Mười Hai tới, cô ấy sẽ đã dạy ở đây liên tục được mười năm.' },
      { kind: '-', en: 'By 5 p.m., we will not have been waiting for more than an hour.', vi: 'Tính tới 5 giờ chiều thì chúng ta cũng chưa phải đợi quá một tiếng đâu.' },
      { kind: '?', en: 'How long will you have been living in Hanoi by next summer?', vi: 'Tính đến mùa hè năm sau là bạn sẽ đã sống ở Hà Nội được bao lâu rồi?' },
    ],
    commonTrap: {
      wrong: 'By next month, I will be working here for 3 years.',
      right: 'By next month, I will have been working here for 3 years.',
      whyVi: 'Có đủ "by + mốc" kết hợp "for 3 years" (tích lũy thời lượng) nên dùng TLHTTD.',
    },
  },
];

export const CONFUSION_PAIRS: ConfusionPair[] = [
  {
    id: 'past_vs_pres_perf',
    titleVi: 'Quá khứ đơn vs Hiện tại hoàn thành',
    subtitleVi: 'Cặp hay sai nhất trong cả Speaking lẫn Writing IELTS',
    leftTenseId: 'past_simple',
    rightTenseId: 'present_perfect',
    leftName: 'Past Simple (V2/ed)',
    rightName: 'Present Perfect (Have/Has V3)',
    coreDifferenceVi:
      'Quá khứ đơn = chuyện đã ĐÓNG LẠI ở thời điểm cụ thể đã qua. Hiện tại hoàn thành = chuyện không rõ lúc nào hoặc vẫn CÒN CHẠM TỚI hiện tại.',
    rows: [
      {
        angleVi: 'Mốc thời gian',
        leftNote: 'Có mốc đóng hẳn (yesterday, in 2020, 2 days ago)',
        rightNote: 'Chưa chốt thời điểm hoặc còn kéo dài tới nay (since, for, yet)',
        leftExample: 'I visited Hue in 2022.',
        rightExample: 'I have visited Hue three times.',
      },
      {
        angleVi: 'Tình trạng hiện tại',
        leftNote: 'Đã kết thúc, nay không còn nữa',
        rightNote: 'Bắt đầu từ trước và hiện tại vẫn đang tiếp diễn',
        leftExample: 'He worked there for 5 years (giờ đã nghỉ).',
        rightExample: 'He has worked there for 5 years (giờ vẫn làm).',
      },
    ],
    quickDrills: [
      {
        id: 'pair1-1',
        sentence: 'I _____ my keys! Now I cannot open the door.',
        options: ['lost', 'have lost'],
        correctIndex: 1,
        explainVi: 'Mất chìa khóa dẫn tới kết quả ngay lúc này không mở được cửa → dùng Present Perfect ("have lost").',
      },
      {
        id: 'pair1-2',
        sentence: 'Mozart _____ more than 600 pieces of music.',
        options: ['wrote', 'has written'],
        correctIndex: 0,
        explainVi: 'Mozart đã qua đời, sự nghiệp đã khép lại hoàn toàn trong quá khứ → dùng Past Simple ("wrote").',
      },
      {
        id: 'pair1-3',
        sentence: 'She _____ three cups of coffee so far today.',
        options: ['drank', 'has drunk'],
        correctIndex: 1,
        explainVi: '"So far today" (tính đến lúc này của ngày hôm nay, ngày vẫn chưa hết) → dùng "has drunk".',
      },
    ],
  },
  {
    id: 'pres_simple_vs_cont',
    titleVi: 'Hiện tại đơn vs Hiện tại tiếp diễn',
    subtitleVi: 'Phân biệt thói quen bền vững với việc đang xảy ra / tạm thời',
    leftTenseId: 'present_simple',
    rightTenseId: 'present_continuous',
    leftName: 'Present Simple (V / Vs)',
    rightName: 'Present Continuous (Am/Is/Are V-ing)',
    coreDifferenceVi:
      'Hiện tại đơn nói về thói quen dài lâu & lịch trình cố định. Hiện tại tiếp diễn nói về hành động đang diễn ra lúc này hoặc tình huống chỉ mang tính tạm thời.',
    rows: [
      {
        angleVi: 'Thói quen vs Tạm thời',
        leftNote: 'Lặp đi lặp lại hàng ngày / ổn định lâu dài',
        rightNote: 'Chỉ tạm thời trong vài ngày / ngay lúc này',
        leftExample: 'I usually walk to school.',
        rightExample: 'My bike broke, so I am walking to school this week.',
      },
      {
        angleVi: 'Động từ trạng thái',
        leftNote: 'know, like, need, want, remember luôn dùng đơn',
        rightNote: 'Tránh chia V-ing với động từ tri giác/cảm xúc',
        leftExample: 'I understand what you mean.',
        rightExample: 'I am listening carefully to what you say.',
      },
    ],
    quickDrills: [
      {
        id: 'pair2-1',
        sentence: 'Please be quiet! The baby _____ in the next room.',
        options: ['sleeps', 'is sleeping'],
        correctIndex: 1,
        explainVi: '"Please be quiet!" là dấu hiệu hành động đang diễn ra ngay lúc nói → "is sleeping".',
      },
      {
        id: 'pair2-2',
        sentence: 'Water _____ at 100 degrees Celsius.',
        options: ['boils', 'is boiling'],
        correctIndex: 0,
        explainVi: 'Chân lý khoa học luôn đúng → Present Simple ("boils").',
      },
      {
        id: 'pair2-3',
        sentence: 'Right now, I _____ why he made that decision.',
        options: ['understand', 'am understanding'],
        correctIndex: 0,
        explainVi: 'Dù có "Right now", "understand" là stative verb nên luôn chia Hiện tại đơn.',
      },
    ],
  },
  {
    id: 'will_vs_going_to',
    titleVi: 'Will vs Be going to',
    subtitleVi: 'Cùng nói về tương lai nhưng khác nhau ở sự chuẩn bị trước',
    leftTenseId: 'future_simple',
    rightTenseId: 'present_continuous',
    leftName: 'Will + V0 (Tức thì / Ý kiến)',
    rightName: 'Be going to + V0 (Có dự định / Bằng chứng)',
    coreDifferenceVi:
      '"Will" bật ra ngay khoảnh khắc nói hoặc đoán theo cảm tính. "Be going to" đã có kế hoạch từ trước hoặc nhìn thấy dấu hiệu rõ rành rành trước mắt.',
    rows: [
      {
        angleVi: 'Thời điểm quyết định',
        leftNote: 'Vừa mới nghĩ ra ngay lúc nói',
        rightNote: 'Đã bàn bạc, lên kế hoạch từ trước',
        leftExample: 'Oh, it is cold! I will close the window.',
        rightExample: 'I bought paint yesterday. I am going to paint my room.',
      },
      {
        angleVi: 'Dự đoán tương lai',
        leftNote: 'Đoán chủ quan ("I think, maybe")',
        rightNote: 'Thấy chứng cứ sờ sờ ngay trước mắt',
        leftExample: 'I think the test will be fair.',
        rightExample: 'Look at those black clouds! It is going to rain.',
      },
    ],
    quickDrills: [
      {
        id: 'pair3-1',
        sentence: '"The phone is ringing!" — "Okay, I _____ get it."',
        options: ['will', 'am going to'],
        correctIndex: 0,
        explainVi: 'Phản ứng tức thì ngay khi nghe chuông reo → dùng "will".',
      },
      {
        id: 'pair3-2',
        sentence: 'Look at how fast he is driving! He _____ hit that fence.',
        options: ['will', 'is going to'],
        correctIndex: 1,
        explainVi: 'Nhìn thấy bằng chứng rõ ràng ngay trước mắt → "is going to".',
      },
      {
        id: 'pair3-3',
        sentence: 'Why did you buy flour and eggs? — Because I _____ bake a cake.',
        options: ['will', 'am going to'],
        correctIndex: 1,
        explainVi: 'Đã mua sẵn nguyên liệu tức là có dự định từ trước → "am going to".',
      },
    ],
  },
  {
    id: 'past_simple_vs_cont',
    titleVi: 'Quá khứ đơn vs Quá khứ tiếp diễn',
    subtitleVi: 'Phân biệt hành động nền (While) và việc cắt ngang (When)',
    leftTenseId: 'past_continuous',
    rightTenseId: 'past_simple',
    leftName: 'Past Continuous (Was/Were V-ing)',
    rightName: 'Past Simple (V2/ed)',
    coreDifferenceVi:
      'Quá khứ tiếp diễn là cảnh nền đang kéo dài. Quá khứ đơn là cú chạm nhanh cắt ngang hoặc sự kiện nối tiếp.',
    rows: [
      {
        angleVi: 'Cắt ngang vs Cái đang diễn ra',
        leftNote: 'Hành động dài đang chạy dở dang',
        rightNote: 'Hành động ngắn xen bất ngờ vào giữa',
        leftExample: 'While I was having a shower...',
        rightExample: '...the doorbell suddenly rang.',
      },
      {
        angleVi: 'Song song vs Nối tiếp',
        leftNote: '2 việc chạy song song cùng lúc',
        rightNote: 'Việc này xong rồi mới tới việc kia',
        leftExample: 'While she was cooking, he was setting the table.',
        rightExample: 'She arrived home, took off her coat, and sat down.',
      },
    ],
    quickDrills: [
      {
        id: 'pair4-1',
        sentence: 'I was walking home when I _____ my old classmate.',
        options: ['met', 'was meeting'],
        correctIndex: 0,
        explainVi: '"Đang đi bộ" là nền (QKTD), việc "gặp bạn cũ" bất ngờ cắt ngang → dùng Past Simple ("met").',
      },
      {
        id: 'pair4-2',
        sentence: 'At 7 p.m. last night, we _____ dinner together.',
        options: ['had', 'were having'],
        correctIndex: 1,
        explainVi: 'Tại thời điểm cụ thể trong quá khứ (7 giờ tối qua), hành động đang diễn ra → "were having".',
      },
    ],
  },
  {
    id: 'past_simple_vs_perfect',
    titleVi: 'Quá khứ đơn vs Quá khứ hoàn thành',
    subtitleVi: 'Sắp xếp thứ tự Việc Xảy Ra Trước vs Việc Xảy Ra Sau',
    leftTenseId: 'past_perfect',
    rightTenseId: 'past_simple',
    leftName: 'Past Perfect (Had + V3)',
    rightName: 'Past Simple (V2/ed)',
    coreDifferenceVi:
      'Trong 2 việc đều nằm trong quá khứ: việc xảy ra TRƯỚC dùng Had + V3, việc xảy ra SAU dùng V2/ed.',
    rows: [
      {
        angleVi: 'Thứ tự thời gian',
        leftNote: 'Xảy ra trước, hoàn tất trước',
        rightNote: 'Xảy ra sau mốc kia',
        leftExample: 'The film had started before we got tickets.',
        rightExample: 'We bought snacks and entered the theater.',
      },
    ],
    quickDrills: [
      {
        id: 'pair5-1',
        sentence: 'When I reached the station, the bus _____ already.',
        options: ['left', 'had left'],
        correctIndex: 1,
        explainVi: 'Xe buýt rời đi TRƯỚC lúc mình tới bến → dùng Past Perfect ("had left").',
      },
      {
        id: 'pair5-2',
        sentence: 'After she _____ her homework, she went out with friends.',
        options: ['finished', 'had finished'],
        correctIndex: 1,
        explainVi: 'Hoàn thành bài tập xong trước rồi mới ra ngoài → "had finished".',
      },
    ],
  },
  {
    id: 'pres_perf_vs_perf_cont',
    titleVi: 'Hiện tại hoàn thành vs HT hoàn thành tiếp diễn',
    subtitleVi: 'Nhấn KẾT QUẢ đạt được vs Nhấn THỜI GIAN miệt mài',
    leftTenseId: 'present_perfect',
    rightTenseId: 'present_perfect_continuous',
    leftName: 'Present Perfect (Have + V3)',
    rightName: 'Present Perfect Cont. (Have been V-ing)',
    coreDifferenceVi:
      'Muốn khoe KẾT QUẢ / SỐ LƯỢNG → Present Perfect. Muốn kể QUÁ TRÌNH LIÊN TỤC / BAO LÂU → Present Perfect Continuous.',
    rows: [
      {
        angleVi: 'Trọng tâm câu nói',
        leftNote: 'Trả lời cho "Bao nhiêu / Xong chưa?"',
        rightNote: 'Trả lời cho "Làm suốt bao lâu rồi?"',
        leftExample: 'I have read 4 chapters today.',
        rightExample: 'I have been reading all afternoon.',
      },
    ],
    quickDrills: [
      {
        id: 'pair6-1',
        sentence: 'Your hands are covered in paint! What _____ you _____?',
        options: ['have / painted', 'have / been painting'],
        correctIndex: 1,
        explainVi: 'Thấy dấu vết vừa mới làm liên tục xong → nhấn mạnh hành động vừa diễn ra: "have been painting".',
      },
      {
        id: 'pair6-2',
        sentence: 'She _____ five pages of her diary so far.',
        options: ['has written', 'has been writing'],
        correctIndex: 0,
        explainVi: 'Có con số kết quả rõ ràng ("five pages") → ưu tiên "has written".',
      },
    ],
  },
];

export const TENSE_PRACTICE_BANK: PracticeQuestion[] = [
  // Present Simple (3)
  {
    id: 'q-ps-1',
    tenseId: 'present_simple',
    sentenceBefore: 'My brother usually ',
    verbBase: 'go',
    sentenceAfter: ' jogging in the park before breakfast.',
    signalKeyword: 'usually',
    options: ['go', 'goes', 'is going', 'went'],
    correctIndex: 1,
    acceptedAnswers: ['goes'],
    explainVi: 'Có trạng từ tần suất "usually" và chủ ngữ số ít "My brother" → Hiện tại đơn chia "goes".',
    translationVi: 'Anh trai tôi thường chạy bộ trong công viên trước bữa sáng.',
  },
  {
    id: 'q-ps-2',
    tenseId: 'present_simple',
    sentenceBefore: 'Every morning, the bakery on the corner ',
    verbBase: 'open',
    sentenceAfter: ' at 6 a.m.',
    signalKeyword: 'Every morning',
    options: ['open', 'is opening', 'opens', 'opened'],
    correctIndex: 2,
    acceptedAnswers: ['opens'],
    explainVi: 'Lịch mở cửa lặp lại "Every morning", chủ ngữ số ít "the bakery" → chia "opens".',
    translationVi: 'Mỗi sáng, tiệm bánh ở góc phố mở cửa lúc 6 giờ.',
  },
  {
    id: 'q-ps-3',
    tenseId: 'present_simple',
    sentenceBefore: 'She ',
    verbBase: 'not / drink',
    sentenceAfter: ' coffee at night because it keeps her awake.',
    signalKeyword: 'at night (thói quen)',
    options: ['do not drink', 'does not drink', 'is not drinking', 'did not drink'],
    correctIndex: 1,
    acceptedAnswers: ['does not drink', "doesn't drink"],
    explainVi: 'Thói quen hiện tại ở dạng phủ định với "She" → "does not drink" / "doesn\'t drink".',
    translationVi: 'Cô ấy không uống cà phê buổi tối vì nó làm cô ấy thức trắng.',
  },

  // Present Continuous (3)
  {
    id: 'q-pc-1',
    tenseId: 'present_continuous',
    sentenceBefore: 'Listen! Someone ',
    verbBase: 'play',
    sentenceAfter: ' a soft guitar melody upstairs.',
    signalKeyword: 'Listen!',
    options: ['plays', 'played', 'is playing', 'has played'],
    correctIndex: 2,
    acceptedAnswers: ['is playing', "'s playing"],
    explainVi: 'Từ cảm thán "Listen!" báo hiệu hành động đang xảy ra ngay lúc nói → Hiện tại tiếp diễn.',
    translationVi: 'Nghe kìa! Có ai đó đang chơi một giai điệu guitar nhẹ ở tầng trên.',
  },
  {
    id: 'q-pc-2',
    tenseId: 'present_continuous',
    sentenceBefore: 'We ',
    verbBase: 'prepare',
    sentenceAfter: ' slides for tomorrow\'s presentation right now.',
    signalKeyword: 'right now',
    options: ['are preparing', 'prepare', 'prepared', 'will prepare'],
    correctIndex: 0,
    acceptedAnswers: ['are preparing', "'re preparing"],
    explainVi: 'Có mốc "right now" → "are preparing".',
    translationVi: 'Ngay bây giờ tụi mình đang chuẩn bị slide cho buổi thuyết trình ngày mai.',
  },
  {
    id: 'q-pc-3',
    tenseId: 'present_continuous',
    sentenceBefore: 'More young people ',
    verbBase: 'learn',
    sentenceAfter: ' English online this year.',
    signalKeyword: 'this year (xu hướng)',
    options: ['learn', 'are learning', 'learned', 'have learned'],
    correctIndex: 1,
    acceptedAnswers: ['are learning'],
    explainVi: 'Xu hướng đang tăng dần trong năm nay → dùng Hiện tại tiếp diễn "are learning".',
    translationVi: 'Năm nay ngày càng nhiều bạn trẻ học tiếng Anh trực tuyến.',
  },

  // Present Perfect (3)
  {
    id: 'q-pp-1',
    tenseId: 'present_perfect',
    sentenceBefore: 'They ',
    verbBase: 'live',
    sentenceAfter: ' in this cozy apartment since 2019.',
    signalKeyword: 'since 2019',
    options: ['lived', 'are living', 'have lived', 'will live'],
    correctIndex: 2,
    acceptedAnswers: ['have lived', "'ve lived"],
    explainVi: '"since 2019" kéo dài từ quá khứ tới hiện tại → "have lived".',
    translationVi: 'Họ đã sống trong căn hộ ấm cúng này từ năm 2019.',
  },
  {
    id: 'q-pp-2',
    tenseId: 'present_perfect',
    sentenceBefore: 'Have you ',
    verbBase: 'finish',
    sentenceAfter: ' reading the article I sent you yet?',
    signalKeyword: 'yet',
    options: ['finish', 'finishing', 'finished', 'to finish'],
    correctIndex: 2,
    acceptedAnswers: ['finished'],
    explainVi: 'Câu hỏi "Have you + V3/ed ... yet?" → "finished".',
    translationVi: 'Bạn đã đọc xong bài báo mình gửi chưa?',
  },
  {
    id: 'q-pp-3',
    tenseId: 'present_perfect',
    sentenceBefore: 'Linh ',
    verbBase: 'just / receive',
    sentenceAfter: ' an email from her IELTS tutor.',
    signalKeyword: 'just',
    options: ['just receives', 'has just received', 'just received', 'was receiving'],
    correctIndex: 1,
    acceptedAnswers: ['has just received', "'s just received"],
    explainVi: 'Hành động vừa mới xảy ra với "just" → "has just received".',
    translationVi: 'Linh vừa mới nhận được một email từ gia sư IELTS của bạn ấy.',
  },

  // Present Perfect Continuous (3)
  {
    id: 'q-ppc-1',
    tenseId: 'present_perfect_continuous',
    sentenceBefore: 'I am exhausted because I ',
    verbBase: 'study',
    sentenceAfter: ' vocabulary all morning.',
    signalKeyword: 'all morning',
    options: ['study', 'studied', 'have been studying', 'had studied'],
    correctIndex: 2,
    acceptedAnswers: ['have been studying', "'ve been studying"],
    explainVi: '"all morning" + dấu hiệu mệt ở hiện tại → Hiện tại hoàn thành tiếp diễn "have been studying".',
    translationVi: 'Mình mệt lử vì đã học từ vựng suốt cả buổi sáng.',
  },
  {
    id: 'q-ppc-2',
    tenseId: 'present_perfect_continuous',
    sentenceBefore: 'How long ',
    verbBase: 'she / wait',
    sentenceAfter: ' outside in the rain?',
    signalKeyword: 'How long',
    options: ['is she waiting', 'has she been waiting', 'did she wait', 'does she wait'],
    correctIndex: 1,
    acceptedAnswers: ['has she been waiting'],
    explainVi: 'Hỏi khoảng thời gian liên tục tới hiện tại ("How long") → "has she been waiting".',
    translationVi: 'Cô ấy đã đứng đợi ngoài trời mưa bao lâu rồi?',
  },
  {
    id: 'q-ppc-3',
    tenseId: 'present_perfect_continuous',
    sentenceBefore: 'Look at the wet streets — it ',
    verbBase: 'rain',
    sentenceAfter: ' for hours.',
    signalKeyword: 'for hours',
    options: ['rains', 'rained', 'has been raining', 'will rain'],
    correctIndex: 2,
    acceptedAnswers: ['has been raining', "'s been raining"],
    explainVi: 'Giải thích hiện tượng đường ướt ngay bây giờ do mưa liên tục nhiều giờ → "has been raining".',
    translationVi: 'Nhìn đường ướt sũng kìa — trời đã mưa suốt nhiều tiếng rồi.',
  },

  // Past Simple (3)
  {
    id: 'q-pas-1',
    tenseId: 'past_simple',
    sentenceBefore: 'We ',
    verbBase: 'visit',
    sentenceAfter: ' a quiet mountain village last summer.',
    signalKeyword: 'last summer',
    options: ['visit', 'visited', 'have visited', 'were visiting'],
    correctIndex: 1,
    acceptedAnswers: ['visited'],
    explainVi: '"last summer" là thời điểm đã kết thúc trong quá khứ → "visited".',
    translationVi: 'Mùa hè năm ngoái chúng tôi đã ghé thăm một ngôi làng yên bình trên núi.',
  },
  {
    id: 'q-pas-2',
    tenseId: 'past_simple',
    sentenceBefore: 'Minh ',
    verbBase: 'not / come',
    sentenceAfter: ' to class yesterday because he had a fever.',
    signalKeyword: 'yesterday',
    options: ['does not come', 'has not come', 'did not come', 'was not coming'],
    correctIndex: 2,
    acceptedAnswers: ['did not come', "didn't come"],
    explainVi: 'Phủ định Quá khứ đơn với "yesterday": "did not come" / "didn\'t come".',
    translationVi: 'Hôm qua Minh không đi học vì bạn ấy bị sốt.',
  },
  {
    id: 'q-pas-3',
    tenseId: 'past_simple',
    sentenceBefore: 'She ',
    verbBase: 'buy',
    sentenceAfter: ' that ceramic mug two weeks ago.',
    signalKeyword: 'two weeks ago',
    options: ['buys', 'bought', 'has bought', 'was buying'],
    correctIndex: 1,
    acceptedAnswers: ['bought'],
    explainVi: '"two weeks ago" → Quá khứ đơn; quá khứ bất quy tắc của "buy" là "bought".',
    translationVi: 'Cô ấy đã mua chiếc cốc gốm đó cách đây hai tuần.',
  },

  // Past Continuous (3)
  {
    id: 'q-pac-1',
    tenseId: 'past_continuous',
    sentenceBefore: 'At 8 p.m. last night, Nam ',
    verbBase: 'write',
    sentenceAfter: ' his daily journal.',
    signalKeyword: 'At 8 p.m. last night',
    options: ['wrote', 'was writing', 'has written', 'is writing'],
    correctIndex: 1,
    acceptedAnswers: ['was writing'],
    explainVi: 'Hành động đang diễn ra tại đúng mốc "At 8 p.m. last night" → "was writing".',
    translationVi: 'Lúc 8 giờ tối qua, Nam đang viết nhật ký hằng ngày.',
  },
  {
    id: 'q-pac-2',
    tenseId: 'past_continuous',
    sentenceBefore: 'While I ',
    verbBase: 'cook',
    sentenceAfter: ' dinner, the power suddenly went out.',
    signalKeyword: 'While',
    options: ['cooked', 'am cooking', 'was cooking', 'had cooked'],
    correctIndex: 2,
    acceptedAnswers: ['was cooking'],
    explainVi: 'Sau "While" diễn tả hành động nền đang xảy ra khi mất điện bất ngờ → "was cooking".',
    translationVi: 'Trong lúc mình đang nấu bữa tối thì bỗng nhiên mất điện.',
  },
  {
    id: 'q-pac-3',
    tenseId: 'past_continuous',
    sentenceBefore: 'They ',
    verbBase: 'chat',
    sentenceAfter: ' happily when the teacher walked in.',
    signalKeyword: 'when + QKĐ',
    options: ['chatted', 'were chatting', 'are chatting', 'have chatted'],
    correctIndex: 1,
    acceptedAnswers: ['were chatting'],
    explainVi: 'Đang trò chuyện ("were chatting") thì cô giáo bước vào ("walked in").',
    translationVi: 'Họ đang tán gẫu vui vẻ thì giáo viên bước vào.',
  },

  // Past Perfect (3)
  {
    id: 'q-pap-1',
    tenseId: 'past_perfect',
    sentenceBefore: 'By the time we got to the airport, the plane ',
    verbBase: 'already / take off',
    sentenceAfter: '.',
    signalKeyword: 'By the time + QKĐ',
    options: ['took off', 'has already taken off', 'had already taken off', 'was taking off'],
    correctIndex: 2,
    acceptedAnswers: ['had already taken off'],
    explainVi: 'Máy bay cất cánh TRƯỚC khi tới sân bay (cả hai ở quá khứ) → "had already taken off".',
    translationVi: 'Lúc chúng tôi tới sân bay thì máy bay đã cất cánh rồi.',
  },
  {
    id: 'q-pap-2',
    tenseId: 'past_perfect',
    sentenceBefore: 'She realized she ',
    verbBase: 'forget',
    sentenceAfter: ' her umbrella at the coffee shop.',
    signalKeyword: 'realized (trước đó)',
    options: ['forgot', 'had forgotten', 'has forgotten', 'was forgetting'],
    correctIndex: 1,
    acceptedAnswers: ['had forgotten'],
    explainVi: 'Việc để quên ô xảy ra trước lúc nhận ra ("realized") → "had forgotten".',
    translationVi: 'Cô ấy nhận ra mình đã bỏ quên chiếc ô ở quán cà phê.',
  },
  {
    id: 'q-pap-3',
    tenseId: 'past_perfect',
    sentenceBefore: 'After they ',
    verbBase: 'clean',
    sentenceAfter: ' the garden, they sat down for tea.',
    signalKeyword: 'After',
    options: ['had cleaned', 'have cleaned', 'clean', 'were cleaning'],
    correctIndex: 0,
    acceptedAnswers: ['had cleaned'],
    explainVi: 'Dọn vườn hoàn tất trước rồi mới ngồi uống trà ("sat down") → "had cleaned".',
    translationVi: 'Sau khi dọn xong khu vườn, họ ngồi xuống uống trà.',
  },

  // Past Perfect Continuous (3)
  {
    id: 'q-papc-1',
    tenseId: 'past_perfect_continuous',
    sentenceBefore: 'His eyes were red because he ',
    verbBase: 'stare',
    sentenceAfter: ' at the screen for six hours.',
    signalKeyword: 'for six hours + QKĐ',
    options: ['stared', 'had stared', 'had been staring', 'was staring'],
    correctIndex: 2,
    acceptedAnswers: ['had been staring'],
    explainVi: 'Nhấn mạnh hành động nhìn màn hình liên tục 6 tiếng trước lúc mắt đỏ ở quá khứ → "had been staring".',
    translationVi: 'Mắt anh ấy đỏ hoe vì đã nhìn chằm chằm vào màn hình suốt sáu tiếng.',
  },
  {
    id: 'q-papc-2',
    tenseId: 'past_perfect_continuous',
    sentenceBefore: 'Before she got the promotion, Mai ',
    verbBase: 'work',
    sentenceAfter: ' on that project for two years.',
    signalKeyword: 'Before + QKĐ + for two years',
    options: ['worked', 'has been working', 'had been working', 'was working'],
    correctIndex: 2,
    acceptedAnswers: ['had been working'],
    explainVi: 'Làm liên tục 2 năm trước thời điểm được thăng chức trong quá khứ → "had been working".',
    translationVi: 'Trước khi được thăng chức, Mai đã làm dự án đó liên tục suốt hai năm.',
  },
  {
    id: 'q-papc-3',
    tenseId: 'past_perfect_continuous',
    sentenceBefore: 'They ',
    verbBase: 'wait',
    sentenceAfter: ' for forty minutes before the bus finally came.',
    signalKeyword: 'for forty minutes before',
    options: ['waited', 'were waiting', 'had been waiting', 'have waited'],
    correctIndex: 2,
    acceptedAnswers: ['had been waiting'],
    explainVi: 'Nhấn mạnh quãng thời gian đợi liên tục 40 phút trước lúc xe tới → "had been waiting".',
    translationVi: 'Họ đã đợi suốt bốn mươi phút trước khi xe buýt cuối cùng cũng tới.',
  },

  // Future Simple (3)
  {
    id: 'q-fs-1',
    tenseId: 'future_simple',
    sentenceBefore: 'Wait here! I ',
    verbBase: 'bring',
    sentenceAfter: ' you a glass of cold water.',
    signalKeyword: 'Wait here! (tức thì)',
    options: ['bring', 'am bringing', 'will bring', 'brought'],
    correctIndex: 2,
    acceptedAnswers: ['will bring', "'ll bring"],
    explainVi: 'Lời đề nghị giúp đỡ bật ra ngay lúc nói → Tương lai đơn "will bring".',
    translationVi: 'Đợi ở đây nhé! Mình sẽ mang cho bạn một ly nước mát.',
  },
  {
    id: 'q-fs-2',
    tenseId: 'future_simple',
    sentenceBefore: 'I promise I ',
    verbBase: 'not / forget',
    sentenceAfter: ' your birthday next week.',
    signalKeyword: 'promise',
    options: ['do not forget', 'will not forget', 'am not forgetting', 'did not forget'],
    correctIndex: 1,
    acceptedAnswers: ['will not forget', "won't forget"],
    explainVi: 'Lời hứa hẹn dùng với "promise" → "will not forget" / "won\'t forget".',
    translationVi: 'Mình hứa tuần sau sẽ không quên sinh nhật bạn đâu.',
  },
  {
    id: 'q-fs-3',
    tenseId: 'future_simple',
    sentenceBefore: 'If the weather is sunny tomorrow, we ',
    verbBase: 'go',
    sentenceAfter: ' on a picnic.',
    signalKeyword: 'If + HTĐ',
    options: ['go', 'went', 'will go', 'would go'],
    correctIndex: 2,
    acceptedAnswers: ['will go', "'ll go"],
    explainVi: 'Câu điều kiện loại 1 (If + Hiện tại đơn, S + will + V0) → "will go".',
    translationVi: 'Nếu ngày mai trời nắng đẹp, chúng ta sẽ đi dã ngoại.',
  },

  // Future Continuous (3)
  {
    id: 'q-fc-1',
    tenseId: 'future_continuous',
    sentenceBefore: 'At 10 a.m. tomorrow, I ',
    verbBase: 'take',
    sentenceAfter: ' my English mock test.',
    signalKeyword: 'At 10 a.m. tomorrow',
    options: ['take', 'will take', 'will be taking', 'will have taken'],
    correctIndex: 2,
    acceptedAnswers: ['will be taking'],
    explainVi: 'Đúng mốc giờ cụ thể trong tương lai ("At 10 a.m. tomorrow"), hành động đang diễn ra → "will be taking".',
    translationVi: 'Vào lúc 10 giờ sáng mai, mình sẽ đang làm bài thi thử tiếng Anh.',
  },
  {
    id: 'q-fc-2',
    tenseId: 'future_continuous',
    sentenceBefore: 'Don\'t call me at 7 p.m. — we ',
    verbBase: 'have',
    sentenceAfter: ' dinner with family.',
    signalKeyword: 'at 7 p.m. (sắp tới)',
    options: ['have', 'will be having', 'had', 'have had'],
    correctIndex: 1,
    acceptedAnswers: ['will be having'],
    explainVi: 'Vào 7 giờ tối nay mình sẽ đang bận ăn tối → "will be having".',
    translationVi: 'Đừng gọi cho mình lúc 7 giờ tối nhé — lúc đó nhà mình đang ăn cơm.',
  },
  {
    id: 'q-fc-3',
    tenseId: 'future_continuous',
    sentenceBefore: 'This time next Sunday, they ',
    verbBase: 'relax',
    sentenceAfter: ' on the beach.',
    signalKeyword: 'This time next Sunday',
    options: ['relax', 'relaxed', 'will be relaxing', 'are relaxing'],
    correctIndex: 2,
    acceptedAnswers: ['will be relaxing'],
    explainVi: 'Cụm "This time next Sunday" là dấu hiệu điển hình của Tương lai tiếp diễn → "will be relaxing".',
    translationVi: 'Vào giờ này Chủ nhật tuần sau, họ sẽ đang thư giãn trên bãi biển.',
  },

  // Future Perfect (3)
  {
    id: 'q-fp-1',
    tenseId: 'future_perfect',
    sentenceBefore: 'By next month, An ',
    verbBase: 'save',
    sentenceAfter: ' enough money for a new laptop.',
    signalKeyword: 'By next month',
    options: ['saves', 'will save', 'will have saved', 'is saving'],
    correctIndex: 2,
    acceptedAnswers: ['will have saved'],
    explainVi: '"By + mốc tương lai" nhấn mạnh việc tích lũy sẽ hoàn tất trước mốc đó → "will have saved".',
    translationVi: 'Tính đến tháng sau, An sẽ đã tiết kiệm đủ tiền mua laptop mới.',
  },
  {
    id: 'q-fp-2',
    tenseId: 'future_perfect',
    sentenceBefore: 'By the time you wake up tomorrow, I ',
    verbBase: 'leave',
    sentenceAfter: ' for the airport.',
    signalKeyword: 'By the time + HTĐ',
    options: ['will have left', 'left', 'will be leaving', 'leave'],
    correctIndex: 0,
    acceptedAnswers: ['will have left'],
    explainVi: '"By the time + Hiện tại đơn" dự báo một việc sẽ đã xong trước lúc bạn thức dậy → "will have left".',
    translationVi: 'Trước lúc bạn thức dậy vào sáng mai thì mình đã lên đường ra sân bay rồi.',
  },
  {
    id: 'q-fp-3',
    tenseId: 'future_perfect',
    sentenceBefore: 'We ',
    verbBase: 'finish',
    sentenceAfter: ' painting the house by the end of this week.',
    signalKeyword: 'by the end of this week',
    options: ['finish', 'will have finished', 'are finishing', 'have finished'],
    correctIndex: 1,
    acceptedAnswers: ['will have finished'],
    explainVi: 'Hạn hoàn tất "by the end of this week" → Tương lai hoàn thành "will have finished".',
    translationVi: 'Tính tới cuối tuần này chúng tôi sẽ sơn xong ngôi nhà.',
  },

  // Future Perfect Continuous (3)
  {
    id: 'q-fpc-1',
    tenseId: 'future_perfect_continuous',
    sentenceBefore: 'By 2028, Doctor Minh ',
    verbBase: 'practice',
    sentenceAfter: ' medicine for twenty years.',
    signalKeyword: 'By 2028 ... for twenty years',
    options: ['will practice', 'will have practiced', 'will have been practicing', 'is practicing'],
    correctIndex: 2,
    acceptedAnswers: ['will have been practicing'],
    explainVi: 'Có cả "By 2028" lẫn khoảng thời gian liên tục "for twenty years" → Tương lai hoàn thành tiếp diễn.',
    translationVi: 'Tính tới năm 2028, bác sĩ Minh sẽ đã hành nghề y liên tục được hai mươi năm.',
  },
  {
    id: 'q-fpc-2',
    tenseId: 'future_perfect_continuous',
    sentenceBefore: 'By 6 p.m., they ',
    verbBase: 'drive',
    sentenceAfter: ' non-stop for five hours.',
    signalKeyword: 'By 6 p.m. ... for five hours',
    options: ['drive', 'will drive', 'will be driving', 'will have been driving'],
    correctIndex: 3,
    acceptedAnswers: ['will have been driving'],
    explainVi: 'Nhấn mạnh hành trình lái xe liên tục 5 tiếng tính tới mốc 6 giờ chiều → "will have been driving".',
    translationVi: 'Tính tới 6 giờ chiều, họ sẽ đã lái xe không ngừng nghỉ suốt năm tiếng.',
  },
  {
    id: 'q-fpc-3',
    tenseId: 'future_perfect_continuous',
    sentenceBefore: 'Next week, she ',
    verbBase: 'live',
    sentenceAfter: ' in Paris for exactly three months.',
    signalKeyword: 'Next week ... for three months',
    options: ['lives', 'will have been living', 'has been living', 'is living'],
    correctIndex: 1,
    acceptedAnswers: ['will have been living'],
    explainVi: 'Tính tới tuần sau tròn quãng thời gian liên tục 3 tháng → "will have been living".',
    translationVi: 'Sang tuần sau là cô ấy sẽ đã sống tại Paris tròn ba tháng liên tiếp.',
  },
];

export const SENTENCE_BUILDER_CHALLENGES: SentenceBuilderChallenge[] = [
  {
    id: 'sb-1',
    tenseId: 'present_simple',
    tenseNameVi: 'Hiện tại đơn',
    promptVi: 'Thư viện không mở cửa vào mỗi Chủ nhật.',
    targetTokens: ['The library', 'does not open', 'on', 'Sundays.'],
    distractorTokens: ['is not opening', 'did not open'],
    explainVi: 'Thói quen lịch cố định ở hiện tại, chủ ngữ số ít dùng "does not open".',
  },
  {
    id: 'sb-2',
    tenseId: 'present_continuous',
    tenseNameVi: 'Hiện tại tiếp diễn',
    promptVi: 'Ngay lúc này tụi mình đang luyện nói tiếng Anh.',
    targetTokens: ['We', 'are practicing', 'spoken English', 'right now.'],
    distractorTokens: ['practice', 'were practicing'],
    explainVi: '"right now" diễn tả hành động đang diễn ra → "We are practicing".',
  },
  {
    id: 'sb-3',
    tenseId: 'present_perfect',
    tenseNameVi: 'Hiện tại hoàn thành',
    promptVi: 'Cô ấy đã sống ở Hà Nội từ năm 2020.',
    targetTokens: ['She', 'has lived', 'in Hanoi', 'since 2020.'],
    distractorTokens: ['lived', 'is living'],
    explainVi: 'Có "since 2020" kéo dài tới hiện tại → "has lived".',
  },
  {
    id: 'sb-4',
    tenseId: 'present_perfect_continuous',
    tenseNameVi: 'Hiện tại hoàn thành tiếp diễn',
    promptVi: 'Mình đã học từ vựng suốt hai tiếng đồng hồ rồi.',
    targetTokens: ['I', 'have been learning', 'vocabulary', 'for two hours.'],
    distractorTokens: ['am learning', 'learned'],
    explainVi: 'Nhấn mạnh hành động học liên tục trong "for two hours" tới nay → "have been learning".',
  },
  {
    id: 'sb-5',
    tenseId: 'past_simple',
    tenseNameVi: 'Quá khứ đơn',
    promptVi: 'Tối qua bạn có xem trận bóng đá đó không?',
    targetTokens: ['Did', 'you', 'watch', 'that football match', 'last night?'],
    distractorTokens: ['watched', 'Have'],
    explainVi: 'Câu hỏi Quá khứ đơn có "Did" ở đầu câu thì động từ chính "watch" giữ nguyên mẫu.',
  },
  {
    id: 'sb-6',
    tenseId: 'past_continuous',
    tenseNameVi: 'Quá khứ tiếp diễn',
    promptVi: 'Lúc 9 giờ tối qua, anh ấy đang đọc sách.',
    targetTokens: ['At 9 p.m. yesterday,', 'he', 'was reading', 'a book.'],
    distractorTokens: ['read', 'has been reading'],
    explainVi: 'Đúng mốc giờ xác định trong quá khứ đang làm gì → "was reading".',
  },
  {
    id: 'sb-7',
    tenseId: 'past_perfect',
    tenseNameVi: 'Quá khứ hoàn thành',
    promptVi: 'Khi tụi mình tới nơi thì chuyến tàu đã chạy mất rồi.',
    targetTokens: ['When we arrived,', 'the train', 'had already left.'],
    distractorTokens: ['already leaves', 'has already left'],
    explainVi: 'Tàu chạy TRƯỚC lúc tụi mình tới trong quá khứ → "had already left".',
  },
  {
    id: 'sb-8',
    tenseId: 'past_perfect_continuous',
    tenseNameVi: 'Quá khứ hoàn thành tiếp diễn',
    promptVi: 'Họ đã đi bộ suốt ba tiếng trước khi tìm thấy làng.',
    targetTokens: ['They', 'had been walking', 'for three hours', 'before they found the village.'],
    distractorTokens: ['were walking', 'have been walking'],
    explainVi: 'Đi bộ liên tục 3 tiếng trước một sự kiện quá khứ → "had been walking".',
  },
  {
    id: 'sb-9',
    tenseId: 'future_simple',
    tenseNameVi: 'Tương lai đơn',
    promptVi: 'Đừng lo, mình sẽ gửi ghi chú cho bạn tối nay.',
    targetTokens: ['Don\'t worry,', 'I', 'will send', 'you the notes', 'tonight.'],
    distractorTokens: ['will sent', 'sent'],
    explainVi: 'Lời hứa quyết định ngay lúc nói → "will send" (giữ V0).',
  },
  {
    id: 'sb-10',
    tenseId: 'future_continuous',
    tenseNameVi: 'Tương lai tiếp diễn',
    promptVi: 'Vào giờ này ngày mai mình sẽ đang bay đi Đà Nẵng.',
    targetTokens: ['This time tomorrow,', 'I', 'will be flying', 'to Da Nang.'],
    distractorTokens: ['will fly', 'am flying'],
    explainVi: 'Hành động đang diễn ra tại thời điểm tương lai xác định → "will be flying".',
  },
  {
    id: 'sb-11',
    tenseId: 'future_perfect',
    tenseNameVi: 'Tương lai hoàn thành',
    promptVi: 'Đến tháng sau, cô ấy sẽ đã viết xong cuốn sách đó.',
    targetTokens: ['By next month,', 'she', 'will have finished', 'that book.'],
    distractorTokens: ['will finish', 'finished'],
    explainVi: '"By next month" chỉ kết quả xong trước mốc tương lai → "will have finished".',
  },
  {
    id: 'sb-12',
    tenseId: 'future_perfect_continuous',
    tenseNameVi: 'Tương lai hoàn thành tiếp diễn',
    promptVi: 'Tính đến năm sau, cậu ấy sẽ đã dạy học ở đây được 5 năm.',
    targetTokens: ['By next year,', 'he', 'will have been teaching', 'here for five years.'],
    distractorTokens: ['will teach', 'has been teaching'],
    explainVi: 'Có cả mốc "By next year" và thời lượng liên tục "for five years" → "will have been teaching".',
  },
];

