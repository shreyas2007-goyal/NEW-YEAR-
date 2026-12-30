export type LetterCategoryId =
  | 'deep-love'
  | 'letter-to-myself'
  | 'favourite-person'
  | 'unspoken-feelings'
  | 'new-beginning';

export type WritingStyleId =
  | 'deep'
  | 'romantic'
  | 'emotional'
  | 'poetic'
  | 'simple'
  | 'playful'
  | 'motivational';

export type ThemeId =
  | 'midnight-gold'
  | 'rose-romance'
  | 'vintage-paper'
  | 'minimal-white'
  | 'dreamy-night-sky';

export type PhotoFrameId =
  | 'classic-polaroid'
  | 'romantic-pink'
  | 'vintage-film'
  | 'midnight-gold'
  | 'minimal-white'
  | 'scrapbook-collage'
  | 'film-strip'
  | 'heart-shaped'
  | 'floral-memory'
  | 'editorial'
  | 'retro-camera'
  | 'aesthetic-journal';

export type PhotoPlacement =
  | 'above'
  | 'between-1'
  | 'between-2'
  | 'end'
  | 'collage'
  | 'memories';

export type MusicCategoryId =
  | 'indian-bollywood'
  | 'international-pop'
  | 'romantic'
  | 'emotional'
  | 'party-celebration'
  | 'motivational'
  | 'instrumental-cinematic'
  | 'personal';

export type SceneAudioSlotId =
  | 'reveal-happy-new-year'
  | 'reveal-2027'
  | 'reveal-name'
  | 'countdown'
  | 'fireworks'
  | 'letter-deep-love'
  | 'letter-friendship'
  | 'letter-emotional'
  | 'letter-motivational';

export type PageRoute =
  | 'home'
  | 'explore'
  | 'create'
  | 'reflection'
  | 'gallery'
  | 'music'
  | 'locked';

export interface MusicExternalLinks {
  spotify?: string;
  youtubeMusic?: string;
  appleMusic?: string;
}

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  album?: string;
  category: MusicCategoryId;
  durationSec: number;
  mood: string;
  /**
   * 'synth' = Built-in original Web Audio API musical composition (plays immediately, royalty-free).
   * 'audio' = Direct licensed audio file URL or user-uploaded local audio.
   * 'external' = Authorized external streaming reference (never scraped or fake-streamed).
   */
  playbackSource: 'synth' | 'audio';
  synthPreset?:
    | 'year-as-it-was'
    | 'raat-ki-baarish'
    | 'chandni-wada'
    | 'dil-ki-baat'
    | 'pehli-nazar'
    | 'shaam-e-yaad'
    | 'khamosh-ishq'
    | 'safar-e-2027'
    | 'midnight-arrival'
    | 'champagne-reverie'
    | 'countdown-pulse'
    | 'fireworks-overture'
    | 'velvet-letter'
    | 'paper-horizon'
    | 'starlit-promise'
    | 'quiet-warmth';
  audioUrl?: string | null;
  instruments?: string;
  creditLine?: string;
  artworkColor?: string;
  artworkAccent?: string;
  artworkUrl?: string | null;
  suggestedScenes?: SceneAudioSlotId[];
  isUserUpload?: boolean;
}

export interface PhotoEditState {
  zoom: number; // 1 to 2.5
  panX: number; // -50 to 50
  panY: number; // -50 to 50
  rotation: number; // 0, 90, 180, 270
  aspect: 'auto' | 'square' | 'portrait' | 'landscape';
}

export interface LetterPhoto {
  id: string;
  mediaId?: string;
  /** In creator/preview mode, dataUrl or objectUrl; on verified receiver, authorized API URL */
  url: string;
  frame: PhotoFrameId;
  placement: PhotoPlacement;
  caption?: string;
  dateLabel?: string;
  description?: string;
  fileName?: string;
  mimeType?: string;
  edit?: PhotoEditState;
}

export interface ScrapbookEntry {
  id: string;
  mediaId?: string;
  url: string;
  frame: PhotoFrameId;
  caption: string;
  dateLabel: string;
  description: string;
  tiltDeg: number;
}

export interface LetterData {
  id: string;
  sealCode?: string;
  senderName: string;
  receiverName: string;
  category: LetterCategoryId;
  writingStyle: WritingStyleId;
  themeId: ThemeId;
  title?: string;
  salutation?: string;
  memory?: string;
  paragraphs: string[];
  closingMessage?: string;
  signature?: string;
  dateStamp?: string;
  musicTrackId?: string;
  customAudioMediaId?: string;
  customAudioUrl?: string;
  customAudioTitle?: string;
  voiceNoteMediaId?: string;
  voiceNoteUrl?: string;
  voicePreset?: {
    voiceName?: string;
    rate?: number;
    pitch?: number;
  };
  photos: LetterPhoto[];
  scrapbook: ScrapbookEntry[];
}

export interface PublishedLetterMeta {
  exists: boolean;
  expired: boolean;
  burned?: boolean;
  requiresPin: boolean;
  burnAfterRead?: boolean;
  sealCode: string;
  themeId: ThemeId;
  category: LetterCategoryId;
  createdAt: string;
  expiresAt: string | null;
}

export interface CreatedLetterResponse {
  letterId: string;
  token: string;
  creatorToken: string;
  sealCode: string;
  shareUrl: string;
  expiresAt: string | null;
  burnAfterRead?: boolean;
  storageMode: 'postgres' | 'firebase' | 'local-file';
}

export interface VerifiedLetterResponse {
  accessToken: string;
  expiresInSec: number;
  burnAfterRead?: boolean;
  burnDeleteAt?: string | null;
  letter: LetterData & {
    sealCode: string;
    createdAt: string;
    expiresAt: string | null;
  };
}

export interface ReflectionAnswers {
  learned: string;
  leavingBehind: string;
  specialPerson: string;
  favouriteMemory: string;
  goal2027: string;
  promiseToSelf: string;
  authorName: string;
  updatedAt: string;
}

export interface LetterDraft {
  senderName: string;
  receiverName: string;
  category: LetterCategoryId;
  writingStyle: WritingStyleId;
  themeId: ThemeId;
  memory: string;
  paragraphs: string[];
  closingMessage: string;
  signature: string;
  musicTrackId: string;
  customAudioMediaId?: string;
  customAudioTitle?: string;
  customAudioLocalUrl?: string;
  voiceNoteMediaId?: string;
  voiceNoteLocalUrl?: string;
  voicePreset?: {
    voiceName?: string;
    rate?: number;
    pitch?: number;
  };
  photos: LetterPhoto[];
  scrapbook: ScrapbookEntry[];
  pinEnabled: boolean;
  pinCode: string;
  burnAfterRead: boolean;
  expiresInDays: 0 | 7 | 30 | 90 | 365;
  updatedAt: string;
}

export type SceneAudioMap = Record<SceneAudioSlotId, string>;

export interface FireworkStyleOption {
  id:
    | 'auto'
    | 'peony'
    | 'chrysanthemum'
    | 'willow'
    | 'heart'
    | 'star'
    | 'double-ring'
    | 'multi-layered'
    | 'crossette';
  label: string;
}
