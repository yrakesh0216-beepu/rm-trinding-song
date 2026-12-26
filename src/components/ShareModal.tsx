import { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Globe2,
  Instagram,
  Mail,
  MessageCircle,
  Send,
  Share2,
  X,
} from 'lucide-react';
import type { Song } from '../types/song';
import { CoverArt } from './CoverArt';
import { extractYouTubeId } from '../types/song';

export function getPublicAppUrl(): string {
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}/`;
}

interface ShareModalProps {
  song: Song | null;
  appMode?: boolean;
  onClose: () => void;
  onShareTracked: (song: Song) => void;
  onOpenInstagram: (song: Song) => void;
}

export function ShareModal({
  song,
  appMode = false,
  onClose,
  onShareTracked,
  onOpenInstagram,
}: ShareModalProps) {
  const [copied, setCopied] = useState<'link' | 'caption' | null>(null);

  if (!song && !appMode) return null;

  const baseAppUrl = getPublicAppUrl();
  const isWholeApp = appMode || !song;

  const shareUrl = isWholeApp
    ? baseAppUrl
    : `${baseAppUrl}?song=${encodeURIComponent(song.id)}`;

  const headline = isWholeApp
    ? 'Trinding Song App (RM) – Global & Bhojpuri 2026–2027 Trending Music'
    : `${song.title} — ${song.artist}`;

  const shareMessage = isWholeApp
    ? `Listen to #1 Trending 2026–2027 Bhojpuri Hits + Live India, USA & UK Global Charts on Trinding Song App (RM)! Stream full tracks & make viral reels:\n${shareUrl}`
    : `Listen to "${song.title}" by ${song.artist} on Trinding Song App (RM) — play full track or make a viral reel:\n${shareUrl}`;

  const shortTweet = isWholeApp
    ? 'Stream 2026–2027 Trending Bhojpuri Hits + Live Global Music Charts (India, USA, UK, UAE) on Trinding Song App (RM)'
    : `Now playing "${song.title}" by ${song.artist} on Trinding Song App (RM)`;

  const socialTargets = [
    {
      name: 'WhatsApp',
      href: `https://wa.me/?text=${encodeURIComponent(shareMessage)}`,
      className: 'bg-[#25D366]/15 text-[#6EE7B7] hover:bg-[#25D366]/25',
      icon: MessageCircle,
    },
    {
      name: 'Telegram',
      href: `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shortTweet)}`,
      className: 'bg-[#0088CC]/20 text-[#38BDF8] hover:bg-[#0088CC]/30',
      icon: Send,
    },
    {
      name: 'X / Twitter',
      href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shortTweet)}&url=${encodeURIComponent(shareUrl)}&hashtags=TrindingSongApp,GlobalMusic,Bhojpuri2026`,
      className: 'bg-white/10 text-white hover:bg-white/15',
      icon: Globe2,
    },
    {
      name: 'Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(shortTweet)}`,
      className: 'bg-[#1877F2]/20 text-[#60A5FA] hover:bg-[#1877F2]/30',
      icon: Share2,
    },
    {
      name: 'LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
      className: 'bg-[#0A66C2]/20 text-[#93C5FD] hover:bg-[#0A66C2]/30',
      icon: Globe2,
    },
    {
      name: 'Reddit',
      href: `https://www.reddit.com/submit?url=${encodeURIComponent(shareUrl)}&title=${encodeURIComponent(headline)}`,
      className: 'bg-[#FF4500]/15 text-[#FCA5A5] hover:bg-[#FF4500]/25',
      icon: ExternalLink,
    },
    {
      name: 'Email / Press',
      href: `mailto:?subject=${encodeURIComponent(headline)}&body=${encodeURIComponent(shareMessage)}`,
      className: 'bg-white/[0.08] text-[#E4E4E7] hover:bg-white/[0.14]',
      icon: Mail,
    },
  ];

  const streamingQuery = song ? encodeURIComponent(`${song.title} ${song.artist}`) : '';
  const globalMusicLinks = song
    ? [
        {
          name: 'YouTube',
          href:
            song.audioSourceType === 'url' && extractYouTubeId(song.audioUrl)
              ? `https://www.youtube.com/watch?v=${extractYouTubeId(song.audioUrl)}`
              : `https://www.youtube.com/results?search_query=${streamingQuery}`,
        },
        {
          name: 'Spotify',
          href: `https://open.spotify.com/search/${streamingQuery}`,
        },
        {
          name: 'Apple Music',
          href: `https://music.apple.com/search?term=${streamingQuery}`,
        },
        {
          name: 'SoundCloud',
          href: `https://soundcloud.com/search?q=${streamingQuery}`,
        },
      ]
    : [];

  const handleTrack = () => {
    if (song) onShareTracked(song);
  };

  const handleCopy = async (text: string, type: 'link' | 'caption') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(type);
      handleTrack();
      setTimeout(() => setCopied(null), 2000);
    } catch {
      setCopied(null);
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: headline,
          text: shortTweet,
          url: shareUrl,
        });
        handleTrack();
      } catch {
        // user cancelled share sheet
      }
    } else {
      await handleCopy(shareUrl, 'link');
    }
  };

  const promoCaption = isWholeApp
    ? `New Global Trending Music App — Trinding Song App (RM)! Stream 2026–2027 Bhojpuri Hits + Live USA, UK & India Top Charts free:\n${shareUrl}\n#TrindingSongApp #RMApp #GlobalMusic #Bhojpuri2026 #TrendingWorldwide`
    : `${song.hookLine || song.title}\nListen now: ${shareUrl}\n${song.hashtags}`.trim();

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto bg-[#16161A] border border-white/10 rounded-t-3xl sm:rounded-2xl p-6 pb-8 sm:pb-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F4F4F5]">
              {isWholeApp ? 'Spread App Worldwide' : 'Share Worldwide'}
            </h2>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              One-tap broadcast across international social media & music platforms.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#A1A1AA] hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Preview Header */}
        <div className="flex items-center gap-3.5 pb-5 mb-5 border-b border-white/[0.08]">
          {song ? (
            <CoverArt
              src={song.coverUrl}
              alt={song.title}
              theme={song.coverTheme}
              className="w-14 h-14 rounded-xl shrink-0"
            />
          ) : (
            <img
              src="/pwa-192x192.png?v=4"
              alt="RM blue logo"
              className="w-14 h-14 rounded-xl shrink-0 ring-1 ring-[#38BDF8]/50 object-cover"
            />
          )}
          <div className="min-w-0">
            <p className="font-semibold text-[#F4F4F5] truncate">
              {isWholeApp ? 'Trinding Song App (RM)' : song.title}
            </p>
            <p className="text-sm text-[#A1A1AA] truncate">
              {isWholeApp
                ? 'India · USA · UK · UAE Live Charts + 2026–2027 Hits'
                : `${song.artist} · ${song.category}`}
            </p>
          </div>
        </div>

        {/* Primary Action: Native Share + Instagram */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3">
          <button
            type="button"
            onClick={() => void handleNativeShare()}
            className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#0088FF] hover:bg-[#0073E6] text-white text-sm font-semibold transition-colors min-h-[44px] cursor-pointer"
          >
            <Share2 className="w-4 h-4 shrink-0" />
            <span>Share via All Apps</span>
          </button>

          {song && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenInstagram(song);
              }}
              className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#FF4D2D]/15 text-[#FF8C73] hover:bg-[#FF4D2D]/25 text-sm font-semibold transition-colors min-h-[44px] cursor-pointer"
            >
              <Instagram className="w-4 h-4 shrink-0" />
              <span>Instagram Reel Card</span>
            </button>
          )}
        </div>

        {/* International Social Media Grid */}
        <div className="mb-5">
          <p className="text-xs font-semibold text-[#A1A1AA] mb-2">
            International Social Media
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {socialTargets.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.name}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleTrack}
                  className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold transition-colors min-h-[40px] whitespace-nowrap ${item.className}`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.name}</span>
                </a>
              );
            })}
          </div>
        </div>

        {/* International Music Streaming Links for Songs */}
        {globalMusicLinks.length > 0 && (
          <div className="mb-5 pt-4 border-t border-white/[0.08]">
            <p className="text-xs font-semibold text-[#A1A1AA] mb-2">
              Open on International Music Platforms
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {globalMusicLinks.map((platform) => (
                <a
                  key={platform.name}
                  href={platform.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-[#0E0E10] border border-white/10 hover:border-[#38BDF8]/60 text-xs font-medium text-[#E4E4E7] hover:text-white transition-colors whitespace-nowrap"
                >
                  <span>{platform.name}</span>
                  <ExternalLink className="w-3 h-3 text-[#38BDF8] shrink-0" />
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Public Link & Global Viral Caption Copy */}
        <div className="space-y-3 pt-4 border-t border-white/[0.08]">
          <div>
            <label className="block text-xs text-[#A1A1AA] mb-1.5">
              Public App / Song Link (Works Worldwide)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                onFocus={(e) => e.target.select()}
                className="flex-1 min-w-0 bg-[#0E0E10] border border-white/10 rounded-lg px-3 py-2.5 text-xs text-[#93C5FD] outline-none"
              />
              <button
                type="button"
                onClick={() => void handleCopy(shareUrl, 'link')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
              >
                {copied === 'link' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied === 'link' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#A1A1AA] mb-1.5">
              Global Post Caption & Hashtags
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={promoCaption}
                onFocus={(e) => e.target.select()}
                className="flex-1 min-w-0 bg-[#0E0E10] border border-white/10 rounded-lg px-3 py-2.5 text-xs text-[#D4D4D8] outline-none"
              />
              <button
                type="button"
                onClick={() => void handleCopy(promoCaption, 'caption')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
              >
                {copied === 'caption' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied === 'caption' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
