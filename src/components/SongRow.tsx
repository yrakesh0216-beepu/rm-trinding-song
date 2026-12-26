import { memo } from 'react';
import {
  Download,
  Heart,
  Instagram,
  Pause,
  Play,
  Share2,
  Trash2,
  Upload,
  Youtube,
} from 'lucide-react';
import {
  extractYouTubeId,
  formatCompactCount,
  formatDuration,
  type Song,
} from '../types/song';
import { CoverArt } from './CoverArt';

interface SongRowProps {
  song: Song;
  index: number;
  isActive: boolean;
  isPlaying: boolean;
  isFav: boolean;
  isDownloading: boolean;
  showTrendingRank: boolean;
  canDelete: boolean;
  onPlay: (song: Song) => void;
  onToggleFavorite: (song: Song) => void;
  onOpenInstagram: (song: Song) => void;
  onShare: (song: Song) => void;
  onDownload: (song: Song) => void;
  onAttachAudio: (song: Song, file: File) => void;
  onDelete: (song: Song) => void;
}

export const SongRow = memo(function SongRow({
  song,
  index,
  isActive,
  isPlaying,
  isFav,
  isDownloading,
  showTrendingRank,
  canDelete,
  onPlay,
  onToggleFavorite,
  onOpenInstagram,
  onShare,
  onDownload,
  onAttachAudio,
  onDelete,
}: SongRowProps) {
  const ytId = song.audioSourceType === 'url' ? extractYouTubeId(song.audioUrl) : null;
  const ytHref = ytId
    ? `https://www.youtube.com/watch?v=${ytId}`
    : `https://www.youtube.com/results?search_query=${encodeURIComponent(
        `${song.title} ${song.artist} official song`,
      )}`;

  const sourceLabel =
    song.audioSourceType === 'local'
      ? 'Your MP3'
      : ytId
      ? 'Plays in RM'
      : song.ownerId === 'live-india-chart'
      ? `Live · ${song.mood}`
      : song.ownerId === 'live-global-chart'
      ? `Global · ${song.mood}`
      : song.audioSourceType === 'url'
      ? 'Audio URL'
      : 'Studio beat';

  return (
    <div
      className={`song-row-cv group flex items-center gap-3 sm:gap-4 px-3 sm:px-4 py-3 rounded-xl transition-colors border-b border-white/[0.06] last:border-b-0 ${
        isActive ? 'bg-white/[0.06]' : 'hover:bg-white/[0.035]'
      }`}
    >
      {/* Index / Play trigger */}
      <button
        type="button"
        onClick={() => onPlay(song)}
        aria-label={isActive && isPlaying ? `Pause ${song.title}` : `Play ${song.title}`}
        className="relative w-12 h-12 rounded-lg overflow-hidden shrink-0 cursor-pointer"
      >
        <CoverArt
          src={song.coverUrl}
          alt={`${song.title} cover`}
          theme={song.coverTheme}
          className="w-full h-full"
        />
        <span
          className={`absolute inset-0 bg-black/45 flex items-center justify-center transition-opacity ${
            isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
        >
          {isActive && isPlaying ? (
            <Pause className="w-5 h-5 text-white" fill="currentColor" />
          ) : (
            <Play className="w-5 h-5 text-white ml-0.5" fill="currentColor" />
          )}
        </span>
      </button>

      {/* Track info */}
      <div className="min-w-0 flex-1 cursor-pointer" onClick={() => onPlay(song)}>
        <div className="flex items-center gap-2 min-w-0">
          <span className="hidden sm:inline font-mono text-xs text-[#71717A] tabular-nums w-5 shrink-0">
            {String(index + 1).padStart(2, '0')}
          </span>
          <p
            className={`text-sm sm:text-[15px] font-semibold truncate ${
              isActive ? 'text-[#FF4D2D]' : 'text-[#F4F4F5]'
            }`}
          >
            {song.title}
          </p>
        </div>
        <p className="text-xs text-[#A1A1AA] truncate sm:pl-7 mt-0.5">
          {showTrendingRank && (
            <>
              <span className="text-[#FF4D2D] font-semibold">
                #{index + 1} Trending
              </span>
              <span className="mx-1.5" aria-hidden="true">·</span>
            </>
          )}
          {song.artist}
          <span className="mx-1.5" aria-hidden="true">·</span>
          {song.category}
          <span className="hidden sm:inline">
            <span className="mx-1.5" aria-hidden="true">·</span>
            {sourceLabel}
          </span>
        </p>
      </div>

      {/* Plays & duration metadata (unboxed) */}
      <div className="hidden lg:flex items-center gap-5 text-xs text-[#A1A1AA] font-mono tabular-nums shrink-0 pr-2">
        <span>{formatCompactCount(song.playsCount)} plays</span>
        <span>{ytId ? 'Full' : formatDuration(song.durationSec)}</span>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
        <a
          href={ytHref}
          target="_blank"
          rel="noopener noreferrer"
          title="Open on YouTube"
          aria-label={`Open ${song.title} on YouTube`}
          className="w-10 h-10 rounded-lg inline-flex items-center justify-center text-[#A1A1AA] hover:text-[#FF4D2D] hover:bg-white/[0.06] transition-colors"
        >
          <Youtube className="w-4 h-4" />
        </a>

        <label
          title="Attach your MP3 file to this song"
          aria-label={`Attach MP3 to ${song.title}`}
          className="hidden sm:inline-flex w-10 h-10 rounded-lg items-center justify-center text-[#A1A1AA] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
        >
          <Upload className="w-4 h-4" />
          <input
            type="file"
            accept="audio/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file && file.type.startsWith('audio/')) {
                onAttachAudio(song, file);
              }
              e.target.value = '';
            }}
            className="sr-only"
          />
        </label>

        <button
          type="button"
          onClick={() => onToggleFavorite(song)}
          aria-label={isFav ? 'Remove from favorites' : 'Save to favorites'}
          className={`w-10 h-10 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer ${
            isFav ? 'text-[#FF4D2D]' : 'text-[#A1A1AA] hover:text-white hover:bg-white/[0.06]'
          }`}
        >
          <Heart className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
        </button>

        <button
          type="button"
          onClick={() => onOpenInstagram(song)}
          title="Use on Instagram"
          aria-label={`Create Instagram post for ${song.title}`}
          className="w-10 h-10 rounded-lg inline-flex items-center justify-center text-[#A1A1AA] hover:text-[#FF4D2D] hover:bg-white/[0.06] transition-colors cursor-pointer"
        >
          <Instagram className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => onShare(song)}
          title="Share with friends"
          aria-label={`Share ${song.title}`}
          className="hidden sm:inline-flex w-10 h-10 rounded-lg items-center justify-center text-[#A1A1AA] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
        >
          <Share2 className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => onDownload(song)}
          disabled={isDownloading}
          title="Download audio"
          aria-label={`Download ${song.title}`}
          className="hidden sm:inline-flex w-10 h-10 rounded-lg items-center justify-center text-[#A1A1AA] hover:text-white hover:bg-white/[0.06] disabled:opacity-40 transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4" />
        </button>

        {canDelete && (
          <button
            type="button"
            onClick={() => onDelete(song)}
            title="Delete song"
            aria-label={`Delete ${song.title}`}
            className="w-10 h-10 rounded-lg inline-flex items-center justify-center text-[#A1A1AA] hover:text-red-400 hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
});
