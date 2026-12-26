import { memo, useEffect, useState } from 'react';
import { Disc3 } from 'lucide-react';
import { COVER_THEME_GRADIENTS, type CoverThemeId } from '../types/song';

interface CoverArtProps {
  src: string;
  alt: string;
  theme: CoverThemeId;
  className?: string;
  spinning?: boolean;
  eager?: boolean;
}

export const CoverArt = memo(function CoverArt({
  src,
  alt,
  theme,
  className = '',
  spinning = false,
  eager = false,
}: CoverArtProps) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [src]);
  const showFallback = !src || failed;
  const gradient = COVER_THEME_GRADIENTS[theme] || COVER_THEME_GRADIENTS.vermilion;

  if (showFallback) {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br ${gradient} flex items-center justify-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <div
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'repeating-radial-gradient(circle at center, rgba(255,255,255,0.16) 0, rgba(255,255,255,0.16) 1px, transparent 1px, transparent 10px)',
          }}
        />
        <Disc3
          className={`w-1/3 h-1/3 max-w-12 max-h-12 text-white/75 relative z-10 ${
            spinning ? 'animate-[spin_6s_linear_infinite]' : ''
          }`}
          strokeWidth={1.5}
        />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#16161A] ${className}`}>
      <img
        src={src}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={eager ? 'high' : 'low'}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${spinning ? 'scale-105 transition-transform duration-500' : ''}`}
      />
    </div>
  );
});
