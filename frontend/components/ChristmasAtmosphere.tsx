'use client';

import React, { useMemo } from 'react';
import { Snowflake } from 'lucide-react';
import { soundEngine } from '../lib/audio';
import { ChristmasMusicPlayer } from './ChristmasMusicPlayer';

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
  const [open, setOpen] = React.useState(false);
  const wrapRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const daysLeft = useMemo(() => {
    const now = new Date();
    const year = now.getMonth() === 11 && now.getDate() > 25 ? now.getFullYear() + 1 : now.getFullYear();
    const xmas = new Date(year, 11, 25);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((xmas.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
  }, []);

  const label =
    daysLeft === 0
      ? 'Noel!'
      : daysLeft === 1
      ? 'Noel (1d)'
      : `Noel · ${daysLeft}d`;

  return (
    <div ref={wrapRef} className="relative hidden md:inline-flex items-center">
      <button
        type="button"
        onClick={() => {
          soundEngine.playSoftClick();
          setOpen((v) => !v);
        }}
        title="Góc Giáng Sinh (Cây thông, Nhạc Noel & Hiệu ứng tuyết)"
        className={`relative inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
          isDark
            ? 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-200'
            : 'bg-white hover:bg-rose-50/70 border-slate-200 text-slate-700'
        }`}
      >
        <Snowflake className={`w-3.5 h-3.5 ${enabled ? 'text-rose-500' : 'text-slate-400'}`} />
        <span>{label}</span>
        {hasUnclaimedGift && (
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
        )}
      </button>

      {open && (
        <div
          className={`absolute right-0 top-full mt-2 w-64 rounded-2xl border p-2.5 shadow-xl z-50 space-y-2 animate-in fade-in zoom-in-95 duration-150 ${
            isDark
              ? 'bg-[#12151E] border-white/15 text-slate-100'
              : 'bg-white border-slate-200 text-slate-800'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              soundEngine.playSoftClick();
              setOpen(false);
              onOpenWorkshop();
            }}
            className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-rose-50/70 hover:bg-rose-100/70 text-rose-900'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <img
                src="/images/christmas/stickers/gift-box.png"
                alt=""
                className="w-4 h-4 object-contain"
              />
              <span>Cây Thông & Thiệp Noel</span>
            </span>
            {hasUnclaimedGift && (
              <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold">
                Quà
              </span>
            )}
          </button>

          <div className={`px-2 py-1.5 rounded-xl border ${isDark ? 'border-white/10 bg-white/[0.03]' : 'border-slate-100 bg-slate-50/70'}`}>
            <p className={`text-[10px] font-bold uppercase tracking-wider mb-1.5 px-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Nhạc Giáng Sinh
            </p>
            <ChristmasMusicPlayer isDark={isDark} />
          </div>

          <button
            type="button"
            onClick={() => {
              onToggleEffects();
            }}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
              isDark ? 'hover:bg-white/5 text-slate-300' : 'hover:bg-slate-100 text-slate-700'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Snowflake className="w-3.5 h-3.5 text-sky-500" />
              <span>Tuyết rơi & trang trí Noel</span>
            </span>
            <span
              className={`w-8 h-4.5 rounded-full p-0.5 transition-colors flex items-center ${
                enabled ? 'bg-emerald-500 justify-end' : 'bg-slate-300 justify-start'
              }`}
            >
              <span className="w-3.5 h-3.5 rounded-full bg-white shadow-xs" />
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
