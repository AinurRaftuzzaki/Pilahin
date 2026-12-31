/**
 * Membuat thumbnail JPEG berukuran kecil dari elemen gambar/video/canvas
 * agar penyimpanan riwayat di IndexedDB tetap ringan.
 */
export function createThumbnailDataUrl(
  source: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement,
  maxDimension = 128,
): string {
  const { width, height } = getSourceDimensions(source);
  if (width === 0 || height === 0) {
    return '';
  }

  const scale = Math.min(1, maxDimension / Math.max(width, height));
  const targetWidth = Math.max(1, Math.round(width * scale));
  const targetHeight = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.drawImage(source, 0, 0, targetWidth, targetHeight);
  return canvas.toDataURL('image/jpeg', 0.72);
}

function getSourceDimensions(
  source: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement,
): { width: number; height: number } {
  if (source instanceof HTMLVideoElement) {
    return { width: source.videoWidth, height: source.videoHeight };
  }
  if (source instanceof HTMLImageElement) {
    return {
      width: source.naturalWidth || source.width,
      height: source.naturalHeight || source.height,
    };
  }
  return { width: source.width, height: source.height };
}
