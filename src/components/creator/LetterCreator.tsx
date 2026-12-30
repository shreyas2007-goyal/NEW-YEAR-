import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ImagePlus,
  Plus,
  Trash2,
  Eye,
  Send,
  Lock,
  Music2,
  Sparkles,
  Check,
  RotateCcw,
  Volume2,
  Upload,
} from 'lucide-react';
import type {
  CreatedLetterResponse,
  LetterData,
  LetterDraft,
  LetterPhoto,
  PhotoFrameId,
  ScrapbookEntry,
} from '../../types';
import { LETTER_CATEGORIES, STARTER_TEMPLATES, WRITING_STYLES } from '../../data/sampleLetters';
import { THEME_LIST } from '../../data/themes';
import { FRAME_MAP } from '../../data/frames';
import { LOVE_TUNE_PRESET_IDS } from '../../data/musicCatalog';
import {
  OCCASION_GROUPS,
  OCCASION_TEMPLATES,
  type OccasionGroupId,
  type OccasionTemplate,
} from '../../data/occasionTemplates';
import { useMusic } from '../../audio/MusicContext';
import {
  clearDraft,
  clearPendingShare,
  EMPTY_DRAFT,
  loadDraft,
  loadPendingShare,
  purgeAllCreatorLocalData,
  saveDraft,
  savePendingShare,
  updatePendingShareFlags,
  type PendingShareEntry,
} from '../../lib/drafts';
import { DEFAULT_PHOTO_EDIT, normalizeImageForUpload } from '../../lib/imageEditor';
import {
  checkOwnerLetterStatus,
  createPublishedLetter,
  deletePublishedLetter,
  uploadLetterMedia,
  uploadLetterPhoto,
} from '../../lib/api';
import { readFileAsDataUrl } from '../../lib/imageEditor';
import { EnvelopeStage } from '../letters/EnvelopeStage';
import { PhotoEditorModal } from './PhotoEditorModal';
import { QrInviteCard } from './QrInviteCard';
import { VoiceRecorderWidget } from './VoiceRecorderWidget';
import { voiceReader } from '../../audio/voiceReader';
import { OpeningExperience } from '../cinema/OpeningExperience';

interface LetterCreatorProps {
  onPreviewReceiver: (token: string) => void;
  initialThemeId?: LetterDraft['themeId'];
  initialFrameId?: PhotoFrameId;
}

export function LetterCreator({
  initialThemeId,
  initialFrameId,
}: LetterCreatorProps) {
  const { tracks, selectAndPlay, playCustomUrl } = useMusic();
  const [draft, setDraft] = useState<LetterDraft>(() => {
    const loaded = loadDraft();
    return initialThemeId ? { ...loaded, themeId: initialThemeId } : loaded;
  });
  const [activeTab, setActiveTab] = useState<'write' | 'photos' | 'preview' | 'qr'>('write');
  const [editingPhoto, setEditingPhoto] = useState<{ photo: LetterPhoto; isScrapbook: boolean } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [created, setCreated] = useState<CreatedLetterResponse | null>(null);
  const [createdMeta, setCreatedMeta] = useState<{ receiverName: string; senderName: string } | null>(null);
  const [shareFlags, setShareFlags] = useState<{ copied: boolean; attemptedShare: boolean }>({
    copied: false,
    attemptedShare: false,
  });
  const [pausedPending, setPausedPending] = useState<PendingShareEntry | null>(null);
  const [deletingPending, setDeletingPending] = useState(false);
  const [occasionFilter, setOccasionFilter] = useState<OccasionGroupId>('all');
  const [showTemplates, setShowTemplates] = useState(true);
  const [showRevealPreview, setShowRevealPreview] = useState(false);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const scrapbookInputRef = useRef<HTMLInputElement | null>(null);
  const customSongInputRef = useRef<HTMLInputElement | null>(null);

  // Restore any unshared QR link safely behind a privacy-masked banner (never leaks name to strangers,
  // and never loses the sender's work if they switched apps or closed the tab before sharing!).
  // Automatically clears itself if the server reports the receiver already opened it.
  useEffect(() => {
    const pending = loadPendingShare();
    if (!pending) return;
    let active = true;
    void checkOwnerLetterStatus(pending.created.token, pending.created.creatorToken).then((status) => {
      if (!active) return;
      if (status === 'burned' || status === 'missing') {
        clearPendingShare();
        setPausedPending(null);
        if (status === 'burned') {
          setNotice('Your earlier link was already opened and cleared from this device.');
          window.setTimeout(() => setNotice(null), 5000);
        }
      } else {
        setPausedPending(pending);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Auto-save active draft cleanly to localStorage (skip on QR tab so wiped content is never re-saved)
  useEffect(() => {
    if (activeTab === 'qr') return;
    const isEmpty =
      !draft.senderName.trim() &&
      !draft.receiverName.trim() &&
      !draft.memory.trim() &&
      !draft.closingMessage.trim() &&
      draft.paragraphs.every((p) => !p.trim()) &&
      draft.photos.length === 0 &&
      draft.scrapbook.length === 0 &&
      !draft.customAudioMediaId &&
      !draft.voiceNoteMediaId;
    if (isEmpty) {
      clearDraft();
      return;
    }
    const t = window.setTimeout(() => saveDraft(draft), 350);
    return () => window.clearTimeout(t);
  }, [draft, activeTab]);

  const wipeCreatorSession = (msg?: string) => {
    purgeAllCreatorLocalData();
    setCreated(null);
    setCreatedMeta(null);
    setPausedPending(null);
    setShareFlags({ copied: false, attemptedShare: false });
    setDraft((prev) => {
      if (prev.customAudioLocalUrl?.startsWith('blob:')) URL.revokeObjectURL(prev.customAudioLocalUrl);
      if (prev.voiceNoteLocalUrl?.startsWith('blob:')) URL.revokeObjectURL(prev.voiceNoteLocalUrl);
      return { ...EMPTY_DRAFT, updatedAt: new Date().toISOString() };
    });
    setActiveTab('write');
    if (msg) {
      setNotice(msg);
      window.setTimeout(() => setNotice(null), 6500);
    }
  };

  const playableTracks = tracks;

  const handleCustomSongUpload = async (file: File) => {
    setError(null);
    if (file.size > 11.5 * 1024 * 1024) {
      setError('Personal song attached to a shareable letter must be 11.5 MB or smaller.');
      return;
    }
    setUploadingAudio(true);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const uploaded = await uploadLetterMedia(dataUrl, file.name);
      const localUrl = URL.createObjectURL(file);
      const title = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      setDraft((prev) => ({
        ...prev,
        customAudioMediaId: uploaded.mediaId,
        customAudioTitle: title || 'Personal Song',
        customAudioLocalUrl: localUrl,
      }));
      void playCustomUrl(localUrl, title || 'Personal Song');
      setNotice(`Attached "${title}" to this letter — your receiver will hear it when opening the wax seal!`);
      window.setTimeout(() => setNotice(null), 4500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not attach song file.');
    } finally {
      setUploadingAudio(false);
    }
  };

  const handleVoiceNoteReady = async (blob: Blob, previewUrl: string) => {
    setError(null);
    setUploadingAudio(true);
    try {
      const file = new File([blob], 'voice-note.webm', { type: blob.type || 'audio/webm' });
      const dataUrl = await readFileAsDataUrl(file);
      const uploaded = await uploadLetterMedia(dataUrl, file.name);
      setDraft((prev) => ({
        ...prev,
        voiceNoteMediaId: uploaded.mediaId,
        voiceNoteLocalUrl: previewUrl,
      }));
      setNotice('Your voice note is attached privately to this letter!');
      window.setTimeout(() => setNotice(null), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload recorded voice note.');
    } finally {
      setUploadingAudio(false);
    }
  };

  const updateDraft = <K extends keyof LetterDraft>(key: K, val: LetterDraft[K]) => {
    setDraft((prev) => ({ ...prev, [key]: val }));
  };

  // Explicit opt-in starter text — NEVER overwrites user text without asking permission!
  const handleInsertStarter = () => {
    const hasContent = draft.paragraphs.some((p) => p.trim().length > 0);
    if (hasContent) {
      const ok = window.confirm(
        'Replace your current letter paragraphs with a starter draft? Cancel to keep your own writing untouched.'
      );
      if (!ok) return;
    }
    const tpl = STARTER_TEMPLATES[draft.writingStyle];
    setDraft((prev) => ({
      ...prev,
      memory: prev.memory.trim() ? prev.memory : tpl.memory,
      paragraphs: [...tpl.paragraphs],
      closingMessage: prev.closingMessage.trim() ? prev.closingMessage : tpl.closing,
      signature: prev.signature.trim() ? prev.signature : (prev.senderName.trim() || tpl.signature),
    }));
    setNotice(`Loaded the full "${tpl.title}" (${draft.writingStyle}) letter. Edit every line freely!`);
    window.setTimeout(() => setNotice(null), 4000);
  };

  const handleParagraphChange = (idx: number, val: string) => {
    setDraft((prev) => {
      const next = [...prev.paragraphs];
      next[idx] = val;
      return { ...prev, paragraphs: next };
    });
  };

  const addParagraph = () => {
    if (draft.paragraphs.length >= 15) return;
    setDraft((prev) => ({ ...prev, paragraphs: [...prev.paragraphs, ''] }));
  };

  const removeParagraph = (idx: number) => {
    if (draft.paragraphs.length <= 1) return;
    setDraft((prev) => ({
      ...prev,
      paragraphs: prev.paragraphs.filter((_, i) => i !== idx),
    }));
  };

  const processSelectedFiles = async (files: FileList | File[], target: 'letter' | 'scrapbook') => {
    const list = Array.from(files);
    if (list.length === 0) return;
    setError(null);
    setUploading(true);

    try {
      const maxRemaining =
        target === 'scrapbook'
          ? Math.max(0, 5 - draft.scrapbook.length)
          : Math.max(0, 8 - draft.photos.length);

      if (maxRemaining === 0) {
        throw new Error(
          target === 'scrapbook'
            ? 'Our Memories scrapbook supports up to 5 photographs.'
            : 'Each letter supports up to 8 embedded photographs.'
        );
      }

      const defaultFrame: PhotoFrameId = initialFrameId || (target === 'scrapbook' ? 'classic-polaroid' : 'midnight-gold');

      for (const file of list.slice(0, maxRemaining)) {
        const normalized = await normalizeImageForUpload(file);
        const uploaded = await uploadLetterPhoto(normalized.dataUrl, file.name);
        const id = `ph_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

        if (target === 'scrapbook') {
          const idx = draft.scrapbook.length;
          const entry: ScrapbookEntry = {
            id,
            mediaId: uploaded.mediaId,
            url: normalized.dataUrl,
            frame: defaultFrame,
            caption: '',
            dateLabel: '2026',
            description: '',
            tiltDeg: idx % 2 === 0 ? -2.2 : 2,
          };
          setDraft((prev) => ({
            ...prev,
            scrapbook: [...prev.scrapbook, entry].slice(0, 5),
          }));
        } else {
          const newPhoto: LetterPhoto = {
            id,
            mediaId: uploaded.mediaId,
            url: normalized.dataUrl,
            frame: defaultFrame,
            placement: draft.photos.length === 0 ? 'above' : 'between-1',
            caption: '',
            dateLabel: '',
            fileName: file.name,
            mimeType: uploaded.mimeType,
            edit: { ...DEFAULT_PHOTO_EDIT },
          };
          setDraft((prev) => ({
            ...prev,
            photos: [...prev.photos, newPhoto].slice(0, 8),
          }));
        }
      }

      setNotice(
        target === 'scrapbook'
          ? 'Added to Our Memories scrapbook. Tap any photo to crop, frame, or caption.'
          : 'Photograph uploaded privately. Tap it to crop, rotate, or pick one of 12 frames.'
      );
      window.setTimeout(() => setNotice(null), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveEditedPhoto = async (updated: LetterPhoto, flattenedDataUrl: string) => {
    setUploading(true);
    setError(null);
    try {
      const uploaded = await uploadLetterPhoto(flattenedDataUrl, updated.fileName || 'edited.jpg');
      if (editingPhoto?.isScrapbook) {
        setDraft((prev) => ({
          ...prev,
          scrapbook: prev.scrapbook.map((s) =>
            s.id === updated.id
              ? {
                  ...s,
                  mediaId: uploaded.mediaId,
                  url: flattenedDataUrl,
                  frame: updated.frame,
                  caption: updated.caption || '',
                  dateLabel: updated.dateLabel || '',
                  description: updated.description || '',
                }
              : s
          ),
        }));
      } else {
        setDraft((prev) => ({
          ...prev,
          photos: prev.photos.map((p) =>
            p.id === updated.id ? { ...updated, mediaId: uploaded.mediaId } : p
          ),
        }));
      }
      setEditingPhoto(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save edited photo.');
    } finally {
      setUploading(false);
    }
  };

  const handlePublish = async () => {
    setError(null);
    if (!draft.senderName.trim()) {
      setError('Please enter your name (Sender).');
      setActiveTab('write');
      return;
    }
    if (!draft.receiverName.trim()) {
      setError('Please enter the receiver’s name so we can seal & verify the envelope.');
      setActiveTab('write');
      return;
    }
    const cleanParagraphs = draft.paragraphs.map((p) => p.trim()).filter(Boolean);
    const hasContent =
      cleanParagraphs.length > 0 ||
      draft.closingMessage.trim().length > 0 ||
      draft.memory.trim().length > 0 ||
      draft.photos.length > 0 ||
      draft.scrapbook.length > 0;
    if (!hasContent) {
      setError('Pick a ready template, write a message, click "Just Happy New Year", or attach a photo before sealing.');
      setActiveTab('write');
      return;
    }
    if (draft.pinEnabled && !/^[a-zA-Z0-9]{4,10}$/.test(draft.pinCode.trim())) {
      setError('Optional PIN must be 4–10 letters or numbers.');
      setActiveTab('write');
      return;
    }

    setPublishing(true);
    try {
      const response = await createPublishedLetter({
        ...draft,
        paragraphs: cleanParagraphs,
      });
      const epMeta = {
        receiverName: draft.receiverName.trim(),
        senderName: draft.senderName.trim(),
      };
      // Clear raw letter draft/photos/PIN immediately so editor returns to blank template,
      // while safely holding a lightweight unshared QR pointer (24h TTL) so switching apps NEVER loses the link!
      purgeAllCreatorLocalData();
      savePendingShare({
        created: response,
        receiverName: epMeta.receiverName,
        senderName: epMeta.senderName,
        copied: false,
        attemptedShare: false,
      });
      if (draft.customAudioLocalUrl?.startsWith('blob:')) URL.revokeObjectURL(draft.customAudioLocalUrl);
      if (draft.voiceNoteLocalUrl?.startsWith('blob:')) URL.revokeObjectURL(draft.voiceNoteLocalUrl);
      setDraft({ ...EMPTY_DRAFT, updatedAt: new Date().toISOString() });
      setCreated(response);
      setCreatedMeta(epMeta);
      setShareFlags({ copied: false, attemptedShare: false });
      setPausedPending(null);
      setActiveTab('qr');
      setNotice(
        'Sealed! Your draft text & photos are cleared from the editor. Your QR link stays safely saved here if you switch apps — confirm once you finish sending it.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create letter.');
    } finally {
      setPublishing(false);
    }
  };

  const handleResetDraft = () => {
    if (!window.confirm('Clear this draft and start a brand-new letter?')) return;
    clearDraft();
    setDraft({ ...EMPTY_DRAFT, updatedAt: new Date().toISOString() });
    setCreated(null);
    setActiveTab('write');
  };

  const activeMoodTemplate = STARTER_TEMPLATES[draft.writingStyle];
  const hasUserParagraphs = draft.paragraphs.some((p) => p.trim().length > 0);
  const isPhotoOnlyPreview =
    !hasUserParagraphs && (draft.photos.length > 0 || draft.scrapbook.length > 0);
  const usingMoodSampleInPreview = !hasUserParagraphs && !isPhotoOnlyPreview;

  const previewLetter: LetterData = {
    id: `draft-preview-${draft.writingStyle}-${hasUserParagraphs ? 'custom' : 'sample'}`,
    senderName: draft.senderName.trim() || 'Your Name',
    receiverName: draft.receiverName.trim() || 'Someone Special',
    category: draft.category,
    writingStyle: draft.writingStyle,
    themeId: draft.themeId,
    title: usingMoodSampleInPreview ? activeMoodTemplate.title : undefined,
    salutation: draft.receiverName.trim()
      ? `Dear ${draft.receiverName.trim()},`
      : 'Dear friend,',
    memory: draft.memory.trim()
      ? draft.memory
      : usingMoodSampleInPreview
        ? activeMoodTemplate.memory
        : '',
    paragraphs: hasUserParagraphs
      ? draft.paragraphs.filter((p) => p.trim())
      : isPhotoOnlyPreview
        ? []
        : activeMoodTemplate.paragraphs,
    closingMessage: draft.closingMessage.trim()
      ? draft.closingMessage
      : usingMoodSampleInPreview
        ? activeMoodTemplate.closing
        : draft.closingMessage,
    signature:
      draft.signature.trim() ||
      draft.senderName.trim() ||
      (usingMoodSampleInPreview ? activeMoodTemplate.signature : 'Yours'),
    dateStamp: 'December 31, 11:59 PM',
    musicTrackId: draft.musicTrackId,
    customAudioUrl: draft.customAudioLocalUrl,
    customAudioTitle: draft.customAudioTitle,
    voiceNoteUrl: draft.voiceNoteLocalUrl,
    voicePreset: draft.voicePreset,
    photos: draft.photos,
    scrapbook: draft.scrapbook,
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-16">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-10">
        <p className="text-[11px] uppercase tracking-[0.3em] text-[#D6AD62] mb-3">
          Write &amp; Share
        </p>
        <h2 className="font-editorial text-4xl sm:text-5xl font-light text-[#F7EBD5]">
          Write Your Letter
        </h2>
        <p className="mt-3 text-sm sm:text-base text-[#F7EBD5]/68 leading-relaxed">
          Write your own words or pick a template. Add photos, pick a song, and share a link or QR code only they can open.
        </p>
      </div>

      {/* Studio Tabs — 2×2 compact grid on mobile, inline pill row on desktop */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center justify-center gap-2 pb-4 sm:pb-6 mb-6 sm:mb-8">
        {[
          { id: 'write', label: '1. Compose & Voice', short: '1. Write & Voice' },
          {
            id: 'photos',
            label: `2. Photos & Scrapbook (${draft.photos.length + draft.scrapbook.length})`,
            short: `2. Photos (${draft.photos.length + draft.scrapbook.length})`,
          },
          { id: 'preview', label: '3. Preview Envelope', short: '3. Preview' },
          {
            id: 'qr',
            label: created ? '4. Your QR Invite ✓' : '4. Generate QR',
            short: created ? '4. QR Invite ✓' : '4. QR Code',
          },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              // Keep pendingShare safely stored when switching tabs so user never loses an unshared link
              setActiveTab(tab.id as typeof activeTab);
            }}
            className={`rounded-full px-3.5 sm:px-5 py-2.5 sm:py-2 text-[11px] sm:text-xs uppercase tracking-[0.14em] sm:tracking-[0.16em] border transition-all cursor-pointer whitespace-nowrap ${
              activeTab === tab.id
                ? 'border-[#D6AD62] bg-[#D6AD62] text-[#080A12] font-medium shadow-[0_6px_22px_rgba(214,173,98,0.28)]'
                : 'border-[#F7EBD5]/16 bg-[#0B1120]/60 text-[#F7EBD5]/76 hover:border-[#D6AD62]/55 hover:text-[#F7EBD5]'
            }`}
          >
            <span className="sm:hidden">{tab.short}</span>
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Privacy-masked resume banner for an unshared link (hides receiver name & content until tapped!) */}
      {pausedPending && !created && (
        <div className="mb-6 rounded-2xl border border-[#D6AD62]/45 bg-[#0D1322]/90 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-[#F7EBD5]">
            <span className="text-[#D6AD62] font-medium">Unshared link saved:</span> You sealed a letter earlier and haven’t confirmed sending it yet.
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCreated(pausedPending.created);
                setCreatedMeta({
                  receiverName: pausedPending.receiverName,
                  senderName: pausedPending.senderName,
                });
                setShareFlags({
                  copied: pausedPending.copied,
                  attemptedShare: pausedPending.attemptedShare,
                });
                setPausedPending(null);
                setActiveTab('qr');
              }}
              className="btn-gold-foil rounded-full px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.16em] cursor-pointer"
            >
              Resume QR &amp; Link
            </button>
            <button
              type="button"
              disabled={deletingPending}
              onClick={async () => {
                if (!window.confirm('Delete this unshared link and its uploaded photos/audio?')) return;
                setDeletingPending(true);
                try {
                  await deletePublishedLetter(
                    pausedPending.created.token,
                    pausedPending.created.creatorToken
                  );
                } catch {
                  // ignore if already deleted/expired
                } finally {
                  setDeletingPending(false);
                }
                clearPendingShare();
                setPausedPending(null);
                setNotice('Unshared link deleted permanently.');
              }}
              className="rounded-full px-3.5 py-1.5 border border-[#D9A4AC]/45 text-[11px] uppercase tracking-[0.16em] text-[#D9A4AC] hover:bg-[#542B3D]/35 cursor-pointer disabled:opacity-50"
            >
              {deletingPending ? 'Deleting…' : 'Delete It'}
            </button>
          </div>
        </div>
      )}

      {/* Alerts */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mb-6 px-4 py-3 border border-[#D9A4AC]/45 bg-[#542B3D]/30 text-sm text-[#F7EBD5]"
          >
            {error}
          </motion.div>
        )}
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mb-6 px-4 py-3 border border-[#D6AD62]/45 bg-[#D6AD62]/12 text-sm text-[#F7EBD5] flex items-center gap-2"
          >
            <Check className="w-4 h-4 text-[#D6AD62]" />
            <span>{notice}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TAB 1: COMPOSE */}
      {activeTab === 'write' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-6">
            {/* Predefined Occasion Templates & Quick "Happy New Year / Photo Card" */}
            <div className="velvet-surface rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.26em] text-[#D6AD62]">
                    Ready-Made Templates (Optional)
                  </p>
                  <p className="font-editorial text-xl text-[#F7EBD5]">
                    Don’t want to write from scratch? Pick any occasion or send a quick wish
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowTemplates((s) => !s)}
                  className="text-[11px] uppercase tracking-[0.16em] text-[#D6AD62] hover:underline cursor-pointer"
                >
                  {showTemplates ? 'Hide' : 'Browse (11)'}
                </button>
              </div>

              {/* Quick 1-click actions for people who just want Happy New Year / Photo Card */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const tpl = OCCASION_TEMPLATES.find((t) => t.id === 'tpl-simple-wish')!;
                    const hasText = draft.paragraphs.some((p) => p.trim().length > 0);
                    if (hasText && !window.confirm('Replace your current text with a short "Happy New Year 2027" wish?')) return;
                    setDraft((p) => ({
                      ...p,
                      category: tpl.category,
                      writingStyle: tpl.writingStyle,
                      themeId: tpl.themeId,
                      musicTrackId: tpl.musicTrackId,
                      memory: '',
                      paragraphs: [...tpl.paragraphs],
                      closingMessage: tpl.closingMessage,
                    }));
                    setNotice('Loaded quick "Happy New Year 2027" wish. Just add names & seal!');
                    window.setTimeout(() => setNotice(null), 4000);
                  }}
                  className="rounded-full inline-flex items-center gap-1.5 px-4 py-1.5 text-[11px] uppercase tracking-[0.14em] bg-[#D6AD62]/18 border border-[#D6AD62]/55 text-[#F7EBD5] hover:bg-[#D6AD62] hover:text-[#080A12] transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" /> Just “Happy New Year”
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const hasText = draft.paragraphs.some((p) => p.trim().length > 0);
                    if (hasText && !window.confirm('Switch to a minimal Photo-Only New Year card (clears paragraphs)?')) return;
                    setDraft((p) => ({
                      ...p,
                      themeId: 'minimal-white',
                      musicTrackId: 'lib-evening-fall-harp',
                      memory: '',
                      paragraphs: [''],
                      closingMessage: 'Happy New Year 2027!',
                    }));
                    setActiveTab('photos');
                    setNotice('Photo-Only New Year card ready! Upload your photo and seal.');
                    window.setTimeout(() => setNotice(null), 4000);
                  }}
                  className="rounded-full inline-flex items-center gap-1.5 px-4 py-1.5 text-[11px] uppercase tracking-[0.14em] border border-[#D9A4AC]/50 bg-[#542B3D]/25 text-[#F7EBD5] hover:bg-[#542B3D]/55 transition-colors cursor-pointer"
                >
                  <ImagePlus className="w-3 h-3 text-[#D9A4AC]" /> Photo-Only Card
                </button>
              </div>

              {showTemplates && (
                <>
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                    {OCCASION_GROUPS.map((grp) => (
                      <button
                        key={grp.id}
                        type="button"
                        onClick={() => setOccasionFilter(grp.id)}
                        className={`rounded-full px-3 py-1 text-[10px] uppercase tracking-[0.14em] border whitespace-nowrap cursor-pointer transition-colors ${
                          occasionFilter === grp.id
                            ? 'border-[#D6AD62] bg-[#D6AD62] text-[#080A12] font-medium'
                            : 'border-[#F7EBD5]/14 text-[#F7EBD5]/72 hover:border-[#D6AD62]/45'
                        }`}
                      >
                        {grp.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto pr-1">
                    {OCCASION_TEMPLATES.filter(
                      (t) => occasionFilter === 'all' || t.occasion === occasionFilter
                    ).map((tpl: OccasionTemplate) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => {
                          const hasText = draft.paragraphs.some((p) => p.trim().length > 0);
                          if (
                            hasText &&
                            !window.confirm(
                              `Apply the "${tpl.title}" template? This will replace your current message paragraphs.`
                            )
                          ) {
                            return;
                          }
                          setDraft((prev) => ({
                            ...prev,
                            category: tpl.category,
                            writingStyle: tpl.writingStyle,
                            themeId: tpl.themeId,
                            musicTrackId: tpl.musicTrackId,
                            memory: tpl.memory,
                            paragraphs: tpl.paragraphs.length > 0 ? [...tpl.paragraphs] : [''],
                            closingMessage: tpl.closingMessage,
                          }));
                          setNotice(
                            tpl.paragraphs.length === 0
                              ? 'Photo-Only card selected! Go to Photos tab to attach your picture.'
                              : `Applied "${tpl.title}" template — edit freely or seal right away!`
                          );
                          window.setTimeout(() => setNotice(null), 4000);
                        }}
                        className="rounded-xl text-left px-3.5 py-3 border border-[#F7EBD5]/12 bg-[#080A12]/55 hover:border-[#D6AD62]/60 hover:bg-[#10182B]/70 transition-all cursor-pointer"
                      >
                        <p className="text-[9px] uppercase tracking-[0.22em] text-[#D6AD62]">
                          {tpl.occasionLabel}
                        </p>
                        <p className="font-editorial text-lg text-[#F7EBD5] leading-snug mt-0.5 truncate">
                          {tpl.title}
                        </p>
                        <p className="text-[11px] text-[#F7EBD5]/55 truncate mt-0.5">
                          {tpl.subtitle}
                        </p>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Names */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="creator-sender" className="block text-[11px] uppercase tracking-[0.22em] text-[#D6AD62] mb-2">
                  Sender Name *
                </label>
                <input
                  id="creator-sender"
                  type="text"
                  maxLength={60}
                  value={draft.senderName}
                  onChange={(e) => updateDraft('senderName', e.target.value)}
                  placeholder="Your name"
                  className="w-full px-4 py-3 bg-[#0D1322] border border-[#F7EBD5]/18 text-[#F7EBD5] placeholder:text-[#F7EBD5]/30 focus:border-[#D6AD62]"
                />
              </div>
              <div>
                <label htmlFor="creator-receiver" className="block text-[11px] uppercase tracking-[0.22em] text-[#D6AD62] mb-2">
                  Receiver Name * <span className="text-[#F7EBD5]/45 normal-case tracking-normal">(used to unlock)</span>
                </label>
                <input
                  id="creator-receiver"
                  type="text"
                  maxLength={60}
                  value={draft.receiverName}
                  onChange={(e) => updateDraft('receiverName', e.target.value)}
                  placeholder="Who is this letter for?"
                  className="w-full px-4 py-3 bg-[#0D1322] border border-[#F7EBD5]/18 text-[#F7EBD5] placeholder:text-[#F7EBD5]/30 focus:border-[#D6AD62]"
                />
              </div>
            </div>

            {/* Category */}
            <div>
              <span className="block text-[11px] uppercase tracking-[0.22em] text-[#D6AD62] mb-2">
                Letter Category
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {LETTER_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        category: cat.id,
                        musicTrackId: prev.musicTrackId || cat.defaultMusicId,
                      }))
                    }
                    className={`text-left px-3 py-2.5 border transition-colors cursor-pointer ${
                      draft.category === cat.id
                        ? 'border-[#D6AD62] bg-[#D6AD62]/14 text-[#F7EBD5]'
                        : 'border-[#F7EBD5]/14 bg-[#0D1322]/60 text-[#F7EBD5]/72 hover:border-[#D6AD62]/45'
                    }`}
                  >
                    <p className="text-xs font-medium">{cat.shortLabel}</p>
                    <p className="text-[10px] text-[#F7EBD5]/45 line-clamp-1 mt-0.5">{cat.subtitle}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Writing Style / Mood with full descriptor card */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] uppercase tracking-[0.22em] text-[#D6AD62]">
                  Writing Mood (7 Complete Letters Ready)
                </span>
                <button
                  type="button"
                  onClick={handleInsertStarter}
                  className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#D6AD62] hover:underline cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Use This {draft.writingStyle} Letter</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {WRITING_STYLES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => updateDraft('writingStyle', st.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs border transition-colors cursor-pointer ${
                      draft.writingStyle === st.id
                        ? 'border-[#D6AD62] bg-[#D6AD62] text-[#080A12] font-medium'
                        : 'border-[#F7EBD5]/15 text-[#F7EBD5]/72 hover:border-[#D6AD62]/45'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
              <div className="rounded-xl border border-[#D6AD62]/22 bg-[#0B1120]/70 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5">
                  <p className="text-[#F7EBD5] font-medium">
                    <span className="capitalize text-[#D6AD62]">{draft.writingStyle}</span> — “{activeMoodTemplate.title}”
                  </p>
                  <p className="text-[#F7EBD5]/62">
                    Feel: {activeMoodTemplate.feel} · Best for: {activeMoodTemplate.bestFor}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleInsertStarter}
                  className="rounded-full px-3.5 py-1.5 text-[10px] uppercase tracking-[0.16em] border border-[#D6AD62]/45 text-[#D6AD62] hover:bg-[#D6AD62] hover:text-[#080A12] transition-colors cursor-pointer shrink-0"
                >
                  Load into Editor
                </button>
              </div>
            </div>

            {/* Personal Memory */}
            <div>
              <label htmlFor="creator-memory" className="block text-[11px] uppercase tracking-[0.22em] text-[#D6AD62] mb-2">
                Personal Memory <span className="text-[#F7EBD5]/45 normal-case tracking-normal">(featured quote block, optional)</span>
              </label>
              <input
                id="creator-memory"
                type="text"
                maxLength={280}
                value={draft.memory}
                onChange={(e) => updateDraft('memory', e.target.value)}
                placeholder="e.g., Walking home in the rain after the movie ran late…"
                className="w-full px-4 py-3 bg-[#0D1322] border border-[#F7EBD5]/18 text-[#F7EBD5] placeholder:text-[#F7EBD5]/30 focus:border-[#D6AD62]"
              />
            </div>

            {/* Paragraphs Editor */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-[0.22em] text-[#D6AD62]">
                  Personal Message (Edit Every Paragraph)
                </span>
                <span className="text-[11px] text-[#F7EBD5]/45">
                  Auto-saved locally · Never overwritten
                </span>
              </div>

              {draft.paragraphs.map((para, idx) => (
                <div key={idx} className="relative">
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[#F7EBD5]/48 mb-1">
                    <span>Paragraph {idx + 1}</span>
                    <div className="flex items-center gap-3">
                      {para.trim() && (
                        <button
                          type="button"
                          onClick={() =>
                            voiceReader.speakSingle(para, {
                              voiceName: draft.voicePreset?.voiceName,
                              rate: draft.voicePreset?.rate ?? 0.92,
                              pitch: draft.voicePreset?.pitch ?? 1.0,
                            })
                          }
                          className="inline-flex items-center gap-1 text-[#D6AD62] hover:underline cursor-pointer"
                        >
                          <Volume2 className="w-3 h-3" /> Read Aloud
                        </button>
                      )}
                      {draft.paragraphs.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeParagraph(idx)}
                          className="inline-flex items-center gap-1 text-[#D9A4AC]/80 hover:text-[#D9A4AC] cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" /> Remove
                        </button>
                      )}
                    </div>
                  </div>
                  <textarea
                    rows={4}
                    maxLength={2500}
                    value={para}
                    onChange={(e) => handleParagraphChange(idx, e.target.value)}
                    placeholder={
                      idx === 0
                        ? 'Write honestly from your own voice… (English or Hindi)'
                        : 'Continue your thought here…'
                    }
                    className="w-full rounded-2xl px-4 py-3.5 bg-[#0D1322]/90 border border-[#F7EBD5]/16 text-[#F7EBD5] placeholder:text-[#F7EBD5]/30 focus:border-[#D6AD62] font-editorial text-lg leading-relaxed"
                  />
                </div>
              ))}

              {draft.paragraphs.length < 15 && (
                <button
                  type="button"
                  onClick={addParagraph}
                  className="rounded-full inline-flex items-center gap-2 px-4 py-2 border border-dashed border-[#D6AD62]/45 text-xs uppercase tracking-[0.18em] text-[#D6AD62] hover:bg-[#D6AD62]/10 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Paragraph
                </button>
              )}

              {/* Expressive Voice Picker & Optional Real Voice Recording */}
              <div className="pt-2">
                <VoiceRecorderWidget
                  paragraphs={draft.paragraphs}
                  voicePreset={draft.voicePreset}
                  voiceNoteLocalUrl={draft.voiceNoteLocalUrl}
                  onVoicePresetChange={(preset) => updateDraft('voicePreset', preset)}
                  onVoiceNoteReady={handleVoiceNoteReady}
                  onVoiceNoteRemove={() =>
                    setDraft((p) => ({
                      ...p,
                      voiceNoteMediaId: undefined,
                      voiceNoteLocalUrl: undefined,
                    }))
                  }
                />
              </div>
            </div>

            {/* Closing & Signature */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="creator-closing" className="block text-[11px] uppercase tracking-[0.22em] text-[#D6AD62] mb-2">
                  Closing Message (Optional)
                </label>
                <input
                  id="creator-closing"
                  type="text"
                  maxLength={360}
                  value={draft.closingMessage}
                  onChange={(e) => updateDraft('closingMessage', e.target.value)}
                  placeholder="Here is to everything 2027 holds for you."
                  className="w-full px-4 py-3 bg-[#0D1322] border border-[#F7EBD5]/18 text-[#F7EBD5] placeholder:text-[#F7EBD5]/30"
                />
              </div>
              <div>
                <label htmlFor="creator-signature" className="block text-[11px] uppercase tracking-[0.22em] text-[#D6AD62] mb-2">
                  Signature
                </label>
                <input
                  id="creator-signature"
                  type="text"
                  maxLength={80}
                  value={draft.signature}
                  onChange={(e) => updateDraft('signature', e.target.value)}
                  placeholder={draft.senderName || 'Always yours'}
                  className="w-full px-4 py-3 bg-[#0D1322] border border-[#F7EBD5]/18 text-[#F7EBD5] placeholder:text-[#F7EBD5]/30"
                />
              </div>
            </div>
          </div>

          {/* Right Sidebar: Theme, Music, Privacy & Actions */}
          <aside className="lg:col-span-4 space-y-6">
            {/* Theme Selector */}
            <div className="velvet-surface rounded-2xl p-5">
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#D6AD62] mb-3">
                Letter Theme (5 Designs)
              </p>
              <div className="space-y-2">
                {THEME_LIST.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => updateDraft('themeId', t.id)}
                    className={`rounded-xl w-full flex items-center gap-3 px-3 py-2.5 border text-left transition-colors cursor-pointer ${
                      draft.themeId === t.id
                        ? 'border-[#D6AD62] bg-[#D6AD62]/14'
                        : 'border-[#F7EBD5]/12 hover:border-[#D6AD62]/40'
                    }`}
                  >
                    <div className="flex shrink-0">
                      {t.previewSwatch.map((hex, i) => (
                        <span
                          key={i}
                          className="w-4 h-6 border border-white/15 -ml-0.5 first:ml-0"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#F7EBD5] truncate">{t.name}</p>
                      <p className="text-[10px] text-[#F7EBD5]/50 truncate">{t.tagline}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Background Music — Pure Instrumental Love Tunes Presets */}
            <div className="velvet-surface rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.24em] text-[#D6AD62]">
                  <Music2 className="w-3.5 h-3.5" /> Love Tune Presets
                </p>
                <span className="text-[9px] uppercase tracking-[0.18em] text-[#D9A4AC]/85">
                  Pure Tune · No Words
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-0.5">
                {LOVE_TUNE_PRESET_IDS.map((id) => {
                  const t = playableTracks.find((x) => x.id === id);
                  if (!t) return null;
                  const active = draft.musicTrackId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        updateDraft('musicTrackId', t.id);
                        void selectAndPlay(t.id, { force: true });
                      }}
                      className={`rounded-xl px-2.5 py-2 border text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[#D6AD62] bg-[#D6AD62]/18 text-[#F7EBD5]'
                          : 'border-[#F7EBD5]/12 bg-[#080A12]/55 text-[#F7EBD5]/76 hover:border-[#D6AD62]/45'
                      }`}
                    >
                      <p className="text-[11px] font-medium truncate">
                        {t.title.replace(/\s*\([^)]*\)/, '')}
                      </p>
                      <p className="text-[9px] text-[#D6AD62]/75 truncate">
                        {t.instruments?.split('·')[0]?.trim() || 'Instrumental'}
                      </p>
                    </button>
                  );
                })}
              </div>

              <select
                value={draft.musicTrackId}
                onChange={(e) => updateDraft('musicTrackId', e.target.value)}
                aria-label="All instrumental tunes"
                className="w-full rounded-xl px-3 py-2 bg-[#080A12] border border-[#F7EBD5]/18 text-xs text-[#F7EBD5]"
              >
                {playableTracks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  if (draft.customAudioLocalUrl) {
                    void playCustomUrl(draft.customAudioLocalUrl, draft.customAudioTitle);
                  } else {
                    void selectAndPlay(draft.musicTrackId, { force: true });
                  }
                }}
                className="w-full rounded-full py-2 text-[11px] uppercase tracking-[0.18em] border border-[#F7EBD5]/18 text-[#F7EBD5]/80 hover:border-[#D6AD62] cursor-pointer"
              >
                Preview Selected Tune
              </button>

              {/* Upload Personal MP3 directly for receiver */}
              <div className="pt-2 border-t border-[#F7EBD5]/10">
                <input
                  ref={customSongInputRef}
                  type="file"
                  accept="audio/*,.mp3,.m4a,.wav,.ogg"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleCustomSongUpload(f);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                {draft.customAudioTitle ? (
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#D6AD62]">
                    <span className="truncate">Attached: {draft.customAudioTitle}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          customAudioMediaId: undefined,
                          customAudioTitle: undefined,
                          customAudioLocalUrl: undefined,
                        }))
                      }
                      className="text-[#D9A4AC] hover:underline shrink-0 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={uploadingAudio}
                    onClick={() => customSongInputRef.current?.click()}
                    className="w-full rounded-full inline-flex items-center justify-center gap-1.5 py-2 text-[11px] uppercase tracking-[0.16em] border border-[#D9A4AC]/40 text-[#F7EBD5]/85 hover:bg-[#542B3D]/40 cursor-pointer disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#D9A4AC]" />
                    <span>{uploadingAudio ? 'Uploading Audio…' : 'Upload My Own Song (MP3)'}</span>
                  </button>
                )}
                <p className="text-[10px] text-[#F7EBD5]/42 mt-1.5 text-center">
                  Optional (max 11.5 MB) · Plays privately for your receiver
                </p>
              </div>
            </div>

            {/* Privacy Lock & Expiration */}
            <div className="velvet-surface rounded-2xl p-5 space-y-4">
              <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.24em] text-[#D6AD62]">
                <Lock className="w-3.5 h-3.5" /> Privacy &amp; Verification
              </p>
              <p className="text-xs text-[#F7EBD5]/65 leading-relaxed">
                Only opens when the receiver enters the exact name you wrote above.
              </p>

              <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[#F7EBD5]">
                <input
                  type="checkbox"
                  checked={draft.burnAfterRead === true}
                  onChange={(e) => updateDraft('burnAfterRead', e.target.checked)}
                  className="accent-[#D6AD62] w-4 h-4 mt-0.5 shrink-0"
                />
                <span>
                  One-time self-destruct link <span className="text-[#F7EBD5]/50">(Optional)</span>
                  <span className="block text-[11px] text-[#F7EBD5]/55 mt-0.5">
                    By default, once your receiver opens the link it saves onto their device (unlimited reopens) and deletes from our server. Turn on for single-use view with no save.
                  </span>
                </span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer text-xs text-[#F7EBD5]">
                <input
                  type="checkbox"
                  checked={draft.pinEnabled}
                  onChange={(e) => updateDraft('pinEnabled', e.target.checked)}
                  className="accent-[#D6AD62] w-4 h-4"
                />
                <span>Add optional secret PIN</span>
              </label>

              {draft.pinEnabled && (
                <input
                  type="text"
                  maxLength={10}
                  value={draft.pinCode}
                  onChange={(e) => updateDraft('pinCode', e.target.value)}
                  placeholder="4–10 letters or numbers"
                  className="w-full px-3 py-2 bg-[#080A12] border border-[#F7EBD5]/18 text-xs text-[#F7EBD5]"
                />
              )}

              <div>
                <label htmlFor="creator-expire" className="block text-[10px] uppercase tracking-[0.2em] text-[#F7EBD5]/55 mb-1.5">
                  Link Expiration
                </label>
                <select
                  id="creator-expire"
                  value={draft.expiresInDays}
                  onChange={(e) =>
                    updateDraft('expiresInDays', Number(e.target.value) as LetterDraft['expiresInDays'])
                  }
                  className="w-full px-3 py-2 bg-[#080A12] border border-[#F7EBD5]/18 text-xs text-[#F7EBD5]"
                >
                  <option value={7}>7 Days</option>
                  <option value={30}>30 Days</option>
                  <option value={90}>90 Days (Recommended)</option>
                  <option value={365}>1 Year</option>
                  <option value={0}>Never Expire</option>
                </select>
              </div>
            </div>

            {/* Primary Actions */}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setActiveTab('photos')}
                className="rounded-full w-full py-2.5 text-xs uppercase tracking-[0.18em] border border-[#D6AD62]/40 text-[#F7EBD5] hover:bg-[#D6AD62]/15 cursor-pointer"
              >
                Add Personal Photos ({draft.photos.length + draft.scrapbook.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('preview')}
                className="rounded-full w-full inline-flex items-center justify-center gap-2 py-2.5 text-xs uppercase tracking-[0.18em] border border-[#F7EBD5]/20 text-[#F7EBD5]/85 hover:border-[#D6AD62] cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-[#D6AD62]" /> Preview Letter
              </button>
              <button
                type="button"
                disabled={publishing || uploading || uploadingAudio}
                onClick={() => void handlePublish()}
                className="btn-gold-foil rounded-full w-full inline-flex items-center justify-center gap-2 py-3.5 text-xs font-medium uppercase tracking-[0.22em] cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{publishing ? 'Sealing & Generating QR…' : 'Seal Letter & Generate QR'}</span>
              </button>
              <button
                type="button"
                onClick={handleResetDraft}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-[11px] uppercase tracking-[0.16em] text-[#F7EBD5]/45 hover:text-[#D9A4AC] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Start Fresh Draft
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* TAB 2: PHOTOS & OUR MEMORIES SCRAPBOOK */}
      {activeTab === 'photos' && (
        <div className="space-y-12">
          {/* Letter Embedded Photos Dropzone */}
          <section>
            <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
              <div>
                <p className="text-[10px] uppercase tracking-[0.28em] text-[#D6AD62]">
                  Letter Photographs (Max 8)
                </p>
                <h3 className="font-editorial text-3xl text-[#F7EBD5]">
                  Woven Inside Your Letter
                </h3>
              </div>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(e) => {
                  if (e.target.files) void processSelectedFiles(e.target.files, 'letter');
                  e.target.value = '';
                }}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => photoInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#D6AD62] text-[#080A12] text-xs font-medium uppercase tracking-[0.18em] hover:bg-[#E5C98B] cursor-pointer disabled:opacity-50"
              >
                <ImagePlus className="w-4 h-4" />
                <span>{uploading ? 'Uploading…' : 'Upload Photos'}</span>
              </button>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                if (e.dataTransfer.files) void processSelectedFiles(e.dataTransfer.files, 'letter');
              }}
              className={`border border-dashed p-8 text-center transition-colors ${
                dragOver
                  ? 'border-[#D6AD62] bg-[#D6AD62]/10'
                  : 'border-[#D6AD62]/30 bg-[#0D1322]/50'
              }`}
            >
              {draft.photos.length === 0 ? (
                <div className="space-y-2 py-4">
                  <ImagePlus className="w-8 h-8 text-[#D6AD62]/75 mx-auto" />
                  <p className="font-editorial text-xl text-[#F7EBD5]">
                    Drag &amp; drop photographs here, or select from your gallery
                  </p>
                  <p className="text-xs text-[#F7EBD5]/55">
                    JPG, JPEG, PNG, or WEBP
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 text-left">
                  {draft.photos.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => setEditingPhoto({ photo: p, isScrapbook: false })}
                      className="group bg-[#080A12] border border-[#D6AD62]/25 overflow-hidden cursor-pointer hover:border-[#D6AD62]"
                    >
                      <div className="aspect-[4/3] overflow-hidden relative">
                        <img
                          src={p.url}
                          alt={p.caption || 'Uploaded photo'}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <span className="absolute inset-0 bg-[#080A12]/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[10px] uppercase tracking-[0.2em] text-[#F7EBD5]">
                          Edit &amp; Frame
                        </span>
                      </div>
                      <div className="p-2.5">
                        <p className="text-[11px] font-medium text-[#F7EBD5] truncate">
                          {FRAME_MAP[p.frame]?.name}
                        </p>
                        <p className="text-[10px] text-[#D6AD62]/80 capitalize truncate">
                          {p.placement.replace('-', ' ')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Our Memories Scrapbook Builder (2-5 Photos) */}
          <section className="pt-8 border-t border-[#D6AD62]/18">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
              <div>
                <p className="text-[10px] uppercase tracking-[0.28em] text-[#D9A4AC]">
                  Optional (2–5 Photos)
                </p>
                <h3 className="font-editorial text-3xl text-[#F7EBD5]">
                  Our Memories — Photo Scrapbook
                </h3>
              </div>
              <input
                ref={scrapbookInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(e) => {
                  if (e.target.files) void processSelectedFiles(e.target.files, 'scrapbook');
                  e.target.value = '';
                }}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading || draft.scrapbook.length >= 5}
                onClick={() => scrapbookInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#D9A4AC]/55 text-[#F7EBD5] text-xs uppercase tracking-[0.18em] hover:bg-[#542B3D]/40 cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-4 h-4 text-[#D9A4AC]" />
                <span>Add Scrapbook Memory ({draft.scrapbook.length}/5)</span>
              </button>
            </div>

            {draft.scrapbook.length === 0 ? (
              <p className="text-sm text-[#F7EBD5]/58 border border-[#F7EBD5]/12 bg-[#0D1322]/40 px-5 py-6">
                Add 2–5 photographs to attach a tilted, captioned scrapbook gallery at the end of your letter.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {draft.scrapbook.map((sb) => (
                  <div
                    key={sb.id}
                    onClick={() =>
                      setEditingPhoto({
                        photo: {
                          id: sb.id,
                          mediaId: sb.mediaId,
                          url: sb.url,
                          frame: sb.frame,
                          placement: 'memories',
                          caption: sb.caption,
                          dateLabel: sb.dateLabel,
                          description: sb.description,
                        },
                        isScrapbook: true,
                      })
                    }
                    className="bg-[#0D1322] border border-[#D9A4AC]/25 overflow-hidden cursor-pointer hover:border-[#D9A4AC]"
                  >
                    <div className="aspect-[4/3] overflow-hidden">
                      <img src={sb.url} alt={sb.caption || 'Scrapbook memory'} className="w-full h-full object-cover" />
                    </div>
                    <div className="p-3">
                      <p className="text-xs font-medium text-[#F7EBD5] truncate">
                        {sb.caption || 'Tap to add caption & description'}
                      </p>
                      <p className="text-[10px] text-[#D9A4AC]/80 mt-0.5">
                        {FRAME_MAP[sb.frame]?.name} · {sb.dateLabel || 'No date'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="flex flex-wrap justify-between gap-3 pt-4">
            <button
              type="button"
              onClick={() => setActiveTab('write')}
              className="px-5 py-2.5 border border-[#F7EBD5]/20 text-xs uppercase tracking-[0.18em] text-[#F7EBD5]/80 cursor-pointer"
            >
              ← Back to Compose
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('preview')}
              className="px-6 py-2.5 bg-[#D6AD62] text-[#080A12] text-xs font-medium uppercase tracking-[0.2em] cursor-pointer"
            >
              Preview Full Letter →
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: FULL ENVELOPE & LETTER PREVIEW */}
      {activeTab === 'preview' && (
        <div>
          {/* Live mood switcher right inside Preview so user can read all 7 moods effortlessly */}
          <div className="mx-auto max-w-3xl mb-5 space-y-3 text-center">
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {WRITING_STYLES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => updateDraft('writingStyle', st.id)}
                  className={`rounded-full px-3.5 py-1.5 text-[11px] uppercase tracking-[0.14em] border transition-colors cursor-pointer ${
                    draft.writingStyle === st.id
                      ? 'border-[#D6AD62] bg-[#D6AD62] text-[#080A12] font-medium'
                      : 'border-[#F7EBD5]/16 bg-[#0B1120]/60 text-[#F7EBD5]/74 hover:border-[#D6AD62]/50'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
            {usingMoodSampleInPreview && (
              <p className="text-xs text-[#D6AD62]/90">
                Previewing full <strong className="capitalize">{draft.writingStyle}</strong> mood letter (“{activeMoodTemplate.title}” · Best for: {activeMoodTemplate.bestFor}).{' '}
                <button
                  type="button"
                  onClick={handleInsertStarter}
                  className="underline hover:text-[#F7EBD5] cursor-pointer ml-1"
                >
                  Copy into Composer to Edit
                </button>
              </p>
            )}
          </div>

          <EnvelopeStage letter={previewLetter} autoStartMusic={false} startOpened={usingMoodSampleInPreview} />
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('write')}
              className="rounded-full px-5 py-2.5 border border-[#F7EBD5]/20 text-xs uppercase tracking-[0.18em] text-[#F7EBD5]/85 hover:border-[#D6AD62] cursor-pointer"
            >
              Edit Letter Text
            </button>
            {usingMoodSampleInPreview && (
              <button
                type="button"
                onClick={handleInsertStarter}
                className="rounded-full px-5 py-2.5 border border-[#D6AD62]/55 bg-[#D6AD62]/15 text-xs uppercase tracking-[0.18em] text-[#F7EBD5] hover:bg-[#D6AD62]/30 cursor-pointer"
              >
                Use This {draft.writingStyle} Letter
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowRevealPreview(true)}
              className="rounded-full inline-flex items-center gap-2 px-5 py-2.5 border border-[#D9A4AC]/55 bg-[#542B3D]/25 text-xs uppercase tracking-[0.18em] text-[#F7EBD5] hover:bg-[#542B3D]/55 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#D9A4AC]" /> Preview 2027 → Photo Reveal
            </button>
            <button
              type="button"
              disabled={publishing}
              onClick={() => void handlePublish()}
              className="btn-gold-foil rounded-full inline-flex items-center gap-2 px-6 py-2.5 text-xs font-medium uppercase tracking-[0.2em] cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{publishing ? 'Sealing…' : 'Seal & Generate Unique QR'}</span>
            </button>
          </div>

          {showRevealPreview && (
            <OpeningExperience
              receiverName={draft.receiverName.trim() || 'Someone Special'}
              featuredPhotoUrl={draft.photos[0]?.url || draft.scrapbook[0]?.url || null}
              featuredPhotoCaption={draft.photos[0]?.caption || draft.scrapbook[0]?.caption || null}
              onComplete={() => setShowRevealPreview(false)}
            />
          )}
        </div>
      )}

      {/* TAB 4: QR INVITATION CARD */}
      {activeTab === 'qr' && (
        <div className="space-y-12">
          {created && createdMeta ? (
            <QrInviteCard
              created={created}
              receiverName={createdMeta.receiverName || 'Receiver'}
              senderName={createdMeta.senderName || 'Sender'}
              initialCopied={shareFlags.copied}
              initialAttemptedShare={shareFlags.attemptedShare}
              onStateChange={(patch) => {
                setShareFlags((prev) => ({ ...prev, ...patch }));
                updatePendingShareFlags(patch);
              }}
              onShareAndClear={(reason) => {
                wipeCreatorSession(
                  reason === 'shared'
                    ? 'Confirmed sent! All local data cleared — only the blank template remains. The link locks permanently once opened.'
                    : 'Cleared! Only the blank template remains on this device.'
                );
              }}
              onDeleted={() => {
                wipeCreatorSession(
                  'Letter link, photos, audio, and local draft permanently deleted.'
                );
              }}
            />
          ) : (
            <div className="mx-auto max-w-lg text-center py-14 px-6 border border-[#D6AD62]/25 bg-[#0D1322]/70">
              <p className="font-editorial text-3xl text-[#F7EBD5] mb-3">
                Ready to Seal Your Letter?
              </p>
              <p className="text-sm text-[#F7EBD5]/65 mb-6 leading-relaxed">
                Save your letter and get a private personal link and QR card to send on WhatsApp or anywhere else. Your draft clears from this device automatically once sealed.
              </p>
              <button
                type="button"
                disabled={publishing}
                onClick={() => void handlePublish()}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#D6AD62] text-[#080A12] text-xs font-medium uppercase tracking-[0.2em] hover:bg-[#E5C98B] cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{publishing ? 'Sealing…' : 'Seal Letter & Generate QR'}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Photo Editor Modal */}
      <AnimatePresence>
        {editingPhoto && (
          <PhotoEditorModal
            photo={editingPhoto.photo}
            isScrapbook={editingPhoto.isScrapbook}
            onClose={() => setEditingPhoto(null)}
            onDelete={() => {
              if (editingPhoto.isScrapbook) {
                setDraft((p) => ({
                  ...p,
                  scrapbook: p.scrapbook.filter((s) => s.id !== editingPhoto.photo.id),
                }));
              } else {
                setDraft((p) => ({
                  ...p,
                  photos: p.photos.filter((x) => x.id !== editingPhoto.photo.id),
                }));
              }
              setEditingPhoto(null);
            }}
            onSave={(updated, flattened) => void handleSaveEditedPhoto(updated, flattened)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
