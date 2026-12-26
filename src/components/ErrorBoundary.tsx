import React from 'react';

interface State {
  hasError: boolean;
  message: string;
  clearing: boolean;
}

async function resetAppCaches(): Promise<void> {
  try {
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
  } catch {
    // ignore
  }
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
  } catch {
    // ignore
  }
  // Remove only volatile cache keys while preserving user's saved songs & favorites
  try {
    localStorage.removeItem('trinding_song_app_live_chart_v1');
    localStorage.removeItem('trinding_song_app_live_chart_v2');
    localStorage.removeItem('trinding_song_app_live_chart_v3');
    localStorage.removeItem('trinding_song_app_live_chart_v4');
    localStorage.removeItem('trinding_song_app_live_chart_v5');
    localStorage.removeItem('trinding_song_app_remote_feed_v1');
    localStorage.removeItem('trinding_song_app_boosts_v1');
    localStorage.removeItem('trinding_song_app_audio_overrides_v1');
  } catch {
    // ignore
  }
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  public state: State = {
    hasError: false,
    message: '',
    clearing: false,
  };

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return {
      hasError: true,
      message: error?.message || 'Unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error) {
    console.error('ErrorBoundary caught:', error);
  }

  private handleReload = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  private handleResetAndReload = async () => {
    this.setState({ clearing: true });
    await resetAppCaches();
    window.location.href = window.location.pathname || '/';
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0E0E10] text-[#F4F4F5] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#16161A] border border-white/10 rounded-2xl p-8 text-center space-y-4">
            <img
              src="/pwa-192x192.png?v=4"
              alt="RM logo"
              className="w-14 h-14 rounded-xl mx-auto ring-1 ring-[#38BDF8]/40"
            />
            <div>
              <h1 className="font-display text-2xl font-semibold mb-1.5">
                App ko dubara load karein
              </h1>
              <p className="text-sm text-[#A1A1AA]">
                Purane cache ki wajah se app ruk gaya tha. Neeche button dabayein — aapke saved songs safe rahenge.
              </p>
            </div>
            {this.state.message && (
              <p className="text-xs text-[#71717A] bg-[#0E0E10] border border-white/[0.06] rounded-lg px-3 py-2 break-words">
                {this.state.message.slice(0, 140)}
              </p>
            )}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={this.handleReload}
                className="flex-1 px-4 py-2.5 rounded-lg bg-[#0088FF] text-white text-sm font-semibold hover:bg-[#0073E6] transition-colors cursor-pointer min-h-[42px]"
              >
                Reload App
              </button>
              <button
                type="button"
                disabled={this.state.clearing}
                onClick={() => void this.handleResetAndReload()}
                className="flex-1 px-4 py-2.5 rounded-lg bg-white/10 text-white text-sm font-semibold hover:bg-white/15 disabled:opacity-50 transition-colors cursor-pointer min-h-[42px]"
              >
                {this.state.clearing ? 'Clearing...' : 'Fix & Open'}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
