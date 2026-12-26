export type SongCategory =
  | 'Bhojpuri'
  | 'Hindi Lo-Fi'
  | 'Punjabi Beat'
  | 'Desi Pop'
  | 'Late Night'
  | 'Acoustic'
  | 'Party Mix'
  | 'Custom';

export type AudioPresetId =
  | 'midnight-drive'
  | 'monsoon-lofi'
  | 'desi-bass'
  | 'golden-acoustic'
  | 'neon-pop'
  | 'velvet-night';

export type CoverThemeId =
  | 'vermilion'
  | 'amber'
  | 'slate'
  | 'emerald'
  | 'espresso'
  | 'indigo';

export type AudioSourceType = 'preset' | 'url' | 'local';
export type SongOrigin = 'curated' | 'cloud' | 'local';

export interface Song {
  id: string;
  title: string;
  artist: string;
  category: SongCategory;
  mood: string;
  bpm: number;
  durationSec: number;
  hookLine: string;
  hashtags: string;
  coverUrl: string;
  coverTheme: CoverThemeId;
  audioSourceType: AudioSourceType;
  audioPreset: AudioPresetId;
  audioUrl: string;
  ownerId: string;
  ownerName: string;
  likesCount: number;
  playsCount: number;
  sharesCount: number;
  downloadsCount: number;
  createdAtMs: number;
  origin: SongOrigin;
}

export const SONG_CATEGORIES: SongCategory[] = [
  'Bhojpuri',
  'Hindi Lo-Fi',
  'Punjabi Beat',
  'Desi Pop',
  'Late Night',
  'Acoustic',
  'Party Mix',
  'Custom',
];

export const AUDIO_PRESET_OPTIONS: {
  id: AudioPresetId;
  label: string;
  bpm: number;
  mood: string;
  description: string;
}[] = [
  {
    id: 'midnight-drive',
    label: 'Midnight Drive Synth',
    bpm: 108,
    mood: 'Night Drive',
    description: 'Deep bass pulse, warm pads, and late-night arpeggios.',
  },
  {
    id: 'monsoon-lofi',
    label: 'Monsoon Lo-Fi',
    bpm: 78,
    mood: 'Rainy Chill',
    description: 'Soft Rhodes chords, swung drums, and cozy vinyl crackle.',
  },
  {
    id: 'desi-bass',
    label: 'Desi Bass Groove',
    bpm: 118,
    mood: 'High Energy',
    description: 'Punchy percussive beat, sub-bass drop, and rhythmic plucks.',
  },
  {
    id: 'golden-acoustic',
    label: 'Golden Acoustic',
    bpm: 92,
    mood: 'Warm Indie',
    description: 'Plucked warm guitar harmonies and soft organic shaker.',
  },
  {
    id: 'neon-pop',
    label: 'Reel Pop House',
    bpm: 122,
    mood: 'Trending Reel',
    description: 'Crisp four-on-the-floor kick with bright synth hooks.',
  },
  {
    id: 'velvet-night',
    label: 'Velvet R&B',
    bpm: 86,
    mood: 'Smooth Vibe',
    description: 'Silky electric piano chords with deep slow-jam groove.',
  },
];

export const COVER_THEME_GRADIENTS: Record<CoverThemeId, string> = {
  vermilion: 'from-[#3B1712] via-[#1C1214] to-[#0E0E10]',
  amber: 'from-[#3A2611] via-[#1B1712] to-[#0E0E10]',
  slate: 'from-[#162230] via-[#12161E] to-[#0E0E10]',
  emerald: 'from-[#122B24] via-[#111917] to-[#0E0E10]',
  espresso: 'from-[#2E1F18] via-[#181412] to-[#0E0E10]',
  indigo: 'from-[#1E1B36] via-[#13131E] to-[#0E0E10]',
};

// Validation bounds synchronized verbatim with firebase-blueprint.json
export const SONG_LIMITS = {
  idMax: 128,
  titleMax: 120,
  artistMax: 80,
  moodMax: 60,
  bpmMin: 50,
  bpmMax: 200,
  durationMin: 10,
  durationMax: 600,
  hookLineMax: 220,
  hashtagsMax: 200,
  coverUrlMax: 500,
  audioUrlMax: 600,
  ownerNameMax: 80,
  idPattern: /^[a-zA-Z0-9_\-]+$/,
} as const;

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, SONG_LIMITS.idMax);
  return cleaned || `song-${Date.now()}`;
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds || 0));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function formatCompactCount(count: number): string {
  if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
  if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
  return String(count);
}

export function extractYouTubeId(rawUrl: string): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/,
  ];
  for (const re of patterns) {
    const match = trimmed.match(re);
    if (match?.[1]) return match[1];
  }
  return null;
}
