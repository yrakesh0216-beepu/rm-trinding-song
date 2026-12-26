import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  ExternalLink,
  Maximize2,
  Minimize2,
  Play,
  SkipBack,
  SkipForward,
  X,
} from 'lucide-react';
import type { Song } from '../types/song';

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  setVolume: (volume: number) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  destroy: () => void;
}

interface YTGlobal {
  Player: new (
    el: HTMLElement | string,
    opts: {
      events?: {
        onReady?: (e: { target: YTPlayerInstance }) => void;
        onStateChange?: (e: { data: number; target: YTPlayerInstance }) => void;
        onError?: (e: { data: number }) => void;
      };
    },
  ) => YTPlayerInstance;
  PlayerState: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTGlobal;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTGlobal> | null = null;

function loadYouTubeIframeApi(): Promise<YTGlobal> {
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<YTGlobal>((resolve) => {
    const existing = document.getElementById('yt-iframe-api-script');
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevCallback?.();
      if (window.YT) resolve(window.YT);
    };
    if (!existing) {
      const script = document.createElement('script');
      script.id = 'yt-iframe-api-script';
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      document.head.appendChild(script);
    }
  });
  return ytApiPromise;
}

export interface InAppYouTubePlayerHandle {
  play: () => void;
  pause: () => void;
  seekTo: (sec: number) => void;
  setVolume: (vol0to1: number) => void;
}

interface YouTubePlayerModalProps {
  song: Song | null;
  videoId: string | null;
  playNonce: number;
  volume: number;
  inlineMode?: boolean;
  featuredSong?: Song | null;
  heroImageUrl?: string;
  onPlayFeatured?: () => void;
  onPlayStateChange: (playing: boolean) => void;
  onTimeUpdate: (currentTime: number, duration: number) => void;
  onEnded: () => void;
  onSkipPrev: () => void;
  onSkipNext: () => void;
  onClose: () => void;
}

export const YouTubePlayerModal = forwardRef<
  InAppYouTubePlayerHandle,
  YouTubePlayerModalProps
>(function YouTubePlayerModal(
  {
    song,
    videoId,
    playNonce,
    volume,
    inlineMode = false,
    featuredSong = null,
    heroImageUrl = '',
    onPlayFeatured,
    onPlayStateChange,
    onTimeUpdate,
    onEnded,
    onSkipPrev,
    onSkipNext,
    onClose,
  },
  ref,
) {
  const [expanded, setExpanded] = useState(false);
  const [embedError, setEmbedError] = useState(false);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const readyRef = useRef(false);
  const volumeRef = useRef(volume);
  const songTitleRef = useRef(song?.title || 'Song');
  const songArtistRef = useRef(song?.artist || 'Artist');

  songTitleRef.current = song?.title || 'Song';
  songArtistRef.current = song?.artist || 'Artist';

  const callbacksRef = useRef({
    onPlayStateChange,
    onTimeUpdate,
    onEnded,
  });

  useEffect(() => {
    callbacksRef.current = { onPlayStateChange, onTimeUpdate, onEnded };
  }, [onPlayStateChange, onTimeUpdate, onEnded]);

  useEffect(() => {
    volumeRef.current = volume;
    if (playerRef.current && readyRef.current) {
      try {
        playerRef.current.setVolume(Math.round(volume * 100));
      } catch {
        // ignore
      }
    }
  }, [volume]);

  useImperativeHandle(ref, () => ({
    play: () => {
      try {
        playerRef.current?.playVideo();
      } catch {
        // ignore
      }
    },
    pause: () => {
      try {
        playerRef.current?.pauseVideo();
      } catch {
        // ignore
      }
    },
    seekTo: (sec: number) => {
      try {
        playerRef.current?.seekTo(sec, true);
      } catch {
        // ignore
      }
    },
    setVolume: (vol0to1: number) => {
      try {
        playerRef.current?.setVolume(Math.round(vol0to1 * 100));
      } catch {
        // ignore
      }
    },
  }));

  // Mount iframe imperatively inside hostRef so React 19 never conflicts with YT.Player.destroy()
  useEffect(() => {
    setEmbedError(false);
    readyRef.current = false;

    const host = hostRef.current;
    if (!videoId || !host) return;

    let cancelled = false;
    host.innerHTML = '';

    const originParam = encodeURIComponent(window.location.origin);
    const iframe = document.createElement('iframe');
    iframe.id = `rm-yt-${videoId}-${playNonce}`;
    iframe.src = `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&playsinline=1&modestbranding=1&enablejsapi=1&origin=${originParam}`;
    iframe.title = `${songTitleRef.current} — ${songArtistRef.current}`;
    iframe.allow =
      'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.allowFullscreen = true;
    iframe.className = 'w-full h-full border-0';
    host.appendChild(iframe);

    const attach = async () => {
      try {
        const YT = await loadYouTubeIframeApi();
        if (cancelled || !iframe.isConnected) return;

        playerRef.current = new YT.Player(iframe, {
          events: {
            onReady: (e) => {
              if (cancelled) return;
              readyRef.current = true;
              try {
                e.target.setVolume(Math.round(volumeRef.current * 100));
                e.target.playVideo();
              } catch {
                // ignore
              }
            },
            onStateChange: (e) => {
              if (cancelled) return;
              if (e.data === YT.PlayerState.PLAYING) {
                setEmbedError(false);
                callbacksRef.current.onPlayStateChange(true);
                const d = e.target.getDuration?.() || 0;
                const t = e.target.getCurrentTime?.() || 0;
                if (d > 0) callbacksRef.current.onTimeUpdate(t, d);
              } else if (e.data === YT.PlayerState.PAUSED) {
                callbacksRef.current.onPlayStateChange(false);
              } else if (e.data === YT.PlayerState.ENDED) {
                callbacksRef.current.onPlayStateChange(false);
                callbacksRef.current.onEnded();
              }
            },
            onError: () => {
              if (cancelled) return;
              setEmbedError(true);
              callbacksRef.current.onPlayStateChange(false);
            },
          },
        });
      } catch {
        // Direct iframe continues playing even if YT API script is unavailable
      }
    };

    void attach();

    return () => {
      cancelled = true;
      readyRef.current = false;
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore
        }
        playerRef.current = null;
      }
      if (hostRef.current) {
        hostRef.current.innerHTML = '';
      }
    };
  }, [videoId, playNonce]);

  // Poll playback progress at low frequency and emit only when whole seconds change
  useEffect(() => {
    if (!videoId) return;
    let lastSec = -1;
    let lastDur = -1;
    const id = window.setInterval(() => {
      if (!playerRef.current || !readyRef.current) return;
      try {
        const t = playerRef.current.getCurrentTime?.() || 0;
        const d = playerRef.current.getDuration?.() || 0;
        const sec = Math.floor(t);
        const dur = Math.floor(d);
        if (d > 0 && (sec !== lastSec || dur !== lastDur)) {
          lastSec = sec;
          lastDur = dur;
          callbacksRef.current.onTimeUpdate(t, d);
        }
      } catch {
        // ignore
      }
    }, 800);
    return () => window.clearInterval(id);
  }, [videoId, playNonce]);

  if (!song || !videoId) {
    if (!inlineMode) return null;
    const previewSong = featuredSong;
    const posterSrc = previewSong?.coverUrl || heroImageUrl;
    return (
      <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#121216] mb-5 shadow-xl shadow-black/30">
        <div
          className="relative aspect-[16/9] sm:aspect-[21/9] max-h-[340px] w-full bg-[#09090B] cursor-pointer group"
          onClick={() => onPlayFeatured?.()}
          role="button"
          tabIndex={0}
          aria-label={previewSong ? `Play ${previewSong.title}` : 'Play featured trending video'}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onPlayFeatured?.();
            }
          }}
        >
          {posterSrc && (
            <img
              src={posterSrc}
              alt={previewSong ? previewSong.title : 'RM Video Screen'}
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-55 group-hover:opacity-70 group-hover:scale-[1.02] transition-all duration-300"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0E0E10]/95 via-[#0E0E10]/35 to-[#0E0E10]/30" />

          <div className="relative z-10 h-full flex flex-col items-center justify-center p-5 text-center gap-3">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#FF4D2D] group-hover:bg-[#ff5e40] group-hover:scale-105 transition-all flex items-center justify-center shadow-2xl shadow-[#FF4D2D]/40">
              <Play className="w-6 h-6 sm:w-7 sm:h-7 text-white ml-0.5" fill="currentColor" />
            </div>
            {previewSong && (
              <div className="max-w-lg">
                <p className="font-display text-lg sm:text-2xl font-bold text-white leading-tight line-clamp-1">
                  {previewSong.title}
                </p>
                <p className="text-xs sm:text-sm text-[#D4D4D8] mt-1 line-clamp-1">
                  {previewSong.artist}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;

  return (
    <div
      className={
        expanded
          ? 'fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4'
          : inlineMode
          ? 'w-full mb-5'
          : 'fixed right-3 sm:right-5 bottom-[144px] md:bottom-[94px] z-30 w-[264px] sm:w-[328px] shadow-2xl shadow-black/70'
      }
      onClick={expanded ? () => setExpanded(false) : undefined}
    >
      <div
        className={`w-full ${
          expanded ? 'max-w-4xl' : ''
        } bg-[#16161A] border border-white/15 rounded-2xl overflow-hidden shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header strip with instant Prev/Next/Expand/Close */}
        <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2 sm:py-2.5 border-b border-white/[0.08] bg-[#121216]">
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-semibold text-white truncate">
              {song.title}
            </p>
            <p className="text-[11px] sm:text-xs text-[#A1A1AA] truncate">
              {song.artist}
            </p>
          </div>
          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
            <button
              type="button"
              onClick={onSkipPrev}
              aria-label="Previous song"
              title="Previous"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-[#A1A1AA] hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <SkipBack className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="currentColor" />
            </button>
            <button
              type="button"
              onClick={onSkipNext}
              aria-label="Next song"
              title="Next"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-[#A1A1AA] hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="currentColor" />
            </button>
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              aria-label={expanded ? 'Minimize player' : 'Expand video'}
              title={expanded ? 'Normal view' : 'Full view'}
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-[#A1A1AA] hover:text-white hover:bg-white/10 cursor-pointer"
            >
              {expanded ? (
                <Minimize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              )}
            </button>
            <a
              href={watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open on YouTube"
              title="Open on YouTube"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-[#A1A1AA] hover:text-[#FF4D2D] hover:bg-white/10"
            >
              <ExternalLink className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close in-app player"
              title="Close"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-[#A1A1AA] hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>

        {/* Unmanaged host div ensures clean iframe mount/unmount under React 19 */}
        <div
          className={`relative bg-black ${
            inlineMode && !expanded ? 'aspect-[16/9] max-h-[420px] w-full' : 'aspect-video'
          }`}
        >
          <div ref={hostRef} className="w-full h-full" />

          {embedError && (
            <div className="absolute inset-0 bg-[#121216]/95 flex flex-col items-center justify-center p-4 text-center gap-3">
              <p className="text-xs text-[#D4D4D8] max-w-[260px]">
                This video could not play in-app. Tap Next for another hit or open it directly.
              </p>
              <div className="flex items-center gap-2">
                <a
                  href={watchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FF4D2D] text-white text-xs font-semibold"
                >
                  <span>Open YouTube</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <button
                  type="button"
                  onClick={onSkipNext}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-semibold cursor-pointer"
                >
                  <SkipForward className="w-3 h-3" />
                  <span>Next</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
