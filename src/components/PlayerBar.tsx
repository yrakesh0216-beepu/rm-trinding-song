import type { ChangeEvent } from 'react';
import {
  Download,
  Instagram,
  Pause,
  Play,
  Repeat,
  Share2,
  SkipBack,
  SkipForward,
  Upload,
  Volume2,
  VolumeX,
  Youtube,
} from 'lucide-react';
import { extractYouTubeId, formatDuration, type Song } from '../types/song';
import { CoverArt } from './CoverArt';
import { WaveformVisualizer } from './WaveformVisualizer';

interface PlayerBarProps {
  song: Song | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isLooping: boolean;
  downloadingId: string | null;
  getLevels: () => number[];
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (sec: number) => void;
  onVolumeChange: (vol: number) => void;
  onToggleLoop: () => void;
  onOpenInstagram: (song: Song) => void;
  onShare: (song: Song) => void;
  onDownload: (song: Song) => void;
  onAttachAudio: (song: Song, file: File) => void;
}

export function PlayerBar({
  song,
  isPlaying,
  currentTime,
  duration,
  volume,
  isLooping,
  downloadingId,
  getLevels,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleLoop,
  onOpenInstagram,
  onShare,
  onDownload,
  onAttachAudio,
}: PlayerBarProps) {
  if (!song) return null;
  const safeDuration = Math.max(duration || song.durationSec || 1, 1);
  const progressPct = Math.min(100, Math.max(0, (currentTime / safeDuration) * 100));
  const ytId = song.audioSourceType === 'url' ? extractYouTubeId(song.audioUrl) : null;
  const youtubeSearchUrl = ytId
    ? `https://www.youtube.com/watch?v=${ytId}`
    : `https://www.youtube.com/results?search_query=${encodeURIComponent(
        `${song.title} ${song.artist} official song`,
      )}`;
  const sourceLabel =
    song.audioSourceType === 'local'
      ? 'Your MP3'
      : ytId
      ? 'Playing in RM'
      : song.ownerId === 'live-india-chart'
      ? 'Live Chart'
      : song.ownerId === 'live-global-chart'
      ? 'Global Chart'
      : song.audioSourceType === 'url'
      ? 'Audio URL'
      : 'Studio beat';

  const handleAttachChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('audio/')) {
      onAttachAudio(song, file);
    }
    e.target.value = '';
  };

  return (
    <div className="fixed left-0 right-0 bottom-16 md:bottom-0 z-30 bg-[#121216]/[0.98] border-t border-white/[0.08]">
      {/* Top interactive scrub bar on mobile */}
      <div className="md:hidden h-1 bg-white/10 w-full relative">
        <div
          className="h-full bg-[#FF4D2D]"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[72px] md:h-[82px] flex items-center justify-between gap-4">
        {/* Track Info */}
        <div className="flex items-center gap-3 min-w-0 flex-1 md:flex-none md:w-[270px]">
          <CoverArt
            src={song.coverUrl}
            alt={`${song.title} cover`}
            theme={song.coverTheme}
            spinning={isPlaying}
            eager
            className="w-11 h-11 md:w-12 md:h-12 rounded-lg shrink-0"
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#F4F4F5] truncate">{song.title}</p>
            <p className="text-xs text-[#A1A1AA] truncate">
              {song.artist} · {sourceLabel}
            </p>
          </div>
          <WaveformVisualizer
            isPlaying={isPlaying}
            getLevels={getLevels}
            className="hidden xl:block h-6 w-16 ml-auto shrink-0"
          />
        </div>

        {/* Center Playback Controls & Seek Bar */}
        <div className="flex flex-col items-center gap-1.5 flex-none md:flex-1 md:max-w-xl">
          <div className="flex items-center gap-1 sm:gap-3">
            <button
              type="button"
              onClick={onToggleLoop}
              aria-label={isLooping ? 'Disable repeat' : 'Enable repeat'}
              className={`hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full transition-colors cursor-pointer ${
                isLooping ? 'text-[#FF4D2D]' : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
              }`}
            >
              <Repeat className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onPrev}
              aria-label="Previous song"
              className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-full text-[#D4D4D8] hover:text-white transition-colors cursor-pointer"
            >
              <SkipBack className="w-4 h-4" fill="currentColor" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#F4F4F5] text-[#0E0E10] hover:bg-white active:scale-95 transition-all cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="w-5 h-5" fill="currentColor" />
              ) : (
                <Play className="w-5 h-5 ml-0.5" fill="currentColor" />
              )}
            </button>
            <button
              type="button"
              onClick={onNext}
              aria-label="Next song"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full text-[#D4D4D8] hover:text-white transition-colors cursor-pointer"
            >
              <SkipForward className="w-4 h-4" fill="currentColor" />
            </button>
          </div>

          <div className="hidden md:flex items-center gap-3 w-full">
            <span className="font-mono text-[11px] text-[#A1A1AA] tabular-nums w-9 text-right">
              {formatDuration(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={safeDuration}
              step={0.1}
              value={Math.min(currentTime, safeDuration)}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="Seek audio position"
              className="studio-range w-full"
            />
            <span className="font-mono text-[11px] text-[#A1A1AA] tabular-nums w-9">
              {formatDuration(safeDuration)}
            </span>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center justify-end gap-1 md:w-[300px]">
          <a
            href={youtubeSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Open on YouTube"
            aria-label={`Open ${song.title} on YouTube`}
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#D4D4D8] hover:text-[#FF4D2D] hover:bg-white/[0.06] transition-colors"
          >
            <Youtube className="w-[19px] h-[19px]" />
          </a>

          <label
            title="Attach your MP3 file to this song"
            aria-label={`Attach MP3 to ${song.title}`}
            className="hidden md:inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#D4D4D8] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <Upload className="w-[17px] h-[17px]" />
            <input
              type="file"
              accept="audio/*"
              onChange={handleAttachChange}
              className="sr-only"
            />
          </label>

          <button
            type="button"
            onClick={() => onOpenInstagram(song)}
            title="Use on Instagram"
            aria-label="Create Instagram post with this song"
            className="hidden md:inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#D4D4D8] hover:text-[#FF4D2D] hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <Instagram className="w-[18px] h-[18px]" />
          </button>
          <button
            type="button"
            onClick={() => onShare(song)}
            title="Share with friends"
            aria-label="Share song with friends"
            className="hidden md:inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#D4D4D8] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <Share2 className="w-[18px] h-[18px]" />
          </button>
          <button
            type="button"
            onClick={() => onDownload(song)}
            disabled={downloadingId === song.id}
            title="Download audio"
            aria-label="Download song audio"
            className="hidden md:inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#D4D4D8] hover:text-white hover:bg-white/[0.06] disabled:opacity-40 transition-colors cursor-pointer"
          >
            <Download className="w-[18px] h-[18px]" />
          </button>

          <div className="hidden lg:flex items-center gap-2 ml-2 pl-3 border-l border-white/10">
            <button
              type="button"
              onClick={() => onVolumeChange(volume > 0 ? 0 : 0.78)}
              aria-label={volume > 0 ? 'Mute' : 'Unmute'}
              className="text-[#A1A1AA] hover:text-[#F4F4F5] cursor-pointer"
            >
              {volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={volume}
              onChange={(e) => onVolumeChange(Number(e.target.value))}
              aria-label="Volume"
              className="studio-range w-20"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
