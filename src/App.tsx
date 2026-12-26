import { Suspense, lazy, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  Globe2,
  Instagram,
  LogOut,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  auth,
  db,
  handleFirestoreError,
  logFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from './lib/firebase';
import {
  PresetAudioPlayer,
  renderPresetToWavBlob,
} from './lib/audioEngine';
import {
  deleteLocalAudioBlob,
  getLocalAudioBlob,
  saveLocalAudioBlob,
} from './lib/localAudioStore';
import { CURATED_SONGS, HERO_STUDIO_IMAGE } from './data/curatedSongs';
import {
  fetchLiveIndiaTrendingSongs,
  getCachedLiveSongs,
} from './lib/liveTrendingFeed';
import {
  extractYouTubeId,
  SONG_CATEGORIES,
  type AudioPresetId,
  type CoverThemeId,
  type Song,
  type SongCategory,
} from './types/song';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header, type NavTab } from './components/Header';
import { PlayerBar } from './components/PlayerBar';
import { SongRow } from './components/SongRow';
import { InstallAppButton, OfflineIndicator, QrAutoInstallPrompt } from './components/InstallAppButton';
import {
  YouTubePlayerModal,
  type InAppYouTubePlayerHandle,
} from './components/YouTubePlayerModal';
import {
  EarnPanel,
  loadMonetizeConfig,
  saveMonetizeConfig,
  SponsorBanner,
  type MonetizeConfig,
} from './components/EarnPanel';
import {
  OwnerPinGate,
  OwnerSecurityPanel,
  isOwnerSessionUnlocked,
  loadOwnerLock,
  setOwnerSessionUnlocked,
  type OwnerLockState,
} from './components/OwnerSecurityPanel';

const AddSongModal = lazy(() =>
  import('./components/AddSongModal').then((m) => ({ default: m.AddSongModal })),
);
const ShareModal = lazy(() =>
  import('./components/ShareModal').then((m) => ({ default: m.ShareModal })),
);
const InstagramStudioModal = lazy(() =>
  import('./components/InstagramStudioModal').then((m) => ({ default: m.InstagramStudioModal })),
);
const InstagramStudioContent = lazy(() =>
  import('./components/InstagramStudioModal').then((m) => ({ default: m.InstagramStudioContent })),
);

const LIST_BATCH_SIZE = 24;

const LOCAL_SONGS_KEY = 'trinding_song_app_local_songs_v1';
const FAVORITES_KEY = 'trinding_song_app_favorites_v1';
const AUDIO_OVERRIDES_KEY = 'trinding_song_app_audio_overrides_v1';
const ENGAGEMENT_BOOSTS_KEY = 'trinding_song_app_boosts_v1';
const REMOTE_FEED_KEY = 'trinding_song_app_remote_feed_v1';

interface EngagementBoost {
  playsCount?: number;
  likesCount?: number;
  sharesCount?: number;
  downloadsCount?: number;
}

function loadEngagementBoosts(): Record<string, EngagementBoost> {
  try {
    const raw = localStorage.getItem(ENGAGEMENT_BOOSTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveEngagementBoosts(map: Record<string, EngagementBoost>) {
  try {
    localStorage.setItem(ENGAGEMENT_BOOSTS_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

function getTrendingScore(song: Song): number {
  return (
    (Number(song.playsCount) || 0) +
    (Number(song.likesCount) || 0) * 2 +
    (Number(song.sharesCount) || 0) * 2 +
    (Number(song.downloadsCount) || 0)
  );
}

function normalizeSearchText(input: unknown): string {
  return String(input ?? '')
    .toLowerCase()
    .replace(/[#@._-]+/g, ' ')
    .replace(/\byadwanshi\b|\byaduvansi\b|\byadwansi\b|\byaduwanshi\b/g, 'yaduvanshi')
    .replace(/\bkhsari\b|\bkesari\b|\bkhesri\b/g, 'khesari')
    .replace(/\blala\b/g, 'lal')
    .replace(/\bkaluaa\b|\bkalua\b|\bkalu\b/g, 'kallu')
    .replace(/\bnilkamal\b/g, 'neelkamal')
    .replace(/\bpavan\b/g, 'pawan')
    .replace(/\bsilpi\b/g, 'shilpi')
    .replace(/\bprmod\b/g, 'pramod')
    .replace(/\btun tun\b/g, 'tuntun')
    .replace(/\bbhojpri\b|\bbhjpuri\b/g, 'bhojpuri')
    .replace(/\btrnding\b|\btrinding\b/g, 'trending')
    .replace(/\bfari daa\b|\bfari da\b|\bfarida\b|\bpharda\b|\bphar daa\b/g, 'phar da')
    .replace(/\btikat\b|\btiket\b/g, 'ticket')
    .replace(/\bpalen\b|\bplen\b/g, 'plane')
    .replace(/\bdilwa\b/g, 'dil')
    .replace(/\blagaleb\b|\blagaleba\b|\blagail\b/g, 'lagaib')
    .replace(/\bdewarve\b|\bdewarwa\b|\bdewra\b|\bdevra\b/g, 'devarwa')
    .replace(/\s+/g, ' ')
    .trim();
}

function is2026Or2027Song(song: Song): boolean {
  if ((Number(song.createdAtMs) || 0) >= 1767225600000) return true;
  return /\b202[67]\b/.test(`${song.title || ''} ${song.mood || ''} ${song.hashtags || ''}`);
}

const TOP_INITIAL_SONG =
  [...CURATED_SONGS].sort((a, b) => getTrendingScore(b) - getTrendingScore(a))[0] ||
  CURATED_SONGS[0];

function loadAudioOverrides(): Record<string, { durationSec?: number }> {
  try {
    const raw = localStorage.getItem(AUDIO_OVERRIDES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveAudioOverrides(map: Record<string, { durationSec?: number }>) {
  try {
    localStorage.setItem(AUDIO_OVERRIDES_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

function sanitizeLocalSong(item: unknown): Song | null {
  if (!item || typeof item !== 'object') return null;
  const s = item as Record<string, unknown>;
  if (typeof s.id !== 'string' || !s.id.trim()) return null;
  return {
    id: s.id,
    title: typeof s.title === 'string' && s.title.trim() ? s.title : 'Untitled',
    artist: typeof s.artist === 'string' && s.artist.trim() ? s.artist : 'Unknown Artist',
    category: (typeof s.category === 'string' ? s.category : 'Custom') as SongCategory,
    mood: typeof s.mood === 'string' ? s.mood : 'Trending',
    bpm: Number(s.bpm) || 108,
    durationSec: Number(s.durationSec) || 28,
    hookLine: typeof s.hookLine === 'string' ? s.hookLine : '',
    hashtags: typeof s.hashtags === 'string' ? s.hashtags : '',
    coverUrl: typeof s.coverUrl === 'string' ? s.coverUrl : '',
    coverTheme: (typeof s.coverTheme === 'string' ? s.coverTheme : 'vermilion') as CoverThemeId,
    audioSourceType:
      s.audioSourceType === 'local' || s.audioSourceType === 'url' ? s.audioSourceType : 'preset',
    audioPreset: (typeof s.audioPreset === 'string' ? s.audioPreset : 'midnight-drive') as AudioPresetId,
    audioUrl: typeof s.audioUrl === 'string' ? s.audioUrl : '',
    ownerId: typeof s.ownerId === 'string' ? s.ownerId : 'local-device',
    ownerName: typeof s.ownerName === 'string' ? s.ownerName : 'My Device',
    likesCount: Number(s.likesCount) || 0,
    playsCount: Number(s.playsCount) || 0,
    sharesCount: Number(s.sharesCount) || 0,
    downloadsCount: Number(s.downloadsCount) || 0,
    createdAtMs: Number(s.createdAtMs) || Date.now(),
    origin: 'local',
  };
}

function loadLocalSongs(): Song[] {
  try {
    const raw = localStorage.getItem(LOCAL_SONGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(sanitizeLocalSong).filter((s): s is Song => s !== null);
  } catch {
    return [];
  }
}

function saveLocalSongs(songs: Song[]) {
  try {
    localStorage.setItem(LOCAL_SONGS_KEY, JSON.stringify(songs));
  } catch {
    // ignore storage quota errors
  }
}

function loadFavorites(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function saveFavorites(ids: string[]) {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

function loadRemoteFeedSongs(): Song[] {
  try {
    const raw = localStorage.getItem(REMOTE_FEED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(sanitizeLocalSong)
      .filter((s): s is Song => s !== null)
      .map((s) => ({ ...s, origin: 'curated' }));
  } catch {
    return [];
  }
}

function saveRemoteFeedSongs(songs: Song[]) {
  try {
    localStorage.setItem(REMOTE_FEED_KEY, JSON.stringify(songs));
  } catch {
    // ignore storage quota errors
  }
}

function getInitialTab(): NavTab {
  if (typeof window === 'undefined') return 'trending';
  try {
    const param = new URLSearchParams(window.location.search).get('tab');
    if (
      param === 'trending' ||
      param === 'library' ||
      param === 'studio' ||
      param === 'earn' ||
      param === 'mine'
    ) {
      return param;
    }
  } catch {
    // ignore URL parse issues
  }
  return 'trending';
}

function TrindingSongAppInner() {
  const [activeTab, setActiveTab] = useState<NavTab>(() => getInitialTab());
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [cloudSongs, setCloudSongs] = useState<Song[]>([]);
  const [remoteFeedSongs, setRemoteFeedSongs] = useState<Song[]>(() => loadRemoteFeedSongs());
  const [liveSongs, setLiveSongs] = useState<Song[]>(() => getCachedLiveSongs()?.songs || []);
  const [syncingLive, setSyncingLive] = useState(false);
  const [localSongs, setLocalSongs] = useState<Song[]>(() => loadLocalSongs());
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => loadFavorites());
  const [audioOverrides, setAudioOverrides] = useState<Record<string, { durationSec?: number }>>(
    () => loadAudioOverrides(),
  );
  const [engagementBoosts, setEngagementBoosts] = useState<Record<string, EngagementBoost>>(
    () => loadEngagementBoosts(),
  );

  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [selectedCategory, setSelectedCategory] = useState<
    'All' | '2026–2027 Hits' | 'International' | 'Live Chart' | SongCategory
  >('All');
  const [selectedSinger, setSelectedSinger] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'trending' | 'newest' | 'downloads'>('trending');
  const [visibleCount, setVisibleCount] = useState<number>(LIST_BATCH_SIZE);

  const [currentSongId, setCurrentSongId] = useState<string>(TOP_INITIAL_SONG.id);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(TOP_INITIAL_SONG.durationSec);
  const [volume, setVolume] = useState(0.78);
  const [isLooping, setIsLooping] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [shareSong, setShareSong] = useState<Song | null>(null);
  const [shareAppOpen, setShareAppOpen] = useState(false);
  const [instagramSong, setInstagramSong] = useState<Song | null>(null);
  const [studioSongId, setStudioSongId] = useState<string>(TOP_INITIAL_SONG.id);
  const [ytSong, setYtSong] = useState<Song | null>(null);
  const [ytVideoId, setYtVideoId] = useState<string | null>(null);
  const [playNonce, setPlayNonce] = useState<number>(0);
  const [monetizeConfig, setMonetizeConfig] = useState<MonetizeConfig>(() => loadMonetizeConfig());
  const [ownerLock, setOwnerLock] = useState<OwnerLockState>(() => loadOwnerLock());
  const [ownerUnlocked, setOwnerUnlocked] = useState<boolean>(() => isOwnerSessionUnlocked());

  const [toast, setToast] = useState<string | null>(null);

  const presetPlayerRef = useRef<PresetAudioPlayer | null>(null);
  const htmlAudioRef = useRef<HTMLAudioElement | null>(null);
  const ytPlayerRef = useRef<InAppYouTubePlayerHandle | null>(null);
  const activeObjectUrlRef = useRef<string | null>(null);
  const activeModeRef = useRef<'preset' | 'html' | 'youtube'>('preset');
  const isLoopingRef = useRef(isLooping);
  const isPlayingRef = useRef(isPlaying);
  const ytVideoIdRef = useRef<string | null>(ytVideoId);
  const songsRef = useRef<Song[]>([]);
  const currentSongIdRef = useRef<string>(currentSongId);

  useEffect(() => {
    isLoopingRef.current = isLooping;
  }, [isLooping]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    ytVideoIdRef.current = ytVideoId;
  }, [ytVideoId]);

  useEffect(() => {
    currentSongIdRef.current = currentSongId;
  }, [currentSongId]);

  // Reset visible batch size smoothly when filters change
  useEffect(() => {
    setVisibleCount(LIST_BATCH_SIZE);
  }, [selectedCategory, selectedSinger, sortBy, activeTab]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  // Auth listener (always resolves authReady even if browser restricts third-party storage)
  useEffect(() => {
    if (!auth) {
      setAuthReady(true);
      return undefined;
    }
    try {
      const unsub = onAuthStateChanged(
        auth,
        (nextUser) => {
          setUser(nextUser);
          setAuthReady(true);
        },
        () => {
          setAuthReady(true);
        },
      );
      return unsub;
    } catch {
      setAuthReady(true);
      return undefined;
    }
  }, []);

  // Load public trending songs from Firestore (bounded query <= 100 per rules)
  useEffect(() => {
    if (!db) return undefined;
    try {
      const q = query(
        collection(db, 'songs'),
        orderBy('createdAt', 'desc'),
        limit(60),
      );
      const unsub = onSnapshot(
        q,
        (snapshot) => {
          const mapped: Song[] = snapshot.docs.map((snap) => {
            const d = snap.data();
            const created =
              d.createdAt && typeof d.createdAt.toMillis === 'function'
                ? d.createdAt.toMillis()
                : Date.now();
            return {
              id: String(d.id || snap.id),
              title: String(d.title || 'Untitled'),
              artist: String(d.artist || 'Unknown'),
              category: (d.category as SongCategory) || 'Custom',
              mood: String(d.mood || 'Trending'),
              bpm: Number(d.bpm) || 108,
              durationSec: Number(d.durationSec) || 28,
              hookLine: String(d.hookLine || ''),
              hashtags: String(d.hashtags || ''),
              coverUrl: String(d.coverUrl || ''),
              coverTheme: (d.coverTheme as CoverThemeId) || 'vermilion',
              audioSourceType: d.audioSourceType === 'url' ? 'url' : 'preset',
              audioPreset: (d.audioPreset as AudioPresetId) || 'midnight-drive',
              audioUrl: String(d.audioUrl || ''),
              ownerId: String(d.ownerId || ''),
              ownerName: String(d.ownerName || 'Creator'),
              likesCount: Number(d.likesCount) || 0,
              playsCount: Number(d.playsCount) || 0,
              sharesCount: Number(d.sharesCount) || 0,
              downloadsCount: Number(d.downloadsCount) || 0,
              createdAtMs: created,
              origin: 'cloud',
            };
          });
          setCloudSongs(mapped);
        },
        (error) => {
          logFirestoreError(error, OperationType.LIST, 'songs');
        },
      );
      return unsub;
    } catch (error) {
      logFirestoreError(error, OperationType.LIST, 'songs');
      return undefined;
    }
  }, []);

  // Load private savedSongs when signed in
  useEffect(() => {
    if (!authReady || !user || !db) return;
    const firestore = db;
    const uid = user.uid;
    const path = `users/${uid}/savedSongs`;
    const loadSaved = async () => {
      try {
        const snap = await getDocs(query(collection(firestore, path), limit(100)));
        if (!snap.empty) {
          const cloudFavs = snap.docs.map((d) => d.id);
          setFavoriteIds((prev) => {
            const merged = Array.from(new Set([...prev, ...cloudFavs]));
            saveFavorites(merged);
            return merged;
          });
        }
      } catch (err) {
        logFirestoreError(err, OperationType.LIST, path);
      }
    };
    void loadSaved();
  }, [authReady, user]);

  const remoteFeedVersionRef = useRef<string>('');
  const remoteFeedInFlightRef = useRef(false);
  const lastRemoteFeedAtRef = useRef(0);

  const syncRemoteSongFeed = useCallback(
    async (notifyNew = true, force = false) => {
      if (remoteFeedInFlightRef.current) return 0;
      if (!navigator.onLine) return 0;
      const minGapMs = 1000 * 60 * 3; // at least 3 min between background feed checks
      if (!force && lastRemoteFeedAtRef.current > 0 && Date.now() - lastRemoteFeedAtRef.current < minGapMs) {
        return 0;
      }
      remoteFeedInFlightRef.current = true;
      lastRemoteFeedAtRef.current = Date.now();
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 4000);
      try {
        const res = await fetch(`/songs-feed.json?t=${Date.now()}`, {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!res.ok) return 0;
        const data = (await res.json()) as { version?: string; songs?: unknown[] };
        if (!Array.isArray(data?.songs)) return 0;
        const parsed: Song[] = data.songs
          .map(sanitizeLocalSong)
          .filter((s): s is Song => s !== null)
          .map((s) => ({ ...s, origin: 'curated' }));
        if (parsed.length === 0) return 0;

        const nextVersion = typeof data.version === 'string' ? data.version : String(parsed.length);
        const hadLoadedOnce = remoteFeedVersionRef.current !== '';
        remoteFeedVersionRef.current = nextVersion;

        let addedCount = 0;
        setRemoteFeedSongs((prev) => {
          const prevIds = new Set(prev.map((s) => s.id));
          addedCount = parsed.filter((s) => !prevIds.has(s.id)).length;
          saveRemoteFeedSongs(parsed);
          return parsed;
        });

        if (notifyNew && hadLoadedOnce && addedCount > 0) {
          showToast(`${addedCount} naye trending Instagram songs live aa gaye!`);
        }
        return addedCount;
      } catch {
        return 0;
      } finally {
        window.clearTimeout(timeoutId);
        remoteFeedInFlightRef.current = false;
      }
    },
    [showToast],
  );

  const liveChartBootedRef = useRef(false);

  const handleSyncLiveTrending = useCallback(
    async (forceRefresh = false) => {
      if (!navigator.onLine) {
        if (forceRefresh) {
          showToast('No internet connection right now. Showing saved songs.');
        }
        return;
      }
      if (forceRefresh) setSyncingLive(true);
      try {
        const tasks: [Promise<{ songs: Song[]; fetchedAt: number; fromCache: boolean }>, Promise<number>] = [
          fetchLiveIndiaTrendingSongs({ forceRefresh, limit: 40 }),
          forceRefresh ? syncRemoteSongFeed(false, true) : Promise.resolve(0),
        ];
        const [res] = await Promise.all(tasks);
        let addedLive = 0;
        setLiveSongs((prev) => {
          const prevIds = new Set(prev.map((s) => s.id));
          addedLive = res.songs.filter((s) => !prevIds.has(s.id)).length;
          return res.songs;
        });
        if (forceRefresh) {
          showToast(`Updated ${res.songs.length} India, Viral & Global live trending songs in RM`);
        } else if (liveChartBootedRef.current && addedLive > 0) {
          showToast(`${addedLive} naye trending songs apne aap RM mein add ho gaye!`);
        }
        liveChartBootedRef.current = true;
      } catch {
        if (forceRefresh) {
          showToast('Could not reach live chart right now. Please try again.');
        }
      } finally {
        if (forceRefresh) setSyncingLive(false);
      }
    },
    [showToast, syncRemoteSongFeed],
  );

  // Zero-refresh background sync (visible & online only): remote feed every 5 min, live charts every 15 min
  useEffect(() => {
    const feedBootTimer = window.setTimeout(() => {
      if (document.visibilityState === 'visible') {
        void syncRemoteSongFeed(false, false);
      }
    }, 800);
    const chartBootTimer = window.setTimeout(() => {
      if (document.visibilityState === 'visible') {
        void handleSyncLiveTrending(false);
      }
    }, 1800);
    const feedIntervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void syncRemoteSongFeed(true, false);
      }
    }, 1000 * 60 * 5);
    const chartIntervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void handleSyncLiveTrending(false);
      }
    }, 1000 * 60 * 15);
    const handleOnline = () => {
      void syncRemoteSongFeed(true, false);
      void handleSyncLiveTrending(false);
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void syncRemoteSongFeed(true, false);
        void handleSyncLiveTrending(false);
      }
    };
    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearTimeout(feedBootTimer);
      window.clearTimeout(chartBootTimer);
      window.clearInterval(feedIntervalId);
      window.clearInterval(chartIntervalId);
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [handleSyncLiveTrending, syncRemoteSongFeed]);

  // Combined song catalog (applies local MP3 overrides & dynamic engagement trending boosts)
  const allSongs = useMemo(() => {
    const byId = new Map<string, Song>();
    for (const s of [...localSongs, ...cloudSongs, ...liveSongs, ...remoteFeedSongs, ...CURATED_SONGS]) {
      if (!byId.has(s.id)) {
        const override = audioOverrides[s.id];
        const boost = engagementBoosts[s.id];
        let nextSong = s;
        if (override) {
          nextSong = {
            ...nextSong,
            audioSourceType: 'local',
            durationSec: override.durationSec || nextSong.durationSec,
          };
        }
        if (boost) {
          nextSong = {
            ...nextSong,
            playsCount: nextSong.playsCount + (boost.playsCount || 0),
            likesCount: Math.max(0, nextSong.likesCount + (boost.likesCount || 0)),
            sharesCount: nextSong.sharesCount + (boost.sharesCount || 0),
            downloadsCount: nextSong.downloadsCount + (boost.downloadsCount || 0),
          };
        }
        byId.set(s.id, nextSong);
      }
    }
    return Array.from(byId.values());
  }, [localSongs, cloudSongs, liveSongs, remoteFeedSongs, audioOverrides, engagementBoosts]);

  useEffect(() => {
    songsRef.current = allSongs;
  }, [allSongs]);

  // Handle deep-link ?song=<id> only once on initial match
  const hasHandledDeepLinkRef = useRef(false);
  useEffect(() => {
    if (hasHandledDeepLinkRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const linkedId = params.get('song');
    if (!linkedId) {
      hasHandledDeepLinkRef.current = true;
      return;
    }
    const match = allSongs.find((s) => s.id === linkedId);
    if (match) {
      hasHandledDeepLinkRef.current = true;
      setCurrentSongId(match.id);
      setStudioSongId(match.id);
    }
  }, [allSongs]);

  const currentSong = useMemo(
    () => allSongs.find((s) => s.id === currentSongId) || allSongs[0] || CURATED_SONGS[0],
    [allSongs, currentSongId],
  );

  const studioSong = useMemo(
    () => allSongs.find((s) => s.id === studioSongId) || currentSong,
    [allSongs, studioSongId, currentSong],
  );

  // Stop all audio helper
  const stopAllAudio = useCallback(() => {
    presetPlayerRef.current?.stop();
    if (htmlAudioRef.current) {
      htmlAudioRef.current.pause();
      htmlAudioRef.current.currentTime = 0;
    }
    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
    }
  }, []);

  const bumpEngagementBoost = useCallback(
    (songId: string, field: keyof EngagementBoost, delta = 1) => {
      setEngagementBoosts((prev) => {
        const current = prev[songId] || {};
        const nextCount = Math.max(0, (current[field] || 0) + delta);
        const next = {
          ...prev,
          [songId]: { ...current, [field]: nextCount },
        };
        saveEngagementBoosts(next);
        return next;
      });
    },
    [],
  );

  const incrementCounter = useCallback(
    async (song: Song, field: 'playsCount' | 'sharesCount' | 'downloadsCount') => {
      if (song.origin === 'local') {
        setLocalSongs((prev) => {
          const next = prev.map((item) =>
            item.id === song.id ? { ...item, [field]: item[field] + 1 } : item,
          );
          saveLocalSongs(next);
          return next;
        });
        return;
      }
      if (song.origin === 'cloud' && user && user.emailVerified && db) {
        try {
          await updateDoc(doc(db, 'songs', song.id), {
            [field]: increment(1),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          logFirestoreError(err, OperationType.UPDATE, `songs/${song.id}`);
        }
        return;
      }
      bumpEngagementBoost(song.id, field, 1);
    },
    [user, bumpEngagementBoost],
  );

  const playSong = useCallback(
    async (song: Song, offsetSec = 0) => {
      stopAllAudio();
      setCurrentSongId(song.id);
      setStudioSongId(song.id);
      setDuration(song.durationSec);
      setCurrentTime(offsetSec);

      // Play YouTube-backed tracks directly inside RM via the freshly keyed docked player
      if (song.audioSourceType === 'url' && song.audioUrl) {
        const ytId = extractYouTubeId(song.audioUrl);
        if (ytId) {
          activeModeRef.current = 'youtube';
          setYtSong(song);
          setYtVideoId(ytId);
          setPlayNonce((n) => n + 1);
          setIsPlaying(true);
          setDuration(0);
          if (offsetSec === 0) {
            void incrementCounter(song, 'playsCount');
          }
          return;
        }
      }

      // Close docked YouTube player when playing local MP3 or studio beat
      setYtSong(null);
      setYtVideoId(null);

      if (song.audioSourceType === 'preset') {
        activeModeRef.current = 'preset';
        if (!presetPlayerRef.current) {
          const player = new PresetAudioPlayer();
          let lastPresetSec = -1;
          player.onTimeUpdate = (t, dur) => {
            const sec = Math.floor(t);
            if (sec !== lastPresetSec) {
              lastPresetSec = sec;
              setCurrentTime(t);
              setDuration(dur);
            }
          };
          player.onEnded = () => {
            const list = songsRef.current;
            const currentIdx = list.findIndex((s) => s.id === currentSongIdRef.current);
            const current = list[currentIdx];
            if (isLoopingRef.current && current) {
              void playSong(current, 0);
            } else if (list.length > 0) {
              const next = list[(currentIdx + 1) % list.length];
              if (next) void playSong(next, 0);
            } else {
              setIsPlaying(false);
            }
          };
          presetPlayerRef.current = player;
        }
        presetPlayerRef.current.setVolume(volume);
        presetPlayerRef.current.start(song.audioPreset, song.durationSec, song.bpm, offsetSec);
        setIsPlaying(true);
      } else {
        activeModeRef.current = 'html';
        let src = song.audioUrl;
        if (song.audioSourceType === 'local') {
          let blob: Blob | null = null;
          try {
            blob = await getLocalAudioBlob(song.id);
          } catch {
            blob = null;
          }
          if (!blob) {
            showToast('Audio file is not available on this device.');
            setIsPlaying(false);
            return;
          }
          src = URL.createObjectURL(blob);
          activeObjectUrlRef.current = src;
        }

        if (!htmlAudioRef.current) {
          htmlAudioRef.current = new Audio();
        }
        const el = htmlAudioRef.current;
        el.src = src;
        el.volume = volume;
        if (offsetSec > 0) {
          try {
            el.currentTime = offsetSec;
          } catch {
            // ignore before metadata is loaded on mobile browsers
          }
        }
        let lastHtmlSec = -1;
        el.ontimeupdate = () => {
          const sec = Math.floor(el.currentTime || 0);
          if (sec !== lastHtmlSec) {
            lastHtmlSec = sec;
            setCurrentTime(el.currentTime || 0);
            if (Number.isFinite(el.duration) && el.duration > 0) {
              setDuration(el.duration);
            }
          }
        };
        el.onended = () => {
          if (isLoopingRef.current) {
            try {
              el.currentTime = 0;
            } catch {
              // ignore seek error on restricted mobile WebViews
            }
            void el.play().catch(() => {
              setIsPlaying(false);
            });
          } else {
            const list = songsRef.current;
            const idx = list.findIndex((s) => s.id === currentSongIdRef.current);
            const next = list[(idx + 1) % list.length];
            if (next) void playSong(next, 0);
          }
        };
        try {
          await el.play();
          setIsPlaying(true);
        } catch {
          showToast('Unable to play this audio URL.');
          setIsPlaying(false);
        }
      }

      if (offsetSec === 0) {
        void incrementCounter(song, 'playsCount');
      }
    },
    [stopAllAudio, volume, showToast, incrementCounter],
  );

  // Clean up audio on unmount
  useEffect(() => {
    return () => {
      stopAllAudio();
    };
  }, [stopAllAudio]);

  const handleTogglePlay = useCallback(() => {
    const active = songsRef.current.find((s) => s.id === currentSongIdRef.current) || songsRef.current[0];
    if (!active) return;
    if (isPlayingRef.current) {
      if (activeModeRef.current === 'youtube') {
        ytPlayerRef.current?.pause();
      } else if (activeModeRef.current === 'preset') {
        presetPlayerRef.current?.pause();
      } else {
        htmlAudioRef.current?.pause();
      }
      setIsPlaying(false);
    } else {
      if (activeModeRef.current === 'youtube' && ytVideoIdRef.current) {
        ytPlayerRef.current?.play();
        setIsPlaying(true);
      } else if (activeModeRef.current === 'html' && htmlAudioRef.current?.src) {
        void htmlAudioRef.current.play();
        setIsPlaying(true);
      } else {
        void playSong(active, 0);
      }
    }
  }, [playSong]);

  const handleSongRowPlay = useCallback(
    (song: Song) => {
      const isYt = song.audioSourceType === 'url' && Boolean(extractYouTubeId(song.audioUrl));
      if (
        song.id === currentSongIdRef.current &&
        isPlayingRef.current &&
        (!isYt || Boolean(ytVideoIdRef.current))
      ) {
        handleTogglePlay();
      } else {
        void playSong(song, 0);
      }
    },
    [handleTogglePlay, playSong],
  );

  const handleSeek = (sec: number) => {
    setCurrentTime(sec);
    if (activeModeRef.current === 'youtube') {
      ytPlayerRef.current?.seekTo(sec);
    } else if (activeModeRef.current === 'preset') {
      presetPlayerRef.current?.seek(sec);
    } else if (htmlAudioRef.current) {
      htmlAudioRef.current.currentTime = sec;
    }
  };

  const handleVolumeChange = (vol: number) => {
    setVolume(vol);
    ytPlayerRef.current?.setVolume(vol);
    presetPlayerRef.current?.setVolume(vol);
    if (htmlAudioRef.current) {
      htmlAudioRef.current.volume = vol;
    }
  };

  const getVisualizerLevels = useCallback(() => {
    if (activeModeRef.current === 'preset' && presetPlayerRef.current) {
      return presetPlayerRef.current.getLevels();
    }
    const t = Date.now() / 160;
    return Array.from({ length: 24 }, (_, i) =>
      isPlaying ? 0.28 + Math.abs(Math.sin(t + i * 0.55)) * 0.68 : 0.14,
    );
  }, [isPlaying]);

  const handleDownload = useCallback(async (song: Song) => {
    setDownloadingId(song.id);
    showToast(`Preparing "${song.title}" for download...`);
    try {
      const slug = song.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      let blob: Blob | null = null;
      let ext = 'wav';

      if (song.audioSourceType === 'local') {
        blob = await getLocalAudioBlob(song.id);
        ext = blob?.type.includes('mpeg') ? 'mp3' : 'audio';
      } else if (song.audioSourceType === 'url' && song.audioUrl) {
        if (extractYouTubeId(song.audioUrl)) {
          showToast('This full song streams inside RM. Use Instagram Post for a shareable card.');
          return;
        }
        try {
          const res = await fetch(song.audioUrl);
          if (res.ok) {
            blob = await res.blob();
            ext = song.audioUrl.toLowerCase().includes('.m4a')
              ? 'm4a'
              : song.audioUrl.toLowerCase().endsWith('.mp3')
              ? 'mp3'
              : 'wav';
          }
        } catch {
          // Cross-origin audio host blocked fetch — fall through to direct anchor download
        }
        if (!blob) {
          const a = document.createElement('a');
          a.href = song.audioUrl;
          a.download = `${slug}.m4a`;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          document.body.appendChild(a);
          a.click();
          a.remove();
          void incrementCounter(song, 'downloadsCount');
          showToast(`Opened audio download for "${song.title}"`);
          return;
        }
      } else {
        blob = await renderPresetToWavBlob(song.audioPreset, song.durationSec, song.bpm);
        ext = 'wav';
      }

      if (!blob) {
        showToast('Could not download this audio file.');
        return;
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${slug}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      void incrementCounter(song, 'downloadsCount');
      showToast(`Downloaded "${song.title}.${ext}"`);
    } catch {
      showToast('Download failed. Please try again.');
    } finally {
      setDownloadingId(null);
    }
  }, [incrementCounter, showToast]);

  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  const handleToggleFavorite = useCallback(async (song: Song) => {
    const exists = favoriteSet.has(song.id);
    const next = exists
      ? favoriteIds.filter((id) => id !== song.id)
      : [...favoriteIds, song.id];
    setFavoriteIds(next);
    saveFavorites(next);

    if (user && user.emailVerified && db) {
      const firestore = db;
      const favRef = doc(firestore, `users/${user.uid}/savedSongs/${song.id}`);
      try {
        if (exists) {
          await deleteDoc(favRef);
        } else {
          await setDoc(favRef, {
            songId: song.id,
            title: song.title.slice(0, 120),
            artist: song.artist.slice(0, 80),
            createdAt: serverTimestamp(),
          });
        }
      } catch (err) {
        logFirestoreError(err, OperationType.WRITE, `users/${user.uid}/savedSongs/${song.id}`);
      }

      if (song.origin === 'cloud') {
        try {
          await updateDoc(doc(firestore, 'songs', song.id), {
            likesCount: increment(exists ? -1 : 1),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          logFirestoreError(err, OperationType.UPDATE, `songs/${song.id}`);
        }
      } else {
        bumpEngagementBoost(song.id, 'likesCount', exists ? -1 : 1);
      }
    } else if (song.origin !== 'local') {
      bumpEngagementBoost(song.id, 'likesCount', exists ? -1 : 1);
    }
    showToast(exists ? `Removed "${song.title}" from favorites` : `Saved "${song.title}" to favorites`);
  }, [favoriteSet, favoriteIds, user, bumpEngagementBoost, showToast]);

  const handleCreateSong = async (
    payload: Omit<Song, 'createdAtMs' | 'likesCount' | 'playsCount' | 'sharesCount' | 'downloadsCount'>,
    options: { saveMode: 'cloud' | 'local'; localFile?: File | null },
  ) => {
    if (options.saveMode === 'local') {
      if (options.localFile) {
        await saveLocalAudioBlob(payload.id, options.localFile);
      }
      const newSong: Song = {
        ...payload,
        origin: 'local',
        likesCount: 0,
        playsCount: 0,
        sharesCount: 0,
        downloadsCount: 0,
        createdAtMs: Date.now(),
      };
      const updated = [newSong, ...localSongs];
      setLocalSongs(updated);
      saveLocalSongs(updated);
      setCurrentSongId(newSong.id);
      setStudioSongId(newSong.id);
      showToast(`Added "${newSong.title}" to your device`);
      void playSong(newSong, 0);
      return;
    }

    if (!user) throw new Error('Please sign in with Google first.');
    if (!db) throw new Error('Cloud library is temporarily unavailable. Save to this device instead.');
    const docPath = `songs/${payload.id}`;
    try {
      await setDoc(doc(db, 'songs', payload.id), {
        id: payload.id,
        title: payload.title,
        artist: payload.artist,
        category: payload.category,
        mood: payload.mood,
        bpm: payload.bpm,
        durationSec: payload.durationSec,
        hookLine: payload.hookLine,
        hashtags: payload.hashtags,
        coverUrl: payload.coverUrl,
        coverTheme: payload.coverTheme,
        audioSourceType: payload.audioSourceType === 'url' ? 'url' : 'preset',
        audioPreset: payload.audioPreset,
        audioUrl: payload.audioUrl,
        ownerId: user.uid,
        ownerName: payload.ownerName,
        likesCount: 0,
        playsCount: 0,
        sharesCount: 0,
        downloadsCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(`Published "${payload.title}" to Trinding Song App`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, docPath);
    }
  };

  const handleDeleteSong = useCallback(async (song: Song) => {
    if (song.origin === 'local') {
      await deleteLocalAudioBlob(song.id).catch(() => undefined);
      setLocalSongs((prev) => {
        const next = prev.filter((s) => s.id !== song.id);
        saveLocalSongs(next);
        return next;
      });
      showToast(`Removed "${song.title}"`);
      return;
    }
    if (song.origin === 'cloud' && user && song.ownerId === user.uid && db) {
      try {
        await deleteDoc(doc(db, 'songs', song.id));
        showToast(`Deleted "${song.title}"`);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `songs/${song.id}`);
      }
    }
  }, [user, showToast]);

  const handleAttachAudioFile = useCallback(
    async (song: Song, file: File) => {
      try {
        await saveLocalAudioBlob(song.id, file);
        let measuredDuration = song.durationSec;
        await new Promise<void>((resolve) => {
          const url = URL.createObjectURL(file);
          const probe = new Audio();
          probe.src = url;
          probe.onloadedmetadata = () => {
            if (Number.isFinite(probe.duration) && probe.duration > 0) {
              measuredDuration = Math.max(10, Math.min(600, Math.round(probe.duration)));
            }
            URL.revokeObjectURL(url);
            resolve();
          };
          probe.onerror = () => {
            URL.revokeObjectURL(url);
            resolve();
          };
        });

        setAudioOverrides((prev) => {
          const next = { ...prev, [song.id]: { durationSec: measuredDuration } };
          saveAudioOverrides(next);
          return next;
        });

        const updatedSong: Song = {
          ...song,
          audioSourceType: 'local',
          durationSec: measuredDuration,
        };
        showToast(`Attached MP3 to "${song.title}"`);
        void playSong(updatedSong, 0);
      } catch {
        showToast('Could not attach MP3 file.');
      }
    },
    [playSong, showToast],
  );

  const handleSignIn = async () => {
    try {
      const signedIn = await signInWithGoogle();
      showToast(`Signed in as ${signedIn.displayName || 'Creator'}`);
    } catch {
      showToast('Sign-in cancelled.');
    }
  };

  const SINGER_FILTERS = useMemo(
    () => [
      { label: 'All Singers', match: 'All' },
      { label: 'Khesari Lal', match: 'khesari' },
      { label: 'Sanjay Yaduvanshi', match: 'sanjay yaduvanshi' },
      { label: 'Pawan Singh', match: 'pawan' },
      { label: 'Tuntun Yadav', match: 'tuntun' },
      { label: 'Neelkamal', match: 'neelkamal' },
      { label: 'Kallu', match: 'kallu' },
      { label: 'Akshara Singh', match: 'akshara' },
      { label: 'Pramod Premi', match: 'pramod premi' },
      { label: 'Ritesh Pandey', match: 'ritesh' },
      { label: 'Shilpi Raj', match: 'shilpi' },
      { label: 'Samar Singh', match: 'samar' },
      { label: 'Nirahua', match: 'nirahua' },
      { label: 'Ankush Raja', match: 'ankush' },
    ],
    [],
  );

  // Precompute normalized search strings once per catalog update for instant typing
  const searchIndexMap = useMemo(() => {
    const map = new Map<string, { hay: string; title: string; artist: string }>();
    for (const s of allSongs) {
      const title = normalizeSearchText(s.title);
      const artist = normalizeSearchText(s.artist);
      map.set(s.id, {
        title,
        artist,
        hay: `${title} ${artist} ${normalizeSearchText(`${s.category} ${s.mood} ${s.hookLine} ${s.hashtags}`)}`,
      });
    }
    return map;
  }, [allSongs]);

  const internationalCount = useMemo(
    () => liveSongs.filter((s) => s.ownerId === 'live-global-chart').length,
    [liveSongs],
  );

  // Filtered & sorted list (trending tracks always ranked highest; phonetic Hinglish search supported)
  const filteredSongs = useMemo(() => {
    const rawQ = deferredSearchQuery.trim().toLowerCase();
    const normQ = normalizeSearchText(rawQ);
    const tokens = normQ ? normQ.split(' ').filter(Boolean) : [];

    let list = allSongs.filter((song) => {
      if (tokens.length === 0) {
        if (selectedCategory === '2026–2027 Hits') {
          if (!is2026Or2027Song(song)) return false;
        } else if (selectedCategory === 'International') {
          if (song.ownerId !== 'live-global-chart') return false;
        } else if (selectedCategory === 'Live Chart') {
          if (song.ownerId !== 'live-india-chart' && song.ownerId !== 'live-global-chart') {
            return false;
          }
        } else if (selectedCategory !== 'All' && song.category !== selectedCategory) {
          return false;
        }
        if (selectedSinger !== 'All') {
          const idx = searchIndexMap.get(song.id);
          if (!idx?.artist.includes(selectedSinger)) return false;
        }
        return true;
      }
      const idx = searchIndexMap.get(song.id);
      const hay = idx?.hay || '';
      return tokens.every((tok) => hay.includes(tok));
    });

    if (normQ) {
      const rank = (s: Song) => {
        const idx = searchIndexMap.get(s.id);
        const title = idx?.title || '';
        const artist = idx?.artist || '';
        if (title === normQ) return 0;
        if (title.startsWith(normQ)) return 1;
        if (title.includes(normQ)) return 2;
        if (artist.startsWith(normQ)) return 3;
        if (artist.includes(normQ)) return 4;
        return 5;
      };
      list = [...list].sort(
        (a, b) => rank(a) - rank(b) || getTrendingScore(b) - getTrendingScore(a),
      );
      return list;
    }

    if (sortBy === 'newest') {
      list = [...list].sort((a, b) => b.createdAtMs - a.createdAtMs);
    } else if (sortBy === 'downloads') {
      list = [...list].sort((a, b) => b.downloadsCount - a.downloadsCount);
    } else {
      list = [...list].sort((a, b) => getTrendingScore(b) - getTrendingScore(a));
    }
    return list;
  }, [allSongs, searchIndexMap, selectedCategory, selectedSinger, deferredSearchQuery, sortBy]);

  const visibleSongs = useMemo(
    () =>
      deferredSearchQuery.trim()
        ? filteredSongs.slice(0, 60)
        : filteredSongs.slice(0, visibleCount),
    [filteredSongs, deferredSearchQuery, visibleCount],
  );

  const hasMoreSongs = !deferredSearchQuery.trim() && filteredSongs.length > visibleCount;

  const myAddedSongs = useMemo(
    () =>
      allSongs.filter(
        (s) => s.origin === 'local' || (user && s.origin === 'cloud' && s.ownerId === user.uid),
      ),
    [allSongs, user],
  );

  const favoriteSongs = useMemo(
    () => allSongs.filter((s) => favoriteSet.has(s.id)),
    [allSongs, favoriteSet],
  );

  const featuredSong = filteredSongs[0] || allSongs[0] || TOP_INITIAL_SONG;

  const handlePlayQueueNext = useCallback(() => {
    const queue = filteredSongs.length > 0 ? filteredSongs : allSongs;
    const idx = queue.findIndex((s) => s.id === currentSongIdRef.current);
    const next = queue[(idx + 1) % queue.length];
    if (next) void playSong(next, 0);
  }, [filteredSongs, allSongs, playSong]);

  const handlePlayQueuePrev = useCallback(() => {
    const queue = filteredSongs.length > 0 ? filteredSongs : allSongs;
    const idx = queue.findIndex((s) => s.id === currentSongIdRef.current);
    const prev = queue[(idx - 1 + queue.length) % queue.length];
    if (prev) void playSong(prev, 0);
  }, [filteredSongs, allSongs, playSong]);

  const handleOpenInstagram = useCallback((s: Song) => setInstagramSong(s), []);
  const handleOpenShare = useCallback((s: Song) => setShareSong(s), []);
  const handleDownloadCb = useCallback(
    (s: Song) => {
      void handleDownload(s);
    },
    [handleDownload],
  );
  const handleAttachAudioCb = useCallback(
    (s: Song, file: File) => {
      void handleAttachAudioFile(s, file);
    },
    [handleAttachAudioFile],
  );
  const handleDeleteCb = useCallback(
    (s: Song) => {
      void handleDeleteSong(s);
    },
    [handleDeleteSong],
  );
  const handleFavCb = useCallback(
    (s: Song) => {
      void handleToggleFavorite(s);
    },
    [handleToggleFavorite],
  );

  const showTrendingMarkers =
    activeTab === 'trending' &&
    sortBy === 'trending' &&
    !searchQuery.trim() &&
    selectedCategory === 'All' &&
    selectedSinger === 'All';

  const renderSongRow = (song: Song, index: number, showDelete = false) => {
    const isActive = currentSongId === song.id;
    const canDelete =
      showDelete &&
      (song.origin === 'local' || (user && song.origin === 'cloud' && song.ownerId === user.uid));

    return (
      <SongRow
        key={song.id}
        song={song}
        index={index}
        isActive={isActive}
        isPlaying={isActive && isPlaying}
        isFav={favoriteSet.has(song.id)}
        isDownloading={downloadingId === song.id}
        showTrendingRank={showTrendingMarkers && index < 5}
        canDelete={Boolean(canDelete)}
        onPlay={handleSongRowPlay}
        onToggleFavorite={handleFavCb}
        onOpenInstagram={handleOpenInstagram}
        onShare={handleOpenShare}
        onDownload={handleDownloadCb}
        onAttachAudio={handleAttachAudioCb}
        onDelete={handleDeleteCb}
      />
    );
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-[#0E0E10] text-[#F4F4F5] flex flex-col">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenAdd={() => setShowAddModal(true)}
      />

      <main className="flex-1 max-w-7xl w-full overflow-x-clip mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-44 md:pb-32">
        {/* Inline Video Screen on Trending tab (replaces "All Trending Songs" banner); docks smoothly on other tabs */}
        <YouTubePlayerModal
          ref={ytPlayerRef}
          song={ytSong}
          videoId={ytVideoId}
          playNonce={playNonce}
          volume={volume}
          inlineMode={activeTab === 'trending'}
          featuredSong={currentSong || featuredSong}
          heroImageUrl={HERO_STUDIO_IMAGE}
          onPlayFeatured={() => {
            const target = filteredSongs[0] || currentSong || featuredSong;
            if (target) void playSong(target, 0);
          }}
          onPlayStateChange={(playing) => {
            if (activeModeRef.current === 'youtube') {
              setIsPlaying(playing);
            }
          }}
          onTimeUpdate={(t, d) => {
            if (activeModeRef.current === 'youtube') {
              setCurrentTime(t);
              if (d > 0) setDuration(d);
            }
          }}
          onEnded={() => {
            if (isLoopingRef.current && ytSong) {
              setPlayNonce((n) => n + 1);
            } else {
              handlePlayQueueNext();
            }
          }}
          onSkipPrev={handlePlayQueuePrev}
          onSkipNext={handlePlayQueueNext}
          onClose={() => {
            setYtSong(null);
            setYtVideoId(null);
            if (activeModeRef.current === 'youtube') {
              setIsPlaying(false);
            }
          }}
        />

        {/* TRENDING TAB — One-Place Unified Trending Song List */}
        {activeTab === 'trending' && (
          <div className="space-y-5">
            {/* Compact Action Strip directly below the Video Screen */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const first = filteredSongs[0] || featuredSong;
                  if (first) void playSong(first, 0);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#FF4D2D] hover:bg-[#e54325] text-white text-sm font-semibold transition-colors cursor-pointer min-h-[42px] whitespace-nowrap"
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4" fill="currentColor" />
                ) : (
                  <Play className="w-4 h-4" fill="currentColor" />
                )}
                <span>{isPlaying ? 'Now Playing' : 'Play All'}</span>
              </button>

              <button
                type="button"
                onClick={() => void handleSyncLiveTrending(true)}
                disabled={syncingLive}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/15 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer min-h-[42px] whitespace-nowrap"
              >
                <RefreshCw className={`w-4 h-4 ${syncingLive ? 'animate-spin' : ''}`} />
                <span>{syncingLive ? 'Syncing...' : 'Sync Live'}</span>
              </button>

              <button
                type="button"
                onClick={() => setInstagramSong(currentSong || featuredSong)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-sm font-semibold transition-colors cursor-pointer min-h-[42px] whitespace-nowrap"
              >
                <Instagram className="w-4 h-4" />
                <span>Instagram Post</span>
              </button>

              <button
                type="button"
                onClick={() => setShareAppOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0088FF] hover:bg-[#0073E6] text-white text-sm font-semibold transition-colors cursor-pointer min-h-[42px] whitespace-nowrap"
              >
                <Globe2 className="w-4 h-4" />
                <span>Spread Worldwide</span>
              </button>
            </div>

            {/* Optional Sponsored Promotion / UPI Support Strip (only shows once configured) */}
            <SponsorBanner
              config={monetizeConfig}
              onOpenEarn={() => setActiveTab('earn')}
            />

            {/* Prominent Instant Search Box */}
            <div className="relative">
              <Search className="w-5 h-5 text-[#A1A1AA] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search any song or singer name..."
                aria-label="Search any song or singer"
                className="w-full bg-[#16161A] border border-white/15 focus:border-[#FF4D2D] rounded-xl pl-12 pr-12 py-3.5 text-sm sm:text-base text-white placeholder:text-[#71717A] outline-none transition-colors shadow-lg shadow-black/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#A1A1AA] hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* One-tap Category Filter & Sort Row */}
            <div className="space-y-2.5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  {(['All', '2026–2027 Hits', 'International', 'Live Chart', ...SONG_CATEGORIES] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat);
                        setSelectedSinger('All');
                      }}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] ${
                        selectedCategory === cat && selectedSinger === 'All'
                          ? 'bg-[#F4F4F5] text-[#0E0E10]'
                          : 'bg-[#16161A] text-[#A1A1AA] hover:text-white border border-white/[0.06]'
                      }`}
                    >
                      {cat === 'All'
                        ? `All (${allSongs.length})`
                        : cat === 'Live Chart'
                        ? `Live Chart (${liveSongs.length})`
                        : cat === 'International'
                        ? `International (${internationalCount})`
                        : cat}
                    </button>
                  ))}
                </div>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'trending' | 'newest' | 'downloads')}
                  aria-label="Sort trending list"
                  className="bg-[#16161A] border border-white/10 rounded-lg px-3 py-2 text-xs font-medium text-[#F4F4F5] outline-none shrink-0 self-start md:self-auto"
                >
                  <option value="trending">Most Trending</option>
                  <option value="newest">Newest Added</option>
                  <option value="downloads">Most Downloaded</option>
                </select>
              </div>

              {/* One-tap Singer Filter Strip */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {SINGER_FILTERS.map((singer) => (
                  <button
                    key={singer.match}
                    type="button"
                    onClick={() => {
                      setSelectedSinger(singer.match);
                      if (singer.match !== 'All') setSelectedCategory('All');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[34px] ${
                      selectedSinger === singer.match
                        ? 'bg-[#FF4D2D] text-white'
                        : 'bg-[#16161A] text-[#D4D4D8] hover:text-white border border-white/[0.08]'
                    }`}
                  >
                    {singer.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Unified All-in-One Trending List */}
            <section className="bg-[#16161A] border border-white/[0.07] rounded-2xl overflow-hidden">
              {visibleSongs.length > 0 ? (
                <>
                  {visibleSongs.map((song, idx) => renderSongRow(song, idx, true))}
                  {hasMoreSongs && (
                    <div className="p-4 flex justify-center border-t border-white/[0.06]">
                      <button
                        type="button"
                        onClick={() => setVisibleCount((prev) => prev + LIST_BATCH_SIZE)}
                        className="px-6 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-sm font-semibold text-white transition-colors cursor-pointer min-h-[42px]"
                      >
                        Load More Songs ({filteredSongs.length - visibleCount} remaining)
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="p-10 text-center">
                  <p className="text-sm text-[#A1A1AA] mb-4">
                    {searchQuery
                      ? `No song found matching "${searchQuery}".`
                      : 'No songs in this category yet.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('All');
                      setSelectedSinger('All');
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#FF4D2D] text-white text-sm font-semibold cursor-pointer"
                  >
                    Show All Trending Songs
                  </button>
                </div>
              )}
            </section>
          </div>
        )}

        {/* LIBRARY TAB */}
        {activeTab === 'library' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h1 className="font-display text-3xl font-bold text-[#F4F4F5]">Song Library</h1>
                <p className="text-sm text-[#A1A1AA] mt-1">
                  Search, sort, download audio, and share your favorite trending tracks.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'trending' | 'newest' | 'downloads')}
                  aria-label="Sort songs"
                  className="bg-[#16161A] border border-white/10 rounded-lg px-3.5 py-2.5 text-sm text-white outline-none"
                >
                  <option value="trending">Sort: Trending</option>
                  <option value="newest">Sort: Newest</option>
                  <option value="downloads">Sort: Most Downloaded</option>
                </select>
              </div>
            </div>

            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search songs..."
                className="w-full bg-[#16161A] border border-white/10 focus:border-[#FF4D2D] rounded-lg pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-[#71717A] outline-none"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {(['All', '2026–2027 Hits', 'International', 'Live Chart', ...SONG_CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-[#F4F4F5] text-[#0E0E10]'
                      : 'bg-[#16161A] text-[#A1A1AA] hover:text-white border border-white/[0.06]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="bg-[#16161A] border border-white/[0.07] rounded-2xl overflow-hidden">
              {visibleSongs.map((song, idx) => renderSongRow(song, idx, true))}
              {hasMoreSongs && (
                <div className="p-4 flex justify-center border-t border-white/[0.06]">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + LIST_BATCH_SIZE)}
                    className="px-6 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-sm font-semibold text-white transition-colors cursor-pointer min-h-[42px]"
                  >
                    Load More Songs ({filteredSongs.length - visibleCount} remaining)
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* REEL STUDIO TAB */}
        {activeTab === 'studio' && (
          <div className="bg-[#16161A] border border-white/[0.07] rounded-2xl p-6 sm:p-8 lg:p-10">
            <Suspense fallback={<div className="py-12" />}>
              <InstagramStudioContent
                song={studioSong}
                songs={allSongs}
                onSelectSong={(s) => setStudioSongId(s.id)}
                onDownloadAudio={(s) => void handleDownload(s)}
                onShareTracked={(s) => void incrementCounter(s, 'sharesCount')}
              />
            </Suspense>
          </div>
        )}

        {/* EARN / MONETIZE TAB */}
        {activeTab === 'earn' && (
          ownerLock.enabled && !ownerUnlocked ? (
            <OwnerPinGate
              title="Earn Settings Protected"
              subtitle="Apna UPI ID, WhatsApp promotion aur booking details kholne ke liye Owner PIN daalein."
              pinHash={ownerLock.pinHash}
              onUnlocked={() => setOwnerUnlocked(true)}
            />
          ) : (
            <EarnPanel
              config={monetizeConfig}
              onSave={(next) => {
                setMonetizeConfig(next);
                saveMonetizeConfig(next);
              }}
              onToast={showToast}
            />
          )
        )}

        {/* MY SONGS TAB */}
        {activeTab === 'mine' && (
          ownerLock.enabled && !ownerUnlocked ? (
            <OwnerPinGate
              title="Private Songs & Account Locked"
              subtitle="Apne personal MP3s, favorites aur privacy controls dekhne ke liye Owner PIN daalein."
              pinHash={ownerLock.pinHash}
              onUnlocked={() => setOwnerUnlocked(true)}
            />
          ) : (
          <div className="space-y-10">
            {/* Account strip */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 bg-[#16161A] border border-white/[0.07] rounded-2xl">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-white/[0.08] flex items-center justify-center shrink-0 overflow-hidden">
                  {user?.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'Account'}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <UserIcon className="w-5 h-5 text-[#D4D4D8]" />
                  )}
                </div>
                <div>
                  <h1 className="font-display text-xl font-semibold text-white">
                    {user ? user.displayName || 'Creator Account' : 'Guest Listener'}
                  </h1>
                  <p className="text-sm text-[#A1A1AA]">
                    {user
                      ? 'Your cloud songs sync across all devices.'
                      : 'Sign in with Google to publish songs so friends can discover them.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <InstallAppButton variant="subtle" />
                {user ? (
                  <button
                    type="button"
                    onClick={() => void signOutUser()}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-sm font-medium text-white cursor-pointer whitespace-nowrap min-h-[42px]"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleSignIn()}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#F4F4F5] hover:bg-white text-[#0E0E10] text-sm font-semibold cursor-pointer whitespace-nowrap min-h-[42px]"
                  >
                    <span>Sign in with Google</span>
                  </button>
                )}
              </div>
            </div>

            <OwnerSecurityPanel
              lockState={ownerLock}
              onUpdateLock={(next) => {
                setOwnerLock(next);
                setOwnerUnlocked(next.enabled ? true : false);
              }}
              onLockNow={() => {
                setOwnerSessionUnlocked(false);
                setOwnerUnlocked(false);
                showToast('Owner area locked!');
              }}
              onToast={showToast}
            />

            {/* Songs You Added */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-2xl font-semibold text-[#F4F4F5]">
                  Songs You Added ({myAddedSongs.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#FF8C73] hover:text-[#FF4D2D] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Song</span>
                </button>
              </div>
              <div className="bg-[#16161A] border border-white/[0.07] rounded-2xl overflow-hidden">
                {myAddedSongs.length > 0 ? (
                  myAddedSongs.map((song, idx) => renderSongRow(song, idx, true))
                ) : (
                  <div className="p-10 text-center">
                    <p className="text-sm text-[#A1A1AA] mb-4">
                      You have not added any songs yet. Add a studio beat, MP3 file, or audio link.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowAddModal(true)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#FF4D2D] text-white text-sm font-semibold cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Your First Song</span>
                    </button>
                  </div>
                )}
              </div>
            </section>

            {/* Saved Favorites */}
            <section>
              <h2 className="font-display text-2xl font-semibold text-[#F4F4F5] mb-4">
                Saved Favorites ({favoriteSongs.length})
              </h2>
              <div className="bg-[#16161A] border border-white/[0.07] rounded-2xl overflow-hidden">
                {favoriteSongs.length > 0 ? (
                  favoriteSongs.map((song, idx) => renderSongRow(song, idx, false))
                ) : (
                  <p className="p-8 text-center text-sm text-[#A1A1AA]">
                    Tap the heart icon on any song to save it here.
                  </p>
                )}
              </div>
            </section>
          </div>
          )
        )}
      </main>

      <PlayerBar
        song={currentSong}
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        volume={volume}
        isLooping={isLooping}
        downloadingId={downloadingId}
        getLevels={getVisualizerLevels}
        onTogglePlay={handleTogglePlay}
        onPrev={handlePlayQueuePrev}
        onNext={handlePlayQueueNext}
        onSeek={handleSeek}
        onVolumeChange={handleVolumeChange}
        onToggleLoop={() => setIsLooping((prev) => !prev)}
        onOpenInstagram={(s) => setInstagramSong(s)}
        onShare={(s) => setShareSong(s)}
        onDownload={(s) => void handleDownload(s)}
        onAttachAudio={(s, file) => void handleAttachAudioFile(s, file)}
      />

      <Suspense fallback={null}>
        {showAddModal && (
          <AddSongModal
            isOpen={showAddModal}
            user={user}
            onClose={() => setShowAddModal(false)}
            onSignIn={handleSignIn}
            onCreateSong={handleCreateSong}
          />
        )}

        {(shareSong || shareAppOpen) && (
          <ShareModal
            song={shareSong}
            appMode={shareAppOpen}
            onClose={() => {
              setShareSong(null);
              setShareAppOpen(false);
            }}
            onShareTracked={(s) => void incrementCounter(s, 'sharesCount')}
            onOpenInstagram={(s) => setInstagramSong(s)}
          />
        )}

        {instagramSong && (
          <InstagramStudioModal
            song={instagramSong}
            songs={allSongs}
            onSelectSong={(s) => setInstagramSong(s)}
            onClose={() => setInstagramSong(null)}
            onDownloadAudio={(s) => void handleDownload(s)}
            onShareTracked={(s) => void incrementCounter(s, 'sharesCount')}
          />
        )}
      </Suspense>

      <QrAutoInstallPrompt />
      <OfflineIndicator />

      {/* Lightweight toast notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-[#27272A] border border-white/15 text-white text-sm font-medium px-4 py-2.5 rounded-xl shadow-xl shadow-black/40 whitespace-nowrap max-w-[90vw] truncate"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <TrindingSongAppInner />
    </ErrorBoundary>
  );
}
