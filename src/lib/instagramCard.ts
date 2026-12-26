import type { Song } from '../types/song';

export type IgFormat = 'story' | 'post';
export type IgTemplate = 'editorial' | 'vinyl' | 'lyric' | 'poster';

export interface IgCardOptions {
  song: Song;
  format: IgFormat;
  template: IgTemplate;
  handle: string;
  captionLine: string;
  backgroundDataUrl?: string | null;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3,
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
) {
  const imgRatio = img.width / img.height;
  const targetRatio = dw / dh;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > targetRatio) {
    sw = img.height * targetRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / targetRatio;
    sy = (img.height - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function drawWaveform(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  accent: string,
) {
  const bars = 32;
  const gap = 8;
  const barW = (width - gap * (bars - 1)) / bars;
  for (let i = 0; i < bars; i++) {
    const norm = Math.abs(Math.sin(i * 0.45 + 1.2) * 0.72 + Math.cos(i * 0.85) * 0.28);
    const bh = Math.max(8, norm * height);
    ctx.fillStyle = i < 18 ? accent : 'rgba(244,244,245,0.28)';
    drawRoundedRect(ctx, x + i * (barW + gap), y + (height - bh) / 2, barW, bh, barW / 2);
    ctx.fill();
  }
}

export async function renderInstagramCard(
  canvas: HTMLCanvasElement,
  options: IgCardOptions,
): Promise<void> {
  const { song, format, template, handle, captionLine, backgroundDataUrl } = options;
  const W = 1080;
  const H = format === 'story' ? 1920 : 1080;
  canvas.width = W;
  canvas.height = H;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Base dark studio background
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  if (song.coverTheme === 'vermilion') {
    bgGrad.addColorStop(0, '#2F1511');
    bgGrad.addColorStop(0.55, '#131113');
    bgGrad.addColorStop(1, '#09090B');
  } else if (song.coverTheme === 'emerald') {
    bgGrad.addColorStop(0, '#122923');
    bgGrad.addColorStop(0.55, '#0F1413');
    bgGrad.addColorStop(1, '#09090B');
  } else if (song.coverTheme === 'amber') {
    bgGrad.addColorStop(0, '#332312');
    bgGrad.addColorStop(0.55, '#141210');
    bgGrad.addColorStop(1, '#09090B');
  } else if (song.coverTheme === 'slate') {
    bgGrad.addColorStop(0, '#152333');
    bgGrad.addColorStop(0.55, '#101218');
    bgGrad.addColorStop(1, '#09090B');
  } else if (song.coverTheme === 'indigo') {
    bgGrad.addColorStop(0, '#201B3B');
    bgGrad.addColorStop(0.55, '#111118');
    bgGrad.addColorStop(1, '#09090B');
  } else {
    bgGrad.addColorStop(0, '#271A15');
    bgGrad.addColorStop(1, '#09090B');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  const imgSrc = backgroundDataUrl || song.coverUrl;
  const img = await loadImage(imgSrc);
  const accent = '#FF4D2D';

  // Full bleed background photo for editorial / lyric / poster
  if (img && template !== 'vinyl') {
    ctx.save();
    ctx.globalAlpha = template === 'poster' ? 0.52 : 0.42;
    drawCoverImage(ctx, img, 0, 0, W, H);
    ctx.restore();

    const scrim = ctx.createLinearGradient(0, 0, 0, H);
    scrim.addColorStop(0, 'rgba(9,9,11,0.55)');
    scrim.addColorStop(0.45, 'rgba(9,9,11,0.32)');
    scrim.addColorStop(1, 'rgba(9,9,11,0.92)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, W, H);
  }

  const pad = format === 'story' ? 88 : 76;

  // Brand musical RM logo + wordmark at top
  const logoImg = await loadImage('/pwa-192x192.png?v=4');
  ctx.save();
  drawRoundedRect(ctx, pad, pad - 8, 52, 52, 13);
  ctx.clip();
  if (logoImg) {
    drawCoverImage(ctx, logoImg, pad, pad - 8, 52, 52);
  } else {
    ctx.fillStyle = '#16161B';
    ctx.fillRect(pad, pad - 8, 52, 52);
    ctx.fillStyle = '#F4F4F5';
    ctx.font = '700 22px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RM', pad + 26, pad + 26);
  }
  ctx.restore();
  drawRoundedRect(ctx, pad, pad - 8, 52, 52, 13);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,77,45,0.65)';
  ctx.stroke();

  ctx.fillStyle = 'rgba(244,244,245,0.9)';
  ctx.font = '600 28px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Trinding Song App', pad + 68, pad + 27);

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(244,244,245,0.6)';
  ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${song.category} · ${song.bpm} BPM`, W - pad, pad + 26);

  if (template === 'vinyl') {
    const centerX = W / 2;
    const centerY = format === 'story' ? H * 0.43 : H * 0.44;
    const radius = format === 'story' ? 320 : 230;

    // Vinyl disc
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#111114';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.stroke();

    // Subtle vinyl grooves
    for (let r = radius * 0.56; r < radius * 0.96; r += 16) {
      ctx.beginPath();
      ctx.arc(centerX, centerY, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Center artwork label
    const labelR = radius * 0.48;
    ctx.beginPath();
    ctx.arc(centerX, centerY, labelR, 0, Math.PI * 2);
    ctx.clip();
    if (img) {
      drawCoverImage(ctx, img, centerX - labelR, centerY - labelR, labelR * 2, labelR * 2);
    } else {
      ctx.fillStyle = accent;
      ctx.fillRect(centerX - labelR, centerY - labelR, labelR * 2, labelR * 2);
    }
    ctx.restore();

    // Center spindle hole
    ctx.beginPath();
    ctx.arc(centerX, centerY, 20, 0, Math.PI * 2);
    ctx.fillStyle = '#0E0E10';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.stroke();
  } else if (template === 'editorial') {
    const artSize = format === 'story' ? 660 : 410;
    const artX = (W - artSize) / 2;
    const artY = format === 'story' ? 360 : 185;

    ctx.save();
    drawRoundedRect(ctx, artX, artY, artSize, artSize, 28);
    ctx.clip();
    if (img) {
      drawCoverImage(ctx, img, artX, artY, artSize, artSize);
    } else {
      const cardGrad = ctx.createLinearGradient(artX, artY, artX + artSize, artY + artSize);
      cardGrad.addColorStop(0, '#FF4D2D');
      cardGrad.addColorStop(1, '#271A15');
      ctx.fillStyle = cardGrad;
      ctx.fillRect(artX, artY, artSize, artSize);
    }
    ctx.restore();

    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    drawRoundedRect(ctx, artX, artY, artSize, artSize, 28);
    ctx.stroke();
  }

  // Main song title, artist, lyric hook, waveform
  ctx.textAlign = 'left';
  const bottomBlockY = format === 'story' ? (template === 'lyric' ? 980 : 1240) : 710;

  if (captionLine.trim()) {
    ctx.fillStyle = template === 'lyric' ? '#F4F4F5' : 'rgba(244,244,245,0.88)';
    ctx.font =
      template === 'lyric'
        ? `600 ${format === 'story' ? 54 : 40}px "Bricolage Grotesque", sans-serif`
        : `500 ${format === 'story' ? 38 : 28}px "Plus Jakarta Sans", sans-serif`;
    const quoteText = template === 'lyric' ? `“${captionLine.trim()}”` : captionLine.trim();
    const lines = wrapText(ctx, quoteText, W - pad * 2, 3);
    const lineHeight = template === 'lyric' ? (format === 'story' ? 68 : 50) : format === 'story' ? 50 : 38;
    const quoteStartY = template === 'lyric' ? (format === 'story' ? 760 : 410) : bottomBlockY - 120;
    lines.forEach((line, i) => {
      ctx.fillText(line, pad, quoteStartY + i * lineHeight);
    });
  }

  // Song Title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 ${format === 'story' ? 72 : 56}px "Bricolage Grotesque", sans-serif`;
  const titleLines = wrapText(ctx, song.title, W - pad * 2, 2);
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, pad, bottomBlockY + idx * (format === 'story' ? 82 : 64));
  });

  // Artist
  const afterTitleY = bottomBlockY + titleLines.length * (format === 'story' ? 82 : 64) - 8;
  ctx.fillStyle = 'rgba(244,244,245,0.72)';
  ctx.font = `500 ${format === 'story' ? 36 : 28}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(song.artist, pad, afterTitleY);

  // Waveform bar
  const waveY = afterTitleY + (format === 'story' ? 56 : 36);
  drawWaveform(ctx, pad, waveY, W - pad * 2, format === 'story' ? 72 : 48, accent);

  // Footer handle + CTA line
  const footerY = H - pad;
  ctx.fillStyle = '#F4F4F5';
  ctx.font = `600 ${format === 'story' ? 30 : 24}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillText(handle.trim() || '@yourhandle', pad, footerY);

  ctx.fillStyle = accent;
  ctx.font = `600 ${format === 'story' ? 28 : 22}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'right';
  ctx.fillText('Use this audio on Instagram', W - pad, footerY);
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    if (typeof canvas.toBlob !== 'function') {
      resolve(null);
      return;
    }
    try {
      canvas.toBlob(resolve, 'image/png', 1.0);
    } catch {
      resolve(null);
    }
  });
}
