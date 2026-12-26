import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  ImagePlus,
  Instagram,
  Share2,
  X,
} from 'lucide-react';
import type { Song } from '../types/song';
import {
  canvasToPngBlob,
  renderInstagramCard,
  type IgFormat,
  type IgTemplate,
} from '../lib/instagramCard';

interface InstagramStudioContentProps {
  song: Song;
  songs: Song[];
  onSelectSong: (song: Song) => void;
  onDownloadAudio: (song: Song) => void;
  onShareTracked: (song: Song) => void;
  isModal?: boolean;
  onClose?: () => void;
}

const TEMPLATES: { id: IgTemplate; label: string }[] = [
  { id: 'editorial', label: 'Editorial' },
  { id: 'vinyl', label: 'Vinyl Disc' },
  { id: 'lyric', label: 'Lyric Card' },
  { id: 'poster', label: 'Full Photo' },
];

export function InstagramStudioContent({
  song,
  songs,
  onSelectSong,
  onDownloadAudio,
  onShareTracked,
  isModal = false,
  onClose,
}: InstagramStudioContentProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [format, setFormat] = useState<IgFormat>('story');
  const [template, setTemplate] = useState<IgTemplate>('editorial');
  const [handle, setHandle] = useState('@yourhandle');
  const [captionLine, setCaptionLine] = useState(song.hookLine || song.title);
  const [customBg, setCustomBg] = useState<string | null>(null);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    setCaptionLine(song.hookLine || song.title);
  }, [song.id, song.hookLine, song.title]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    void renderInstagramCard(canvas, {
      song,
      format,
      template,
      handle,
      captionLine,
      backgroundDataUrl: customBg,
    });
  }, [song, format, template, handle, captionLine, customBg]);

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomBg(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const fullCaption = `${captionLine.trim() || song.title}\nAudio: ${song.title} — ${song.artist}\n\n${song.hashtags || '#TrendingSong #InstagramReels #TrindingSongApp'}`;

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(fullCaption);
      setCopiedCaption(true);
      setTimeout(() => setCopiedCaption(false), 2200);
    } catch {
      setCopiedCaption(false);
    }
  };

  const handleDownloadCard = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setExporting(true);
    try {
      const blob = await canvasToPngBlob(canvas);
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${song.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-instagram-${format}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onShareTracked(song);
    } finally {
      setExporting(false);
    }
  };

  const handleShareToInstagram = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const blob = await canvasToPngBlob(canvas);
    if (!blob) return;

    const fileName = `${song.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-ig.png`;
    const file = new File([blob], fileName, { type: 'image/png' });

    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: `${song.title} — ${song.artist}`,
          text: fullCaption,
        });
        onShareTracked(song);
        return;
      } catch {
        // user cancelled
      }
    }
    await handleDownloadCard();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Live Canvas Preview */}
      <div className="lg:col-span-5 flex flex-col items-center">
        <div
          className={`w-full ${
            format === 'story' ? 'max-w-[300px] aspect-[9/16]' : 'max-w-[380px] aspect-square'
          } rounded-2xl overflow-hidden border border-white/10 bg-[#09090B] shadow-2xl shadow-black/50`}
        >
          <canvas
            ref={canvasRef}
            className="w-full h-full object-contain block"
          />
        </div>
        <p className="text-xs text-[#A1A1AA] mt-3 text-center">
          {format === 'story' ? '1080 × 1920 px · Story / Reel' : '1080 × 1080 px · Feed Post'}
        </p>
      </div>

      {/* Studio Controls */}
      <div className="lg:col-span-7 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F4F4F5]">
              Instagram Post Studio
            </h2>
            <p className="text-sm text-[#A1A1AA] mt-1">
              Create a ready-to-post Story or Feed card, download the audio, and share straight to Instagram.
            </p>
          </div>
          {isModal && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close studio"
              className="w-10 h-10 rounded-full flex items-center justify-center text-[#A1A1AA] hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Song Picker */}
        <div>
          <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">Selected Song</label>
          <select
            value={song.id}
            onChange={(e) => {
              const found = songs.find((s) => s.id === e.target.value);
              if (found) onSelectSong(found);
            }}
            className="w-full bg-[#0E0E10] border border-white/10 focus:border-[#FF4D2D] rounded-lg px-3.5 py-2.5 text-sm text-white outline-none"
          >
            {songs.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title} — {s.artist} ({s.category})
              </option>
            ))}
          </select>
        </div>

        {/* Format & Template */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">Format</label>
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#0E0E10] border border-white/[0.08] rounded-lg">
              <button
                type="button"
                onClick={() => setFormat('story')}
                className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  format === 'story' ? 'bg-[#27272A] text-white' : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                Story / Reel (9:16)
              </button>
              <button
                type="button"
                onClick={() => setFormat('post')}
                className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  format === 'post' ? 'bg-[#27272A] text-white' : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                Feed Post (1:1)
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">Card Style</label>
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#0E0E10] border border-white/[0.08] rounded-lg">
              {TEMPLATES.slice(0, 2).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTemplate(t.id)}
                  className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    template === t.id ? 'bg-[#27272A] text-white' : 'text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#0E0E10] border border-white/[0.08] rounded-lg mt-1.5">
              {TEMPLATES.slice(2).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTemplate(t.id)}
                  className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    template === t.id ? 'bg-[#27272A] text-white' : 'text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Handle & Photo Upload */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">Instagram Handle</label>
            <input
              type="text"
              maxLength={40}
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              placeholder="@yourhandle"
              className="w-full bg-[#0E0E10] border border-white/10 focus:border-[#FF4D2D] rounded-lg px-3.5 py-2.5 text-sm text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">Background Photo</label>
            <div className="flex items-center gap-2">
              <label className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-[#0E0E10] border border-white/10 hover:border-[#FF4D2D] text-xs font-semibold text-[#F4F4F5] cursor-pointer transition-colors min-h-[42px]">
                <ImagePlus className="w-4 h-4 shrink-0" />
                <span>{customBg ? 'Change Photo' : 'Upload Your Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="sr-only"
                />
              </label>
              {customBg && (
                <button
                  type="button"
                  onClick={() => setCustomBg(null)}
                  className="px-3 py-2.5 rounded-lg bg-white/10 text-xs text-[#D4D4D8] hover:text-white cursor-pointer min-h-[42px]"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Caption Line */}
        <div>
          <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
            Quote / Hook on Card
          </label>
          <textarea
            rows={2}
            maxLength={220}
            value={captionLine}
            onChange={(e) => setCaptionLine(e.target.value)}
            className="w-full bg-[#0E0E10] border border-white/10 focus:border-[#FF4D2D] rounded-lg px-3.5 py-2.5 text-sm text-white outline-none resize-none"
          />
        </div>

        {/* Primary Export Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            disabled={exporting}
            onClick={handleDownloadCard}
            className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#FF4D2D] hover:bg-[#e54325] text-white text-sm font-semibold transition-colors cursor-pointer min-h-[48px]"
          >
            <Download className="w-4 h-4" />
            <span>{exporting ? 'Exporting PNG...' : 'Download Story Card'}</span>
          </button>

          <button
            type="button"
            onClick={handleShareToInstagram}
            className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#F4F4F5] hover:bg-white text-[#0E0E10] text-sm font-semibold transition-colors cursor-pointer min-h-[48px]"
          >
            <Share2 className="w-4 h-4" />
            <span>Share Card</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => onDownloadAudio(song)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-semibold text-[#F4F4F5] transition-colors cursor-pointer min-h-[40px]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Audio (.wav)</span>
          </button>

          <button
            type="button"
            onClick={handleCopyCaption}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-semibold text-[#F4F4F5] transition-colors cursor-pointer min-h-[40px]"
          >
            {copiedCaption ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedCaption ? 'Caption Copied' : 'Copy Caption & Tags'}</span>
          </button>

          <a
            href="https://www.instagram.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-[#FF8C73] hover:text-[#FF4D2D] transition-colors min-h-[40px]"
          >
            <Instagram className="w-3.5 h-3.5" />
            <span>Open Instagram</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </div>
  );
}

interface InstagramStudioModalProps {
  song: Song | null;
  songs: Song[];
  onSelectSong: (song: Song) => void;
  onClose: () => void;
  onDownloadAudio: (song: Song) => void;
  onShareTracked: (song: Song) => void;
}

export function InstagramStudioModal({
  song,
  songs,
  onSelectSong,
  onClose,
  onDownloadAudio,
  onShareTracked,
}: InstagramStudioModalProps) {
  if (!song) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-4xl max-h-[92vh] overflow-y-auto bg-[#16161A] border border-white/10 rounded-t-3xl sm:rounded-2xl p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <InstagramStudioContent
          song={song}
          songs={songs}
          onSelectSong={onSelectSong}
          onDownloadAudio={onDownloadAudio}
          onShareTracked={onShareTracked}
          isModal
          onClose={onClose}
        />
      </div>
    </div>
  );
}
