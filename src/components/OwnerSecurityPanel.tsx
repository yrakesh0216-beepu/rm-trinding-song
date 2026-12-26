import { useState, type FormEvent } from 'react';
import { Check, Lock, LockOpen, ShieldCheck } from 'lucide-react';

const OWNER_LOCK_KEY = 'trinding_song_app_owner_lock_v1';
const OWNER_UNLOCK_SESSION_KEY = 'trinding_song_app_owner_unlocked_v1';

export interface OwnerLockState {
  enabled: boolean;
  pinHash: string;
}

export async function hashOwnerPin(pin: string): Promise<string> {
  const clean = pin.trim();
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(`rm-owner-lock::${clean}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic hash if WebCrypto unavailable in plain HTTP context
  let h = 2166136261;
  for (let i = 0; i < clean.length; i += 1) {
    h ^= clean.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fb-${(h >>> 0).toString(16)}`;
}

export function loadOwnerLock(): OwnerLockState {
  try {
    const raw = localStorage.getItem(OWNER_LOCK_KEY);
    if (!raw) return { enabled: false, pinHash: '' };
    const parsed = JSON.parse(raw) as Partial<OwnerLockState>;
    return {
      enabled: Boolean(parsed.enabled && parsed.pinHash),
      pinHash: typeof parsed.pinHash === 'string' ? parsed.pinHash : '',
    };
  } catch {
    return { enabled: false, pinHash: '' };
  }
}

export function saveOwnerLock(state: OwnerLockState) {
  try {
    localStorage.setItem(OWNER_LOCK_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function isOwnerSessionUnlocked(): boolean {
  try {
    return sessionStorage.getItem(OWNER_UNLOCK_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export function setOwnerSessionUnlocked(unlocked: boolean) {
  try {
    if (unlocked) {
      sessionStorage.setItem(OWNER_UNLOCK_SESSION_KEY, '1');
    } else {
      sessionStorage.removeItem(OWNER_UNLOCK_SESSION_KEY);
    }
  } catch {
    // ignore
  }
}

interface OwnerPinGateProps {
  title: string;
  subtitle: string;
  pinHash: string;
  onUnlocked: () => void;
}

export function OwnerPinGate({ title, subtitle, pinHash, onUnlocked }: OwnerPinGateProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const hashed = await hashOwnerPin(pin);
    if (hashed === pinHash) {
      setOwnerSessionUnlocked(true);
      setError('');
      setPin('');
      onUnlocked();
    } else {
      setError('Galat PIN — dobara sahi Owner PIN daalein.');
    }
  };

  return (
    <div className="max-w-md mx-auto bg-[#16161A] border border-[#38BDF8]/25 rounded-2xl p-6 sm:p-8 text-center space-y-5">
      <div className="w-12 h-12 rounded-2xl bg-[#0088FF]/15 border border-[#38BDF8]/30 text-[#38BDF8] flex items-center justify-center mx-auto">
        <Lock className="w-6 h-6" />
      </div>
      <div>
        <h2 className="font-display text-xl font-bold text-white">{title}</h2>
        <p className="text-sm text-[#A1A1AA] mt-1">{subtitle}</p>
      </div>
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
        <input
          type="password"
          inputMode="numeric"
          pattern="[0-9]{4,6}"
          maxLength={6}
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
          placeholder="Enter 4–6 digit Owner PIN"
          className="w-full text-center tracking-[0.35em] font-mono bg-[#0E0E10] border border-white/15 focus:border-[#38BDF8] rounded-xl px-4 py-3 text-lg text-white placeholder:text-[#71717A] placeholder:tracking-normal placeholder:text-sm outline-none"
          required
        />
        {error && <p className="text-xs text-[#FF8C73]">{error}</p>}
        <button
          type="submit"
          className="w-full py-3 rounded-xl bg-[#0088FF] hover:bg-[#0073E6] text-white text-sm font-semibold transition-colors cursor-pointer min-h-[44px]"
        >
          Unlock Owner Area
        </button>
      </form>
    </div>
  );
}

interface OwnerSecurityPanelProps {
  lockState: OwnerLockState;
  onUpdateLock: (next: OwnerLockState) => void;
  onLockNow: () => void;
  onToast: (msg: string) => void;
}

export function OwnerSecurityPanel({
  lockState,
  onUpdateLock,
  onLockNow,
  onToast,
}: OwnerSecurityPanelProps) {
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  const handleEnablePin = async (e: FormEvent) => {
    e.preventDefault();
    if (newPin.length < 4) {
      onToast('Kam se kam 4 digit ka PIN daalein.');
      return;
    }
    if (newPin !== confirmPin) {
      onToast('Dono PIN match nahi ho rahe.');
      return;
    }
    const pinHash = await hashOwnerPin(newPin);
    const next: OwnerLockState = { enabled: true, pinHash };
    saveOwnerLock(next);
    setOwnerSessionUnlocked(true);
    onUpdateLock(next);
    setNewPin('');
    setConfirmPin('');
    onToast('Owner Privacy PIN enabled — Earn & Private Library protected!');
  };

  const handleDisablePin = () => {
    const next: OwnerLockState = { enabled: false, pinHash: '' };
    saveOwnerLock(next);
    setOwnerSessionUnlocked(false);
    onUpdateLock(next);
    onToast('Owner PIN Lock removed.');
  };

  return (
    <section className="bg-[#16161A] border border-[#38BDF8]/25 rounded-2xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#0088FF]/15 text-[#38BDF8] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-display text-lg sm:text-xl font-semibold text-white">
              App Privacy & Anti-Leak Protection
            </h2>
            <p className="text-xs sm:text-sm text-[#A1A1AA] mt-0.5">
              Your private MP3s, favorites, and UPI monetization settings stay locked to you and never leak publicly.
            </p>
          </div>
        </div>

        {lockState.enabled && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onLockNow}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0088FF] hover:bg-[#0073E6] text-white text-xs font-semibold cursor-pointer min-h-[38px]"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Lock Now</span>
            </button>
            <button
              type="button"
              onClick={handleDisablePin}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-[#E4E4E7] text-xs font-semibold cursor-pointer min-h-[38px]"
            >
              <LockOpen className="w-3.5 h-3.5" />
              <span>Turn Off PIN</span>
            </button>
          </div>
        )}
      </div>

      {/* Security Rules Active Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="p-3.5 rounded-xl bg-[#0E0E10] border border-white/[0.06] space-y-1">
          <p className="font-semibold text-[#38BDF8] flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>Owner-Only Cloud Lock</span>
          </p>
          <p className="text-[#A1A1AA]">
            Sirf aapka Google account aapke songs edit/delete kar sakta hai — koi aur change nahi kar payega.
          </p>
        </div>
        <div className="p-3.5 rounded-xl bg-[#0E0E10] border border-white/[0.06] space-y-1">
          <p className="font-semibold text-[#38BDF8] flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>Private Local MP3s</span>
          </p>
          <p className="text-[#A1A1AA]">
            Device par add ki gayi MP3 files aur private favorites kabhi public server par upload ya leak nahi hoti.
          </p>
        </div>
        <div className="p-3.5 rounded-xl bg-[#0E0E10] border border-white/[0.06] space-y-1">
          <p className="font-semibold text-[#38BDF8] flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>Zero Exposed Secrets</span>
          </p>
          <p className="text-[#A1A1AA]">
            UPI ID aur WhatsApp details sirf aapke device mein hashed/protected rehte hain, koi private key app mein nahi hai.
          </p>
        </div>
      </div>

      {/* PIN Setup Form */}
      {!lockState.enabled && (
        <form
          onSubmit={(e) => void handleEnablePin(e)}
          className="pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
        >
          <div className="flex-1">
            <label className="block text-xs text-[#D4D4D8] mb-1">
              Set Owner Lock PIN (4–6 digits)
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
              placeholder="New PIN (e.g. 1234)"
              className="w-full bg-[#0E0E10] border border-white/10 focus:border-[#38BDF8] rounded-lg px-3.5 py-2.5 text-sm text-white outline-none"
            />
          </div>
          <div className="flex-1">
            <label className="block text-xs text-[#D4D4D8] mb-1">Confirm PIN</label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
              placeholder="Repeat PIN"
              className="w-full bg-[#0E0E10] border border-white/10 focus:border-[#38BDF8] rounded-lg px-3.5 py-2.5 text-sm text-white outline-none"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0088FF] hover:bg-[#0073E6] text-white text-sm font-semibold cursor-pointer whitespace-nowrap min-h-[42px]"
          >
            <Lock className="w-4 h-4" />
            <span>Protect App With PIN</span>
          </button>
        </form>
      )}
    </section>
  );
}
