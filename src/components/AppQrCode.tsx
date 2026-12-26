import { useEffect, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';

export function isDevPreviewOrigin(): boolean {
  if (typeof window === 'undefined') return false;
  const { origin } = window.location;
  return (
    origin.includes('ais-dev-') ||
    origin.includes('ais-pre-') ||
    origin.includes('localhost') ||
    origin.includes('127.0.0.1')
  );
}

export function getShareableAppUrl(): string {
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}/`;
}

export function getDevPreviewUrl(): string {
  return getShareableAppUrl();
}

export function getQrInstallUrl(): string {
  return getShareableAppUrl();
}

interface AppQrCodeProps {
  url?: string;
  size?: number;
}

export function AppQrCode({ url, size = 196 }: AppQrCodeProps) {
  const targetUrl = url || getQrInstallUrl();
  const [dataUrl, setDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!targetUrl) {
      setDataUrl('');
      return;
    }
    let active = true;
    import('qrcode')
      .then((QRCode) =>
        QRCode.toDataURL(targetUrl, {
          width: Math.max(size * 2, 400),
          margin: 2,
          color: {
            dark: '#07183B',
            light: '#FFFFFF',
          },
          errorCorrectionLevel: 'M',
        }),
      )
      .then((generated) => {
        if (active) setDataUrl(generated);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [targetUrl, size]);

  const handleCopy = async () => {
    if (!targetUrl) return;
    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const input = document.getElementById('rm-qr-link-input') as HTMLInputElement | null;
      if (input) {
        input.select();
        try {
          document.execCommand('copy');
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2000);
        } catch {
          setCopied(false);
        }
      }
    }
  };

  const handleDownloadQr = () => {
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = 'trinding-song-app-install-qr.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="rounded-2xl bg-[#0E1629] border border-[#38BDF8]/30 p-4 flex flex-col items-center gap-3 text-center">
      <div
        className="rounded-xl bg-white p-2.5 shadow-lg shadow-black/40 flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        {dataUrl ? (
          <img
            src={dataUrl}
            alt="Scan QR code to install Trinding Song App"
            className="w-full h-full object-contain rounded-lg"
          />
        ) : (
          <div className="w-full h-full rounded-lg bg-slate-100" aria-hidden="true" />
        )}
      </div>

      {dataUrl && (
        <button
          type="button"
          onClick={handleDownloadQr}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition-colors cursor-pointer min-h-[36px]"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Save QR</span>
        </button>
      )}

      <div className="w-full flex items-center gap-2 pt-1">
        <input
          id="rm-qr-link-input"
          type="text"
          readOnly
          value={targetUrl}
          onFocus={(e) => e.target.select()}
          aria-label="RM App Install Link"
          className="flex-1 min-w-0 bg-[#0E0E10] border border-white/15 rounded-lg px-3 py-2 text-xs font-medium text-[#7DD3FC] outline-none"
        />
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0088FF] hover:bg-[#0073E6] text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
    </div>
  );
}
