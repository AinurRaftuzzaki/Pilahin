import { describe, expect, it } from 'vitest';
import { CameraError, mapCameraError } from '../cameraService';

describe('mapCameraError', () => {
  it('returns existing CameraError unchanged', () => {
    const original = new CameraError('custom', 'UNSUPPORTED');
    expect(mapCameraError(original)).toBe(original);
  });

  it('maps NotAllowedError to PERMISSION_DENIED', () => {
    const mapped = mapCameraError({ name: 'NotAllowedError' });
    expect(mapped.code).toBe('PERMISSION_DENIED');
    expect(mapped.message).toContain('Izin kamera ditolak');
  });

  it('maps NotFoundError to NOT_FOUND', () => {
    const mapped = mapCameraError({ name: 'NotFoundError' });
    expect(mapped.code).toBe('NOT_FOUND');
    expect(mapped.message).toContain('Kamera tidak ditemukan');
  });

  it('maps NotReadableError to IN_USE', () => {
    const mapped = mapCameraError({ name: 'NotReadableError' });
    expect(mapped.code).toBe('IN_USE');
  });

  it('maps OverconstrainedError to OVERCONSTRAINED', () => {
    const mapped = mapCameraError({ name: 'OverconstrainedError' });
    expect(mapped.code).toBe('OVERCONSTRAINED');
  });

  it('maps unknown errors to UNKNOWN', () => {
    const mapped = mapCameraError(new Error('unexpected'));
    expect(mapped.code).toBe('UNKNOWN');
  });
});
