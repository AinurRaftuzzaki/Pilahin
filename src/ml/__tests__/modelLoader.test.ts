import { afterEach, describe, expect, it, vi } from 'vitest';
import { MODEL_CONFIG } from '../../config/modelConfig';
import { disposeModel, getLoadedModel, loadModel } from '../modelLoader';
import { ModelLoadError } from '../types';

afterEach(() => {
  disposeModel();
  vi.restoreAllMocks();
});

describe('loadModel', () => {
  it('throws ModelLoadError with NOT_FOUND when model.json returns 404', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        headers: new Headers(),
      }),
    );

    await expect(loadModel(MODEL_CONFIG)).rejects.toMatchObject({
      name: 'ModelLoadError',
      code: 'NOT_FOUND',
    } satisfies Partial<ModelLoadError>);

    expect(getLoadedModel()).toBeNull();
  });

  it('throws ModelLoadError with NOT_FOUND when SPA fallback returns text/html', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'text/html; charset=utf-8' }),
      }),
    );

    await expect(loadModel(MODEL_CONFIG)).rejects.toMatchObject({
      name: 'ModelLoadError',
      code: 'NOT_FOUND',
    } satisfies Partial<ModelLoadError>);
  });
});
