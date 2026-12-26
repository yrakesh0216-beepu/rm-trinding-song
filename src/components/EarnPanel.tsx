import { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  IndianRupee,
  Instagram,
  Megaphone,
  MessageCircle,
  Sparkles,
  Wallet,
} from 'lucide-react';

export interface MonetizeConfig {
  enableSupport: boolean;
  upiId: string;
  payeeName: string;
  supportNote: string;
  enableSponsor: boolean;
  sponsorTitle: string;
  sponsorText: string;
  sponsorUrl: string;
  enableBooking: boolean;
  whatsappNumber: string;
  instagramHandle: string;
  reelPrice: string;
  enableAffiliate: boolean;
  affiliateTitle: string;
  affiliatePrice: string;
  affiliateUrl: string;
}

export const DEFAULT_MONETIZE_CONFIG: MonetizeConfig = {
  enableSupport: false,
  upiId: '',
  payeeName: 'RM Music Studio',
  supportNote: 'Support Trinding Song App so we keep adding fresh hits daily.',
  enableSponsor: false,
  sponsorTitle: '',
  sponsorText: '',
  sponsorUrl: '',
  enableBooking: false,
  whatsappNumber: '',
  instagramHandle: '',
  reelPrice: '₹99',
  enableAffiliate: false,
  affiliateTitle: '',
  affiliatePrice: '',
  affiliateUrl: '',
};

export const MONETIZE_STORAGE_KEY = 'trinding_song_app_monetize_v1';

export function loadMonetizeConfig(): MonetizeConfig {
  try {
    const raw = localStorage.getItem(MONETIZE_STORAGE_KEY);
    if (!raw) return DEFAULT_MONETIZE_CONFIG;
    const parsed = JSON.parse(raw) as Record<string, unknown> | null;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_MONETIZE_CONFIG;
    const str = (key: keyof MonetizeConfig, fallback: string) =>
      typeof parsed[key] === 'string' ? (parsed[key] as string) : fallback;
    return {
      enableSupport: Boolean(parsed.enableSupport),
      upiId: str('upiId', DEFAULT_MONETIZE_CONFIG.upiId),
      payeeName: str('payeeName', DEFAULT_MONETIZE_CONFIG.payeeName),
      supportNote: str('supportNote', DEFAULT_MONETIZE_CONFIG.supportNote),
      enableSponsor: Boolean(parsed.enableSponsor),
      sponsorTitle: str('sponsorTitle', DEFAULT_MONETIZE_CONFIG.sponsorTitle),
      sponsorText: str('sponsorText', DEFAULT_MONETIZE_CONFIG.sponsorText),
      sponsorUrl: str('sponsorUrl', DEFAULT_MONETIZE_CONFIG.sponsorUrl),
      enableBooking: Boolean(parsed.enableBooking),
      whatsappNumber: str('whatsappNumber', DEFAULT_MONETIZE_CONFIG.whatsappNumber),
      instagramHandle: str('instagramHandle', DEFAULT_MONETIZE_CONFIG.instagramHandle),
      reelPrice: str('reelPrice', DEFAULT_MONETIZE_CONFIG.reelPrice),
      enableAffiliate: Boolean(parsed.enableAffiliate),
      affiliateTitle: str('affiliateTitle', DEFAULT_MONETIZE_CONFIG.affiliateTitle),
      affiliatePrice: str('affiliatePrice', DEFAULT_MONETIZE_CONFIG.affiliatePrice),
      affiliateUrl: str('affiliateUrl', DEFAULT_MONETIZE_CONFIG.affiliateUrl),
    };
  } catch {
    return DEFAULT_MONETIZE_CONFIG;
  }
}

export function saveMonetizeConfig(cfg: MonetizeConfig) {
  try {
    localStorage.setItem(MONETIZE_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage errors
  }
}

function safeExternalUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) return trimmed;
  return `https://${trimmed}`;
}

export function buildUpiLink(upiId: string, name: string, amount: number, note: string): string {
  const pa = encodeURIComponent(upiId.trim());
  const pn = encodeURIComponent(name.trim() || 'RM Music');
  const tn = encodeURIComponent(note.trim() || 'Support RM App');
  return `upi://pay?pa=${pa}&pn=${pn}&am=${amount}&cu=INR&tn=${tn}`;
}

interface SponsorBannerProps {
  config: MonetizeConfig;
  onOpenEarn: () => void;
}

export function SponsorBanner({ config, onOpenEarn }: SponsorBannerProps) {
  const hasSponsor = config.enableSponsor && config.sponsorTitle.trim().length > 0;
  const hasSupport = config.enableSupport && config.upiId.trim().length > 0;

  if (!hasSponsor && !hasSupport) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      {hasSponsor && (
        <a
          href={safeExternalUrl(config.sponsorUrl) || '#'}
          target={config.sponsorUrl.trim() ? '_blank' : undefined}
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-4 px-4 py-3.5 rounded-xl bg-gradient-to-r from-[#FF4D2D]/15 via-[#1C1618] to-[#16161A] border border-[#FF4D2D]/30 hover:border-[#FF4D2D]/60 transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#FF4D2D]/20 text-[#FF8C73] flex items-center justify-center shrink-0">
              <Megaphone className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FF8C73]">
                Sponsored Promotion
              </p>
              <p className="text-sm font-semibold text-white truncate">{config.sponsorTitle}</p>
              {config.sponsorText && (
                <p className="text-xs text-[#A1A1AA] truncate">{config.sponsorText}</p>
              )}
            </div>
          </div>
          <ExternalLink className="w-4 h-4 text-[#D4D4D8] shrink-0" />
        </a>
      )}

      {hasSupport && (
        <button
          type="button"
          onClick={onOpenEarn}
          className="flex items-center justify-between gap-4 px-4 py-3.5 rounded-xl bg-gradient-to-r from-amber-500/15 via-[#1A1814] to-[#16161A] border border-amber-500/30 hover:border-amber-400/60 transition-colors text-left cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0">
              <IndianRupee className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                Support Creator (UPI)
              </p>
              <p className="text-sm font-semibold text-white truncate">
                Tip {config.payeeName || 'RM App'} via PhonePe / GPay / Paytm
              </p>
            </div>
          </div>
          <Wallet className="w-4 h-4 text-amber-300 shrink-0" />
        </button>
      )}
    </div>
  );
}

interface EarnPanelProps {
  config: MonetizeConfig;
  onSave: (next: MonetizeConfig) => void;
  onToast: (msg: string) => void;
}

const TIP_AMOUNTS = [10, 21, 51, 101];

export function EarnPanel({ config, onSave, onToast }: EarnPanelProps) {
  const [draft, setDraft] = useState<MonetizeConfig>(config);
  const [tipAmount, setTipAmount] = useState<number>(21);
  const [copiedUpi, setCopiedUpi] = useState(false);

  const handleSave = () => {
    onSave(draft);
    onToast('Monetization settings saved!');
  };

  const handleCopyUpi = async () => {
    const id = draft.upiId.trim();
    if (!id) return;
    try {
      await navigator.clipboard.writeText(id);
      setCopiedUpi(true);
      onToast('UPI ID copied!');
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      onToast('Copy failed. Please copy UPI ID manually.');
    }
  };

  const cleanWa = draft.whatsappNumber.replace(/[^\d]/g, '');
  const waHref = cleanWa
    ? `https://wa.me/${cleanWa}?text=${encodeURIComponent(
        `Hi! I want to book a song promotion / Instagram reel post (${draft.reelPrice || '₹99'}) on Trinding Song App (RM).`,
      )}`
    : '';
  const cleanIg = draft.instagramHandle.replace(/^@/, '').trim();
  const igHref = cleanIg ? `https://instagram.com/${cleanIg}` : '';

  const upiHref = draft.upiId.trim()
    ? buildUpiLink(draft.upiId, draft.payeeName, tipAmount, draft.supportNote)
    : '';

  return (
    <div className="space-y-8">
      {/* Top Intro */}
      <div className="bg-[#16161A] border border-white/[0.08] rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white flex items-center gap-2.5">
              <IndianRupee className="w-7 h-7 text-[#FF4D2D]" />
              <span>Earn From Your RM App</span>
            </h1>
            <p className="text-sm text-[#A1A1AA] mt-1.5 max-w-2xl">
              Set up real ways to earn from visitors — UPI tips, paid Bhojpuri singer promotions,
              custom Instagram reel bookings, and affiliate product links. No fake numbers: money goes
              directly to your own UPI, WhatsApp, or affiliate account.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#FF4D2D] hover:bg-[#e54325] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[42px]"
          >
            <Check className="w-4 h-4" />
            <span>Save Settings</span>
          </button>
        </div>
      </div>

      {/* Live Preview Cards for Visitors */}
      {(draft.upiId.trim() || waHref || igHref || (draft.enableAffiliate && draft.affiliateTitle.trim())) && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-white">Live Visitor Preview</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {draft.upiId.trim() && (
              <div className="bg-[#16161A] border border-amber-500/30 rounded-2xl p-5 space-y-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                    UPI Support (0% Commission)
                  </p>
                  <p className="text-base font-semibold text-white mt-1">{draft.payeeName || 'RM App'}</p>
                  <p className="text-xs text-[#A1A1AA] mt-0.5">{draft.supportNote}</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {TIP_AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setTipAmount(amt)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                        tipAmount === amt
                          ? 'bg-amber-400 text-[#0E0E10]'
                          : 'bg-white/10 text-white hover:bg-white/15'
                      }`}
                    >
                      ₹{amt}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={upiHref}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#0E0E10] text-sm font-semibold transition-colors"
                  >
                    <Wallet className="w-4 h-4" />
                    <span>Pay ₹{tipAmount}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleCopyUpi()}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-semibold cursor-pointer"
                  >
                    {copiedUpi ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    <span>Copy</span>
                  </button>
                </div>
              </div>
            )}

            {(waHref || igHref) && (
              <div className="bg-[#16161A] border border-emerald-500/30 rounded-2xl p-5 space-y-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                    Song Promotion / Reel Booking
                  </p>
                  <p className="text-base font-semibold text-white mt-1">
                    Promote Your Song or Reel ({draft.reelPrice || '₹99'})
                  </p>
                  <p className="text-xs text-[#A1A1AA] mt-0.5">
                    Singers & creators can message directly to feature their track at the top of RM.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {waHref && (
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#0E0E10] text-sm font-semibold transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                  {igHref && (
                    <a
                      href={igHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-sm font-semibold transition-colors"
                    >
                      <Instagram className="w-4 h-4" />
                      <span>DM</span>
                    </a>
                  )}
                </div>
              </div>
            )}

            {draft.enableAffiliate && draft.affiliateTitle.trim() && draft.affiliateUrl.trim() && (
              <div className="bg-[#16161A] border border-[#FF4D2D]/30 rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#FF8C73]">
                    Recommended Gear (Affiliate)
                  </p>
                  <p className="text-base font-semibold text-white mt-1">{draft.affiliateTitle}</p>
                  {draft.affiliatePrice && (
                    <p className="text-sm font-mono text-amber-300 mt-1">{draft.affiliatePrice}</p>
                  )}
                </div>
                <a
                  href={safeExternalUrl(draft.affiliateUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#FF4D2D] hover:bg-[#e54325] text-white text-sm font-semibold transition-colors"
                >
                  <span>Check Deal</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Owner Setup Forms */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 1. UPI Tip Jar */}
        <section className="bg-[#16161A] border border-white/[0.08] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">1. UPI Tip Jar</h2>
              <p className="text-xs text-[#A1A1AA]">Receive direct tips on PhonePe, GPay, or Paytm.</p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#D4D4D8] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.enableSupport}
                onChange={(e) => setDraft({ ...draft, enableSupport: e.target.checked })}
                className="w-4 h-4 accent-[#FF4D2D]"
              />
              <span>Show Banner</span>
            </label>
          </div>
          <div className="space-y-3">
            <input
              type="text"
              value={draft.upiId}
              onChange={(e) => setDraft({ ...draft, upiId: e.target.value })}
              placeholder="Your UPI ID (e.g. yourname@ybl)"
              className="w-full bg-[#0E0E10] border border-white/10 focus:border-[#FF4D2D] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder:text-[#71717A] outline-none"
            />
            <input
              type="text"
              value={draft.payeeName}
              onChange={(e) => setDraft({ ...draft, payeeName: e.target.value })}
              placeholder="Payee Name (e.g. Rakesh RM)"
              className="w-full bg-[#0E0E10] border border-white/10 focus:border-[#FF4D2D] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder:text-[#71717A] outline-none"
            />
            <input
              type="text"
              value={draft.supportNote}
              onChange={(e) => setDraft({ ...draft, supportNote: e.target.value })}
              placeholder="Short thank-you note"
              className="w-full bg-[#0E0E10] border border-white/10 focus:border-[#FF4D2D] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder:text-[#71717A] outline-none"
            />
          </div>
        </section>

        {/* 2. Paid Sponsor Banner */}
        <section className="bg-[#16161A] border border-white/[0.08] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">2. Paid Song Promotion Slot</h2>
              <p className="text-xs text-[#A1A1AA]">Charge singers/DJs to pin their new release at the top.</p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#D4D4D8] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.enableSponsor}
                onChange={(e) => setDraft({ ...draft, enableSponsor: e.target.checked })}
                className="w-4 h-4 accent-[#FF4D2D]"
              />
              <span>Show Banner</span>
            </label>
          </div>
          <div className="space-y-3">
            <input
              type="text"
              value={draft.sponsorTitle}
              onChange={(e) => setDraft({ ...draft, sponsorTitle: e.target.value })}
              placeholder="Banner Title (e.g. New Song Out Now — Listen)"
              className="w-full bg-[#0E0E10] border border-white/10 focus:border-[#FF4D2D] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder:text-[#71717A] outline-none"
            />
            <input
              type="text"
              value={draft.sponsorText}
              onChange={(e) => setDraft({ ...draft, sponsorText: e.target.value })}
              placeholder="Short promo line"
              className="w-full bg-[#0E0E10] border border-white/10 focus:border-[#FF4D2D] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder:text-[#71717A] outline-none"
            />
            <input
              type="url"
              value={draft.sponsorUrl}
              onChange={(e) => setDraft({ ...draft, sponsorUrl: e.target.value })}
              placeholder="Promo Link (https://youtube.com/...)"
              className="w-full bg-[#0E0E10] border border-white/10 focus:border-[#FF4D2D] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder:text-[#71717A] outline-none"
            />
          </div>
        </section>

        {/* 3. Custom Reel / Promotion Booking */}
        <section className="bg-[#16161A] border border-white/[0.08] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">3. WhatsApp / Reel Booking</h2>
              <p className="text-xs text-[#A1A1AA]">Accept paid promotion & reel-card orders directly.</p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#D4D4D8] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.enableBooking}
                onChange={(e) => setDraft({ ...draft, enableBooking: e.target.checked })}
                className="w-4 h-4 accent-[#FF4D2D]"
              />
              <span>Active</span>
            </label>
          </div>
          <div className="space-y-3">
            <input
              type="tel"
              value={draft.whatsappNumber}
              onChange={(e) => setDraft({ ...draft, whatsappNumber: e.target.value })}
              placeholder="WhatsApp with country code (e.g. 9198XXXXXXXX)"
              className="w-full bg-[#0E0E10] border border-white/10 focus:border-[#FF4D2D] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder:text-[#71717A] outline-none"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={draft.instagramHandle}
                onChange={(e) => setDraft({ ...draft, instagramHandle: e.target.value })}
                placeholder="Instagram @handle"
                className="w-full bg-[#0E0E10] border border-white/10 focus:border-[#FF4D2D] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder:text-[#71717A] outline-none"
              />
              <input
                type="text"
                value={draft.reelPrice}
                onChange={(e) => setDraft({ ...draft, reelPrice: e.target.value })}
                placeholder="Price (e.g. ₹99)"
                className="w-full bg-[#0E0E10] border border-white/10 focus:border-[#FF4D2D] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder:text-[#71717A] outline-none"
              />
            </div>
          </div>
        </section>

        {/* 4. Affiliate Product Link */}
        <section className="bg-[#16161A] border border-white/[0.08] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">4. Affiliate Product Link</h2>
              <p className="text-xs text-[#A1A1AA]">Earn commission on earphones, speakers, mics, or ring lights.</p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#D4D4D8] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.enableAffiliate}
                onChange={(e) => setDraft({ ...draft, enableAffiliate: e.target.checked })}
                className="w-4 h-4 accent-[#FF4D2D]"
              />
              <span>Active</span>
            </label>
          </div>
          <div className="space-y-3">
            <input
              type="text"
              value={draft.affiliateTitle}
              onChange={(e) => setDraft({ ...draft, affiliateTitle: e.target.value })}
              placeholder="Product Name (e.g. Boat Bassheads Earphones)"
              className="w-full bg-[#0E0E10] border border-white/10 focus:border-[#FF4D2D] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder:text-[#71717A] outline-none"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={draft.affiliatePrice}
                onChange={(e) => setDraft({ ...draft, affiliatePrice: e.target.value })}
                placeholder="Price Label (e.g. ₹499)"
                className="w-full bg-[#0E0E10] border border-white/10 focus:border-[#FF4D2D] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder:text-[#71717A] outline-none"
              />
              <input
                type="url"
                value={draft.affiliateUrl}
                onChange={(e) => setDraft({ ...draft, affiliateUrl: e.target.value })}
                placeholder="Affiliate URL (https://amzn.to/...)"
                className="w-full bg-[#0E0E10] border border-white/10 focus:border-[#FF4D2D] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder:text-[#71717A] outline-none"
              />
            </div>
          </div>
        </section>
      </div>

      {/* Real Earnings Roadmap */}
      <section className="bg-[#16161A] border border-white/[0.08] rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-300" />
          <span>How You Actually Make Money (4 Real Ways)</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
          <div className="p-4 rounded-xl bg-[#0E0E10] border border-white/[0.06] space-y-1">
            <p className="font-semibold text-white">1. Singer / DJ Promotion</p>
            <p className="text-xs text-[#A1A1AA]">
              Naye Bhojpuri singers & DJ channels se ₹500–₹2,000 leke unka gaana Sponsored banner me chalao.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#0E0E10] border border-white/[0.06] space-y-1">
            <p className="font-semibold text-white">2. UPI Fan Tips</p>
            <p className="text-xs text-[#A1A1AA]">
              Apna PhonePe / GPay / Paytm UPI ID lagao — jo listeners app pasand karte hain wo seedha tip bhej sakte hain.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#0E0E10] border border-white/[0.06] space-y-1">
            <p className="font-semibold text-white">3. Affiliate Commission</p>
            <p className="text-xs text-[#A1A1AA]">
              Amazon / Flipkart affiliate account bana kar earbuds, speaker ya ring-light ke link lagao aur har sale par commission lo.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#0E0E10] border border-white/[0.06] space-y-1">
            <p className="font-semibold text-white">4. Custom Domain + Ads</p>
            <p className="text-xs text-[#A1A1AA]">
              Jab roz acche visitors aane lagein, apna domain connect karke Google AdSense ads laga sakte hain.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
