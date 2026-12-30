import { useEffect, useState } from 'react';
import {
  Download,
  Copy,
  Check,
  ExternalLink,
  Share2,
  Trash2,
  ShieldCheck,
  RotateCcw,
} from 'lucide-react';
import type { CreatedLetterResponse } from '../../types';
import {
  downloadInvitationCardPng,
  downloadQrPng,
  generateQrDataUrl,
} from '../../lib/invitationExport';
import { downloadTikTokInviteStoryPng } from '../../lib/storyExport';
import { deletePublishedLetter } from '../../lib/api';

interface QrInviteCardProps {
  created: CreatedLetterResponse;
  receiverName: string;
  senderName: string;
  initialCopied?: boolean;
  initialAttemptedShare?: boolean;
  onStateChange?: (patch: { copied?: boolean; attemptedShare?: boolean }) => void;
  onShareAndClear?: (reason: 'shared' | 'cleared') => void;
  onDeleted?: (letterId: string) => void;
}

export function QrInviteCard({
  created,
  receiverName,
  senderName,
  initialCopied = false,
  initialAttemptedShare = false,
  onStateChange,
  onShareAndClear,
  onDeleted,
}: QrInviteCardProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(initialCopied);
  const [attemptedShare, setAttemptedShare] = useState(initialAttemptedShare);
  const [promptDismissed, setPromptDismissed] = useState(false);
  const [inviteNote, setInviteNote] = useState(
    'Scan this invitation and enter your name to break the wax seal.'
  );
  const [busyMsg, setBusyMsg] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    generateQrDataUrl(created.shareUrl, 520)
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [created.shareUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(created.shareUrl);
      setCopied(true);
      setPromptDismissed(false);
      onStateChange?.({ copied: true });
      setBusyMsg(
        'Link copied! Switch to WhatsApp or any app safely — this QR & link stay saved until you confirm it is sent.'
      );
    } catch {
      setBusyMsg('Copy failed—select the link manually.');
    }
  };

  const handleWhatsApp = () => {
    const note =
      created.burnAfterRead === true
        ? 'one-time private link'
        : 'personal private link';
    const text = `I wrote a private New Year letter for you for 2027.\n\nOpen this link and enter your name to read it (${note}):\n${created.shareUrl}`;
    setAttemptedShare(true);
    setPromptDismissed(false);
    onStateChange?.({ attemptedShare: true });
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleNativeShare = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: 'A Letter to 2027',
        text:
          created.burnAfterRead === true
            ? `A private one-time New Year 2027 letter for ${receiverName}.`
            : `A private New Year 2027 letter for ${receiverName}.`,
        url: created.shareUrl,
      });
      setAttemptedShare(true);
      setPromptDismissed(false);
      onStateChange?.({ attemptedShare: true });
    } catch {
      // cancelled — keep QR & link safely available!
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Permanently delete this sealed letter and its uploaded photos?')) {
      return;
    }
    setDeleting(true);
    try {
      await deletePublishedLetter(created.token, created.creatorToken);
      onDeleted?.(created.letterId);
    } catch (err) {
      setBusyMsg(err instanceof Error ? err.message : 'Could not delete letter.');
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      {/* Ornate Invitation Preview Card */}
      <div className="relative rounded-3xl velvet-surface p-7 sm:p-11 text-center">
        <span className="pointer-events-none absolute top-3 left-3 w-7 h-7 border-t border-l border-[#D6AD62]" />
        <span className="pointer-events-none absolute top-3 right-3 w-7 h-7 border-t border-r border-[#D6AD62]" />
        <span className="pointer-events-none absolute bottom-3 left-3 w-7 h-7 border-b border-l border-[#D6AD62]" />
        <span className="pointer-events-none absolute bottom-3 right-3 w-7 h-7 border-b border-r border-[#D6AD62]" />

        <div className="inline-flex items-center gap-2 px-3 py-1 border border-[#D6AD62]/30 bg-[#D6AD62]/10 text-[10px] uppercase tracking-[0.26em] text-[#D6AD62] mb-5">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>
            {created.burnAfterRead === true ? 'One-Time Link · Name-Locked' : 'Personal Link · Name-Locked'} ·{' '}
            {created.sealCode}
          </span>
        </div>

        <p className="font-engraved text-2xl sm:text-3xl tracking-[0.14em] text-[#F7EBD5]">
          A LETTER TO 2027
        </p>
        <p className="mt-2 font-editorial italic text-xl text-[#D6AD62]">
          Sealed exclusively for {receiverName}
        </p>

        {/* QR Plate */}
        <div className="my-7 inline-block bg-[#F7EBD5] p-4 border-2 border-[#D6AD62]/70 shadow-xl">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`Private QR code invitation for ${receiverName}`}
              className="w-52 h-52 sm:w-60 sm:h-60 block"
            />
          ) : (
            <div className="w-52 h-52 sm:w-60 sm:h-60 flex items-center justify-center text-[#10182B] text-xs">
              Rendering QR…
            </div>
          )}
        </div>

        <div className="max-w-md mx-auto mb-5">
          <label htmlFor="invite-msg" className="block text-[10px] uppercase tracking-[0.22em] text-[#F7EBD5]/55 mb-1.5">
            Personal Invitation Note on Downloaded Card
          </label>
          <input
            id="invite-msg"
            type="text"
            maxLength={140}
            value={inviteNote}
            onChange={(e) => setInviteNote(e.target.value)}
            className="w-full px-3 py-2 text-center bg-[#080A12]/80 border border-[#F7EBD5]/15 text-sm font-editorial italic text-[#F7EBD5]"
          />
        </div>

        <p className="text-xs uppercase tracking-[0.24em] text-[#F7EBD5]/50">
          From <span className="text-[#F7EBD5]/90 italic font-editorial text-lg normal-case tracking-normal ml-1">{senderName}</span>
        </p>

        <p className="mt-4 text-[11px] text-[#F7EBD5]/50 leading-relaxed">
          Your draft text and photos are already cleared from the editor. This QR stays safely saved
          if you switch apps until you confirm you sent it (auto-clears after 24h).{' '}
          {created.burnAfterRead === true
            ? 'This link locks immediately after your receiver unlocks it once.'
            : 'Your receiver can reopen this personal link anytime using their name.'}{' '}
          <span className="text-[#D6AD62]">
            {created.storageMode === 'postgres' || created.storageMode === 'firebase' ? 'Cloud' : 'Local'}
          </span>
          {created.expiresAt ? ` · Expires ${new Date(created.expiresAt).toLocaleDateString()}` : ' · Never expires'}
        </p>
      </div>

      {/* Friendly 2-Step Confirmation Strip: NEVER destroys work if user cancels WhatsApp or switches apps */}
      <div className="mt-4 flex items-center justify-center gap-2 text-[10px] uppercase tracking-[0.18em]">
        <span className="px-2.5 py-1 rounded-full bg-[#D6AD62]/18 border border-[#D6AD62]/45 text-[#E9CF98]">
          1. Sealed ✓
        </span>
        <span
          className={`px-2.5 py-1 rounded-full border ${
            copied
              ? 'bg-[#D6AD62]/18 border-[#D6AD62]/45 text-[#E9CF98]'
              : 'bg-[#0D1322]/60 border-[#F7EBD5]/15 text-[#F7EBD5]/55'
          }`}
        >
          2. {copied ? 'Copied ✓' : 'Copy Link'}
        </span>
        <span
          className={`px-2.5 py-1 rounded-full border ${
            attemptedShare
              ? 'bg-[#D6AD62]/18 border-[#D6AD62]/45 text-[#E9CF98]'
              : 'bg-[#0D1322]/60 border-[#F7EBD5]/15 text-[#F7EBD5]/55'
          }`}
        >
          3. {attemptedShare ? 'Sent? Confirm ↓' : 'Share'}
        </span>
      </div>

      {(copied || attemptedShare) && !promptDismissed && (
        <div className="mt-4 rounded-2xl border border-[#D6AD62]/55 bg-[#D6AD62]/12 px-5 py-4 text-center space-y-3">
          <p className="text-sm text-[#F7EBD5] font-medium">
            Did you finish sending the link to {receiverName}?
          </p>
          <p className="text-xs text-[#F7EBD5]/68">
            Only clear this screen once the link is sent — if you cancelled WhatsApp or switched apps, keep it open so you don’t lose your work.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => onShareAndClear?.('shared')}
              className="btn-gold-foil rounded-full px-5 py-2 text-[11px] font-medium uppercase tracking-[0.18em] cursor-pointer"
            >
              Yes, Sent — Clear Screen Now
            </button>
            <button
              type="button"
              onClick={() => setPromptDismissed(true)}
              className="rounded-full px-5 py-2 border border-[#F7EBD5]/22 text-[11px] uppercase tracking-[0.16em] text-[#F7EBD5]/80 hover:border-[#D6AD62] cursor-pointer"
            >
              Keep Open for Later
            </button>
          </div>
        </div>
      )}

      {/* Permanent Share URL bar */}
      <div className="mt-5 flex items-center gap-2 bg-[#0D1322] border border-[#F7EBD5]/16 px-3 py-2.5">
        <input
          type="text"
          readOnly
          value={created.shareUrl}
          aria-label="Unique letter link"
          className="flex-1 bg-transparent text-xs text-[#F7EBD5]/85 outline-none truncate"
        />
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] uppercase tracking-[0.16em] bg-[#D6AD62]/15 border border-[#D6AD62]/45 text-[#F7EBD5] hover:bg-[#D6AD62] hover:text-[#080A12] transition-colors cursor-pointer shrink-0"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy Link'}</span>
        </button>
      </div>

      {/* Primary & Secondary Actions */}
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() =>
            void downloadInvitationCardPng({
              shareUrl: created.shareUrl,
              receiverName,
              senderName,
              sealCode: created.sealCode,
              invitationNote: inviteNote,
            })
          }
          className="btn-gold-foil rounded-full inline-flex items-center justify-center gap-2 px-4 py-3.5 text-[11px] font-medium uppercase tracking-[0.18em] cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Invite Card</span>
        </button>
        <button
          type="button"
          onClick={() =>
            void downloadTikTokInviteStoryPng({
              shareUrl: created.shareUrl,
              receiverName,
              senderName,
              sealCode: created.sealCode,
            })
          }
          className="rounded-full inline-flex items-center justify-center gap-2 px-4 py-3.5 border border-[#D9A4AC]/55 bg-[#542B3D]/30 text-[#F7EBD5] text-[11px] uppercase tracking-[0.18em] hover:bg-[#542B3D]/55 cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#D9A4AC]" />
          <span>9:16 Story / Reel</span>
        </button>
        <button
          type="button"
          onClick={() => void downloadQrPng(created.shareUrl, receiverName)}
          className="rounded-full inline-flex items-center justify-center gap-2 px-4 py-3.5 border border-[#D6AD62]/45 text-[#F7EBD5] text-[11px] uppercase tracking-[0.18em] hover:bg-[#D6AD62]/15 cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#D6AD62]" />
          <span>QR PNG</span>
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={handleWhatsApp}
          className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#F7EBD5]/20 text-[11px] uppercase tracking-[0.16em] text-[#F7EBD5]/85 hover:border-[#D6AD62] cursor-pointer"
        >
          <ExternalLink className="w-3.5 h-3.5 text-[#D6AD62]" />
          <span>Share on WhatsApp</span>
        </button>

        <button
          type="button"
          onClick={() => onShareAndClear?.('cleared')}
          className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#F7EBD5]/20 text-[11px] uppercase tracking-[0.16em] text-[#F7EBD5]/85 hover:border-[#D6AD62] cursor-pointer transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Done &amp; Clear Screen</span>
        </button>

        {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
          <button
            type="button"
            onClick={() => void handleNativeShare()}
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#F7EBD5]/20 text-[11px] uppercase tracking-[0.16em] text-[#F7EBD5]/85 hover:border-[#D6AD62] cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5 text-[#D6AD62]" />
            <span>Share</span>
          </button>
        )}

        <button
          type="button"
          disabled={deleting}
          onClick={() => void handleDelete()}
          className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#D9A4AC]/30 text-[11px] uppercase tracking-[0.16em] text-[#D9A4AC] hover:bg-[#542B3D]/35 cursor-pointer disabled:opacity-50"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>{deleting ? 'Deleting…' : 'Revoke Link'}</span>
        </button>
      </div>

      {busyMsg && (
        <p className="mt-4 text-center text-xs text-[#D9A4AC]">{busyMsg}</p>
      )}
    </div>
  );
}
