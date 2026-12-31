import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, Sparkles, KeyRound, PenLine, ArrowRight, Trash2, Smartphone } from 'lucide-react';
import type { LetterData, PublishedLetterMeta } from '../../types';
import { LETTER_THEMES } from '../../data/themes';
import { burnLetterNow, fetchLetterMeta, verifyAndUnlockLetter } from '../../lib/api';
import {
  hydrateLocalLetterUrls,
  loadReceivedLetterFromDevice,
  saveReceivedLetterToDevice,
  verifyLocalReceivedLetter,
  type SavedReceivedLetterRecord,
} from '../../lib/receivedLetterStorage';
import { WaxSeal } from '../letters/WaxSeal';
import { EnvelopeStage } from '../letters/EnvelopeStage';
import { OpeningExperience } from '../cinema/OpeningExperience';
import { useMusic } from '../../audio/MusicContext';
import { audioEngine } from '../../audio/audioEngine';

interface LockedLetterViewProps {
  token: string;
  onExit: () => void;
  onCreateOwn: () => void;
  onVerifiedGreeting?: (receiverName: string) => void;
}

export function LockedLetterView({
  token,
  onExit,
  onCreateOwn,
  onVerifiedGreeting,
}: LockedLetterViewProps) {
  const { selectAndPlay, playCustomUrl } = useMusic();
  const [meta, setMeta] = useState<PublishedLetterMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [fatalError, setFatalError] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [unlockedLetter, setUnlockedLetter] = useState<LetterData | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [localRecord, setLocalRecord] = useState<SavedReceivedLetterRecord | null>(null);
  const [savedOnDevice, setSavedOnDevice] = useState(false);
  const [serverDeleted, setServerDeleted] = useState(false);
  const [burning, setBurning] = useState(false);
  const [showSenderGreeting, setShowSenderGreeting] = useState(false);
  const [showPhotoIntro, setShowPhotoIntro] = useState(false);
  const [envelopeOpened, setEnvelopeOpened] = useState(false);
  const localObjectUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    return () => {
      for (const u of localObjectUrlsRef.current) {
        URL.revokeObjectURL(u);
      }
      localObjectUrlsRef.current = [];
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFatalError(null);
    setLocalRecord(null);
    setSavedOnDevice(false);
    setServerDeleted(false);

    (async () => {
      // 1. Always check this receiver's own device storage FIRST so saved personal links
      //    open instantaneously and unlimited times (even after server copy is wiped!).
      const existingLocal = await loadReceivedLetterFromDevice(token);
      if (!active) return;
      if (existingLocal) {
        setLocalRecord(existingLocal);
        setMeta(existingLocal.meta);
        setSavedOnDevice(true);
        setServerDeleted(true);
        setLoading(false);
        return;
      }

      // 2. Otherwise fetch non-sensitive lock metadata from the server for first delivery.
      const data = await fetchLetterMeta(token);
      if (!active) return;
      setMeta(data);
      if (data.expired) {
        setFatalError('This letter link has expired.');
      }
    })()
      .catch((err) => {
        if (!active) return;
        setFatalError(err instanceof Error ? err.message : 'This letter could not be found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const theme = meta ? LETTER_THEMES[meta.themeId] || LETTER_THEMES['midnight-gold'] : LETTER_THEMES['midnight-gold'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) {
      setVerifyError('Please tell us your name before opening.');
      return;
    }
    audioEngine.unlock();
    setVerifying(true);
    setVerifyError(null);

    try {
      // A. Reopen directly from receiver's own device IndexedDB (unlimited times, zero server data!)
      if (localRecord) {
        const check = await verifyLocalReceivedLetter(
          localRecord,
          nameInput.trim(),
          meta?.requiresPin ? pinInput.trim() : undefined
        );
        if (!check.ok) {
          setVerifyError(check.error || 'Verification failed.');
          return;
        }
        for (const u of localObjectUrlsRef.current) URL.revokeObjectURL(u);
        const hydrated = hydrateLocalLetterUrls(localRecord);
        localObjectUrlsRef.current = hydrated.objectUrls;
        setUnlockedLetter(hydrated.letter);
        setShowSenderGreeting(true);
        onVerifiedGreeting?.(hydrated.letter.receiverName);
        const hasFeaturedPhoto = Boolean(
          hydrated.letter.photos?.[0]?.url || hydrated.letter.scrapbook?.[0]?.url
        );
        if (hasFeaturedPhoto) setShowPhotoIntro(true);
        if (hydrated.letter.customAudioUrl) {
          void playCustomUrl(
            hydrated.letter.customAudioUrl,
            hydrated.letter.customAudioTitle || 'Attached Song'
          );
        } else if (hydrated.letter.musicTrackId) {
          void selectAndPlay(hydrated.letter.musicTrackId);
        }
        window.setTimeout(() => setShowSenderGreeting(false), 2600);
        return;
      }

      // B. First-time delivery from the server
      const result = await verifyAndUnlockLetter(
        token,
        nameInput.trim(),
        meta?.requiresPin ? pinInput.trim() : undefined
      );

      // For normal personal links (NOT one-time self-destruct):
      // ALWAYS download & persist all photos/audio into the RECEIVER'S IndexedDB FIRST,
      // then hydrate permanent local blob: URLs into React state BEFORE showing the countdown
      // or envelope — and ONLY delete the server copy once every single asset is local!
      let letterToRender: LetterData = result.letter;
      let shouldBurnServer = false;

      if (meta && meta.burnAfterRead !== true) {
        const savedRecord = await saveReceivedLetterToDevice({
          token,
          meta,
          letter: result.letter,
          enteredName: nameInput.trim(),
          enteredPin: meta.requiresPin ? pinInput.trim() : undefined,
        });
        if (savedRecord) {
          for (const u of localObjectUrlsRef.current) URL.revokeObjectURL(u);
          const hydrated = hydrateLocalLetterUrls(savedRecord);
          localObjectUrlsRef.current = hydrated.objectUrls;
          letterToRender = hydrated.letter;
          setLocalRecord(savedRecord);
          setSavedOnDevice(true);

          const allMediaLocal = [
            ...(hydrated.letter.photos || []).map((p) => p.url),
            ...(hydrated.letter.scrapbook || []).map((sc) => sc.url),
            hydrated.letter.customAudioUrl || '',
            hydrated.letter.voiceNoteUrl || '',
          ]
            .filter(Boolean)
            .every((u) => u.startsWith('blob:') || u.startsWith('data:'));

          shouldBurnServer = allMediaLocal;
        }
      }

      setUnlockedLetter(letterToRender);
      setAccessToken(shouldBurnServer ? null : result.accessToken);
      setShowSenderGreeting(true);
      onVerifiedGreeting?.(letterToRender.receiverName);
      // If the sender attached a photo, immediately play the 2027 -> Photo Reveal celebration!
      const hasFeaturedPhoto = Boolean(
        letterToRender.photos?.[0]?.url || letterToRender.scrapbook?.[0]?.url
      );
      if (hasFeaturedPhoto) {
        setShowPhotoIntro(true);
      }
      if (letterToRender.customAudioUrl) {
        void playCustomUrl(letterToRender.customAudioUrl, letterToRender.customAudioTitle || 'Attached Song');
      } else if (letterToRender.musicTrackId) {
        void selectAndPlay(letterToRender.musicTrackId);
      }
      window.setTimeout(() => setShowSenderGreeting(false), 2600);

      if (shouldBurnServer) {
        void burnLetterNow(token, result.accessToken)
          .then(() => {
            setServerDeleted(true);
          })
          .catch(() => {
            // Receiver already has everything locally on their device
          });
      }
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setVerifying(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[75svh] flex flex-col items-center justify-center px-6 text-center">
        <div className="w-8 h-8 border border-[#D6AD62]/30 border-t-[#D6AD62] rounded-full animate-spin mb-4" />
        <p className="text-xs uppercase tracking-[0.26em] text-[#D6AD62]/80">
          Inspecting Wax Seal…
        </p>
      </div>
    );
  }

  if (fatalError || !meta) {
    return (
      <div className="min-h-[75svh] flex items-center justify-center px-6 py-16">
        <div className="max-w-md w-full border border-[#D9A4AC]/35 bg-[#0D1322]/90 p-9 text-center">
          <Lock className="w-7 h-7 text-[#D9A4AC] mx-auto mb-4" />
          <h2 className="font-editorial text-3xl text-[#F7EBD5] mb-3">Envelope Unavailable</h2>
          <p className="text-sm text-[#F7EBD5]/70 leading-relaxed mb-7">
            {fatalError || 'This link may be incomplete, expired, or revoked by its sender.'}
          </p>
          <button
            type="button"
            onClick={onExit}
            className="btn-gold-foil rounded-full inline-flex items-center gap-2 px-6 py-3 text-xs font-medium uppercase tracking-[0.2em] cursor-pointer"
          >
            <span>Open A Letter to 2027</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100svh] flex flex-col justify-between px-4 sm:px-6 py-8 sm:py-12">
      {/* Minimal private monogram header — zero portal tabs, zero distraction */}
      <div className="flex items-center justify-center mb-6">
        <div className="inline-flex items-center gap-2.5 rounded-full border border-[#D6AD62]/28 bg-[#080A12]/60 backdrop-blur-md px-4 py-1.5">
          <span className="w-5 h-5 rounded-full border border-[#D6AD62]/55 bg-[#D6AD62]/12 flex items-center justify-center font-engraved text-[9px] text-[#D6AD62]">
            27
          </span>
          <span className="font-engraved text-[10px] tracking-[0.22em] text-[#F7EBD5]/85">
            PRIVATE LETTER
          </span>
        </div>
      </div>

      <div className="mx-auto max-w-4xl w-full flex-1 flex flex-col justify-center">

      <AnimatePresence mode="wait">
        {!unlockedLetter ? (
          <motion.div
            key="locked-gate"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="mx-auto max-w-lg rounded-3xl velvet-surface px-7 py-11 sm:px-12 sm:py-14 text-center relative"
          >
            <span className="pointer-events-none absolute top-3 left-3 w-5 h-5 border-t border-l border-[#D6AD62]/65" />
            <span className="pointer-events-none absolute top-3 right-3 w-5 h-5 border-t border-r border-[#D6AD62]/65" />
            <span className="pointer-events-none absolute bottom-3 left-3 w-5 h-5 border-b border-l border-[#D6AD62]/65" />
            <span className="pointer-events-none absolute bottom-3 right-3 w-5 h-5 border-b border-r border-[#D6AD62]/65" />

            <div className="flex justify-center mb-6">
              <WaxSeal theme={theme} monogram="27" size={76} disabled />
            </div>

            <p className="text-[10px] uppercase tracking-[0.28em] text-[#D6AD62] mb-3">
              {meta.sealCode}
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-light text-[#F7EBD5] leading-tight">
              Someone wrote this for you.
            </h2>
            <p className="mt-4 text-sm sm:text-base text-[#F7EBD5]/70 leading-relaxed">
              Enter your name to open it.
            </p>

            <form onSubmit={(e) => void handleSubmit(e)} className="mt-8 space-y-4 text-left">
              <div>
                <label htmlFor="verify-name" className="sr-only">
                  Your Name
                </label>
                <input
                  id="verify-name"
                  type="text"
                  autoComplete="off"
                  maxLength={60}
                  required
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Enter your name…"
                  className="w-full px-4 py-3.5 bg-[#080A12] border border-[#D6AD62]/35 text-center text-[#F7EBD5] placeholder:text-[#F7EBD5]/35 focus:border-[#D6AD62] font-editorial text-xl"
                />
              </div>

              {meta.requiresPin && (
                <div>
                  <label htmlFor="verify-pin" className="flex items-center justify-center gap-1.5 text-[10px] uppercase tracking-[0.22em] text-[#D6AD62]/85 mb-1.5">
                    <KeyRound className="w-3 h-3" /> Optional Sender PIN Required
                  </label>
                  <input
                    id="verify-pin"
                    type="password"
                    autoComplete="off"
                    maxLength={10}
                    required
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    placeholder="Enter PIN…"
                    className="w-full px-4 py-3 bg-[#080A12] border border-[#F7EBD5]/20 text-center tracking-[0.24em] text-[#F7EBD5] placeholder:text-[#F7EBD5]/30 focus:border-[#D6AD62]"
                  />
                </div>
              )}

              {verifyError && (
                <p
                  role="alert"
                  className="text-xs text-center text-[#F7EBD5] bg-[#542B3D]/45 border border-[#D9A4AC]/45 px-4 py-2.5 leading-relaxed"
                >
                  {verifyError}
                </p>
              )}

              <button
                type="submit"
                disabled={verifying}
                className="btn-gold-foil w-full rounded-full py-3.5 text-xs font-medium uppercase tracking-[0.24em] cursor-pointer disabled:opacity-60"
              >
                {verifying ? 'Verifying Seal…' : 'Unlock My Envelope'}
              </button>
            </form>

            <p className="mt-6 text-[11px] text-[#F7EBD5]/48">
              {meta.burnAfterRead === true
                ? 'One-time link · Locks immediately after opening so nobody else can view it.'
                : savedOnDevice
                  ? 'Saved privately on your device · Open anytime with your name.'
                  : 'Personal link · Saves onto your device once opened and clears from our server.'}
            </p>
            <div className="mt-5 pt-5 border-t border-[#F7EBD5]/10">
              <button
                type="button"
                onClick={onCreateOwn}
                className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-[#D6AD62] hover:text-[#E9CF98] transition-colors cursor-pointer"
              >
                <PenLine className="w-3.5 h-3.5" />
                <span>Create for someone</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="unlocked-stage"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7 }}
          >
            {/* Personalized Greeting Banner showing Sender's Name after verification */}
            <div className="text-center mb-6">
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.3em] text-[#D6AD62] mb-2"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>From {unlockedLetter.senderName}</span>
              </motion.p>
              <h2 className="font-editorial italic text-4xl sm:text-5xl text-[#F7EBD5]">
                Happy New Year, {unlockedLetter.receiverName}
              </h2>
              {showSenderGreeting && (
                <p className="mt-2 text-sm text-[#D9A4AC]">
                  {unlockedLetter.senderName} wrote this for you.
                </p>
              )}
              {savedOnDevice && meta.burnAfterRead !== true && (
                <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#D6AD62]/30 bg-[#0B1120]/70 px-3.5 py-1 text-[10px] uppercase tracking-[0.16em] text-[#E9CF98]/90">
                  <Smartphone className="w-3 h-3 text-[#D6AD62]" />
                  <span>
                    {serverDeleted
                      ? 'Saved on your device · Deleted from our server'
                      : 'Saved on your device'}
                  </span>
                </div>
              )}
              {(unlockedLetter.photos?.[0]?.url || unlockedLetter.scrapbook?.[0]?.url) && (
                <button
                  type="button"
                  onClick={() => setShowPhotoIntro(true)}
                  className="mt-4 rounded-full inline-flex items-center gap-2 px-5 py-2 border border-[#D6AD62]/45 text-[11px] uppercase tracking-[0.18em] text-[#D6AD62] hover:bg-[#D6AD62] hover:text-[#080A12] transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Replay 2027 + Photo Reveal
                </button>
              )}
              {accessToken && meta.burnAfterRead === true && (
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={burning}
                    onClick={async () => {
                      if (!window.confirm('Close and permanently delete this letter and its photos/audio from the server?')) {
                        return;
                      }
                      setBurning(true);
                      try {
                        await burnLetterNow(token, accessToken);
                      } catch {
                        // ignore if already expired
                      }
                      setAccessToken(null);
                      setUnlockedLetter(null);
                      onExit();
                    }}
                    className="rounded-full inline-flex items-center gap-1.5 px-4 py-1.5 border border-[#D9A4AC]/40 text-[10px] uppercase tracking-[0.18em] text-[#D9A4AC] hover:bg-[#542B3D]/40 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>{burning ? 'Deleting…' : 'Close & Delete Forever'}</span>
                  </button>
                </div>
              )}
            </div>

            {showPhotoIntro && (
              <OpeningExperience
                receiverName={unlockedLetter.receiverName}
                featuredPhotoUrl={
                  unlockedLetter.photos?.[0]?.url || unlockedLetter.scrapbook?.[0]?.url || null
                }
                featuredPhotoCaption={
                  unlockedLetter.photos?.[0]?.caption || unlockedLetter.scrapbook?.[0]?.caption || null
                }
                onComplete={() => setShowPhotoIntro(false)}
              />
            )}

            <EnvelopeStage
              letter={unlockedLetter}
              autoStartMusic
              onOpened={() => setEnvelopeOpened(true)}
            />

            {/* "Create for someone" Gateway — redirects straight to the main creator dashboard */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: envelopeOpened ? 0.5 : 0.25 }}
              className="mx-auto max-w-lg mt-16 mb-6 text-center rounded-3xl velvet-surface px-7 py-8"
            >
              <p className="text-[10px] uppercase tracking-[0.28em] text-[#D6AD62]">
                A Letter to 2027
              </p>
              <h3 className="mt-2 font-editorial italic text-3xl text-[#F7EBD5]">
                Want to send one back?
              </h3>
              <p className="mt-2 text-xs sm:text-sm text-[#F7EBD5]/66 leading-relaxed">
                Write your own letter, add photos and a song, and share a private link or QR code.
              </p>
              <button
                type="button"
                onClick={() => {
                  setAccessToken(null);
                  setUnlockedLetter(null);
                  onCreateOwn();
                }}
                className="btn-gold-foil rounded-full mt-5 inline-flex items-center gap-2 px-7 py-3 text-xs font-medium uppercase tracking-[0.22em] cursor-pointer"
              >
                <PenLine className="w-3.5 h-3.5" />
                <span>Create for someone</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      </div>

      {/* Quiet minimal private footer — never exposes portal nav */}
      <p className="mt-10 text-center text-[10px] uppercase tracking-[0.24em] text-[#F7EBD5]/35">
        {unlockedLetter
          ? `Sealed exclusively for ${unlockedLetter.receiverName} · ${unlockedLetter.sealCode || 'L27'}`
          : 'Private & Name-Verified · A Letter to 2027'}
      </p>
    </div>
  );
}
