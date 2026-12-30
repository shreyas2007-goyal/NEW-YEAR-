import type {
  CreatedLetterResponse,
  LetterDraft,
  PublishedLetterMeta,
  VerifiedLetterResponse,
} from '../types';

export async function checkApiHealth(): Promise<{ ok: boolean; storageMode: 'postgres' | 'firebase' | 'local-file' }> {
  const res = await fetch('/api/health', { cache: 'no-store' });
  if (!res.ok) throw new Error('Backend service unavailable.');
  return (await res.json()) as { ok: boolean; storageMode: 'postgres' | 'firebase' | 'local-file' };
}

export async function uploadLetterMedia(
  dataUrl: string,
  fileName?: string
): Promise<{ mediaId: string; mimeType: string; sizeBytes: number }> {
  const res = await fetch('/api/media/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ dataUrl, fileName }),
  });
  const payload = (await res.json()) as { mediaId?: string; mimeType?: string; sizeBytes?: number; error?: string };
  if (!res.ok || !payload.mediaId) {
    throw new Error(payload.error || 'Failed to upload media file.');
  }
  return {
    mediaId: payload.mediaId,
    mimeType: payload.mimeType || 'image/jpeg',
    sizeBytes: payload.sizeBytes || 0,
  };
}

export async function uploadLetterPhoto(dataUrl: string, fileName?: string) {
  return uploadLetterMedia(dataUrl, fileName);
}

export async function createPublishedLetter(draft: LetterDraft): Promise<CreatedLetterResponse> {
  const body = {
    senderName: draft.senderName,
    receiverName: draft.receiverName,
    category: draft.category,
    writingStyle: draft.writingStyle,
    themeId: draft.themeId,
    memory: draft.memory,
    paragraphs: draft.paragraphs,
    closingMessage: draft.closingMessage,
    signature: draft.signature || draft.senderName,
    musicTrackId: draft.musicTrackId,
    customAudioMediaId: draft.customAudioMediaId || undefined,
    customAudioTitle: draft.customAudioTitle || undefined,
    voiceNoteMediaId: draft.voiceNoteMediaId || undefined,
    voicePreset: draft.voicePreset || undefined,
    pinEnabled: draft.pinEnabled,
    pinCode: draft.pinEnabled ? draft.pinCode : undefined,
    burnAfterRead: draft.burnAfterRead !== false,
    expiresInDays: draft.expiresInDays,
    photos: draft.photos
      .filter((p) => Boolean(p.mediaId))
      .map((p) => ({
        id: p.id,
        mediaId: p.mediaId,
        frame: p.frame,
        placement: p.placement,
        caption: p.caption || '',
        dateLabel: p.dateLabel || '',
        description: p.description || '',
      })),
    scrapbook: draft.scrapbook
      .filter((s) => Boolean(s.mediaId))
      .map((s) => ({
        id: s.id,
        mediaId: s.mediaId,
        frame: s.frame,
        caption: s.caption || '',
        dateLabel: s.dateLabel || '',
        description: s.description || '',
        tiltDeg: s.tiltDeg || 0,
      })),
  };

  const res = await fetch('/api/letters', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const payload = (await res.json()) as CreatedLetterResponse & { error?: string };
  if (!res.ok) {
    throw new Error(payload.error || 'Could not publish your letter right now.');
  }
  return payload;
}

export async function fetchLetterMeta(token: string): Promise<PublishedLetterMeta> {
  const res = await fetch(`/api/letters/${encodeURIComponent(token)}/meta`, {
    cache: 'no-store',
  });
  const payload = (await res.json()) as PublishedLetterMeta & { error?: string };
  if (!res.ok) {
    throw new Error(payload.error || 'This letter link is invalid or has expired.');
  }
  return payload;
}

export async function verifyAndUnlockLetter(
  token: string,
  name: string,
  pin?: string
): Promise<VerifiedLetterResponse> {
  const res = await fetch(`/api/letters/${encodeURIComponent(token)}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, pin }),
  });
  const payload = (await res.json()) as VerifiedLetterResponse & { error?: string };
  if (!res.ok) {
    throw new Error(payload.error || 'Verification failed. Please try again.');
  }
  return payload;
}

export async function deletePublishedLetter(token: string, creatorToken: string): Promise<void> {
  const res = await fetch(`/api/letters/${encodeURIComponent(token)}/owner`, {
    method: 'DELETE',
    headers: { 'x-creator-token': creatorToken },
  });
  if (!res.ok) {
    const payload = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(payload.error || 'Could not delete letter.');
  }
}

export async function burnLetterNow(token: string, accessToken: string): Promise<void> {
  const res = await fetch(`/api/letters/${encodeURIComponent(token)}/burn`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const payload = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(payload.error || 'Could not delete letter right now.');
  }
}

export async function checkOwnerLetterStatus(
  token: string,
  creatorToken: string
): Promise<'active' | 'burned' | 'missing'> {
  try {
    const res = await fetch(`/api/letters/${encodeURIComponent(token)}/owner`, {
      method: 'GET',
      cache: 'no-store',
      headers: { 'x-creator-token': creatorToken },
    });
    if (res.status === 404 || res.status === 410 || res.status === 403) return 'missing';
    if (!res.ok) return 'active'; // Keep pending card safe on transient network error
    const data = (await res.json()) as { burned?: boolean; expiresAt?: string | null };
    if (data.burned) return 'burned';
    if (data.expiresAt && new Date(data.expiresAt).getTime() < Date.now()) return 'missing';
    return 'active';
  } catch {
    return 'active'; // Never destroy user's unshared link during brief offline/app switch
  }
}
