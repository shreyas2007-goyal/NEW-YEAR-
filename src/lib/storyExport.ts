import QRCode from 'qrcode';
import type { ReflectionAnswers } from '../types';

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawBackdrop(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const bg = ctx.createRadialGradient(W * 0.5, H * 0.25, 60, W * 0.5, H * 0.55, H * 0.8);
  bg.addColorStop(0, '#1B2542');
  bg.addColorStop(0.45, '#0C1222');
  bg.addColorStop(0.85, '#190F18');
  bg.addColorStop(1, '#060810');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Soft gold aura ring
  const glow = ctx.createRadialGradient(W * 0.5, H * 0.42, 40, W * 0.5, H * 0.42, 460);
  glow.addColorStop(0, 'rgba(214, 173, 98, 0.22)');
  glow.addColorStop(0.6, 'rgba(217, 164, 172, 0.08)');
  glow.addColorStop(1, 'rgba(6, 8, 16, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Scattered midnight stars
  for (let i = 0; i < 85; i++) {
    const x = ((i * 213.7) % 1) * W;
    const y = ((i * 371.3) % 1) * H;
    const r = 1 + (i % 3) * 0.9;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(214, 173, 98, 0.42)' : 'rgba(247, 235, 213, 0.26)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sleek 9:16 editorial border
  ctx.strokeStyle = 'rgba(214, 173, 98, 0.36)';
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 48, W - 96, H - 96);
  ctx.strokeStyle = 'rgba(214, 173, 98, 0.14)';
  ctx.lineWidth = 1;
  ctx.strokeRect(66, 66, W - 132, H - 132);
}

/**
 * Generates a 1080×1920 vertical 9:16 Story Card PNG formatted specifically for
 * TikTok, Instagram Reels, YouTube Shorts, and WhatsApp Status ("Tap to Break the Seal" trend).
 */
export async function downloadTikTokInviteStoryPng(opts: {
  shareUrl: string;
  receiverName: string;
  senderName: string;
  sealCode: string;
}): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  drawBackdrop(ctx, W, H);
  ctx.textAlign = 'center';

  ctx.fillStyle = '#D6AD62';
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('POV: SOMEONE WROTE YOU A 2027 LETTER', W / 2, 220);

  ctx.fillStyle = '#F7EBD5';
  ctx.font = '600 68px "Cinzel", Georgia, serif';
  ctx.fillText('A LETTER TO 2027', W / 2, 330);

  ctx.fillStyle = 'rgba(247, 235, 213, 0.72)';
  ctx.font = 'italic 44px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('Sealed privately for', W / 2, 480);

  ctx.fillStyle = '#D6AD62';
  ctx.font = '600 108px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(opts.receiverName, W / 2, 600);

  // Crisp QR plate
  const qrData = await QRCode.toDataURL(opts.shareUrl, {
    width: 620,
    margin: 2,
    errorCorrectionLevel: 'H',
    color: { dark: '#10182B', light: '#F7EBD5' },
  });
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = qrData;
  });

  const plate = 560;
  const px = (W - plate) / 2;
  const py = 720;
  ctx.fillStyle = '#F7EBD5';
  ctx.fillRect(px, py, plate, plate);
  ctx.strokeStyle = '#D6AD62';
  ctx.lineWidth = 4;
  ctx.strokeRect(px - 18, py - 18, plate + 36, plate + 36);
  ctx.drawImage(img, px + 26, py + 26, plate - 52, plate - 52);

  ctx.fillStyle = '#D6AD62';
  ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`SEAL · ${opts.sealCode}`, W / 2, py + plate + 88);

  ctx.fillStyle = '#F7EBD5';
  ctx.font = 'italic 40px "Cormorant Garamond", Georgia, serif';
  const lines = wrapText(ctx, 'Scan to enter your name, break the wax seal & listen aloud.', 780);
  let y = py + plate + 170;
  for (const l of lines) {
    ctx.fillText(l, W / 2, y);
    y += 54;
  }

  ctx.fillStyle = 'rgba(247, 235, 213, 0.56)';
  ctx.font = '400 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`FROM ${opts.senderName.toUpperCase()}`, W / 2, H - 230);

  ctx.fillStyle = '#D6AD62';
  ctx.font = '500 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('#ALetterTo2027  ·  #HappyNewYear2027', W / 2, H - 140);

  const link = document.createElement('a');
  const safe = opts.receiverName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24) || 'letter';
  link.download = `tiktok-story-2027-${safe}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

/**
 * Generates a 1080×1920 vertical 9:16 "My 2026 Wrapped" TikTok / Reels recap card PNG.
 */
export async function downloadTikTokWrappedStoryPng(answers: ReflectionAnswers): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  drawBackdrop(ctx, W, H);
  ctx.textAlign = 'center';

  ctx.fillStyle = '#D6AD62';
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('YEAR-END RECAP · 2026 → 2027', W / 2, 180);

  ctx.fillStyle = '#F7EBD5';
  ctx.font = '600 96px "Cinzel", Georgia, serif';
  ctx.fillText('MY 2026', W / 2, 290);

  if (answers.authorName.trim()) {
    ctx.fillStyle = '#D9A4AC';
    ctx.font = 'italic 40px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(`Written by ${answers.authorName.trim()}`, W / 2, 355);
  }

  const blocks = [
    { label: 'WHAT I LEARNED', val: answers.learned },
    { label: 'LEAVING BEHIND', val: answers.leavingBehind },
    { label: 'WHO MADE IT SPECIAL', val: answers.specialPerson },
    { label: 'FAVOURITE MEMORY', val: answers.favouriteMemory },
    { label: 'MY 2027 GOAL', val: answers.goal2027 },
    { label: 'PROMISE TO MYSELF', val: answers.promiseToSelf },
  ];

  let y = 460;
  for (const b of blocks) {
    ctx.fillStyle = '#D6AD62';
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(b.label, W / 2, y);
    y += 46;

    ctx.fillStyle = b.val.trim() ? '#F7EBD5' : 'rgba(247, 235, 213, 0.35)';
    ctx.font = 'italic 36px "Cormorant Garamond", Georgia, serif';
    const lines = wrapText(ctx, b.val.trim() || '—', 820).slice(0, 2);
    for (const l of lines) {
      ctx.fillText(l, W / 2, y);
      y += 44;
    }
    y += 38;
    ctx.strokeStyle = 'rgba(214, 173, 98, 0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(260, y);
    ctx.lineTo(W - 260, y);
    ctx.stroke();
    y += 56;
  }

  ctx.fillStyle = '#D6AD62';
  ctx.font = 'italic 44px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('“2027 is yours to write.”', W / 2, H - 205);

  ctx.fillStyle = 'rgba(247, 235, 213, 0.65)';
  ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('#ALetterTo2027  ·  #My2026Recap', W / 2, H - 135);

  const link = document.createElement('a');
  link.download = 'my-2026-tiktok-story.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
}
