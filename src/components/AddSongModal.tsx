import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Cloud, HardDrive, Music2, Upload, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  AUDIO_PRESET_OPTIONS,
  SONG_CATEGORIES,
  SONG_LIMITS,
  sanitizeId,
  type AudioPresetId,
  type AudioSourceType,
  type CoverThemeId,
  type Song,
  type SongCategory,
} from '../types/song';
import { COVER_PRESETS } from '../data/curatedSongs';

interface AddSongModalProps {
  isOpen: boolean;
  user: User | null;
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onCreateSong: (
    song: Omit<Song, 'createdAtMs' | 'likesCount' | 'playsCount' | 'sharesCount' | 'downloadsCount'>,
    options: { saveMode: 'cloud' | 'local'; localFile?: File | null },
  ) => Promise<void>;
}

const COVER_THEMES: { id: CoverThemeId; label: string }[] = [
  { id: 'vermilion', label: 'Vermilion' },
  { id: 'amber', label: 'Amber' },
  { id: 'slate', label: 'Slate' },
  { id: 'emerald', label: 'Emerald' },
  { id: 'espresso', label: 'Espresso' },
  { id: 'indigo', label: 'Indigo' },
];

export function AddSongModal({
  isOpen,
  user,
  onClose,
  onSignIn,
  onCreateSong,
}: AddSongModalProps) {
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [category, setCategory] = useState<SongCategory>('Bhojpuri');
  const [mood, setMood] = useState('Trending Vibe');
  const [bpm, setBpm] = useState(108);
  const [durationSec, setDurationSec] = useState(28);
  const [hookLine, setHookLine] = useState('');
  const [hashtags, setHashtags] = useState('#TrendingSong #InstagramReels #TrindingSongApp');
  const [audioSourceType, setAudioSourceType] = useState<AudioSourceType>('preset');
  const [audioPreset, setAudioPreset] = useState<AudioPresetId>('midnight-drive');
  const [audioUrl, setAudioUrl] = useState('');
  const [localFile, setLocalFile] = useState<File | null>(null);
  const [coverUrl, setCoverUrl] = useState(COVER_PRESETS[0].url);
  const [coverTheme, setCoverTheme] = useState<CoverThemeId>('slate');
  const [saveMode, setSaveMode] = useState<'cloud' | 'local'>(user ? 'cloud' : 'local');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('audio/')) {
      setError('Please select a valid audio file (MP3, WAV, M4A, or OGG).');
      return;
    }
    setError('');
    setLocalFile(file);
    // Uploading a local audio file keeps it on-device in IndexedDB
    setSaveMode('local');
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, SONG_LIMITS.titleMax));
    }
    // Attempt to read duration metadata
    const url = URL.createObjectURL(file);
    const probe = new Audio();
    probe.src = url;
    probe.onloadedmetadata = () => {
      if (Number.isFinite(probe.duration) && probe.duration > 0) {
        setDurationSec(Math.max(10, Math.min(600, Math.round(probe.duration))));
      }
      URL.revokeObjectURL(url);
    };
    probe.onerror = () => {
      URL.revokeObjectURL(url);
    };
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanTitle = title.trim().slice(0, SONG_LIMITS.titleMax);
    const cleanArtist = artist.trim().slice(0, SONG_LIMITS.artistMax) || 'Unknown Artist';
    const cleanMood = mood.trim().slice(0, SONG_LIMITS.moodMax) || 'Trending';
    const cleanHook = hookLine.trim().slice(0, SONG_LIMITS.hookLineMax);
    const cleanTags = hashtags.trim().slice(0, SONG_LIMITS.hashtagsMax);
    const cleanCoverUrl = coverUrl.trim().slice(0, SONG_LIMITS.coverUrlMax);
    const cleanAudioUrl = audioUrl.trim().slice(0, SONG_LIMITS.audioUrlMax);

    if (!cleanTitle) {
      setError('Please enter a song name.');
      return;
    }

    if (audioSourceType === 'url' && !/^https?:\/\/.+/i.test(cleanAudioUrl)) {
      setError('Please enter a valid YouTube song link or MP3 URL (starting with https://).');
      return;
    }

    if (audioSourceType === 'local' && !localFile) {
      setError('Please upload an audio file from your device.');
      return;
    }

    const effectiveSaveMode: 'cloud' | 'local' =
      audioSourceType === 'local' ? 'local' : saveMode;

    if (effectiveSaveMode === 'cloud' && !user) {
      setError('Please sign in with Google to save this song to the cloud library, or choose This Device.');
      return;
    }

    const safeId = sanitizeId(`${cleanTitle.toLowerCase().replace(/\s+/g, '-')}-${Date.now().toString(36)}`);
    const clampedBpm = Math.max(SONG_LIMITS.bpmMin, Math.min(SONG_LIMITS.bpmMax, Math.round(Number(bpm) || 108)));
    const clampedDuration = Math.max(
      SONG_LIMITS.durationMin,
      Math.min(SONG_LIMITS.durationMax, Math.round(Number(durationSec) || 28)),
    );

    setSubmitting(true);
    try {
      await onCreateSong(
        {
          id: safeId,
          title: cleanTitle,
          artist: cleanArtist,
          category,
          mood: cleanMood,
          bpm: clampedBpm,
          durationSec: clampedDuration,
          hookLine: cleanHook || `${cleanTitle} — now trending on Trinding Song App.`,
          hashtags: cleanTags,
          coverUrl: cleanCoverUrl,
          coverTheme,
          audioSourceType,
          audioPreset,
          audioUrl: audioSourceType === 'url' ? cleanAudioUrl : '',
          ownerId: effectiveSaveMode === 'cloud' && user ? user.uid : 'local-device',
          ownerName:
            effectiveSaveMode === 'cloud' && user
              ? (user.displayName || 'Creator').slice(0, SONG_LIMITS.ownerNameMax)
              : 'My Device',
          origin: effectiveSaveMode,
        },
        { saveMode: effectiveSaveMode, localFile },
      );

      // Reset form
      setTitle('');
      setArtist('');
      setHookLine('');
      setAudioUrl('');
      setLocalFile(null);
      setAudioSourceType('preset');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add song. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl max-h-[92vh] overflow-y-auto bg-[#16161A] border border-white/10 rounded-t-3xl sm:rounded-2xl p-6 pb-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#F4F4F5]">Add New Song</h2>
            <p className="text-sm text-[#A1A1AA] mt-0.5">
              Add a track to play, download, share, and use on Instagram.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add song dialog"
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#A1A1AA] hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">Song Name *</label>
              <input
                type="text"
                required
                maxLength={SONG_LIMITS.titleMax}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Shaam Ki Baat"
                className="w-full bg-[#0E0E10] border border-white/10 focus:border-[#FF4D2D] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder:text-[#71717A] outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">Artist / Singer *</label>
              <input
                type="text"
                required
                maxLength={SONG_LIMITS.artistMax}
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                placeholder="e.g. Aarav Sharma"
                className="w-full bg-[#0E0E10] border border-white/10 focus:border-[#FF4D2D] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder:text-[#71717A] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SongCategory)}
                className="w-full bg-[#0E0E10] border border-white/10 focus:border-[#FF4D2D] rounded-lg px-3 py-2.5 text-sm text-white outline-none"
              >
                {SONG_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">Mood</label>
              <input
                type="text"
                maxLength={SONG_LIMITS.moodMax}
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                placeholder="Romantic, Chill..."
                className="w-full bg-[#0E0E10] border border-white/10 focus:border-[#FF4D2D] rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-[#71717A] outline-none"
              />
            </div>

            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">Tempo (BPM)</label>
              <input
                type="number"
                min={SONG_LIMITS.bpmMin}
                max={SONG_LIMITS.bpmMax}
                value={bpm}
                onChange={(e) => setBpm(Number(e.target.value))}
                className="w-full bg-[#0E0E10] border border-white/10 focus:border-[#FF4D2D] rounded-lg px-3 py-2.5 text-sm text-white font-mono tabular-nums outline-none"
              />
            </div>
          </div>

          {/* Audio Source selector */}
          <div>
            <label className="block text-xs font-medium text-[#D4D4D8] mb-2">Audio Source</label>
            <div className="grid grid-cols-3 gap-1 p-1 bg-[#0E0E10] rounded-lg border border-white/[0.08] mb-3">
              {[
                { id: 'preset' as const, label: 'Studio Beat' },
                { id: 'url' as const, label: 'YouTube / URL' },
                { id: 'local' as const, label: 'Upload MP3' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setAudioSourceType(opt.id);
                    if (opt.id === 'local') setSaveMode('local');
                  }}
                  className={`py-2 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    audioSourceType === opt.id
                      ? 'bg-[#27272A] text-white'
                      : 'text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {audioSourceType === 'preset' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {AUDIO_PRESET_OPTIONS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setAudioPreset(preset.id);
                      setBpm(preset.bpm);
                      setMood(preset.mood);
                    }}
                    className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                      audioPreset === preset.id
                        ? 'border-[#FF4D2D] bg-[#FF4D2D]/10'
                        : 'border-white/[0.08] bg-[#0E0E10] hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-white truncate">{preset.label}</span>
                      <span className="font-mono text-[11px] text-[#A1A1AA] tabular-nums">
                        {preset.bpm}
                      </span>
                    </div>
                    <p className="text-xs text-[#A1A1AA] mt-0.5 line-clamp-1">{preset.description}</p>
                  </button>
                ))}
              </div>
            )}

            {audioSourceType === 'local' && (
              <label className="flex flex-col items-center justify-center gap-2 p-5 rounded-xl border border-dashed border-white/20 bg-[#0E0E10] hover:border-[#FF4D2D] transition-colors cursor-pointer text-center">
                {localFile ? (
                  <>
                    <Music2 className="w-6 h-6 text-[#FF4D2D]" />
                    <span className="text-sm font-medium text-white break-all">{localFile.name}</span>
                    <span className="text-xs text-[#A1A1AA]">
                      {(localFile.size / 1024 / 1024).toFixed(2)} MB · Saved locally for instant play
                    </span>
                  </>
                ) : (
                  <>
                    <Upload className="w-6 h-6 text-[#A1A1AA]" />
                    <span className="text-sm font-medium text-[#F4F4F5]">
                      Choose MP3, WAV, M4A, or OGG file
                    </span>
                    <span className="text-xs text-[#A1A1AA]">
                      Stored privately in this browser so you can play & share cards offline
                    </span>
                  </>
                )}
                <input
                  type="file"
                  accept="audio/*"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
            )}

            {audioSourceType === 'url' && (
              <div className="space-y-1.5">
                <input
                  type="url"
                  maxLength={SONG_LIMITS.audioUrlMax}
                  value={audioUrl}
                  onChange={(e) => setAudioUrl(e.target.value)}
                  placeholder="https://youtu.be/... ya https://example.com/song.mp3"
                  className="w-full bg-[#0E0E10] border border-white/10 focus:border-[#FF4D2D] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder:text-[#71717A] outline-none"
                />
                <p className="text-xs text-[#A1A1AA]">
                  Kisi bhi YouTube song ka link paste karein — real video aur awaaz app ke andar chalegi.
                </p>
              </div>
            )}
          </div>

          {/* Instagram Lyric / Hook Line */}
          <div>
            <label className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
              Instagram Hook / Lyric Line
            </label>
            <input
              type="text"
              maxLength={SONG_LIMITS.hookLineMax}
              value={hookLine}
              onChange={(e) => setHookLine(e.target.value)}
              placeholder="Write a catchy line to display on Instagram story cards"
              className="w-full bg-[#0E0E10] border border-white/10 focus:border-[#FF4D2D] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder:text-[#71717A] outline-none"
            />
          </div>

          {/* Cover Artwork Picker */}
          <div>
            <label className="block text-xs font-medium text-[#D4D4D8] mb-2">Cover Art</label>
            <div className="grid grid-cols-5 gap-2 mb-2.5">
              {COVER_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setCoverUrl(preset.url);
                    setCoverTheme(preset.theme);
                  }}
                  title={preset.label}
                  className={`aspect-square rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                    coverUrl === preset.url ? 'border-[#FF4D2D] scale-[1.03]' : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={preset.url}
                    alt={preset.label}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
              <button
                type="button"
                onClick={() => setCoverUrl('')}
                className={`aspect-square rounded-lg border-2 flex items-center justify-center text-[11px] font-medium bg-[#0E0E10] text-[#A1A1AA] cursor-pointer ${
                  coverUrl === '' ? 'border-[#FF4D2D] text-white' : 'border-white/10'
                }`}
              >
                Minimal
              </button>
            </div>
            {coverUrl === '' && (
              <div className="flex flex-wrap gap-2">
                {COVER_THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setCoverTheme(t.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium border cursor-pointer ${
                      coverTheme === t.id
                        ? 'border-[#FF4D2D] text-white bg-[#FF4D2D]/10'
                        : 'border-white/10 text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Where to save */}
          <div className="pt-2 border-t border-white/[0.08]">
            <label className="block text-xs font-medium text-[#D4D4D8] mb-2">Save Destination</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={audioSourceType === 'local'}
                onClick={() => setSaveMode('cloud')}
                className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  saveMode === 'cloud' && audioSourceType !== 'local'
                    ? 'border-[#FF4D2D] bg-[#FF4D2D]/10'
                    : 'border-white/10 bg-[#0E0E10]'
                }`}
              >
                <Cloud className="w-5 h-5 text-[#FF4D2D] shrink-0" />
                <div>
                  <p className="text-sm font-medium text-white">Public Cloud Library</p>
                  <p className="text-xs text-[#A1A1AA]">
                    {audioSourceType === 'local'
                      ? 'Unavailable for MP3 uploads'
                      : user
                      ? 'Syncs for everyone & friends'
                      : 'Sign in with Google required'}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSaveMode('local')}
                className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  saveMode === 'local' || audioSourceType === 'local'
                    ? 'border-[#FF4D2D] bg-[#FF4D2D]/10'
                    : 'border-white/10 bg-[#0E0E10]'
                }`}
              >
                <HardDrive className="w-5 h-5 text-[#D4D4D8] shrink-0" />
                <div>
                  <p className="text-sm font-medium text-white">Save on This Device</p>
                  <p className="text-xs text-[#A1A1AA]">Instant save, no login needed</p>
                </div>
              </button>
            </div>

            {saveMode === 'cloud' && !user && audioSourceType !== 'local' && (
              <button
                type="button"
                onClick={async () => {
                  try {
                    await onSignIn();
                  } catch {
                    setError('Sign-in was cancelled or blocked. You can still save locally.');
                  }
                }}
                className="mt-3 w-full py-2.5 px-4 rounded-lg bg-white/10 hover:bg-white/15 text-sm font-medium text-white transition-colors cursor-pointer"
              >
                Sign in with Google to publish to Cloud
              </button>
            )}
          </div>

          {error && (
            <p className="text-sm text-[#FF8C73] bg-[#FF4D2D]/10 border border-[#FF4D2D]/30 rounded-lg px-3.5 py-2.5">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg text-sm font-medium text-[#A1A1AA] hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-lg bg-[#FF4D2D] hover:bg-[#e54325] disabled:opacity-50 text-white text-sm font-semibold transition-colors cursor-pointer min-h-[44px]"
            >
              {submitting ? 'Saving...' : 'Save Song'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
