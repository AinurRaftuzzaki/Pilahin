export type CameraFacingMode = 'environment' | 'user';

export type CameraErrorCode =
  | 'UNSUPPORTED'
  | 'PERMISSION_DENIED'
  | 'NOT_FOUND'
  | 'IN_USE'
  | 'OVERCONSTRAINED'
  | 'UNKNOWN';

export class CameraError extends Error {
  readonly code: CameraErrorCode;

  constructor(message: string, code: CameraErrorCode) {
    super(message);
    this.name = 'CameraError';
    this.code = code;
  }
}

export function isCameraSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.mediaDevices !== 'undefined' &&
    typeof navigator.mediaDevices.getUserMedia === 'function'
  );
}

/**
 * Memetakan error DOM/MediaDevices ke pesan ramah pengguna dalam bahasa Indonesia.
 */
export function mapCameraError(err: unknown): CameraError {
  if (err instanceof CameraError) {
    return err;
  }

  const name =
    err && typeof err === 'object' && 'name' in err
      ? String((err as { name: unknown }).name)
      : '';

  switch (name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
    case 'SecurityError':
      return new CameraError(
        'Izin kamera ditolak atau diblokir oleh browser. Aktifkan izin kamera di pengaturan situs browser, atau gunakan mode Unggah Foto.',
        'PERMISSION_DENIED',
      );
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return new CameraError(
        'Kamera tidak ditemukan pada perangkat ini. Pastikan kamera terpasang, atau gunakan mode Unggah Foto.',
        'NOT_FOUND',
      );
    case 'NotReadableError':
    case 'TrackStartError':
      return new CameraError(
        'Kamera sedang digunakan oleh aplikasi lain. Tutup aplikasi tersebut lalu coba lagi.',
        'IN_USE',
      );
    case 'OverconstrainedError':
    case 'ConstraintNotSatisfiedError':
      return new CameraError(
        'Kamera tidak mendukung konfigurasi yang diminta. Coba ganti kamera atau gunakan mode Unggah Foto.',
        'OVERCONSTRAINED',
      );
    default:
      return new CameraError(
        'Gagal mengakses kamera. Pastikan menggunakan HTTPS/localhost dan coba lagi.',
        'UNKNOWN',
      );
  }
}

export async function requestCameraStream(
  facingMode: CameraFacingMode = 'environment',
): Promise<MediaStream> {
  if (!isCameraSupported()) {
    throw new CameraError(
      'Browser ini tidak mendukung akses kamera (getUserMedia). Gunakan mode Unggah Foto sebagai alternatif.',
      'UNSUPPORTED',
    );
  }

  try {
    return await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: facingMode },
        width: { ideal: 640 },
        height: { ideal: 480 },
      },
      audio: false,
    });
  } catch (err) {
    throw mapCameraError(err);
  }
}

export function stopCameraStream(stream: MediaStream | null): void {
  if (!stream) return;
  for (const track of stream.getTracks()) {
    track.stop();
  }
}

export async function hasMultipleCameras(): Promise<boolean> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices?.enumerateDevices
  ) {
    return false;
  }

  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const videoInputs = devices.filter((d) => d.kind === 'videoinput');
    return videoInputs.length > 1;
  } catch {
    return false;
  }
}

/**
 * Mengambil satu frame dari elemen video ke canvas offscreen untuk prediksi atau preview.
 */
export function captureVideoFrame(video: HTMLVideoElement): {
  canvas: HTMLCanvasElement;
  dataUrl: string;
} {
  const width = video.videoWidth || 640;
  const height = video.videoHeight || 480;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Gagal membuat konteks canvas 2D untuk mengambil frame.');
  }

  ctx.drawImage(video, 0, 0, width, height);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
  return { canvas, dataUrl };
}
