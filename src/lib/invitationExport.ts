import QRCode from 'qrcode';
import type { ReflectionAnswers } from '../types';

function drawCornerFiligree(ctx: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number, color: string) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y + dy * 48);
  ctx.lineTo(x, y);
  ctx.lineTo(x + dx * 48, y);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + dx * 12, y + dy * 6);
  ctx.lineTo(x + dx * 18, y + dy * 12);
  ctx.lineTo(x + dx * 12, y + dy * 18);
  ctx.lineTo(x + dx * 6, y + dy * 12);
  ctx.closePath();
  ctx.fill();
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function generateQrDataUrl(url: string, size = 512): Promise<string> {
  return QRCode.toDataURL(url, {
    width: size,
    margin: 2,
    errorCorrectionLevel: 'H',
    color: {
      dark: '#10182B',
      light: '#F7EBD5',
    },
  });
}

export async function downloadQrPng(url: string, receiverName: string): Promise<void> {
  const qrDataUrl = await generateQrDataUrl(url, 900);
  const link = document.createElement('a');
  const safe = receiverName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24) || 'letter';
  link.download = `a-letter-to-2027-qr-${safe}.png`;
  link.href = qrDataUrl;
  link.click();
}

export async function downloadInvitationCardPng(opts: {
  shareUrl: string;
  receiverName: string;
  senderName: string;
  sealCode: string;
  invitationNote?: string;
}): Promise<void> {
  const W = 1200;
  const H = 1680;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  // Midnight & navy atmospheric background
  const bg = ctx.createRadialGradient(W * 0.5, H * 0.24, 60, W * 0.5, H * 0.5, H * 0.85);
  bg.addColorStop(0, '#16213B');
  bg.addColorStop(0.55, '#0B101E');
  bg.addColorStop(1, '#06080E');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle scattered champagne stars
  for (let i = 0; i < 65; i++) {
    const sx = ((i * 197.3) % 1) * W;
    const sy = ((i * 319.7) % 1) * H;
    const sr = 0.8 + (i % 3) * 0.7;
    ctx.fillStyle = i % 4 === 0 ? 'rgba(214, 173, 98, 0.35)' : 'rgba(247, 235, 213, 0.22)';
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outer & inner hairline gilt frames
  ctx.strokeStyle = 'rgba(214, 173, 98, 0.42)';
  ctx.lineWidth = 2;
  ctx.strokeRect(56, 56, W - 112, H - 112);

  ctx.strokeStyle = 'rgba(214, 173, 98, 0.18)';
  ctx.lineWidth = 1;
  ctx.strokeRect(74, 74, W - 148, H - 148);

  drawCornerFiligree(ctx, 56, 56, 1, 1, '#D6AD62');
  drawCornerFiligree(ctx, W - 56, 56, -1, 1, '#D6AD62');
  drawCornerFiligree(ctx, 56, H - 56, 1, -1, '#D6AD62');
  drawCornerFiligree(ctx, W - 56, H - 56, -1, -1, '#D6AD62');

  // Branding header
  ctx.textAlign = 'center';
  ctx.fillStyle = '#D6AD62';
  ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('PRIVATE NEW YEAR LETTER', W / 2, 175);

  ctx.fillStyle = '#F7EBD5';
  ctx.font = '600 66px "Cinzel", Georgia, serif';
  ctx.fillText('A LETTER TO 2027', W / 2, 260);

  // Ornamental rule
  ctx.strokeStyle = 'rgba(214, 173, 98, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 140, 305);
  ctx.lineTo(W / 2 + 140, 305);
  ctx.stroke();

  // Receiver heading
  ctx.fillStyle = 'rgba(247, 235, 213, 0.65)';
  ctx.font = 'italic 34px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('Sealed exclusively for', W / 2, 395);

  ctx.fillStyle = '#D6AD62';
  ctx.font = '600 84px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(opts.receiverName, W / 2, 488);

  // Warm ivory framed QR plate
  const qrDataUrl = await generateQrDataUrl(opts.shareUrl, 600);
  const qrImg = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = qrDataUrl;
  });

  const plateSize = 540;
  const plateX = (W - plateSize) / 2;
  const plateY = 560;
  ctx.fillStyle = '#F7EBD5';
  ctx.fillRect(plateX, plateY, plateSize, plateSize);
  ctx.strokeStyle = '#D6AD62';
  ctx.lineWidth = 4;
  ctx.strokeRect(plateX - 16, plateY - 16, plateSize + 32, plateSize + 32);
  ctx.drawImage(qrImg, plateX + 26, plateY + 26, plateSize - 52, plateSize - 52);

  // Seal code badge
  ctx.fillStyle = 'rgba(214, 173, 98, 0.85)';
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`SEAL CODE · ${opts.sealCode}`, W / 2, plateY + plateSize + 86);

  // Invitation note
  const note =
    opts.invitationNote?.trim() ||
    'Scan this invitation and enter your name to break the wax seal and read what was written for you.';
  ctx.fillStyle = 'rgba(247, 235, 213, 0.86)';
  ctx.font = '400 32px "Cormorant Garamond", Georgia, serif';
  const noteLines = wrapLines(ctx, note, 780);
  let y = plateY + plateSize + 165;
  for (const line of noteLines.slice(0, 3)) {
    ctx.fillText(line, W / 2, y);
    y += 46;
  }

  // From line
  ctx.fillStyle = 'rgba(247, 235, 213, 0.56)';
  ctx.font = '400 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('FROM', W / 2, H - 240);

  ctx.fillStyle = '#F7EBD5';
  ctx.font = 'italic 54px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(opts.senderName, W / 2, H - 178);

  ctx.fillStyle = 'rgba(214, 173, 98, 0.55)';
  ctx.font = '400 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Private & Name-Verified · Content never stored inside this QR code', W / 2, H - 110);

  const link = document.createElement('a');
  const safe = opts.receiverName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24) || 'letter';
  link.download = `invitation-to-2027-${safe}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export async function downloadReflectionCardPng(answers: ReflectionAnswers): Promise<void> {
  const W = 1200;
  const H = 1660;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#090C16');
  grad.addColorStop(0.5, '#10182B');
  grad.addColorStop(1, '#1A111A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(214, 173, 98, 0.38)';
  ctx.lineWidth = 2;
  ctx.strokeRect(52, 52, W - 104, H - 104);
  drawCornerFiligree(ctx, 52, 52, 1, 1, '#D6AD62');
  drawCornerFiligree(ctx, W - 52, 52, -1, 1, '#D6AD62');
  drawCornerFiligree(ctx, 52, H - 52, 1, -1, '#D6AD62');
  drawCornerFiligree(ctx, W - 52, H - 52, -1, -1, '#D6AD62');

  ctx.textAlign = 'center';
  ctx.fillStyle = '#D6AD62';
  ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('A LETTER TO 2027 · MEMORY CARD', W / 2, 138);

  ctx.fillStyle = '#F7EBD5';
  ctx.font = '600 62px "Cinzel", Georgia, serif';
  ctx.fillText('MY 2026', W / 2, 214);

  if (answers.authorName.trim()) {
    ctx.fillStyle = 'rgba(247, 235, 213, 0.65)';
    ctx.font = 'italic 30px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(`Written by ${answers.authorName.trim()}`, W / 2, 260);
  }

  const sections: Array<{ q: string; a: string }> = [
    { q: 'What I learned in 2026', a: answers.learned },
    { q: 'What I am leaving behind', a: answers.leavingBehind },
    { q: 'Who made my 2026 special', a: answers.specialPerson },
    { q: 'My favourite memory', a: answers.favouriteMemory },
    { q: 'What I want to achieve in 2027', a: answers.goal2027 },
    { q: 'One promise I am making to myself', a: answers.promiseToSelf },
  ];

  ctx.textAlign = 'left';
  let y = 340;
  for (const sec of sections) {
    ctx.fillStyle = '#D6AD62';
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(sec.q.toUpperCase(), 118, y);
    y += 38;

    ctx.fillStyle = sec.a.trim() ? '#F7EBD5' : 'rgba(247, 235, 213, 0.35)';
    ctx.font = '400 28px "Cormorant Garamond", Georgia, serif';
    const lines = wrapLines(ctx, sec.a.trim() || '—', W - 236).slice(0, 3);
    for (const line of lines) {
      ctx.fillText(line, 118, y);
      y += 36;
    }

    y += 18;
    ctx.strokeStyle = 'rgba(214, 173, 98, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(118, y);
    ctx.lineTo(W - 118, y);
    ctx.stroke();
    y += 42;
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(214, 173, 98, 0.6)';
  ctx.font = 'italic 26px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('“2027 is yours to write.”', W / 2, H - 102);

  const link = document.createElement('a');
  link.download = 'my-2026-memory-card.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
}
