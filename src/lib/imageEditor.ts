import type { PhotoEditState } from '../types';

export const DEFAULT_PHOTO_EDIT: PhotoEditState = {
  zoom: 1,
  panX: 0,
  panY: 0,
  rotation: 0,
  aspect: 'auto',
};

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read image file.'));
    };
    reader.onerror = () => reject(new Error('Failed to read selected image.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unable to load image.'));
    img.src = src;
  });
}

/**
 * Downscales large phone camera photos cleanly before upload while keeping sharp detail.
 */
export async function normalizeImageForUpload(
  file: File,
  maxDimension = 1400,
  quality = 0.86
): Promise<{ dataUrl: string; mimeType: 'image/jpeg' | 'image/png' | 'image/webp' }> {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    throw new Error('Please choose JPG, JPEG, PNG, or WEBP photographs.');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Selected photograph is larger than 15 MB.');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawDataUrl);

  const scale = Math.min(1, maxDimension / Math.max(img.naturalWidth, img.naturalHeight));
  const outW = Math.max(1, Math.round(img.naturalWidth * scale));
  const outH = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is unavailable in this browser.');
  ctx.drawImage(img, 0, 0, outW, outH);

  // Use webp when originally webp, png if small transparent png, otherwise crisp jpeg
  const targetMime: 'image/jpeg' | 'image/png' | 'image/webp' =
    file.type === 'image/webp'
      ? 'image/webp'
      : file.type === 'image/png' && file.size < 2 * 1024 * 1024
        ? 'image/png'
        : 'image/jpeg';

  return {
    dataUrl: canvas.toDataURL(targetMime, targetMime === 'image/png' ? undefined : quality),
    mimeType: targetMime,
  };
}

/**
 * Renders the user's interactive crop, pan, zoom, aspect ratio, and rotation
 * adjustments into a clean flattened image ready for upload and framed display.
 */
export async function renderEditedImage(
  sourceUrl: string,
  edit: PhotoEditState,
  targetMax = 1280
): Promise<string> {
  const img = await loadImage(sourceUrl);
  const rotRad = (edit.rotation * Math.PI) / 180;
  const isRotated90 = Math.abs(edit.rotation % 180) === 90;

  const baseW = isRotated90 ? img.naturalHeight : img.naturalWidth;
  const baseH = isRotated90 ? img.naturalWidth : img.naturalHeight;

  let outRatio = baseW / baseH;
  if (edit.aspect === 'square') outRatio = 1;
  else if (edit.aspect === 'portrait') outRatio = 4 / 5;
  else if (edit.aspect === 'landscape') outRatio = 4 / 3;

  const outW = outRatio >= 1 ? targetMax : Math.round(targetMax * outRatio);
  const outH = outRatio >= 1 ? Math.round(targetMax / outRatio) : targetMax;

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');

  ctx.fillStyle = '#0B0E17';
  ctx.fillRect(0, 0, outW, outH);

  // Cover-fit base image into output canvas, then apply zoom and pan offsets
  const coverScale = Math.max(outW / baseW, outH / baseH) * edit.zoom;
  const offsetX = (edit.panX / 100) * outW;
  const offsetY = (edit.panY / 100) * outH;

  ctx.save();
  ctx.translate(outW / 2 + offsetX, outH / 2 + offsetY);
  ctx.rotate(rotRad);
  ctx.scale(coverScale, coverScale);
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  ctx.restore();

  return canvas.toDataURL('image/jpeg', 0.88);
}
