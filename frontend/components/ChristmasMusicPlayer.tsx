'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Music,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Plus,
  X,
  Link2,
} from 'lucide-react';
import { soundEngine } from '../lib/audio';

export interface ChristmasTrack {
  id: string;
  videoId: string;
  title: string;
  artist: string;
  isCustom?: boolean;
}

const DEFAULT_TRACKS: ChristmasTrack[] = [
  {
    id: 'yt-feliz',
    videoId: 'N8NcQzMQN_U',
    title: 'Feliz Navidad',
    artist: 'José Feliciano (Official)',
  },
  {
    id: 'yt-lofi-jazz',
    videoId: '5UL72uimWcY',
    title: 'Christmas Lofi Jazz & Fireplace',
    artist: '1 Hour Chill Study Mix',
  },
  {
    id: 'yt-last-xmas',
    videoId: 'E8gmARGvPlI',
    title: 'Last Christmas',
    artist: 'Wham!',
  },
  {
    id: 'yt-all-i-want',
    videoId: 'yXQViqx6GMY',
    title: 'All I Want For Christmas Is You',
    artist: 'Mariah Carey',
  },
];

const CUSTOM_TRACKS_KEY = 'gencoore_xmas_yt_tracks_v1';

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<any> | null = null;

function loadYouTubeIframeAPI(): Promise<any> {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (!ytApiPromise) {
    ytApiPromise = new Promise((resolve, reject) => {
      const prevCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevCallback?.();
        if (window.YT?.Player) resolve(window.YT);
      };
      if (!document.getElementById('yt-iframe-api-script')) {
        const tag = document.createElement('script');
        tag.id = 'yt-iframe-api-script';
        tag.src = 'https://www.youtube.com/iframe_api';
        tag.async = true;
        tag.onerror = () => {
          ytApiPromise = null;
          reject(new Error('Không tải được YouTube Player API'));
        };
        document.head.appendChild(tag);
      }
      setTimeout(() => {
        if (window.YT?.Player) resolve(window.YT);
      }, 4000);
    });
  }
  return ytApiPromise;
}

function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const u = new URL(trimmed);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '').slice(0, 11);
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    const v = u.searchParams.get('v');
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
    const match = u.pathname.match(/\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{11})/);
    if (match?.[1]) return match[1];
  } catch {}
  return null;
}

interface ChristmasMusicPlayerProps {
  isDark?: boolean;
}

export const ChristmasMusicPlayer: React.FC<ChristmasMusicPlayerProps> = ({ isDark = false }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [tracks, setTracks] = useState<ChristmasTrack[]>(DEFAULT_TRACKS);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [volume, setVolume] = useState(55);
  const [urlInput, setUrlInput] = useState('');
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const playerHostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<any>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const currentIndexRef = useRef(0);
  const tracksRef = useRef<ChristmasTrack[]>(DEFAULT_TRACKS);

  currentIndexRef.current = currentIndex;
  tracksRef.current = tracks;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_TRACKS_KEY);
      if (raw) {
        const custom = JSON.parse(raw);
        if (Array.isArray(custom) && custom.length > 0) {
          setTracks([...DEFAULT_TRACKS, ...custom]);
        }
      }
    } catch {}
  }, []);

  // Close popover when clicking outside (music keeps playing cleanly)
  useEffect(() => {
    if (!isOpen) return;
    const onDown = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [isOpen]);

  useEffect(() => {
    return () => {
      try {
        playerRef.current?.destroy?.();
      } catch {}
      playerRef.current = null;
    };
  }, []);

  const ensurePlayerAndPlay = async (videoId: string) => {
    setIsLoading(true);
    setStatusNote(null);
    // Stop built-in synth if it was running
    soundEngine.stopFelizNavidadChill();

    try {
      const YT = await loadYouTubeIframeAPI();
      if (!playerRef.current && playerHostRef.current) {
        await new Promise<void>((resolve) => {
          playerRef.current = new YT.Player(playerHostRef.current, {
            height: '1',
            width: '1',
            videoId,
            playerVars: {
              autoplay: 1,
              controls: 0,
              rel: 0,
              playsinline: 1,
            },
            events: {
              onReady: (ev: any) => {
                ev.target.setVolume(volume);
                ev.target.playVideo();
                resolve();
              },
              onStateChange: (ev: any) => {
                const state = ev.data;
                if (state === 1) {
                  setIsPlaying(true);
                  setIsLoading(false);
                  setStatusNote(null);
                } else if (state === 2) {
                  setIsPlaying(false);
                  setIsLoading(false);
                } else if (state === 0) {
                  // Auto-advance to next track when current track ends
                  const list = tracksRef.current;
                  const nextIdx = (currentIndexRef.current + 1) % list.length;
                  setCurrentIndex(nextIdx);
                  ev.target.loadVideoById(list[nextIdx].videoId);
                }
              },
              onError: () => {
                // If an official track blocks embedding in some regions, gracefully skip to Lofi Jazz
                const list = tracksRef.current;
                const nextIdx = (currentIndexRef.current + 1) % list.length;
                setStatusNote('Bài này giới hạn nhúng, đã tự chuyển sang bài Noel Chill tiếp theo!');
                setCurrentIndex(nextIdx);
                try {
                  playerRef.current?.loadVideoById(list[nextIdx].videoId);
                } catch {}
              },
            },
          });
        });
      } else if (playerRef.current) {
        playerRef.current.loadVideoById(videoId);
        playerRef.current.setVolume(volume);
        playerRef.current.playVideo();
      }
    } catch {
      setIsLoading(false);
      setStatusNote('Không kết nối được YouTube API — đang phát bản Piano Chill dự phòng!');
      soundEngine.startFelizNavidadChill();
    }
  };

  const handleTogglePlay = () => {
    if (!playerRef.current) {
      ensurePlayerAndPlay(tracks[currentIndex].videoId);
      return;
    }
    if (isPlaying) {
      playerRef.current.pauseVideo();
      setIsPlaying(false);
    } else {
      playerRef.current.playVideo();
      setIsPlaying(true);
    }
  };

  const handleSelectTrack = (idx: number) => {
    setCurrentIndex(idx);
    ensurePlayerAndPlay(tracks[idx].videoId);
  };

  const handleStepTrack = (delta: number) => {
    const nextIdx = (currentIndex + delta + tracks.length) % tracks.length;
    handleSelectTrack(nextIdx);
  };

  const handleVolumeChange = (nextVol: number) => {
    setVolume(nextVol);
    try {
      playerRef.current?.setVolume?.(nextVol);
    } catch {}
  };

  const handleAddCustomUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const vid = extractYouTubeVideoId(urlInput);
    if (!vid) {
      setStatusNote('Link YouTube chưa hợp lệ (hãy dán link youtube.com/watch?v=... hoặc youtu.be/...)');
      return;
    }

    let title = 'Nhạc YouTube của bạn';
    let artist = 'YouTube';
    try {
      const res = await fetch(
        `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${vid}&format=json`
      );
      if (res.ok) {
        const meta = await res.json();
        if (meta?.title) title = String(meta.title).slice(0, 48);
        if (meta?.author_name) artist = String(meta.author_name).slice(0, 28);
      }
    } catch {}

    const newTrack: ChristmasTrack = {
      id: `yt-custom-${Date.now()}`,
      videoId: vid,
      title,
      artist,
      isCustom: true,
    };

    const nextTracks = [...tracks, newTrack];
    setTracks(nextTracks);
    setUrlInput('');
    try {
      localStorage.setItem(
        CUSTOM_TRACKS_KEY,
        JSON.stringify(nextTracks.filter((t) => t.isCustom).slice(-8))
      );
    } catch {}

    const nextIdx = nextTracks.length - 1;
    setCurrentIndex(nextIdx);
    ensurePlayerAndPlay(vid);
  };

  const handleRemoveCustomTrack = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const nextTracks = tracks.filter((t) => t.id !== id);
    setTracks(nextTracks);
    if (currentIndex >= nextTracks.length) {
      setCurrentIndex(0);
    }
    try {
      localStorage.setItem(
        CUSTOM_TRACKS_KEY,
        JSON.stringify(nextTracks.filter((t) => t.isCustom))
      );
    } catch {}
  };

  const activeTrack = tracks[currentIndex] || DEFAULT_TRACKS[0];

  return (
    <div ref={popoverRef} className="relative inline-flex items-center">
      {/* Persistent tiny hidden YouTube IFrame host (keeps music alive across tab switches) */}
      <div className="fixed -left-[9999px] -top-[9999px] w-px h-px overflow-hidden pointer-events-none">
        <div ref={playerHostRef} />
      </div>

      {/* Header Trigger Pill */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        title="Mở trình phát Nhạc Noel YouTube (Feliz Navidad, Lofi Jazz...)"
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-black transition-all cursor-pointer ${
          isPlaying
            ? 'bg-[#14532D] border-[#0F172A] text-[#FEF08A] shadow-[2px_2px_0px_#0F172A]'
            : isDark
            ? 'bg-white/5 border-white/15 text-amber-200 hover:bg-white/10'
            : 'bg-white border-[#0F172A]/25 text-[#14532D] hover:bg-[#DCFCE7]'
        }`}
      >
        <Music className={`w-3.5 h-3.5 ${isPlaying ? 'animate-pulse' : ''}`} />
        <span className="hidden xl:inline max-w-[110px] truncate">
          {isPlaying ? activeTrack.title : 'Nhạc Noel'}
        </span>
      </button>

      {/* Popover Mini YouTube Music Player */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-2xl border-2 border-[#14532D] shadow-[0_16px_40px_rgba(15,23,42,0.28)] overflow-hidden z-[95] text-[#1E293B]">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#8B1A1A] via-[#991B1B] to-[#14532D] px-3.5 py-2.5 flex items-center justify-between text-[#FFFDF7]">
            <div className="flex items-center gap-2 min-w-0">
              <Music className="w-4 h-4 text-[#FDE047] shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-wider text-[#FDE047]">
                  YouTube Christmas Radio
                </p>
                <p className="text-xs font-black truncate">{activeTrack.title}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-3 space-y-2.5">
            {/* Controls & Volume */}
            <div className="flex items-center justify-between gap-2 bg-[#FAFBF9] p-2 rounded-xl border border-[#14532D]/15">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleStepTrack(-1)}
                  className="p-1.5 rounded-lg hover:bg-white text-slate-700 cursor-pointer"
                  title="Bài trước"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className="w-8 h-8 rounded-xl bg-[#991B1B] hover:bg-[#7F1D1D] text-[#FFFDF7] flex items-center justify-center cursor-pointer shadow-sm"
                  title={isPlaying ? 'Tạm dừng' : 'Phát nhạc'}
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => handleStepTrack(1)}
                  className="p-1.5 rounded-lg hover:bg-white text-slate-700 cursor-pointer"
                  title="Bài tiếp theo"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-1.5 flex-1 max-w-[130px]">
                {volume === 0 ? (
                  <VolumeX className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-[#14532D] shrink-0" />
                )}
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={volume}
                  onChange={(e) => handleVolumeChange(Number(e.target.value))}
                  className="w-full accent-[#14532D] h-1.5 cursor-pointer"
                />
              </div>
            </div>

            {isLoading && (
              <p className="text-[10px] font-bold text-[#14532D] text-center">
                Đang kết nối YouTube Player...
              </p>
            )}
            {statusNote && (
              <p className="text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1">
                {statusNote}
              </p>
            )}

            {/* Track List */}
            <div className="space-y-1 max-h-40 overflow-y-auto pr-0.5">
              {tracks.map((track, idx) => {
                const isActive = idx === currentIndex;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => handleSelectTrack(idx)}
                    className={`w-full px-2.5 py-1.5 rounded-xl text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#DCFCE7] border border-[#14532D]/30 text-[#14532D]'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-black truncate">{track.title}</p>
                      <p className="text-[9.5px] font-semibold text-slate-500 truncate">{track.artist}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {isActive && isPlaying && (
                        <span className="text-[10px] font-black text-[#991B1B]">♪</span>
                      )}
                      {track.isCustom && (
                        <span
                          role="button"
                          onClick={(e) => handleRemoveCustomTrack(track.id, e)}
                          className="p-0.5 text-slate-400 hover:text-rose-600"
                          title="Xóa bài này"
                        >
                          <X className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Add Any YouTube Link */}
            <form onSubmit={handleAddCustomUrl} className="flex items-center gap-1.5 pt-1 border-t border-slate-100">
              <div className="relative flex-1">
                <Link2 className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="Dán link YouTube nhạc Noel..."
                  className="w-full pl-6 pr-2 py-1.5 rounded-xl bg-[#FAFBF9] border border-[#14532D]/20 text-[11px] font-semibold focus:outline-none focus:border-[#991B1B]"
                />
              </div>
              <button
                type="submit"
                className="px-2.5 py-1.5 rounded-xl bg-[#14532D] hover:bg-[#0F3F22] text-white text-[10px] font-black inline-flex items-center gap-0.5 cursor-pointer shrink-0"
              >
                <Plus className="w-3 h-3" />
                <span>Phát</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

