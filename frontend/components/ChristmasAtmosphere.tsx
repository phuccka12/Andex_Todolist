'use client';

import React, { useMemo } from 'react';
import { Snowflake } from 'lucide-react';
import { soundEngine } from '../lib/audio';

interface FlakeSpec {
  id: number;
  leftPct: number;
  sizePx: number;
  durationSec: number;
  delaySec: number;
  driftPx: number;
  opacity: number;
  glyph: string;
}

const FLAKES: FlakeSpec[] = Array.from({ length: 24 }, (_, i) => ({
  id: i,
  leftPct: (i * 4.15 + 1.4) % 97,
  sizePx: i % 4 === 0 ? 24 : i % 3 === 0 ? 18 : 13,
  durationSec: 12 + ((i * 3) % 9),
  delaySec: -((i * 1.7) % 15),
  driftPx: (i % 2 === 0 ? 1 : -1) * (18 + ((i * 7) % 28)),
  opacity: i % 4 === 0 ? 0.9 : i % 2 === 0 ? 0.7 : 0.5,
  glyph: '',
}));

export const ChristmasSnowfall: React.FC<{ enabled: boolean; isDark?: boolean }> = ({
  enabled,
  isDark = false,
}) => {
  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-40 overflow-hidden select-none"
    >
      {FLAKES.map((f) => (
        <img
          key={f.id}
          src="/images/christmas/stickers/snowflake.png"
          alt=""
          className="christmas-flake absolute top-0 object-contain"
          style={
            {
              left: `${f.leftPct}%`,
              width: `${f.sizePx}px`,
              height: `${f.sizePx}px`,
              filter: isDark ? 'brightness(1.25)' : undefined,
              '--flake-duration': `${f.durationSec}s`,
              '--flake-delay': `${f.delaySec}s`,
              '--flake-drift': `${f.driftPx}px`,
              '--flake-opacity': f.opacity,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};

export const ChristmasFairyLights: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  if (!enabled) return null;

  return (
    <>
      {/* Top-Edge Static Pine Garland + Center Watercolor Pinecones Bow */}
      <div
        aria-hidden="true"
        className="fixed top-0 inset-x-0 z-30 pointer-events-none select-none"
      >
        <div className="relative flex items-start justify-center w-full -mt-1 overflow-hidden">
          {Array.from({ length: 5 }).map((_, idx) => (
            <img
              key={idx}
              src="/images/christmas/stickers/pine-garland.png"
              alt=""
              className="h-7 sm:h-8 w-auto shrink-0 -mx-2"
            />
          ))}
        </div>
        <div className="absolute top-1 left-1/2 -translate-x-1/2">
          <img
            src="/images/christmas/stickers/pinecones-bow.png"
            alt=""
            className="christmas-sway h-14 sm:h-16 w-auto object-contain"
          />
        </div>
      </div>
    </>
  );
};

export const SantaHatBadge: React.FC<{ className?: string }> = ({ className = '' }) => (
  <img
    src="/images/christmas/stickers/santa-face.png"
    alt=""
    aria-hidden="true"
    className={`w-7 h-7 object-contain pointer-events-none select-none drop-shadow-sm ${className}`}
  />
);

const SLED_PUPPY_PACK = [
  { id: 'pup-1', src: '/images/christmas/stickers/sled-puppy.png', sizeClass: 'h-11', offsetClass: '-mt-2 opacity-95', delay: '0.72s' },
  { id: 'pup-2', src: '/images/christmas/stickers/antler-dachshund.png', sizeClass: 'h-14', offsetClass: 'mt-1.5', delay: '0.54s' },
  { id: 'pup-3', src: '/images/christmas/stickers/sled-puppy.png', sizeClass: 'h-14', offsetClass: '-mt-1.5', delay: '0.36s' },
  { id: 'pup-4', src: '/images/christmas/stickers/antler-dachshund.png', sizeClass: 'h-14', offsetClass: 'mt-2', delay: '0.18s' },
  { id: 'pup-lead', src: '/images/christmas/stickers/sled-puppy.png', sizeClass: 'h-16', offsetClass: '-mt-1', delay: '0s', isLead: true },
];

export const SantaSleighFlyover: React.FC<{
  activeFlyId: number;
  onCatchSanta: () => void;
}> = ({ activeFlyId, onCatchSanta }) => {
  if (activeFlyId <= 0) return null;

  return (
    <div key={activeFlyId} className="fixed top-12 left-0 z-50 pointer-events-none select-none">
      <div className="christmas-sleigh-fly">
        <button
          type="button"
          onClick={() => {
            soundEngine.playSleighSparkle();
            onCatchSanta();
          }}
          className="christmas-parade-wave pointer-events-auto cursor-pointer group flex items-center gap-0"
          title="Bấm vào đoàn Cún Xe Trượt Tuyết để nhận quà Noel!"
        >
          {/* Trailing VIP Luxury Crimson & Gold Banner towed behind the puppy pack */}
          <div className="relative overflow-hidden flex items-center gap-2 px-4 py-2 rounded-2xl bg-gradient-to-r from-[#7F1D1D] via-[#B91C1C] to-[#991B1B] border-2 border-[#FDE047] shadow-lg mr-1">
            <span
              aria-hidden="true"
              className="christmas-ribbon-shimmer absolute inset-y-0 w-12 bg-gradient-to-r from-transparent via-[#FEF08A]/40 to-transparent pointer-events-none"
            />
            <img
              src="/images/christmas/stickers/dog-golden-santa.png"
              alt=""
              className="w-8 h-9 object-contain shrink-0"
            />
            <div className="text-left leading-tight pr-1">
              <span className="block text-[9px] font-black uppercase tracking-widest text-[#FDE047]">
                ✦ VIP NOEL EXPRESS ✦
              </span>
              <span className="block text-xs font-black text-[#FFFDF7] whitespace-nowrap">
                Đoàn Cún giao quà • Bấm mở ngay!
              </span>
            </div>
            <img
              src="/images/christmas/stickers/red-gift-blue-bow.png"
              alt=""
              className="w-7 h-7 object-contain shrink-0"
            />
          </div>

          {/* Golden tow rope connecting banner to the sled-puppy pack */}
          <div className="w-8 h-0.5 bg-gradient-to-r from-[#FDE047] via-[#FACC15] to-[#FEF08A] -mr-2" />

          {/* Pack of 5 Animated Sled Puppies gliding smoothly on GPU layers */}
          <div className="relative flex items-center -space-x-2 pl-1">
            {SLED_PUPPY_PACK.map((pup, idx) => (
              <div
                key={pup.id}
                className={`relative christmas-pup-glide ${pup.offsetClass}`}
                style={{ animationDelay: pup.delay }}
              >
                <span
                  aria-hidden="true"
                  className="christmas-sparkle-trail absolute -left-2 bottom-1 text-[11px] text-[#FACC15] pointer-events-none"
                  style={{ animationDelay: `${idx * 0.24}s` }}
                >
                  {idx % 2 === 0 ? '✦' : '❄'}
                </span>
                <img
                  src={pup.src}
                  alt="Cún Noel"
                  className={`${pup.sizeClass} w-auto object-contain`}
                />
              </div>
            ))}
            <span aria-hidden="true" className="pl-1 -mt-5 text-base text-[#FACC15]">
              ✨
            </span>
          </div>
        </button>
      </div>
    </div>
  );
};

export const ChristmasCountdownPill: React.FC<{
  enabled: boolean;
  isDark?: boolean;
  hasUnclaimedGift?: boolean;
  onOpenWorkshop: () => void;
  onToggleEffects: () => void;
}> = ({ enabled, isDark = false, hasUnclaimedGift = false, onOpenWorkshop, onToggleEffects }) => {
  const daysLeft = useMemo(() => {
    const now = new Date();
    const year = now.getMonth() === 11 && now.getDate() > 25 ? now.getFullYear() + 1 : now.getFullYear();
    const xmas = new Date(year, 11, 25);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((xmas.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
  }, []);

  const label =
    daysLeft === 0
      ? 'Giáng Sinh An Lành!'
      : daysLeft === 1
      ? 'Noel • Ngày mai'
      : `Noel • ${daysLeft} ngày`;

  return (
    <div className="hidden md:inline-flex items-center gap-1">
      <button
        type="button"
        onClick={() => {
          soundEngine.playSoftClick();
          onOpenWorkshop();
        }}
        title="Trang trí Cây Thông Noel & Mở Quà Giáng Sinh"
        className={`relative inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border-2 text-[11px] font-black transition-all cursor-pointer active:scale-95 ${
          isDark
            ? 'bg-gradient-to-r from-[#14532D] to-[#991B1B] border-amber-300/60 text-amber-100 hover:brightness-110'
            : 'bg-gradient-to-r from-[#B91C1C] to-[#991B1B] hover:brightness-110 border-[#0F172A] shadow-[2px_2px_0px_#0F172A] text-[#FEF9C3]'
        }`}
      >
        <img
          src="/images/christmas/stickers/gift-box.png"
          alt="Gift"
          className="w-4 h-4 object-contain christmas-gift-wiggle"
        />
        <span>{label}</span>
        {hasUnclaimedGift && (
          <span className="w-2 h-2 rounded-full bg-[#E11D48] animate-ping" />
        )}
      </button>

      <button
        type="button"
        onClick={onToggleEffects}
        title={enabled ? 'Đang bật tuyết rơi & sticker Noel (bấm để tắt)' : 'Bấm để bật không khí Giáng Sinh'}
        className={`p-1.5 rounded-xl border transition-all cursor-pointer ${
          enabled
            ? isDark
              ? 'bg-sky-500/15 border-sky-400/30 text-sky-300'
              : 'bg-white border-[#0F172A]/25 text-[#0284C7] hover:bg-[#E0F2FE]'
            : isDark
            ? 'bg-white/5 border-white/10 text-slate-500'
            : 'bg-white border-[#0F172A]/15 text-slate-400'
        }`}
      >
        <Snowflake className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
