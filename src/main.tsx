import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const RECOVERY_FLAG_KEY = 'rm_app_auto_recovered_v1';

async function clearStaleCachesAndReload() {
  try {
    if (sessionStorage.getItem(RECOVERY_FLAG_KEY) === '1') return;
    sessionStorage.setItem(RECOVERY_FLAG_KEY, '1');
  } catch {
    // ignore sessionStorage restrictions
  }

  try {
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    }
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
  } catch {
    // ignore cache cleanup failures
  }

  window.location.reload();
}

// Auto-recover cleanly if a stale cached HTML references an old JS/CSS chunk
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  void clearStaleCachesAndReload();
});

window.addEventListener(
  'error',
  (event) => {
    if (import.meta.env.DEV) return;
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'SCRIPT' || target.tagName === 'LINK')) {
      const url = (target as HTMLScriptElement).src || (target as HTMLLinkElement).href || '';
      const isSameOrigin = url.startsWith(window.location.origin);
      const isChunkAsset =
        url.includes('/assets/') && (url.endsWith('.js') || url.endsWith('.css'));
      if (isSameOrigin && isChunkAsset) {
        void clearStaleCachesAndReload();
      }
    }
  },
  true,
);

window.addEventListener('unhandledrejection', (event) => {
  if (import.meta.env.DEV) return;
  const reason = event.reason;
  const msg = String(reason?.message || reason || '');
  if (
    /ChunkLoadError|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(
      msg,
    )
  ) {
    event.preventDefault();
    void clearStaleCachesAndReload();
  }
});

// Safely manage Service Worker: never register on preview/localhost hosts; guard all promises in production
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  const host = window.location.hostname || '';
  const isPreviewOrLocalHost =
    import.meta.env.DEV ||
    host.includes('ais-dev-') ||
    host === 'localhost' ||
    host === '127.0.0.1';

  if (isPreviewOrLocalHost) {
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => {
        for (const reg of regs) {
          void reg.unregister().catch(() => undefined);
        }
      })
      .catch(() => undefined);
  } else {
    const hadController = Boolean(navigator.serviceWorker.controller);
    const SW_RELOAD_KEY = 'rm_sw_updated_once_v1';
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController) return;
      try {
        if (sessionStorage.getItem(SW_RELOAD_KEY) === '1') return;
        sessionStorage.setItem(SW_RELOAD_KEY, '1');
      } catch {
        return;
      }
      window.location.reload();
    });

    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .then((reg) => {
          void reg.update().catch(() => undefined);
        })
        .catch(() => undefined);
    });

    let lastSwCheckAt = 0;
    const checkForSwUpdates = () => {
      if (!navigator.onLine) return;
      if (lastSwCheckAt > 0 && Date.now() - lastSwCheckAt < 1000 * 60 * 5) return;
      lastSwCheckAt = Date.now();
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => {
          for (const reg of regs) {
            void reg.update().catch(() => undefined);
          }
        })
        .catch(() => undefined);
    };
    window.addEventListener('online', checkForSwUpdates);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        checkForSwUpdates();
      }
    });
    window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        checkForSwUpdates();
      }
    }, 1000 * 60 * 15);
  }
}

// Clear one-time auto-recovery guards after app mounts stably
window.setTimeout(() => {
  try {
    sessionStorage.removeItem(RECOVERY_FLAG_KEY);
    sessionStorage.removeItem('rm_boot_recovered_v1');
    sessionStorage.removeItem('rm_sw_updated_once_v1');
  } catch {
    // ignore
  }
}, 8000);

const rootEl = document.getElementById('root');
if (rootEl) {
  try {
    createRoot(rootEl).render(<App />);
    (window as unknown as { __RM_MOUNTED__?: boolean }).__RM_MOUNTED__ = true;
  } catch (err) {
    console.error('Fatal mount error:', err);
    void clearStaleCachesAndReload();
  }
}
