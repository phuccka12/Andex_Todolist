'use client';

import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import {
  X,
  Sparkles,
  Volume2,
  BookmarkPlus,
  CheckCircle2,
  Calendar,
  RotateCcw,
  Trash2,
  Download,
  Copy,
  Mail,
  Gift,
  Camera,
} from 'lucide-react';
import { TaskItem } from '../lib/types';
import { soundEngine } from '../lib/audio';
import { notify } from '../lib/notificationService';
import { createVocab, speakEnglishWord } from '../lib/vocabApi';
import {
  CARD_THEMES,
  CardAspectId,
  CardThemeId,
  createFaceOrnamentDataUrl,
  renderChristmasCardBlob,
} from '../lib/christmasCardExport';

type TreeStyleId = 'playful' | 'elegant' | 'clay' | 'watercolor';

interface TreeOption {
  id: TreeStyleId;
  label: string;
  src: string;
}

const TREE_OPTIONS: TreeOption[] = [
  { id: 'playful', label: 'Thông Tròn', src: '/images/christmas/stickers/tree-playful.png' },
  { id: 'elegant', label: 'Tuyết Vàng', src: '/images/christmas/stickers/tree-elegant.png' },
  { id: 'clay', label: 'Thông 3D', src: '/images/christmas/stickers/tree-clay.png' },
  { id: 'watercolor', label: 'Màu Nước', src: '/images/christmas/stickers/tree-watercolor.png' },
];

interface StickerAsset {
  id: string;
  label: string;
  src: string;
  unlockHint: string;
}

const CHRISTMAS_STICKERS: StickerAsset[] = [
  { id: 'gold-star', label: 'Sao Vàng', src: '/images/christmas/stickers/gold-star.png', unlockHint: 'Đỉnh cây rạng rỡ' },
  { id: 'santa-face', label: 'Ông Già Noel', src: '/images/christmas/stickers/santa-face.png', unlockHint: 'Quà chào mừng' },
  { id: 'santa-meme', label: 'Ông Noel Meme', src: '/images/christmas/stickers/santa-meme-notify.png', unlockHint: 'Biểu cảm huyền thoại' },
  { id: 'reindeer', label: 'Tuần Lộc', src: '/images/christmas/stickers/reindeer.png', unlockHint: 'Khởi động lịch học' },
  { id: 'watercolor-reindeer', label: 'Lộc Khăn Hồng', src: '/images/christmas/stickers/watercolor-reindeer.png', unlockHint: 'Ấm áp mùa đông' },
  { id: 'sled-puppy', label: 'Cún Xe Tuyết', src: '/images/christmas/stickers/sled-puppy.png', unlockHint: 'Vận chuyển quà vui' },
  { id: 'antler-dachshund', label: 'Cún Sừng Lộc', src: '/images/christmas/stickers/antler-dachshund.png', unlockHint: 'Dạo phố Giáng Sinh' },
  { id: 'dog-golden-santa', label: 'Golden Noel', src: '/images/christmas/stickers/dog-golden-santa.png', unlockHint: 'Cún đội mũ Santa' },
  { id: 'dog-dalmatian-tree', label: 'Đốm Cây Thông', src: '/images/christmas/stickers/dog-dalmatian-tree.png', unlockHint: 'Cún hóa cây thông' },
  { id: 'dog-beagle-snowman', label: 'Beagle Tuyết', src: '/images/christmas/stickers/dog-beagle-snowman.png', unlockHint: 'Cún mũ người tuyết' },
  { id: 'dog-maltese-wreath', label: 'Maltese Vòng Hoa', src: '/images/christmas/stickers/dog-maltese-wreath.png', unlockHint: 'Cún vòng nguyệt quế' },
  { id: 'dog-border-elf', label: 'Cún Yêu Tinh', src: '/images/christmas/stickers/dog-border-elf.png', unlockHint: 'Trợ lý Ông Già Noel' },
  { id: 'snowman', label: 'Người Tuyết', src: '/images/christmas/stickers/snowman.png', unlockHint: 'Giữ vững tinh thần' },
  { id: 'stocking', label: 'Tất Noel', src: '/images/christmas/stickers/stocking.png', unlockHint: 'Xong 1 buổi học' },
  { id: 'holly-stocking', label: 'Tất Nhựa Ruồi', src: '/images/christmas/stickers/holly-stocking.png', unlockHint: 'May mắn tháng 12' },
  { id: 'gift-box', label: 'Hộp Quà Đỏ', src: '/images/christmas/stickers/gift-box.png', unlockHint: 'Mở quà hôm nay' },
  { id: 'green-gift', label: 'Quà Nơ Đỏ', src: '/images/christmas/stickers/green-gift.png', unlockHint: 'Học đều mỗi ngày' },
  { id: 'red-gift-blue-bow', label: 'Quà Nơ Xanh', src: '/images/christmas/stickers/red-gift-blue-bow.png', unlockHint: 'Bứt phá mục tiêu' },
  { id: 'gingerbread', label: 'Bánh Gừng', src: '/images/christmas/stickers/gingerbread.png', unlockHint: 'Xong 2 buổi học' },
  { id: 'cocoa', label: 'Cacao Nóng', src: '/images/christmas/stickers/cocoa.png', unlockHint: 'Chill cùng từ vựng' },
  { id: 'candy-cane', label: 'Kẹo Gậy', src: '/images/christmas/stickers/candy-cane.png', unlockHint: 'Duy trì Streak' },
  { id: 'mitten', label: 'Găng Tay Ấm', src: '/images/christmas/stickers/mitten.png', unlockHint: 'Chống rét tháng 12' },
  { id: 'mini-tree', label: 'Thông Mini', src: '/images/christmas/stickers/mini-tree.png', unlockHint: 'Hoàn thành ≥ 50%' },
];

const CURATED_ORNAMENTS: PlacedOrnament[] = [
  { uid: 'preset-star', stickerId: 'gold-star', src: '/images/christmas/stickers/gold-star.png', xPct: 50, yPct: 16, rotate: 0 },
  { uid: 'preset-santa', stickerId: 'santa-face', src: '/images/christmas/stickers/santa-face.png', xPct: 48, yPct: 45, rotate: -5 },
  { uid: 'preset-deer', stickerId: 'watercolor-reindeer', src: '/images/christmas/stickers/watercolor-reindeer.png', xPct: 60, yPct: 60, rotate: 6 },
  { uid: 'preset-stocking', stickerId: 'holly-stocking', src: '/images/christmas/stickers/holly-stocking.png', xPct: 38, yPct: 62, rotate: -10 },
  { uid: 'preset-gift-l', stickerId: 'green-gift', src: '/images/christmas/stickers/green-gift.png', xPct: 26, yPct: 86, rotate: -4 },
  { uid: 'preset-gift-r', stickerId: 'red-gift-blue-bow', src: '/images/christmas/stickers/red-gift-blue-bow.png', xPct: 73, yPct: 86, rotate: 5 },
  { uid: 'preset-pup', stickerId: 'sled-puppy', src: '/images/christmas/stickers/sled-puppy.png', xPct: 52, yPct: 84, rotate: 0 },
];

interface PlacedOrnament {
  uid: string;
  stickerId: string;
  src: string;
  xPct: number;
  yPct: number;
  rotate: number;
  sizePx?: number;
  flipX?: boolean;
}

interface ChristmasGiftItem {
  word: string;
  phonetic: string;
  partOfSpeech: string;
  meaning: string;
  example: string;
  exampleTranslation: string;
  wishVi: string;
}

const CHRISTMAS_GIFTS: ChristmasGiftItem[] = [
  {
    word: 'festive spirit',
    phonetic: '/ˈfes.tɪv ˈspɪr.ɪt/',
    partOfSpeech: 'noun phrase',
    meaning: 'Không khí hân hoan, tinh thần rộn ràng mùa lễ hội',
    example: 'Fairy lights and carols immediately put everyone in the festive spirit.',
    exampleTranslation: 'Ánh đèn dây và những khúc nhạc Giáng Sinh khiến ai nấy đều tràn đầy không khí lễ hội.',
    wishVi: 'Chúc bạn một ngày học tiếng Anh tràn ngập năng lượng ấm áp như mùa Noel!',
  },
  {
    word: 'heartwarming',
    phonetic: '/ˈhɑːrtˌwɔːr.mɪŋ/',
    partOfSpeech: 'adj',
    meaning: 'Ấm lòng, cảm động, chan chứa yêu thương',
    example: 'It was heartwarming to see students supporting each other before finals.',
    exampleTranslation: 'Thật ấm lòng khi thấy các bạn học viên động viên nhau trước kỳ thi.',
    wishVi: 'Mỗi buổi học bạn hoàn thành hôm nay là một món quà tự hào cho chính mình!',
  },
  {
    word: 'turn over a new leaf',
    phonetic: '/tɜːrn ˈəʊ.vər ə njuː liːf/',
    partOfSpeech: 'idiom',
    meaning: 'Bắt đầu một trang mới tích cực hơn, thay đổi thói quen tốt hơn',
    example: 'This December, she decided to turn over a new leaf and study 20 words daily.',
    exampleTranslation: 'Tháng 12 này, cô ấy quyết tâm bước sang trang mới và học đều đặn 20 từ mỗi ngày.',
    wishVi: 'Tháng 12 tuyệt vời để bứt phá band điểm mục tiêu của bạn!',
  },
  {
    word: 'bundle up',
    phonetic: '/ˈbʌn.dəl ʌp/',
    partOfSpeech: 'phrasal verb',
    meaning: 'Mặc thật ấm, quấn khăn áo kỹ trong ngày đông lạnh',
    example: 'Bundle up well before heading out to the Christmas market tonight!',
    exampleTranslation: 'Nhớ mặc thật ấm trước khi ra chợ Giáng Sinh tối nay nhé!',
    wishVi: 'Giữ ấm cơ thể, nhâm nhi cacao nóng và ôn vài thẻ flashcard siêu chill nào!',
  },
  {
    word: 'cozy up',
    phonetic: '/ˈkəʊ.zi ʌp/',
    partOfSpeech: 'phrasal verb',
    meaning: 'Thu mình ấm cúng (bên góc học tập, ly trà nóng, quyển sách hay)',
    example: 'I love to cozy up by the window with an IELTS reading passage on rainy nights.',
    exampleTranslation: 'Mình thích ngồi ấm cúng bên cửa sổ đọc một bài IELTS Reading vào tối mưa.',
    wishVi: 'Góc học tập nhỏ hôm nay sẽ đưa bạn tới những chân trời lớn ngày mai!',
  },
  {
    word: 'spread cheer',
    phonetic: '/spred tʃɪər/',
    partOfSpeech: 'verb phrase',
    meaning: 'Lan tỏa niềm vui, sự tích cực đến mọi người xung quanh',
    example: 'A simple smile and a kind word can spread cheer across the whole office.',
    exampleTranslation: 'Một nụ cười và lời hỏi thăm nhẹ nhàng đủ lan tỏa niềm vui khắp văn phòng.',
    wishVi: 'Chúc bạn luôn rạng rỡ và lan tỏa tinh thần lạc quan suốt tháng 12!',
  },
];

interface ChristmasWorkshopModalProps {
  isOpen: boolean;
  onClose: () => void;
  tasks: TaskItem[];
  userName?: string;
  userAvatar?: string;
  streak?: number;
  onTriggerSantaFly: () => void;
  onScheduleChristmasStudy: () => void;
}

export function getTodayGiftKey() {
  const d = new Date();
  return `gencoore_xmas_gift_${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

const TREE_STORAGE_KEY = 'gencoore_xmas_decorated_tree_v1';
const CUSTOM_STICKERS_KEY = 'gencoore_xmas_custom_stickers_v1';

export const ChristmasWorkshopModal: React.FC<ChristmasWorkshopModalProps> = ({
  isOpen,
  onClose,
  tasks,
  userName = 'bạn',
  userAvatar,
  streak = 1,
  onTriggerSantaFly,
  onScheduleChristmasStudy,
}) => {
  const [treeStyle, setTreeStyle] = useState<TreeStyleId>('playful');
  const [customStickers, setCustomStickers] = useState<StickerAsset[]>([]);
  const [isCreatingFaceSticker, setIsCreatingFaceSticker] = useState(false);
  const [activeStickerId, setActiveStickerId] = useState<string>('gold-star');
  const [stickerSize, setStickerSize] = useState<number>(40);
  const [stickerRotate, setStickerRotate] = useState<number>(0);
  const [stickerFlipX, setStickerFlipX] = useState<boolean>(false);
  const [treeScalePct, setTreeScalePct] = useState<number>(90);
  const [cardAspect, setCardAspect] = useState<CardAspectId>('wide');
  const [selectedOrnamentUid, setSelectedOrnamentUid] = useState<string | null>(null);
  const [placedOrnaments, setPlacedOrnaments] = useState<PlacedOrnament[]>([
    {
      uid: 'init-1',
      stickerId: 'santa-face',
      src: '/images/christmas/stickers/santa-face.png',
      xPct: 50,
      yPct: 48,
      rotate: -4,
      sizePx: 42,
    },
    {
      uid: 'init-2',
      stickerId: 'green-gift',
      src: '/images/christmas/stickers/green-gift.png',
      xPct: 33,
      yPct: 86,
      rotate: -6,
      sizePx: 42,
    },
  ]);

  const [rightTab, setRightTab] = useState<'gift' | 'card'>('gift');
  const [cardTheme, setCardTheme] = useState<CardThemeId>('vintage');
  const [cardRecipient, setCardRecipient] = useState<string>('');
  const [cardHeading, setCardHeading] = useState<string>('Merry Christmas & Happy New Year!');
  const [cardMessage, setCardMessage] = useState<string>(
    'Chúc bạn mùa Giáng Sinh an lành, ấm áp và tràn ngập niềm vui học tập cùng Gencoore!'
  );
  const [cardSender, setCardSender] = useState<string>(userName || 'Gencoore');
  const [showStreakOnCard, setShowStreakOnCard] = useState<boolean>(true);
  const [isExportingCard, setIsExportingCard] = useState<boolean>(false);
  const [cardPreviewUrl, setCardPreviewUrl] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const faceFileInputRef = useRef<HTMLInputElement | null>(null);
  const draggingUidRef = useRef<string | null>(null);
  const rotatingUidRef = useRef<string | null>(null);
  const dragMovedRef = useRef<boolean>(false);

  const [openedGift, setOpenedGift] = useState<ChristmasGiftItem | null>(null);
  const [isOpening, setIsOpening] = useState(false);
  const [isSavedVocab, setIsSavedVocab] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setCardSender((prev) => (prev && prev !== 'bạn' ? prev : userName || 'Gencoore'));
    try {
      const rawTree = localStorage.getItem(TREE_STORAGE_KEY);
      if (rawTree) {
        const parsed = JSON.parse(rawTree);
        if (TREE_OPTIONS.some((t) => t.id === parsed?.treeStyle)) {
          setTreeStyle(parsed.treeStyle);
        }
        if (Array.isArray(parsed?.ornaments)) {
          setPlacedOrnaments(parsed.ornaments);
        }
        if (parsed?.cardAspect === 'portrait' || parsed?.cardAspect === 'square' || parsed?.cardAspect === 'wide') {
          setCardAspect(parsed.cardAspect);
        }
        if (typeof parsed?.treeScalePct === 'number') {
          setTreeScalePct(Math.max(60, Math.min(100, parsed.treeScalePct)));
        }
        if (parsed?.cardTheme && CARD_THEMES[parsed.cardTheme as CardThemeId]) {
          setCardTheme(parsed.cardTheme);
        }
      }
      const rawCustom = localStorage.getItem(CUSTOM_STICKERS_KEY);
      if (rawCustom) {
        const parsedCustom = JSON.parse(rawCustom);
        if (Array.isArray(parsedCustom)) {
          setCustomStickers(
            parsedCustom.filter((item) => item && typeof item.id === 'string' && typeof item.src === 'string')
          );
        }
      }
      const savedIdx = localStorage.getItem(getTodayGiftKey());
      if (savedIdx !== null) {
        const idx = Number(savedIdx);
        if (Number.isInteger(idx) && CHRISTMAS_GIFTS[idx]) {
          setOpenedGift(CHRISTMAS_GIFTS[idx]);
        }
      }
    } catch {}
    setSelectedOrnamentUid(null);
    setIsSavedVocab(false);
  }, [isOpen, userName]);

  useEffect(() => {
    if (!isOpen || rightTab !== 'card') return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const rect = stageRef.current?.getBoundingClientRect();
        const blob = await renderChristmasCardBlob({
          treeSrc: (TREE_OPTIONS.find((t) => t.id === treeStyle) || TREE_OPTIONS[0]).src,
          treeScalePct,
          ornaments: placedOrnaments,
          aspect: cardAspect,
          themeId: cardTheme,
          recipientName: cardRecipient,
          heading: cardHeading,
          message: cardMessage,
          senderName: cardSender || userName || 'Gencoore',
          streak,
          showStreak: showStreakOnCard,
          previewWidthPx: rect?.width || 360,
          previewHeightPx: rect?.height || 224,
        });
        if (cancelled) return;
        const nextUrl = URL.createObjectURL(blob);
        setCardPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return nextUrl;
        });
      } catch {
        // Ignore preview transient errors
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    isOpen,
    rightTab,
    treeStyle,
    treeScalePct,
    placedOrnaments,
    cardAspect,
    cardTheme,
    cardRecipient,
    cardHeading,
    cardMessage,
    cardSender,
    showStreakOnCard,
    streak,
    userName,
  ]);

  const persistTree = (
    nextStyle: TreeStyleId,
    nextOrnaments: PlacedOrnament[],
    overrides?: {
      cardAspect?: CardAspectId;
      treeScalePct?: number;
      cardTheme?: CardThemeId;
    }
  ) => {
    try {
      localStorage.setItem(
        TREE_STORAGE_KEY,
        JSON.stringify({
          treeStyle: nextStyle,
          ornaments: nextOrnaments,
          cardAspect: overrides?.cardAspect ?? cardAspect,
          treeScalePct: overrides?.treeScalePct ?? treeScalePct,
          cardTheme: overrides?.cardTheme ?? cardTheme,
        })
      );
    } catch {}
  };

  if (!isOpen) return null;

  const doneTasks = tasks.filter((t) => t.column === 'done').length;

  const handleTreeClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragMovedRef.current) {
      dragMovedRef.current = false;
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(8, Math.min(92, ((e.clientY - rect.top) / rect.height) * 100));
    const allStickers = [...customStickers, ...CHRISTMAS_STICKERS];
    const chosen = allStickers.find((s) => s.id === activeStickerId) || allStickers[0];

    const newItem: PlacedOrnament = {
      uid: `orn-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      stickerId: chosen.id,
      src: chosen.src,
      xPct,
      yPct,
      rotate: stickerRotate,
      sizePx: stickerSize,
      flipX: stickerFlipX,
    };

    const next = [...placedOrnaments, newItem];
    setPlacedOrnaments(next);
    setSelectedOrnamentUid(newItem.uid);
    persistTree(treeStyle, next);
    soundEngine.playPentatonicChime(next.length % 5);
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();

    const rUid = rotatingUidRef.current;
    if (rUid) {
      dragMovedRef.current = true;
      setPlacedOrnaments((prev) => {
        const target = prev.find((o) => o.uid === rUid);
        if (!target) return prev;
        const cx = rect.left + (target.xPct / 100) * rect.width;
        const cy = rect.top + (target.yPct / 100) * rect.height;
        let deg = Math.round((Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI - 90);
        if (deg < -180) deg += 360;
        if (deg > 180) deg -= 360;
        setStickerRotate(deg);
        return prev.map((o) => (o.uid === rUid ? { ...o, rotate: deg } : o));
      });
      return;
    }

    const uid = draggingUidRef.current;
    if (!uid) return;
    dragMovedRef.current = true;
    const xPct = Math.max(6, Math.min(94, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(6, Math.min(94, ((e.clientY - rect.top) / rect.height) * 100));
    setPlacedOrnaments((prev) =>
      prev.map((o) => (o.uid === uid ? { ...o, xPct, yPct } : o))
    );
  };

  const handleStagePointerUp = () => {
    if (!draggingUidRef.current && !rotatingUidRef.current) return;
    draggingUidRef.current = null;
    rotatingUidRef.current = null;
    setPlacedOrnaments((current) => {
      persistTree(treeStyle, current);
      return current;
    });
  };

  const handleStickerSizeChange = (nextSize: number) => {
    setStickerSize(nextSize);
    if (selectedOrnamentUid) {
      const next = placedOrnaments.map((o) =>
        o.uid === selectedOrnamentUid ? { ...o, sizePx: nextSize } : o
      );
      setPlacedOrnaments(next);
      persistTree(treeStyle, next);
    }
  };

  const handleStickerRotateChange = (nextRotate: number) => {
    setStickerRotate(nextRotate);
    if (selectedOrnamentUid) {
      const next = placedOrnaments.map((o) =>
        o.uid === selectedOrnamentUid ? { ...o, rotate: nextRotate } : o
      );
      setPlacedOrnaments(next);
      persistTree(treeStyle, next);
    }
  };

  const handleToggleStickerFlip = () => {
    const nextFlip = !stickerFlipX;
    setStickerFlipX(nextFlip);
    soundEngine.playSoftClick();
    if (selectedOrnamentUid) {
      const next = placedOrnaments.map((o) =>
        o.uid === selectedOrnamentUid ? { ...o, flipX: nextFlip } : o
      );
      setPlacedOrnaments(next);
      persistTree(treeStyle, next);
    }
  };

  const handleRemoveOrnament = (uid: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = placedOrnaments.filter((o) => o.uid !== uid);
    setPlacedOrnaments(next);
    if (selectedOrnamentUid === uid) setSelectedOrnamentUid(null);
    persistTree(treeStyle, next);
    soundEngine.playSoftClick();
  };

  const buildCardBlob = async () => {
    const rect = stageRef.current?.getBoundingClientRect();
    return renderChristmasCardBlob({
      treeSrc: selectedTreeObj.src,
      treeScalePct,
      ornaments: placedOrnaments,
      aspect: cardAspect,
      themeId: cardTheme,
      recipientName: cardRecipient,
      heading: cardHeading,
      message: cardMessage,
      senderName: cardSender || userName || 'Gencoore',
      streak,
      showStreak: showStreakOnCard,
      previewWidthPx: rect?.width || 360,
      previewHeightPx: rect?.height || 224,
    });
  };

  const handleDownloadCard = async () => {
    setIsExportingCard(true);
    try {
      const blob = await buildCardBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `thiep-noel-gencoore-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      soundEngine.playJingleBells();
      confetti({
        particleCount: 85,
        spread: 75,
        origin: { y: 0.6 },
        colors: ['#E11D48', '#15803D', '#FACC15', '#FFFFFF'],
      });
      notify.success('Đã xuất và tải xuống Thiệp Giáng Sinh PNG thành công!');
    } catch (err: any) {
      notify.error(err?.message || 'Không thể xuất thiệp PNG.');
    } finally {
      setIsExportingCard(false);
    }
  };

  const handleCopyCardImage = async () => {
    setIsExportingCard(true);
    try {
      const blob = await buildCardBlob();
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        soundEngine.playPentatonicChime(4);
        notify.success('Đã copy ảnh Thiệp Noel! Bạn có thể Ctrl+V dán thẳng vào Zalo / Messenger.');
      } else {
        throw new Error('Trình duyệt không hỗ trợ copy ảnh trực tiếp, hãy dùng nút Tải Thiệp PNG nhé!');
      }
    } catch (err: any) {
      notify.warning(err?.message || 'Chưa copy được ảnh trực tiếp, bạn bấm Tải Thiệp PNG nha!');
    } finally {
      setIsExportingCard(false);
    }
  };

  const handleOpenGift = () => {
    setIsOpening(true);
    soundEngine.playJingleBells();

    try {
      confetti({
        particleCount: 95,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#E11D48', '#15803D', '#FACC15', '#FFFFFF'],
      });
    } catch {}

    setTimeout(() => {
      const d = new Date();
      const idx = (d.getDate() + d.getMonth() * 7) % CHRISTMAS_GIFTS.length;
      const gift = CHRISTMAS_GIFTS[idx];
      setOpenedGift(gift);
      setIsSavedVocab(false);
      setIsOpening(false);
      try {
        localStorage.setItem(getTodayGiftKey(), String(idx));
      } catch {}
    }, 520);
  };

  const handleSaveGiftVocab = async () => {
    if (!openedGift) return;
    try {
      await createVocab({
        word: openedGift.word,
        phonetic: openedGift.phonetic,
        partOfSpeech: openedGift.partOfSpeech,
        meaning: openedGift.meaning,
        example: openedGift.example,
        exampleTranslation: openedGift.exampleTranslation,
        topic: 'Christmas Special',
      });
      setIsSavedVocab(true);
      soundEngine.playPentatonicChime(5);
      notify.success(`Đã lưu "${openedGift.word}" vào kho Từ Vựng SRS!`);
    } catch (err: any) {
      if (String(err?.message || '').includes('đã có')) {
        setIsSavedVocab(true);
        notify.warning(`Từ "${openedGift.word}" đã có sẵn trong kho của bạn!`);
      } else {
        notify.error(err?.message || 'Chưa lưu được từ vựng.');
      }
    }
  };

  const persistCustomStickers = (next: StickerAsset[]) => {
    try {
      localStorage.setItem(CUSTOM_STICKERS_KEY, JSON.stringify(next));
    } catch {
      notify.warning('Bộ nhớ trình duyệt đầy, hãy xóa bớt ảnh cũ nếu cần lưu thêm nhé!');
    }
  };

  const addFaceOrnamentFromSrc = async (rawSrc: string, label: string) => {
    setIsCreatingFaceSticker(true);
    try {
      const baubleDataUrl = await createFaceOrnamentDataUrl(rawSrc);
      const newSticker: StickerAsset = {
        id: `custom-face-${Date.now()}`,
        label,
        src: baubleDataUrl,
        unlockHint: 'Sticker ảnh của bạn',
      };
      const next = [newSticker, ...customStickers].slice(0, 6);
      setCustomStickers(next);
      persistCustomStickers(next);
      setActiveStickerId(newSticker.id);
      soundEngine.playPentatonicChime(4);
      notify.success('Đã AI tách nền nguyên người thành Sticker! Bấm lên cây thông để dán ngay nhé.');
    } catch (err: any) {
      notify.error(err?.message || 'Không thể tách nền từ ảnh này, hãy thử chọn ảnh rõ người hơn nhé.');
    } finally {
      setIsCreatingFaceSticker(false);
    }
  };

  const handleFaceFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify.warning('Vui lòng chọn tệp hình ảnh (JPG, PNG, WEBP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const shortName = `Ảnh ${customStickers.length + 1}`;
        addFaceOrnamentFromSrc(reader.result, shortName);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveCustomSticker = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = customStickers.filter((s) => s.id !== id);
    setCustomStickers(next);
    persistCustomStickers(next);
    if (activeStickerId === id) {
      setActiveStickerId(next[0]?.id || CHRISTMAS_STICKERS[0].id);
    }
    soundEngine.playSoftClick();
  };

  const allStickers = [...customStickers, ...CHRISTMAS_STICKERS];
  const selectedStickerObj =
    allStickers.find((s) => s.id === activeStickerId) || allStickers[0];
  const selectedTreeObj =
    TREE_OPTIONS.find((t) => t.id === treeStyle) || TREE_OPTIONS[0];

  const activeCardTheme = CARD_THEMES[cardTheme] || CARD_THEMES.vintage;
  const stageWidthClass =
    cardAspect === 'portrait'
      ? 'w-[186px] sm:w-[205px]'
      : cardAspect === 'square'
      ? 'w-[228px] sm:w-[248px]'
      : 'w-full';

  return (
    <div className="fixed inset-0 z-[90] bg-black/55 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4">
      <div className="bg-white border-2 border-[#14532D] shadow-[0_24px_64px_rgba(15,23,42,0.38)] rounded-3xl w-full max-w-5xl max-h-[92dvh] flex flex-col overflow-hidden text-[#1E293B]">
        {/* Luxury Christmas Crimson & Pine Header */}
        <div className="relative shrink-0 bg-gradient-to-r from-[#8B1A1A] via-[#A61E22] to-[#14532D] px-4 sm:px-5 py-3 border-b-2 border-[#FACC15]/70 flex items-center justify-between gap-3 overflow-hidden">
          <img
            src="/images/christmas/stickers/pine-garland.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none absolute -top-2 right-14 h-9 w-auto opacity-30"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none select-none absolute top-1.5 right-1/3 text-[#FDE047]/45 text-xs tracking-widest"
          >
            ✦ ❄ ✦
          </span>

          <div className="relative flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-[#FFFDF7] border-2 border-[#FDE047] shadow-md p-1 shrink-0 flex items-center justify-center christmas-bob">
              <img
                src="/images/christmas/stickers/santa-face.png"
                alt="Santa"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black tracking-tight text-[#FFFDF7] truncate">
                Góc Trang Trí Cây Thông & Quà Giáng Sinh của {userName}
              </h2>
              <p className="text-[11px] text-[#FEF08A] font-semibold truncate">
                Tự tay trang trí cây thông Noel • Hoàn thành {doneTasks}/{tasks.length} buổi • Streak {streak} ngày
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="relative p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-[#FFFDF7] border border-[#FDE047]/60 cursor-pointer shrink-0 transition-colors"
            title="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive Studio Grid on Clean White Canvas */}
        <div className="p-3 sm:p-4 bg-[#FAFBF9] grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4 items-stretch flex-1 min-h-0 overflow-y-auto">
          {/* LEFT: Interactive Custom Tree Canvas */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-[#14532D]/20 shadow-sm p-3 sm:p-3.5 flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#F4F7F4] border border-[#14532D]/15 text-[10px] sm:text-[11px] font-black">
                {TREE_OPTIONS.map((t) => {
                  const isActive = treeStyle === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playSoftClick();
                        setTreeStyle(t.id);
                        persistTree(t.id, placedOrnaments);
                      }}
                      className={`px-2 py-1 rounded-lg cursor-pointer transition-colors ${
                        isActive ? 'bg-[#15803D] text-white' : 'text-slate-600 hover:bg-white'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playJingleBells();
                    const stamped = CURATED_ORNAMENTS.map((o, idx) => ({
                      ...o,
                      uid: `curated-${Date.now()}-${idx}`,
                    }));
                    setPlacedOrnaments(stamped);
                    persistTree(treeStyle, stamped);
                  }}
                  className="px-2 py-1 rounded-lg bg-[#FEF9C3] text-[#0F172A] border border-[#0F172A]/25 hover:bg-[#FDE047] text-[10px] font-black cursor-pointer inline-flex items-center gap-1"
                  title="Tự động trang trí mẫu thật xinh"
                >
                  <Sparkles className="w-3 h-3 text-[#E11D48]" />
                  <span>Gợi ý</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (placedOrnaments.length === 0) return;
                    const next = placedOrnaments.slice(0, -1);
                    setPlacedOrnaments(next);
                    persistTree(treeStyle, next);
                  }}
                  className="p-1.5 rounded-lg bg-[#FBF7EE] border border-[#0F172A]/20 hover:bg-[#FEF9C3] cursor-pointer"
                  title="Hoàn tác 1 sticker"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlacedOrnaments([]);
                    persistTree(treeStyle, []);
                  }}
                  className="p-1.5 rounded-lg bg-[#FFE4E6] text-[#E11D48] border border-[#0F172A]/20 cursor-pointer"
                  title="Dọn sạch cây để trang trí lại"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Width / Scale / Sticker Size & Rotate Customizer Bar */}
            <div className="space-y-1.5 p-2 rounded-xl bg-[#FBF7EE] border border-[#0F172A]/15 text-[10px]">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-black text-slate-600 shrink-0">Khung:</span>
                  <div className="inline-flex items-center gap-0.5 bg-white p-0.5 rounded-lg border border-[#0F172A]/15">
                    {(
                      [
                        { id: 'portrait', label: 'Dọc' },
                        { id: 'square', label: 'Vuông' },
                        { id: 'wide', label: 'Rộng' },
                      ] as const
                    ).map((ratio) => (
                      <button
                        key={ratio.id}
                        type="button"
                        onClick={() => {
                          soundEngine.playSoftClick();
                          setCardAspect(ratio.id);
                          persistTree(treeStyle, placedOrnaments, { cardAspect: ratio.id });
                        }}
                        className={`px-1.5 py-0.5 rounded-md font-black cursor-pointer transition-colors ${
                          cardAspect === ratio.id
                            ? 'bg-[#0F172A] text-white'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {ratio.label}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex-1 min-w-[105px] flex items-center gap-1.5 font-black text-slate-600">
                  <span className="shrink-0">Cây {treeScalePct}%</span>
                  <input
                    type="range"
                    min={60}
                    max={100}
                    step={5}
                    value={treeScalePct}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setTreeScalePct(v);
                      persistTree(treeStyle, placedOrnaments, { treeScalePct: v });
                    }}
                    className="w-full accent-[#15803D] cursor-pointer h-1.5"
                  />
                </label>

                <label className="flex-1 min-w-[120px] flex items-center gap-1.5 font-black text-slate-600">
                  <span className="shrink-0">Sticker {stickerSize}px</span>
                  <input
                    type="range"
                    min={24}
                    max={110}
                    step={2}
                    value={stickerSize}
                    onChange={(e) => handleStickerSizeChange(Number(e.target.value))}
                    className="w-full accent-[#E11D48] cursor-pointer h-1.5"
                  />
                </label>
              </div>

              {/* Sticker Rotation & Flip Row */}
              <div className="flex items-center gap-2 pt-1 border-t border-[#0F172A]/10">
                <label className="flex-1 flex items-center gap-1.5 font-black text-slate-600">
                  <span className="shrink-0 w-16">Xoay {stickerRotate}°</span>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    step={5}
                    value={stickerRotate}
                    onChange={(e) => handleStickerRotateChange(Number(e.target.value))}
                    className="w-full accent-[#D97706] cursor-pointer h-1.5"
                  />
                </label>
                <button
                  type="button"
                  onClick={handleToggleStickerFlip}
                  className={`px-2 py-0.5 rounded-md border font-black cursor-pointer transition-colors shrink-0 ${
                    stickerFlipX
                      ? 'bg-[#0F172A] text-white border-[#0F172A]'
                      : 'bg-white text-slate-700 border-[#0F172A]/20 hover:bg-slate-100'
                  }`}
                  title="Lật ngược hướng trái/phải"
                >
                  Lật ↔
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playSoftClick();
                    handleStickerRotateChange(0);
                  }}
                  className="px-2 py-0.5 rounded-md bg-white text-slate-600 border border-[#0F172A]/20 hover:bg-slate-100 font-black cursor-pointer shrink-0"
                  title="Đặt lại góc xoay về 0°"
                >
                  0°
                </button>
              </div>
            </div>

            {/* Interactive Tree Drop Zone (WYSIWYG Card Stage) */}
            <div className="flex items-center justify-center rounded-2xl bg-slate-100/80 p-1.5 border border-[#0F172A]/10">
              <div
                ref={stageRef}
                onClick={handleTreeClick}
                onPointerMove={handleStagePointerMove}
                onPointerUp={handleStagePointerUp}
                onPointerLeave={handleStagePointerUp}
                style={{
                  background: `linear-gradient(to bottom, ${activeCardTheme.stageTop}, ${activeCardTheme.stageBottom})`,
                  borderColor: activeCardTheme.border,
                }}
                className={`relative h-52 sm:h-56 ${stageWidthClass} transition-all duration-200 rounded-2xl border-2 border-dashed flex items-center justify-center p-2.5 overflow-hidden cursor-crosshair select-none group`}
                title={`Bấm để dán "${selectedStickerObj.label}" hoặc kéo sticker để dời vị trí!`}
              >
                <img
                  src={selectedTreeObj.src}
                  alt={selectedTreeObj.label}
                  style={{ height: `${treeScalePct}%` }}
                  className="max-w-full w-auto object-contain pointer-events-none select-none drop-shadow-sm transition-all duration-150"
                />

                {/* Placed Stickers on Tree (Drag to move, drag ↻ handle to rotate, × to remove) */}
                {placedOrnaments.map((orn) => {
                  const sz = orn.sizePx || 40;
                  const isSelected = selectedOrnamentUid === orn.uid;
                  return (
                    <div
                      key={orn.uid}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        draggingUidRef.current = orn.uid;
                        dragMovedRef.current = false;
                        setSelectedOrnamentUid(orn.uid);
                        if (orn.sizePx) setStickerSize(orn.sizePx);
                        setStickerRotate(Math.round(orn.rotate || 0));
                        setStickerFlipX(Boolean(orn.flipX));
                      }}
                      onClick={(e) => e.stopPropagation()}
                      onDoubleClick={(e) => handleRemoveOrnament(orn.uid, e)}
                      style={{
                        left: `${orn.xPct}%`,
                        top: `${orn.yPct}%`,
                        width: `${sz}px`,
                        height: `${sz}px`,
                        transform: `translate(-50%, -50%) rotate(${orn.rotate}deg)`,
                      }}
                      className={`absolute cursor-grab active:cursor-grabbing drop-shadow-md transition-shadow rounded-lg ${
                        isSelected ? 'ring-2 ring-[#FACC15] bg-white/20 z-10' : 'hover:scale-110'
                      }`}
                      title="Kéo để dời vị trí • Kéo nút ↻ bên dưới để xoay • Nhấn × hoặc đúp để gỡ"
                    >
                      <img
                        src={orn.src}
                        alt=""
                        style={{ transform: orn.flipX ? 'scaleX(-1)' : undefined }}
                        className="w-full h-full object-contain pointer-events-none select-none"
                      />
                      {isSelected && (
                        <>
                          <button
                            type="button"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => handleRemoveOrnament(orn.uid, e)}
                            className="absolute -top-2 -right-2 w-4 h-4 rounded-full bg-[#E11D48] text-white text-[10px] font-black flex items-center justify-center border border-[#0F172A] shadow cursor-pointer"
                            title="Gỡ sticker này"
                          >
                            ×
                          </button>
                          <button
                            type="button"
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              rotatingUidRef.current = orn.uid;
                              dragMovedRef.current = true;
                            }}
                            onClick={(e) => e.stopPropagation()}
                            className="absolute -bottom-5 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#0F172A] text-[11px] font-black flex items-center justify-center border border-[#0F172A] shadow cursor-grab active:cursor-grabbing"
                            title="Giữ và xoay quanh sticker để đổi hướng"
                          >
                            ↻
                          </button>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Sticker Tray */}
            <div className="space-y-1.5">
              <input
                ref={faceFileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFaceFileChange}
                className="hidden"
              />
              <div className="flex items-center justify-between gap-1.5 flex-wrap">
                <p className="text-[11px] font-black text-slate-700">
                  Sticker: <span className="text-[#E11D48]">{selectedStickerObj.label}</span> ({placedOrnaments.length} đã dán)
                </p>
                <div className="flex items-center gap-1">
                  {userAvatar && (
                    <button
                      type="button"
                      disabled={isCreatingFaceSticker}
                      onClick={() => addFaceOrnamentFromSrc(userAvatar, 'Avatar Bạn')}
                      className="px-2 py-0.5 rounded-lg bg-[#DCFCE7] hover:bg-[#BBF7D0] text-emerald-900 border border-[#0F172A]/25 text-[10px] font-black cursor-pointer inline-flex items-center gap-1 disabled:opacity-50"
                      title="Biến Avatar tài khoản thành quả châu treo cây"
                    >
                      <span>Từ Avatar</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isCreatingFaceSticker}
                    onClick={() => faceFileInputRef.current?.click()}
                    className="px-2 py-0.5 rounded-lg bg-[#FFE4E6] hover:bg-[#FECDD3] text-[#9F1239] border border-[#0F172A]/25 text-[10px] font-black cursor-pointer inline-flex items-center gap-1 disabled:opacity-50"
                    title="Tải ảnh khuôn mặt của bạn/bạn bè để làm quả châu treo lên cây"
                  >
                    <Camera className="w-3 h-3" />
                    <span>{isCreatingFaceSticker ? 'Đang tạo...' : '+ Ảnh Mặt Bạn'}</span>
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 max-h-[112px] overflow-y-auto pr-1">
                {allStickers.map((s) => {
                  const active = activeStickerId === s.id;
                  const isCustom = s.id.startsWith('custom-face-');
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playSoftClick();
                        setActiveStickerId(s.id);
                      }}
                      className={`relative p-1 rounded-xl border-2 flex flex-col items-center gap-0.5 cursor-pointer transition-all group/stk ${
                        active
                          ? 'bg-[#FEF9C3] border-[#E11D48] shadow-[2px_2px_0px_#0F172A] scale-105'
                          : isCustom
                          ? 'bg-[#FFF1F2] border-[#E11D48]/30 hover:bg-white'
                          : 'bg-[#FBF7EE] border-[#0F172A]/15 hover:bg-white'
                      }`}
                      title={s.label}
                    >
                      {isCustom && (
                        <span
                          role="button"
                          onClick={(e) => handleRemoveCustomSticker(s.id, e)}
                          className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#0F172A] text-white text-[9px] font-black hidden group-hover/stk:flex items-center justify-center cursor-pointer"
                          title="Xóa ảnh này khỏi khay"
                        >
                          ×
                        </span>
                      )}
                      <img src={s.src} alt={s.label} className="w-7 h-7 object-contain" />
                      <span className="text-[9px] font-bold leading-tight truncate w-full text-center">{s.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT: 2 Tabs — Daily Gift OR Christmas Card Export */}
          <div className="lg:col-span-6 flex flex-col gap-2.5">
            {/* Tab Switcher */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-white border border-[#14532D]/20 shadow-sm">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playSoftClick();
                  setRightTab('gift');
                }}
                className={`py-2 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  rightTab === 'gift'
                    ? 'bg-[#991B1B] text-[#FFFDF7] shadow-sm'
                    : 'text-slate-600 hover:bg-[#F4F7F4]'
                }`}
              >
                <Gift className="w-3.5 h-3.5" />
                <span>Quà Từ Vựng Hôm Nay</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playSoftClick();
                  setRightTab('card');
                }}
                className={`py-2 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  rightTab === 'card'
                    ? 'bg-[#14532D] text-[#FFFDF7] shadow-sm'
                    : 'text-slate-600 hover:bg-[#F4F7F4]'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Xuất Thiệp Noel PNG</span>
              </button>
            </div>

            {rightTab === 'card' ? (
              <div className="flex-1 p-3 rounded-2xl bg-white border border-[#14532D]/20 shadow-sm flex flex-col justify-between gap-2">
                <div className="space-y-2">
                  {/* Live Card Output Thumbnail */}
                  {cardPreviewUrl && (
                    <div className="rounded-xl overflow-hidden border border-[#14532D]/15 bg-[#F8FAF8] flex items-center justify-center p-1.5">
                      <img
                        src={cardPreviewUrl}
                        alt="Xem trước thiệp Giáng Sinh Vintage"
                        className="max-h-44 w-auto object-contain rounded-lg shadow-sm"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="space-y-0.5">
                      <label className="block text-[10px] font-black text-[#14532D]">Gửi tới (To you, ...)</label>
                      <input
                        type="text"
                        value={cardRecipient}
                        onChange={(e) => setCardRecipient(e.target.value)}
                        maxLength={28}
                        className="w-full px-2.5 py-1.5 rounded-xl bg-[#FAFBF9] border border-[#14532D]/20 text-xs font-bold focus:outline-none focus:border-[#991B1B]"
                        placeholder="Bạn thân yêu / Thầy Cô..."
                      />
                    </div>
                    <div className="space-y-0.5">
                      <label className="block text-[10px] font-black text-[#14532D]">Tiêu đề thiệp</label>
                      <input
                        type="text"
                        value={cardHeading}
                        onChange={(e) => setCardHeading(e.target.value)}
                        maxLength={60}
                        className="w-full px-2.5 py-1.5 rounded-xl bg-[#FAFBF9] border border-[#14532D]/20 text-xs font-bold focus:outline-none focus:border-[#991B1B]"
                        placeholder="Merry Christmas & Happy New Year!"
                      />
                    </div>
                  </div>

                  <div className="space-y-0.5">
                    <label className="block text-[10px] font-black text-[#14532D]">Lời chúc trên thiệp</label>
                    <textarea
                      rows={2}
                      value={cardMessage}
                      onChange={(e) => setCardMessage(e.target.value)}
                      maxLength={180}
                      className="w-full px-2.5 py-1.5 rounded-xl bg-[#FAFBF9] border border-[#14532D]/20 text-xs font-semibold resize-none focus:outline-none focus:border-[#991B1B]"
                      placeholder="Nhập lời chúc Giáng Sinh của bạn..."
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
                    <div className="space-y-0.5">
                      <label className="block text-[10px] font-black text-[#14532D]">Ký tên (From)</label>
                      <input
                        type="text"
                        value={cardSender}
                        onChange={(e) => setCardSender(e.target.value)}
                        maxLength={36}
                        className="w-full px-2.5 py-1.5 rounded-xl bg-[#FAFBF9] border border-[#14532D]/20 text-xs font-bold focus:outline-none focus:border-[#991B1B]"
                      />
                    </div>
                    <label className="flex items-center gap-2 pt-3 text-[11px] font-bold text-slate-700 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showStreakOnCard}
                        onChange={(e) => setShowStreakOnCard(e.target.checked)}
                        className="w-4 h-4 accent-[#991B1B] rounded cursor-pointer"
                      />
                      <span>Kèm Streak {streak} ngày</span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isExportingCard}
                    onClick={handleDownloadCard}
                    className="py-2 px-3 rounded-xl bg-[#991B1B] hover:bg-[#7F1D1D] disabled:opacity-60 text-[#FFFDF7] border border-[#7F1D1D] shadow-sm text-xs font-black cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Download className="w-4 h-4 text-[#FDE047]" />
                    <span>{isExportingCard ? 'Đang tạo thiệp...' : 'Tải Thiệp PNG (HD)'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isExportingCard}
                    onClick={handleCopyCardImage}
                    className="py-2 px-3 rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] disabled:opacity-60 text-[#78350F] border border-[#D97706]/40 shadow-sm text-xs font-black cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Copy className="w-4 h-4" />
                    <span>Copy Ảnh Dán Chat</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Cute Greeting Banner */}
                <div className="p-3 rounded-2xl bg-white border-2 border-[#0F172A] shadow-[4px_4px_0px_#0F172A] flex items-center gap-3">
                  <img
                    src="/images/christmas/stickers/snowman.png"
                    alt="Snowman"
                    className="w-12 h-12 object-contain shrink-0 christmas-bob"
                  />
                  <div className="space-y-1 text-xs">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFE4E6] text-[#E11D48] font-black text-[10px]">
                      Chào mùa đông cùng Gencoore
                    </span>
                    <p className="font-bold leading-relaxed text-[#0F172A]">
                      {openedGift
                        ? openedGift.wishVi
                        : `Chào ${userName}! Trang trí xong cây thông rồi thì bấm mở Hộp Quà Đỏ hoặc qua tab Xuất Thiệp Noel để tải thiệp gửi bạn bè nha!`}
                    </p>
                  </div>
                </div>

                {/* Daily Gift Unbox */}
                {!openedGift ? (
                  <div className="flex-1 p-4 rounded-2xl bg-gradient-to-br from-[#FFF1F2] via-[#FEF9C3]/75 to-[#DCFCE7]/60 border-2 border-[#0F172A] shadow-[4px_4px_0px_#0F172A] flex flex-col items-center justify-center text-center space-y-2.5">
                    <button
                      type="button"
                      onClick={handleOpenGift}
                      disabled={isOpening}
                      className={`cursor-pointer transition-transform hover:scale-105 inline-flex items-end gap-2 ${
                        isOpening ? 'animate-bounce' : 'christmas-gift-wiggle'
                      }`}
                    >
                      <img
                        src="/images/christmas/stickers/green-gift.png"
                        alt=""
                        className="w-12 h-12 object-contain drop-shadow-sm"
                      />
                      <img
                        src="/images/christmas/stickers/gift-box.png"
                        alt="Mở quà Noel"
                        className="w-20 h-20 object-contain drop-shadow-md"
                      />
                      <img
                        src="/images/christmas/stickers/red-gift-blue-bow.png"
                        alt=""
                        className="w-12 h-12 object-contain drop-shadow-sm"
                      />
                    </button>
                    <div className="space-y-1">
                      <h3 className="text-sm font-black">Hộp Quà Tiếng Anh Giáng Sinh Hôm Nay</h3>
                      <p className="text-xs text-slate-600">
                        Bấm vào hộp quà để nghe nhạc Jingle Bells & nhận thẻ từ vựng đặc biệt!
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleOpenGift}
                      disabled={isOpening}
                      className="px-4 py-2 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white border-2 border-[#0F172A] shadow-[3px_3px_0px_#0F172A] text-xs font-black cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Sparkles className="w-4 h-4 text-[#FDE047]" />
                      <span>{isOpening ? 'Đang mở quà...' : 'Mở Hộp Quà Ngay'}</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex-1 p-3.5 rounded-2xl bg-white border-2 border-[#0F172A] shadow-[4px_4px_0px_#0F172A] space-y-2.5 flex flex-col justify-between">
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <img
                            src="/images/christmas/stickers/cocoa.png"
                            alt="Cocoa"
                            className="w-10 h-10 object-contain shrink-0"
                          />
                          <div>
                            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-[#DCFCE7] text-emerald-800">
                              Quà Từ Vựng Hôm Nay
                            </span>
                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                              <h3 className="text-lg font-black text-[#E11D48]">{openedGift.word}</h3>
                              <span className="text-xs font-mono text-slate-500">{openedGift.phonetic}</span>
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => speakEnglishWord(openedGift.word)}
                          className="p-2 rounded-xl bg-[#FEF9C3] hover:bg-[#FDE047] border-2 border-[#0F172A] shadow-[2px_2px_0px_#0F172A] cursor-pointer"
                          title="Nghe phát âm"
                        >
                          <Volume2 className="w-4 h-4 text-[#0F172A]" />
                        </button>
                      </div>

                      <p className="text-xs font-bold text-emerald-800">{openedGift.meaning}</p>

                      <div className="p-2.5 rounded-xl bg-[#FBF7EE] border border-[#0F172A]/15 text-xs space-y-1">
                        <p className="italic font-semibold">&ldquo;{openedGift.example}&rdquo;</p>
                        <p className="text-[11px] text-slate-600">{openedGift.exampleTranslation}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={isSavedVocab}
                        onClick={handleSaveGiftVocab}
                        className={`px-3.5 py-2 rounded-xl border-2 border-[#0F172A] shadow-[2px_2px_0px_#0F172A] text-xs font-black inline-flex items-center gap-1.5 cursor-pointer ${
                          isSavedVocab
                            ? 'bg-[#DCFCE7] text-emerald-800'
                            : 'bg-[#E11D48] hover:bg-[#BE123C] text-white'
                        }`}
                      >
                        {isSavedVocab ? <CheckCircle2 className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                        <span>{isSavedVocab ? 'Đã lưu vào kho Từ Vựng' : 'Lưu vào kho Flashcard'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const playing = soundEngine.toggleFelizNavidadChill();
                          if (playing) {
                            confetti({ particleCount: 45, spread: 65, origin: { y: 0.65 } });
                          }
                        }}
                        className="px-3 py-2 rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] border border-[#D97706]/40 text-[#78350F] text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>Bật/Tắt Feliz Navidad Chill ♪</span>
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Quick Fun Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onTriggerSantaFly();
                }}
                className="py-2 px-3 rounded-xl bg-[#14532D] hover:bg-[#0F3F22] text-[#FFFDF7] border border-[#14532D] shadow-sm text-xs font-black cursor-pointer flex items-center justify-center gap-2 transition-colors"
              >
                <img src="/images/christmas/stickers/sled-puppy.png" alt="" className="w-7 h-5 object-contain" />
                <span>Gọi Cún Xe Tuyết & Santa bay!</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onScheduleChristmasStudy();
                }}
                className="py-2 px-3 rounded-xl bg-white hover:bg-[#FEF2F2] text-[#991B1B] border border-[#991B1B]/30 shadow-sm text-xs font-black cursor-pointer flex items-center justify-center gap-1.5 transition-colors"
              >
                <Calendar className="w-3.5 h-3.5 text-[#991B1B]" />
                <span>Đặt lịch ôn quà Noel</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
