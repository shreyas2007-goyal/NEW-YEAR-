import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, RotateCw, Trash2, Upload, X, Check, Move } from 'lucide-react';
import type { LetterPhoto, PhotoEditState, PhotoPlacement } from '../../types';
import { PHOTO_FRAMES, PHOTO_PLACEMENTS } from '../../data/frames';
import {
  DEFAULT_PHOTO_EDIT,
  normalizeImageForUpload,
  renderEditedImage,
} from '../../lib/imageEditor';

interface PhotoEditorModalProps {
  photo: LetterPhoto;
  isScrapbook?: boolean;
  onSave: (updated: LetterPhoto, flattenedDataUrl: string) => void;
  onDelete: () => void;
  onClose: () => void;
}

export function PhotoEditorModal({
  photo,
  isScrapbook = false,
  onSave,
  onDelete,
  onClose,
}: PhotoEditorModalProps) {
  const [sourceUrl, setSourceUrl] = useState(photo.url);
  const [edit, setEdit] = useState<PhotoEditState>(photo.edit || { ...DEFAULT_PHOTO_EDIT });
  const [frame, setFrame] = useState(photo.frame);
  const [placement, setPlacement] = useState<PhotoPlacement>(
    isScrapbook ? 'memories' : photo.placement
  );
  const [caption, setCaption] = useState(photo.caption || '');
  const [dateLabel, setDateLabel] = useState(photo.dateLabel || '');
  const [description, setDescription] = useState(photo.description || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dragRef = useRef<{ active: boolean; x: number; y: number; panX: number; panY: number }>({
    active: false,
    x: 0,
    y: 0,
    panX: 0,
    panY: 0,
  });
  const replaceRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      x: e.clientX,
      y: e.clientY,
      panX: edit.panX,
      panY: edit.panY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = ((e.clientX - dragRef.current.x) / e.currentTarget.clientWidth) * 100;
    const dy = ((e.clientY - dragRef.current.y) / e.currentTarget.clientHeight) * 100;
    setEdit((prev) => ({
      ...prev,
      panX: Math.max(-45, Math.min(45, dragRef.current.panX + dx)),
      panY: Math.max(-45, Math.min(45, dragRef.current.panY + dy)),
    }));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleReplace = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const normalized = await normalizeImageForUpload(file);
      setSourceUrl(normalized.dataUrl);
      setEdit({ ...DEFAULT_PHOTO_EDIT });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not replace photo.');
    }
    e.target.value = '';
  };

  const handleApply = async () => {
    setSaving(true);
    setError(null);
    try {
      const flattened = await renderEditedImage(sourceUrl, edit, 1280);
      onSave(
        {
          ...photo,
          url: flattened,
          frame,
          placement,
          caption: caption.trim(),
          dateLabel: dateLabel.trim(),
          description: description.trim(),
          edit,
        },
        flattened
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process image edits.');
      setSaving(false);
    }
  };

  const aspectStyle =
    edit.aspect === 'square'
      ? 'aspect-square'
      : edit.aspect === 'portrait'
        ? 'aspect-[4/5]'
        : edit.aspect === 'landscape'
          ? 'aspect-[4/3]'
          : 'aspect-[4/3]';

  return (
    <div
      className="fixed inset-0 z-[80] bg-[#080A12]/90 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Edit photograph and frame"
    >
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12 }}
        className="w-full max-w-4xl bg-[#0D1322] border border-[#D6AD62]/30 shadow-[0_32px_90px_rgba(0,0,0,0.72)] overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-7 py-4 border-b border-[#D6AD62]/20">
          <div>
            <p className="text-[10px] uppercase tracking-[0.28em] text-[#D6AD62]">
              Photo Studio
            </p>
            <h3 className="font-editorial text-2xl text-[#F7EBD5]">
              Crop, Frame &amp; Caption
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close photo editor"
            className="p-2 border border-[#F7EBD5]/18 text-[#F7EBD5]/80 hover:border-[#D6AD62] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2">
          {/* Left: Live Interactive Crop & Reposition Stage */}
          <div className="p-5 sm:p-7 bg-[#080A12]/70 flex flex-col gap-4 border-b lg:border-b-0 lg:border-r border-[#F7EBD5]/10">
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className={`relative w-full max-w-[380px] mx-auto ${aspectStyle} overflow-hidden bg-[#05070C] border border-[#D6AD62]/30 cursor-grab active:cursor-grabbing touch-none select-none`}
            >
              <img
                src={sourceUrl}
                alt="Crop preview"
                draggable={false}
                className="w-full h-full object-cover pointer-events-none"
                style={{
                  transform: `translate(${edit.panX}%, ${edit.panY}%) scale(${edit.zoom}) rotate(${edit.rotation}deg)`,
                  transformOrigin: 'center center',
                }}
              />
              {/* Subtle rule-of-thirds overlay */}
              <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-25">
                {Array.from({ length: 9 }).map((_, i) => (
                  <div key={i} className="border border-[#F7EBD5]/40" />
                ))}
              </div>
              <span className="pointer-events-none absolute bottom-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 bg-[#080A12]/75 text-[10px] uppercase tracking-[0.16em] text-[#F7EBD5]/80">
                <Move className="w-3 h-3 text-[#D6AD62]" /> Drag to reposition
              </span>
            </div>

            {/* Zoom + Rotate + Aspect controls */}
            <div className="space-y-3 max-w-[380px] mx-auto w-full">
              <div className="flex items-center gap-3">
                <span className="text-[11px] uppercase tracking-[0.18em] text-[#F7EBD5]/65 w-14">
                  Zoom
                </span>
                <input
                  type="range"
                  min={1}
                  max={2.4}
                  step={0.05}
                  value={edit.zoom}
                  onChange={(e) => setEdit((p) => ({ ...p, zoom: Number(e.target.value) }))}
                  className="flex-1 accent-[#D6AD62]"
                />
                <span className="text-xs text-[#D6AD62] w-10 text-right">
                  {edit.zoom.toFixed(1)}×
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {(['auto', 'square', 'portrait', 'landscape'] as const).map((asp) => (
                    <button
                      key={asp}
                      type="button"
                      onClick={() => setEdit((p) => ({ ...p, aspect: asp, panX: 0, panY: 0 }))}
                      className={`px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] border cursor-pointer ${
                        edit.aspect === asp
                          ? 'border-[#D6AD62] bg-[#D6AD62]/18 text-[#F7EBD5]'
                          : 'border-[#F7EBD5]/15 text-[#F7EBD5]/65 hover:border-[#D6AD62]/45'
                      }`}
                    >
                      {asp === 'portrait' ? '4:5' : asp === 'landscape' ? '4:3' : asp}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Rotate left"
                    onClick={() => setEdit((p) => ({ ...p, rotation: (p.rotation + 270) % 360 }))}
                    className="p-1.5 border border-[#F7EBD5]/18 text-[#F7EBD5]/80 hover:border-[#D6AD62] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Rotate right"
                    onClick={() => setEdit((p) => ({ ...p, rotation: (p.rotation + 90) % 360 }))}
                    className="p-1.5 border border-[#F7EBD5]/18 text-[#F7EBD5]/80 hover:border-[#D6AD62] cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  ref={replaceRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleReplace}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => replaceRef.current?.click()}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-[11px] uppercase tracking-[0.16em] border border-[#F7EBD5]/20 text-[#F7EBD5]/85 hover:border-[#D6AD62] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" /> Replace
                </button>
                <button
                  type="button"
                  onClick={onDelete}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-[11px] uppercase tracking-[0.16em] border border-[#D9A4AC]/35 text-[#D9A4AC] hover:bg-[#542B3D]/40 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </button>
              </div>
            </div>
          </div>

          {/* Right: Frame Style, Placement & Caption */}
          <div className="p-5 sm:p-7 space-y-5 max-h-[72vh] overflow-y-auto">
            <div>
              <label className="block text-[10px] uppercase tracking-[0.24em] text-[#D6AD62] mb-2">
                Trendy Photo Frame (12 Styles)
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {PHOTO_FRAMES.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFrame(f.id)}
                    className={`text-left px-2.5 py-2 border transition-colors cursor-pointer ${
                      frame === f.id
                        ? 'border-[#D6AD62] bg-[#D6AD62]/15 text-[#F7EBD5]'
                        : 'border-[#F7EBD5]/12 bg-[#080A12]/40 text-[#F7EBD5]/75 hover:border-[#D6AD62]/45'
                    }`}
                  >
                    <p className="text-xs font-medium truncate">{f.name}</p>
                    <p className="text-[10px] text-[#F7EBD5]/48 truncate">{f.mood}</p>
                  </button>
                ))}
              </div>
            </div>

            {!isScrapbook && (
              <div>
                <label className="block text-[10px] uppercase tracking-[0.24em] text-[#D6AD62] mb-2">
                  Where to Place in Letter
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {PHOTO_PLACEMENTS.map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => setPlacement(pl.id)}
                      className={`text-left px-2.5 py-2 border cursor-pointer ${
                        placement === pl.id
                          ? 'border-[#D6AD62] bg-[#D6AD62]/15 text-[#F7EBD5]'
                          : 'border-[#F7EBD5]/12 text-[#F7EBD5]/72 hover:border-[#D6AD62]/40'
                      }`}
                    >
                      <p className="text-xs">{pl.label}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="photo-caption" className="block text-[10px] uppercase tracking-[0.22em] text-[#F7EBD5]/65 mb-1.5">
                  Caption (Optional)
                </label>
                <input
                  id="photo-caption"
                  type="text"
                  maxLength={120}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="One of my favourite memories with you."
                  className="w-full px-3 py-2 bg-[#080A12] border border-[#F7EBD5]/18 text-sm text-[#F7EBD5] placeholder:text-[#F7EBD5]/30"
                />
              </div>
              <div>
                <label htmlFor="photo-date" className="block text-[10px] uppercase tracking-[0.22em] text-[#F7EBD5]/65 mb-1.5">
                  Memory Date (Optional)
                </label>
                <input
                  id="photo-date"
                  type="text"
                  maxLength={32}
                  value={dateLabel}
                  onChange={(e) => setDateLabel(e.target.value)}
                  placeholder="Oct 14, 2026"
                  className="w-full px-3 py-2 bg-[#080A12] border border-[#F7EBD5]/18 text-sm text-[#F7EBD5] placeholder:text-[#F7EBD5]/30"
                />
              </div>
            </div>

            {(isScrapbook || placement === 'memories') && (
              <div>
                <label htmlFor="photo-desc" className="block text-[10px] uppercase tracking-[0.22em] text-[#F7EBD5]/65 mb-1.5">
                  Short Memory Note (Optional)
                </label>
                <textarea
                  id="photo-desc"
                  rows={2}
                  maxLength={220}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What made this moment worth keeping?"
                  className="w-full px-3 py-2 bg-[#080A12] border border-[#F7EBD5]/18 text-sm text-[#F7EBD5] placeholder:text-[#F7EBD5]/30"
                />
              </div>
            )}

            {error && (
              <p className="text-xs text-[#D9A4AC] border border-[#D9A4AC]/35 bg-[#542B3D]/25 px-3 py-2">
                {error}
              </p>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 px-5 sm:px-7 py-4 border-t border-[#D6AD62]/20 bg-[#0A0E18]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs uppercase tracking-[0.18em] border border-[#F7EBD5]/20 text-[#F7EBD5]/75 hover:text-[#F7EBD5] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleApply()}
            className="inline-flex items-center gap-2 px-5 py-2 text-xs font-medium uppercase tracking-[0.2em] bg-[#D6AD62] text-[#080A12] hover:bg-[#E5C98B] cursor-pointer disabled:opacity-60"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{saving ? 'Applying…' : 'Save Photo'}</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
