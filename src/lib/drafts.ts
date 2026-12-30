import type { CreatedLetterResponse, LetterDraft, ReflectionAnswers } from '../types';

const DRAFT_KEY = 'letter2027_creator_draft_v1';
const PUBLISHED_HISTORY_KEY = 'letter2027_published_v1';
const PENDING_SHARE_KEY = 'letter2027_pending_share_v1';
const PENDING_SHARE_TTL_MS = 24 * 60 * 60 * 1000; // Auto-expire unshared pointer after 24h
const REFLECTION_KEY = 'letter2027_my2026_v1';

export interface PendingShareEntry {
  created: CreatedLetterResponse;
  receiverName: string;
  senderName: string;
  copied: boolean;
  attemptedShare: boolean;
  savedAt: number;
}

export const EMPTY_DRAFT: LetterDraft = {
  senderName: '',
  receiverName: '',
  category: 'deep-love',
  writingStyle: 'deep',
  themeId: 'midnight-gold',
  memory: '',
  paragraphs: [''],
  closingMessage: '',
  signature: '',
  musicTrackId: 'lib-almost-bliss',
  photos: [],
  scrapbook: [],
  pinEnabled: false,
  pinCode: '',
  burnAfterRead: false,
  expiresInDays: 90,
  updatedAt: new Date().toISOString(),
};

export const EMPTY_REFLECTION: ReflectionAnswers = {
  learned: '',
  leavingBehind: '',
  specialPerson: '',
  favouriteMemory: '',
  goal2027: '',
  promiseToSelf: '',
  authorName: '',
  updatedAt: new Date().toISOString(),
};

export function loadDraft(): LetterDraft {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return EMPTY_DRAFT;
    const parsed = JSON.parse(raw) as Partial<LetterDraft>;
    return {
      ...EMPTY_DRAFT,
      ...parsed,
      paragraphs:
        Array.isArray(parsed.paragraphs) && parsed.paragraphs.length > 0
          ? parsed.paragraphs
          : [''],
      photos: Array.isArray(parsed.photos) ? parsed.photos : [],
      scrapbook: Array.isArray(parsed.scrapbook) ? parsed.scrapbook : [],
    };
  } catch {
    return EMPTY_DRAFT;
  }
}

export function saveDraft(draft: LetterDraft): void {
  try {
    // Strip huge ephemeral base64 URLs only if quota exceeded; try saving full first
    const payload = { ...draft, updatedAt: new Date().toISOString() };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
  } catch {
    try {
      const lighter = {
        ...draft,
        photos: [],
        scrapbook: [],
        updatedAt: new Date().toISOString(),
      };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(lighter));
    } catch {
      // ignore storage unavailability
    }
  }
}

export function clearDraft(): void {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    // ignore
  }
}

export function savePendingShare(entry: Omit<PendingShareEntry, 'savedAt'>): void {
  try {
    const payload: PendingShareEntry = { ...entry, savedAt: Date.now() };
    localStorage.setItem(PENDING_SHARE_KEY, JSON.stringify(payload));
  } catch {
    // ignore
  }
}

export function loadPendingShare(): PendingShareEntry | null {
  try {
    const raw = localStorage.getItem(PENDING_SHARE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingShareEntry>;
    if (
      !parsed?.created?.token ||
      !parsed?.created?.shareUrl ||
      typeof parsed.savedAt !== 'number' ||
      Date.now() - parsed.savedAt > PENDING_SHARE_TTL_MS
    ) {
      localStorage.removeItem(PENDING_SHARE_KEY);
      return null;
    }
    return {
      created: parsed.created,
      receiverName: typeof parsed.receiverName === 'string' ? parsed.receiverName : 'Receiver',
      senderName: typeof parsed.senderName === 'string' ? parsed.senderName : 'Sender',
      copied: Boolean(parsed.copied),
      attemptedShare: Boolean(parsed.attemptedShare),
      savedAt: parsed.savedAt,
    };
  } catch {
    return null;
  }
}

export function updatePendingShareFlags(patch: {
  copied?: boolean;
  attemptedShare?: boolean;
}): void {
  const existing = loadPendingShare();
  if (!existing) return;
  savePendingShare({
    created: existing.created,
    receiverName: existing.receiverName,
    senderName: existing.senderName,
    copied: patch.copied ?? existing.copied,
    attemptedShare: patch.attemptedShare ?? existing.attemptedShare,
  });
}

export function clearPendingShare(): void {
  try {
    localStorage.removeItem(PENDING_SHARE_KEY);
    sessionStorage.removeItem(PENDING_SHARE_KEY);
  } catch {
    // ignore
  }
}

export function purgeAllCreatorLocalData(): void {
  try {
    localStorage.removeItem(DRAFT_KEY);
    localStorage.removeItem(PUBLISHED_HISTORY_KEY);
    localStorage.removeItem(PENDING_SHARE_KEY);
    sessionStorage.removeItem(DRAFT_KEY);
    sessionStorage.removeItem(PUBLISHED_HISTORY_KEY);
    sessionStorage.removeItem(PENDING_SHARE_KEY);
  } catch {
    // ignore
  }
}

export function purgeLegacyPublishedHistory(): void {
  try {
    localStorage.removeItem(PUBLISHED_HISTORY_KEY);
    sessionStorage.removeItem(PUBLISHED_HISTORY_KEY);
  } catch {
    // ignore
  }
}

export function savePublishedEntry(_entry: CreatedLetterResponse & { receiverName: string; senderName: string }): void {
  // Deliberately disabled for privacy: never leave previous users' names, tokens, or links on this device.
  purgeLegacyPublishedHistory();
}

export function loadPublishedHistory(): Array<CreatedLetterResponse & { receiverName: string; senderName: string }> {
  purgeLegacyPublishedHistory();
  return [];
}

export function removePublishedEntry(_letterId: string): void {
  purgeLegacyPublishedHistory();
}

export function loadReflection(): ReflectionAnswers {
  try {
    const raw = localStorage.getItem(REFLECTION_KEY);
    if (!raw) return EMPTY_REFLECTION;
    return { ...EMPTY_REFLECTION, ...(JSON.parse(raw) as Partial<ReflectionAnswers>) };
  } catch {
    return EMPTY_REFLECTION;
  }
}

export function saveReflection(ans: ReflectionAnswers): void {
  try {
    localStorage.setItem(
      REFLECTION_KEY,
      JSON.stringify({ ...ans, updatedAt: new Date().toISOString() })
    );
  } catch {
    // ignore
  }
}
