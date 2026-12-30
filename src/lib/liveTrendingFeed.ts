 import type { CoverThemeId, Song } from '../types/song';

interface ItunesFeedLink {
  attributes?: {
    type?: string;
    href?: string;
    rel?: string;
  };
}

interface ItunesFeedImage {
  label: string;
  attributes?: {
    height?: string;
  };
}

interface ItunesFeedEntry {
  id?: {
    attributes?: {
      'im:id'?: string;
    };
  };
  'im:name'?: { label?: string };
  'im:artist'?: { label?: string };
  'im:image'?: ItunesFeedImage[];
  category?: {
    attributes?: {
      label?: string;
    };
  };
  link?: ItunesFeedLink[] | ItunesFeedLink;
}

interface ItunesRssResponse {
  feed?: {
    entry?: ItunesFeedEntry[];
  };
}

export type ChartCountryCode = 'in' | 'us' | 'gb' | 'ae';

interface CountryChartMeta {
  code: ChartCountryCode;
  label: string;
  ownerId: string;
  ownerName: string;
  limit: number;
  genreId?: number;
  basePlays: number;
  baseLikes: number;
}

const INTERNATIONAL_CHARTS: CountryChartMeta[] = [
  {
    code: 'in',
    label: 'India Chart',
    ownerId: 'live-india-chart',
    ownerName: 'Live India Chart',
    limit: 40,
    basePlays: 70000,
    baseLikes: 7600,
  },
  {
    code: 'in',
    label: 'India Viral Pop',
    ownerId: 'live-india-chart',
    ownerName: 'Live India Viral Pop',
    limit: 15,
    genreId: 14,
    basePlays: 68200,
    baseLikes: 7350,
  },
  {
    code: 'in',
    label: 'Indian Hits',
    ownerId: 'live-india-chart',
    ownerName: 'Live Indian Hits',
    limit: 20,
    genreId: 1262,
    basePlays: 66800,
    baseLikes: 7150,
  },
  {
    code: 'us',
    label: 'USA Global',
    ownerId: 'live-global-chart',
    ownerName: 'Global US Chart',
    limit: 15,
    basePlays: 63000,
    baseLikes: 6700,
  },
  {
    code: 'gb',
    label: 'UK Chart',
    ownerId: 'live-global-chart',
    ownerName: 'UK Top Chart',
    limit: 10,
    basePlays: 56000,
    baseLikes: 5800,
  },
  {
    code: 'ae',
    label: 'Middle East / UAE',
    ownerId: 'live-global-chart',
    ownerName: 'UAE Global Chart',
    limit: 10,
    basePlays: 52000,
    baseLikes: 5400,
  },
];

interface ItunesSearchResultItem {
  trackId?: number;
  trackName?: string;
  artistName?: string;
  primaryGenreName?: string;
  artworkUrl100?: string;
  previewUrl?: string;
  releaseDate?: string;
}

interface ItunesSearchResponse {
  results?: ItunesSearchResultItem[];
}

interface LatestSearchFeed {
  id: string;
  term: string;
  label: string;
  category: Song['category'];
  limit: number;
  basePlays: number;
  baseLikes: number;
}

export function getTodayDayKey(now = Date.now()): string {
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const MAX_RECENT_AGE_MS = 1000 * 60 * 60 * 24 * 540;

function buildLatestReleaseFeeds(now: number): LatestSearchFeed[] {
  const year = new Date(now).getFullYear();
  return [
    {
      id: 'pawan-singh-new',
      term: 'Pawan Singh',
      label: 'Pawan Singh New',
      category: 'Bhojpuri',
      limit: 15,
      basePlays: 68600,
      baseLikes: 7400,
    },
    {
      id: 'khesari-new',
      term: 'Khesari Lal Yadav',
      label: 'Khesari Lal New',
      category: 'Bhojpuri',
      limit: 15,
      basePlays: 68400,
      baseLikes: 7350,
    },
    {
      id: 'shilpi-raj-new',
      term: 'Shilpi Raj',
      label: 'Shilpi Raj New',
      category: 'Bhojpuri',
      limit: 15,
      basePlays: 68000,
      baseLikes: 7300,
    },
    {
      id: 'pramod-premi-new',
      term: 'Pramod Premi Yadav',
      label: 'Bhojpuri Viral',
      category: 'Bhojpuri',
      limit: 10,
      basePlays: 66800,
      baseLikes: 7150,
    },
    {
      id: 'arijit-hindi-new',
      term: 'Arijit Singh',
      label: 'Hindi Trending',
      category: 'Desi Pop',
      limit: 15,
      basePlays: 67800,
      baseLikes: 7260,
    },
    {
      id: 'anuv-jasmine-new',
      term: 'Jasmine Sandlas',
      label: 'IG Reel Viral',
      category: 'Party Mix',
      limit: 12,
      basePlays: 67400,
      baseLikes: 7200,
    },
    {
      id: 'karan-aujla-new',
      term: 'Karan Aujla',
      label: 'Punjabi Viral',
      category: 'Punjabi Beat',
      limit: 15,
      basePlays: 67200,
      baseLikes: 7180,
    },
    {
      id: 'diljit-new',
      term: 'Diljit Dosanjh',
      label: 'Diljit Viral',
      category: 'Punjabi Beat',
      limit: 12,
      basePlays: 66500,
      baseLikes: 7100,
    },
    {
      id: 'bhojpuri-latest',
      term: `bhojpuri ${year}`,
      label: 'Latest Bhojpuri',
      category: 'Bhojpuri',
      limit: 15,
      basePlays: 65800,
      baseLikes: 7000,
    },
    {
      id: 'haryanvi-latest',
      term: 'Sapna Choudhary',
      label: 'Haryanvi New',
      category: 'Desi Pop',
      limit: 10,
      basePlays: 64500,
      baseLikes: 6850,
    },
  ];
}

const MAX_RETAINED_LIVE_SONGS = 220;

const COVER_THEMES: CoverThemeId[] = [
  'indigo',
  'slate',
  'vermilion',
  'amber',
  'emerald',
  'espresso',
];

const CACHE_KEY = 'trinding_song_app_live_chart_v7';
const CACHE_TTL_MS = 1000 * 60 * 15;
const FAILURE_BACKOFF_MS = 1000 * 30;

export interface LiveFeedResult {
  songs: Song[];
  fetchedAt: number;
  fromCache: boolean;
  dayKey: string;
  addedCount: number;
}

let inFlightFetch: Promise<LiveFeedResult> | null = null;
let lastFailedAt = 0;

interface CachedChart {
  fetchedAt: number;
  dayKey?: string;
  songs: Song[];
}

function isValidCachedSong(item: unknown): item is Song {
  if (!item || typeof item !== 'object') return false;
  const s = item as Record<string, unknown>;
  return (
    typeof s.id === 'string' &&
    s.id.length > 0 &&
    typeof s.title === 'string' &&
    typeof s.artist === 'string' &&
    typeof s.audioUrl === 'string'
  );
}

function readCache(): CachedChart | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedChart;
    if (!parsed || !Array.isArray(parsed.songs)) return null;
    const clean = parsed.songs.filter(isValidCachedSong);
    if (clean.length === 0) return null;
    return {
      fetchedAt: Number(parsed.fetchedAt) || 0,
      dayKey: typeof parsed.dayKey === 'string' ? parsed.dayKey : undefined,
      songs: clean,
    };
  } catch {
    return null;
  }
}

function writeCache(songs: Song[], dayKey: string) {
  try {
    const payload: CachedChart = {
      fetchedAt: Date.now(),
      dayKey,
      songs,
    };
    localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota
  }
}

function mapCategory(rawGenre: string): Song['category'] {
  const g = rawGenre.toLowerCase();
  if (g.includes('bhojpuri')) return 'Bhojpuri';
  if (g.includes('punjabi')) return 'Punjabi Beat';
  if (g.includes('acoustic') || g.includes('folk') || g.includes('singer') || g.includes('country')) {
    return 'Acoustic';
  }
  if (g.includes('dance') || g.includes('electronic') || g.includes('hip-hop') || g.includes('rap')) {
    return 'Party Mix';
  }
  if (g.includes('r&b') || g.includes('soul') || g.includes('chill')) {
    return 'Late Night';
  }
  if (g.includes('bollywood') || g.includes('indian') || g.includes('pop')) return 'Desi Pop';
  return 'Party Mix';
}

function upgradeArtworkUrl(images?: ItunesFeedImage[]): string {
  if (!Array.isArray(images) || images.length === 0) return '';
  const best = images[images.length - 1]?.label || images[0]?.label || '';
  if (!best) return '';
  return best.replace(/\/\d+x\d+bb\./, '/400x400bb.');
}

function extractPreviewUrl(linkField?: ItunesFeedLink[] | ItunesFeedLink): string {
  const links = Array.isArray(linkField) ? linkField : linkField ? [linkField] : [];
  for (const item of links) {
    const type = item?.attributes?.type || '';
    const href = item?.attributes?.href || '';
    if (href && (type.startsWith('audio') || href.endsWith('.m4a') || href.endsWith('.mp3'))) {
      return href;
    }
  }
  return '';
}

async function fetchSingleCountryChart(meta: CountryChartMeta, now: number): Promise<Song[]> {
  const genreSegment = meta.genreId ? `/genre=${meta.genreId}` : '';
  const endpoint = `https://itunes.apple.com/${meta.code}/rss/topsongs/limit=${meta.limit}${genreSegment}/json`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(endpoint, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`Chart request failed for ${meta.code} (${res.status})`);
    }
    const data = (await res.json()) as ItunesRssResponse;
    return parseEntries(data, meta, now);
  } finally {
    clearTimeout(timeoutId);
  }
}

function parseEntries(data: ItunesRssResponse, meta: CountryChartMeta, now: number): Song[] {
  const entries = data?.feed?.entry;
  if (!Array.isArray(entries) || entries.length === 0) {
    return [];
  }

  const mapped: Song[] = [];
  entries.forEach((entry, idx) => {
    const rawId = entry.id?.attributes?.['im:id'] || `idx-${idx}`;
    const title = (entry['im:name']?.label || '').trim();
    const artist = (entry['im:artist']?.label || 'Trending Artist').trim();
    const previewUrl = extractPreviewUrl(entry.link);
    if (!title || !previewUrl) return;

    const genre = entry.category?.attributes?.label || 'Global Pop';
    const coverUrl = upgradeArtworkUrl(entry['im:image']);
    const regionTag = meta.code === 'in' ? 'TrendingIndia' : `Global${meta.code.toUpperCase()}`;

    const genreSuffix = meta.genreId ? `-g${meta.genreId}` : '';
    mapped.push({
      id: `live-${meta.code}${genreSuffix}-${rawId}`,
      title: title.slice(0, 120),
      artist: artist.slice(0, 80),
      category: mapCategory(genre),
      mood: `${meta.label} #${idx + 1}`,
      bpm: 114,
      durationSec: 30,
      hookLine: `${meta.label} #${idx + 1} — stream inside RM or share globally across social media.`,
      hashtags: `#${regionTag} #InternationalTrending #ViralAudio #${title.replace(/[^a-zA-Z0-9]/g, '').slice(0, 24)} #RMApp`,
      coverUrl,
      coverTheme: COVER_THEMES[idx % COVER_THEMES.length],
      audioSourceType: 'url',
      audioPreset: 'neon-pop',
      audioUrl: previewUrl,
      ownerId: meta.ownerId,
      ownerName: meta.ownerName,
      likesCount: Math.max(400, meta.baseLikes - idx * 170),
      playsCount: Math.max(3200, meta.basePlays - idx * 1500),
      sharesCount: Math.max(200, 2700 - idx * 100),
      downloadsCount: Math.max(220, 3100 - idx * 110),
      createdAtMs: now - idx * 60000 - (meta.code === 'in' ? 0 : 10000),
      origin: 'curated',
    });
  });

  return mapped;
}

async function fetchLatestReleaseFeed(feed: LatestSearchFeed, now: number): Promise<Song[]> {
  const endpoint = `https://itunes.apple.com/search?term=${encodeURIComponent(feed.term)}&country=in&media=music&entity=song&limit=${feed.limit}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(endpoint, { signal: controller.signal });
    if (!res.ok) return [];
    const data = (await res.json()) as ItunesSearchResponse;
    const items = Array.isArray(data.results) ? data.results : [];
    const sorted = [...items]
      .filter((item) => {
        if (!item.releaseDate) return false;
        const ms = Date.parse(item.releaseDate);
        return Number.isFinite(ms) && now - ms <= MAX_RECENT_AGE_MS;
      })
      .sort((a, b) => {
        const ta = a.releaseDate ? Date.parse(a.releaseDate) || 0 : 0;
        const tb = b.releaseDate ? Date.parse(b.releaseDate) || 0 : 0;
        return tb - ta;
      })
      .slice(0, 6);

    const mapped: Song[] = [];
    sorted.forEach((item, idx) => {
      const title = (item.trackName || '').trim();
      const artist = (item.artistName || 'Trending Artist').trim();
      const previewUrl = (item.previewUrl || '').trim();
      if (!title || !previewUrl) return;
      const rawId = String(item.trackId || `s-${idx}`);
      const coverUrl = (item.artworkUrl100 || '').replace(/\/\d+x\d+bb\./, '/400x400bb.');
      const releaseMs = item.releaseDate ? Date.parse(item.releaseDate) || now - idx * 60000 : now - idx * 60000;

      const yearTag = new Date(releaseMs).getFullYear() || new Date().getFullYear();

      mapped.push({
        id: `live-${feed.id}-${rawId}`,
        title: title.slice(0, 120),
        artist: artist.slice(0, 80),
        category: feed.category,
        mood: `${feed.label} · Daily New`,
        bpm: 120,
        durationSec: 30,
        hookLine: `${feed.label} — har din ka naya trending & viral release seedha RM App mein.`,
        hashtags: `#DailyViral #NewRelease #Trending${yearTag} #${feed.category.replace(/\s+/g, '')} #RMApp`,
        coverUrl,
        coverTheme: COVER_THEMES[idx % COVER_THEMES.length],
        audioSourceType: 'url',
        audioPreset: 'desi-bass',
        audioUrl: previewUrl,
        ownerId: 'live-india-chart',
        ownerName: feed.label,
        likesCount: Math.max(800, feed.baseLikes - idx * 240),
        playsCount: Math.max(6000, feed.basePlays - idx * 2200),
        sharesCount: Math.max(400, 3900 - idx * 140),
        downloadsCount: Math.max(450, 4400 - idx * 160),
        createdAtMs: releaseMs,
        origin: 'curated',
      });
    });
    return mapped;
  } catch {
    return [];
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function fetchLiveIndiaTrendingSongs(
  options: { forceRefresh?: boolean; limit?: number } = {},
): Promise<LiveFeedResult> {
  const { forceRefresh = false } = options;
  const nowCheck = Date.now();
  const todayKey = getTodayDayKey(nowCheck);
  const cached = readCache();
  const isSameDay = cached?.dayKey === todayKey;

  if (
    !forceRefresh &&
    cached &&
    isSameDay &&
    nowCheck - cached.fetchedAt < CACHE_TTL_MS &&
    cached.songs.length > 0
  ) {
    return {
      songs: cached.songs,
      fetchedAt: cached.fetchedAt,
      fromCache: true,
      dayKey: todayKey,
      addedCount: 0,
    };
  }

  if (!forceRefresh && lastFailedAt > 0 && nowCheck - lastFailedAt < FAILURE_BACKOFF_MS) {
    if (cached && cached.songs.length > 0) {
      return {
        songs: cached.songs,
        fetchedAt: cached.fetchedAt,
        fromCache: true,
        dayKey: cached.dayKey || todayKey,
        addedCount: 0,
      };
    }
  }

  if (inFlightFetch) {
    return inFlightFetch;
  }

  const run = async (): Promise<LiveFeedResult> => {
    const now = Date.now();
    const dayKey = getTodayDayKey(now);
    const latestFeeds = buildLatestReleaseFeeds(now);
    const [chartSettled, searchSettled] = await Promise.all([
      Promise.allSettled(INTERNATIONAL_CHARTS.map((meta) => fetchSingleCountryChart(meta, now))),
      Promise.allSettled(latestFeeds.map((feed) => fetchLatestReleaseFeed(feed, now))),
    ]);

    const prevKeySet = new Set<string>(
      (cached?.songs || []).map((s) => `${s.title.toLowerCase()}::${s.artist.toLowerCase()}`),
    );

    const combined: Song[] = [];
    const seenTitleArtist = new Set<string>();
    let addedCount = 0;

    for (const result of [...chartSettled, ...searchSettled]) {
      if (result.status !== 'fulfilled') continue;
      for (const song of result.value) {
        const key = `${song.title.toLowerCase()}::${song.artist.toLowerCase()}`;
        if (!seenTitleArtist.has(key)) {
          seenTitleArtist.add(key);
          if (!prevKeySet.has(key)) {
            addedCount += 1;
          }
          combined.push(song);
        }
      }
    }

    if (combined.length === 0) {
      lastFailedAt = Date.now();
      if (cached && cached.songs.length > 0) {
        return {
          songs: cached.songs,
          fetchedAt: cached.fetchedAt,
          fromCache: true,
          dayKey: cached.dayKey || dayKey,
          addedCount: 0,
        };
      }
      throw new Error('Could not reach live international charts.');
    }

    lastFailedAt = 0;

    if (cached && cached.songs.length > 0) {
      for (const prev of cached.songs) {
        if (combined.length >= MAX_RETAINED_LIVE_SONGS) break;
        const key = `${prev.title.toLowerCase()}::${prev.artist.toLowerCase()}`;
        if (!seenTitleArtist.has(key)) {
          seenTitleArtist.add(key);
          combined.push(prev);
        }
      }
    }

    writeCache(combined, dayKey);
    return { songs: combined, fetchedAt: now, fromCache: false, dayKey, addedCount };
  };

  inFlightFetch = run().finally(() => {
    inFlightFetch = null;
  });

  return inFlightFetch;
}

export function getCachedLiveSongs(): { songs: Song[]; fetchedAt: number; dayKey?: string } | null {
  const cached = readCache();
  return cached
    ? { songs: cached.songs, fetchedAt: cached.fetchedAt, dayKey: cached.dayKey }
    : null;
}
