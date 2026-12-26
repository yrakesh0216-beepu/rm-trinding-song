import { useEffect, useState } from 'react';
import { MonitorDown, Music2, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { AppQrCode, isDevPreviewOrigin } from './AppQrCode';

interface InstallAppButtonProps {
  variant?: 'header' | 'secondary' | 'subtle';
  className?: string;
  onImportSong?: () => void;
}

export function InstallAppButton({
  variant = 'secondary',
  className = '',
  onImportSong,
}: InstallAppButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const onDevOrigin = isDevPreviewOrigin();

  if (isInstalled && variant !== 'header') {
    return null;
  }

  const handleClick = async () => {
    if (!onDevOrigin && isInstallable && !isInstalled) {
      const ok = await install();
      if (!ok) setShowGuide(true);
      return;
    }
    setShowGuide(true);
  };

  const buttonClasses =
    variant === 'header'
      ? 'inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] border border-white/10 text-[#F4F4F5] text-xs sm:text-sm font-semibold transition-colors cursor-pointer min-h-[40px] whitespace-nowrap shrink-0'
      : variant === 'secondary'
      ? 'inline-flex items-center gap-2 px-4 py-3 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[#F4F4F5] text-sm font-semibold transition-colors cursor-pointer min-h-[44px] whitespace-nowrap shrink-0'
      : 'inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-[#F4F4F5] text-sm font-medium transition-colors cursor-pointer min-h-[42px] whitespace-nowrap shrink-0';

  return (
    <>
      <button type="button" onClick={() => void handleClick()} className={`${buttonClasses} ${className}`}>
        <MonitorDown className="w-4 h-4 shrink-0" />
        <span>{variant === 'header' ? 'Install' : 'Install App'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full sm:max-w-md max-h-[90vh] overflow-y-auto bg-[#16161A] border border-white/10 rounded-t-3xl sm:rounded-2xl p-5 sm:p-6 pb-8 sm:pb-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-semibold text-white">
                {isIOS ? 'Install on iPhone / iPad' : 'Install RM App'}
              </h2>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="w-9 h-9 rounded-full flex items-center justify-center text-[#A1A1AA] hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isInstallable && !isInstalled && (
              <button
                type="button"
                onClick={() => void install()}
                className="mb-4 w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#0088FF] hover:bg-[#0073E6] text-white text-sm font-semibold transition-colors cursor-pointer min-h-[46px]"
              >
                <MonitorDown className="w-4 h-4" />
                <span>Install Now</span>
              </button>
            )}

            <AppQrCode size={200} />

            {onImportSong && (
              <button
                type="button"
                onClick={() => {
                  setShowGuide(false);
                  onImportSong();
                }}
                className="mt-4 w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-white text-sm font-medium transition-colors cursor-pointer min-h-[42px]"
              >
                <Music2 className="w-4 h-4 text-[#38BDF8]" />
                <span>Import MP3 / Add Song</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-3 w-full py-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-sm font-semibold transition-colors cursor-pointer min-h-[44px]"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function QrAutoInstallPrompt() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [open, setOpen] = useState(false);
  const [showSteps, setShowSteps] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('install') === '1') {
      setOpen(true);
    }
  }, []);

  const clearInstallParam = () => {
    if (typeof window === 'undefined') return;
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('install')) {
        url.searchParams.delete('install');
        const next = `${url.pathname}${url.search}${url.hash}`;
        window.history.replaceState({}, '', next || '/');
      }
    } catch {
      // ignore history errors
    }
  };

  useEffect(() => {
    if (isInstalled && open) {
      setOpen(false);
      clearInstallParam();
    }
  }, [isInstalled, open]);

  if (!open || isInstalled) return null;

  const handleClose = () => {
    setOpen(false);
    clearInstallParam();
  };

  const handleInstallClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) {
        setOpen(false);
        clearInstallParam();
        return;
      }
    }
    setShowSteps(true);
  };

  const isMobile =
    typeof navigator !== 'undefined' && /android|iphone|ipad|ipod/i.test(navigator.userAgent);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4"
      onClick={handleClose}
    >
      <div
        className="w-full sm:max-w-sm bg-[#121622] border border-[#38BDF8]/40 rounded-t-3xl sm:rounded-2xl p-6 pb-8 sm:pb-6 shadow-2xl shadow-black/60"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png?v=4"
              alt="RM Logo"
              className="w-12 h-12 rounded-xl ring-1 ring-[#38BDF8]/60 shadow-lg shadow-[#0284C7]/30 shrink-0"
            />
            <div>
              <h2 className="font-display text-lg font-bold text-white leading-tight">
                Install Trinding Song App
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                {isMobile
                  ? 'Blue RM logo seedha phone screen par'
                  : 'Blue RM logo seedha desktop/monitor par'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close install prompt"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#94A3B8] hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!showSteps ? (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => void handleInstallClick()}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-[#0088FF] hover:bg-[#0073E6] text-white text-sm font-bold transition-colors cursor-pointer min-h-[48px]"
            >
              <MonitorDown className="w-4 h-4" />
              <span>Install App Now</span>
            </button>
            <button
              type="button"
              onClick={handleClose}
              className="w-full py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-[#CBD5E1] text-xs font-semibold transition-colors cursor-pointer min-h-[40px]"
            >
              Abhi Nahi (Gaane Chalayein)
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-xl bg-[#0E0E10] border border-white/10 p-3.5 text-sm text-[#E2E8F0]">
              {isIOS ? (
                <ol className="space-y-2 list-decimal list-inside">
                  <li>Safari mein neeche <strong className="text-[#7DD3FC]">Share</strong> icon tap karein.</li>
                  <li><strong className="text-emerald-300">Add to Home Screen</strong> → <strong className="text-white">Add</strong> dabayein.</li>
                </ol>
              ) : isMobile ? (
                <ol className="space-y-2 list-decimal list-inside">
                  <li>Chrome mein upar <strong className="text-[#7DD3FC]">⋮ (3 dots)</strong> dabayein.</li>
                  <li><strong className="text-emerald-300">Install app</strong> ya <strong className="text-white">Add to Home screen</strong> chunein.</li>
                </ol>
              ) : (
                <ol className="space-y-2 list-decimal list-inside">
                  <li>Chrome/Edge mein upar <strong className="text-[#7DD3FC]">⋮ (3 dots)</strong> dabayein.</li>
                  <li><strong className="text-sky-300">Cast, save, and share</strong> → <strong className="text-emerald-300">Create shortcut...</strong> chunein.</li>
                  <li><strong className="text-amber-300">Open as window</strong> tick karke <strong className="text-white">Create</strong> dabayein.</li>
                </ol>
              )}
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="w-full py-2.5 rounded-xl bg-[#0088FF] hover:bg-[#0073E6] text-white text-sm font-semibold transition-colors cursor-pointer min-h-[42px]"
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-36 md:bottom-24 left-4 z-50 rounded-lg bg-[#27272A] border border-amber-500/40 px-3.5 py-2 text-xs font-medium text-amber-200 shadow-lg"
    >
      Offline mode — showing saved tracks.
    </div>
  );
}
